const walkToHero=require('./walk-to-hero.cjs');
// Optional browser regression: supply MARCHWARD_PLAYWRIGHT and MARCHWARD_CHROMIUM
// when Playwright is installed outside this project.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT || 'playwright-core');

async function main(){
  const browser=await chromium.launch({headless:true,...(process.env.MARCHWARD_CHROMIUM?{executablePath:process.env.MARCHWARD_CHROMIUM}:{})});
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  const checkpoint=name=>console.log('PASS:',name);
  const capture=async()=>{
    await page.locator('#capture-mouse').click();
    // Chromium briefly rejects recapture immediately after an Escape gesture.
    try{await page.waitForFunction(()=>!!document.pointerLockElement,{},{timeout:1500});}
    catch{await page.waitForTimeout(1200);await page.locator('#capture-mouse').click();await page.waitForFunction(()=>!!document.pointerLockElement);}
  };
  try{
    await page.addInitScript(()=>{
      let value;
      Object.defineProperty(globalThis,'MarchGame',{configurable:true,get(){return value;},set(Original){value=class extends Original{constructor(...args){super(...args);globalThis.testGame=this;}};}});
    });
    await page.goto(pathToFileURL(path.join(__dirname,'dist/index.html')).href);
    await page.keyboard.press('f');await walkToHero(page);
    await page.locator('#home-enter').click();
    await page.waitForFunction(()=>document.pointerLockElement===document.getElementById('eyes'));
    await page.evaluate(()=>{testGame.commandIn=3600;});
    checkpoint('capture on start');
    const view=page.locator('#switch-view');
    await page.keyboard.down('w');
    await page.keyboard.press('v');
    await page.waitForFunction(()=>localStorage.getItem('marchward-view')==='third');
    assert(await page.evaluate(()=>document.pointerLockElement===document.getElementById('eyes') && testGame.input.forward===1));
    await page.keyboard.up('w');
    checkpoint('V switches to third person while moving');
    const yaw=await page.evaluate(()=>testGame.yaw);
    await page.mouse.move(-300,200);await page.mouse.move(1700,600);await page.mouse.move(640,400);
    assert(await page.evaluate(()=>!!document.pointerLockElement));
    assert.notEqual(await page.evaluate(()=>testGame.yaw),yaw);
    checkpoint('relative movement beyond all viewport edges');
    await page.keyboard.down('w');await page.mouse.down();
    await page.waitForFunction(()=>testGame.input.forward===1 && testGame.input.attack);
    await page.keyboard.press('Escape');await page.locator('#mouse-lock-overlay').waitFor({state:'visible'});
    const stopped=await page.evaluate(()=>({time:testGame.elapsed,x:testGame.units[0].x}));
    await page.waitForTimeout(220);
    assert.deepEqual(await page.evaluate(()=>({time:testGame.elapsed,x:testGame.units[0].x})),stopped);
    assert.equal(await page.evaluate(()=>testGame.input.attack),false);
    await page.mouse.up();await page.keyboard.up('w');
    await view.click();
    assert.equal(await page.evaluate(()=>localStorage.getItem('marchward-view')),'first');
    assert(await page.locator('#mouse-lock-overlay').isVisible());
    await capture();
    await page.waitForFunction(t=>testGame.elapsed>t,stopped.time);
    checkpoint('Escape freezes time and clears movement/attack; click resumes');
    await page.evaluate(()=>document.exitPointerLock());
    await page.locator('#mouse-lock-overlay').waitFor({state:'visible'});
    await page.locator('#help').click();await page.locator('#dialog[data-view="brief"]').waitFor({state:'visible'});
    assert(await page.locator('#mouse-lock-overlay').isHidden());
    await page.locator('#close-dialog').click();
    await page.waitForFunction(()=>!!document.pointerLockElement);
    checkpoint('dialog releases mouse and closing it captures again');
    await page.evaluate(()=>{testGame.phase='command';testGame.commandLeft=5;});
    await page.waitForFunction(()=>!document.pointerLockElement && testGame.phase==='command');
    await page.locator('#main-action').click();
    await page.waitForFunction(()=>!!document.pointerLockElement && testGame.phase==='running');
    checkpoint('completing orders captures again without an extra click');
    await page.evaluate(()=>{testGame.phase='command';testGame.commandLeft=.5;});
    await page.waitForFunction(()=>testGame.phase==='running' && !document.pointerLockElement && !document.getElementById('mouse-lock-overlay').hidden);
    const commandTime=await page.evaluate(()=>testGame.elapsed);await page.waitForTimeout(180);
    assert.equal(await page.evaluate(()=>testGame.elapsed),commandTime);
    await capture();await page.evaluate(()=>{testGame.commandIn=3600;});
    checkpoint('automatic command return waits for a new capture gesture');
    await page.evaluate(()=>document.exitPointerLock());await page.locator('#mouse-lock-overlay').waitFor({state:'visible'});
    await page.evaluate(()=>{window.originalLock=document.getElementById('eyes').requestPointerLock;document.getElementById('eyes').requestPointerLock=()=>Promise.reject(new Error('test denied'));});
    await page.locator('#capture-mouse').click();
    await page.waitForFunction(()=>document.getElementById('mouse-lock-message').textContent.includes('未能鎖定'));
    assert(await page.locator('#capture-mouse').isEnabled());
    const failedTime=await page.evaluate(()=>testGame.elapsed);
    await page.mouse.click(640,300,{button:'right'});await page.waitForTimeout(180);
    assert.equal(await page.evaluate(()=>testGame.elapsed),failedTime);
    await page.evaluate(()=>{document.getElementById('eyes').requestPointerLock=window.originalLock;});await capture();
    checkpoint('denied capture stays paused and can be retried');
    await page.keyboard.down('w');
    // Dispatch blur to exercise window-focus loss in headless Chromium as well.
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await page.waitForFunction(()=>!document.pointerLockElement);
    await page.locator('#mouse-lock-overlay').waitFor({state:'visible'});
    assert.equal(await page.evaluate(()=>testGame.input.forward),0);await page.keyboard.up('w');
    checkpoint('focus loss releases capture and clears held keys');
    assert.deepEqual(errors,[]);
  }catch(error){
    console.error('Input state:',await page.evaluate(()=>({phase:globalThis.testGame?.phase,time:globalThis.testGame?.elapsed,locked:!!document.pointerLockElement,overlay:document.getElementById('mouse-lock-overlay')?.hidden,message:document.getElementById('mouse-lock-message')?.textContent})).catch(()=>null));
    throw error;
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
