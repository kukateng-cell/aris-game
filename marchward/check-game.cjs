const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'dist/engine.js'),'utf8'));
const fullGame=(stage=0)=>new MarchGame(stage,{completed:[0,1,3,4,6,7,8],primaryUnlockedTypes:['guard','ranger','mage'],mobilityUnlockedTypes:['guard','ranger','mage'],trainedTypes:['guard','ranger','mage'],practiceXP:{guard:120,ranger:120,mage:120}});
const step=(g,seconds)=>{for(let i=0;i<seconds*30;i++){if(g.phase==='command')g.resumeCommand();g.tick(1/30);}};

// A river blocks free movement, while the bridge allows movement in both directions.
for(const stage of [0,1,2]){
  const g=fullGame(stage),u=g.units[0],w=g.world;
  Object.assign(u,{x:w.riverX(35)-3,y:35});
  g.moveUnit(u,w.riverX(35),35);assert.ok(!w.water(u.x,u.y));
  for(const direction of [1,-1]){
    Object.assign(u,{x:direction===1?45:61,y:55});
    for(let i=0;i<160;i++)g.moveUnit(u,u.x+direction*.1,55);
    assert.ok(direction===1?u.x>60:u.x<46,'bridge must be crossable');
  }
  const army=fullGame(stage);army.start();step(army,1);
  assert.equal(army.units.length,1);assert.equal(army.troops.length,36);
  assert.equal(army.phase,'running');assert(!army.enemies().includes(army.castle));
}
const swarm=fullGame(5);swarm.start();
for(let wave=0;wave<3;wave++){
  for(const mob of swarm.mobs){swarm.target=mob;swarm.hitTarget('skill',swarm.units[0],1000,'test');}
  swarm.tick(1/30);
}
assert.equal(swarm.defeated,9);assert.equal(swarm.phase,'won');
const paused=fullGame(),spawnX=paused.units[0].x;paused.start();paused.togglePause();paused.input={forward:1};step(paused,1);
assert.equal(paused.elapsed,0);assert.equal(paused.units[0].x,spawnX);

