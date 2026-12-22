const walkToHero=require('./walk-to-hero.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
require('./dist/engine.js');

function memories(){
  const g=new MarchGame(6);
  assert.equal(g.memoryPoints,1);
  assert.equal(g.toggleMemory('ranger'),false);
  assert.ok(g.toggleMemory('guard'));
  assert.equal(g.memoryPoints,0);
  assert.ok(g.start());
  assert.equal(g.toggleMemory('guard'),false);
  g.finish('lost','fixture');
  assert.equal(g.memoryPoints,0);
  for(const first of [true,false]){
    g.reset(6);g.start();g.finish('won','fixture');
    assert.equal(g.earnedMemory,first);
    assert.equal(g.memoryPoints,1);
  }
  const completed=[...MarchGame.campaign,...MarchGame.provinces.map(p=>p.id),9,29];
  const old=new MarchGame(6,{completed});
  assert.equal(old.memoryPoints,17);
  for(const type of Object.keys(MarchGame.memories)){
    old.reset(6);assert.ok(old.setType(0,type));
    const base=old.basicDamage(type);
    assert.ok(old.toggleMemory(type));
    const balance=old.memoryPoints;
    assert.ok(old.toggleMemory(type));
    assert.equal(old.basicDamage(type),base);
    assert.ok(old.toggleMemory(type));
    assert.equal(old.memoryPoints,balance);
    old.start();
    const hero=old.units[0],foe=old.mobs[0];
    foe.x=hero.x+1;foe.y=hero.y;foe.hp=200;old.yaw=0;
    old.prepareStrike(hero,'basic',.36,.86);
    old.advanceHeroAttack(hero,.3);assert.equal(foe.hp,200);
    old.advanceHeroAttack(hero,.06);assert.equal(200-foe.hp,base+MarchGame.memories[type].bonus);
  }
  const saved=new MarchGame(6,{completed,hall:old.hall});
  assert.equal(saved.memoryPoints,old.memoryPoints);
  assert.equal(saved.hall.active.length,14);
  const bad=new MarchGame(6,{completed:[3,3,9],hall:{awakened:['unknown','guard','guard','ranger'],active:['ranger','guard']}});
  assert.deepEqual(bad.hall,{awakened:['guard'],active:['guard']});
  assert.equal(bad.toggleMemory('warden'),false);
  assert.equal(bad.toggleMemory('ranger'),false);
  const migrated=new MarchGame(6,{completed:[6,7,8,3],crossing:{traded:[6,7],owned:['guard','ranger'],equipped:['ranger']}});
  assert.deepEqual(migrated.hall,{awakened:['guard','ranger'],active:['ranger']});
  assert.equal(migrated.memoryPoints,2);
}

async function test(browser,mobile){
  const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:568,height:320}:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';
  await page.goto(pathToFileURL(path.resolve(__dirname,file)).href);
  const click=sel=>mobile?page.tap(sel):page.click(sel);
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('marchward-progress')));
  const upload=async()=>{
    assert(await page.isVisible('#modern-screen'));
    assert(await page.isHidden('#home-screen'));
    assert(await page.isHidden('#battle-screen'));
    if(mobile)await click('#upload');
    else await page.keyboard.press('f');
    await page.waitForSelector('#hall-walk');
    assert(await page.isHidden('#home-enter'));
    await page.keyboard.press('e');
    assert(await page.isHidden('#resume-walk'));
    assert(await page.isHidden('#modern-screen'));
    assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false);
  };
  await click('#night-log');
  assert.match(await page.innerText('.journal'),/你的身體會留在原處/);
  await page.keyboard.press('f');
  assert(await page.isHidden('#transfer'));
  await click('#close-dialog');
  await click('#night-radio');
  assert.match(await page.innerText('.journal'),/三長兩短/);
  await click('[data-action="close"]');
  if(!mobile){
    await page.keyboard.down('f');await page.keyboard.down('f');await page.keyboard.up('f');
    assert(await page.isVisible('#transfer'));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1000);
    assert(await page.isHidden('#transfer'));
  }
  await upload();
  if(mobile){
    for(const [width,height] of [[667,280],[844,390],[568,320]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>document.querySelector('#hall-floor').width===Math.round(innerWidth*Math.min(devicePixelRatio,2)));
      assert.deepEqual(await page.evaluate(()=>Array.from(document.querySelectorAll('#hall-view button')).filter(b=>{
        const r=b.getBoundingClientRect();
        if(!r.width)return false;
        return r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth||
          !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      }).map(b=>b.id||b.textContent)),[]);
    }
  }
  assert.equal(await page.locator('[data-hero]').count(),3);
  assert.equal(await page.locator('[data-preview]').count(),4);
  if(!mobile){
    // The floor responds even under the movement hint. Redirect an approach
    // while passing a plinth and ensure E cannot bind to it on the way.
    await page.mouse.click(640,445);
    await page.waitForSelector('#hall-entrance');
    await page.waitForFunction(()=>!document.querySelector('#walk-hint').textContent.includes('正在'));
    await page.mouse.click(640,685);
    await page.waitForSelector('#hall-entrance',{state:'hidden'});
    await page.waitForFunction(()=>!document.querySelector('#walk-hint').textContent.includes('正在'));
    await click('[data-hero=guard]');
    await page.waitForSelector('[data-hero=guard].in-reach');
    await click('[data-hero=mage]');
    await page.keyboard.press('e');
    assert(await page.isHidden('#home-enter'));
    await page.waitForSelector('[data-hero=mage].in-reach');
    await page.keyboard.down('ArrowDown');
    await page.waitForSelector('#sync-hero',{state:'hidden'});
    await page.keyboard.up('ArrowDown');
    await page.keyboard.press('r');
    await page.waitForSelector('#hall-entrance',{state:'hidden'});
    await page.waitForFunction(()=>!document.querySelector('#walk-hint').textContent.includes('正在'));
  }
  await click('[data-preview="warden"]');
  await page.waitForSelector('[data-preview="warden"].in-reach');
  await click('#sync-hero');
  assert.match(await page.innerText('.unlock-note'),/霧松爭旗戰/);
  await click('#close-dialog');
  assert(await page.isVisible('#hall-walk'));
  if(mobile)await click('#hall-entrance');else await page.keyboard.press('r');
  await page.waitForSelector('#hall-entrance',{state:'hidden'});
  await page.waitForFunction(()=>!document.querySelector('#walk-hint').textContent.includes('正在'));
  if(mobile){
    const stick=await page.locator('#hall-stick').boundingBox();
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:stick.x+stick.width*.5,y:stick.y+stick.height*.15,id:1}]});
    await page.waitForSelector('[data-hero=guard].in-reach');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await click('#sync-hero');
  }else{
    await page.keyboard.down('w');
    await page.waitForSelector('[data-hero=guard].in-reach');
    await page.keyboard.up('w');
    await page.keyboard.press('e');
  }
  await page.waitForSelector('#resume-walk');
  await click('#home-memory');await click('[data-memory]');
  assert.match(await page.innerText('#home-attack'),/30/);
  assert.deepEqual((await save()).hall.active,['guard']);
  await click('#resume-walk');
  await click('[data-hero=ranger]');
  await page.waitForSelector('[data-hero=ranger].in-reach');
  assert.equal((await save()).selectedType,'guard');
  await click('#sync-hero');
  assert.equal((await save()).selectedType,'ranger');
  await click('#home-story');
  assert.match(await page.innerText('.ink-page'),/森林遊俠/);
  await click('[data-story="home"]');
  if(mobile)await click('#disconnect');
  else{
    await page.keyboard.press('Escape');
    assert(await page.isVisible('#hall-walk'));
    await page.keyboard.press('Escape');
  }
  await upload();
  assert.equal(await page.textContent('#home-hero-name'),'森林遊俠');
  await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('marchward-progress'));
    s.version=7;s.completed=[6,7,8,0,1,2,3];s.story={id:3,page:'after',ferry:'aid',seen:[0,1,2,3]};
    s.crossing={intro:2,traded:[6,7],owned:['ranger'],equipped:['ranger']};
    delete s.hall;
    localStorage.setItem('marchward-progress',JSON.stringify(s));
  });
  await page.reload();await upload();
  await walkToHero(page,'ranger',mobile);
  const s=await save();
  assert.equal(s.version,8);assert.ok(!s.crossing);
  assert.deepEqual(s.hall.active,['ranger']);
  assert.equal(await page.innerText('#memory-count'),'6');
  assert.equal(await page.innerText('#home-attack'),'普攻 22');
  await click('#home-story');
  await click('[data-story="index"]');await click('[data-story="read-3"]');
  assert.match(await page.innerText('.ink-setting'),/兩個晚弦/);
  await click('[data-story="after"]');await click('[data-story="home"]');
  assert.deepEqual((await save()).story,s.story);
  await click('#home-enter');
  await page.waitForSelector('#battle-screen');
  assert.deepEqual((await save()).story,s.story);
  assert.match(await page.textContent('#roster'),/森林遊俠/);
  await page.keyboard.press('f');
  assert(await page.isHidden('#modern-screen'));
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  memories();
  const browser=await chromium.launch(process.env.MARCHWARD_CHROMIUM?{executablePath:process.env.MARCHWARD_CHROMIUM}:{});
  try{for(const mobile of [false,true])await test(browser,mobile);}
  finally{await browser.close();}
  console.log('PASS memory bonuses, upload, cancellation, walking, proximity, locked plinths, selection, bookmarks, old saves and touch controls');
})().catch(err=>{console.error(err);process.exitCode=1;});
