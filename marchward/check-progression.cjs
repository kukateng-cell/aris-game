const walkToHero=require('./walk-to-hero.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
async function main(){
  const browser=await chromium.launch({headless:true,...(process.env.MARCHWARD_CHROMIUM?{executablePath:process.env.MARCHWARD_CHROMIUM}:{})});
  const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));
  const shot=async name=>{if(process.env.MARCHWARD_PREVIEW_DIR)await p.screenshot({path:path.join(process.env.MARCHWARD_PREVIEW_DIR,name+'.png')});};
  const locked=async()=>p.waitForFunction(()=>!!document.pointerLockElement && document.getElementById('mouse-lock-overlay').hidden);
  const upload=async()=>{await p.keyboard.press('f');await p.waitForSelector('#home-screen');await walkToHero(p,await p.evaluate(()=>testGame.chosenType));};
  const more=async()=>p.click('#other-modes');
  const enter=async()=>{await p.locator('#home-enter:visible,#route-enter:visible').click();
    if(await p.evaluate(()=>testGame.stageIndex===0&&!testGame.completedStages.includes(0))){
      assert.equal(await p.evaluate(()=>testGame.phase),'command');
      await p.click('#main-action');
    }
    try{await p.waitForFunction(()=>!!document.pointerLockElement && document.getElementById('mouse-lock-overlay').hidden,{},{timeout:1800});}catch{await p.locator('#capture-mouse').click();await locked();}};
  const clear=async()=>{
    await p.evaluate(()=>{const g=testGame;for(let i=0;i<12&&g.phase==='running';i++){
      const living=g.mobs.filter(m=>m.hp);if(!living.length&&g.wave===g.waveCount)break;
      for(const m of living)g.hitTarget('attack',g.units[0],1000,'test fixture',m);g.tick(3);
    }});await p.waitForTimeout(80);
  };
  const report=async()=>{await p.locator('#journey-report').waitFor();await p.keyboard.press('b');await p.locator('#dialog[data-view=result]').waitFor();};
  const home=async()=>{await p.locator('[data-action="home"]').click();await p.locator('#home-screen').waitFor({state:'visible'});assert(await p.locator('#battle-screen').isHidden());assert.equal(await p.evaluate(()=>!!document.pointerLockElement),false);};
  try{
    await p.addInitScript(()=>{let value;Object.defineProperty(globalThis,'MarchGame',{configurable:true,get(){return value;},set(Original){value=class extends Original{constructor(...args){super(...args);globalThis.testGame=this;}};}});});
    await p.addInitScript(()=>{window.noiseStarts=0;const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.noiseStarts++;return start.apply(this,args);};});
    const filename=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';await p.goto(pathToFileURL(path.join(__dirname,filename)).href);
    await upload();
    assert(await p.locator('#home-screen').isVisible());assert(await p.locator('#battle-screen').isHidden());
    assert.equal(await p.locator('html').getAttribute('lang'),'zh-Hant');
    await p.locator('#home-trials').click();
    assert.equal(await p.locator('.trial-row').count(),5);
    await p.locator('.trial-row').last().click();
    assert.equal(await p.locator('.trial-foes img').count(),3);
    await p.locator('[data-deploy="33"]').click();await locked();
    assert(await p.evaluate(()=>testGame.stage.trial==='crown'&&testGame.mobs.length===3&&!testGame.troops.length));
    await p.keyboard.press('Escape');await p.locator('#battle-home').click();
    await more();await p.locator('#plain-map').click();
    assert.equal(await p.locator('.map-battle').count(),12);
    await p.locator('.map-battle').first().click();
    await p.locator('[data-deploy="10"]').click();
    assert(await p.evaluate(()=>testGame.phase==='command'&&testGame.stage.plain));
    await p.locator('[data-flag="1"]').click();
    await p.locator('#watch-army').click();
    await p.waitForFunction(()=>testGame.elapsed>.15);
    await p.locator('#watch-army').click();
    await p.keyboard.press('m');await locked();
    await p.keyboard.press('v');await p.waitForTimeout(150);
    await p.keyboard.press('Escape');await p.locator('#battle-home').click();
    await more();await p.locator('#home-atlas').click();assert.equal(await p.locator('[data-brief]').count(),37);
    for(let i=0;i<34;i++){
      await p.locator('[data-brief="'+i+'"]').click();
      assert.equal(await p.locator('.brief-steps li').count(),i>=29?2:3);
      assert.equal(await p.locator('[data-deploy]').count(),(i>=10&&i<=23)||i>=29||[0,6,9].includes(i)?1:0);
      await p.locator('#close-dialog').click();await p.locator('#home-atlas').click();
    }
    await p.locator('[data-brief="9"]').click();await p.locator('[data-deploy="9"]').click();
    assert.equal(await p.evaluate(()=>testGame.stageIndex),9);assert(await p.locator('#lesson-hud').isVisible());
    await p.keyboard.press('Escape');await p.locator('#battle-home').click();
    await more();await p.locator('#home-tutorial').click();assert(await p.locator('[data-deploy="6"]').isVisible());
    await p.locator('#close-dialog').click();
    assert.deepEqual(await p.evaluate(()=>testGame.unlockedTypes),['guard','ranger','mage',...await p.evaluate(()=>Object.keys(MarchGame.forms))]);assert.equal(await p.locator('#home-heroes [data-hero]:enabled').count(),3);
    assert.equal(await p.locator('[data-home-stage]:enabled').count(),2);await shot('home-fresh');
    assert.equal(await p.locator('.route-stop:visible').count(),3);assert.match(await p.locator('#route-caption').innerText(),/下一站/);
    await p.locator('#route-next').click();assert.equal(await p.locator('#route-name').innerText(),'北境大會戰');
    await p.locator('#route-next').click();assert.equal(await p.locator('#route-name').innerText(),'林地與星陣');
    await p.locator('#route-back').click();assert(await p.locator('[data-home-stage="6"]').isVisible());
    await p.setViewportSize({width:390,height:844});await shot('home-mobile');assert.equal(await p.evaluate(()=>document.getElementById('home-screen').scrollWidth<=innerWidth),true);await p.setViewportSize({width:1440,height:900});
    await enter();assert.equal(await p.locator('#roster [data-unit]').count(),1);
    assert(await p.locator('.skill-action').isHidden());assert(await p.locator('#aux-skills').isHidden());assert(await p.locator('.movement-status').isHidden());
    await p.keyboard.press('r');await p.keyboard.press('t');assert.deepEqual(await p.evaluate(()=>testGame.units[0].auxCooldowns),{secondary:0,ultimate:0});
    await p.keyboard.press('Shift');await p.keyboard.press('e');await p.waitForTimeout(100);
    assert.equal(await p.evaluate(()=>testGame.units[0].evade),null);assert.equal(await p.evaluate(()=>testGame.units[0].nextSkill),0);
    await p.keyboard.down('w');await p.waitForFunction(()=>Math.hypot(testGame.target.x-testGame.units[0].x,(testGame.target.y-testGame.units[0].y)/1.95)<3);await p.keyboard.up('w');await p.waitForFunction(()=>document.getElementById('lesson-count').textContent.includes('2 / 3'));
    await p.mouse.click(720,450);await p.waitForFunction(()=>testGame.mobs[0].hp<40);
    await p.waitForFunction(()=>window.noiseStarts>=2&&testGame.events.some(e=>e.kind==='attack'&&e.impact==='metal'&&e.amount>0));
    await clear();await report();assert.equal(await p.evaluate(()=>testGame.practiceXP.guard),30);assert(await p.evaluate(()=>testGame.learned('guard')));
    await home();assert(await p.locator('[data-home-stage="8"]').isDisabled());assert(await p.locator('[data-home-stage="0"]').isEnabled());
    await enter();assert.equal(await p.evaluate(()=>testGame.stageIndex),7);await clear();assert.equal(await p.evaluate(()=>testGame.phase),'running');
    assert.equal(await p.evaluate(()=>testGame.mobilityLearned('guard')),false);
    await p.mouse.click(720,450,{button:'right'});await report();assert(await p.evaluate(()=>testGame.mobilityLearned('guard')));
    await home();await enter();assert.equal(await p.evaluate(()=>testGame.stageIndex),8);
    await clear();assert.equal(await p.evaluate(()=>testGame.phase),'running');await p.keyboard.press('Shift');await report();
    assert(await p.evaluate(()=>testGame.trainingComplete('guard')));assert.equal(await p.evaluate(()=>testGame.practiceXP.guard),120);
    await home();await shot('home-graduated');await enter();assert.equal(await p.evaluate(()=>testGame.stageIndex),0);
    assert.deepEqual(await p.evaluate(()=>testGame.units.map(u=>u.type)),['guard']);await shot('single-swordsman');
    await p.keyboard.press('Escape');await p.locator('#battle-home').click();await walkToHero(p,'spearman');
    assert.equal(await p.evaluate(()=>testGame.units[0].type),'spearman');assert(await p.locator('[data-home-stage="0"]').isEnabled());assert(await p.locator('[data-home-stage="7"]').isDisabled());
    await enter();assert.equal(await p.evaluate(()=>testGame.stageIndex),6);assert.deepEqual(await p.evaluate(()=>testGame.units.map(u=>u.type)),['spearman']);
    await clear();await report();await home();await enter();await p.keyboard.press('e');await p.waitForFunction(()=>testGame.lessonUsed.primary);await clear();await report();
    await home();await enter();await p.keyboard.press('Shift');await p.waitForFunction(()=>testGame.lessonUsed.mobility);await clear();await report();await home();
    assert(await p.evaluate(()=>testGame.trainingComplete('spearman')));await p.reload();await upload();assert.equal(await p.evaluate(()=>testGame.chosenType),'spearman');assert.equal(await p.locator('#roster [data-unit]').count(),1);
    console.log('PASS: main menu, mobile layout, three starter heroes, solo stages, actual basic attacks, campaign-gated right-click/Shift and independent hero training with saved selection');
    await enter();await p.evaluate(()=>testGame.finish('lost','test'));await p.locator('dialog[open]').waitFor();await home();assert(await p.locator('#home-screen').isVisible());
    await p.evaluate(()=>{const types=Object.keys(MarchGame.types);localStorage.setItem('marchward-progress',JSON.stringify({version:3,completed:[0,1,2,3,4,5,6,7,8],practiceXP:Object.fromEntries(types.map(t=>[t,120])),mobilityUnlockedTypes:types,trainedTypes:types}));});
    await p.reload();await upload();assert.equal(await p.locator('#home-heroes [data-hero]:enabled').count(),7);assert.equal(await p.locator('#roster [data-unit]').count(),1);
    await p.waitForFunction(()=>Array.from(document.querySelectorAll('#home-heroes img')).every(img=>img.complete&&img.naturalWidth>0));
    await walkToHero(p,'knight');await enter();assert.deepEqual(await p.evaluate(()=>testGame.units.map(u=>u.type)),['knight']);await p.mouse.click(720,450);await shot('solo-mounted-knight');
    await p.keyboard.press('Escape');await p.locator('#battle-home').click();
    await walkToHero(p,'ranger');await more();await p.locator('#route-prev').click();await p.locator('[data-home-stage="6"]').click();await enter();assert.deepEqual(await p.evaluate(()=>testGame.units.map(u=>u.type)),['ranger']);
    await p.keyboard.press('Escape');await p.locator('#battle-home').click();await shot('home-full-collection');
    console.log('PASS: defeat and mid-battle return, legacy unlock migration, seven hero portraits, mounted rendering, ranger-only training');
    await p.locator('#home-sound').click();assert.equal(await p.locator('#home-sound').getAttribute('aria-pressed'),'false');await p.reload();await upload();assert.equal(await p.locator('#home-sound').getAttribute('aria-pressed'),'false');
    await more();await p.locator('#route-prev').click();await p.locator('[data-home-stage="6"]').click();await enter();await p.keyboard.press('j');await p.waitForTimeout(350);assert.equal(await p.evaluate(()=>window.noiseStarts),0);
    assert(await p.locator('.skill-action').isHidden());assert(await p.locator('#aux-skills').isHidden());
    assert.deepEqual(errors,[]);
  }catch(error){console.error('State:',await p.evaluate(()=>({stage:testGame.stageIndex,phase:testGame.phase,xp:testGame.practiceXP,used:testGame.lessonUsed,locked:!!document.pointerLockElement})).catch(()=>null));throw error;}
  finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