const heroArena=type=>{
  const g=fullGame(5);g.setType(0,type);g.start();
  Object.assign(g.units[0],{x:10,y:50});g.yaw=0;
  g.mobs=[0,1,2].map(id=>({id,x:id===2?27:13+id,y:50,hp:1000,maxHp:1000,bow:false,cooldown:1}));
  g.target=g.mobs[0];return g;
};
const control=(g,seconds)=>{for(let i=0;i<Math.ceil(seconds*30);i++){g.elapsed+=1/30;g.controlHero(g.units[0],1/30);}};
for(const type of Object.keys(MarchGame.types)){
  const g=heroArena('guard'),u=g.units[0];
  u.type=type;g.tapAttack=true;
  control(g,1/30);
  const action=u.attackAnimation;
  assert.equal(action.type,type);
  assert.equal(g.events.some(e=>e.kind==='swing'||e.kind==='arrowFlight'),false);
  const age=action.age;
  g.togglePause();g.tick(1);assert.equal(action.age,age);g.togglePause();
  g.yaw=Math.PI;control(g,1.2);
  assert.equal(g.mobs[0].hp,1000,'aim is checked at release for '+type);
  assert.equal(g.events.filter(e=>e.kind==='swing').length,1,'one tap produces one release');
  assert.equal(u.attackAnimation,null);
}
for(const type of Object.keys(MarchGame.types)){
  for(const duration of [0,.1,.6,1.2]){
    const g=heroArena('guard'),u=g.units[0];u.type=type;
    g.input={manualBasic:true,attack:true};
    g.beginBasic();
    control(g,duration);
    assert.equal(g.target.hp,1000);
    const power=u.draw.power;
    if(duration<=.1)assert.equal(power,0);
    else if(duration>=1)assert.equal(power,1);
    else assert(power>0&&power<1);
    g.input.attack=false;g.releaseBasic();control(g,3);
    assert.equal(g.mobs[0].hp,1000-Math.round(g.basicDamage(type)*(1+power)),type);
    assert.equal(g.events.filter(e=>e.kind==='swing').length,1);
    g.beginBasic();control(g,1.2);g.cancelBasic();g.releaseBasic();control(g,1);
    assert.equal(g.events.filter(e=>e.kind==='swing').length,1);
  }
}
console.log('PASS tap, partial, full, and cancelled charge for all heroes');
const cancelled=heroArena('ranger');
cancelled.tapAttack=true;control(cancelled,.25);assert.ok(cancelled.beginEvade('roll'));control(cancelled,.7);
assert.equal(cancelled.mobs[0].hp,1000);assert.equal(cancelled.units[0].attackAnimation,null);
const repeat=heroArena('guard');repeat.input={attack:true};control(repeat,2.4);
assert.equal(repeat.events.filter(e=>e.kind==='attack').length,2,'holding basic repeats only on cooldown');
for(const type of ['guard','ranger','mage']) {
  const g=heroArena(type),u=g.units[0],t=MarchGame.types[type];
  u.nextSkill=5;g.input={attack:true};control(g,1/30);
  assert.equal(g.mobs[0].hp,1000,'normal attacks visibly wind up before impact');
  assert.ok(u.attackAnimation && !u.attackAnimation.struck);
  control(g,.24);
  assert.equal(g.mobs[0].hp,1000,'a tap must show preparation before contact');
  control(g,.34);
  assert.equal(g.mobs[0].hp,1000-t.damage,'basic attack works while skill cools down');
  assert.ok(Math.abs(u.nextSkill-(5-g.elapsed))<1e-6,'basic attack must not reset skill cooldown');
  u.nextSkill=0;u.nextAttack=0;g.input={};g.tapSkill=true;control(g,.14);
  assert.equal(u.nextSkill,0,'skill waits for the attack recovery');
  control(g,.4);
  assert.equal(u.nextAttack,0,'skill must not consume basic attack timer');
  assert.ok(u.nextSkill>0);
}
const burst=heroArena('ranger');burst.tapSkill=true;control(burst,.35);
assert.equal(burst.mobs[0].hp,1000,'burst must draw the first arrow before release');
control(burst,.6);
assert.equal(burst.mobs[0].hp,955,'three burst arrows deal exactly the skill total');
assert.equal(burst.events.filter(e=>e.kind==='skill' && e.amount).length,3);
burst.tapSkill=true;control(burst,.6);assert.equal(burst.mobs[0].hp,955,'cooldown prevents recasting');
burst.input={attack:true};control(burst,.6);assert.equal(burst.mobs[0].hp,937);
const aimed=heroArena('ranger');aimed.tapSkill=true;control(aimed,.45);aimed.yaw=Math.PI;control(aimed,.6);
assert.equal(aimed.mobs[0].hp,985,'later arrows follow the changed mouse direction');
const meteor=heroArena('mage');meteor.tapSkill=true;control(meteor,1/30);
assert.equal(meteor.mobs[0].hp,1000,'meteor has a visible windup');
meteor.yaw=Math.PI;control(meteor,.6);
assert.deepEqual(meteor.mobs.map(m=>m.hp),[921,921,1000],'meteor stays at the selected spot and hits a group');
const charge=heroArena('guard');charge.tapSkill=true;control(charge,1.5);
assert.ok(charge.units[0].x>19,'charge advances after winding up without holding W');
assert.equal(charge.mobs[0].hp,944,'charge only damages each enemy once');
const simultaneous=heroArena('guard');
// Keep the fixture in front through both windups as the charge moves forward.
simultaneous.mobs[0].x=14;simultaneous.mobs[1].x=16;
simultaneous.input={attack:true};simultaneous.tapSkill=true;control(simultaneous,.4);
assert.equal(simultaneous.mobs[0].hp,944,'charge resolves first');
control(simultaneous,.4);
assert.equal(simultaneous.mobs[0].hp,918,'a separate basic attack can resolve during a charge');
// Dodge direction locks when pressed, with a shared recovery and stamina budget.
const slide=heroArena('guard');slide.input={side:-1};assert.ok(slide.beginEvade('slide'));
assert.equal(slide.units[0].stamina,72);slide.yaw=Math.PI;control(slide,.7);
assert.ok(slide.units[0].y<41,'slide follows the chosen movement direction despite camera turns');
assert.equal(slide.units[0].evade,null);assert.equal(slide.beginEvade('roll'),false,'shared recovery prevents chained spam');
control(slide,2);assert.ok(slide.units[0].stamina>72);assert.equal(slide.beginEvade('roll'),false);assert.ok(slide.beginEvade());
const tired=heroArena('guard');tired.units[0].stamina=20;assert.equal(tired.beginEvade('slide'),false);assert.equal(tired.beginEvade('roll'),false);
const rolling=heroArena('ranger');rolling.beginEvade('roll');
assert.equal(rolling.hurtUnit(rolling.units[0],20,null,'test','melee'),0,'early roll evades melee');
assert.equal(rolling.hurtUnit(rolling.units[0],20,null,'test','area'),0,'early roll evades an area hit');
control(rolling,.32);assert.equal(rolling.hurtUnit(rolling.units[0],20,null,'test','melee'),20,'late roll is vulnerable');
const low=heroArena('guard');low.beginEvade('slide');
assert.equal(low.hurtUnit(low.units[0],20,null,'test','arrow'),0,'slide ducks a straight arrow');
assert.equal(low.hurtUnit(low.units[0],20,null,'test','area'),20,'slide does not grant area immunity');
const bank=fullGame();bank.start();const bankHero=bank.units[0];
bankHero.type='ranger';
Object.assign(bankHero,{x:bank.world.riverX(35)-3.1,y:35});bank.yaw=0;bank.beginEvade('roll');control(bank,.6);
assert.ok(!bank.world.water(bankHero.x,bankHero.y),'roll cannot cross an unbridged river');
const freeze=heroArena('ranger');freeze.beginEvade('roll');freeze.togglePause();const beforeRoll=freeze.units[0].evade.left;freeze.tick(.4);
assert.equal(freeze.units[0].evade.left,beforeRoll,'pause freezes dodge and stamina clocks');

