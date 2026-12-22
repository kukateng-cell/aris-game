const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'dist/engine.js'),'utf8'));
const control=(g,seconds)=>{for(let i=0;i<Math.ceil(seconds*30);i++){g.elapsed+=1/30;g.controlHero(g.units[g.captain],1/30);}};
const fresh=new MarchGame();assert.equal(fresh.stageIndex,6);assert.equal(fresh.units.length,1);
fresh.start();assert.equal(fresh.heroSkill(fresh.units[0]),false);assert.equal(fresh.heroAux(fresh.units[0],'secondary'),false);
assert.equal(fresh.units[0].nextSkill,0);assert.equal(fresh.units[0].auxCooldowns.secondary,0);
assert.equal(fresh.beginEvade(),false,'fresh recruits have only movement and basic attacks');
assert.equal(fresh.canEnterStage(0),true);assert.equal(fresh.canEnterStage(7),false);assert.equal(fresh.canEnterStage(8),false);
for(const [stage,xp,next,skill] of [[6,30,7,'primary'],[7,70,8,'secondary'],[8,120,0,'ultimate']]){
  fresh.reset(stage);fresh.start();assert.equal(fresh.commandIn,Infinity);
  if(stage===7)assert.ok(fresh.heroSkill(fresh.units[0]));
  if(stage===8)assert.ok(fresh.beginEvade());
  while(fresh.phase==='running'){
    for(const mob of fresh.mobs)if(mob.hp)fresh.hitTarget('attack',fresh.units[0],1000,'test',mob);
    fresh.tick(1/30);if(fresh.waveRest!=null)fresh.tick(3);
  }
  assert.equal(fresh.phase,'won');assert.equal(fresh.practiceXP.guard,xp);assert.ok(fresh.learned('guard',skill));
  assert.equal(MarchGame.recommendedStage(fresh.completedStages),next);
}
assert.deepEqual(fresh.unlockedTypes,['guard','ranger','mage','spearman',...Object.keys(MarchGame.forms)]);assert.ok(fresh.trainingComplete('guard'));
const saved=JSON.parse(JSON.stringify({completed:fresh.completedStages,practiceXP:fresh.practiceXP,primaryUnlockedTypes:fresh.primaryUnlockedTypes,mobilityUnlockedTypes:fresh.mobilityUnlockedTypes,trainedTypes:fresh.trainedTypes}));
const restored=new MarchGame(undefined,saved);assert.equal(restored.stageIndex,0);assert.equal(restored.practiceXP.guard,120);
restored.start();restored.finish('lost','test');restored.reset(6);assert.equal(restored.practiceXP.guard,120);
assert.deepEqual(MarchGame.normalizePractice({guard:-5,ranger:Infinity,mage:42.9}),Object.fromEntries(Object.keys(MarchGame.types).map(t=>[t,t==='mage'?42:0])));

