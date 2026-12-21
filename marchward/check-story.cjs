const walkToHero=require('./walk-to-hero.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';

async function campaign(browser,mobile){
  const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  await page.addInitScript(()=>{
    let value;
    Object.defineProperty(globalThis,'MarchGame',{configurable:true,get:()=>value,set(Original){
      value=class extends Original{constructor(...args){super(...args);globalThis.testGame=this;}};
    }});
  });
  const click=selector=>mobile?page.tap(selector):page.click(selector);
  const act=key=>click('[data-story="'+key+'"]');
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('marchward-progress')).story);
  async function scene(id,part){
    await page.waitForFunction(([id,part])=>{
      const s=JSON.parse(localStorage.getItem('marchward-progress')).story;
      return document.querySelector('#dialog[open] .ink-page')&&s.id===id&&s.page===part;
    },[id,part]);
    assert(await page.locator('#dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'overflow '+id+' '+part);
    const captions=await page.locator('.river-theatre input').evaluate(bar=>[1.5,4.5,7.5].map(t=>{
      bar.value=t;bar.dispatchEvent(new Event('input'));
      return document.querySelector('.river-theatre strong').textContent;
    }));
    assert.equal(new Set(captions).size,3);
    assert.ok(captions.every(Boolean));
    const img=page.locator('.ink-art img');
    if(await img.count())await img.evaluate(el=>el.decode());
    return page.locator('.ink-page').innerText();
  }
  await page.goto(pathToFileURL(path.resolve(__dirname,file)).href);
  await click('#upload');await walkToHero(page,'guard',mobile);
  await click('#home-story');
  await act('index');
  assert.equal(await page.locator('.ink-chapters button').count(),16);
  assert(await page.locator('[data-story="read-28"]').isDisabled());
  await act('resume');
  const north=[22,24,26],south=[23,25,27];
  const order=[6,7,8,0,1,2,3,4,5,...(mobile?south:north),...(mobile?north:south),28];
  for(const [i,id] of order.entries()){
    const pre=await scene(id,'before');
    if(id===1)assert.match(pre,mobile?/三船難民/:/燒退了/);
    await act('deploy');
    await page.waitForFunction(id=>testGame.stageIndex===id&&['running','command'].includes(testGame.phase),id);
    // Exercise the real results, saves and transitions without playing every battle.
    await page.evaluate(()=>{
      if(testGame.phase==='command')testGame.resumeCommand();
      if(testGame.stageIndex===6)testGame.awardPractice(30);
      testGame.finish('won','story fixture');
    });
    const post=await scene(id,'after');
    if(id===6||id===8)assert.match(post,/本戰收穫/);
    if(id===24)assert.equal(post.includes('退了燒'),!mobile);
    if(id===27)assert.equal(post.includes('三戶人家'),mobile);
    if(id===28)break;
    if(id===0)await act(mobile?'writ':'aid');
    else if(id===6&&!mobile){
      await act('walk');
      await page.waitForFunction(()=>testGame.journey?.time>0.15);
      await page.keyboard.down('w');
      await scene(7,'before');
      await page.keyboard.up('w');
    }else await act('read-'+order[i+1]);
  }
  assert.equal(await page.locator('.ink-lights .lit').count(),7);
  await act(mobile?'pact':'seal');
  assert.match(await scene(28,'ending'),mobile?/七岸同盟/:/一印七燈/);
  assert.deepEqual((await read()).seen.slice().sort(),order.slice().sort());
  await act('coda');
  assert.match(await page.locator('.journal').innerText(),mobile?/七個人按手印/:/渡河的公文/);
  await click('[data-action="close"]');
  assert(await page.locator('#modern-screen').isVisible());
  await page.reload();
  await click('#upload');await walkToHero(page,'guard',mobile);
  await click('#home-story');
  assert.match(await scene(28,'ending'),mobile?/七岸同盟/:/一印七燈/);
  await act('after');
  await act(mobile?'seal':'pact');
  assert.match(await scene(28,'ending'),mobile?/一印七燈/:/七岸同盟/);
  await act('home');
  // Simulate a pre-story save. Completed battles can be read without redeploying.
  await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('marchward-progress'));
    delete s.story;delete s.hall;
    localStorage.setItem('marchward-progress',JSON.stringify(s));
  });
  await page.reload();
  await click('#upload');await walkToHero(page,'guard',mobile);
  await click('#home-story');
  await act('index');
  await act('read-28');
  await act('after');
  await scene(28,'after');
  await click('#close-dialog');
  assert.match(await page.locator('#story-bookmark').innerText(),/曜石王城/);
  await click('#home-story');
  await scene(28,'after');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log((mobile?'Touch':'Desktop')+' story, chapter replay, ending and saves passed');
}
(async()=>{
  const browser=await chromium.launch(process.env.MARCHWARD_CHROMIUM?{executablePath:process.env.MARCHWARD_CHROMIUM}:{});
  try{for(const mobile of [false,true])await campaign(browser,mobile);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
