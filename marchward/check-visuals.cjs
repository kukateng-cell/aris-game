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
        for(const slot of ['primary','secondary','ultimate','mobility']){
          g.chosenType=type;g.reset(9);g.start();
          const hero=g.units[0];g.yaw=0;g.target.x=hero.x+6;g.target.y=hero.y;
          if(slot==='primary')g.tapSkill=true;
          else if(slot==='mobility')g.tapEvade='ability';
          else g.tapAux=slot;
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
    console.log('PASS 28 skill activations render changing effects in both combat cameras');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
