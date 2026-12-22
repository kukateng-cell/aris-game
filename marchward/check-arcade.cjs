const assert=require('node:assert/strict');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const walkToHero=require('./walk-to-hero.cjs');
require('./dist/engine.js');

// Use the regular movement, aiming and basic attack controls, with no skills or upgrades.
function play(g){
  const a=g.arcade,u=g.units[0],s=g.stage;
  let i=0;
  const path=[[-1.95,0],[-1.95,1.95],[1.95,1.95],[1.95,-1.95],[-1.95,-1.95]];
  while(g.phase==='running'){
    if(a.ice){
      const [r,c]=path[i];
      const dx=c-a.col,dy=r-a.row;
      g.input={side:Math.sign(dx)*(Math.abs(dx)>.09),forward:-Math.sign(dy)*(Math.abs(dy)>.09)};
      if(Math.hypot(dx,dy)<.15)i=i===4?1:i+1;
    }else{
      let goal=g.arcadeGoal(),attack=false;
      if(a.cart){
        const nearest=g.mobs.filter(m=>m.hp).sort((l,r)=>dist(l,u)-dist(r,u))[0];
        if(nearest&&dist(nearest,a.cart)<10){goal=nearest;attack=dist(u,goal)<5;}
      }
      const d=dist(u,goal);g.yaw=Math.atan2((goal.y-u.y)/1.95,goal.x-u.x);
      g.input={forward:d>(a.bank?1:attack?2.4:3.6)?1:0};
      if(attack&&u.nextAttack<=0)g.tapAttack=true;
    }
    g.tick(.08);
  }
}
function dist(p,q){return Math.hypot(p.x-q.x,(p.y-q.y)/1.95);}
function start(index){
  const g=new MarchGame(MarchGame.arcade[index].id);
  assert(g.start());return g;
}
function rules(){
  assert.deepEqual(MarchGame.arcade.map(s=>s.id),[34,35,36]);
  for(const s of MarchGame.arcade)for(const type of Object.keys(MarchGame.types)){
    const g=new MarchGame(s.id,{completed:[0,1,2,3,4,5,6,7,8],selectedType:type});
    assert(g.start());assert.equal(g.units[0].type,type);
    play(g);assert.equal(g.phase,'won',type+' '+s.name);
    assert.equal(g.practiceXP[type],30);assert.equal(g.beginJourney(),false);
    g.reset();g.start();play(g);assert.equal(g.practiceXP[type],30);
    g.reset(6);assert.equal(g.arcade,null);assert(g.mobs.length);
  }
  let g=start(0);
  g.tick(2);assert.equal(g.arcade.score,0);g.units[0].x=19;
  g.arcadeFoe(22,50);g.tick(.2);assert(g.arcade.blocked);assert.equal(g.arcade.score,0);
  g.mobs[0].hp=0;g.tick(.2);assert(g.arcade.score>0);
  g=start(0);g.tick(110);assert.equal(g.phase,'lost');
  g=start(1);g.input={forward:1};g.tick(2.1);assert.equal(g.arcade.held,1);
  g.hurtUnit(g.units[0],2,g.units[0],'hit','arrow');assert.equal(g.arcade.held,0);
  assert.equal(g.arcade.stars.length,10);
  g=start(1);g.arcade.held=4;g.tick(.03);assert.equal(g.arcade.score,8);
  assert.equal(g.arcade.held,0);
  g=start(2);g.tick(2.3);g.togglePause();g.tick(20);assert.equal(g.arcade.lives,3);
  g.togglePause();g.tick(12);assert.equal(g.phase,'lost');assert.equal(g.arcade.lives,0);
  console.log('PASS 14 heroes × 3 modes, first wins, replay, escort contest, stars, pause, ice and timeout');
}

async function browserTest(browser,touch){
  const p=await browser.newPage({viewport:touch?{width:568,height:320}:{width:1280,height:720},
    isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
  await p.addInitScript(()=>{
    let game;
    Object.defineProperty(window,'MarchGame',{get:()=>game,set:base=>{game=class extends base{
      constructor(...args){super(...args);window.game=this;}
    };}});
  });
  const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';
  await p.goto(pathToFileURL(path.resolve(__dirname,file)).href);
  const click=sel=>touch?p.tap(sel):p.click(sel);
  await click('#upload');await walkToHero(p,'guard',touch);await click('#home-arcade');
  for(const mode of ['ice','escort','bank']){
    assert.equal(await p.locator('[data-game]').count(),3);
    await click('[data-game='+mode+']');
    await p.waitForFunction(()=>game.elapsed>.1);
    assert.equal(await p.evaluate(()=>game.stage.arcade),mode);
    if(mode==='ice'){
      assert(!await p.isVisible('#combat-hud'));
      if(!touch){
        await p.keyboard.down('d');await p.waitForFunction(()=>game.arcade.col>.4);await p.keyboard.up('d');
      }else{
        const rect=await p.locator('#pilot-pad').boundingBox();
        const session=await p.context().newCDPSession(p);
        const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
        const move=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points});
        await move('touchStart',[{x,y}]);await move('touchMove',[{x:x+32,y}]);
        await p.waitForFunction(()=>game.arcade.col>.4);
        await move('touchEnd',[]);
      }
      await p.evaluate(()=>game.tick(15));
      await click('[data-action^=restart-]');await p.waitForFunction(()=>game.phase==='running');
      assert.equal(await p.evaluate(()=>game.arcade.lives),3);
    }else assert(await p.isVisible('#combat-hud'));
    await p.evaluate(`(() => { ${dist} (${play})(game); })()`);
    await p.waitForSelector('#dialog[data-view=result]');
    assert.equal(await p.evaluate(()=>game.phase),'won');
    if(mode!=='bank')await click('[data-action=arcade]');
  }
  await click('[data-action=home]');await p.reload();await click('#upload');
  await walkToHero(p,'guard',touch);await click('#home-arcade');
  assert.doesNotMatch(await p.innerText('.arcade-grid'),/首勝/);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',file,touch?'touch':'desktop','picker, actual movement, retry, switch games and reload');
}
(async()=>{
  rules();const browser=await chromium.launch({executablePath:process.env.MARCHWARD_CHROMIUM});
  try{for(const touch of [false,true])await browserTest(browser,touch);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
