const walkToHero=require('./walk-to-hero.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');

async function main(){
  const browser=await chromium.launch({headless:true,executablePath:process.env.MARCHWARD_CHROMIUM});
  try{
    const mobile=process.env.MARCHWARD_MOBILE==='1';
    const page=await browser.newPage(mobile
      ?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}
      :{viewport:{width:900,height:620}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,process.argv[2]||'dist/index.html')).href);
    await page.evaluate(()=>{
      const orig=FirstPerson.prototype.draw;
      FirstPerson.prototype.draw=function(){window.battleView=this;return orig.call(this);};
    });
    await page.click('#upload');await walkToHero(page,'guard',mobile);await page.click('#other-modes');
    if(mobile)await page.tap('#home-endless');
    else await page.locator('#home-endless').click();
    await page.waitForFunction(()=>window.battleView?.project);
    const failures=await page.evaluate(()=>{
      const view=window.battleView,g=view.g,types=Object.keys(MarchGame.types),fail=[];
      g.completedStages=[0,1,2,3,4,5,6,7,8];g.primaryUnlockedTypes=types;g.mobilityUnlockedTypes=types;g.trainedTypes=types;
      const canvas=document.createElement('canvas');canvas.width=view.w;canvas.height=view.h;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      function fingerprint(){
        const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        let hash=0,ink=0;for(let i=3;i<data.length;i+=4)if(data[i]){ink++;hash=(Math.imul(hash,31)+i+data[i])|0;}
        return ink?hash:null;
      }
      for(const type of types){
        g.ranks[type]={primary:1,secondary:1,ultimate:1,mobility:1};g.practiceXP[type]=150;
        g.chosenType=type;g.reset(9);g.start();
        // Inspect only the foreground. Neither hand, a resting shield, nor
        // a stray prop should occupy the left side or the crosshair.
        const weaponFrames=[];
        for(const power of [0,1]){
          const {width:w,height:h}=canvas;
          ctx.clearRect(0,0,w,h);
          HeroHands.draw(view,ctx,{...g.units[0],draw:{power}},w,h);
          const pixels=ctx.getImageData(0,0,w,h).data;
          let left=w,bottom=0;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
            const pixel=(i-3)/4;
            left=Math.min(left,pixel%w);bottom=Math.max(bottom,Math.floor(pixel/w));
          }
          if(left<w*.51||bottom<h*(MarchGame.forms[type]?.6:.96))fail.push(type+' weapon framing, power '+power);
          weaponFrames.push(fingerprint());
        }
        if(weaponFrames[0]===weaponFrames[1])fail.push(type+' missing charged pose');
        g.tapAttack=true;
        const poses=new Set();
        for(const dt of [.04,.2,.38,.22]){
          g.tick(dt);ctx.clearRect(0,0,canvas.width,canvas.height);
          HeroHands.draw(view,ctx,g.units[0],canvas.width,canvas.height);
          poses.add(fingerprint());
        }
        if(poses.has(null)||poses.size<3)fail.push(type+' first person wind-up and release');
        for(const slot of ['primary','secondary','ultimate','mobility']){
          g.chosenType=type;g.reset(9);g.start();
          const hero=g.units[0];g.yaw=0;g.target.x=hero.x+6;g.target.y=hero.y;
          if(slot==='primary')g.tapSkill=true;
          else if(slot==='mobility')g.tapEvade='ability';
          else g.tapAux=slot;
          if(slot!=='mobility'){
            g.tick(.1);
            if(!hero.attackAnimation||hero.skillMotion)fail.push(type+' '+slot+' missing windup');
            g.tick(MarchGame.skillbook[type].find(s=>s.slot===slot).windup-.1);
          }
          const samples=[[],[]];
          for(const dt of [.08,.08]){
            g.tick(dt);
            if(slot==='mobility'?!hero.evade:hero.skillMotion?.slot!==slot)fail.push(type+' '+slot+' input');
            for(const [i,third] of [false,true].entries()){
              view.thirdPerson=third;view.draw();ctx.clearRect(0,0,canvas.width,canvas.height);
              drawSkillMotion(view,ctx,hero);samples[i].push(fingerprint());
            }
          }
          samples.forEach(([a,b],i)=>{if((a===null&&b===null)||a===b)fail.push(type+' '+slot+' '+(i?'third':'first')+' effect');});
        }
      }
      return fail;
    });
    assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);
    console.log('PASS fourteen hand-free first-person views, charge and attack poses and 56 changing skill effects in both combat cameras');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
