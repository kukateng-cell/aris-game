const walkToHero=require('./walk-to-hero.cjs');
// Run alone for comparable frame times. Only rendering invariants are pass/fail.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');

async function exercise(browser,mobile){
  const page=await browser.newPage(mobile
    ?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}
    :{viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const file=process.argv.includes('--offline')?'../行军手记.html':'dist/index.html';
  await page.goto(pathToFileURL(path.resolve(__dirname,file)).href);
  await page.evaluate(()=>{
    const draw=FirstPerson.prototype.draw;
    FirstPerson.prototype.draw=function(){
      window.battleView=this;
      return draw.call(this);
    };
  });
  await page.click('#upload');await walkToHero(page,'guard',mobile);
  if(mobile)await page.tap('#home-enter');
  else await page.click('#home-enter');
  await page.waitForFunction(()=>window.battleView?.project);
  const result=await page.evaluate(async()=>{
    const view=battleView,g=view.g;
    g.completedStages=[0,1,2,3,4,5,6,7,8];
    g.reset(20);
    if(!g.start())throw Error(g.blockedStart);
    Object.assign(g.units[0],{x:20,y:54});
    for(const army of [g.troops,g.mobs]){
      const friendly=army===g.troops;
      army.forEach((unit,i)=>{
        const x=friendly?28+Math.floor(i/9)*3:39+Math.floor(i/9)*2;
        const y=54+(i%9-4)*(friendly?3:4);
        Object.assign(unit,{x,y,home:{x,y},path:[],action:'march'});
      });
    }
    const tick=g.tick.bind(g);
    g.tick=dt=>{tick(dt);g.yaw=.14*Math.sin(g.elapsed*1.7);};
    const times=[];
    let last;
    for(let i=0;i<150;i++){
      const now=await new Promise(requestAnimationFrame);
      if(i>=12)times.push(now-last);
      last=now;
    }
    const ms=times.reduce((a,b)=>a+b)/times.length;
    const p90=times.sort((a,b)=>a-b)[Math.floor(times.length*.9)];
    const cache=view.troopParts;
    const size=cache.size;
    view.draw();view.draw();
    const stable=cache.size===size;
    const labels=[...cache.keys()];
    const general=g.battle.general;
    const before=view.generalPose?.t;
    // At long range an active attack must still go through the live model.
    let live=0;
    const original=FieldFigures.draw;
    FieldFigures.draw=(v,o,...rest)=>{
      if(o.general)live++;
      return original(v,o,...rest);
    };
    general.windup={direction:'right',left:.3,total:.4};
    view.draw();
    FieldFigures.draw=original;
    return {ms,p90,stable,labels,live,usedPose:before!==undefined,events:g.eventId};
  });
  await page.close();
  assert.deepEqual(errors,[]);
  assert.ok(result.stable&&result.usedPose);
  assert.ok(result.labels.some(k=>k.startsWith('ally:'))&&result.labels.some(k=>k.startsWith('enemy:')));
  assert.ok(result.live>0&&result.events>1);
  console.log('PASS',mobile?'touch':'desktop','battle mean',result.ms.toFixed(2),'ms, p90',result.p90.toFixed(2),'ms');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.MARCHWARD_CHROMIUM});
  try{for(const mobile of [true,false])await exercise(browser,mobile);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
