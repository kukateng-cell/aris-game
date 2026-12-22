const assert=require('node:assert/strict');
require('./dist/engine.js');

function fixture(type){
  const progress={completed:[0,1,2,3,4,5,6,7,8],selectedType:type,practiceXP:{[type]:150},
    trainedTypes:[type],primaryUnlockedTypes:[type],mobilityUnlockedTypes:[type]};
  const g=new MarchGame(10,progress);
  assert.ok(g.start());
  const u=g.units[0];
  assert.equal(u.type,type);
  g.yaw=0;
  const step=(dt=.01)=>{g.elapsed+=dt;g.controlHero(u,dt);};
  return {g,u,step};
}

for(const type of Object.keys(MarchGame.types)){
  for(const slot of ['basic','primary','secondary','ultimate','mobility']){
    const {g,u,step}=fixture(type),label=type+' '+slot;
    const skill=MarchGame.skillbook[type].find(s=>s.slot===slot);
    if(slot==='mobility'){
      assert.ok(g.beginEvade());assert.ok(u.evade);
    }else{
      if(slot==='basic')g.tapAttack=true;
      else if(slot==='primary')g.tapSkill=true;
      else g.tapAux=slot;
      step();
      const action=u.attackAnimation;
      assert.equal(action.slot,slot,label);
      if(skill)assert.equal(action.hitAt,skill.windup,label);
      while(action.age+.011<action.hitAt)step();
      assert.ok(!action.struck&&!u.skillMotion&&!u.chargeLeft&&!u.recovery,label);
      assert.ok(!u.shield&&!u.focusUntil&&!g.lessonUsed.primary,label);
      assert.ok(!g.events.some(e=>e.kind==='attack'||e.kind==='arrowFlight'||e.amount>0),label);
      step();
      if(skill)assert.equal(u.skillMotion.slot,slot,label);
      if(slot==='primary'&&['guard','knight'].includes(type)){
        assert.ok(u.chargeLeft>0&&!u.recovery,label);
      }else if(type==='ranger'&&slot==='primary'){
        assert.equal(u.burstShots,2);assert.equal(u.recovery,null);
      }else assert.ok(u.recovery,label);
    }
    for(let i=0;i<300&&!u.recovery;i++)step();
    assert.equal(u.recovery?.slot,slot,label);
    if(skill)assert.ok(Math.abs(u.recovery.total-skill.recovery)<1e-6,label);
    if(slot==='mobility')assert.equal(u.recovery.total,MarchGame.types[type].mobility.recovery);
    if(type==='ranger'&&slot==='primary')assert.equal(u.burstShots,0);
    const {x,y}=u,left=u.recovery.left;
    g.input={forward:-1};
    g.togglePause();g.tick(1);g.togglePause();
    assert.equal(u.recovery.left,left,label);
    assert.equal(g.beginEvade(),false,label);
    assert.equal(g.heroSkill(u),false,label);
    assert.equal(g.heroAux(u,'ultimate'),false,label);
    step(.04);
    assert.equal(u.x,x,label+' cannot immediately retreat');assert.equal(u.y,y);
    while(u.recovery&&u.recovery.left>left*.42)step();
    assert.ok(g.actionSpeed(u)>0&&g.actionSpeed(u)<1,label+' accelerates gradually');
    while(u.recovery)step();
    const at=u.x,pace=MarchGame.forms[type]?.pace??(type==='knight'?6.3:4.5);step(.1);
    assert.ok(Math.abs(at-u.x-pace*.1)<1e-6,label+' full movement returns');
  }
}
console.log('PASS: windups, contact, full recovery, pause and retreat speed for all hero actions');
