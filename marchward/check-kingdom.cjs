const assert=require('node:assert/strict');
require('./dist/engine.js');

const regions=MarchGame.provinces;
assert.equal(regions.length,7);
const available=g=>regions.filter(p=>g.canEnterStage(p.id)&&!g.completedStages.includes(p.id)).map(p=>p.id);
let game=new MarchGame(0,{completed:[0,1,2,6,7,8,10,21]});
assert.deepEqual(available(game),[22,23]);
game.reset(28);assert.equal(game.start(),false);
game.reset(22);game.start();game.finish('lost','test');
assert.deepEqual(available(game),[22,23]);
// Play both branches to completion using only the normal formation and game tick APIs.
for(const [id,lanes,unlocked] of [[22,'112',[23,24]],[24,'112',[23,26]],[26,'112',[23]],
    [23,'112',[25]],[25,'112',[27]],[27,'100',[28]],[28,'111',[]]]){
  game.reset(id);assert(game.start());assert(game.openOrders());
  const p=game.stage;
  assert.equal(game.mobs.length,p.groups.reduce((a,b)=>a+b));
  assert.equal(game.battle.reserve,p.reserve);
  for(const [k,x,y] of p.zones){
    assert.equal(game.terrainAt(x,y),k);
    assert.equal(game.marchSpeed({x,y}),MarchGame.ground[k][1]);
  }
  Object.keys(MarchGame.companies).forEach((company,n)=>{
    const lane=Number(lanes[n]);
    game.selectCompany(company);game.orderLane(lane);game.orderCompany(game.battle.flags[lane]);
  });
  game.resumeCommand();
  game.tick(p.limit+1);
  assert.equal(game.phase,'won',p.name);
  game=new MarchGame(0,{completed:game.completedStages});
  assert.deepEqual(available(game),unlocked);
  assert(game.canEnterStage(id));
}
console.log('PASS original progress, branch locks, defeats, terrain, seven full battles, reloads and replay');
