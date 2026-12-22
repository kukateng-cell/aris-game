// The floor, hero plinths and projected operator share the same camera.
// X points right, Z points into the hall. The visitor walks inside the arc.
const HallWalk=(()=>{
  const tau=Math.PI*2,radius=6.3,center=.3,limit=5.12,reach=2.08;
  const order=['knight','warden','ranger','guard','mage','spearman','storm'];
  const spirits=['crane','tortoise','fox','wolf','dragon','ray','automaton'];
  const directions={KeyW:[0,1],KeyS:[0,-1],KeyA:[-1,0],KeyD:[1,0],
    ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  function create(game,ui){
    const $=id=>document.getElementById(id);
    const room=$('hall-walk'),deploy=$('hall-deploy'),floor=$('hall-floor'),visitor=$('visitor');
    const ctx=floor.getContext('2d'),actor=visitor.getContext('2d'),group=$('home-heroes');
    const hint=$('walk-hint'),interact=$('sync-hero'),stick=$('hall-stick'),entrance=$('hall-entrance');
    const touch=matchMedia('(pointer:coarse)'),held=new Set();
    const person={kind:'visitor',heading:0,action:'idle',x:0,z:0};
    const view={g:{elapsed:0},yaw:0};
    let w,h,f,horizon,cameraX,cameraZ,eye,scale,near,goal,pointer,stickX=0,stickZ=0;
    const gate=$('spirit-gate');
    let spiritCourt=false;
    const stations=order.map((type,i)=>{
      const a=(i-3)*.4,button=document.createElement('button');
      button.innerHTML='<img alt="" draggable="false"><strong></strong>';
      button.querySelector('img').src=MarchGame.artwork(type);
      group.append(button);
      const site={button,type,x:radius*Math.sin(a),z:center+radius*Math.cos(a)};
      button.onclick=()=>{
        if(near===site)return sync();
        walkTo(site.x,site.z);
      };
      return site;
    });
    function recommended(){
      if(spiritCourt)return spirits.includes(game.chosenType)?game.chosenType:'wolf';
      return !game.completedStages.length||spirits.includes(game.chosenType)?'guard':game.chosenType;
    }
    function approach(){
      const site=stations.find(s=>s.type===recommended());
      walkTo(site.x,site.z);
    }
    function refresh(){
      gate.querySelector('span').textContent=spiritCourt?'返回英傑庭':'前往異靈庭';
      room.classList.toggle('spirits',spiritCourt);
      $('hall-view').classList.toggle('spirit-wing',spiritCourt);
      $('hall-view').querySelector('h1').textContent=spiritCourt?'異靈庭':'英雄殿';
      for(const [i,site] of stations.entries()){
        const next=(spiritCourt?spirits:order)[i];
        if(site.type!==next){
          site.type=next;
          site.button.querySelector('img').src=MarchGame.artwork(next);
        }
        site.button.style.setProperty('--aura',MarchGame.types[next].color);
        const {type,button}=site;
        site.open=game.unlockedTypes.includes(type);
        button.classList.toggle('suggested',!game.completedStages.length&&type===recommended());
        const name=MarchGame.types[type].name;
        button.removeAttribute(site.open?'data-preview':'data-hero');
        button.setAttribute(site.open?'data-hero':'data-preview',type);
        button.setAttribute('aria-label','走向'+name+'，'+ui.unlockText(type));
        button.querySelector('strong').innerHTML=(site.open?'':icon('lock'))+name;
        button.title=MarchGame.memories[type].hero+' · '+ui.unlockText(type);
      }
      near=null;
    }
    function at(x,z,y=0){
      const depth=z-cameraZ,size=f/depth;
      return {x:w/2+(x-cameraX)*size,y:horizon+(eye-y)*size,z:depth,size};
    }
    function resize(){
      w=room.clientWidth;h=room.clientHeight;
      scale=Math.min(devicePixelRatio||1,2);
      for(const c of [floor,visitor]){
        c.width=Math.round(w*scale);c.height=Math.round(h*scale);
        c.getContext('2d').setTransform(scale,0,0,scale,0,0);
      }
      f=Math.min(h*1.16,w*.687);
      horizon=h*.11;eye=5.1*h/f;
      Object.assign(view,{w,f,horizon});
    }
    function project(){
      cameraX=person.x*.72;
      cameraZ=person.z*.67-7.15;
      room.style.setProperty('--pan',(-cameraX*1.65)+'%');
      drawFloor(ctx,w,h,at,cameraZ);
      for(const site of stations){
        const {x,z,button}=site,p=at(x,z,.29);
        const height=p.size*2.17;
        button.style.width=(p.size*1.86)+'px';
        button.style.height=height+'px';
        button.style.left=p.x+'px';
        button.style.top=(p.y-height)+'px';
        button.style.zIndex=String(Math.round(30-z*2));
        button.classList.toggle('in-reach',near===site);
        button.tabIndex=p.x>0&&p.x<w?0:-1;
      }
      const p=at(person.x,person.z);
      actor.clearRect(0,0,w,h);
      // Keep nearby heroes in front when the operator is farther into the hall.
      visitor.style.zIndex=String(Math.round(30-person.z*2)+1);
      actor.save();
      actor.translate(p.x,p.y);actor.scale(1,.34);
      const light=actor.createRadialGradient(0,0,0,0,0,p.size*.83);
      light.addColorStop(0,'#081929d9');light.addColorStop(.65,'#5bfff34a');light.addColorStop(1,'#2dced900');
      actor.fillStyle=light;actor.fillRect(-p.size,-p.size,p.size*2,p.size*2);
      actor.beginPath();actor.arc(0,0,p.size*.51,0,tau);
      actor.strokeStyle='#99fff4';actor.lineWidth=2;actor.stroke();
      actor.restore();
      FieldFigures.draw(view,person,p,actor);
    }
    function drawFloor(c,width,height,projectPoint,cz){
      c.clearRect(0,0,width,height);
      // Project only the visible arc, cropping behind the camera.
      function path(points,fill,line,weight=1){
        c.beginPath();
        for(const [x,z,y] of points){
          const p=projectPoint(x,Math.max(cz+.2,z),y);c.lineTo(p.x,p.y);
        }
        if(fill){c.closePath();c.fillStyle=fill;c.fill();}
        if(line){c.strokeStyle=line;c.lineWidth=weight;c.stroke();}
      }
      function polar(r,a,y=0){return [Math.sin(a)*r,center+Math.cos(a)*r,y];}
      function arc(r){
        const extent=Math.acos(Math.max(-1,(cz+.2-center)/r));
        return Array.from({length:97},(_,i)=>polar(r,(i/48-1)*extent));
      }
      const rim=7.65,gold='#e3b871',brass='#b89560aa';
      const back=projectPoint(0,center+rim).y;
      const gradient=c.createLinearGradient(0,back,0,height);
      gradient.addColorStop(0,'#657384');gradient.addColorStop(.22,'#35445a');
      gradient.addColorStop(.67,'#192d42');gradient.addColorStop(1,'#071727');
      path([...arc(rim),[30,cz+.2],[-30,cz+.2]],gradient,gold,2);
      for(let i=-36;i<36;i++){
        const a=i*tau/72,b=(i+1)*tau/72;
        path([polar(2.5,a),polar(rim,a),polar(rim,b),polar(2.5,b)],i%2?'#06152721':'#dbedff09','#111d2b92');
        path([polar(7.32,a),polar(7.49,a+.025),polar(7.32,a+.05)],null,gold);
      }
      for(const r of [2.36,2.46,2.54,4.66,4.73,5.06,5.13,7.15,7.23,7.55]){
        path(arc(r),null,brass,r===4.73||r===7.23?2.5:1);
      }
      for(let i=-11;i<=11;i++){
        const a=i*.16;
        path([polar(4.74,a),polar(4.89,a+.04),polar(5.05,a),polar(4.89,a-.04)],'#c3a57670',brass);
      }
      // Inlaid compass rose and the brass rails of the entrance aisle.
      for(const sign of [-1,1]){
        for(const x of [1.16,1.24])path([[sign*x,cz+.2],[sign*x,center+2.07]],null,brass,1.4);
      }
      for(let i=0;i<16;i++){
        const a=tau*i/16;
        for(const s of [-1,1])path([[0,center],polar(i%2?1.53:2.36,a),polar(.69,a+s*.195)],
          s===1?'#e3bc7961':'#e3bc791d',brass);
      }
      for(const r of [.58,.69,1.6,1.69,2.29]){
        path(Array.from({length:65},(_,i)=>polar(r,tau*i/64)),null,gold);
      }
      for(const site of stations){
        const {x,z}=site,p=projectPoint(x,z);
        if(p.x<-p.size*1.6||p.x>width+p.size*1.6)continue;
        const color=site===near?'#a4fff1':spiritCourt?MarchGame.forms[site.type].color:site.open?'#ffda8e':'#899ba9';
        const aura=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.size*1.42);
        aura.addColorStop(0,color+'65');aura.addColorStop(1,color+'00');
        c.fillStyle=aura;c.fillRect(p.x-p.size*1.5,p.y-p.size*1.5,p.size*3,p.size*3);
        for(const [r,y,fill] of [[1.08,.01,'#091625'],[1.08,.09,'#394351'],[.98,.13,'#142535'],[.98,.25,'#485564'],[.92,.3,'#243448'],[.78,.31,'#162738']]){
          const ring=Array.from({length:32},(_,i)=>[x+Math.sin(tau*i/32)*r,z+Math.cos(tau*i/32)*r,y]);
          path(ring,fill,color,site===near?2:1);
        }
      }
    }
    function updateNearby(){
      let closest=null,dist=reach;
      for(const site of stations){
        const d=Math.hypot(site.x-person.x,site.z-person.z);
        if(d<dist){closest=site;dist=d;}
      }
      near=goal?null:closest;
      entrance.hidden=Math.hypot(person.x,person.z)<1;
      room.classList.toggle('at-door',entrance.hidden&&!goal&&!held.size&&!stickX&&!stickZ);
      interact.hidden=!near;
      hint.hidden=!!near;
      if(near){
        const name=MarchGame.memories[near.type].hero+' · '+MarchGame.types[near.type].name;
        interact.textContent=(touch.matches?'':'[ E ]　')+(near.open?'同步　'+name:ui.unlockText(near.type)+'　›');
      }else{
        const first=!game.completedStages.length&&entrance.hidden&&!spiritCourt;
        const message=goal?'正在走向目標…':first?
          (touch.matches?'推動搖桿或點劍士，走近後點「同步」':'按住 W 走向正前方的劍士，靠近後按 E 同步　·　也可點其他英雄前往'):
          (touch.matches?'推動搖桿或點選英雄，走近後同步':'W A S D　移動　 ·　 點擊地面或英雄前往　 ·　 靠近後按 E 同步');
        if(hint.textContent!==message)hint.textContent=message;
      }
    }
    function sync(){
      if(!near||goal)return;
      stop();
      if(!near.open)return ui.codex(near.type);
      ui.choose(near.type);
      room.hidden=true;deploy.hidden=false;
      ui.chime([330,494,659],.026);
    }
    function bound(x,z){
      z=Math.max(-.52,z);
      const factor=Math.min(1,limit/Math.hypot(x,z-center));
      return {x:x*factor,z:center+(z-center)*factor};
    }
    function walkTo(x,z){
      held.clear();goal=bound(x,z);updateNearby();
    }
    function cancelGoal(){
      if(!goal)return;
      goal=null;updateNearby();project();
    }
    function keydown(key){
      if(Object.hasOwn(directions,key)){held.add(key);cancelGoal();}
      else if(key==='KeyQ')crossGate();
      else if(key==='KeyE')sync();
      else if(key==='KeyR')walkTo(0,0);
      else return false;
      return true;
    }
    function stopStick(){
      pointer=null;stickX=stickZ=0;
      stick.firstElementChild.style.transform='';
    }
    function stop(){
      goal=null;held.clear();stopStick();person.action='idle';
    }
    function crossGate(){
      spiritCourt=!spiritCourt;
      stop();
      Object.assign(person,{x:0,z:0,heading:0});
      refresh();updateNearby();project();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        room.animate([{opacity:.25,transform:'scale(1.08)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'});
      }
      ui.chime(spiritCourt?[392,587,784]:[784,587,392],.028);
    }
    gate.onclick=crossGate;
    function enter(reset=false){
      stop();
      if(reset){
        Object.assign(person,{x:0,z:0,heading:0});
        spiritCourt=spirits.includes(game.chosenType);
        refresh();
      }
      deploy.hidden=true;room.hidden=false;
      resize();updateNearby();project();
    }
    function tick(dt,blocked){
      if(blocked){
        if(held.size||goal||pointer!==null||person.action!=='idle'){stop();updateNearby();project();}
        return;
      }
      const resized=w!==room.clientWidth||h!==room.clientHeight;
      if(resized)resize();
      let dx=stickX,dz=stickZ;
      for(const key of held){dx+=directions[key][0];dz+=directions[key][1];}
      if(goal){dx=goal.x-person.x;dz=goal.z-person.z;}
      const d=Math.hypot(dx,dz),wasMoving=person.action==='march';
      if(!d&&!wasMoving&&!resized&&!goal)return;
      const distance=Math.min(dt*3.85,goal?d:Infinity);
      const next=bound(person.x+dx/(d||1)*distance,person.z+dz/(d||1)*distance);
      const moved=Math.hypot(next.x-person.x,next.z-person.z);
      const arrived=goal&&distance>=d;
      if(arrived)goal=null;
      if(moved>.0001){
        person.heading=Math.atan2(next.x-person.x,next.z-person.z);
        person.x=next.x;person.z=next.z;
        const stride=Math.floor(view.g.elapsed*8/Math.PI);
        view.g.elapsed+=moved*.37;
        if(Math.floor(view.g.elapsed*8/Math.PI)!==stride)ui.foley({kind:'step',stone:true});
      }
      person.action=moved>.0001?'march':'idle';
      if(moved||wasMoving||resized||arrived){
        updateNearby();
        if(near&&!goal&&!d)person.heading=Math.atan2(near.x-person.x,near.z-person.z);
        project();
      }
    }
    window.addEventListener('keyup',e=>held.delete(e.code));
    window.addEventListener('blur',()=>{if(!room.hidden&&!$('home-screen').hidden){stop();updateNearby();project();}});
    floor.onclick=e=>{
      const box=floor.getBoundingClientRect(),depth=f*eye/Math.max(1,e.clientY-box.top-horizon);
      walkTo(cameraX+(e.clientX-box.left-w/2)*depth/f,cameraZ+depth);
    };
    interact.onclick=sync;
    entrance.onclick=()=>walkTo(0,0);
    function drag(e){
      if(pointer!==e.pointerId)return;
      const rect=stick.getBoundingClientRect();
      const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
      const r=rect.width*.32,len=Math.hypot(x,y);
      stickX=len<5?0:x/len;stickZ=len<5?0:-y/len;
      stick.firstElementChild.style.transform='translate('+stickX*Math.min(r,len)+'px,'+(-stickZ*Math.min(r,len))+'px)';
    }
    stick.onpointerdown=e=>{
      if(pointer!=null)return;
      pointer=e.pointerId;stick.setPointerCapture(pointer);cancelGoal();drag(e);
    };
    stick.onpointermove=drag;
    stick.onlostpointercapture=stopStick;
    stopStick();
    return {tick,stop,refresh,enter,keydown,approach,recommended,get hidden(){return room.hidden;}};
  }
  return {create};
})();
