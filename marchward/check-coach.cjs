// Exercise the real inputs in disposable browser contexts. The preview must
// loop without performing an action or advancing the player's save.
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const walkToHero=require('./walk-to-hero.cjs');
const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';
async function check(browser,mobile){
  const p=await browser.newPage({viewport:mobile?{width:568,height:320}:{width:1280,height:720},
    isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
  p.setDefaultTimeout(8500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const click=sel=>mobile?p.tap(sel):p.click(sel);
  await p.addInitScript(()=>{
    let game;
    Object.defineProperty(window,'MarchGame',{get:()=>game,set:Base=>{
      game=class extends Base{constructor(...args){super(...args);window.testGame=this;}};
    }});
  });
  await p.goto(pathToFileURL(path.resolve(__dirname,file)).href);
  await p.waitForSelector('#upload.coached');
  for(const [i,action] of ['move','primary','mobility'].entries()){
    const hero=['guard','mage','ranger'][i];
    if(i){
      await p.evaluate(({i,hero})=>{
        localStorage.setItem('marchward-progress',JSON.stringify({
          selectedType:hero,completed:i===1?[6]:[6,7],primaryUnlockedTypes:[hero],
          mobilityUnlockedTypes:i===2?[hero]:[]}));
      },{i,hero});
      await p.reload();
    }
    await click('#upload');
    if(!i)await p.waitForSelector(mobile?'#hall-stick.coached':'#walk-keys');
    await walkToHero(p,hero,mobile);
    await p.waitForSelector('#home-enter.coached');
    await click('#home-enter');
    await p.waitForSelector('#coach-demo[data-action='+action+']');
    await p.waitForSelector(mobile?'#pilot-pad':'#eyes[data-locked=true]');
    await p.waitForFunction(()=>testGame.elapsed>.53);
    const frame=()=>p.evaluate(()=>document.querySelector('#coach-demo').toDataURL());
    const before=await frame();
    await p.waitForTimeout(485);
    assert.notEqual(await frame(),before);
    const state=await p.evaluate(()=>[testGame.units[0].hp===testGame.units[0].maxHp,testGame.elapsed<.9,
      testGame.defeated,testGame.lessonUsed,testGame.stageIndex]);
    assert.deepEqual(state,[true,true,0,{},6+i]);
    if(!i){
      if(mobile){
        const pad=await p.locator('#pilot-pad').boundingBox();
        const panel=await p.locator('#lesson-hud').boundingBox();
        assert(panel.y+panel.height<pad.y);
        await click('#coach-hide');
        await p.waitForSelector('#coach-demo',{state:'hidden'});
        await click('#touch-lesson');await click('[data-action=coach]');
        await p.waitForSelector('#coach-demo');
        const cdp=await p.context().newCDPSession(p);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:pad.x+pad.width/2,y:pad.y+14}]});
        await p.waitForSelector('[data-slot=basic].coached');
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await click('[data-slot=basic]');
      }else{
        await p.keyboard.press('h');assert(await p.isHidden('#coach-demo'));
        await p.keyboard.press('h');await p.waitForSelector('#coach-demo');
        await p.keyboard.down('ArrowLeft');
        await p.waitForSelector('#coach-demo[data-action=turn]');
        await p.keyboard.up('ArrowLeft');
        await p.keyboard.down('ArrowRight');
        await p.waitForFunction(()=>Math.abs(testGame.yaw)<.15);
        await p.keyboard.up('ArrowRight');
        await p.keyboard.down('w');
        await p.waitForSelector('#coach-demo[data-action=basic]');
        await p.keyboard.up('w');
        await p.mouse.click(640,360);
      }
      await p.waitForFunction(()=>testGame.events.some(e=>e.kind==='attack'&&e.amount>0));
    }else{
      if(mobile)await click('[data-slot='+action+']');
      else await p.keyboard.press(i===1?'e':'Shift');
      await p.waitForFunction(key=>testGame.lessonUsed[key],action);
      await p.waitForFunction(key=>document.querySelector('#coach-demo').dataset.action!==key,action);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',file,mobile?'touch':'keyboard',hero,action);
  }
  await p.close();
}
(async()=>{
  const browser=await chromium.launch(process.env.MARCHWARD_CHROMIUM?{executablePath:process.env.MARCHWARD_CHROMIUM}:{});
  try{for(const mobile of [false,true])await check(browser,mobile);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