// Melee enemies telegraph a locked location; leaving it avoids their strike.
for(const move of [false,true]){
  const g=heroArena('guard'),u=g.units[0];g.units.slice(1).forEach(u=>u.hp=0);
  g.mobs=[{id:0,x:12,y:50,hp:1000,maxHp:1000,bow:false,cooldown:0,dodgeIn:99}];g.target=g.mobs[0];
  g.advanceSwarm(.01);assert.equal(g.mobs[0].action,'windup');assert.equal(u.hp,u.maxHp);
  if(move)u.y+=10;
  g.advanceSwarm(.7);assert.equal(u.hp,move?u.maxHp:u.maxHp-16);
}
const evadeEnemy=heroArena('mage'),foe=evadeEnemy.mobs[0];foe.dodgeIn=0;
evadeEnemy.units[0].meteor={x:foe.x,y:foe.y,left:.55};const previousY=foe.y;
assert.ok(evadeEnemy.enemyDodge(foe,evadeEnemy.units[0],.1));assert.notEqual(foe.y,previousY);assert.ok(foe.dodgeIn>0);
const interruptedMob=heroArena('guard'),mob=interruptedMob.mobs[0];
mob.aimSpot={x:10,y:50};mob.windup={left:.3};interruptedMob.skillHit(interruptedMob.units[0],mob,10);
assert.equal(mob.aimSpot,null);assert.equal(mob.windup,null);interruptedMob.advanceSwarm(.4);
// Rendered fortifications and movement share their footprints, including dashes.
for(const stage of [0,1,2]){
  const g=fullGame(stage);g.start();const u=g.units[0];
  for(const [y,limit] of [[37,76.52],[43,76.42]]){
    Object.assign(u,{x:74,y});g.moveUnit(u,88,y);assert.ok(u.x<=limit+.02,'long moves cannot tunnel through a wall or shut gate');
  }
  g.gateOpenLeft=3;Object.assign(u,{x:74,y:43});g.moveUnit(u,84,43);assert.ok(u.x>83,'an open doorway is traversable');g.gateOpenLeft=0;
  for(const [x,y] of g.fortification.towers){Object.assign(u,{x:x-3,y});g.moveUnit(u,x+3,y);assert.ok(u.x<x-2.2,'tower body is solid');}
  for(const kind of ['roll','slide']){
    u.type=kind==='roll'?'ranger':'guard';
    Object.assign(u,{x:75,y:37,evade:null,evadeCooldown:0,stamina:100});g.yaw=0;g.beginEvade(kind);control(g,.8);assert.ok(u.x<76.54,'evasive movement stops at the wall');
  }
  Object.assign(u,{x:75,y:37,evade:null,nextSkill:0});g.input={};g.tapSkill=true;control(g,1.4);assert.ok(u.x<76.54,'charge stops at the wall');
}
const blocked=fullGame();blocked.mobs=[{id:100,x:80,y:43,hp:100,maxHp:100,bow:false}];Object.assign(blocked.units[0],{x:74,y:43});blocked.yaw=0;
assert.ok(!blocked.frontEnemies(blocked.units[0],20).includes(blocked.mobs[0]),'closed gate blocks attacks on a soldier inside');
blocked.gateOpenLeft=2;assert.ok(blocked.frontEnemies(blocked.units[0],20).includes(blocked.mobs[0]));
const escort=fullGame();escort.start();escort.selectCompany('scouts');escort.toggleEscort();
const original={...escort.orders.scouts.goal};escort.input={forward:1};escort.tick(2);
assert(escort.orders.scouts.escort);assert(escort.orders.scouts.goal.x>original.x+2);
escort.openOrders();escort.selectCompany('scouts');escort.orderCompany(escort.battle.flags[2]);
assert(!escort.orders.scouts.escort,'a destination replaces a follow order');
// A fresh run starts on the swordsman. Archers and mages are available immediately.
const recruit=new MarchGame(0);assert.deepEqual(recruit.units.map(u=>u.type),['guard']);
assert(recruit.canEnterStage(0),'the first expedition is available immediately');
assert.deepEqual(recruit.unlockedTypes,['guard','ranger','mage',...Object.keys(MarchGame.forms)]);
for(const t of ['ranger','mage','guard'])assert.ok(recruit.setType(0,t));
assert.equal(recruit.setType(0,'warden'),false);assert.equal(recruit.select(1),false);
recruit.start();recruit.finish('lost','test');assert.deepEqual(recruit.completedStages,[]);
function commandBattle(g,index,active=true){
  g.reset(index);assert(g.start());assert(g.openOrders());
  const flags=g.battle.flags,lanes=[[1,1,2],[0,2,2],[2,0,0]][index];
  if(active)Object.keys(MarchGame.companies).forEach((group,i)=>{
    const lane=lanes[i];g.selectCompany(group);g.orderLane(lane);assert(g.aim(0,flags[lane].x,flags[lane].y));
  });
  const before=JSON.stringify(g.battle);g.tick(8);
  assert.equal(g.elapsed,0);assert.equal(JSON.stringify(g.battle),before);
  g.resumeCommand();while(g.phase==='running')g.tick(.5);
  assert.equal(g.phase,active?'won':'lost');
  if(active){assert.equal(g.battle.reserve,0);assert(flags.some(f=>f.owner===1));}
  else assert.equal(g.battle.alliedMorale,0);
}
for(const index of [0,1,2])commandBattle(fullGame(index),index,false);
commandBattle(recruit,0);
assert.equal(recruit.phase,'won');assert.deepEqual(recruit.newUnlocks,[]);assert.equal(recruit.units.length,1);
recruit.reset(1);assert.deepEqual(recruit.units.map(u=>u.type),['guard']);assert.ok(!recruit.unlockedTypes.includes('warden'));assert.equal(recruit.setType(0,'knight'),false);
commandBattle(recruit,1);
assert.deepEqual(recruit.newUnlocks,['warden']);recruit.reset(2);assert.equal(recruit.units.length,1);assert.ok(!recruit.unlockedTypes.includes('knight'));
const restored=new MarchGame(0,JSON.parse(JSON.stringify({completed:recruit.completedStages})));
assert.deepEqual(restored.unlockedTypes,['guard','ranger','mage','warden',...Object.keys(MarchGame.forms)]);
assert(!restored.trainingComplete('guard'),'siege records cannot certify lessons');
commandBattle(restored,2);assert(restored.newUnlocks.includes('knight'));
assert.deepEqual(new MarchGame(0,{completed:[null,-1,0,'1',1.5,88,0]}).completedStages,[0]);

