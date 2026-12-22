// Draw in battlefield coordinates so both cameras see the same cast and landing point.
function drawSkillMotion(view,ctx,hero){
  const g=view.g,now=g.elapsed,tau=Math.PI*2,aspect=MarchGame.aspect;
  const gold='#ffe2a1',ice='#c6e9f5',green='#aee29e',violet='#d2b9ff',blue='#a4edf9';
  const pos=(o,z)=>[o.x,o.y,z];
  const local=(o,angle,forward,side,z)=>[o.x+Math.cos(angle)*forward-Math.sin(angle)*side,
    o.y+(Math.sin(angle)*forward+Math.cos(angle)*side)*aspect,z];
  // At a fixed depth, unproject the bow or crystal into the same coordinates
  // as the target. Third person keeps the actor's original launch point.
  const socket=view.thirdPerson?null:view.weaponOrigin;
  let emission;
  if(socket){
    const depth=.75,base=view.project(local(hero,view.yaw,depth,0,1.7));
    const ratio=depth/view.f;
    emission=local(hero,view.yaw,depth,(socket.x-base.x)*ratio,1.7+(base.y-socket.y)*ratio);
  }
  function line(points,color,width=2,alpha=1){
    if(alpha<=0)return;
    ctx.globalAlpha=Math.min(1,alpha);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    let previous=null,lastPoint=null;
    for(const point of points){
      const q=view.project(point);
      if(previous && (previous.z>.16 || q.z>.16)){
        let a=previous,b=q;
        if(a.z<=.16 || b.z<=.16){
          const t=(.16-a.z)/(b.z-a.z),cut=view.project(point.map((v,i)=>lastPoint[i]+(v-lastPoint[i])*t));
          if(a.z<=.16)a=cut;else b=cut;
        }
        ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
      }
      previous=q;lastPoint=point;
    }
    ctx.stroke();
  }
  function arc(center,r,z,color,alpha,start=0,span=tau,rise=0,width=2){
    const count=Math.ceil(30*Math.abs(span)/tau)+2,points=[];
    for(let i=0;i<=count;i++){
      const f=i/count,a=start+span*f;points.push(local(center,a,r,0,z+rise*f));
    }
    line(points,color,width,alpha);
  }
  function spark(point,color,r,alpha){
    const p=view.project(point);if(p.z<.18||alpha<=0)return;
    const size=Math.max(1,Math.min(24,view.f*r/p.z));ctx.globalAlpha=Math.min(1,alpha);
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(p.x,p.y-size);ctx.lineTo(p.x+size*.49,p.y);
    ctx.lineTo(p.x,p.y+size);ctx.lineTo(p.x-size*.49,p.y);ctx.closePath();ctx.fill();
  }
  function motes(center,t,color,radius,base=.24){
    const count=view.reduceMotion?4:12;
    for(let i=0;i<count;i++){
      const a=i*2.4+t*.8,phase=(t+i/count)%1;
      spark(local(center,a,radius*(.7+phase*.3),0,base+phase*1.15),color,.055+.035*Math.sin(phase*Math.PI),Math.sin(phase*Math.PI));
    }
  }
  function arrow(a,b,t,color=gold){
    const at=k=>a.map((v,i)=>v+(b[i]-v)*k+(i===2?.25*Math.sin(k*Math.PI):0));
    line([at(Math.max(0,t-.16)),at(t)],color,2.4,1);
    spark(at(t),color,.055,1);
  }
  function bolt(a,b,age,seed){
    const path=[];
    for(let i=0;i<=10;i++){
      const t=i/10,s=Math.sin(t*Math.PI),j=seed+i*12.7+(view.reduceMotion?0:Math.floor(age*16));
      path.push([a[0]+(b[0]-a[0])*t+Math.sin(j)*.21*s,
        a[1]+(b[1]-a[1])*t+Math.cos(j*1.7)*.4*s,a[2]+(b[2]-a[2])*t+Math.sin(j*2)*.28*s]);
    }
    const alpha=1-age/.48;line(path,'#67b5e2',5,alpha*.6);line(path,'#e5ffff',1.7,alpha);spark(b,blue,.17,alpha);
  }
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  for(const m of Object.values(hero.skillMotions||{})){
    const age=now-m.start,t=age/.73;if(t<0||t>1)continue;
    const fade=Math.sin(Math.PI*t),type=hero.type;
    const form=MarchGame.forms[type];
    if(form){
      const fx=MarchGame.skillbook[type].find(s=>s.slot===m.slot).effect;
      const origin=emission||local(hero,g.yaw,.42,0,1.08);
      if(fx.mode==='fan'||fx.mode==='line'){
        for(const i of [-1,0,1])line([origin,local(m,m.heading+i*(fx.mode==='fan'?.47:.05),1+fx.reach*t,0,1.21)],form.color,3,fade);
      }else if(fx.mode==='ring'||fx.allies){
        arc(m,.55+(fx.reach||fx.allies)*t,.25,form.color,1-t,0,tau,0,3);
        motes(m,t,form.color,.7+3*t);
      }else{
        motes(hero,t,form.color,1.46);
        spark(origin,form.color,.05+.12*fade,.75);
        if(fx.heal||fx.shield)arc(hero,1.24,.22+t,form.color,fade);
      }
      continue;
    }
    if(!view.thirdPerson){
      const w=view.w,h=view.h,compact=w<650;
      // Bring the windup into view before a ground-level strike reaches the reticle.
      if(m.slot==='secondary' && ['guard','spearman','knight'].includes(type)){
        ctx.save();ctx.translate(w*.55,h*(compact?.46:.74));ctx.scale(w*.36,h*.18);
        ctx.fillStyle=gold;ctx.globalAlpha=fade*.75;ctx.beginPath();
        const a=-2.8+t*2.7;ctx.arc(0,0,1,a,a+.85);
        ctx.arc(0,0,.96,a+.85,a,true);ctx.closePath();ctx.fill();ctx.restore();
      }else if(socket&&['mage','warden','storm'].includes(type) && m.slot!=='ultimate'){
        const scale=Math.min(w/1040,h/720);
        const {x,y}=socket;
        const color=m.slot==='secondary'?ice:type==='warden'?green:type==='storm'?blue:violet;
        ctx.save();ctx.translate(x,y);ctx.rotate(view.reduceMotion?0:t*1.8);ctx.globalAlpha=.35+fade*.6;
        ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.5;
        const r=(24+26*fade)*scale;
        for(let j=0;j<6;j++){
          ctx.rotate(tau/6);ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.25,-r*.35);
          ctx.lineTo(0,-r*.55);ctx.lineTo(-r*.17,-r*.34);ctx.closePath();ctx.fill();
        }
        ctx.beginPath();ctx.arc(0,0,r*1.2,.3,4.9);ctx.stroke();ctx.restore();
      }
    }
    if(m.slot==='primary'){
      if(type==='spearman'){
        for(const side of [-.18,0,.18])line([local(m,m.heading,.7,side,1.02),local(m,m.heading,1.3+7*Math.sin(Math.min(1,t*2)*Math.PI/2),side*.3,1.14)],gold,side?1:3,fade);
      }else if(type==='warden'){
        arc(hero,.6+t*2.3,.16,green,1-t);motes(hero,t,green,1.25);
        for(const u of g.troops)if(u.hp && Math.hypot(u.x-m.x,(u.y-m.y)/aspect)<14)motes(u,t,green,.65);
      }
    }else if(m.slot==='secondary'){
      if(type==='ranger'){
        for(let i=-2;i<=2;i++)arrow(emission||local(m,m.heading,.65,-.22,1.38),local(m,m.heading+i*.22,14,0,1.05),Math.min(1,t*1.35));
      }else if(type==='guard'||type==='spearman'){
        const reach=type==='guard'?3.8:5.8;
        const r=.65+(reach-.65)*Math.sin(t*Math.PI/2),a=m.heading-.9+2.7*t;
        for(let i=0;i<3;i++)arc(m,r-i*.15,.82+i*.07,gold,fade*(1-i*.25),a-1.1,1.1,.35,3-i*.7);
      }else if(type==='knight'){
        arc(m,.5+5*t,.14,gold,1-t);arc(m,.4+4*t,.11,'#cdba94',1-t);
        motes(m,t,'#d9c596',1+3*t,.05);
      }else{
        arc(m,.45+t*5.55,.16,ice,1-t);
        for(let i=0;i<12;i++){const a=i*tau/12;line([local(m,a,4.5*t,0,.05),local(m,a,5.4*t,.08,.08+fade*.6),local(m,a,5.2*t,.19,.07)],ice,2,fade);}
      }
    }else{
      const color=type==='ranger'?green:type==='mage'||type==='storm'?violet:gold;
      arc(hero,.82,.15+.9*t,color,1-t);motes(hero,t,color,.85);
    }
  }
  if(hero.shield>0&&hero.shieldUntil>now){
    const color=MarchGame.forms[hero.type]?.color||(hero.type==='warden'?green:hero.type==='mage'||hero.type==='storm'?violet:gold);
    if(view.thirdPerson){
      for(let i=0;i<6;i++){
        const a=i*tau/6+now*.35;line([local(hero,a-.22,.58,0,.75),local(hero,a,.73,0,.53),local(hero,a+.22,.58,0,.75),
          local(hero,a+.22,.6,0,1.18),local(hero,a,.68,0,1.30),local(hero,a-.22,.6,0,1.18),local(hero,a-.22,.58,0,.75)],color,1.6,.65);
      }
    }else{
      ctx.globalAlpha=.4;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();
      const appear=Math.min(1,Math.max(0,(now-(hero.skillMotions?.ultimate?.start??-10))/.45));
      ctx.ellipse(view.w*.5,view.h*.57,view.w*(.40+.055*appear),view.h*(.41+.06*appear),0,0,tau);ctx.stroke();
    }
  }
  if(hero.focusUntil>now){
    const height=view.thirdPerson?1.8:1.5;
    const focus=view.reduceMotion?0:Math.max(0,1-(now-hero.skillMotions.ultimate.start)/.5)*.25;
    for(const s of [-1,1])line([local(hero,g.yaw,2.7,s*(.55+focus),height),local(hero,g.yaw,3,s*(.37+focus),height+.12),local(hero,g.yaw,3.15,s*(.18+focus),height)],green,2,.72);
  }
  if(hero.chargeLeft>0 || hero.evade){
    const e=hero.evade,kind=e?.kind||'charge',a=e?Math.atan2(e.dy,e.dx):g.yaw;
    const color=MarchGame.forms[hero.type]?.color||(kind==='rootstep'?green:kind==='surge'?blue:kind==='blink'?violet:gold);
    const life=e?Math.sin(Math.PI*e.age/e.total):Math.min(1,hero.chargeLeft*3,(2-hero.chargeLeft)*5);
    for(const side of [-1,1]){
      const first=local(hero,a,.6,side*.39,.25),end=local(hero,a,-1.6,side*.52,.10);
      line([first,local(hero,a,-.45,side*.53,.18),end],color,2,life*.8);
      if(view.thirdPerson)spark(end,color,.09,life);
      else {
        const lift=hero.type==='knight'?.85:0;
        line([local(hero,g.yaw,2,side*.84,1.25+lift),local(hero,g.yaw,1.15,side*.79,1.05+lift),local(hero,g.yaw,.75,side*.72,.92+lift)],color,2,life*.8);
      }
    }
    if(kind==='rootstep'||kind==='surge')motes(hero,e.age/e.total,color,.77);
  }
  const boss=g.mobs[0];
  if(boss?.hp && boss.cast){
    const color=boss.bossType==='warden'?green:boss.bossType==='storm'?blue:boss.bossType==='mage'?violet:gold;
    arc(boss,.86,1.45,color,.85,now*3,Math.PI*1.55,.13);motes(boss,now%1,color,.65,.85);
  }
  for(let i=g.events.length-1;i>=0;i--){
    const e=g.events[i],age=now-e.t;if(age>.90)break;
    const end={x:e.tx,y:e.ty};
    const form=MarchGame.forms[hero.type];
    if(form&&(e.kind==='spirit'||e.formSlot)&&age<.58){
      const origin=emission||local(hero,g.yaw,.51,0,1.12),t=age/.58;
      if(e.mode==='burst'){
        arc(end,e.radius*Math.min(1,t*2),.21,form.color,1-t);
        motes(end,t,form.color,e.radius);
      }
      if(e.kind==='spirit'||e.mode==='single'||e.mode==='multi'){
        for(const [i,point] of (e.hits||[end]).entries()){
          const start=origin.slice();start[2]+=(i%3)*.08;
          const p=Math.min(1,Math.max(0,(age-.046*i)/.28));
          if(p<1)arrow(start,pos(point,1.07),p,form.color);
        }
      }
    }else if(e.chain && age<.48){
      let a=emission||local(e,hero.skillMotions?.primary?.heading??g.yaw,.72,.32,1.48);
      for(const point of e.chain.length?e.chain:[end]){const b=pos(point,1.11);bolt(a,b,age,e.id);a=b;}
    }else if(e.burstArrow && age<=.33)arrow(emission||local(e,g.yaw,.75,-.21,1.4),pos(end,1.13),age/.33);
    else if(e.kind==='blink' && age<.58){
      for(const center of [e,end]){arc(center,.45+age,.2+age,violet,1-age/.58);motes(center,age/.58,violet,.8);}
    }else if(e.kind==='cast' && e.unitId===hero.id && hero.type==='mage' && age<=.55){
      arc(end,.4+age*2,.14,violet,.8,age*5,tau*.83);
      const z=.18+7*(1-(age/.55)**2);line([pos(end,z+1.7),pos(end,z)],violet,5,.9);spark(pos(end,z),gold,.27,1);
    }else if(e.kind==='meteor' && age<.48){
      arc(end,.35+3.2*age/.48,.18,violet,1-age/.48);motes(end,age/.48,gold,1+2*age);
    }else if(e.kind==='bossHeal' && age<.7)motes(end,age/.7,green,1.1);
    else if(e.kind==='bossImpact' && age<.38){
      if(e.bossType==='ranger')arrow(pos(e,1.38),pos(end,.25),age/.38);
      if(e.bossType==='mage'||e.bossType==='storm')bolt(pos(end,4),pos(end,.1),age,e.id);
    }
  }
  ctx.restore();
}
