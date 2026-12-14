const assert=require('node:assert/strict');
require('./dist/engine.js');
const completed=MarchGame.stages.map((_,i)=>i);
for(const i of completed){
  const g=new MarchGame(i,{completed});
  if(!g.world){assert(!g.mobs.some(m=>m.general));continue;}
  const objective=g.stage.objective==='主將';
  assert.equal(g.mobs.filter(m=>m.general).length,objective?0:1);
  assert(g.start());
  const count=g.mobs.length+g.battle.reserve;
  g.battle.reserveAt=0;g.tick(.05);
  assert.equal(g.mobs.length,count);
  assert.equal(g.mobs.filter(m=>m.general).length,1);
  const m=g.battle.general;
  assert.equal(m.type,'knight');
  if(objective)assert.equal(g.battle.leader,m);
  g.hitTarget('attack',g.units[0],2000,'test',m);g.tick(.1);
  assert.equal(g.phase,objective?'won':'running');
}
function encounter(){
  const g=new MarchGame(10,{completed});g.start();
  const hero=g.units[0],m=g.battle.general,ally=g.troops[0];
  g.mobs=[m];g.troops=[ally];
  Object.assign(hero,{x:41,y:50});
  Object.assign(ally,{x:46,y:50,nextAttack:100,home:{x:46,y:50}});
  Object.assign(m,{x:50,y:50,nextRush:0});
  g.tick(.05);
  assert.equal(m.state,'蓄力');
  assert.equal(m.rush.end.x,39,'prioritize the hero even with a closer soldier');
  return {g,hero,m,ally};
}
{
  const {g,hero,m,ally}=encounter();
  assert(g.openOrders());g.tick(20);
  assert.equal(m.x,50);assert.equal(hero.hp,hero.maxHp);
  g.resumeCommand();g.tick(1.2);assert.equal(m.x,50);
  g.tick(.25);assert.equal(m.action,'charge');assert(m.x<50&&m.x>46);
  g.tick(.6);
  for(const u of [hero,ally])assert.equal(u.hp,u.maxHp-m.rushDamage);
  assert.equal(m.state,'喘息');assert(Math.abs(m.x-39)<.01);
  g.hitTarget('attack',ally,20,'test',m);assert.equal(m.hp,m.maxHp-20);
  g.tick(1.7);
  g.hitTarget('attack',ally,20,'test',m);assert.equal(m.hp,m.maxHp-33);
}
{
  const {g,hero,m}=encounter();
  hero.y+=6;m.hp=m.maxHp/2;g.tick(2);
  assert.equal(hero.hp,hero.maxHp,'a sideways dodge clears the locked path');
  assert.equal(m.y,50);assert(m.nextRush-g.elapsed<=5);
}
{
  const {g,hero,m}=encounter();
  g.hitTarget('skill',hero,m.maxHp,'test',m);g.tick(2);
  assert.equal(m.rush,null);assert.equal(hero.hp,hero.maxHp);
}
{
  const g=new MarchGame(0),m=g.battle.general;
  Object.assign(m,{x:g.world.riverX(40)+5,y:40});
  assert.equal(g.planRush(m,{x:m.x-10,y:40,hp:100}),null);
  Object.assign(m,{x:58,y:55});
  assert(g.planRush(m,{x:49,y:55,hp:100}));
}
console.log('PASS general deployment, objective wins, rush warning, pause, hits, dodge, recovery, defeat and terrain');
