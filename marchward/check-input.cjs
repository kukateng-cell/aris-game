const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'dist/engine.js'),'utf8'));

function emitter(extra={}){
  const listeners=new Map();
  return Object.assign({addEventListener(type,fn){const list=listeners.get(type)||[];list.push(fn);listeners.set(type,list);},
    emit(type,event={}){for(const fn of listeners.get(type)||[])fn(event);}},extra);
}
async function main(){
  let modal=false,requests=0,captures=0;
  const elements=new Map();
  const element=id=>{
    if(!elements.has(id))elements.set(id,emitter({hidden:true,dataset:{},getContext:()=>({}),setPointerCapture(){captures++;}}));
    return elements.get(id);
  };
  const win=emitter({matchMedia:()=>({matches:true})});
  const doc=emitter({hidden:false,pointerLockElement:null,getElementById:element,querySelector:()=>modal?{}:null,querySelectorAll:()=>[],
    exitPointerLock(){this.pointerLockElement=null;this.emit('pointerlockchange');}});
  const canvas=element('eyes');
  canvas.requestPointerLock=()=>{requests++;assert.equal(canvas.hidden,false,'canvas is visible before asking to lock');return Promise.resolve();};
  const context=vm.createContext({window:win,document:doc,MarchGame,setTimeout,clearTimeout});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'dist/firstperson.js'),'utf8')+'\nglobalThis.TestPilot=FirstPerson;',context);
  const game=new MarchGame();game.start();const pilot=new context.TestPilot(game);
  const pointer=(button=0,pointerType='mouse')=>({button,pointerType,pointerId:1,clientX:100,clientY:100,preventDefault(){}});
  const key=code=>({code,repeat:false,target:{closest:()=>null},preventDefault(){}});
  const locked=()=>{doc.pointerLockElement=canvas;doc.emit('pointerlockchange');};

  pilot.syncInputState();assert.equal(pilot.suspended,true);assert.equal(element('mouse-lock-overlay').hidden,false);
  win.emit('keydown',key('KeyW'));canvas.onpointerdown(pointer(2));
  assert.equal(game.input.forward,0);assert.equal(game.tapSkill,false,'unlocked right-click must not cast');
  pilot.engage();assert.equal(requests,1);assert.equal(pilot.lockPending,true);
  locked();assert.equal(pilot.suspended,false);assert.equal(element('mouse-lock-overlay').hidden,true);
  const yaw=game.yaw;
  doc.emit('mousemove',{movementX:1000,movementY:1000});assert.equal(game.yaw,yaw,'ignore stale motion on capture');
  doc.emit('mousemove',{movementX:40,movementY:0,clientX:50000});assert.ok(Math.abs(game.yaw-yaw-.1)<1e-8,'look uses relative movement rather than screen position');
  win.emit('keydown',key('KeyW'));canvas.onpointerdown(pointer());
  assert.equal(game.input.forward,1);assert.equal(game.input.attack,true);
  doc.pointerLockElement=null;doc.emit('pointerlockchange');
  assert.equal(pilot.suspended,true);assert.equal(game.input.forward,0);assert.equal(game.input.attack,false);
  canvas.onpointerdown(pointer());const unlockedYaw=game.yaw;
  canvas.onpointermove({...pointer(),clientX:900});assert.equal(game.yaw,unlockedYaw,'desktop cannot silently fall back to dragging');
  assert.equal(captures,0,'mouse capture must not compete with pointer lock');

  pilot.release();canvas.requestPointerLock=()=>Promise.reject(new Error('denied'));pilot.engage();await Promise.resolve();await Promise.resolve();
  assert.equal(pilot.lockPending,false);assert.equal(pilot.suspended,true);assert.ok(pilot.lockMessage.includes('未能锁定'));
  assert.equal(element('capture-mouse').disabled,false,'a denied lock can be retried');
  canvas.requestPointerLock=()=>{requests++;return Promise.resolve();};pilot.engage();locked();
  assert.equal(game.input.attack,false,'capture click must not attack');
  win.emit('keydown',key('Escape'));assert.equal(doc.pointerLockElement,null);assert.equal(pilot.suspended,true);
  pilot.engage();locked();win.emit('keydown',key('KeyW'));canvas.onpointerdown(pointer());win.emit('blur');
  assert.equal(pilot.suspended,true);assert.equal(game.input.forward,0);assert.equal(game.input.attack,false);

  game.phase='command';pilot.syncInputState();assert.equal(pilot.suspended,false);assert.equal(element('mouse-lock-overlay').hidden,true);
  game.phase='running';pilot.syncInputState();assert.equal(pilot.suspended,true,'automatic return from the map waits for a capture click');
  game.paused=true;pilot.release();pilot.syncInputState();assert.equal(pilot.suspended,false);
  game.paused=false;canvas.hidden=true;pilot.engage();locked();assert.equal(doc.pointerLockElement,canvas);
  modal=true;pilot.release();pilot.syncInputState();assert.equal(element('mouse-lock-overlay').hidden,true);
  modal=false;pilot.syncInputState();assert.equal(pilot.suspended,true);

  canvas.requestPointerLock=undefined;pilot.engage();assert.ok(pilot.lockMessage.includes('未能锁定'));
  doc.pointerLockElement=canvas;doc.emit('pointerlockchange');assert.equal(doc.pointerLockElement,null,'late capture after cancellation is released');
  canvas.onpointerdown(pointer(0,'touch'));canvas.onpointermove({...pointer(0,'touch'),clientX:130});
  assert.equal(pilot.requiresLock,false);assert.equal(pilot.suspended,false);assert.equal(captures,1,'touch keeps its drag control');
  canvas.requestPointerLock=()=>Promise.resolve();canvas.onpointerdown(pointer());assert.equal(pilot.requiresLock,true,'switching back to a mouse restores confinement');
  pilot.release();
  console.log('PASS: relative mouse lock, escape/blur cleanup, rejection and retry, capture races, command and dialog transitions, touch switching');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
