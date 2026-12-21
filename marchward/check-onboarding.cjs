// All save tests use isolated, disposable Playwright contexts.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
const walkToHero=require('./walk-to-hero.cjs');
const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';

async function check(browser,mobile){
  const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',
    viewport:mobile?{width:568,height:320}:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8500);
  const click=sel=>mobile?page.tap(sel):page.click(sel);
  const storage=()=>page.evaluate(()=>({...localStorage}));
  await page.goto(pathToFileURL(path.resolve(__dirname,file)).href);
  const initial=await storage();
  await page.evaluate(()=>{
    localStorage.setItem('marchward-progress',JSON.stringify({version:8,selectedType:'ranger',
      completed:[6,7,8,0],practiceXP:{ranger:120},trainedTypes:['ranger'],primaryUnlockedTypes:['ranger'],
      mobilityUnlockedTypes:['ranger'],story:{id:0,page:'after',seen:[6,7,8,0]}}));
    localStorage.setItem('marchward-records','{"1":23,"2":14}');
    localStorage.setItem('marchward-sound','off');
    localStorage.setItem('marchward-view','third');
    localStorage.setItem('marchward-wide','off');
    localStorage.setItem('other-app','untouched');
  });
  await page.reload();
  const original=await storage();
  await click('#reset-progress');
  assert(await page.isVisible('[data-action=erase-progress]'));
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'close');
  await click('[data-action=close]');
  assert.deepEqual(await storage(),original);
  await click('#upload');
  await walkToHero(page,'ranger',mobile);
  assert(await page.isHidden('#quick-goal'));
  await click('#home-guide');
  assert.match(await page.innerText('[data-deploy="6"]'),/重練/);
  await click('[data-deploy="6"]');
  await page.waitForSelector('#lesson-hud.training');
  assert.equal(JSON.parse((await storage())['marchward-progress']).practiceXP.ranger,120);
  await page.reload();
  await click('#upload');
  await click('#home-guide');
  await click('[data-action=confirm-reset]');
  await Promise.all([page.waitForEvent('load'),click('[data-action=erase-progress]')]);
  assert(await page.isVisible('#modern-screen'));
  const after=await storage();
  assert(!after['marchward-records']);
  assert.deepEqual(JSON.parse(after['marchward-progress']),JSON.parse(initial['marchward-progress']));
  for(const k of ['marchward-sound','marchward-view','marchward-wide','other-app'])assert.equal(after[k],original[k]);
  await click('#upload');
  assert.equal(await page.locator('[data-hero]').count(),3);
  assert(await page.isVisible('[data-hero=guard].suggested'));
  await click('#home-guide');
  await click('[data-action=approach]');
  await page.waitForSelector('[data-hero=guard].in-reach');
  assert(await page.isHidden('#home-enter'));
  await click('#sync-hero');
  assert(await page.isVisible('.depart > #home-enter:first-child'));
  assert.match(await page.innerText('#quick-stage'),/新手訓練 1\/3/);
  assert.match(await page.innerText('#quick-goal'),mobile?/長按普攻/:/長按左鍵/);
  const fresh=JSON.parse((await storage())['marchward-progress']);
  assert.deepEqual(fresh.completed,[]);
  assert.deepEqual(fresh.story.seen,[]);
  assert.equal(fresh.practiceXP.ranger,0);
  await click('#home-enter');
  await page.waitForSelector('#lesson-hud.training');
  assert.match(await page.innerText('#lesson-heading'),mobile?/搖桿/:/WASD|按住 W 前進/);
  if(mobile){
    await page.waitForSelector('#pilot-pad');
    const pad=await page.locator('#pilot-pad').boundingBox();
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:pad.x+pad.width*.5,y:pad.y+pad.height*.15}]});
    await page.waitForFunction(()=>document.querySelector('#lesson-heading').textContent.includes('普攻'));
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
    await page.waitForSelector('#eyes[data-locked="true"]:visible');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>document.querySelector('#lesson-heading').textContent.includes('左鍵'));
    await page.keyboard.up('w');
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS',file,mobile?'touch':'keyboard','cancel, replay, reset, fresh hero guidance and live training');
}

(async()=>{
  const browser=await chromium.launch(process.env.MARCHWARD_CHROMIUM?{executablePath:process.env.MARCHWARD_CHROMIUM}:{});
  try{for(const mobile of [false,true])await check(browser,mobile);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
