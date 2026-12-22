class FirstPerson {
  constructor(game) {
    this.g=game;
    this.canvas=document.getElementById('eyes');
    this.ctx=this.canvas.getContext('2d',{alpha:false});
    this.requiresLock=window.matchMedia('(pointer:fine)').matches;
    this.thirdPerson=!this.requiresLock;
    this.wide=true;
    try{
      const view=window.localStorage.getItem('marchward-view');
      if(view)this.thirdPerson=view==='third';
      this.wide=window.localStorage.getItem('marchward-wide')!=='off';
    }catch{}
    const viewButton=document.getElementById('switch-view');
    const labelView=()=>{
      viewButton.ariaLabel=this.thirdPerson?'切換到第一人稱':'切換到第三人稱';
      viewButton.textContent=this.requiresLock?viewButton.ariaLabel:'視角';
      this.canvas.ariaLabel=this.thirdPerson?'統領第三人稱戰場':'統領第一人稱戰場';
    };
    const switchView=()=>{
      this.thirdPerson=!this.thirdPerson;
      labelView();
      try{window.localStorage.setItem('marchward-view',this.thirdPerson?'third':'first');}catch{}
    };
    viewButton.onclick=switchView;
    labelView();
    this.keys=new Set();this.lookBack=false;this.mouseAttack=false;
    this.reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const battle=document.getElementById('battle-screen');
    const pad=document.getElementById('pilot-pad');
    this.parryButton=document.getElementById('parry-action');
    let stick=null,pointer=null,lastX=0,lastY=0;
    let forward=0,side=0;
    const attacks=new Set();
    const resetStick=()=>{
      stick=null;forward=0;side=0;
      if(pad.style){pad.style.removeProperty('--x');pad.style.removeProperty('--y');}
    };
    battle.dataset.input=this.requiresLock?'mouse':'touch';
    document.addEventListener('pointerdown',e=>{
      if(!e.pointerType || document.pointerLockElement===this.canvas)return;
      const mouse=e.pointerType==='mouse';
      if(mouse===this.requiresLock)return;
      this.release();
      this.requiresLock=mouse;
      labelView();
      battle.dataset.input=mouse?'mouse':'touch';
      this.syncInputState();
    },true);
    this.suspended=false;this.lockPending=false;this.lockWanted=false;this.lockMessage='';this.wasLocked=false;this.lockRequest=0;
    const blocked=()=>!this.active() || this.suspended || document.querySelector('dialog[open]') ||
      this.requiresLock && !game.journey && document.pointerLockElement!==this.canvas;
    const sync=(cancel=false)=>{
      const held=game.input.attack;
      const has=k=>Number(this.keys.has(k));
      game.input={forward:forward+has('KeyW')-has('KeyS'),side:side+has('KeyD')-has('KeyA'),
        turn:has('ArrowRight')-has('ArrowLeft'),manualBasic:true,attack:!!(has('KeyJ') || this.mouseAttack || attacks.size)};
      if(cancel)game.cancelBasic?.();
      else if(held&&!game.input.attack)game.releaseBasic?.();
      else if(!held&&game.input.attack)game.beginBasic?.();
      this.lookBack=this.keys.has('KeyQ');
    };
    this.clear=()=>{this.keys.clear();attacks.clear();pointer=null;resetStick();this.mouseAttack=false;game.tapAttack=false;game.tapSkill=false;game.tapAux=null;game.tapEvade=null;const hero=game.units?.[game.captain];if(hero)hero.queuedAction=null;sync(true);};
    this.release=()=>{this.clear();this.lockPending=false;this.lockWanted=false;this.lockRequest++;clearTimeout(this.lockTimer);if(document.pointerLockElement===this.canvas)document.exitPointerLock();};
    const loseFocus=()=>{
      if(this.requiresLock && this.active())this.suspended=true;
      if(!this.requiresLock && game.phase==='running' && !game.paused && !document.querySelector('dialog[open]')){
        if(game.watchArmy)game.openOrders();else game.togglePause();
      }
      this.release();this.syncInputState();
    };
    window.addEventListener('blur',loseFocus);
    window.addEventListener('pagehide',loseFocus);
    window.addEventListener('resize',()=>{if(!this.requiresLock)this.clear();});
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
      if(game.stage?.arcade==='ice'&&!['KeyW','KeyA','KeyS','KeyD'].includes(e.code))return;
      if(e.code==='KeyV'){e.preventDefault();if(!e.repeat)switchView();return;}
      if(game.journey&&!['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','KeyQ'].includes(e.code))return;
      if(e.code==='KeyM' && !e.repeat && game.openOrders()){this.release();e.preventDefault();return;}
      if(e.code==='KeyF' && !e.repeat){if(game.world)game.toggleEscort();e.preventDefault();return;}
      if(e.code==='Space'){e.preventDefault();if(!e.repeat)game.beginParry();return;}
      if(game.parry&&['KeyJ','KeyE','KeyR','KeyT','ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();return;}
      if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)game.tapSkill=true;return;}
      if(e.code==='KeyR'||e.code==='KeyT'){e.preventDefault();if(!e.repeat)game.tapAux=e.code==='KeyR'?'secondary':'ultimate';return;}
      if(['ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();if(!e.repeat)game.tapEvade='ability';return;}
      if(!['KeyW','KeyS','KeyD','KeyA','ArrowRight','ArrowLeft','KeyJ','KeyQ'].includes(e.code))return;
      e.preventDefault();this.keys.add(e.code);sync();
    });
    window.addEventListener('keyup',e=>{this.keys.delete(e.code);sync();});
    const steer=e=>{
      if(!stick || stick.id!==e.pointerId)return;
      const dx=e.clientX-stick.x,dy=e.clientY-stick.y;
      const length=Math.hypot(dx,dy),radius=stick.radius;
      const strength=Math.max(0,Math.min(1,(length/radius-.1)/.9));
      side=dx/Math.max(1,length)*strength;
      forward=-dy/Math.max(1,length)*strength;
      pad.style.setProperty('--x',side*radius+'px');
      pad.style.setProperty('--y',-forward*radius+'px');
      sync();
    };
    pad.onpointerdown=e=>{
      if(blocked()||stick)return;
      e.preventDefault();
      const box=pad.getBoundingClientRect();
      stick={id:e.pointerId,x:box.left+box.width/2,y:box.top+box.height/2,radius:box.width*.33};
      pad.setPointerCapture(e.pointerId);steer(e);
    };
    pad.onpointermove=steer;
    pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{
      if(stick?.id===e.pointerId){resetStick();sync();}
    };
    const look=(dx,dy)=>{game.yaw+=dx*.0025;game.pitch=Math.max(-.65,Math.min(.65,game.pitch+dy*.0025));};
    document.addEventListener('mousemove',e=>{
      if(blocked() || document.pointerLockElement!==this.canvas)return;
      if(game.parry){this.ignoreNextMouseMove=false;game.swipeParry(e.movementX,e.movementY);return;}
      if(this.ignoreNextMouseMove){this.ignoreNextMouseMove=false;return;}
      if(Number.isFinite(e.movementX) && Number.isFinite(e.movementY))look(e.movementX,e.movementY);
    });
    const trackTouch=e=>{
      pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;
      try {this.canvas.setPointerCapture(e.pointerId);}catch{}
    };
    this.parryButton.onpointerdown=e=>{
      e.preventDefault();
      if(!blocked()&&game.beginParry())trackTouch(e);
    };
    this.canvas.onpointerdown=e=>{
      if(!this.active() || document.querySelector('dialog[open]'))return;
      if(e.pointerType==='mouse' && document.pointerLockElement!==this.canvas){
        this.requiresLock=true;e.preventDefault();if(e.button===0)this.engage();return;
      }
      if(e.pointerType!=='mouse'){
        this.requiresLock=false;this.suspended=false;this.syncInputState();
      }
      if(blocked())return;
      if(game.stage?.arcade==='ice'||(game.journey||game.parry)&&e.pointerType==='mouse')return;
      if(e.pointerType==='mouse' && e.button===2){e.preventDefault();game.tapSkill=true;return;}
      if(e.pointerType==='mouse' && e.button!==0)return;
      if(e.pointerType==='mouse' && document.pointerLockElement===this.canvas){this.mouseAttack=true;sync();return;}
      if(pointer!==null)return;
      trackTouch(e);
    };
    this.canvas.onpointermove=e=>{
      if(e.pointerType==='mouse' || blocked() || document.pointerLockElement===this.canvas || pointer!==e.pointerId)return;
      if(game.parry){
        game.swipeParry(e.clientX-lastX,e.clientY-lastY);
        lastX=e.clientX;lastY=e.clientY;
        if(!game.parry||game.parry.ready)pointer=null;
        return;
      }
      const scale=1200/Math.max(320,Math.min(720,this.canvas.clientWidth||480));
      look((e.clientX-lastX)*scale,(e.clientY-lastY)*scale*.7);lastX=e.clientX;lastY=e.clientY;
    };
    this.canvas.onlostpointercapture=this.canvas.onpointerup=this.canvas.onpointercancel=e=>{
      if(pointer===e.pointerId)pointer=null;
    };
    document.addEventListener('pointerup',e=>{if(e.pointerType==='mouse' && e.button===0){this.mouseAttack=false;sync();}});
    document.addEventListener('pointercancel',e=>{if(e.pointerType==='mouse'){this.mouseAttack=false;sync(true);}});
    this.canvas.oncontextmenu=e=>{if(this.active())e.preventDefault();};
    for(const b of document.querySelectorAll('#combat-hud [data-key]')){
      b.onpointerdown=e=>{
        e.preventDefault();
        if(blocked()||game.parry)return;
        b.setPointerCapture(e.pointerId);
        const key=b.dataset.key;
        if(key==='KeyJ'){attacks.add(e.pointerId);}
        else if(key==='KeyE')game.tapSkill=true;
        else if(key==='KeyR'||key==='KeyT')game.tapAux=key==='KeyR'?'secondary':'ultimate';
        else if(key==='ShiftLeft')game.tapEvade='ability';
        sync();
      };
      b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{
        if(attacks.delete(e.pointerId))sync(e.type!=='pointerup'&&!attacks.size);
      };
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
  active(){return (this.g.phase==='running'||!!this.g.journey) && !this.g.paused && !this.g.watchArmy;}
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
    this.lockMessage='未能鎖定滑鼠，請再次點選；若仍無法進入，請用 Chrome 或 Edge 打開遊戲。';
    this.syncInputState();
  }
  syncInputState(){
    const playing=this.active() && !document.querySelector('dialog[open]');
    if(this.g.journey)this.suspended=false;
    else if(playing && this.requiresLock && document.pointerLockElement!==this.canvas){
      if(!this.suspended)this.clear();this.suspended=true;
    }else if(!playing || !this.requiresLock)this.suspended=false;
    const overlay=document.getElementById('mouse-lock-overlay');
    const showOverlay=playing && this.requiresLock && this.suspended;
    if(overlay.hidden===showOverlay)overlay.hidden=!showOverlay;
    const message=document.getElementById('mouse-lock-message'),label=this.lockMessage ||
      (this.lockPending?'正在鎖定滑鼠，戰鬥將在鎖定後繼續。':'滑鼠已釋放，戰鬥已暫停。點選繼續後，滑鼠會鎖定在遊戲內。');
    if(message.textContent!==label)message.textContent=label;
    const button=document.getElementById('capture-mouse');
    if(button.disabled!==this.lockPending)button.disabled=this.lockPending;
    const caption=this.lockPending?'正在進入…':'點選繼續戰鬥';
    if(button.textContent!==caption)button.textContent=caption;
  }
  draw(){
    const g=this.g,c=this.canvas,active=this.active(),hero=g.units[g.captain];
    if(c.hidden===active){c.hidden=!active;if(!active)this.release();else this.clear();}
    if(document.querySelector('dialog[open]') && (this.lockPending || document.pointerLockElement===c))this.release();
    this.syncInputState();
    const pad=document.getElementById('pilot-pad');
    if(pad.hidden===active)pad.hidden=!active;
    const incoming=active&&!this.suspended&&!g.journey?g.incoming():null;
    if(this.parryButton.hidden===!!incoming)this.parryButton.hidden=!incoming;
    if(incoming){
      const label=(this.requiresLock?'空白鍵 · ':'')+'接招 '+({left:'←',right:'→',up:'↑'})[incoming.direction];
      if(this.parryButton.textContent!==label)this.parryButton.textContent=label;
    }
    const combatHud=document.getElementById('combat-hud');
    if(combatHud.hidden===active)combatHud.hidden=!active;
    const help=document.getElementById('pilot-help');
    const hint=active?
      (!this.requiresLock?'拖動戰場轉向 · 搖桿移動 · 點按技能圖示':(document.pointerLockElement===c?'滑鼠已鎖定 · 左鍵普攻 · Esc 暫停':'點選繼續戰鬥以鎖定滑鼠')+(g.world?' · M 指揮 · F '+(g.orders[g.company].escort?'駐守':'跟隨')+'（'+MarchGame.companies[g.company].name+'）':'')+' ｜ WASD 移動'+(g.canUse(hero.type,'mobility')?' · Shift '+MarchGame.types[hero.type].mobility.short:' · 技能隨訓練解鎖')+(g.units.length>1?' · F '+(g.follow?'恢復軍令':'集合'):'')):
      g.phase==='ready'?(g.stage.training?g.stage.description:g.world?'軍團出征 · 按 M 查看戰線':'單人出戰'):g.world && (g.phase==='command'||g.watchArmy)?(g.watchArmy?'沙盤觀察中 · 點選暫停改令':'時間已暫停 · 選部隊，再點地面下令'):'戰鬥已暫停 · 可返回英雄殿';
    const helpText=g.stage.arcade==='ice'?(this.requiresLock?'W A S D 移動 · 離開紅冰 · Esc 暫停':'推動搖桿 · 移到藍色冰面'):hint;
    if(help.textContent!==helpText)help.textContent=helpText;
    if(!active)return false;
    const w=c.clientWidth,h=c.clientHeight,dpr=Math.min(window.devicePixelRatio||1,this.requiresLock?1.5:1.25);
    if(!w || !h)return true;
    if(c.width!==Math.round(w*dpr) || c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
    const ctx=this.ctx;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.save();
    if(g.stage.arcade==='ice'){
      ArcadeView.ice(ctx,g,w,h,this.reduceMotion);ctx.restore();return true;
    }
    const evade=hero.evade,progress=evade?evade.age/evade.total:0;
    if(!this.thirdPerson && evade&&!this.reduceMotion){const pulse=Math.sin(progress*Math.PI);if(evade.kind==='backstep')ctx.translate(0,-9*pulse);if(evade.kind==='gallop')ctx.translate(0,7*Math.sin(progress*4*Math.PI));}
    if(!this.thirdPerson && !this.reduceMotion&&evade?.kind==='roll'){ctx.translate(w/2,h/2);ctx.rotate(Math.sin(progress*Math.PI)*.26);ctx.translate(-w/2,-h/2);}
    const wide=!this.requiresLock&&this.wide;
    const yaw=g.yaw+(this.lookBack?Math.PI:0),f=Math.max(w*(wide?.395:.49),h*.43),aimH=h*.46-g.pitch*h*.55;
    const aimSlope=(h/2-aimH)/f;
    g.aimDistance=Math.min(21,1.7/Math.max(.025,aimSlope));
    const type=MarchGame.types[hero.type],basicNames={guard:'揮劍',ranger:'射箭',mage:'星芒法彈',knight:'騎槍刺擊',spearman:'長槍刺擊',warden:'藤刺',storm:'電芒'};
    const ability=type.mobility;
    const lessons=MarchGame.skillbook[hero.type],xp=g.practiceXP[hero.type],nextLesson=lessons.find(s=>!g.learned(hero.type,s.slot));
    const practice=document.getElementById('practice-label');
    const label=g.stageIndex===6?'營地初試 · 滑鼠左鍵普攻':g.stageIndex===7?'技能演練 · 滑鼠右鍵施放技能':
      'Lv.'+g.level(hero.type)+' · '+xp+' 經驗 · 可用能力點 '+g.points(hero.type);
    if(practice.textContent!==label)practice.textContent=label;
    document.getElementById('practice-fill').style.width=(nextLesson?Math.min(1,xp/nextLesson.xp):1)*100+'%';
    if(!this.tiles){
      this.abilityRow=combatHud.querySelector('.ability-row');
      this.tiles=Array.from(combatHud.querySelectorAll('[data-slot]'));
    }
    const names={basic:basicNames[hero.type],primary:type.skill,mobility:ability.name,secondary:lessons[1].name,ultimate:lessons[2].name};
    const cds={basic:hero.nextAttack,primary:hero.nextSkill,mobility:hero.evadeCooldown,...hero.auxCooldowns};
    if(MarchGame.forms[hero.type])names.basic=MarchGame.forms[hero.type].basic;
    const keys=this.requiresLock?{basic:'LMB',primary:'RMB',mobility:'Shift',secondary:'R',ultimate:'T'}:
      {basic:'普攻',primary:'技能',mobility:'位移',secondary:'副技',ultimate:'絕技'};
    for(const tile of this.tiles){
      const slot=tile.dataset.slot;
      const hide=slot!=='basic'&&!g.canUse(hero.type,slot);
      if(tile.hidden!==hide)tile.hidden=hide;
      if(tile.hidden)continue;
      if(tile.dataset.hero!==hero.type || tile.dataset.input!==keys[slot]){
        tile.dataset.input=keys[slot];tile.querySelector('kbd').textContent=keys[slot];
        tile.dataset.hero=hero.type;tile.querySelector('.ability-art').innerHTML=skillIcon(hero.type,slot);
        tile.title=names[slot]+'（'+keys[slot]+'）';tile.setAttribute('aria-label',tile.title);
      }
      const cd=cds[slot],low=slot==='mobility'&&hero.stamina<ability.cost;
      const winding=hero.attackAnimation?.slot===slot&&!hero.attackAnimation.struck;
      const timer=winding?'起手':hero.recovery?.slot===slot?'收勢':slot==='primary'&&hero.chargeLeft>0?'衝鋒':
        cd>.04?(cd>=1?Math.ceil(cd):cd.toFixed(1))+'s':low?'不足':slot==='ultimate'&&(hero.focusUntil>g.elapsed||hero.shieldUntil>g.elapsed&&hero.shield>0)?'生效':'';
      const overlay=tile.querySelector('.ability-timer');if(overlay.textContent!==timer)overlay.textContent=timer;
      tile.classList.toggle('recovering',cd>.04||low);
    }
    const aux=document.getElementById('aux-skills'),hideAux=!g.canUse(hero.type,'secondary')&&!g.canUse(hero.type,'ultimate');
    if(aux.hidden!==hideAux)aux.hidden=hideAux;
    this.w=w;this.h=h;this.f=f;this.yaw=yaw;
    const moving=Math.hypot(g.input.forward||0,g.input.side||0)>0&&(g.journey||g.actionSpeed(hero)>0);
    const low=evade && evade.kind!=='blink'?Math.sin(Math.min(1,progress*4)*Math.PI/2)*(evade.kind==='slide'?.95:evade.kind==='roll'?.56:evade.kind==='backstep'?.14:0)*Math.min(1,(1-progress)*5):0;
    const heroEye=(hero.type==='knight'?2.55:1.7)-low+(moving && !evade?Math.sin(g.elapsed*10)*.035:0)+(g.world && !g.stage.plain && g.world.water(hero.x,hero.y)?.28:0);
    const desiredDistance=Math.max(2.5,(hero.type==='knight'?9:7)*(wide?1.44:1)*f/h);
    const shoulder=.12*Math.min(w,h)/f;
    const backX=-Math.cos(yaw)-shoulder*Math.sin(yaw),backY=(-Math.sin(yaw)+shoulder*Math.cos(yaw))*1.95;
    const distance=this.thirdPerson?this.followDistance(hero,backX,backY,desiredDistance):0;
    const camera={x:hero.x+backX*distance,y:hero.y+backY*distance};
    const elevation=wide?.33:.18;
    const eye=heroEye+distance*elevation;
    // Ease back to the eye-level framing as a wall closes in behind the hero.
    const hudTop=this.requiresLock&&!g.journey?combatHud.offsetTop:h;
    const footY=this.thirdPerson?Math.max(h*.44,Math.min(h*.79,hudTop-16-h*.065))-g.pitch*h*.1:0;
    const followH=footY-f*(heroEye/desiredDistance+elevation);
    const H=aimH+(followH-aimH)*distance/desiredDistance;
    this.horizon=H;
    const cosYaw=Math.cos(yaw),sinYaw=Math.sin(yaw);
    this.camera=o=>{
      const dx=o[0]-camera.x,dy=(o[1]-camera.y)/1.95;
      return {x:-dx*sinYaw+dy*cosYaw,z:dx*cosYaw+dy*sinYaw,up:o[2]||0};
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
      if(screen.every(p=>p[0]<-1)||screen.every(p=>p[0]>w+1)||
         screen.every(p=>p[1]<-1)||screen.every(p=>p[1]>h+1))return;
      this.queue.push({z:v.reduce((s,p)=>s+p.z,0)/v.length,draw:()=>{
        ctx.beginPath();screen.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();
        ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.65;ctx.stroke();}
      }});
    };
    this.sky(ctx,w,h,H,yaw,g.stage.theme??g.stageIndex);
    this.ground(ctx,camera,w,h,H,eye);
    if(g.stage.province)this.provinceFloor(g.stage);
    if(g.arcade)ArcadeView.ground(this,ctx);else if(!g.world)this.arena();else if(!g.stage.plain)this.landscape(g.world);
    // Ground is drawn separately so raised objects correctly occlude telegraphs.
    this.queue.sort((a,b)=>b.z-a.z).forEach(p=>p.draw());this.queue=[];
    const goal=g.arcade?g.arcadeGoal():g.trial&&!g.journey?g.trialGoal():null;
    if(goal&&!g.arcade)this.trialMarkers(ctx,goal);
    const dangers=g.journey?[]:[...g.warnings];
    if(!g.journey&&!g.swarm&&g.target.aimSpot)dangers.push({...g.target.aimSpot,radius:3.4});
    if(!g.journey)for(const m of g.mobs)if(m.hp && m.aimSpot)dangers.push({...m.aimSpot,radius:2.3});
    for(const spot of dangers)this.danger(spot);
    for(const e of g.events.slice(-20)){
      const age=g.elapsed-e.t;
      if(e.kind==='bossImpact' && age<.32)this.danger({x:e.tx,y:e.ty,radius:e.radius*(.55+age)},'#ffdc8c48','#ffdf99');
    }
    if(!g.journey&&hero.type==='mage') {
      const aim=hero.meteor || g.skillAim(hero),points=[];
      for(let i=0;i<40;i++){const a=i*Math.PI/20;points.push([aim.x+Math.cos(a)*3.5,aim.y+Math.sin(a)*3.5*1.95,.08]);}
      this.poly(points,hero.meteor?'#e4c78a55':'#cab9e21c',hero.meteor?'#ffe1a2':'#c2b0dba0');
    }
    this.queue.forEach(p=>p.draw());this.queue=[];
    if(g.world&&!g.stage.plain)this.bridge(g.world.bridge);
    if(g.arcade)ArcadeView.props(this);else this.landmarks();
    const general=g.journey?null:g.battle?.general;
    if(general?.hp && general.rush){
      // Draw the warning above the bridge and beneath the riders.
      this.queue.sort((a,b)=>b.z-a.z).forEach(p=>p.draw());this.queue=[];
      const rush=general.rush,pulse=this.reduceMotion?.48:.45+.14*Math.sin(g.elapsed*15);
      this.poly(rush.corners.map(([x,y])=>[x,y,.18]),rush.travel?'#ffbb485e':'rgba(213,39,21,'+pulse+')','#ffdc8b');
      for(let d=1;d<rush.reach;d+=2){
        const x=rush.x+d*rush.dx,y=rush.y+d*rush.dy;
        const sx=-rush.dy/1.95,sy=rush.dx*1.95;
        this.poly([[x+sx,y+sy,.2],[x+rush.dx,y+rush.dy,.2],[x-sx,y-sy,.2],[x+rush.dx*.55,y+rush.dy*.55,.2]],'#ffe8a4dc');
      }
      this.queue.forEach(p=>p.draw());this.queue=[];
    }
    const decorations=[...this.trees,...this.rocks].filter(o=>g.arcade?(o.x<10||o.x>83||o.y<9||o.y>91):!g.world || (!g.world.water(o.x,o.y) && Math.abs(o.y-55)>5));
    if(g.stage.province){
      for(const [kind,x,y,rx,ry] of g.stage.zones){
        if(kind!=='wood'&&kind!=='scree')continue;
        for(let i=0;i<20;i++){
          const a=i*2.4,r=.44+(i%6)*.1;
          const ox=x+Math.cos(a)*r*rx,oy=y+Math.sin(a)*r*ry;
          if(Math.hypot(ox-camera.x,(oy-camera.y)/1.95)<4)continue;
          decorations.push({kind:kind==='wood'?'tree':'rock',x:ox,y:oy,height:3+i%3,seed:i});
        }
      }
    }
    const actors=g.units.filter(u=>u!==hero && u.hp).map(u=>({...u,ally:true,kind:u.type}));
    if(distance>.3)actors.push({...hero,kind:hero.type,ally:true,player:true,
      opacity:Math.min(1,Math.max(0,(distance/desiredDistance-.32)/.38))});
    actors.push(...g.troops.filter(u=>u.hp).map(u=>({...u,kind:u.type,ally:true,footman:true})));
    if(!g.journey&&g.battle&&!g.stage.plain)for(const flag of g.battle.flags){
      const color=flag.owner===1?'#3c927e':flag.owner===-1?'#b45746':'#c3a36a';
      this.cuboid(flag.x-.08,flag.y-.08,0,.16,.16,4.2,'#785d3d');
      const flutter=Math.sin(g.elapsed*4+flag.x)*.22;
      this.poly([[flag.x,flag.y,4.2],[flag.x+1.6,flag.y+flutter,4.05],[flag.x+1.35,flag.y+flutter,3.12],[flag.x,flag.y,3.27]],color);
      const q=this.project([flag.x,flag.y,4.6]);
      if(general?.hp){
        const tag=this.project([general.x,general.y,3.15]);
        if(tag.z>.3&&Math.abs(tag.x-q.x)<81&&Math.abs(tag.y-12-q.y)<28)q.y=tag.y-31;
      }
      if(q.z>1&&q.z<65)this.queue.push({z:q.z,draw:()=>{ctx.fillStyle='#213c33';ctx.fillRect(q.x-26,q.y-15,52,18);
        ctx.textAlign='center';ctx.fillStyle='#ffe0a2';ctx.font='12px sans-serif';ctx.fillText('⚑ '+flag.name,q.x,q.y-2);}});
    }
    if(g.world&&!g.stage.plain){
      for(const y of [23,82]){const x=g.world.riverX(y);for(let i=-4;i<=4;i++){const yy=y+Math.sin(i*3)*.6;this.poly([[x+i-.5,yy-2,.08],[x+i+.48,yy-2.5,.08],[x+i+.51,yy+2,.08],[x+i-.42,yy+2.4,.08]],i%2?'#b9aa82':'#a89e7c');} }
    }
    if(!g.journey)actors.push(...g.mobs.filter(m=>m.hp).map(m=>m.general?
      {...m,kind:'knight',chargeLeft:m.action==='charge'?1:0}:{...m,kind:m.bossType||(m.bow?'ranger':'guard')}));
    if(!g.journey&&g.duel)actors.push({...g.target,rival:true,kind:g.stage.portrait==='hunter'?'ranger':'mage'});
    else if(g.fortification)this.fortress(g.castle,g.stageIndex);
    if(g.journey)JourneyView.roads(this);
    for(const o of [...decorations,...actors]) {
      if(g.journey&&!o.player&&JourneyView.inRoad(g.journey,o))continue;
      const p=this.project([o.x,o.y,0]);if(p.z<.3 || p.z>100)continue;
      // Include weapons and labels at the edge, even if the soldier's feet are off screen.
      const margin=Math.max(56,Math.min(w*.4,3.5*f/p.z));
      if(p.x < -margin || p.x>w+margin)continue;
      this.queue.push({z:p.z,draw:()=>this.sprite(o,p,ctx)});
    }
    this.queue.sort((a,b)=>b.z-a.z).forEach(p=>p.draw());
    if(!g.arcade)this.grass(ctx);
    if(g.journey){JourneyView.signs(this,ctx,hero);ctx.restore();return true;}
    if(evade&&!this.reduceMotion){
      ctx.save();const v=Math.sin(Math.PI*progress);
      if(evade.kind==='surge'||evade.kind==='gallop'||evade.kind==='slide'){ctx.globalAlpha=v*.65;ctx.strokeStyle=evade.kind==='surge'?'#aff4ff':evade.kind==='slide'?'#c3b691':'#f0d5a1';ctx.lineWidth=2;
        for(let j=0;j<7;j++)for(const side of [-1,1]){const x=w/2+side*w*(.35+(j%3)*.024),y=h*(evade.kind==='slide'?.68+j*.04:.16+j*.1);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+side*w*.1,y+(y-h/2)*.3);ctx.stroke();}}
      if(evade.kind==='rootstep'){ctx.strokeStyle='#9bd38c';ctx.globalAlpha=v*.7;ctx.lineWidth=3;for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(w/2+side*w*.19,h);ctx.quadraticCurveTo(w/2+side*w*.46,h*.92,w/2+side*w*.4,h*(.8-.3*v));ctx.stroke();}}
      ctx.restore();}
    this.effects(ctx);
    this.weaponOrigin=null;
    if(!this.thirdPerson){
      ctx.save();
      const motion=hero.skillMotion,age=g.elapsed-(motion?.start??-10);
      const animatedWeapon=hero.type==='ranger'&&motion?.slot!=='ultimate'||hero.type==='spearman'&&motion?.slot==='primary';
      if(age>=0 && age<.72 && !animatedWeapon){
        const lift=Math.sin(Math.PI*age/.72)*(this.reduceMotion?.35:1);
        const sweep=motion.slot==='secondary'&&['guard','spearman'].includes(hero.type);
        ctx.translate(sweep?w*.075*lift:0,-h*(sweep?.04:.065)*lift);
        if(sweep){ctx.translate(w/2,h);ctx.rotate(lift*.23);ctx.translate(-w/2,-h);}
      }
      this.weaponEdge=this.requiresLock?w:this.abilityRow.offsetLeft;
      const origin=HeroHands.draw(this,ctx,hero,w,h);
      ctx.restore();
      // Convert canvas pixels back to the space used by the projected effects.
      if(origin)this.weaponOrigin=ctx.getTransform().inverse().transformPoint(origin);
    }
    drawSkillMotion(this,ctx,hero);
    if(general?.hp){
      const p=this.project([general.x,general.y,0]);
      if(p.z>.3 && p.x>=0 && p.x<=w)this.actorLabel(general,p,ctx);
      if(!g.parry&&general.rush && g.inRushPath(general.rush,hero)){
        const y=Math.max(53,h*.15);
        ctx.save();ctx.fillStyle='#81291fee';ctx.fillRect(w/2-94,y,188,27);
        ctx.font='bold 13px sans-serif';ctx.fillStyle='#fff1b8';ctx.textAlign='center';
        ctx.fillText(incoming?'赤騎突進 · 接招或閃避':'赤騎突進 · 向側面閃避',w/2,y+18);ctx.restore();
      }
    }
    this.teamCompass(ctx,hero,w,h);this.minimap(ctx,hero,w,h);
    if(g.arcade)ArcadeView.hints(this,ctx,hero,goal);
    else if(goal&&!g.parry)this.trialCompass(ctx,hero,goal,w,h);
    if(!g.parry&&dangers.some(s=>Math.hypot(s.x-hero.x,(s.y-hero.y)/1.95)<s.radius+.5)) {
      const compact=w<720,span=compact?166:262;
      const msg=incoming&&!incoming.foe.general?(g.trial?incoming.name+' · 可接招':'接招或離開紅圈'):'立即離開紅圈';
      const y=g.arcade?Math.max(57,h*.132)+(g.arcade.bank?46:18):general?.rush?Math.max(53,h*.15)+31:h*(g.parryResult?.until>g.elapsed ? .15 : .21);
      ctx.fillStyle='#7c2f25e8';ctx.beginPath();ctx.roundRect((w-span)/2,y,span,28,5);ctx.fill();
      ctx.fillStyle='#ffedbf';ctx.font='600 15px sans-serif';ctx.textAlign='center';
      ctx.fillText(compact?msg:'攻擊預警 · '+msg,w/2,y+19);
    }
    const hurt=Math.max(0,1-(g.elapsed-g.lastHurt)/.5);
    const blink=Math.max(0,1-(g.elapsed-(hero.blinkAt??-10))/.35);
    const vignette=ctx.createRadialGradient(w/2,h*.48,h*.2,w/2,h*.48,w*.72);
    vignette.addColorStop(0,blink?`rgba(184,163,230,${blink*.16})`:'#00000000');vignette.addColorStop(1,blink?`rgba(137,108,199,${blink*.8})`:hurt?`rgba(132,39,23,${hurt*.6})`:'#17251d80');
    ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=g.elapsed-(hero.lastHit??-10)<.16?'#ffda85':'#fff7dfdd';ctx.lineWidth=g.elapsed-(hero.lastHit??-10)<.16?3:1.5;ctx.beginPath();
    const aimY=H+f*(eye-heroEye+aimSlope*g.aimDistance)/(distance+g.aimDistance);
    const aimX=w/2-f*shoulder*distance/(distance+g.aimDistance);
    ctx.moveTo(aimX-9,aimY);ctx.lineTo(aimX-3,aimY);ctx.moveTo(aimX+3,aimY);ctx.lineTo(aimX+9,aimY);
    ctx.moveTo(aimX,aimY-9);ctx.lineTo(aimX,aimY-3);ctx.moveTo(aimX,aimY+3);ctx.lineTo(aimX,aimY+9);ctx.stroke();
    if(hero.draw?.age>.12){
      const power=hero.draw.power,full=power===1,color=full?'#98ffdf':'#ffdf86';
      ctx.save();ctx.lineCap='round';
      ctx.beginPath();ctx.arc(aimX,aimY,22,0,Math.PI*2);ctx.strokeStyle='#0c1a23be';ctx.lineWidth=6;ctx.stroke();
      ctx.beginPath();ctx.arc(aimX,aimY,22,-Math.PI/2,Math.PI*(power*2-.5));
      ctx.strokeStyle=color;ctx.lineWidth=4;ctx.shadowColor=color;ctx.shadowBlur=full?12:3;ctx.stroke();
      ctx.shadowBlur=0;ctx.fillStyle='#10221eef';ctx.fillRect(aimX-49,aimY+30,98,23);
      ctx.fillStyle=color;ctx.font='bold 13px system-ui';ctx.textAlign='center';
      ctx.fillText(full?'鬆開 · 兩倍傷害':'蓄力 '+Math.round(power*100)+'%',aimX,aimY+46);ctx.restore();
    }
    const attack=hero.attackAnimation;
    if(attack&&!attack.struck||hero.recovery){
      const amount=hero.recovery?hero.recovery.left/hero.recovery.total:Math.min(1,attack.age/attack.hitAt);
      ctx.save();ctx.lineCap='round';
      ctx.beginPath();ctx.arc(aimX,aimY,15,0,Math.PI*2);ctx.lineWidth=4;ctx.strokeStyle='#17231e8a';ctx.stroke();
      ctx.beginPath();ctx.arc(aimX,aimY,15,-Math.PI/2,Math.PI*(amount*2-.5));ctx.lineWidth=2.3;ctx.strokeStyle=hero.recovery?'#9cebdc':'#ffda7c';ctx.stroke();
      ctx.restore();
    }
    const confirm=1-(g.elapsed-(hero.lastHit??-10))/.19;
    if(confirm>0){ctx.save();ctx.translate(aimX,aimY);ctx.globalAlpha=Math.min(1,confirm*2);ctx.strokeStyle='#ffe4a6';ctx.lineWidth=2.5;
      ctx.beginPath();for(const x of [-1,1])for(const y of [-1,1]){ctx.moveTo(x*5,y*5);ctx.lineTo(x*10,y*10);}ctx.stroke();ctx.restore();}
    if(hurt>0){ctx.save();ctx.globalAlpha=Math.min(.9,hurt*2);ctx.textAlign='center';ctx.font='bold 14px sans-serif';ctx.strokeStyle='#493028';ctx.lineWidth=3;
      ctx.strokeText('受擊',w/2,h*.37);ctx.fillStyle='#ffd0ac';ctx.fillText('受擊',w/2,h*.37);ctx.restore();}
    ctx.fillStyle='#fff0cd';ctx.font='12px sans-serif';ctx.textAlign='center';
    if(this.lookBack)ctx.fillText('觀察後方',w/2,h*.24);
    this.drawParry(ctx,w,h);
    ctx.restore();return true;
  }
  trialMarkers(ctx,goal){
    const g=this.g,seals=g.stage.trial==='seals',tone=seals?'#82fff2':'#ffce67';
    const marks=seals?g.trial.marks:[goal];
    for(const mark of marks){
      if(mark.broken)continue;
      const radius=mark.radius||1.35;
      this.danger({...mark,radius},seals?'#20d7c64d':'#f1ac274d',tone);
      this.danger({...mark,radius:radius*.86},'#00000000',tone);
      const z=mark.bossType?(mark.bossType==='knight'?3.8:2.9):1.6;
      const p=this.project([mark.x,mark.y,z]);
      if(p.z<=.3)continue;
      const pulse=this.reduceMotion?0:Math.sin(g.elapsed*3)*.10;
      this.queue.push({z:p.z,draw:()=>{
        const size=Math.max(9,Math.min(26,this.f*.46/p.z));
        ctx.save();ctx.translate(p.x,p.y+size*pulse);ctx.scale(size,size);
        ctx.lineWidth=.09;ctx.strokeStyle=tone;ctx.fillStyle='#153734e8';
        ctx.beginPath();ctx.moveTo(0,-1.2);ctx.lineTo(.86,0);ctx.lineTo(0,1.2);ctx.lineTo(-.86,0);ctx.closePath();
        ctx.fill();ctx.stroke();ctx.fillStyle=tone;ctx.beginPath();
        const path=seals?[[.18,-.78],[-.39,.12],[0,.12],[-.15,.78],[.4,-.14],[0,-.14]]:
          mark.bossType?[[-.5,-.35],[-.22,-.08],[0,-.53],[.22,-.08],[.5,-.35],[.35,.35],[-.35,.35]]:
          [[0,-.8],[.08,-.13],[.28,-.38],[.4,.2],[0,.7],[-.4,.2],[-.23,-.33],[-.13,-.04]];
        for(const [x,y] of path)ctx.lineTo(x,y);
        ctx.closePath();ctx.fill();ctx.restore();
      }});
    }
  }
  trialCompass(ctx,hero,goal,w,h){
    const g=this.g,mode=g.stage.trial,dx=goal.x-hero.x,dy=(goal.y-hero.y)/1.95;
    const angle=Math.atan2(dy,dx)-this.yaw,dist=Math.hypot(dx,dy);
    const name=mode==='seals'?(dist<=goal.radius?(g.mobs[0].cast?'快離開雷印':'原地引雷'):'雷印'):mode==='relay'?(g.trial.score===4?'起點':'烽臺') :goal.name;
    const arrow=Math.cos(angle)>.94?'↑':Math.cos(angle)<-.94?'↓':Math.sin(angle)>0?'→':'←';
    ctx.save();ctx.translate(w/2,Math.max(48,h*.135));
    ctx.fillStyle='#102824eb';ctx.strokeStyle=ctx.fillStyle;
    ctx.beginPath();ctx.roundRect(-86,-13,172,26,13);ctx.fill();
    ctx.fillStyle=mode==='seals'?'#9dfff3':'#ffdb87';ctx.font='bold 14px sans-serif';ctx.textAlign='center';
    ctx.fillText(arrow+'  '+name+'  ·  '+Math.round(dist)+' m',0,5);
    ctx.restore();
  }
  drawParry(ctx,w,h){
    const g=this.g,p=g.parry,result=g.parryResult;
    if(!p&&!(result?.until>g.elapsed))return;
    ctx.save();ctx.translate(w/2,h*.48);
    ctx.textAlign='center';ctx.textBaseline='middle';
    if(!p){
      const fade=Math.min(1,(result.until-g.elapsed)*4);
      ctx.globalAlpha=fade;ctx.translate(0,-h*.18-8*(1-fade));
      ctx.fillStyle=result.success?'#103832ef':'#62271eed';
      ctx.beginPath();ctx.roundRect(-74,-18,148,36,18);ctx.fill();
      ctx.strokeStyle=ctx.fillStyle=result.success?'#ffde8c':'#ffcbad';ctx.stroke();
      ctx.font='bold 18px sans-serif';ctx.fillText(result.text,0,1);
      ctx.restore();return;
    }
    const left=g.parryTime(p.foe),open=left<=p.window;
    const ink=p.ready?'#9af3dd':open?'#ffda79':'#d2e6ec';
    const r=Math.min(h*.255,w*.21,168),tau=Math.PI*2;
    const arc=(radius,start,end,color,width)=>{
      ctx.beginPath();ctx.arc(0,0,radius,start,end);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    };
    const shade=ctx.createRadialGradient(0,0,0,0,0,r);
    shade.addColorStop(0,'#091e1bbc');shade.addColorStop(.66,'#102c29d9');shade.addColorStop(1,'#0b201ff5');
    ctx.fillStyle=shade;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
    arc(r,0,tau,'#cdb681',1.5);arc(r*.9,0,tau,'#ebdaa648',1);
    for(let i=0;i<48;i++){
      ctx.rotate(tau/48);ctx.fillStyle=i%4?'#cfcdab80':'#eddba8';
      ctx.fillRect(-.75,-r+3,1.5,r*(i%4?.025:.055));
    }
    // Gold indicates the valid gesture window.
    const progress=Math.min(1,left/p.left);
    arc(r+5,-Math.PI/2,tau*progress-Math.PI/2,ink,4);
    for(const [d,a] of [['left',-Math.PI/2],['up',0],['right',Math.PI/2]]){
      const selected=d===p.direction;
      ctx.save();ctx.rotate(a);
      const color=selected?ink:'#bed7cc52';
      arc(r*.855,-2.05,-1.09,color,selected?5:2);
      ctx.translate(0,-r*.68);ctx.scale(r/100,r/100);
      ctx.beginPath();ctx.moveTo(-13,6);ctx.lineTo(0,-7);ctx.lineTo(13,6);
      ctx.lineWidth=selected?5:3;ctx.strokeStyle=color;ctx.stroke();ctx.restore();
    }
    const dir={left:'左',right:'右',up:'上'}[p.direction];
    ctx.fillStyle='#ffedcc';ctx.font='600 '+Math.max(12,r*.135)+'px sans-serif';
    ctx.fillText(p.name,0,-r*.26);
    ctx.fillStyle=ink;ctx.font='bold '+r*.235+'px sans-serif';
    ctx.fillText(p.ready?'已迎招':open?'向'+dir+'滑':'等金圈',0,r*.04);
    ctx.font='600 '+Math.max(11,r*.125)+'px sans-serif';
    ctx.fillText(p.ready?'等待命中':open?'現在接招':'準備向'+dir+'滑',0,r*.34);
    ctx.beginPath();ctx.moveTo(0,r*.57);ctx.lineTo(5,r*.63);ctx.lineTo(0,r*.69);ctx.lineTo(-5,r*.63);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  followDistance(hero,dx,dy,desired){
    const clear=d=>{
      const end={x:hero.x+dx*d,y:hero.y+dy*d};
      return end.x>=0 && end.x<=100 && end.y>=0 && end.y<=100 && this.g.lineOfSight(hero,end);
    };
    if(clear(desired))return desired;
    let near=0,far=desired;
    for(let i=0;i<8;i++){
      const mid=(near+far)/2;
      if(clear(mid))near=mid;else far=mid;
    }
    return Math.max(0,near-.2);
  }
  sky(ctx,w,h,H,yaw,stage){
    const sky=ctx.createLinearGradient(0,0,0,Math.max(1,H));
    const skyTints=[['#8daeb7','#e5dfc8'],['#718994','#cdd7d0'],['#ae9a81','#f2dbab'],['#779b9a','#d9dfbb'],['#797f9c','#d5cbd7'],['#839590','#d9d6b7'],['#8aadb4','#f0e0ba'],['#839e9b','#dae1c0'],['#939da6','#e7d7bb']];
    sky.addColorStop(0,skyTints[stage===9?5:stage][0]);sky.addColorStop(1,skyTints[stage===9?5:stage][1]);ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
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
  ground(ctx,camera,w,h,H,eye){
    const key=[w,h,camera.x.toFixed(2),camera.y.toFixed(2),this.yaw.toFixed(3),H.toFixed(1),eye.toFixed(2),this.g.stageIndex].join(':');
    if(key!==this.groundKey) {
      this.groundKey=key;
      const canvas=this.groundCanvas ||= document.createElement('canvas');
      const scale=Math.min(.5,480/w),width=Math.ceil(w*scale),height=Math.max(1,Math.ceil((h-Math.max(0,H))*scale));
      if(canvas.width!==width||canvas.height!==height||!this.groundPixels){
        canvas.width=width;canvas.height=height;
        this.groundPixels=canvas.getContext('2d').createImageData(width,height);
      }
      if(!this.grassTexture){
        const tex=this.grassTexture=new Int8Array(256*256);
        for(let y=0;y<256;y++)for(let x=0;x<256;x++){
          const grain=Math.sin(x*127.1+y*311.7)*43758.5453;
          tex[y*256+x]=Math.round((grain-Math.floor(grain)-.5)*13+8*Math.sin(x*Math.PI/32+Math.cos(y*Math.PI/48))*Math.cos(y*Math.PI/32));
        }
      }
      const pixels=this.groundPixels,data=pixels.data,surface=canvas.getContext('2d');
      const c=Math.cos(this.yaw),s=Math.sin(this.yaw),base=this.g.stage.plain?[[143,162,98],[178,156,92],[123,148,129]][this.g.stage.theme]:this.g.stageIndex===1?[126,142,120]:this.g.stageIndex===2?[169,153,96]:[148,161,108];
      const arena=!this.g.world;
      for(let y=0;y<height;y++) {
        const z=eye*this.f/Math.max(1,Math.max(0,H)+y/scale-H);
        const fog=Math.min(.9,z/150),light=1-fog,contrast=Math.max(.12,1-z/100)*light;
        const span=z/this.f,dx=-span*s/scale,dy=span*c*1.95/scale;
        let wx=camera.x+z*c+w*.5*span*s,wy=camera.y+(z*s-w*.5*span*c)*1.95;
        const r=base[0]*light+170*fog,g=base[1]*light+180*fog,b=base[2]*light+153*fog;
        for(let x=0;x<width;x++,wx+=dx,wy+=dy){
          const shade=this.grassTexture[((Math.floor(wy*8)&255)<<8)+(Math.floor(wx*8)&255)]*contrast;
          const wear=arena?Math.max(0,Math.min(1,1.25-Math.abs(wy-54+(wx-38)*.22)*.11-Math.abs(wx-50)*.019))*light:0;
          const i=(y*width+x)*4;
          data[i]=r+shade+27*wear;data[i+1]=g+shade+8*wear;data[i+2]=b+shade-8*wear;data[i+3]=255;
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
  provinceFloor(stage){
    for(const [kind,x,y,rx,ry] of stage.zones){
      const points=[];
      for(let i=0;i<32;i++){
        const a=i*Math.PI/16;points.push([x+Math.cos(a)*rx,y+Math.sin(a)*ry,.02]);
      }
      this.poly(points,MarchGame.ground[kind][0],'#ffe8a455');
      for(let i=0;i<34;i++){
        const a=i*2.4,r=Math.sqrt((i+1)/36),px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
        const high=kind==='reed'||kind==='wheat';
        this.poly([[px-.12,py,.04],[px+.13,py+.21,.04],[px+(high?.08:.6),py+.12,high?.54:.04]],i%2?'#fff3bb85':'#4c49384d');
      }
    }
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
      for(let j=0;j<20;j++){
        const t=(j+.5)/20,u=x+(a-x)*t,v=y+(b-y)*t+Math.sin(j*32.13+i)*2.25;
        P([[u-.2,v,.052],[u+.07,v-.12,.052],[u+.3,v+.03,.052],[u+.01,v+.12,.052]],j%3?'#88795762':'#ead3a67d');
      }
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
  landmarks(){
    // World-space landmarks sit beside the routes and share the actor depth queue.
    const stage=this.g.stage.theme??this.g.stageIndex,P=this.poly;
    const post=(x,y,h)=>this.cuboid(x,y,0,.13,.21,h,'#78674b');
    const palette=['#69776b','#59777c','#99594a','#65806c','#81738c','#78674f','#ae8861','#6b8465','#8b6a51'];
    const flag=(x,y,h)=>{
      post(x,y,h);const wave=Math.sin(this.g.elapsed*2+x)*.16;
      P([[x,y,h-.16],[x+.17,y+1.5,h-.18],[x+wave,y+2.4,h-.35],[x+.12,y+1.92,h-.62],[x+wave,y+2.26,h-.88],[x,y,h-.79]],palette[stage===9?5:stage],'#d4bc8a');
      P([[x-.01,y+.23,h-.22],[x+.04,y+.43,h-.22],[x+.04,y+.43,h-.74],[x-.01,y+.23,h-.74]],'#e4cb96');
    };
    const tent=(x,y)=>{
      for(const side of [-1,1]){
        P([[x-2,y+side*2.7,0],[x+2,y+side*2.7,0],[x+2,y,2.6],[x-2,y,2.6]],side<0?'#a68f67':'#d9c8a0','#776a4e');
        for(const dx of [-1.65,0,1.65]){
          P([[x+dx,y+side*2.69,.045],[x+dx+.045,y+side*2.69,.045],[x+dx+.045,y,2.61],[x+dx,y,2.61]],'#8b765a');
        }
        P([[x-1.99,y+side*2.6,.11],[x+1.99,y+side*2.6,.11],[x+1.99,y+side*2.51,.2],[x-1.99,y+side*2.51,.2]],'#a27852');
        P([[x-2.01,y,2.58],[x-2.01,y+side*.68,.06],[x-2.01,y+side*2.65,.02]],side<0?'#baa57e':'#d6bf96','#897959');
      }
    };
    const target=(x,y)=>{
      post(x,y,1.6);for(const [r,color] of [[.73,'#716043'],[.66,'#d6c08c'],[.50,'#a28156'],[.43,'#dac591'],[.27,'#a35c46'],[.15,'#ead6a3']]){
        const face=x-(.74-r)*.03;P(Array.from({length:20},(_,i)=>{const a=i*Math.PI/10;return [face,y+Math.cos(a)*r*1.95,1.42+Math.sin(a)*r];}),color);
      }
    };
    const fence=(x,y,count)=>{
      for(let i=0;i<=count;i++){post(x+i*2.2,y,1.05);if(i<count)for(const z of [.38,.82])P([[x+i*2.2,y,z],[x+(i+1)*2.2,y,z],[x+(i+1)*2.2,y,z+.13],[x+i*2.2,y,z+.13]],'#937c59','#6d6048');}
    };
    if(stage===6){tent(53,34);tent(57,39);target(51,70);target(54,75);fence(40,76,4);flag(50,39,3.5);}
    if(stage===7||stage===3){target(59,36);target(63,31);fence(48,32,4);flag(56,69,3.2);if(stage===7)tent(55,77);}
    if(stage===8||stage===5||stage===9){fence(49,35,5);fence(57,74,4);flag(50,38,3.3);flag(63,68,3.8);tent(70,81);}
    if(stage===4){for(let i=0;i<8;i++){const a=i*Math.PI/4,x=60+14*Math.cos(a),y=50+27*Math.sin(a),h=2.7+i%3*.55;this.cuboid(x,y,0,.74,1.1,h,'#818581');P([[x-.02,y+.55,h-.55],[x-.02,y+.86,h-.95],[x-.02,y+.55,h-1.4],[x-.02,y+.24,h-.95]],'#cfc0df');}}
    if(this.g.stage.terrain==='山隘'||this.g.stage.terrain==='王都外城'){
      const capital=this.g.stage.terrain==='王都外城';
      const x=capital?100:52;
      for(const y of (capital?[14,33,65,84]:[37,67])){
        this.cuboid(x,y,0,3,4,6.4,'#72675c');
        this.cuboid(x-.4,y-.5,6.4,3.8,5,.6,'#9e8d74');
        flag(x+1,y+2,9.4);
      }
      if(capital){
        for(const y of [15,66])this.cuboid(101,y,0,2,18,4.4,'#8a7964');
        this.cuboid(100,37,0,3,28,6.6,'#847269');
        for(const [y,h] of [[39,10],[45,14],[51,18],[57,14],[63,10]]){
          this.cuboid(104,y-2,0,5,5,h,'#796965');
          for(const side of [-1,1])P([[103,y,h+4],[103,y+side*3.8,h],[109,y+side*3.8,h],[109,y,h+4]],'#863b33');
          P([[103,y-3.8,h],[103,y+3.8,h],[103,y,h+4]],'#a04836','#ffcc73');
          flag(105,y,h+6);
        }
      }
    }
    if(this.g.stage.plain){tent(8,12);tent(91,86);flag(90,14,4);flag(8,83,4);return;}
    if(stage<3){flag(43,49,3.8);flag(62,62,3.6);fence(29,43,4);if(stage===0)tent(37,33);if(stage===1)fence(61,67,4);if(stage===2){flag(71,57,4.8);flag(72,32,4.8);}}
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
    if(o.footman&&!this.requiresLock){
      const hero=this.g.units[this.g.captain],gap=Math.hypot(o.x-hero.x,(o.y-hero.y)/1.95);
      if(gap<3.6||p.z<3.4){
        const opacity=Math.min(1,(gap-2.8)/.8,(p.z-2.8)/.6);
        if(opacity<.15)return;
        ctx.save();ctx.globalAlpha=opacity;this.drawSprite(o,p,ctx);ctx.restore();return;
      }
    }
    this.drawSprite(o,p,ctx);
  }
  drawSprite(o,p,ctx){
    if(o.player || o.general || o.bossType || o.rival || o.ally && !o.footman){
      if(o.general&&p.z>=16&&!o.rush&&!o.windup&&this.g.elapsed-(o.swing??-1)>.45){
        this.distantGeneral(o,p,ctx);
      }else if(o.opacity!==0)FieldFigures.draw(this,o,p,ctx);
      if(!o.general)this.actorLabel(o,p,ctx);
      return;
    }
    const s=Math.min(this.f/p.z,700);
    if(o.kind==='tree'&&p.z>=40){
      // Distant trees have no seed-dependent highlights, just two silhouettes per height.
      const palette=this.g.stageIndex===2?'autumn':'green';
      const round=o.seed%3!==0&&this.g.stageIndex!==1;
      const key=palette+(round?'round':'pine')+o.height;
      const cache=this.treeParts ||= new Map();
      let tree=cache.get(key);
      if(!tree){
        const canvas=document.createElement('canvas'),scale=24;
        canvas.width=4*scale;canvas.height=Math.ceil((o.height+1.5)*scale);
        const ink=canvas.getContext('2d');
        ink.setTransform(scale,0,0,scale,scale*2,scale*(o.height+1));
        ink.lineJoin='round';ink.lineCap='round';
        this.paintTree(o,ink,false);
        tree={canvas,height:canvas.height/scale};
        cache.set(key,tree);
      }
      ctx.drawImage(tree.canvas,p.x-2*s,p.y-(o.height+1)*s,4*s,tree.height*s);
      return;
    }
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.lineJoin='round';ctx.lineCap='round';
    if(o.kind==='tree')this.paintTree(o,ctx,true);
    else if(o.kind==='rock'){
      ctx.fillStyle='#696f5d';ctx.beginPath();ctx.moveTo(-.7,0);ctx.lineTo(-.5,-.6);ctx.lineTo(0,-.8);ctx.lineTo(.7,-.45);ctx.lineTo(.9,0);ctx.closePath();ctx.fill();
      ctx.fillStyle='#a5a58b';ctx.beginPath();ctx.moveTo(-.5,-.6);ctx.lineTo(0,-.8);ctx.lineTo(.5,-.42);ctx.lineTo(-.2,-.3);ctx.closePath();ctx.fill();
    }else this.drawTroop(o,s,ctx);
    ctx.restore();
    if(o.kind!=='tree'&&o.kind!=='rock')this.actorLabel(o,p,ctx);
  }
  distantGeneral(o,p,ctx){
    // Reuse a distant rider's pose, never its position, label or attack timing.
    const pose=this.generalPose ||= {canvas:document.createElement('canvas'),t:-1};
    const scale=48,angle=(o.heading??this.g.yaw)-this.yaw;
    const side=(p.x-this.w/2)/this.f,up=(p.y-this.horizon)/this.f;
    if(pose.action!==o.action||pose.id!==o.id||this.g.elapsed<pose.t||
       this.g.elapsed-pose.t>=(o.action==='march' ? .05 : .15)||Math.abs(angle-pose.angle)>.06||
       Math.abs(side-pose.side)>.06||Math.abs(up-pose.up)>.04){
      const c=pose.canvas;
      if(c.width!==scale*10){c.width=scale*10;c.height=scale*7;}
      const ink=c.getContext('2d');
      ink.clearRect(0,0,c.width,c.height);ink.save();
      const k=scale*p.z/this.f;
      ink.setTransform(k,0,0,k,scale*5-p.x*k,scale*5-p.y*k);
      FieldFigures.draw(this,o,p,ink);ink.restore();
      Object.assign(pose,{action:o.action,id:o.id,t:this.g.elapsed,angle,side,up});
    }
    const s=this.f/p.z;
    ctx.drawImage(pose.canvas,p.x-5*s,p.y-5*s,10*s,7*s);
  }
  paintTree(o,ctx,close){
    ctx.fillStyle='#263e312c';ctx.beginPath();ctx.ellipse(.4,0,1.5,.35,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#74634a';ctx.fillRect(-.12,-o.height,.25,o.height);
    const colors=this.g.stageIndex===2?['#8e6837','#aa813e','#c29b4f']:['#385d47','#476d50','#5c7c55'];
    if(o.seed%3!==0 && this.g.stageIndex!==1) {
      ctx.strokeStyle='#66563d';ctx.lineWidth=.12;
      for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(0,-1.6-j*.6);ctx.lineTo((j%2?1:-1)*.7,-2.7-j*.55);ctx.stroke();}
      for(let j=0;j<13;j++) {
        const a=j*2.4,r=.7+(j%3)*.15;
        ctx.fillStyle=colors[j%3];ctx.beginPath();ctx.ellipse(Math.cos(a)*r,-o.height+.7+Math.sin(a)*r*.9,.75,.65,a*.2,0,Math.PI*2);ctx.fill();
      }
      if(close){for(let j=0;j<18;j++){const a=j*2.399+o.seed,r=.26+(j%6)*.19;
        ctx.fillStyle=j%3===0?'#c4ce872c':'#294d382b';ctx.beginPath();ctx.ellipse(Math.cos(a)*r,-o.height+.6+Math.sin(a)*r*.75,.22,.13,a,0,Math.PI*2);ctx.fill();}}
      return;
    }
    for(let j=0;j<5;j++) {
      ctx.fillStyle=colors[j%3];ctx.beginPath();const y=-o.height+j*.57,span=.4+j*.26;
      ctx.moveTo(-span,y+.9);ctx.lineTo(.05,y-.4);ctx.lineTo(span+.15,y+.9);ctx.quadraticCurveTo(0,y+.7,-span,y+.9);ctx.fill();
    }
  }
  drawTroop(o,s,ctx){
    const mounted=o.kind==='knight';
    if(mounted){
      const trot=Math.sin(this.g.elapsed*10+(o.id||0))*.15;
      ctx.fillStyle='#897a5b';ctx.beginPath();ctx.ellipse(0,-.66,.84,.43,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#66583f';ctx.lineWidth=.13;
      for(const [x,sign] of [[-.6,1],[-.3,-1],[.35,1],[.62,-1]]){ctx.beginPath();ctx.moveTo(x,-.5);ctx.lineTo(x+trot*sign,-.04);ctx.stroke();}
      ctx.fillStyle='#9d8e70';ctx.beginPath();ctx.moveTo(.45,-.6);ctx.lineTo(.7,-1.45);ctx.lineTo(1,-1.45);ctx.lineTo(1.12,-1.15);ctx.lineTo(.75,-.95);ctx.closePath();ctx.fill();
      ctx.fillStyle='#39443a';ctx.beginPath();ctx.arc(.94,-1.33,.035,0,Math.PI*2);ctx.fill();
      ctx.translate(-.08,-.83);
    }
    ctx.fillStyle='#21372b35';ctx.beginPath();ctx.ellipse(0,0,.52,.14,0,0,Math.PI*2);ctx.fill();
    const moving=['march','charge','commanding','retreat','strafe','dodge'].includes(o.action);
    const step=moving?Math.sin(this.g.elapsed*9+(o.id||0))*.2:0;
    const swing=Math.max(0,1-(this.g.elapsed-(o.swing??-10))/.38);
    const ready=o.action==='windup'||!!o.aimSpot;
    const incoming=o.windup?.direction;
    const lean=incoming==='left'?-1:incoming==='right'?1:0;
    const dodge=o.action==='dodge' && o.dodgeLeft>0;
    ctx.translate(dodge?.18:0,dodge?.45:moving?Math.abs(step)*-.12:0);
    ctx.rotate(dodge?-.65:o.action==='retreat'?-.08:lean*.08+Math.sin(this.g.elapsed*3+(o.id||0))*.018);
    const flinch=Math.max(0,1-(this.g.elapsed-(o.hurtAt??-10))/.21);
    if(flinch&&!this.reduceMotion){ctx.translate(.06*flinch,-.035*flinch);ctx.rotate(.075*flinch);}
    // Keep close-ups and active swings fully vector drawn. At a distance only the
    // legs change with the gait. Body lean, flinch, shadows and HP remain per unit.
    if(s<=100&&!mounted&&(!swing||o.kind==='ranger')&&(o.kind==='guard'||o.kind==='spearman'||o.kind==='ranger')){
      const stride=Math.round(step*40);
      const legs='legs:'+(o.kind==='ranger'?'leather':'steel')+stride;
      const body=(o.ally?'ally:':'enemy:')+o.kind+':'+(incoming||(ready?'ready':'idle'));
      this.drawTroopPart(ctx,legs,true,o,stride/40);
      this.drawTroopPart(ctx,body,false,o,0);
    }else this.paintTroop(ctx,o,step,swing,'all');
  }
  drawTroopPart(ctx,key,legs,o,step){
    const cache=this.troopParts ||= new Map();
    let part=cache.get(key);
    if(!part){
      const canvas=document.createElement('canvas'),scale=112;
      // Bound the cached image to the pose, including raised weapons.
      const raised=o.windup||o.action==='windup'||o.aimSpot;
      const bounds=legs?[-.55,-.86,1.1,.98]:o.kind==='ranger'?[-.95,-2,1.55,1.55]:
        o.kind==='spearman'?(raised?[-2,-3.8,4.3,3.35]:[-.65,-2.8,1.3,2.35]):
        raised?[-1.25,-2.85,2.8,2.4]:[-.65,-2,1.3,1.55];
      const [x,y,width,height]=bounds;
      canvas.width=Math.ceil(width*scale);
      canvas.height=Math.ceil(height*scale);
      const ink=canvas.getContext('2d');
      ink.setTransform(scale,0,0,scale,-x*scale,-y*scale);
      ink.lineJoin='round';ink.lineCap='round';
      this.paintTroop(ink,o,step,0,legs?'legs':'body');
      part={canvas,x,y,w:canvas.width/scale,h:canvas.height/scale};
      cache.set(key,part);
    }
    ctx.drawImage(part.canvas,part.x,part.y,part.w,part.h);
  }
  paintTroop(ctx,o,step,swing,part){
    const ally=o.ally,robe=['mage','warden','storm'].includes(o.kind),guard=['guard','knight','spearman'].includes(o.kind);
    const pole=o.kind==='knight'||o.kind==='spearman',ready=o.action==='windup'||!!o.aimSpot;
    const incoming=o.windup?.direction,lean=incoming==='left'?-1:incoming==='right'?1:0;
    const shape=(d,fill,stroke,width=.014)=>{
      const paths=this.figurePaths ||= new Map();
      let path=paths.get(d);if(!path){path=new Path2D(d);paths.set(d,path);}
      if(fill){ctx.fillStyle=fill;ctx.fill(path);}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(path);}
    };
    const steel=ctx.createLinearGradient(-.26,-1.4,.26,-.8);
    steel.addColorStop(0,'#c6ccbd');steel.addColorStop(.42,'#8f9e9b');steel.addColorStop(1,'#566563');
    const segment=(a,b,r1,r2,fill)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1,nx=-dy/n,ny=dx/n;
      ctx.beginPath();ctx.moveTo(a[0]+nx*r1,a[1]+ny*r1);ctx.lineTo(b[0]+nx*r2,b[1]+ny*r2);
      ctx.lineTo(b[0]-nx*r2,b[1]-ny*r2);ctx.lineTo(a[0]-nx*r1,a[1]-ny*r1);ctx.closePath();
      ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=.012;ctx.strokeStyle='#453e35';ctx.stroke();
    };
    if(part!=='body')for(const dir of [-1,1]){
      const knee=[dir*(.145+step*.39),-.34+dir*step*.13],foot=[dir*(.16+step*.76),-.09-Math.max(0,dir*step)*.37];
      segment([dir*.13,-.74],knee,.115,.087,dir<0?'#52473e':'#6a5a4d');
      segment(knee,foot,.09,.062,guard?steel:'#755941');
      ctx.save();ctx.translate(...foot);ctx.scale(dir,1);
      shape('M-.069 -.065 L.063 -.056 .085 -.012 Q.17 .006 .165 .06 L-.085 .066Z','#534234','#43392e');
      shape('M-.073 .044 L.158 .041 .165 .063 -.084 .072Z','#39372e');
      shape('M-.07 -.14 L.069 -.126 .065 -.102 -.068 -.115Z','#997950');ctx.restore();
    }
    if(part==='legs')return;
    const limb=(a,b,c,color,width)=>{
      segment(a,b,.096,.075,color);segment(b,c,.077,.053,guard?steel:'#846445');
      ctx.save();ctx.translate(...c);ctx.rotate(c[1]<b[1]?-.25:.25);
      shape('M-.049 -.04 Q-.085 -.025 -.077 .012 L-.05 .061 Q-.025 .086 .037 .065 L.065 .035 .058 -.039Z','#c69c73','#75583e');
      shape('M-.055 -.026 Q-.076 -.067 -.043 -.067 L.003 -.032 -.013 -.005Z','#d6ac81','#886344',.009);
      shape('M.014 .01 L.045 .001 M.011 .033 L.05 .019 M.006 .053 L.037 .041',null,'#936e4e',.008);ctx.restore();
    };
    const coat=ctx.createLinearGradient(-.4,0,.4,0);
    coat.addColorStop(0,ally?'#294d45':'#673b38');coat.addColorStop(.5,ally?'#678776':'#b17157');coat.addColorStop(1,ally?'#385e50':'#7a433b');ctx.fillStyle=coat;
    ctx.beginPath();ctx.moveTo(-.29,-1.35);ctx.lineTo(.29,-1.35);ctx.lineTo(robe?.43:.3,robe?-.12:-.55);ctx.lineTo(robe?-.43:-.3,robe?-.12:-.55);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#ceb77e';ctx.lineWidth=.035;ctx.beginPath();ctx.moveTo(0,-1.3);ctx.lineTo(0,-.6);ctx.moveTo(-.27,-.65);ctx.lineTo(.27,-.65);ctx.stroke();
    if(guard){
      shape('M-.245 -1.33 Q0 -1.42 .24 -1.31 L.205 -1.055 0 -.958 -.205 -1.052Z',steel,'#52605b');
      for(let n=0;n<3;n++){ctx.save();ctx.translate(0,n*.065);shape('M-.205 -1.07 Q0 -.974 .205 -1.07 L.198 -1.009 Q0 -.927 -.197 -1.01Z',steel,'#65706a',.009);ctx.restore();}
      shape('M-.18 -1.32 L-.11 -1.34 .17 -1.00 .13 -.975Z','#755a42','#594838',.009);
    }else if(!robe){
      shape('M-.21 -1.33 L-.12 -1.37 .21 -.85 .16 -.81Z','#66513e','#493c30');
      shape('M-.11 -1.19 L-.022 -1.23 .015 -1.15 -.066 -1.108Z','#c7ab73');
    }else shape('M-.25 -1.32 L0 -1.15 .25 -1.32 .19 -1.06 0 -.95 -.2 -1.08Z','#686079','#c3b297');
    shape('M-.28 -.832 Q0 -.79 .28 -.832 L.28 -.75 Q0 -.704 -.29 -.75Z','#594937','#483c2e');
    shape('M-.047 -.819 L.05 -.817 .05 -.738 -.048 -.738Z','#bd9e69');
    shape('M-.1 -1.53 L.105 -1.52 .095 -1.32 Q0 -1.27 -.105 -1.33Z','#ae805e');
    ctx.save();ctx.translate(0,-1.57);ctx.scale(.0104,.0104);
    shape('M-15 -9 Q-17 -21 0 -23 Q17 -23 16 -8 L16 4 Q15 15 5 21 L-3 21 Q-14 17 -16 6Z','#d1a47d','#745a47',1);
    shape('M-15 -7 L-10 -5 -10 8 -5 16 4 20 -4 21 -13 15 -16 6Z','#b48766');
    shape('M-12 -5 Q-7 -8 -3 -5 M3 -5 Q8 -8 13 -5',null,'#624f40',1.65);
    shape('M-12 -2 Q-8 -4 -3 -2 Q-7 .6 -11 0Z M4 -2 Q8 -4 12 -2 Q9 .4 5 .1Z','#e7d5b9');
    shape('M-8 -2 L-7 -.6 M7 -2 L8 -.7',null,'#312f2b',2.3);
    shape('M.5 -3 L-1 5 Q0 7 4 6 M-6 12 Q0 10 6 11 M-2 15 L3 15',null,'#87664f',1.25);
    if(guard){
      shape('M-20 -8 Q-20 -29 -2 -32 Q17 -32 20 -13 L21 -8 Q3 -14 -20 -6Z','#9eaead','#53615e',1.4);
      shape('M-21 -9 Q1 -15 21 -10 L22 -6 Q-1 -10 -21 -4Z','#b8bca7','#59635d',1);
      shape('M-18 -6 L-14 -6 -12 10 -16 14 -20 5Z M15 -7 L19 -6 19 6 15 12 13 5Z','#899792','#55635e',1);
      shape('M-3 -28 Q1 -30 3 -14 M-11 -24 L-14 -18',null,'#dce0cd',1.6);
    }else{
      shape('M-20 10 Q-26 -7 -17 -22 L-5 -33 Q13 -32 22 -13 L19 12 14 16 14 -4 7 -12 Q-3 -16 -11 -8 L-14 9 -12 16Z',robe?'#656078':'#4f604a','#39463d',1.5);
      shape('M-16 -11 Q-7 -23 5 -19 M-17 2 L-18 -3',null,robe?'#a49ab0':'#899477',1.5);
    }
    ctx.restore();
    const right=guard&&incoming?[lean*.36+.13,lean?-1.42:-1.81]:guard?[.34+Math.sin(swing*Math.PI)*.4,ready?-1.75:-.95-swing*.5]:robe?[.42,-1.1-(ready?.3:0)]:[.2+(ready?.1:0),ready?-1.45:-1.12];
    const left=guard?[-.39,-1.07]:robe?[-.4,-1.15-(ready?.2:0)]:[-.55,ready?-1.45:-1.12];
    limb([.26,-1.3],[.43,-1.08],right,ally?'#45695b':'#85523f',.14);
    limb([-.26,-1.3],[-.45,-1.12],left,ally?'#537765':'#9b6048',.14);
    for(const side of [-1,1]){ctx.save();ctx.scale(side,1);shape('M.185 -1.315 Q.245 -1.422 .346 -1.336 L.394 -1.23 .307 -1.198 .213 -1.242Z',guard?steel:robe?'#6c657d':'#897651','#595744');ctx.restore();}
    if(guard){
      ctx.save();ctx.translate(...right);ctx.rotate(incoming?lean*1.04:ready?-.9:swing*2.5-.3);
      ctx.fillStyle=pole?'#8c754e':'#c6cbb9';ctx.fillRect(-.035,pole?-1.6:-.78,.07,pole?2:.9);
      if(pole){ctx.fillStyle='#d7ddc7';ctx.beginPath();ctx.moveTo(0,-1.85);ctx.lineTo(-.12,-1.55);ctx.lineTo(.12,-1.55);ctx.closePath();ctx.fill();}
      if(!pole){shape('M-.036 -.76 L0 -.9 .034 -.76 0 -.13Z','#e4e5ce','#87978e',.009);}ctx.fillStyle='#bba06b';ctx.fillRect(-.12,-.06,.24,.05);ctx.restore();
      ctx.fillStyle='#68785f';ctx.strokeStyle='#d3bc83';ctx.lineWidth=.035;ctx.beginPath();ctx.moveTo(left[0]-.18,left[1]-.23);ctx.lineTo(left[0]+.18,left[1]-.23);ctx.lineTo(left[0]+.18,left[1]+.18);ctx.lineTo(left[0],left[1]+.36);ctx.lineTo(left[0]-.18,left[1]+.18);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.save();ctx.translate(...left);shape('M-.15 -.19 L-.096 -.19 .14 .14 .1 .2Z','#a8956c');shape('M0 -.09 L.069 -.003 0 .089 -.065 -.003Z',steel,'#4c5b55');ctx.restore();
    }else if(robe){
      ctx.strokeStyle='#8d7451';ctx.lineWidth=.07;ctx.beginPath();ctx.moveTo(right[0],right[1]+.6);ctx.lineTo(right[0],right[1]-.7);ctx.stroke();
      ctx.fillStyle=ready?'#fff0c2':o.kind==='warden'?'#95db85':o.kind==='storm'?'#99dff2':'#dbcaee';ctx.beginPath();ctx.arc(right[0],right[1]-.75,ready?.16:.12,0,Math.PI*2);ctx.fill();
    }else {
      ctx.strokeStyle='#bca16a';ctx.lineWidth=.045;ctx.beginPath();ctx.moveTo(left[0],left[1]-.47);ctx.quadraticCurveTo(left[0]-.35,left[1],left[0],left[1]+.47);ctx.stroke();
      ctx.strokeStyle='#e4d9b9';ctx.lineWidth=.014;ctx.beginPath();ctx.moveTo(left[0],left[1]-.47);ctx.lineTo(...right);ctx.lineTo(left[0],left[1]+.47);ctx.stroke();
      if(ready){ctx.strokeStyle='#d0b987';ctx.lineWidth=.025;ctx.beginPath();ctx.moveTo(...right);ctx.lineTo(left[0]-.3,left[1]);ctx.stroke();}
    }
  }
  actorLabel(o,p,ctx){
    const ally=o.ally,mounted=o.kind==='knight',s=Math.min(this.f/p.z,700);
    if(o.general){
      const top=Math.max(o.rush?Math.max(53,this.h*.15)+30:52,p.y-s*3.15-24);
      ctx.save();ctx.fillStyle='#511c1bf2';ctx.fillRect(p.x-52,top,104,24);
      ctx.fillStyle='#ffe3a4';ctx.textAlign='center';ctx.font='bold 12px sans-serif';
      ctx.fillText('★ '+o.name+' · '+o.state,p.x,top+14);
      ctx.fillStyle='#e6a853';ctx.fillRect(p.x-50,top+19,100*o.hp/o.maxHp,3);
      ctx.restore();return;
    }
    if(this.g.battle && (o.footman || !ally)){
      if(p.z>20)return;
      const width=Math.min(28,s*.76),y=p.y-s*1.95;
      ctx.fillStyle='#24342e';ctx.fillRect(p.x-width/2,y,width,3);
      ctx.fillStyle=ally?'#8dd5b5':'#e08871';ctx.fillRect(p.x-width/2,y,width*o.hp/o.maxHp,2);return;
    }
    if(o.player || p.z>40 && !ally)return;
    const width=o.bossType?98:Math.max(28,Math.min(62,s)),top=p.y-s*(mounted?2.95:2.08);
    ctx.fillStyle='#192f28c9';ctx.fillRect(p.x-width/2-3,top-17,width+6,25);ctx.fillStyle=ally?'#d8ebbf':'#edc0a2';ctx.font='600 11px sans-serif';ctx.textAlign='center';
    const crown=this.g.stage.trial==='crown',marked=crown&&this.g.trial.crown===o.id;
    const title=o.cast?MarchGame.bossSkills[o.bossType].name:o.name;
    if(marked)ctx.fillStyle='#ffdc78';
    ctx.fillText(o.bossType?(marked?'♛ ':crown?'護盾 · ':'首領 · ')+title:o.footman?'友軍 · '+o.name:ally?['I','II','III','IV','V'][o.id]+' '+o.name:(o.elite?'精銳 · ':'')+(o.state||'敵軍'),p.x,top-5);ctx.fillStyle='#172b23';ctx.fillRect(p.x-width/2,top+1,width,3);ctx.fillStyle=ally?'#aed08a':marked?'#ffcd5c':'#db8b69';ctx.fillRect(p.x-width/2,top+1,width*o.hp/o.maxHp,3);
  }
  grass(ctx){
    const hero=this.g.units[this.g.captain];ctx.strokeStyle=this.g.stageIndex===2?'#77774580':'#5e784c70';ctx.lineWidth=.8;
    ctx.beginPath();
    for(let i=0;i<180;i++) {
      const cellX=Math.floor(hero.x/2)-7+i%15,cellY=Math.floor(hero.y/4)-6+Math.floor(i/15);
      const seed=Math.sin(cellX*47.3+cellY*13.7)*1783.7,x=cellX*2+(seed-Math.floor(seed))*2,y=cellY*4+(Math.abs(seed*3.7)%1)*4;
      if(x<1||x>99||y<1||y>99||(this.g.world && (this.g.world.water(x,y)||Math.abs(y-55)<4)))continue;
      const p=this.project([x,y,0]);if(p.z<1.4||p.z>22)continue;
      const s=this.f/p.z*.1;ctx.moveTo(p.x-s,p.y);ctx.lineTo(p.x-s*1.5,p.y-s*2);ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+s*.4,p.y-s*2.5);
    }
    ctx.stroke();
  }
  danger(spot,fill='#b941294f',stroke='#f5b46c'){
    const points=[];for(let i=0;i<40;i++){const a=i*Math.PI/20;points.push([spot.x+Math.cos(a)*spot.radius,spot.y+Math.sin(a)*spot.radius*1.95,.07]);}
    this.poly(points,fill,stroke);
  }
  effects(ctx){
    const g=this.g;
    const hero=g.units[g.captain];
    for(const e of g.events.slice(-20)) {
      const age=g.elapsed-e.t;
      if(e.impact && e.amount>0 && age>=0 && age<.46){
        const q=this.project([e.tx,e.ty,e.impact==='stone'?1.65:1.18]);
        if(q.z>.14){
          const radius=Math.min(75,Math.max(12,this.f/q.z*.45)),t=age/.46;
          ctx.save();ctx.translate(q.x,q.y);ctx.globalAlpha=1-t*t;
          const accent=e.impact==='arcane'?'#c8b6fc':e.impact==='stone'?'#ddc6a0':'#ffd28a';
          if(!this.reduceMotion){ctx.strokeStyle=accent;ctx.lineCap='round';ctx.lineWidth=Math.max(1.5,radius*.055)*(1-t*.6);
            for(let i=0;i<8;i++){const a=i*2.4+e.id*1.31,r=radius*(.12+t*(.8+i%3*.23)),dy=t*t*radius*.42;
              ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.68,Math.sin(a)*r*.68+dy);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r+dy);ctx.stroke();}}
          ctx.font='bold '+Math.max(14,Math.min(23,radius*.55))+'px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#43392e';ctx.fillStyle=accent;
          const label=(e.defeated?'擊破  ':'')+'−'+e.amount,y=-radius*(this.reduceMotion?.52:.52+t*.76);
          ctx.strokeText(label,0,y);ctx.fillText(label,0,y);ctx.restore();
        }
      }
      if(e.burstArrow || e.unitId===g.captain&&MarchGame.forms[hero.type] || e.unitId===g.captain&&['guard','ranger','knight','spearman'].includes(hero.type))continue;
      if(age<0||age>.5||(!e.amount && e.kind!=='shot')||!['attack','skill','volley','shot'].includes(e.kind))continue;
      const t=Math.min(1,age/.35),p=this.project([e.x+(e.tx-e.x)*t,e.y+(e.ty-e.y)*t,1.2+Math.sin(t*Math.PI)*.4]);if(p.z<.3)continue;
      const type=g.units[e.unitId]?.type;
      ctx.strokeStyle=e.kind==='skill'?(type==='ranger'?'#ffe6a1':'#d9c3fa'):'#e9d497';ctx.lineWidth=e.kind==='skill'?3:1.5;ctx.beginPath();ctx.moveTo(p.x-5,p.y+3);ctx.lineTo(p.x+5,p.y-3);ctx.stroke();
      if(type==='mage' && e.kind==='attack'){ctx.fillStyle='#d2c3eb';ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();}
    }
  }
  teamCompass(ctx,hero,w,h){
    for(const u of this.g.units) {
      if(u===hero||!u.hp)continue;const angle=Math.atan2((u.y-hero.y)/1.95,u.x-hero.x)-this.yaw,a=Math.atan2(Math.sin(angle),Math.cos(angle)),p=this.project([u.x,u.y,2]);
      if(p.z>.5 && p.x>40 && p.x<w-40)continue;const x=a<0?34:w-34,y=h*.43+u.id*74;
      ctx.fillStyle='#24483dde';ctx.beginPath();ctx.arc(x,y,24,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e0deb1';ctx.font='bold 13px sans-serif';ctx.textAlign='center';
      ctx.fillText((a<0?'◀ ':'')+['I','II','III','IV','V'][u.id]+(a>=0?' ▶':''),x,y+4);ctx.font='11px sans-serif';ctx.fillText(Math.round(Math.hypot(u.x-hero.x,(u.y-hero.y)/1.95))+' m',x,y+40);
    }
  }
  minimap(ctx,hero,w,h){
    if(w<700||h<480)return;
    const lesson=document.getElementById('lesson-hud');
    const x=20,y=this.requiresLock&&!lesson.hidden?lesson.offsetTop+lesson.offsetHeight+12:112;
    if(y+120>h-160)return;
    ctx.save();ctx.translate(x,y);ctx.fillStyle='#203b31e8';ctx.fillRect(0,0,146,104);ctx.strokeStyle='#ad9b70';ctx.lineWidth=1;ctx.strokeRect(0,0,146,104);
    const map=o=>[8+o.x*1.3,12+o.y*.77];
    if(this.g.world&&!this.g.stage.plain){
      ctx.strokeStyle='#77aaa4';ctx.lineWidth=7;ctx.beginPath();this.g.world.river.forEach(([yy,xx],i)=>{const p=map({x:xx,y:yy});i?ctx.lineTo(...p):ctx.moveTo(...p);});ctx.stroke();
      ctx.strokeStyle='#d3bd8a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(...map({x:46.5,y:55}));ctx.lineTo(...map({x:59.5,y:55}));ctx.stroke();
    }
    if(this.g.world&&!this.g.stage.plain)for(const yy of [23,82]){const xx=this.g.world.riverX(yy);ctx.strokeStyle='#bbad83';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(...map({x:xx-4,y:yy}));ctx.lineTo(...map({x:xx+4,y:yy}));ctx.stroke();}
    for(const u of [...this.g.units,...this.g.troops].filter(u=>u.hp)){
      const p=map(u);ctx.fillStyle=u===hero?'#f2db95':'#a8dca1';ctx.beginPath();ctx.arc(...p,u===hero?3.5:2.8,0,Math.PI*2);ctx.fill();
      if(u===hero){ctx.strokeStyle='#eed496';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(p[0]+Math.cos(this.yaw)*12,p[1]+Math.sin(this.yaw)*12);ctx.stroke();}
    }
    for(const foe of this.g.enemies())if(foe.hp){ctx.fillStyle='#e89c77';const p=map(foe);ctx.fillRect(p[0]-2,p[1]-2,4,4);}
    if(this.g.arcade)ArcadeView.map(ctx,this.g.arcade,map);
    if(this.g.trial&&!this.g.journey){
      const goal=this.g.trialGoal();
      if(goal){ctx.strokeStyle='#ffdd79';ctx.lineWidth=2;ctx.beginPath();ctx.arc(...map(goal),5,0,Math.PI*2);ctx.stroke();}
    }
    const general=this.g.battle?.general;
    if(general?.hp){const [x,y]=map(general);ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffcf6c';ctx.fillText('★',x,y+5);}
    ctx.fillStyle='#e9ddba';ctx.font='10px sans-serif';ctx.textAlign='left';ctx.fillText('戰場方位 · 觀察敵情',4,118);ctx.restore();
  }
}