// Shift dispatches exactly one class-specific move; no other class can borrow it.
for(const type of ['guard','ranger','mage']){
  const g=heroArena(type),expected=MarchGame.types[type].mobility.kind;
  for(const kind of ['slide','roll','blink'])if(kind!==expected)assert.equal(g.beginEvade(kind),false);
  assert.ok(g.beginEvade());assert.equal(g.units[0].evade.kind,expected);
}
const blink=heroArena('mage'),mage=blink.units[0],beforeBlink={x:mage.x,y:mage.y};
assert.ok(blink.beginEvade());assert.ok(mage.x-beforeBlink.x>6,'blink moves immediately');assert.equal(mage.stamina,60);
const landingX=mage.x;control(blink,.3);assert.equal(mage.x,landingX,'blink does not continue sliding after arrival');
assert.ok(mage.evadeCooldown>5);assert.equal(blink.beginEvade(),false);control(blink,5.5);assert.ok(blink.beginEvade());
const blinkWall=fullGame();blinkWall.setType(0,'mage');blinkWall.start();const blinkMage=blinkWall.units[0];
Object.assign(blinkMage,{x:75,y:37});blinkWall.yaw=0;assert.ok(blinkWall.beginEvade());assert.ok(blinkMage.x<76.54,'blink stops before solid walls');
Object.assign(blinkMage,{x:76.3,y:37,stamina:100,evade:null,evadeCooldown:0});
assert.equal(blinkWall.beginEvade(),false);assert.equal(blinkMage.stamina,100);assert.equal(blinkMage.evadeCooldown,0);
Object.assign(blinkMage,{x:blinkWall.world.riverX(35)-3.1,y:35});assert.equal(blinkWall.beginEvade(),false,'blink cannot bypass the river crossing');
console.log('PASS: progression and roster unlocks, class-specific Shift, instant blink/cooldown/collision, terrain, field battles, attack animation, skills, stamina and AI');
