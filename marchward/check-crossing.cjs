const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
require('./dist/engine.js');

function ledger(){
  const g=new MarchGame(6);
  assert.equal(g.exchangeSilver(),0);
  assert.equal(g.changeWeapon('ranger'),false);
  assert.ok(g.changeWeapon('guard'));
  assert.equal(g.credit,0);
  assert.ok(g.start());
  assert.equal(g.changeWeapon('guard'),false);
  g.finish('lost','fixture');
  assert.equal(g.silver.length,0);
  for(const first of [true,false]){
    g.reset(6);g.start();g.finish('won','fixture');
    assert.equal(g.earnedSilver,first);
    assert.equal(g.exchangeSilver(),first?3:0);
  }
  const completed=[...MarchGame.campaign,...MarchGame.provinces.map(p=>p.id),9,29];
  const old=new MarchGame(6,{completed});
  assert.equal(old.silver.length,16);
  assert.equal(old.exchangeSilver(),48);
  for(const type of Object.keys(MarchGame.relics)){
    old.reset(6);assert.ok(old.setType(0,type));
    const base=old.basicDamage(type);
    assert.ok(old.changeWeapon(type));
    const balance=old.credit;
    assert.ok(old.changeWeapon(type));
    assert.equal(old.basicDamage(type),base);
    assert.ok(old.changeWeapon(type));
    assert.equal(old.credit,balance);
    old.start();
    const hero=old.units[0],foe=old.mobs[0];
    foe.x=hero.x+1;foe.y=hero.y;foe.hp=200;old.yaw=0;
    old.prepareStrike(hero,'basic',.36,.86);
    old.advanceHeroAttack(hero,.3);assert.equal(foe.hp,200);
    old.advanceHeroAttack(hero,.06);assert.equal(200-foe.hp,base+MarchGame.relics[type].bonus);
  }
  const saved=new MarchGame(6,{completed,crossing:old.crossing});
  assert.equal(saved.credit,old.credit);
  assert.equal(saved.exchangeSilver(),0);
  assert.equal(saved.crossing.equipped.length,7);
  const bad=new MarchGame(6,{completed:[3],crossing:{traded:[3,3,28],owned:['unknown','guard','guard','ranger'],equipped:['ranger','guard']}});
  assert.deepEqual(bad.crossing.traded,[3]);
  assert.deepEqual(bad.crossing.owned,['guard']);
  assert.equal(bad.changeWeapon('ranger'),false);
}

async function test(browser,mobile){
  const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:568,height:320}:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';
  await page.goto(pathToFileURL(path.resolve(__dirname,file)).href);
  const click=sel=>mobile?page.tap(sel):page.click(sel);
  const act=key=>click('[data-cross="'+key+'"]');
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('marchward-progress')));
  const fits=async()=>assert.ok(await page.locator('#dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await click('#home-story');await fits();
  await act('next');await page.reload();await click('#home-story');
  assert.match(await page.locator('#dialog-title').innerText(),/筷子/);
  await act('next');await act('next');
  await click('[data-story="charm"]');
  await fits();await act('travel');await fits();
  await act('forge');await act('travel');await act('back');
  assert.match(await page.locator('.ink-goal').innerText(),/夜班鋼劍/);
  await page.reload();
  assert.match(await page.locator('#home-weapon').innerText(),/夜班鋼劍/);
  // An existing campaign at the recruiting chapter, with no ledger yet.
  await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('marchward-progress'));
    s.completed=[6,7,8,0,1,2,3];s.story={id:3,page:'after',ferry:'aid',seen:[0,1,2,3]};
    delete s.crossing;
    localStorage.setItem('marchward-progress',JSON.stringify(s));
  });
  await page.reload();await click('#home-story');await act('skip');
  const bookmark=(await save()).story;
  await click('[data-story="charm"]');await act('travel');
  await act('exchange');assert(await page.locator('[data-cross="exchange"]').isDisabled());
  await act('pick-ranger');await act('forge');await act('travel');await act('learn');await act('back');
  assert.deepEqual((await save()).story,bookmark);
  await page.reload();
  const s=await save();
  assert.equal(s.selectedType,'ranger');
  assert.deepEqual(s.crossing.equipped,['ranger']);
  assert.equal(s.crossing.traded.length,7);
  await click('#home-charm');await act('travel');await act('pick-ranger');await fits();
  assert(await page.locator('[data-cross="exchange"]').isDisabled());
  await act('travel');await act('train');
  await page.waitForSelector('#battle-screen');
  assert.deepEqual((await save()).story,bookmark);
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  ledger();
  const browser=await chromium.launch(process.env.MARCHWARD_CHROMIUM?{executablePath:process.env.MARCHWARD_CHROMIUM}:{});
  try{for(const mobile of [false,true])await test(browser,mobile);}
  finally{await browser.close();}
  console.log('PASS seven weapon bonuses, trading, prologue, bookmarks, training, old saves and touch controls');
})().catch(err=>{console.error(err);process.exitCode=1;});
