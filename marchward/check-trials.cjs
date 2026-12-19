const assert=require('node:assert/strict');
require('./dist/engine.js');
const trials=MarchGame.trials;
const swipes={left:[-40,0],right:[40,0],up:[0,-40]};

// Win every trial with the starting hero, using normal movement and attacks.
function play(g){
  const hero=g.units[0],mode=g.stage.trial;
  assert.ok(g.start());
  assert.equal(g.troops.length,0);
  assert.equal(g.units.length,1);
  assert.ok(g.mobs.length>=2&&g.mobs.every(m=>m.bossType));
  assert.equal(g.openOrders(),false);
  for(let frame=0;frame<60*g.stage.limit&&g.phase==='running';frame++){
    const goal=g.trialGoal()||(mode==='twins'?g.mobs.find(m=>m.hp):g.mobs[0]);
    const dx=goal.x-hero.x,dy=(goal.y-hero.y)/MarchGame.aspect;
    const d=Math.hypot(dx,dy),combat=mode==='twins'||mode==='crown';
    g.yaw=Math.atan2(dy,dx);
    g.input.forward=d>(combat?2.45:mode==='mirror'?9:.6)?1:0;
    g.input.attack=combat&&d<3.6;
    if(!combat&&mode!=='relay'&&g.incoming())g.beginParry();
    if(g.parry&&!g.parry.ready&&g.parryTime(g.parry.foe)<.22)g.swipeParry(...swipes[g.parry.direction]);
    g.tick(1/60);
  }
  assert.equal(g.phase,'won',mode);
  assert.equal(g.trial.score,g.stage.goal);
  if(['seals','relay','mirror'].includes(mode))assert.equal(g.defeated,0);
  if(mode==='seals')assert.ok(g.trial.marks.every(m=>m.broken));
}
const game=new MarchGame(trials[0].id);
for(const [i,t] of trials.entries()){
  assert.equal(game.stage,t);
  play(game);
  assert.equal(game.practiceXP.guard,30*(i+1));
  assert.equal(game.beginJourney(),i<trials.length-1);
  if(game.journey){
    game.input.forward=1;
    const id=game.walkJourney(5);
    assert.equal(id,trials[i+1].id);
    game.reset(id);
  }
}
assert.deepEqual(game.completedStages,trials.map(t=>t.id));
game.reset(trials[0].id);play(game);
assert.equal(game.practiceXP.guard,150,'first clear reward only');

{
  const g=new MarchGame(trials[0].id);
  g.start();
  const boss=g.mobs[0];
  g.hitTarget('attack',g.units[0],500,'test',boss);
  g.tick(.1);assert.equal(g.trial.score,1);
  g.paused=true;g.tick(14);assert.equal(boss.hp,0);
  g.paused=false;g.tick(12);
  assert.equal(boss.hp,.4*boss.maxHp);
  assert.equal(g.trial.score,0);
}
{
  const g=new MarchGame(trials[3].id);
  g.start();
  const [mage,bow]=g.mobs,h=g.units[0];
  for(const boss of [mage,bow]){
    boss.specialIn=0;
    g.advanceBossSkill(boss,h,.01);
  }
  assert.equal(g.warnings.length,2);
  assert.equal(g.incoming().foe,bow);
  bow.cast.spots[0].x+=20;
  assert.equal(g.incoming().foe,mage,'a cast must use its own hit area');
  g.endBossCast(mage);
  assert.deepEqual(g.warnings,bow.cast.spots);
  assert.equal(g.incoming(),null);
}
{
  const g=new MarchGame(trials[4].id);
  g.start();
  const protectedBoss=g.mobs[1];
  g.hitTarget('skill',g.units[0],500,'test',protectedBoss);
  assert.equal(protectedBoss.hp,protectedBoss.maxHp);
  g.trial.swapAt=.1;g.tick(.12);assert.equal(g.trialGoal(),protectedBoss);
  g.elapsed=g.stage.limit-.1;g.tick(.2);assert.equal(g.phase,'lost');
  g.reset(0);assert.equal(g.trial,null);assert.equal(g.troops.length,36);
}
console.log('PASS five solo victories, linked exits, rewards, revival, overlapping skills, crown shields and timeout');
