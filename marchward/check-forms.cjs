const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
const walkToHero=require('./walk-to-hero.cjs');
require('./dist/engine.js');
require('./dist/skill-icons.js');
const forms=Object.keys(MarchGame.forms);

function combat(){
  assert.equal(forms.length,7);
  assert.equal(new Set(forms.map(t=>MarchGame.forms[t].title)).size,7);
  for(const type of forms){
    const g=new MarchGame(6,{selectedType:type});
    assert.equal(g.chosenType,type);
    for(const slot of ['basic','primary','mobility','secondary','ultimate']){
      assert.doesNotMatch(skillIcon(type,slot),/undefined/);
    }
    for(const stage of [6,7,8]){
      g.reset(stage);g.start();
      const u=g.units[0];assert.equal(u.type,type);
      if(stage===7){assert(g.heroSkill(u));g.tick(.7);}
      if(stage===8){assert(g.beginEvade());g.tick(.7);}
      for(let i=0;i<600&&g.phase==='running';i++){
        for(const foe of g.mobs)if(foe.hp)g.hitTarget('attack',u,500,'fixture',foe);
        g.tick(.033);
      }
      assert.equal(g.phase,'won',type+' lesson '+stage);
    }
    assert(g.trainingComplete(type));assert(!g.trainingComplete('guard'));
    assert.equal(g.practiceXP[type],120);
    assert.equal(g.practiceXP.guard,0);
    for(const skill of MarchGame.skillbook[type]){
      g.reset(6);g.start();g.yaw=0;
      const u=g.units[0],foe=g.mobs[0];
      foe.x=u.x+2;foe.y=u.y;foe.hp=1000;u.hp=30;
      const ally={x:u.x+1,y:u.y,hp:20,maxHp:100};
      const far={...ally,x:u.x+20},dead={...ally,hp:0};
      g.troops=[ally,far,dead];
      g.releaseForm(u,skill.slot);
      const fx=skill.effect,hits=fx.power?fx.count||1:0;
      assert.equal(foe.hp,1000-hits*(fx.power||0),type+' '+skill.slot);
      assert.equal(u.hp,30+(fx.heal||fx.drain||0));
      assert.equal(ally.hp,20+(fx.allies?fx.heal:0));assert.equal(far.hp,20);assert.equal(dead.hp,0);
      if(fx.slow)assert.equal(foe.slowUntil,fx.slow);
      if(fx.focus)assert.equal(u.focusUntil,fx.focus);
      if(fx.shield)assert.equal(u.shield,fx.shield);
      if(type==='tortoise'&&skill.slot==='primary')assert(foe.x>u.x+2);
    }
  }
  console.log('PASS all seven forms, separate training and experience, skill icons and 21 combat skills');
}

async function court(browser,mobile){
  const page=await browser.newPage(mobile?{viewport:{width:568,height:320},hasTouch:true,isMobile:true,reducedMotion:'reduce'}:
    {viewport:{width:1280,height:720},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';
  await page.goto(pathToFileURL(path.resolve(__dirname,file)).href);
  const click=sel=>mobile?page.tap(sel):page.click(sel);
  const upload=async()=>{await click('#upload');await page.waitForSelector('#hall-walk');};
  await upload();
  if(mobile)await click('#spirit-gate');else await page.keyboard.press('q');
  assert.equal(await page.locator('#home-heroes [data-hero]').count(),7);
  await page.waitForFunction(()=>[...document.querySelectorAll('#home-heroes img')].every(n=>n.naturalWidth>0));
  await page.keyboard.press('e');assert(await page.isHidden('#resume-walk'));
  for(const type of forms){
    const f=MarchGame.forms[type];
    if(type==='wolf'&&!mobile){
      await page.keyboard.down('w');await page.waitForSelector('[data-hero=wolf].in-reach');
      await page.keyboard.up('w');await page.keyboard.press('e');
    }else await walkToHero(page,type,mobile);
    assert.equal(await page.innerText('#home-hero-name'),f.name);
    await click('#home-memory');
    assert.equal(await page.innerText('#dialog-title'),f.title);
    const scene=()=>page.evaluate(()=>document.querySelector('.spirit-tale canvas').toDataURL('image/webp',.52));
    if(type==='wolf'){
      const first=await scene();await page.waitForTimeout(170);
      assert.equal(first===await scene(),mobile,'motion preferences');
    }
    for(let i=0;i<3;i++){
      assert.equal(await page.innerText('.spirit-tale p'),f.tale[i]);
      assert(await page.evaluate(()=>{
        const d=document.querySelector('#dialog');
        return d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth+1;
      }),type+' story fits');
      if(i<2)await click('#tale-next');
    }
    await click('#tale-prev');await click('#tale-next');
    await click('[data-memory]');
    assert.match(await page.innerText('#home-attack'),new RegExp(f.damage+f.bonus+'$'));
    await click('#home-enter');await page.waitForSelector('#battle-screen');
    assert((await page.textContent('#roster')).includes(f.name));
    assert((await page.innerText('#roster')).includes('/'+f.hp));
    if(!mobile)await page.keyboard.press('v');
    await page.waitForTimeout(150);await page.reload();await upload();
    assert(await page.isVisible('[data-hero='+type+']'));
    const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('marchward-progress')));
    assert.equal(save.selectedType,type);assert(save.hall.active.includes(type));
    assert.equal(new MarchGame(6,save).memoryPoints,1);
  }
  await click('#spirit-gate');assert(await page.isVisible('[data-hero=guard]'));
  assert.equal(await page.locator('[data-preview]').count(),4);
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS',file,mobile?'touch':'desktop','walk, synchronize, illustrated stories, free memory, deployment and reload');
}
(async()=>{
  combat();
  const browser=await chromium.launch({executablePath:process.env.MARCHWARD_CHROMIUM});
  try{for(const touch of [false,true])await court(browser,touch);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
