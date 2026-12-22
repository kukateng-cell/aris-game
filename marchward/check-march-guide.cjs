// Isolated saves. Use the final training gate on desktop and a returning
// graduate on touch, then follow the actual highlighted orders to victory.
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const walkToHero=require('./walk-to-hero.cjs');
const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';

async function check(browser,touch){
  const p=await browser.newPage({viewport:touch?{width:568,height:320}:{width:1280,height:720},
    isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  p.setDefaultTimeout(12000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const click=sel=>touch?p.tap(sel):p.click(sel);
  const cue=step=>p.waitForSelector('#lesson-hud.march[data-step='+step+']');
  const shot=async name=>{
    if(process.env.MARCHWARD_PREVIEW_DIR)await p.screenshot({path:path.join(process.env.MARCHWARD_PREVIEW_DIR,(touch?'touch-':'')+name+'.png')});
  };
  await p.addInitScript(touch=>{
    let game;
    Object.defineProperty(window,'MarchGame',{get:()=>game,set:Base=>{
      game=class extends Base{constructor(...args){super(...args);window.testGame=this;}};
    }});
    localStorage.setItem('marchward-progress',JSON.stringify({selectedType:'spearman',
      completed:[6,7,8],trainedTypes:touch?['guard','spearman']:['guard'],
      primaryUnlockedTypes:['guard','spearman'],mobilityUnlockedTypes:['guard','spearman']}));
    localStorage.setItem('marchward-music','0');
  },touch);
  await p.goto(pathToFileURL(path.resolve(__dirname,file)).href);
  await click('#upload');await walkToHero(p,'spearman',touch);await click('#home-enter');
  if(!touch){
    await p.waitForSelector('#coach-demo[data-action=mobility]');
    assert.equal(await p.evaluate(()=>testGame.stageIndex),8);
    await p.evaluate(()=>testGame.finish('won','training fixture'));
    await p.waitForSelector('#journey-report');
    await p.keyboard.down('w');await cue('select');await p.keyboard.up('w');
  }
  await cue('select');
  assert.deepEqual(await p.evaluate(()=>[testGame.phase,testGame.stageIndex,testGame.elapsed]),['command',0,0]);
  if(touch){
    await click('#coach-hide');await p.waitForSelector('#lesson-hud.march',{state:'detached'});
    await click('#touch-lesson');await click('[data-action=coach]');
  }else{
    await p.keyboard.press('h');assert(await p.isHidden('#coach-hand'));
    await p.keyboard.press('h');
  }
  await cue('select');
  await click('[data-company=archers]');await cue('destination');
  await click('[data-flag="0"].coached');await cue('select');
  await click('#undo-order');
  await p.waitForFunction(()=>!testGame.orders.archers.goal);
  await click('#main-action');await cue('orders');
  if(touch)await click('#troop-map.coached');else await p.keyboard.press('m');
  await cue('select');
  for(const [key,lane] of [['infantry',1],['archers',0],['scouts',2]]){
    await click('[data-company='+key+'].coached');
    await cue('destination');
    await p.waitForSelector('[data-flag="'+lane+'"].coached');
    if(key==='infantry'){
      await shot('march-bridge');
      if(!touch){
        const frame=()=>p.evaluate(()=>document.querySelector('.march-preview').toDataURL());
        const before=await frame();await p.waitForTimeout(160);
        assert.notEqual(before===await frame(),true,'paused preview should animate');
      }
      const {x,y}=await p.evaluate(()=>{
        const rect=document.querySelector('#map-scene').getBoundingClientRect(),f=testGame.battle.flags[1];
        return {x:rect.x+rect.width*f.x/100,y:rect.y+rect.height*f.y/100-12};
      });
      if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
    }else await click('[data-flag="'+lane+'"].coached');
    assert(await p.evaluate(({key,lane})=>{
      const o=testGame.orders[key],f=testGame.battle.flags[lane];
      return o.lane===lane&&o.goal.x===f.x&&o.goal.y===f.y;
    },{key,lane}));
  }
  await cue('march');await shot('march-launch');
  await click('#watch-army.coached');await cue('watch');
  await p.evaluate(()=>testGame.tick(3.1));await cue('join');await shot('march-watch');
  await click('#main-action.coached');await p.waitForSelector(touch?'#pilot-pad':'#eyes[data-locked=true]');
  await p.waitForFunction(()=>['advance','turn','attack'].includes(document.querySelector('#lesson-hud').dataset.step));
  if(touch)await click('#switch-view');
  await shot('march-spear');
  if(!touch){
    await p.keyboard.down('w');
    const reached=await p.evaluate(()=>{
      const g=testGame,u=g.units[0];
      for(let i=0;i<360&&u.x<59.5&&g.phase==='running';i++)g.tick(1/30);
      return u.x>=59.5&&Math.abs(u.y-55)<3.1;
    });
    await p.keyboard.up('w');
    assert(reached,'moving ahead from spawn should cross the bridge');
    // Pull the spearman back behind the shield line before watching the
    // army. Leaving the hero idle inside the enemy formation can end the run.
    await p.keyboard.down('s');await p.keyboard.press('Shift');
    const withdrew=await p.evaluate(()=>{
      const g=testGame,u=g.units[0];
      for(let i=0;i<180&&u.x>42&&g.phase==='running';i++)g.tick(1/30);
      return u.hp>0&&u.x<=42;
    });
    await p.keyboard.up('s');
    assert(withdrew,'spearman should be able to retreat across the bridge');
  }
  if(touch)await click('#troop-map');else await p.keyboard.press('m');
  await cue('march');await click('#watch-army.coached');
  await p.evaluate(()=>{const g=testGame;for(let i=0;i<900&&g.phase==='running'&&!g.battle.flags.some(f=>f.owner===1);i++)g.tick(1/30);});
  await p.waitForFunction(()=>testGame.battle.enemyMorale<100||testGame.phase==='lost');
  assert(await p.evaluate(()=>testGame.battle.enemyMorale<100),'allied flags must reduce enemy morale');
  await shot('march-capture');
  await p.evaluate(()=>{const g=testGame;for(let i=0;i<4500&&g.phase==='running';i++)g.tick(1/30);});
  await p.waitForSelector('#journey-report');
  assert.equal(await p.evaluate(()=>testGame.phase),'won');
  assert(await p.isHidden('.march-preview'));
  assert(await p.isHidden('#coach-hand'));
  assert.deepEqual(errors,[]);
  console.log('PASS',file,touch?'touch':'keyboard','training to orders, flexible deployment, undo, preview, march, hero view, flag and victory');
  await p.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.MARCHWARD_CHROMIUM});
  try{for(const touch of [false,true])await check(browser,touch);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
