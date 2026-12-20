const walkToHero=require('./walk-to-hero.cjs');
// Run with --browser to also check the report UI in Chromium.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
require('./dist/engine.js');

const state=g=>JSON.stringify([g.orders,g.troops.map(u=>[u.home,u.path]),g.battle.notice,g.battle.noticeUntil]);
function battle(stage){
  const g=new MarchGame(stage);
  g.start();assert.ok(g.openOrders());return g;
}
{
  const g=battle(0),initial=state(g);
  assert.equal(g.orderCompany({x:20,y:40},g.company,false,99),false);
  assert.equal(g.undoOrder(),false);
  g.toggleEscort();
  const escort=state(g);
  g.orderLane((g.line+1)%3);
  assert.ok(g.orders.infantry.escort);
  assert.ok(g.undoOrder());assert.equal(state(g),escort);
  assert.ok(g.undoOrder());assert.equal(state(g),initial);
  g.orderCompany(g.battle.flags[1],'infantry',false,1);
  g.resumeCommand();g.tick(3);g.openOrders();
  assert.equal(g.undoOrder(),false);
  const underway=state(g);
  g.orderCompany(g.battle.flags[0],'infantry',false,0);
  g.selectCompany('archers');g.toggleEscort();
  assert.ok(g.undoOrder());assert.ok(g.undoOrder());
  assert.equal(g.company,'infantry');assert.equal(state(g),underway);
  for(let i=0;i<40;i++)g.toggleEscort();
  assert.equal(g.orderHistory.length,32);
}
for(const stage of [0,10,22]){
  const g=battle(stage);
  for(const [key,lane] of [['infantry',1],['archers',1],['scouts',2]]){
    assert.ok(g.orderCompany(g.battle.flags[lane],key,false,lane));
  }
  g.resumeCommand();g.tick(200);
  const {frames,moments,totals,won}=g.record;
  assert.equal(g.phase,'won');assert.ok(won);
  assert.equal(frames[0].time,0);assert.equal(frames.at(-1).time,g.elapsed);
  assert.equal(moments.at(-1).time,g.elapsed);
  for(let i=1;i<frames.length;i++)assert.ok(frames[i].time>frames[i-1].time);
  for(const {time,label} of moments){
    const f=frames.find(f=>f.time===time);
    assert.ok(f,label);
    if(label.includes('赫嵐'))assert.equal(f.general,-1);
    if(label.includes('升起我方'))assert.ok(f.flags.includes(1));
  }
  assert.equal(Object.values(totals).reduce((n,t)=>n+t.damage,0),g.mobs.reduce((n,m)=>n+m.maxHp-m.hp,0));
  assert.equal(Object.values(totals).reduce((n,t)=>n+t.defeated,0),g.mobs.filter(m=>!m.hp).length);
}
console.log('PASS: undo, remaining paths, escort, milestone timing and battle totals');

async function browserTest(){
  const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
  const browser=await chromium.launch({executablePath:process.env.MARCHWARD_CHROMIUM});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}});
    p.setDefaultTimeout(7000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      let impl;
      Object.defineProperty(globalThis,'MarchGame',{get:()=>impl,set:C=>impl=class extends C{
        constructor(...args){super(...args);globalThis.g=this;}
      }});
    });
    const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';
    await p.goto(pathToFileURL(path.join(__dirname,file)).href);
    await p.keyboard.press('f');await walkToHero(p);await p.click('#other-modes');await p.click('#expedition-enter');await p.keyboard.press('2');
    await p.click('[data-flag="1"]');
    assert.equal(await p.evaluate(()=>g.company),'archers');
    await p.keyboard.press('z');assert.ok(await p.isHidden('#undo-order'));
    assert.equal(await p.evaluate(()=>g.orders.archers.goal),null);
    for(const [key,lane] of [[1,1],[2,1],[3,2]]){
      await p.keyboard.press(String(key));await p.click('[data-flag="'+lane+'"]');
    }
    await p.evaluate(()=>{g.resumeCommand();g.tick(190);});
    await p.waitForSelector('#journey-report');await p.keyboard.press('b');
    await p.waitForSelector('[data-action="review"]');
    const progress=()=>p.evaluate(()=>JSON.stringify([g.elapsed,g.practiceXP,g.completed,g.record.frames.length,{...localStorage}]));
    const before=await progress();
    await p.click('[data-action="review"]');
    await p.click('#review-speed');assert.equal(await p.textContent('#review-speed'),'4×');
    await p.click('#review-play');await p.waitForFunction(()=>+document.querySelector('#review-time').value>0);
    await p.locator('[data-moment]').last().click();
    assert.equal(await p.textContent('#review-play'),'重播');
    await p.locator('#review-time').press('Home');
    assert.equal(await p.inputValue('#review-time'),'0');
    assert.equal(await p.textContent('[data-headcount="infantry"]'),'16');
    await p.click('#review-back');assert.equal(await progress(),before);
    await p.click('[data-action="home"]');await p.click('#other-modes');await p.click('#last-review');
    await p.waitForSelector('#review-time');
    await p.reload();assert.ok(await p.isHidden('#last-review'));
    assert.deepEqual(errors,[]);
    console.log('PASS:',file,'hotkeys, playback, seeking, unchanged progress and session lifetime');
  }finally{await browser.close();}
}
if(process.argv.includes('--browser'))browserTest().catch(e=>{console.error(e);process.exitCode=1;});
