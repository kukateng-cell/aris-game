class FirstPerson {
  constructor(game) {
    this.g=game;
    this.canvas=document.getElementById('eyes');
    this.ctx=this.canvas.getContext('2d',{alpha:false});
    this.keys=new Set();this.lookBack=false;this.mouseAttack=false;
    this.requiresLock=window.matchMedia('(pointer:fine)').matches;
    this.suspended=false;this.lockPending=false;this.lockWanted=false;this.lockMessage='';this.wasLocked=false;this.lockRequest=0;
    const blocked=()=>!this.active() || this.suspended || document.querySelector('dialog[open]') ||
      this.requiresLock && document.pointerLockElement!==this.canvas;
    const sync=()=>{
      const has=k=>Number(this.keys.has(k));
      game.input={forward:has('KeyW')-has('KeyS'),side:has('KeyD')-has('KeyA'),
        turn:has('ArrowRight')-has('ArrowLeft'),attack:!!(has('KeyJ') || this.mouseAttack)};
      this.lookBack=this.keys.has('KeyQ');
    };
    this.clear=()=>{this.keys.clear();this.mouseAttack=false;game.tapAttack=false;game.tapSkill=false;game.tapEvade=null;sync();};
    this.release=()=>{this.clear();this.lockPending=false;this.lockWanted=false;this.lockRequest++;clearTimeout(this.lockTimer);if(document.pointerLockElement===this.canvas)document.exitPointerLock();};
    const loseFocus=()=>{
      if(this.requiresLock && this.active())this.suspended=true;
      this.release();this.syncInputState();
    };
    window.addEventListener('blur',loseFocus);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus();});
    document.addEventListener('pointerlockchange',()=>{
      const locked=document.pointerLockElement===this.canvas;
      if(locked && (!this.lockWanted || !this.active() || document.querySelector('dialog[open]') || document.hidden)){
        this.release();this.syncInputState();return;
      }
      this.canvas.dataset.locked=String(locked);
      this.lockPending=false;clearTimeout(this.lockTimer);this.clear();
      if(locked){this.wasLocked=true;this.suspended=false;this.lockMessage='';this.ignoreNextMouseMove=true;}
      else if(this.wasLocked){this.wasLocked=false;if(this.requiresLock && this.active())this.suspended=true;}
      this.syncInputState();
    });
    document.addEventListener('pointerlockerror',()=>{if(this.lockPending)this.lockFailed();});
    document.getElementById('capture-mouse').onclick=()=>this.engage();
    window.addEventListener('keydown',e=>{
      if(e.code==='Escape' && this.active() && !document.querySelector('dialog[open]')){this.suspended=this.requiresLock;this.release();this.syncInputState();return;}
      if(blocked() || e.target.closest('input,select,textarea'))return;
      if(e.code==='KeyF' && !e.repeat){game.follow=!game.follow;e.preventDefault();return;}
      if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)game.tapSkill=true;return;}
      if(['ShiftLeft','ShiftRight','Space'].includes(e.code)){e.preventDefault();if(!e.repeat)game.tapEvade=e.code==='Space'?'roll':'slide';return;}
      if(!['KeyW','KeyS','KeyD','KeyA','ArrowRight','ArrowLeft','KeyJ','KeyQ'].includes(e.code))return;
      e.preventDefault();this.keys.add(e.code);sync();
    });
    window.addEventListener('keyup',e=>{this.keys.delete(e.code);sync();});
    let pointer=null,lastX=0,lastY=0;
    const look=(dx,dy)=>{game.yaw+=dx*.0025;game.pitch=Math.max(-.65,Math.min(.65,game.pitch+dy*.0025));};
    document.addEventListener('mousemove',e=>{
      if(blocked() || document.pointerLockElement!==this.canvas)return;
      if(this.ignoreNextMouseMove){this.ignoreNextMouseMove=false;return;}
      if(Number.isFinite(e.movementX) && Number.isFinite(e.movementY))look(e.movementX,e.movementY);
    });
    this.canvas.onpointerdown=e=>{
      if(!this.active() || document.querySelector('dialog[open]'))return;
      if(e.pointerType==='mouse' && document.pointerLockElement!==this.canvas){
        this.requiresLock=true;e.preventDefault();if(e.button===0)this.engage();return;
      }
      if(e.pointerType!=='mouse'){
        this.requiresLock=false;this.suspended=false;this.syncInputState();
      }
      if(blocked())return;
      if(e.pointerType==='mouse' && e.button===2){e.preventDefault();game.tapSkill=true;return;}
      if(e.pointerType==='mouse' && e.button!==0)return;
      if(e.pointerType==='mouse' && document.pointerLockElement===this.canvas){this.mouseAttack=true;game.tapAttack=true;sync();return;}
      pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;
      // Touch uses a drag; desktop mouse look always uses bounded pointer lock.
      try {this.canvas.setPointerCapture(e.pointerId);}catch{}
    };
    this.canvas.onpointermove=e=>{
      if(e.pointerType==='mouse' || blocked() || document.pointerLockElement===this.canvas || pointer!==e.pointerId)return;
      look(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY;
    };
    this.canvas.onpointerup=this.canvas.onpointercancel=()=>{pointer=null;};
    document.addEventListener('pointerup',e=>{if(e.pointerType==='mouse' && e.button===0){this.mouseAttack=false;sync();}});
    this.canvas.oncontextmenu=e=>{if(this.active())e.preventDefault();};
    for(const b of document.querySelectorAll('#pilot-pad button')){
      b.onpointerdown=e=>{e.preventDefault();if(!this.active() || document.querySelector('dialog[open]'))return;this.requiresLock=false;this.suspended=false;this.syncInputState();b.setPointerCapture(e.pointerId);const key=b.dataset.key;if(key==='KeyE')game.tapSkill=true;else if(key==='Space'||key==='ShiftLeft')game.tapEvade=key==='Space'?'roll':'slide';else this.keys.add(key);sync();};
      b.onlostpointercapture=()=>{this.keys.delete(b.dataset.key);sync();};
    }
    this.trees=[];
    for(let i=0;i<100;i++) {
      const edge=i%4,t=(i*17.73)%94+3;
      const x=edge===0?4+(i%3)*3:edge===1?90+(i%3)*2:t;
      const y=edge===2?5+(i%3)*3:edge===3?89+(i%3)*2:t;
      this.trees.push({x,y,kind:'tree',seed:i,height:3.5+(i%5)*.55});
    }
    this.rocks=Array.from({length:32},(_,i)=>({x:8+(i*19.7)%82,y:10+(i*23.3)%78,kind:'rock',seed:i}));
  }
  active(){return this.g.phase==='running' && !this.g.paused;}
  engage(){
    if(!this.active() || document.querySelector('dialog[open]'))return;
    this.canvas.hidden=false;
    if(!this.requiresLock){this.suspended=false;this.syncInputState();return;}
    if(document.pointerLockElement===this.canvas){this.suspended=false;this.syncInputState();return;}
    if(this.lockPending)return;
    this.clear();this.suspended=true;this.lockPending=true;this.lockWanted=true;this.lockMessage='';
    const requestId=++this.lockRequest;
    this.lockTimer=setTimeout(()=>{if(requestId===this.lockRequest && this.lockPending)this.lockFailed();},4000);
    this.syncInputState();
    try {
      if(!this.canvas.requestPointerLock)throw new Error('Pointer lock unavailable');
      const result=this.canvas.requestPointerLock();
      result?.catch(()=>{if(requestId===this.lockRequest && document.pointerLockElement!==this.canvas)this.lockFailed();});
    }catch{this.lockFailed();}
  }
  lockFailed(){
    this.lockPending=false;this.lockWanted=false;this.suspended=true;clearTimeout(this.lockTimer);this.clear();
    this.lockMessage='未能锁定鼠标，请再次点击；若仍无法进入，请用 Chrome 或 Edge 打开游戏。';
    this.syncInputState();
  }
  syncInputState(){
    const playing=this.active() && !document.querySelector('dialog[open]');
    if(playing && this.requiresLock && document.pointerLockElement!==this.canvas){
      if(!this.suspended)this.clear();this.suspended=true;
    }else if(!playing || !this.requiresLock)this.suspended=false;
    const overlay=document.getElementById('mouse-lock-overlay');
    overlay.hidden=!(playing && this.requiresLock && this.suspended);
    document.getElementById('mouse-lock-message').textContent=this.lockMessage ||
      (this.lockPending?'正在锁定鼠标，战斗将在锁定后继续。':'鼠标已释放，战斗已暂停。点击继续后，鼠标会锁在游戏内。');
    const button=document.getElementById('capture-mouse');
    button.disabled=this.lockPending;button.textContent=this.lockPending?'正在进入…':'点击继续战斗';
  }
  draw(){
    const g=this.g,c=this.canvas,active=this.active(),hero=g.units[g.captain];
    if(c.hidden===active){c.hidden=!active;if(!active)this.release();else this.clear();}
    if(document.querySelector('dialog[open]') && (this.lockPending || document.pointerLockElement===c))this.release();
    this.syncInputState();
    document.getElementById('pilot-pad').hidden=!active;
    document.getElementById('combat-hud').hidden=!active;
    document.getElementById('pilot-help').textContent=active?
      (document.pointerLockElement===c?'鼠标已锁定 · 左键普攻 · 右键技能 · Esc 暂停':'点击继续战斗以锁定鼠标')+' ｜ WASD 移动 · Shift 滑铲 · 空格翻滚 · F '+(g.follow?'恢复军令':'集合'):
      g.phase==='ready'?'★ 为统领 · 选队友后点击沙盘部署 · 河流只能从桥上通过':'沙盘指挥 · 选择队友，再点击目的地';
    if(!active)return false;
    const w=c.clientWidth,h=c.clientHeight,dpr=Math.min(window.devicePixelRatio||1,1.5);
    if(!w || !h)return true;
    if(c.width!==Math.round(w*dpr) || c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
    const ctx=this.ctx;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.save();
    const evade=hero.evade,progress=evade?evade.age/evade.total:0;
    if(evade?.kind==='roll'){ctx.translate(w/2,h/2);ctx.rotate(Math.sin(progress*Math.PI)*.09);ctx.translate(-w/2,-h/2);}
    const yaw=g.yaw+(this.lookBack?Math.PI:0),f=w*.49,H=h*.46-g.pitch*h*.55;
    g.aimDistance=Math.min(21,1.7/Math.max(.025,(h/2-H)/f));
    const type=MarchGame.types[hero.type],basicNames={guard:'挥剑',ranger:'射箭',mage:'星芒法弹'};
    document.getElementById('basic-label').textContent=basicNames[hero.type];
    const pose=this.attackPose(hero);
    document.getElementById('basic-ready').textContent=pose.active?(pose.phase==='windup'?hero.type==='ranger'?'拉弦中':'起手':pose.phase==='strike'?'出手':'收势'):hero.nextAttack>0?'间隔 '+hero.nextAttack.toFixed(1)+'s':'就绪 · 按住连击';
    document.getElementById('skill-label').textContent=type.skill;
    document.getElementById('skill-ready').textContent=hero.nextSkill>0?'冷却 '+hero.nextSkill.toFixed(1)+'s':'就绪';
    document.getElementById('skill-fill').style.width=(1-hero.nextSkill/type.cooldown)*100+'%';
    document.getElementById('stamina-fill').style.width=hero.stamina+'%';
    document.getElementById('evade-ready').textContent=evade?(evade.kind==='slide'?'滑铲中':'翻滚中'):hero.evadeCooldown>0?'恢复 '+hero.evadeCooldown.toFixed(1)+'s':hero.stamina<28?'体力不足':hero.stamina<36?'体力 '+Math.round(hero.stamina)+' · 可滑铲':'体力 '+Math.round(hero.stamina);
    this.w=w;this.h=h;this.f=f;this.yaw=yaw;
    const moving=Math.hypot(g.input.forward||0,g.input.side||0)>0;
    const low=evade?Math.sin(Math.min(1,progress*4)*Math.PI/2)*(evade.kind==='slide'?.9:.55)*Math.min(1,(1-progress)*5):0;
    const eye=1.7-low+(moving && !evade?Math.sin(g.elapsed*10)*.035:0)+(g.world && g.world.water(hero.x,hero.y)?.28:0);
    this.camera=o=>{
      const dx=o[0]-hero.x,dy=(o[1]-hero.y)/1.95;
      return {x:-dx*Math.sin(yaw)+dy*Math.cos(yaw),z:dx*Math.cos(yaw)+dy*Math.sin(yaw),up:o[2]||0};
    };
    this.project=o=>{const p=this.camera(o);return {x:w/2+f*p.x/p.z,y:H+f*(eye-p.up)/p.z,z:p.z};};
    this.queue=[];
    this.poly=(points,color,stroke)=>{
      const v=points.map(this.camera),out=[];
      for(let i=0;i<v.length;i++) {
        const a=v[i],b=v[(i+1)%v.length];
        if(a.z>=.12)out.push(a);
        if((a.z>=.12)!==(b.z>=.12)) {
          const t=(.12-a.z)/(b.z-a.z);out.push({x:a.x+(b.x-a.x)*t,z:.12,up:a.up+(b.up-a.up)*t});
        }
      }
      if(out.length<3)return;
      const screen=out.map(p=>[w/2+f*p.x/p.z,H+f*(eye-p.up)/p.z]);
      if(screen.every(p=>p[0]<-w)||screen.every(p=>p[0]>2*w))return;
      this.queue.push({z:v.reduce((s,p)=>s+p.z,0)/v.length,draw:()=>{
        ctx.beginPath();screen.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();
        ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.65;ctx.stroke();}
      }});
    };
    this.sky(ctx,w,h,H,yaw,g.stageIndex);
    this.ground(ctx,hero,w,h,H,eye);
    if(g.world)this.landscape(g.world);else this.arena();
    // Ground is drawn separately so raised objects correctly occlude telegraphs.
    this.queue.sort((a,b)=>b.z-a.z).forEach(p=>p.draw());this.queue=[];
    const dangers=[...g.warnings];
    if(g.target.aimSpot)dangers.push({...g.target.aimSpot,radius:3.4});
    for(const m of g.mobs)if(m.hp && m.aimSpot)dangers.push({...m.aimSpot,radius:2.3});
    for(const spot of dangers)this.danger(spot);
    if(hero.type==='mage') {
      const aim=hero.meteor || g.skillAim(hero),points=[];
      for(let i=0;i<40;i++){const a=i*Math.PI/20;points.push([aim.x+Math.cos(a)*3.5,aim.y+Math.sin(a)*3.5*1.95,.08]);}
      this.poly(points,hero.meteor?'#e4c78a55':'#cab9e21c',hero.meteor?'#ffe1a2':'#c2b0dba0');
    }
    this.queue.forEach(p=>p.draw());this.queue=[];
    if(g.world)this.bridge(g.world.bridge);
    const decorations=[...this.trees,...this.rocks].filter(o=>!g.world || (!g.world.water(o.x,o.y) && Math.abs(o.y-55)>5));
    const actors=g.units.filter(u=>u!==hero && u.hp).map(u=>({...u,ally:true,kind:u.type}));
    actors.push(...g.mobs.filter(m=>m.hp).map(m=>({...m,kind:m.bow?'ranger':'guard'})));
    if(g.duel)actors.push({...g.target,kind:g.stage.portrait==='hunter'?'ranger':'mage'});
    else if(g.world)this.fortress(g.castle,g.stageIndex);
    for(const o of [...decorations,...actors]) {
      const p=this.project([o.x,o.y,0]);if(p.z<.3 || p.z>100 || p.x<-w*.4 || p.x>w*1.4)continue;
      this.queue.push({z:p.z,draw:()=>this.sprite(o,p,ctx)});
    }
    this.queue.sort((a,b)=>b.z-a.z).forEach(p=>p.draw());
    this.grass(ctx);
    this.effects(ctx);this.weapon(ctx,hero,w,h);this.teamCompass(ctx,hero,w,h);this.minimap(ctx,hero,w,h);
    if(dangers.some(s=>Math.hypot(s.x-hero.x,(s.y-hero.y)/1.95)<s.radius+.5)) {
      ctx.fillStyle='#7c2f25e8';ctx.fillRect(w/2-145,h*.23,290,34);
      ctx.fillStyle='#ffedbf';ctx.font='600 16px sans-serif';ctx.textAlign='center';ctx.fillText('箭雨锁定此处 · 立即离开红圈',w/2,h*.23+23);
    }
    const hurt=Math.max(0,1-(g.elapsed-g.lastHurt)/.5);
    const vignette=ctx.createRadialGradient(w/2,h*.48,h*.2,w/2,h*.48,w*.72);
    vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,hurt?`rgba(132,39,23,${hurt*.6})`:'#17251d80');
    ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=g.elapsed-(hero.lastHit??-10)<.16?'#ffda85':'#fff7dfdd';ctx.lineWidth=g.elapsed-(hero.lastHit??-10)<.16?3:1.5;ctx.beginPath();
    ctx.moveTo(w/2-9,h/2);ctx.lineTo(w/2-3,h/2);ctx.moveTo(w/2+3,h/2);ctx.lineTo(w/2+9,h/2);
    ctx.moveTo(w/2,h/2-9);ctx.lineTo(w/2,h/2-3);ctx.moveTo(w/2,h/2+3);ctx.lineTo(w/2,h/2+9);ctx.stroke();
    ctx.fillStyle='#fff0cd';ctx.font='12px sans-serif';ctx.textAlign='center';
    if(w>=650)ctx.fillText(this.lookBack?'回望队友':g.follow?'队友正向你集合':'队友执行沙盘军令',w/2,h-275);
    ctx.restore();return true;
  }
  sky(ctx,w,h,H,yaw,stage){
    const sky=ctx.createLinearGradient(0,0,0,Math.max(1,H));
    sky.addColorStop(0,stage===1?'#668595':'#8cacae');sky.addColorStop(1,stage===2?'#eee0b5':'#e0e1c8');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    for(let layer=0;layer<3;layer++) {
      ctx.fillStyle=['#94a6a1','#809187','#647f6e'][layer];ctx.beginPath();ctx.moveTo(0,H+8);
      for(let x=0;x<=w+12;x+=12){
        const a=yaw+(x-w/2)/this.f,ridge=(.5+.25*Math.sin(a*8+layer)+.2*Math.sin(a*17+2)+.1*Math.cos(a*31))*h*(.16-layer*.035);
        ctx.lineTo(x,H-ridge+layer*9);
      }
      ctx.lineTo(w,H+15);ctx.closePath();ctx.fill();
    }
    ctx.fillStyle='#f8f2d12a';
    for(let i=0;i<5;i++) {ctx.beginPath();ctx.ellipse(((i*353-yaw*160)%(w+400)+w+400)%(w+400)-200,h*.12+(i%3)*19,100+(i%2)*30,10,0,0,Math.PI*2);ctx.fill();}
  }
  ground(ctx,hero,w,h,H,eye){
    const key=[w,h,hero.x.toFixed(2),hero.y.toFixed(2),this.yaw.toFixed(3),H.toFixed(1),eye.toFixed(2),this.g.stageIndex].join(':');
    if(key!==this.groundKey) {
      this.groundKey=key;
      const canvas=this.groundCanvas ||= document.createElement('canvas');
      const width=Math.ceil(w*.5),height=Math.ceil((h-Math.max(0,H))*.5);
      canvas.width=width;canvas.height=height;
      const surface=canvas.getContext('2d'),pixels=surface.createImageData(width,height),data=pixels.data;
      const c=Math.cos(this.yaw),s=Math.sin(this.yaw),base=this.g.stageIndex===1?[126,142,120]:this.g.stageIndex===2?[169,153,96]:[148,161,108];
      for(let y=0;y<height;y++) {
        const z=eye*this.f/Math.max(1,Math.max(0,H)+y*2-H);
        const fog=Math.min(.9,z/150);
        for(let x=0;x<width;x++) {
          const side=(x*2-w/2)*z/this.f,wx=hero.x+z*c-side*s,wy=hero.y+(z*s+side*c)*1.95;
          const noise=Math.sin(Math.floor(wx*11)*127.1+Math.floor(wy*7)*311.7)*43758.5453;
          const fine=(noise-Math.floor(noise)-.5)*Math.max(.1,1-z/70);
          const broad=Math.sin(wx*.7+Math.cos(wy*.4))*Math.cos(wy*.6);
          const shade=fine*9+broad*8;
          const index=(y*width+x)*4;
          for(let k=0;k<3;k++)data[index+k]=(base[k]+shade)*(1-fog)+[170,180,153][k]*fog;
          data[index+3]=255;
        }
      }
      surface.putImageData(pixels,0,0);
    }
    ctx.imageSmoothingEnabled=true;ctx.drawImage(this.groundCanvas,0,Math.max(0,H),w,h-Math.max(0,H));
  }
  cuboid(x,y,z,dx,dy,dz,color='#9c9784') {
    const P=this.poly;
    P([[x,y,z],[x+dx,y,z],[x+dx,y,z+dz],[x,y,z+dz]],color,'#403f3629');
    P([[x+dx,y,z],[x+dx,y+dy,z],[x+dx,y+dy,z+dz],[x+dx,y,z+dz]],'#777d70','#403f3629');
    P([[x,y+dy,z],[x,y,z],[x,y,z+dz],[x,y+dy,z+dz]],'#b0aa90','#403f3629');
    P([[x,y+dy,z],[x+dx,y+dy,z],[x+dx,y+dy,z+dz],[x,y+dy,z+dz]],color,'#403f3629');
    P([[x,y,z+dz],[x+dx,y,z+dz],[x+dx,y+dy,z+dz],[x,y+dy,z+dz]],'#c2b99b');
  }
  landscape(world){
    const P=this.poly;
    for(let y=0;y<100;y+=2) {
      const a=world.riverX(y),b=world.riverX(y+2);
      P([[a-3.7,y,.015],[a+3.7,y,.015],[b+3.7,y+2,.015],[b-3.7,y+2,.015]],'#b3ac87');
      P([[a-2.8,y,.025],[a+2.8,y,.025],[b+2.8,y+2,.025],[b-2.8,y+2,.025]],y%4?'#598b88':'#649692');
      for(let j=0;j<3;j++) {
        const x=a-2+j*1.6,offset=Math.sin(this.g.elapsed*1.2+y)*.3;
        P([[x,y+offset,.035],[x+.8,y+offset,.035],[x+.65,y+.12+offset,.035],[x,y+.12+offset,.035]],'#b4d2bd77');
      }
    }
    const road=[[2,55],[24,52],[46.5,55],[59.5,55],[79,43]];
    for(let i=1;i<road.length;i++) {
      const [x,y]=road[i-1],[a,b]=road[i];
      P([[x,y-2.6,.045],[a,b-2.6,.045],[a,b+2.6,.045],[x,y+2.6,.045]],'#c6b78b');
      P([[x,y-.35,.05],[a,b-.35,.05],[a,b+.35,.05],[x,y+.35,.05]],'#a5966b55');
    }
  }
  bridge(b){
    this.cuboid(b.left,b.y-b.halfWidth,.08,b.right-b.left,b.halfWidth*2,.2,'#a9a287');
    for(let x=b.left;x<b.right;x+=.85) {
      for(const y of [b.y-b.halfWidth,b.y+b.halfWidth-.48]) {
        this.cuboid(x,y,.3,.82,.48,.82,'#a8a28c');this.cuboid(x-.04,y-.04,1.12,.9,.56,.12,'#c8bc99');
      }
      this.poly([[x,b.y-3,.29],[x+.03,b.y-3,.29],[x+.03,b.y+3,.29],[x,b.y+3,.29]],'#746e5955');
    }
    for(const x of [b.left,b.right-.6])for(const y of [b.y-b.halfWidth,b.y+b.halfWidth-.6]) {
      this.cuboid(x-.12,y-.12,0,.82,.82,1.8);this.cuboid(x-.22,y-.22,1.8,1.02,1.02,.18);
      if(this.g.stageIndex===2){this.cuboid(x+.18,y+.18,1.98,.15,.15,1.4,'#695a3a');this.cuboid(x+.02,y+.02,3.05,.48,.48,.65,'#e8c77c');}
    }
    if(this.g.stageIndex===1) {
      for(const x of [48,51.5,55,58])for(const y of [52,58])this.cuboid(x,y,.3,.2,.2,3.1,'#746546');
      this.poly([[46,51.4,3.3],[60,51.4,3.3],[60,55,4.5],[46,55,4.5]],'#686d60','#c3b991');
      this.poly([[46,58.6,3.3],[60,58.6,3.3],[60,55,4.5],[46,55,4.5]],'#8b8a70','#c3b991');
    }
    for(const [x,y] of [[8,52],[11,57],[7,62]]) {
      this.poly([[x-2,y-2,0],[x-2,y+2,0],[x,y+2,3],[x,y-2,3]],'#d6c9a0','#8e8062');
      this.poly([[x+2,y-2,0],[x+2,y+2,0],[x,y+2,3],[x,y-2,3]],'#b6aa88','#8e8062');
    }
  }
  arena(){
    for(let i=0;i<18;i++) {
      const a=i*Math.PI/9,b=(i+1)*Math.PI/9;
      this.poly([[60+12*Math.cos(a),50+23*Math.sin(a),.03],[60+12*Math.cos(b),50+23*Math.sin(b),.03],
        [60+10.8*Math.cos(b),50+21*Math.sin(b),.03],[60+10.8*Math.cos(a),50+21*Math.sin(a),.03]],'#afa98c');
    }
  }
  fortress(t,stage){
    const x=t.x,y=t.y,P=this.poly;
    const shape=MarchGame.fortress(t);
    for(const b of shape.walls)this.cuboid(b.x,b.y,0,b.w,b.d,b.h);
    this.cuboid(x-2,y-2.5,4.2,4,5,2.3);
    const inside=this.g.gateOpenLeft>0?x+2:x-2.03;
    P([[inside,y-2.5,0],[inside,y+2.5,0],[inside,y+2.5,3.2],[inside,y+1.4,4.2],[inside,y-1.4,4.2],[inside,y-2.5,3.2]],'#3e4136');
    const lift=this.g.gateOpenLeft>0?3.5:0;
    for(let a=-2.1;a<=2.2;a+=.55)P([[x-2.06,y+a,lift],[x-2.06,y+a+.1,lift],[x-2.06,y+a+.1,3.4+lift],[x-2.06,y+a,3.4+lift]],'#827c60');
    for(let row=0;row<8;row++)for(let col=0;col<24;col++) {
      const yy=y-12+col+(row%2)*.5;if(Math.abs(yy-y)<2.8 && row<5)continue;
      P([[x-2.04,yy,row*.8+.1],[x-2.04,yy+.92,row*.8+.1],[x-2.04,yy+.92,row*.8+.14],[x-2.04,yy,row*.8+.14]],'#666b5555');
    }
    for(let yy=y-12;yy<y+12;yy+=1.5)this.cuboid(x-2.1,yy,6.5,1,1,1.1);
    for(const [xx,yy,height] of shape.towers) {
      this.cuboid(xx-1.8,yy-2.6,0,3.6,5.2,height);
      P([[xx-2.4,yy-3.4,height],[xx-2.4,yy+3.4,height],[xx,yy,height+4]],stage===2?'#4d6064':'#596c68','#d1c39c');
      P([[xx-2.4,yy+3.4,height],[xx+2.4,yy+3.4,height],[xx,yy,height+4]],'#3f5657');
      P([[xx-2.4,yy-3.4,height],[xx+2.4,yy-3.4,height],[xx,yy,height+4]],'#73817a');
      for(let z=3;z<height-1;z+=2.6)P([[xx-1.83,yy-.4,z],[xx-1.83,yy+.4,z],[xx-1.83,yy+.4,z+1.2],[xx-1.83,yy-.4,z+1.2]],'#3a443d');
      P([[xx-1.85,yy+1.1,height-1],[xx-1.85,yy+2,height-1],[xx-1.85,yy+2,3],[xx-1.85,yy+1.55,2.4],[xx-1.85,yy+1.1,3]],'#96584a','#d4bb7a');
    }
  }
  sprite(o,p,ctx){
    const s=Math.min(this.f/p.z,700);ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.lineJoin='round';ctx.lineCap='round';
    if(o.kind==='tree') {
      ctx.fillStyle='#263e312c';ctx.beginPath();ctx.ellipse(.4,0,1.5,.35,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#74634a';ctx.fillRect(-.12,-o.height,.25,o.height);
      const colors=this.g.stageIndex===2?['#8e6837','#aa813e','#c29b4f']:['#385d47','#476d50','#5c7c55'];
      if(o.seed%3!==0) {
        ctx.strokeStyle='#66563d';ctx.lineWidth=.12;
        for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(0,-1.6-j*.6);ctx.lineTo((j%2?1:-1)*.7,-2.7-j*.55);ctx.stroke();}
        for(let j=0;j<13;j++) {
          const a=j*2.4,r=.7+(j%3)*.15;
          ctx.fillStyle=colors[j%3];ctx.beginPath();ctx.ellipse(Math.cos(a)*r,-o.height+.7+Math.sin(a)*r*.9,.75,.65,a*.2,0,Math.PI*2);ctx.fill();
        }
        ctx.restore();return;
      }
      for(let j=0;j<5;j++) {
        ctx.fillStyle=colors[j%3];ctx.beginPath();const y=-o.height+j*.57,span=.4+j*.26;
        ctx.moveTo(-span,y+.9);ctx.lineTo(.05,y-.4);ctx.lineTo(span+.15,y+.9);ctx.quadraticCurveTo(0,y+.7,-span,y+.9);ctx.fill();
      }
      ctx.restore();return;
    }
    if(o.kind==='rock') {
      ctx.fillStyle='#696f5d';ctx.beginPath();ctx.moveTo(-.7,0);ctx.lineTo(-.5,-.6);ctx.lineTo(0,-.8);ctx.lineTo(.7,-.45);ctx.lineTo(.9,0);ctx.closePath();ctx.fill();
      ctx.fillStyle='#a5a58b';ctx.beginPath();ctx.moveTo(-.5,-.6);ctx.lineTo(0,-.8);ctx.lineTo(.5,-.42);ctx.lineTo(-.2,-.3);ctx.closePath();ctx.fill();ctx.restore();return;
    }
    const ally=o.ally,robe=o.kind==='mage',guard=o.kind==='guard';
    ctx.fillStyle='#21372b35';ctx.beginPath();ctx.ellipse(0,0,.52,.14,0,0,Math.PI*2);ctx.fill();
    const moving=['march','charge','commanding','retreat','strafe','dodge'].includes(o.action);
    const step=moving?Math.sin(this.g.elapsed*9+(o.id||0))*.2:0;
    const swing=Math.max(0,1-(this.g.elapsed-(o.swing??-10))/.38);
    const ready=o.action==='windup'||!!o.aimSpot;
    const dodge=o.action==='dodge' && o.dodgeLeft>0;
    ctx.translate(dodge?.18:0,dodge?.45:moving?Math.abs(step)*-.12:0);
    ctx.rotate(dodge?-.65:o.action==='retreat'?-.08:Math.sin(this.g.elapsed*3+(o.id||0))*.018);
    const limb=(a,b,c,color,width)=>{
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.stroke();
      ctx.fillStyle='#c29d78';ctx.beginPath();ctx.arc(c[0],c[1],width*.43,0,Math.PI*2);ctx.fill();
    };
    limb([-.14,-.6],[-.16-step*.35,-.33],[-.2-step,-.08],'#493e32',.15);
    limb([.14,-.6],[.16+step*.35,-.3],[.2+step,-.08],'#5f5140',.15);
    const coat=ctx.createLinearGradient(-.4,0,.4,0);
    coat.addColorStop(0,ally?'#294d45':'#673b38');coat.addColorStop(.5,ally?'#678776':'#b17157');coat.addColorStop(1,ally?'#385e50':'#7a433b');ctx.fillStyle=coat;
    ctx.beginPath();ctx.moveTo(-.29,-1.35);ctx.lineTo(.29,-1.35);ctx.lineTo(robe?.43:.3,robe?-.12:-.55);ctx.lineTo(robe?-.43:-.3,robe?-.12:-.55);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#ceb77e';ctx.lineWidth=.035;ctx.beginPath();ctx.moveTo(0,-1.3);ctx.lineTo(0,-.6);ctx.moveTo(-.27,-.65);ctx.lineTo(.27,-.65);ctx.stroke();
    if(guard){ctx.fillStyle='#8f9c94';ctx.beginPath();ctx.ellipse(0,-1.17,.24,.18,0,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#cfa67d';ctx.beginPath();ctx.ellipse(0,-1.57,.18,.23,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=guard?'#a2aca0':robe?'#74768a':'#50624b';ctx.beginPath();ctx.arc(0,-1.64,.225,Math.PI,Math.PI*2);ctx.lineTo(.22,-1.54);ctx.lineTo(-.22,-1.54);ctx.closePath();ctx.fill();
    ctx.fillStyle='#3c3b32';ctx.fillRect(-.1,-1.55,.035,.03);ctx.fillRect(.07,-1.55,.035,.03);
    const right=guard?[.34+Math.sin(swing*Math.PI)*.4,ready?-1.75:-.95-swing*.5]:robe?[.42,-1.1-(ready?.3:0)]:[.2+(ready?.1:0),ready?-1.45:-1.12];
    const left=guard?[-.39,-1.07]:robe?[-.4,-1.15-(ready?.2:0)]:[-.55,ready?-1.45:-1.12];
    limb([.26,-1.3],[.43,-1.08],right,ally?'#45695b':'#85523f',.14);
    limb([-.26,-1.3],[-.45,-1.12],left,ally?'#537765':'#9b6048',.14);
    if(guard){
      ctx.save();ctx.translate(...right);ctx.rotate(ready?-.9:swing*2.5-.3);
      ctx.fillStyle='#c6cbb9';ctx.fillRect(-.035,-.78,.07,.9);ctx.fillStyle='#bba06b';ctx.fillRect(-.12,-.06,.24,.05);ctx.restore();
      ctx.fillStyle='#68785f';ctx.strokeStyle='#d3bc83';ctx.lineWidth=.035;ctx.beginPath();ctx.moveTo(left[0]-.18,left[1]-.23);ctx.lineTo(left[0]+.18,left[1]-.23);ctx.lineTo(left[0]+.18,left[1]+.18);ctx.lineTo(left[0],left[1]+.36);ctx.lineTo(left[0]-.18,left[1]+.18);ctx.closePath();ctx.fill();ctx.stroke();
    }else if(robe){
      ctx.strokeStyle='#8d7451';ctx.lineWidth=.07;ctx.beginPath();ctx.moveTo(right[0],right[1]+.6);ctx.lineTo(right[0],right[1]-.7);ctx.stroke();
      ctx.fillStyle=ready?'#fff0c2':'#dbcaee';ctx.beginPath();ctx.arc(right[0],right[1]-.75,ready?.16:.12,0,Math.PI*2);ctx.fill();
    }else {
      ctx.strokeStyle='#bca16a';ctx.lineWidth=.045;ctx.beginPath();ctx.moveTo(left[0],left[1]-.47);ctx.quadraticCurveTo(left[0]-.35,left[1],left[0],left[1]+.47);ctx.stroke();
      ctx.strokeStyle='#e4d9b9';ctx.lineWidth=.014;ctx.beginPath();ctx.moveTo(left[0],left[1]-.47);ctx.lineTo(...right);ctx.lineTo(left[0],left[1]+.47);ctx.stroke();
      if(ready){ctx.strokeStyle='#d0b987';ctx.lineWidth=.025;ctx.beginPath();ctx.moveTo(...right);ctx.lineTo(left[0]-.3,left[1]);ctx.stroke();}
    }
    ctx.restore();if(p.z>40 && !ally)return;
    const width=Math.max(28,Math.min(62,s)),top=p.y-s*2.08;
    ctx.fillStyle='#192f28c9';ctx.fillRect(p.x-width/2-3,top-17,width+6,25);ctx.fillStyle=ally?'#d8ebbf':'#edc0a2';ctx.font='600 11px sans-serif';ctx.textAlign='center';
    ctx.fillText(ally?['I','II','III'][o.id]+' '+o.name:o.state||'敌军',p.x,top-5);ctx.fillStyle='#172b23';ctx.fillRect(p.x-width/2,top+1,width,3);ctx.fillStyle=ally?'#aed08a':'#db8b69';ctx.fillRect(p.x-width/2,top+1,width*o.hp/o.maxHp,3);
  }
  grass(ctx){
    const hero=this.g.units[this.g.captain];ctx.strokeStyle=this.g.stageIndex===2?'#77774580':'#5e784c70';ctx.lineWidth=.8;
    ctx.beginPath();
    for(let i=0;i<180;i++) {
      const x=hero.x-15+(i*3.71)%30,y=hero.y-25+(i*7.37)%50;
      if(x<1||x>99||y<1||y>99||(this.g.world && (this.g.world.water(x,y)||Math.abs(y-55)<4)))continue;
      const p=this.project([x,y,0]);if(p.z<1.4||p.z>22)continue;
      const s=this.f/p.z*.1;ctx.moveTo(p.x-s,p.y);ctx.lineTo(p.x-s*1.5,p.y-s*2);ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+s*.4,p.y-s*2.5);
    }
    ctx.stroke();
  }
  danger(spot){
    const points=[];for(let i=0;i<40;i++){const a=i*Math.PI/20;points.push([spot.x+Math.cos(a)*spot.radius,spot.y+Math.sin(a)*spot.radius*1.95,.07]);}
    this.poly(points,'#b941294f','#f5b46c');
  }
  effects(ctx){
    const g=this.g;
    for(const e of g.events.slice(-20)) {
      const age=g.elapsed-e.t;
      if(e.kind==='meteor' && age>=0 && age<.55) {
        const p=this.project([e.tx,e.ty,Math.max(.2,8*(1-age/.3))]);
        if(p.z>.3){ctx.save();ctx.strokeStyle='#efddac';ctx.lineWidth=Math.max(2,this.f/p.z*.15);ctx.beginPath();ctx.moveTo(p.x-8,p.y-90);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle='#fff2ce';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(3,this.f/p.z*.35),0,Math.PI*2);ctx.fill();ctx.restore();}
        continue;
      }
      if(age<0||age>.5||(!e.amount && e.kind!=='shot')||!['attack','skill','volley','shot'].includes(e.kind))continue;
      const t=Math.min(1,age/.35),p=this.project([e.x+(e.tx-e.x)*t,e.y+(e.ty-e.y)*t,1.2+Math.sin(t*Math.PI)*.4]);if(p.z<.3)continue;
      const type=g.units[e.unitId]?.type;
      ctx.strokeStyle=e.kind==='skill'?(type==='ranger'?'#ffe6a1':'#d9c3fa'):'#e9d497';ctx.lineWidth=e.kind==='skill'?3:1.5;ctx.beginPath();ctx.moveTo(p.x-5,p.y+3);ctx.lineTo(p.x+5,p.y-3);ctx.stroke();
      if(type==='mage' && e.kind==='attack'){ctx.fillStyle='#d2c3eb';ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();}
    }
  }
  arm(ctx,shoulder,elbow,wrist,armored=false){
    const segment=(a,b,start,end,color)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
      ctx.fillStyle=color;ctx.strokeStyle='#263d33';ctx.lineWidth=1.5;ctx.beginPath();
      ctx.moveTo(a[0]+nx*start,a[1]+ny*start);ctx.lineTo(b[0]+nx*end,b[1]+ny*end);
      ctx.lineTo(b[0]-nx*end,b[1]-ny*end);ctx.lineTo(a[0]-nx*start,a[1]-ny*start);ctx.closePath();ctx.fill();ctx.stroke();
    };
    const cloth=ctx.createLinearGradient(shoulder[0]-20,0,wrist[0]+20,0);cloth.addColorStop(0,'#2a463c');cloth.addColorStop(.6,'#657b65');cloth.addColorStop(1,'#355345');
    segment(shoulder,elbow,34,29,cloth);segment(elbow,wrist,29,16,armored?'#83918a':'#8c7252');
    // The cuff overlaps the sleeve and the hand, keeping the wrist attached.
    const near=[wrist[0]+(elbow[0]-wrist[0])*.21,wrist[1]+(elbow[1]-wrist[1])*.21];
    segment(near,wrist,23,20,armored?'#b1b8a5':'#ac956b');
    ctx.strokeStyle='#d5c08a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(near[0]-8,near[1]);ctx.lineTo(wrist[0]-6,wrist[1]);ctx.stroke();
  }
  hand(ctx,x,y,angle=0,open=false){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    const skin=ctx.createLinearGradient(-20,0,23,0);skin.addColorStop(0,'#967354');skin.addColorStop(.45,'#ddbd91');skin.addColorStop(1,'#b88b63');
    ctx.fillStyle=skin;ctx.strokeStyle='#73553d';ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(-17,26);ctx.lineTo(-23,2);ctx.lineTo(-18,-20);ctx.lineTo(11,-24);ctx.lineTo(23,-7);ctx.lineTo(18,23);ctx.closePath();ctx.fill();ctx.stroke();
    if(open){
      for(let i=0;i<4;i++){
        const x=-15+i*9,tip=-49-Math.sin((i+1)*.7)*8;
        ctx.lineCap='round';ctx.strokeStyle='#876246';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x,-12);ctx.lineTo(x+(i-1.5)*4,tip);ctx.stroke();
        ctx.strokeStyle='#d8b68b';ctx.lineWidth=6;ctx.stroke();
      }
      ctx.strokeStyle='#cda67d';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(-15,7);ctx.lineTo(-34,-15);ctx.stroke();
    }else{
      // Four curled fingers wrap across the grip; the thumb crosses from the side.
      for(let i=0;i<4;i++){
        ctx.fillStyle=i%2?'#cda77c':'#dabb8e';ctx.beginPath();ctx.roundRect(-15,-20+i*11,31,10,3);ctx.fill();ctx.stroke();
      }
      ctx.fillStyle='#dfba8b';ctx.beginPath();ctx.moveTo(-20,-15);ctx.lineTo(-9,-23);ctx.lineTo(5,-5);ctx.lineTo(-2,3);ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  attackPose(hero){
    const a=hero.attackAnimation;
    if(!a)return {active:false,phase:'idle',windup:0,sweep:0,recovery:0};
    const impact=a.hitAt,t=a.age,finish=impact+.16;
    return {active:true,phase:t<impact?'windup':t<finish?'strike':'recover',
      windup:Math.min(1,t/impact),sweep:Math.max(0,Math.min(1,(t-impact)/.16)),
      recovery:Math.max(0,Math.min(1,(t-finish)/(a.duration-finish)))};
  }
  weapon(ctx,hero,w,h){
    const g=this.g,age=g.elapsed-(hero.swing??-10),hit=Math.max(0,1-age/.38),compact=w<650,scale=Math.min(w/(compact?850:1100),h/650);
    const moving=Math.hypot(g.input.forward||0,g.input.side||0)>0;
    const bob=moving?Math.sin(g.elapsed*9)*5:Math.sin(g.elapsed*2)*1.5;
    const low=hero.evade?hero.evade.kind==='slide'?45:90:0;
    const pose=this.attackPose(hero),recover=1-pose.recovery;
    if(hero.type==='ranger'){
      const burst=Math.max(0,1-(g.elapsed-(hero.shotAt??-10))/.16);
      const draw=pose.active?(pose.phase==='windup'?pose.windup:pose.phase==='strike'?1-pose.sweep:0):hero.burstShots>0?.8:0;
      const pull=85+draw*85+burst*25;
      const stringPull=pose.phase==='strike'?85+(1-pose.sweep)*25:pull;
      ctx.save();ctx.translate(w*.29,h*(compact?.65:.86)+low*.5+bob);ctx.scale(scale,scale);
      this.arm(ctx,[-235,180],[-110,10],[53,-130]);
      this.arm(ctx,[620,210],[350,30],[pull,-130]);
      ctx.strokeStyle='#463e2d';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(-8,-275);ctx.quadraticCurveTo(118,-130,-8,18);ctx.stroke();
      ctx.strokeStyle='#b69b68';ctx.lineWidth=7;ctx.stroke();
      ctx.strokeStyle='#ebdfb8';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-8,-275);ctx.lineTo(stringPull,-130);ctx.lineTo(-8,18);ctx.stroke();
      if(!pose.active || pose.phase==='windup'){ctx.strokeStyle='#b69762';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(pull,-130);ctx.lineTo(15,-260);ctx.stroke();ctx.fillStyle='#c6d1c3';ctx.beginPath();ctx.moveTo(10,-272);ctx.lineTo(10,-251);ctx.lineTo(24,-260);ctx.closePath();ctx.fill();}
      this.hand(ctx,53,-130,-.1);this.hand(ctx,pull,-130,-.6,pose.phase==='strike');ctx.restore();return;
    }
    const slash=pose.active?(pose.phase==='windup'?0:pose.sweep*recover):0;
    const cock=pose.active?pose.windup*recover:0;
    const angle=hero.type==='guard'?-.2+cock*.65-slash*2.15:-.13-cock*.35+slash*.8;
    const gx=-Math.sin(angle)*4,gy=Math.cos(angle)*4;
    const reach=hero.type==='guard'?slash*145:slash*45;
    ctx.save();ctx.translate(w*.71-reach*scale,h*(compact?.58:.84)+low*.5+bob-cock*35*scale+slash*20*scale);ctx.scale(scale,scale);
    this.arm(ctx,[245,220],[140,100+hit*40],[gx,gy],hero.type==='guard');
    ctx.save();ctx.rotate(angle);
    if(hero.type==='guard') {
      const metal=ctx.createLinearGradient(-16,0,16,0);metal.addColorStop(0,'#748980');metal.addColorStop(.5,'#ecedcc');metal.addColorStop(1,'#8a9b92');ctx.fillStyle=metal;
      ctx.beginPath();ctx.moveTo(-12,-48);ctx.lineTo(-10,-255);ctx.lineTo(0,-286);ctx.lineTo(11,-254);ctx.lineTo(14,-48);ctx.closePath();ctx.fill();
      ctx.strokeStyle=hero.chargeLeft>0?'#ffe49a':'#f7f0c9';ctx.lineWidth=hero.chargeLeft>0?5:2;ctx.beginPath();ctx.moveTo(0,-278);ctx.lineTo(0,-54);ctx.stroke();
      ctx.fillStyle='#bea36b';ctx.fillRect(-42,-51,84,10);ctx.fillStyle='#6b513b';ctx.fillRect(-9,-41,20,82);
    }else {
      ctx.fillStyle='#79583d';ctx.fillRect(-7,-245,14,310);ctx.strokeStyle='#cfb77a';ctx.lineWidth=5;ctx.strokeRect(-10,-254,20,36);ctx.fillStyle=hero.meteor?'#fff2b1':hit?'#e5d8fa':'#c5b2dc';
      ctx.beginPath();ctx.moveTo(0,-310);ctx.lineTo(23,-277);ctx.lineTo(0,-243);ctx.lineTo(-23,-277);ctx.closePath();ctx.fill();
    }
    this.hand(ctx,0,4);ctx.restore();ctx.restore();
    if(hero.type==='guard' && pose.phase==='strike'){
      ctx.save();ctx.globalAlpha=Math.sin(pose.sweep*Math.PI)*.6;ctx.strokeStyle='#fff1be';ctx.lineWidth=8*scale;ctx.beginPath();ctx.moveTo(w*.73,h*.43);ctx.quadraticCurveTo(w*.52,h*.39,w*.32,h*.62);ctx.stroke();ctx.restore();
    }
    ctx.save();ctx.translate(w*.2,h*(compact?.59:.85)+low*.5-bob);ctx.scale(scale,scale);
    const casting=hero.meteor?1:Math.max(hero.type==='mage' && pose.active?cock:0,Math.max(0,1-(g.elapsed-(hero.skillSwing??-10))/.8));
    if(hero.type==='guard') {
      this.arm(ctx,[-220,200],[-100,65],[0,-12],true);
      ctx.fillStyle='#606b51';ctx.strokeStyle='#c9b780';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-83,-130);ctx.lineTo(73,-130);ctx.lineTo(92,-10);ctx.lineTo(0,95);ctx.lineTo(-92,-10);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle='#8c9572';ctx.lineWidth=3;for(let x=-60;x<=60;x+=20){ctx.beginPath();ctx.moveTo(x,-122);ctx.lineTo(x,30);ctx.stroke();}
      this.hand(ctx,0,-12,.2);ctx.strokeStyle='#644e35';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-33,-28);ctx.lineTo(29,-10);ctx.stroke();
    }else {
      const handY=-30-casting*60;this.arm(ctx,[-220,200],[-100,60],[0,handY]);this.hand(ctx,0,handY,-.3,true);
      if(casting){ctx.globalAlpha=casting*.65;ctx.fillStyle='#e8d5f3';ctx.beginPath();ctx.arc(0,handY-62,16+Math.sin(g.elapsed*18)*3,0,Math.PI*2);ctx.fill();}
    }
    ctx.restore();
  }
  teamCompass(ctx,hero,w,h){
    for(const u of this.g.units) {
      if(u===hero||!u.hp)continue;const angle=Math.atan2((u.y-hero.y)/1.95,u.x-hero.x)-this.yaw,a=Math.atan2(Math.sin(angle),Math.cos(angle)),p=this.project([u.x,u.y,2]);
      if(p.z>.5 && p.x>40 && p.x<w-40)continue;const x=a<0?34:w-34,y=h*.43+u.id*74;
      ctx.fillStyle='#24483dde';ctx.beginPath();ctx.arc(x,y,24,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e0deb1';ctx.font='bold 13px sans-serif';ctx.textAlign='center';
      ctx.fillText((a<0?'◀ ':'')+['I','II','III'][u.id]+(a>=0?' ▶':''),x,y+4);ctx.font='11px sans-serif';ctx.fillText(Math.round(Math.hypot(u.x-hero.x,(u.y-hero.y)/1.95))+' m',x,y+40);
    }
  }
  minimap(ctx,hero,w,h){
    if(w<700||h<480)return;const x=20,y=112;ctx.save();ctx.translate(x,y);ctx.fillStyle='#203b31e8';ctx.fillRect(0,0,146,104);ctx.strokeStyle='#ad9b70';ctx.lineWidth=1;ctx.strokeRect(0,0,146,104);
    const map=o=>[8+o.x*1.3,12+o.y*.77];
    if(this.g.world){
      ctx.strokeStyle='#77aaa4';ctx.lineWidth=7;ctx.beginPath();this.g.world.river.forEach(([yy,xx],i)=>{const p=map({x:xx,y:yy});i?ctx.lineTo(...p):ctx.moveTo(...p);});ctx.stroke();
      ctx.strokeStyle='#d3bd8a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(...map({x:46.5,y:55}));ctx.lineTo(...map({x:59.5,y:55}));ctx.stroke();
    }
    for(const u of this.g.units.filter(u=>u.hp)){
      const p=map(u);ctx.fillStyle=u===hero?'#f2db95':'#a8dca1';ctx.beginPath();ctx.arc(...p,u===hero?3.5:2.8,0,Math.PI*2);ctx.fill();
      if(u===hero){ctx.strokeStyle='#eed496';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(p[0]+Math.cos(this.yaw)*12,p[1]+Math.sin(this.yaw)*12);ctx.stroke();}
    }
    for(const foe of this.g.enemies())if(foe.hp){ctx.fillStyle='#e89c77';const p=map(foe);ctx.fillRect(p[0]-2,p[1]-2,4,4);}
    ctx.fillStyle='#e9ddba';ctx.font='10px sans-serif';ctx.textAlign='left';ctx.fillText('战场方位 · 绿点为队友',4,118);ctx.restore();
  }
}