function arena(type){
  const g=new MarchGame(5,{completed:[0,1,3,4,6,7,8],primaryUnlockedTypes:['guard','ranger','mage'],mobilityUnlockedTypes:['guard','ranger','mage'],trainedTypes:['guard','ranger','mage'],practiceXP:{guard:120,ranger:120,mage:120}});
  g.setType(0,type);g.start();Object.assign(g.units[0],{x:10,y:50});g.yaw=0;
  g.mobs=[13,14,27].map((x,id)=>({id,x,y:50,hp:1000,maxHp:1000,bow:false,cooldown:99,dodgeIn:99}));g.target=g.mobs[0];return g;
}
const whirl=arena('guard');assert.ok(whirl.heroAux(whirl.units[0],'secondary'));
control(whirl,.32);assert.deepEqual(whirl.mobs.map(m=>m.hp),[1000,1000,1000]);
control(whirl,.14);
assert.deepEqual(whirl.mobs.map(m=>m.hp),[956,956,1000]);assert.equal(whirl.heroAux(whirl.units[0],'secondary'),false);
assert.equal(whirl.heroAux(whirl.units[0],'ultimate'),false);control(whirl,.6);
assert.ok(whirl.heroAux(whirl.units[0],'ultimate'));control(whirl,.25);assert.equal(whirl.hurtUnit(whirl.units[0],20,null,'test'),0);
assert.equal(whirl.hurtUnit(whirl.units[0],30,null,'test'),5);assert.equal(whirl.units[0].shield,0);
const arrows=arena('ranger');arrows.heroAux(arrows.units[0],'secondary');
control(arrows,.35);assert.deepEqual(arrows.mobs.map(m=>m.hp),[1000,1000,1000]);
control(arrows,.15);assert.deepEqual(arrows.mobs.map(m=>m.hp),[968,968,1000]);
control(arrows,.55);assert.ok(arrows.heroAux(arrows.units[0],'ultimate'));
control(arrows,.6);arrows.input={attack:true};control(arrows,.7);assert.equal(arrows.mobs[0].hp,943);
const frost=arena('mage');frost.heroAux(frost.units[0],'secondary');control(frost,.4);assert.deepEqual(frost.mobs.map(m=>m.hp),[976,976,1000]);
assert.ok(frost.mobs[0].slowUntil>frost.elapsed);control(frost,.5);
assert.ok(frost.heroAux(frost.units[0],'ultimate'));control(frost,.25);assert.equal(frost.hurtUnit(frost.units[0],50,null,'test'),12);
const shared=new MarchGame(6,{completed:[3]});shared.setType(0,'ranger');shared.start();
const defeated=shared.mobs[0];shared.hitTarget('attack',shared.units[0],1000,'test',defeated);
assert.equal(shared.practiceXP.ranger,10);assert.equal(shared.practiceXP.guard,0);
shared.hitTarget('attack',shared.units[0],1000,'test',defeated);assert.equal(shared.practiceXP.ranger,10,'a defeated enemy awards experience once');
console.log('PASS: three novice stages and routing, 30/70/120 skill milestones, saved experience, locked skills, all R/T effects, cooldowns and character-specific kill credit');
const lesson=new MarchGame(7,{completed:[6],primaryUnlockedTypes:['guard'],practiceXP:{guard:30}});lesson.start();
for(let wave=0;wave<lesson.waveCount;wave++){
  for(const mob of lesson.mobs)if(mob.hp)lesson.hitTarget('attack',lesson.units[0],1000,'test',mob);
  lesson.tick(3);
}
assert.equal(lesson.phase,'running','kills alone cannot skip a skill-use lesson');
lesson.input={skill:true};lesson.tick(1/30);assert.equal(lesson.phase,'running');lesson.tick(.4);assert.equal(lesson.phase,'won');assert.ok(lesson.mobilityLearned('guard'));
for(const type of ['knight','spearman']){
  const g=new MarchGame(5,{completed:[0,1,2,6,7,8],primaryUnlockedTypes:[type],practiceXP:{knight:120,spearman:120},mobilityUnlockedTypes:[type],trainedTypes:[type]});
  assert.ok(g.setType(0,type));g.start();assert.ok(g.beginEvade());
  assert.equal(g.units[0].evade.kind,type==='knight'?'gallop':'backstep');
  g.units[0].evade=null;g.units[0].x=50;g.units[0].y=50;g.yaw=0;
  g.mobs=[{id:0,x:55,y:50,hp:200,maxHp:200,bow:false,cooldown:99}];g.target=g.mobs[0];g.input={attack:true};control(g,.3);
  assert.equal(g.mobs[0].hp,200,'polearms must draw back before contact');
  control(g,.2);assert.ok(g.mobs[0].hp<200,'new polearm classes have usable basic attacks');
  g.input={};control(g,.55);
  assert.ok(g.heroAux(g.units[0],'secondary'));control(g,1.1);assert.ok(g.heroAux(g.units[0],'ultimate'));
  assert.equal(g.units.length,1,'training always fields only the chosen character');assert.equal(g.units[0].type,type);
}
console.log('PASS: mandatory skill-use lessons, siege gating, per-role graduation, single-character deployment and both new polearm classes');

const incomplete=new MarchGame(6,{practiceXP:{guard:60},primaryUnlockedTypes:[],mobilityUnlockedTypes:[],trainedTypes:[]});incomplete.start();assert.equal(incomplete.learned('guard'),false,'XP cannot bypass the campaign reward');assert.equal(incomplete.heroSkill(incomplete.units[0]),false);assert.equal(incomplete.beginEvade(),false);

for(const type of ['guard','knight']){
  const progress={completed:[0,1,2,6,7,8],practiceXP:{[type]:200},primaryUnlockedTypes:[type],mobilityUnlockedTypes:[type],trainedTypes:[type],selectedType:type};
  for(const i of [6,7,8]){
    const g=new MarchGame(i,progress);
    for(const slot of ['primary','mobility','secondary','ultimate']){
      g.reset(i);g.start();const u=g.units[0];
      const accepted=slot==='primary'?g.heroSkill(u):slot==='mobility'?g.beginEvade():g.heroAux(u,slot);
      assert.equal(accepted,slot==='primary'?i!==6:slot!=='ultimate'&&i===8);
    }
  }
  const old=new MarchGame(6,{...progress,completed:[0,1,2]});assert.ok(['primary','secondary','ultimate'].every(slot=>!old.learned(type,slot)));assert.equal(old.mobilityLearned(type),false);assert.equal(old.practiceXP[type],200);
}
