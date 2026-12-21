const assert=require('node:assert/strict');
require('./dist/engine.js');

function setup(stage){
  const g=new MarchGame(stage,{completed:[0,1,2,3,4,5,6,7,8],trainedTypes:['guard'],
    primaryUnlockedTypes:['guard'],mobilityUnlockedTypes:['guard'],practiceXP:{guard:150}});
  assert.ok(g.start(),g.blockedStart);
  return g;
}
function endless(wave=10){
  const g=setup(9);
  g.wave=wave-1;g.spawnWave();
  const hero=g.units[0],boss=g.target;
  Object.assign(boss,{x:hero.x+2,y:hero.y,hp:Math.floor(boss.maxHp/2),specialIn:0,heading:Math.PI});
  assert.ok(g.advanceBossSkill(boss,hero,.01));
  return {g,hero,boss,hp:hero.hp};
}
const swipe={left:[-36,0],right:[36,0],up:[0,-36]};

{
  const {g,hero,boss}=endless();
  g.beginBasic();
  assert.ok(g.beginParry());
  assert(!hero.draw);
  g.tick(g.parryTime(boss)-.42);
  g.swipeParry(-36,0);
  assert.ok(g.parry.ready&&!g.parry.perfect);
}
for(const stage of [5,6,8,9,10]){
  const g=setup(stage),hero=g.units[0];
  for(const foe of g.mobs){
    g.beginIncoming(foe,hero,.25);
    assert.equal(g.incoming(),null);
    assert.equal(g.beginParry(),false);
  }
  if(stage===6){
    g.tick(.27);assert.ok(hero.hp<hero.maxHp);
  }
}
for(const wave of [10,20,30,40,50,60,70]){
  const {g,hero,boss,hp}=endless(wave);
  if(wave===60){
    assert.equal(g.beginParry(),false,'cannot parry a heal');
    g.tick(2.3);assert.ok(boss.hp>boss.maxHp/2);
  }else{
    const sequence={10:['left'],20:['left','right','up'],30:['up','up'],40:['up'],50:['right'],70:['up']}[wave];
    for(const dir of sequence){
      const incoming=g.incoming();
      assert.equal(incoming.name,MarchGame.bossSkills[boss.bossType].name);
      assert.equal(incoming.direction,dir);
      assert.ok(g.beginParry());
      assert.equal(g.beginParry(),false);
      g.paused=true;g.tick(2);g.swipeParry(...swipe[dir]);
      assert.equal(boss.cast.left,incoming.left);
      g.paused=false;g.tapAttack=true;g.tick(incoming.left-.1);
      assert.ok(!hero.attackAnimation&&!hero.queuedAction);
      g.swipeParry(...swipe[dir]);
      assert.ok(g.parry.ready);
      g.tick(.12);
      assert.equal(g.parry,null);
      assert.equal(g.parryResult.text,'完美接招');
      assert.equal(hero.hp,hp);
    }
    assert.equal(boss.cast,null);
  }
  g.beginIncoming(boss,hero,.25);
  assert.equal(g.beginParry(),false,'boss basic attacks cannot be parried');
  g.tick(.28);assert.ok(hero.hp<hp);
}
for(const [time,dx,feedback] of [[.1,-40,'接招太早'],[1.1,40,'方向錯誤'],[1.1,0,'錯過時機']]){
  const {g,hero,hp}=endless();
  g.beginParry();g.tick(time);g.swipeParry(dx,0);
  assert.equal(g.beginParry(),false);
  g.tick(1.38-time);
  assert.equal(g.parryResult.text,feedback);
  assert.ok(hero.hp<hp);
}
{
  const {g,hero,boss}=endless();
  hero.x-=5;assert.equal(g.beginParry(),false);hero.x+=5;
  hero.recovery={left:.2,total:.2};assert.equal(g.beginParry(),false);
  g.tick(.25);assert.ok(g.beginParry());
  g.endBossCast(boss);g.tick(.01);
  assert.equal(g.parry,null);assert.equal(g.parryResult,null);
}
{
  const g=setup(10),hero=g.units[0],m=g.battle.general,ally=g.troops[0];
  g.mobs=[m];g.troops=[ally];
  Object.assign(hero,{x:41,y:50});
  Object.assign(ally,{x:46,y:50,nextAttack:100,home:{x:46,y:50}});
  Object.assign(m,{x:50,y:50,nextRush:0});
  g.tick(.05);assert.ok(g.beginParry());assert.equal(g.parry.name,'赤騎突進');
  g.tick(1.55);g.swipeParry(0,-40);assert.ok(g.parry.ready);
  assert.equal(g.hurtUnit(hero,6,{id:23},'小兵','melee'),6);
  assert.equal(g.hurtUnit(hero,4,m,'普攻','melee'),4);
  g.tick(.4);
  assert.equal(hero.hp,hero.maxHp-10);
  assert.equal(ally.hp,ally.maxHp-m.rushDamage);
  assert.ok(g.parryResult.success);
}
for(const stage of [3,4]){
  const g=setup(stage),hero=g.units[0],foe=g.target;
  foe.aimSpot={x:hero.x,y:hero.y};foe.volleyIn=.28;
  assert.ok(g.beginParry());assert.equal(g.parry.name,g.stage.skill);
  g.swipeParry(0,-30);g.tick(.3);
  assert.equal(hero.hp,hero.maxHp);assert.ok(g.parryResult.success);
}
console.log('PASS: only damaging boss skills, multi-hit timing, missed inputs, interruptions, rush, duels and concurrent ordinary hits');
