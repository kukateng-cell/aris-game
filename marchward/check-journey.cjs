const walkToHero=require('./walk-to-hero.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
require('./dist/engine.js');

const g=new MarchGame(6);
const chain=[6,7,8,0,1,2,3,4,5,22,24,26,23,25,27,28,10,11,12,13,14,15,16,17,18,19,20,21,0];
for(const [index,id] of chain.slice(0,-1).entries()){
  g.reset(id);assert.ok(g.start(),id);
  g.practiceXP.guard=120;g.tick(.1);g.finish('won','test');
  assert.ok(g.beginJourney(),id);
  const {exits,origin}=g.journey,hero=g.units[0],elapsed=g.elapsed;
  assert.equal(exits[0].id,chain[index+1]);
  if(id===5)assert.deepEqual(exits.map(e=>e.id),[22,23]);
  if(id===26)assert.deepEqual(exits.map(e=>e.id),[23]);
  assert.equal(g.walkJourney(5),null);
  for(const gate of exits){
    Object.assign(hero,origin);
    g.yaw=gate.angle;g.input={forward:1};
    assert.equal(g.walkJourney(4),gate.id);
    assert.equal(g.elapsed,elapsed);assert.equal(g.practiceXP.guard,120);
  }
}
g.reset(9);g.start();g.finish('lost','test');assert.equal(g.beginJourney(),false);
const snapshot=()=>JSON.stringify([g.orders,g.troops.map(u=>[u.home,u.path])]);
for(const stage of [0,10,22]){
  for(let lane=0;lane<3;lane++){
    g.reset(stage);g.start();g.openOrders();g.toggleEscort();
    const before=snapshot(),flag=g.battle.flags[lane];
    assert.equal(g.gatherAt({x:-4,y:60}),false);
    assert.ok(g.gatherAt(flag,lane));assert.equal(g.orderHistory.length,2);
    assert.ok(Object.values(g.orders).every(o=>!o.escort&&o.goal.x===flag.x&&o.goal.y===flag.y));
    assert.ok(g.undoOrder());assert.equal(snapshot(),before);
    assert.ok(g.gatherAt(flag,lane));g.resumeCommand();
    for(let tick=0;tick<30*35;tick++)for(const u of g.troops)g.fightInFormation(u,[],MarchGame.companies[u.company],1/30);
    assert.ok(g.troops.every(u=>Math.hypot(u.x-u.home.x,(u.y-u.home.y)/1.95)<.4),'stranded unit '+stage+' / '+lane);
  }
}
console.log('PASS: campaign, both frontiers, plains, frozen victory, group orders, undo and all crossings');

async function browserTest(){
  const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
  const browser=await chromium.launch({executablePath:process.env.MARCHWARD_CHROMIUM});
  try{
    for(const touch of [false,true]){
      const p=await browser.newPage({viewport:touch?{width:568,height:320}:{width:1280,height:720},isMobile:touch,hasTouch:touch});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
      await p.addInitScript(()=>{
        let impl;
        Object.defineProperty(globalThis,'MarchGame',{get:()=>impl,set:C=>impl=class extends C{
          constructor(...args){super(...args);globalThis.testGame=this;}
        }});
      });
      const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';
      await p.goto(pathToFileURL(path.join(__dirname,file)).href);
      const click=s=>touch?p.tap(s):p.click(s);
      await click('#upload');await walkToHero(p,'guard',touch);await click('#other-modes');await click('#expedition-enter');
      if(touch)await click('#gather-order');else await p.keyboard.press('g');
      const box=await p.locator('#map-scene').boundingBox();
      const x=box.x+box.width*.4,y=box.y+box.height*.46;
      if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
      assert.ok(await p.evaluate(()=>Object.values(testGame.orders).every(o=>o.gather&&Math.abs(o.goal.x-40)<1&&Math.abs(o.goal.y-46)<1)));
      await click('#undo-order');
      assert.ok(await p.evaluate(()=>Object.values(testGame.orders).every(o=>!o.goal)));
      await click('#gather-order');await click('[data-flag="1"]');
      await click('#watch-army');
      await p.evaluate(()=>testGame.finish('won','test'));
      await p.waitForSelector('#journey-report');
      assert.match(await p.textContent('#journey-title'),/灰石渡河戰/);
      assert.equal(await p.isVisible('dialog[open]'),false);
      if(touch){
        const stick=await p.locator('#pilot-pad').boundingBox();
        const cdp=await p.context().newCDPSession(p);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:stick.x+stick.width*.5,y:stick.y+stick.height*.15,id:1}]});
        await p.waitForFunction(()=>testGame.stageIndex===1);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{
        await p.keyboard.down('w');await p.waitForFunction(()=>testGame.stageIndex===1);await p.keyboard.up('w');
      }
      assert.equal(await p.evaluate(()=>testGame.phase),'command');
      assert.ok(await p.isVisible('#army-orders'));
      assert.ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('marchward-progress')).completed.includes(0)));
      assert.deepEqual(errors,[]);
      await p.close();
      console.log('PASS:',file,touch?'touch':'keyboard','ground target and walk into next battle');
    }
  }finally{await browser.close();}
}
if(process.argv.includes('--browser'))browserTest().catch(e=>{console.error(e);process.exitCode=1;});
