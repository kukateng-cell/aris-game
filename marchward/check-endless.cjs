const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'dist/engine.js'),'utf8'));
const g=new MarchGame(6);
const killWave=()=>{for(const m of g.mobs)if(m.hp)g.hitTarget('attack',g.units[0],99999,'fixture',m);g.tick(3);};
g.start();for(let i=0;i<3;i++)killWave();
assert.equal(g.phase,'won');assert.equal(g.ranks.guard.primary,0);assert.equal(g.points('guard'),1);
g.reset(9);g.start();assert.equal(g.heroSkill(g.units[0]),false);
g.reset(9);assert(g.invest('guard','primary'));assert(!g.invest('guard','primary'));g.start();assert(g.heroSkill(g.units[0]));
for(let i=0;i<6;i++){
  const prev=g.wave;killWave();
  if(prev%3===0){
    assert(g.upgradePending);const time=g.elapsed;g.tick(30);assert.equal(g.elapsed,time);
    assert(!g.chooseRunUpgrade('invalid'));assert(g.chooseRunUpgrade('vitality'));
    assert(!g.chooseRunUpgrade('vitality'));g.tick(3);
  }
  assert.equal(g.wave,prev+1);assert.equal(g.phase,'running');
}
assert.equal(g.units[0].maxHp,MarchGame.types.guard.hp+70);
assert.equal(g.waveBest.guard,6);assert.equal(g.points('guard'),g.level('guard')-1+2-1);
g.reset(9);assert(g.invest('guard','primary'));assert(g.invest('guard','primary'));assert(!g.invest('guard','primary'));assert.equal(g.cdFactor('guard','primary'),.64);
g.start();for(let i=0;i<3;i++)killWave();assert.equal(g.waveBest.guard,6);
assert.equal(g.units[0].maxHp,MarchGame.types.guard.hp);assert(g.chooseRunUpgrade('power'));g.tick(3);
const hero=g.units[0],mob=g.mobs[0],initial=mob.hp;
g.skillHit(hero,mob,20);assert.equal(mob.hp,initial-25);
g.hitTarget('attack',hero,25,'普攻',mob);assert.equal(mob.hp,initial-25-28);
for(let i=0;i<3;i++)killWave();
assert(g.chooseRunUpgrade('recovery'));g.tick(3);hero.hp=50;
g.hitTarget('attack',hero,9999,'击退',g.mobs[0]);assert.equal(hero.hp,55);
g.hitTarget('attack',hero,9999,'击退',g.mobs[0]);assert.equal(hero.hp,55);

for(const [i,type] of ['guard','ranger','mage','knight','spearman','warden','storm','guard'].entries()){
  g.wave=(i+1)*10-1;g.spawnWave();assert.equal(g.mobs.length,1);
  const boss=g.target;assert.equal(boss.bossType,type);hero.hp=hero.maxHp;
  Object.assign(boss,{x:hero.x+2,y:hero.y,hp:Math.floor(boss.maxHp/2),specialIn:0,heading:Math.PI});
  const before=boss.hp;assert(g.advanceBossSkill(boss,hero,.03));assert(boss.cast);
  if(type==='warden'){
    g.hitTarget('attack',hero,1,'打断',boss);assert.equal(boss.cast,null);
    boss.specialIn=0;g.advanceBossSkill(boss,hero,.01);
  }else assert(g.warnings.length);
  const hits=type==='ranger'?3:type==='mage'?2:1;
  for(let n=0;n<hits;n++)g.advanceBossSkill(boss,hero,3);
  assert(!boss.cast);assert.equal(g.warnings.length,0);
  if(type==='warden')assert(boss.hp>before);else assert(hero.hp<hero.maxHp);
  boss.specialIn=0;g.advanceBossSkill(boss,hero,.01);killWave();
  assert.equal(g.warnings.length,0);assert.equal(g.phase,'running');
  if(g.upgradePending){g.chooseRunUpgrade('vitality');g.tick(3);}
  assert.equal(g.wave,(i+1)*10+1);
}
g.reset(6);assert.deepEqual(g.runRanks,{vitality:0,power:0,recovery:0});assert(!g.upgradePending);
console.log('PASS: loan vs permanent skill, purchase, cooldown ranks, endless waves and milestone persistence');
console.log('PASS: repeatable run upgrades, paused choice, damage, healing, reset and seven rotating hero bosses');
