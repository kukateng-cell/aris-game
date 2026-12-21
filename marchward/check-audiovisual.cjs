const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const walkToHero=require('./walk-to-hero.cjs');
const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';
async function test(browser,touch){
  const p=await browser.newPage({isMobile:touch,hasTouch:touch,viewport:touch?{width:568,height:320}:{width:1280,height:720}});
  const errors=[];
  p.setDefaultTimeout(13000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    let value;
    Object.defineProperty(globalThis,'MarchGame',{get:()=>value,set:Base=>{
      value=class extends Base{constructor(...a){super(...a);globalThis.g=this;}};
    }});
    window.music=[];
    window.Audio=class extends Audio{constructor(){super();window.music.push(this);}};
  });
  const click=sel=>touch?p.tap(sel):p.click(sel);
  const waitTrack=i=>p.waitForFunction(i=>music[i].currentTime>.05&&music[i].volume>.06&&!music[i].paused&&music[1-i].paused,i);
  try{
    await p.goto(pathToFileURL(path.resolve(__dirname,file)).href);
    await click('#music-settings');
    await waitTrack(0);
    await click('#music-mute');
    assert(await p.evaluate(()=>music.every(track=>track.paused)));
    await click('#music-mute');await click('[data-action=close]');
    await click('#upload');await walkToHero(p,'guard',touch);
    await click('#home-story');await p.waitForSelector('.river-theatre');
    const frame=()=>p.evaluate(()=>document.querySelector('.river-theatre canvas').toDataURL());
    const start=await frame();await p.waitForTimeout(460);assert.notEqual(await frame(),start);
    await click('.river-theatre button:first-child');
    const paused=await frame();await p.waitForTimeout(160);assert.equal(await frame(),paused);
    await click('.river-skip');assert.match(await p.innerText('.river-theatre strong'),/阿禾/);
    await click('.river-theatre button:first-child');assert.match(await p.innerText('.river-theatre strong'),/十七/);
    await click('[data-story=deploy]');await waitTrack(1);
    await p.waitForSelector(touch?'#pilot-pad':'#eyes[data-locked=true]');
    const cdp=await p.context().newCDPSession(p);
    if(touch){
      const r=await p.locator('[data-slot=basic]').boundingBox();
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1}]});
    }else await p.mouse.down();
    await p.waitForFunction(()=>g.units[0].draw?.power===1);
    assert.equal(await p.evaluate(()=>g.events.filter(e=>e.kind==='swing').length),0);
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else await p.mouse.up();
    await p.waitForFunction(()=>g.events.some(e=>e.kind==='release'&&e.power===1)&&g.defeated===1);
    if(!touch){
      await p.waitForFunction(()=>!g.units[0].nextAttack);
      await p.keyboard.down('j');await p.waitForFunction(()=>g.units[0].draw?.power>.15);
      await p.keyboard.press('Escape');await p.keyboard.up('j');
      assert(await p.evaluate(()=>!g.units[0].draw&&g.units[0].pendingPower==null));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',file,touch?'touch':'mouse','music playback, mute, crossfade, story animation and charge release');
  }catch(err){
    console.log(errors.slice(0,4),await p.evaluate(()=>[music.map(a=>[a.error?.message,a.currentTime,a.paused,a.volume]),g.stageIndex,g.phase,g.units[0].draw,g.defeated]));
    throw err;
  }finally{await p.close();}
}
(async()=>{
  const b=await chromium.launch(process.env.MARCHWARD_CHROMIUM?{executablePath:process.env.MARCHWARD_CHROMIUM}:{});
  try{for(const mobile of [false,true])await test(b,mobile);}
  finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
