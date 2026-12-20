const walkToHero=require('./walk-to-hero.cjs');
// Chromium touch regression. Uses the same environment variables as check-browser-input.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');

async function main(){
  const browser=await chromium.launch({executablePath:process.env.MARCHWARD_CHROMIUM});
  try{
    const portrait={width:390,height:844},landscape={width:844,height:390};
    const page=await browser.newPage({viewport:portrait,hasTouch:true,isMobile:true,deviceScaleFactor:2});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.addInitScript(()=>{
      let impl;
      Object.defineProperty(globalThis,'MarchGame',{get:()=>impl,set:Game=>{
        impl=class extends Game{constructor(...args){super(...args);globalThis.testGame=this;}};
      }});
    });
    const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';
    await page.goto(pathToFileURL(path.join(__dirname,file)).href);
    const tap=selector=>page.tap(selector);
    const point=async(selector,id,fx=.5,fy=.5)=>{
      const b=await page.locator(selector).boundingBox();
      assert(b,selector+' must be visible');
      return {id,x:b.x+b.width*fx,y:b.y+b.height*fy};
    };
    const checkLayout=async selectors=>{
      const problems=await page.evaluate(selectors=>{
        const issues=[];
        for(const el of document.querySelectorAll(selectors)){
          const r=el.getBoundingClientRect();
          if(!r.width||!r.height)continue;
          if(r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1||
             !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(el.id||el.textContent);
        }
        return issues;
      },selectors);
      assert.deepEqual(problems,[]);
    };
    const top='#field-menu,#touch-lesson,#main-action,#troop-map';
    const orders=top+',#army-orders button,#lane-order';
    const hero=top+',#pilot-pad,#switch-view,.ability-tile';
    const orient=async viewport=>{
      await page.setViewportSize(viewport);
      await page.locator('#rotate-device').waitFor({state:viewport.height>=viewport.width?'visible':'hidden'});
    };
    await page.waitForSelector('#rotate-device');
    await orient(landscape);
    await tap('#upload');await walkToHero(page,'guard',true);
    await page.waitForSelector('#home-screen');
    await checkLayout('#hall-view button');
    assert.doesNotMatch(await page.innerText('#home-skills'),/左鍵|右鍵|Shift/);
    await tap('#kingdom-map');
    for(const viewport of [{width:568,height:320},landscape]){
      await orient(viewport);
      await checkLayout('.province-pin,.realm-intel button');
      assert.equal(await page.locator('.province-pin[data-status=open]').count(),2);
      await tap('[data-region="28"]');
      assert.match(await page.innerText('.realm-lock'),/白脊關、潮汐口/);
      await tap('[data-region="22"]');
    }
    await tap('[data-deploy="22"]');
    await page.waitForFunction(()=>testGame.stage.province && testGame.phase==='command');
    await tap('#main-action');
    await page.waitForSelector('#pilot-pad');
    await page.evaluate(()=>testGame.finish('won','test'));
    await tap('#journey-report');
    await tap('[data-action="realm"]');
    assert.equal(await page.getAttribute('[data-region="22"]','data-status'),'own');
    await page.reload();await tap('#upload');await walkToHero(page,'guard',true);
    await tap('#kingdom-map');
    assert.equal(await page.getAttribute('[data-region="24"]','data-status'),'open');
    await tap('#close-dialog');
    await tap('#other-modes');await tap('#plain-map');
    assert.equal(await page.locator('.map-battle').count(),12);
    for(const viewport of [landscape,{width:568,height:320}]){
      await orient(viewport);
      await checkLayout('.map-battle');
    }
    await tap('#close-dialog');
    await tap('#expedition-enter');
    await page.waitForSelector('#army-orders');
    assert.equal(await page.getAttribute('#battle-screen','data-input'),'touch');
    for(const viewport of [{width:568,height:320},{width:667,height:280},{width:1024,height:768},landscape]){
      await orient(viewport);
      await checkLayout(orders);
    }
    await tap('[data-company="archers"]');
    const dest=await point('#map-scene',0,.25,.32);
    await page.touchscreen.tap(dest.x,dest.y);
    assert(await page.evaluate(()=>testGame.company==='archers'&&!!testGame.orders.archers.goal));
    await tap('[data-flag="0"]');
    await tap('#watch-army');
    await page.waitForFunction(()=>testGame.watchArmy&&testGame.elapsed>0);
    await tap('#watch-army');
    await page.waitForFunction(()=>testGame.phase==='command');
    await tap('#main-action');
    await page.waitForSelector('#pilot-pad');
    assert.equal(await page.locator('.ability-tile:visible').count(),1);
    await page.evaluate(()=>{
      testGame.trainedTypes=['guard'];
      testGame.mobilityUnlockedTypes=['guard'];
      testGame.primaryUnlockedTypes=['guard'];
      testGame.practiceXP.guard=120;
      for(const slot of Object.keys(testGame.ranks.guard))testGame.ranks.guard[slot]=1;
    });
    await page.waitForSelector('[data-slot="ultimate"]');
    await orient({width:568,height:320});
    await checkLayout(hero);
    await orient(landscape);
    await checkLayout(hero);
    assert(await page.evaluate(()=>{
      const tiles=Array.from(document.querySelectorAll('.ability-tile'),b=>b.getBoundingClientRect());
      return tiles.every((a,i)=>tiles.slice(i+1).every(b=>Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom)>=13));
    }),'skill spacing');
    const cdp=await page.context().newCDPSession(page);
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    const stick=await point('#pilot-pad',1,.5,.2),look=await point('#eyes',2,.52,.48);
    const turn={...look,x:look.x+65},attack=await point('.basic-action',3);
    const yaw=await page.evaluate(()=>testGame.yaw);
    await touch('touchStart',stick);
    await touch('touchStart',stick,look);
    await touch('touchMove',stick,turn);
    await touch('touchStart',stick,turn,attack);
    assert(await page.evaluate(yaw=>testGame.input.forward>.6&&testGame.input.attack&&
      Math.abs(testGame.yaw-yaw)>.1&&!document.pointerLockElement,yaw),'three independent touches');
    await touch('touchCancel');
    await page.waitForFunction(()=>!testGame.input.attack&&!testGame.input.forward);
    await tap('.skill-action');
    await page.waitForFunction(()=>testGame.units[0].nextSkill>0);
    await touch('touchStart',stick);
    await orient(portrait);
    await page.waitForFunction(()=>!testGame.input.forward&&testGame.paused);
    await touch('touchEnd');
    const pausedAt=await page.evaluate(()=>testGame.elapsed);
    await orient(landscape);
    assert.equal(await page.evaluate(()=>testGame.elapsed),pausedAt);
    await tap('#main-action');
    await page.waitForSelector('#pilot-pad');
    await checkLayout(hero);
    assert.match(await page.getAttribute('#eyes','aria-label'),/第三/);
    await tap('#switch-view');
    assert.equal(await page.evaluate(()=>localStorage.getItem('marchward-view')),'first');
    await tap('#main-action');
    await page.waitForFunction(()=>testGame.paused);
    await tap('#main-action');
    await page.waitForSelector('#pilot-pad');
    await tap('#troop-map');
    await page.waitForSelector('#army-orders');
    await checkLayout(orders);
    await tap('#field-menu');
    await tap('[data-tool="wide"]');
    assert.equal(await page.evaluate(()=>localStorage.getItem('marchward-wide')),'off');
    await orient(portrait);
    await orient(landscape);
    await tap('[data-tool="battle-home"]');
    await tap('#other-modes');await tap('#home-tutorial');
    await tap('[data-deploy="6"]');
    await tap('#touch-lesson');
    assert.match(await page.innerText('.brief-steps'),/搖桿/);
    await tap('[data-action="close"]');
    await page.waitForSelector('#pilot-pad');
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await page.waitForFunction(()=>testGame.paused);
    assert.deepEqual(errors,[]);
    console.log('PASS',file,'touch orders, movement + look + held attack, rotation, camera, menus and pause');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
