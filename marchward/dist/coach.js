// The demonstrator has its own pose and clock. It cannot press a game key,
// deal damage, award experience or satisfy a lesson for the player.
const TrainingCoach=(()=>{
  const $=id=>document.getElementById(id);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{const p=clamp(x);return p*p*(3-2*p);};
  const gold='#ffdf85',mint='#86ffdb',ink='#12332f';
  function line(c,points,color,width=2){
    c.beginPath();
    for(const p of points)c.lineTo(...p);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function disc(c,x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
  }
  function box(c,x,y,w,h,r,color){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
  }
  function label(c,x,y,name,size,color){
    c.font='bold '+size+'px system-ui,sans-serif';c.fillStyle=color;
    c.textAlign='center';c.textBaseline='middle';c.fillText(name,x,y);
  }
  function chevron(c,x,y,angle,size,color){
    c.save();c.translate(x,y);c.rotate(angle);
    const path=[[-size*.55,-size],[size*.45,0],[-size*.55,size]];
    line(c,path,'#092e32b5',size*.65);line(c,path,color,size*.35);c.restore();
  }
  // The key goes down before the corresponding pose begins.
  function inputIcon(c,action,press,progress,touch,direction){
    const down=press?4:0,col=press?gold:'#e9eee2';
    box(c,207,9,66,94,8,'#0d2b30ee');
    if(touch){
      const move=action==='move'||action==='turn';
      disc(c,240,50,22,'#4b6f65');disc(c,240,50,19,ink);
      if(move){
        const d=press?smooth(progress*2)*18:0;
        disc(c,240+(action==='turn'?d*direction:0),50-(action==='move'?d:0),11,col);
      }else disc(c,240,50,press?14:10,col);
      label(c,240,85,({move:'推動',turn:'滑動',basic:press?'按住':'鬆開',primary:'技能',mobility:'位移'})[action],15,col);
    }else if(action==='basic'||action==='turn'){
      const dx=action==='turn'?20*(progress-.5)*direction:0;
      box(c,222+dx,18,36,52,17,col);box(c,225+dx,21,30,46,14,ink);
      if(action==='basic')box(c,225,21+down,14,21-down,6,col);
      else chevron(c,240+9*direction+dx,44,direction<0?Math.PI:0,7,gold);
      line(c,[[240+dx,19],[240+dx,40]],col,2);
      label(c,240,85,action==='turn'?'轉向':press?'按住':'鬆開',15,col);
    }else{
      const key=action==='move'?'W':action==='primary'?'E':'Shift';
      box(c,213,32,54,52,7,'#558478');box(c,213,27+down,54,48,7,col);
      label(c,240,51+down,key,key==='Shift'?18:29,ink);
    }
  }
  function demonstrate(c,type,action,t,touch,success,direction){
    c.setTransform(2,0,0,2,0,0);c.lineCap='round';c.lineJoin='round';
    const shade=c.createLinearGradient(0,0,0,112);
    shade.addColorStop(0,'#255059');shade.addColorStop(.65,'#628780');shade.addColorStop(.66,'#456964');shade.addColorStop(1,'#193b3d');
    c.fillStyle=shade;c.fillRect(0,0,280,112);
    for(let x=0;x<290;x+=28)line(c,[[x,74],[x*1.5-45,112]],'#cce8c52b',1);
    for(const y of [78,89,105])line(c,[[0,y],[280,y]],'#cce8c52b',1);
    const move=action==='move',turn=action==='turn',skill=action==='primary',dodge=action==='mobility';
    c.save();
    if(turn&&direction<0){c.translate(202,0);c.scale(-1,1);}
    const spec=MarchGame.types[type],kind=spec.mobility.kind,ranged=spec.range>7;
    const charge=skill&&(type==='guard'||type==='knight'),heal=skill&&['warden','crane'].includes(type);
    const time=t-.32,travel=smooth(time/1.26),phase=clamp(time/.84);
    const windup=skill?MarchGame.skillbook[type][0].windup:1.1;
    const strike=time-windup,impact=strike-(charge?.52:ranged?.3:0);
    const hit=!move&&!dodge&&!turn&&!heal&&impact>=0&&impact<.52;
    const recoil=hit?Math.sin(impact/.52*Math.PI):0;
    const target=167+recoil*9;
    const actor={kind:type,heading:1.78};
    let x=ranged?48:105;
    if(move){
      x=32+travel*76;
      if(time>0&&time<1.26)actor.action='march';
      for(let i=0;i<3;i++)chevron(c,70+i*22,92,0,6,i/3<travel?mint:gold);
    }else if(turn){
      x=70;actor.heading=Math.PI*1.21-travel*2;
      chevron(c,114,48,0,11,gold);
    }else if(dodge){
      const back=kind==='backstep';
      x=back?134-92*phase:34+94*(kind==='blink'?smooth((phase-.4)*6):phase);
      if(time>0&&phase<1)actor.evade={kind,age:phase,total:1};
      c.fillStyle='#e863525c';c.beginPath();c.ellipse(back?134:39,89,34,10,0,0,Math.PI*2);c.fill();
      for(let i=0;i<3;i++)line(c,[[x+(back?15:-15),55+i*9],[x+(back?1:-1)*(14+42*Math.sin(phase*Math.PI)),55+i*9]],mint,2);
    }else{
      if(charge){x=35+84*clamp(strike/.52);actor.chargeLeft=strike>0&&strike<.68?1:0;}
      if(time>0&&strike<.58)actor.attackAnimation={age:time,hitAt:windup,duration:windup+.58,struck:strike>=0};
      if(skill&&strike>=0)actor.skillMotion={slot:'primary',start:windup};
    }
    if(!dodge&&!heal){
      line(c,[[target,88],[target,49]],'#663e27',8);
      for(const [r,color] of [[22,'#532e25'],[20,'#ffe4a6'],[15,'#bb503e'],[10,'#fff0c3'],[5,'#bb503e']])disc(c,target,49,r,color);
    }
    const view={w:280,horizon:42,f:type==='knight'?226:MarchGame.forms[type]?255:340,yaw:0,g:{elapsed:time}};
    FieldFigures.draw(view,actor,{x,y:90,z:10},c);
    if(!move&&!turn&&!dodge&&strike>0){
      if(heal&&strike<.9){
        line(c,[[99,23],[99,55]],mint,7);line(c,[[83,39],[115,39]],mint,7);
      }else if(ranged&&!heal&&strike<.3){
        const p=clamp(strike/.3);
        if(skill&&type==='mage')disc(c,167,49*p,10,'#ffad56');
        else if(skill&&type==='storm')line(c,[[73,38],[111,54],[120,35],[166,48]],'#c9faff',5);
        else for(const dy of skill&&type==='ranger'?[-10,0,10]:[0]){
          line(c,[[63+80*p,47+dy],[80+86*p,47+dy]],mint,4);
        }
      }else if(!ranged&&!charge&&strike<.34){
        c.strokeStyle=gold;c.lineWidth=5;c.beginPath();c.arc(x,49,50,-1.1,.85);c.stroke();
      }
    }
    if(hit)for(let i=0;i<9;i++){
      const a=i*2*Math.PI/9,r=12+impact*59;
      line(c,[[target+Math.sin(a)*r,49+Math.cos(a)*r],[target+Math.sin(a)*(r+7),49+Math.cos(a)*(r+7)]],gold,3);
    }
    c.restore();
    inputIcon(c,action,time>0&&time<(move||turn?1.25:skill||dodge?.4:1),travel,touch,direction);
    if(success){
      disc(c,240,55,29,ink);disc(c,240,55,26,mint);
      line(c,[[226,55],[237,65],[255,44]],ink,6);
    }
  }

  function create(game,pilot,chime){
    const panel=$('lesson-hud'),demo=$('coach-demo'),ctx=demo.getContext('2d');
    const hand=$('coach-hand'),hide=$('coach-hide'),door=$('hall-walk');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const slots=Object.fromEntries(Array.from(document.querySelectorAll('.ability-row [data-slot]'),b=>[b.dataset.slot,b]));
    const march=MarchGuide.create(game,pilot,{mark,targetCue,chevron,reduce});
    let enabled=true,active=false,marked=null,action='',start=0,lastFrame=0,idle=0,success=0;
    let moved=false,hit=false,special=false,wasHome=true;
    function mark(el,now,mode='tap',direction=1){
      if(marked!==el){
        marked?.classList.remove('coached');
        marked=el;marked?.classList.add('coached');
      }
      hand.hidden=!el||mode==='ring';
      if(hand.hidden)return;
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height){hand.hidden=true;return;}
      const phase=reduce.matches?.5:(now%1550)/1550;
      let x=r.left+r.width*.5,y=r.top+r.height*.5;
      if(mode==='push')y-=r.height*.32*smooth(phase*1.8);
      if(mode==='pan'){x+=direction*(phase-.5)*r.width*.17;y+=r.height*.18;}
      if(mode==='tap'&&panel.classList.contains('march')&&el.tagName==='BUTTON'){
        x+=r.width*.36;y+=r.height*.29;
        if(x>innerWidth-32)x=r.left+r.width*.16;
      }else if(mode==='tap'&&r.width>r.height*2)x+=r.width*.34;
      if(mode==='hero'){x-=r.width*.26;y+=r.height*.19;}
      const up=y>innerHeight-48||mode==='hero';
      y+=(up?-1:1)*9*(reduce.matches?0:Math.max(0,Math.cos(phase*Math.PI*2)));
      hand.classList.toggle('up',up);
      hand.style.transform='translate('+x+'px,'+y+'px)';
      hand.style.setProperty('--press',phase>.27&&phase<.68?'.85':'1');
    }
    function visible(show){
      if(active===show)return;
      active=show;
      panel.classList.toggle('preview',show);
      demo.hidden=hide.hidden=!show;
      if(!show)mark(null);
    }
    function reset(){
      march.reset();visible(false);mark(null);action='';moved=hit=special=false;
      idle=success=lastFrame=0;
    }
    function toggle(){
      enabled=!enabled;march.hide();
      visible(false);mark(null);idle=0;
    }
    hide.onclick=toggle;
    function prompt(home,blocked,now){
      if(wasHome!==home){reset();wasHome=home;}
      if(blocked||!enabled){visible(false);mark(null);return;}
      if(!home)return;
      if(!$('modern-screen').hidden){
        mark(!game.completedStages.length&&$('transfer').hidden?$('upload'):null,now);
      }else if($('hall-view').hidden)mark(null);
      else if(!door.hidden){
        if(game.completedStages.length)mark(null);
        else if(!$('sync-hero').hidden)mark($('sync-hero'),now);
        else if(door.classList.contains('at-door')){
          if(!$('hall-stick').offsetWidth)mark(door.querySelector('.suggested'),now,'hero');
          else mark($('hall-stick'),now,'push');
        }else mark(null);
      }else mark(!$('quick-goal').hidden?$('home-enter'):null,now);
    }
    // Give a stationary learner time to watch. Never interrupt a swing, a
    // recovery, a cooldown or a new wave. Camera and input stay responsive.
    function waiting(dt){
      if(!enabled||!game.stage.training||game.phase!=='running'||game.paused||game.journey)return false;
      const u=game.units[0],k=game.input;
      const busy=k.forward||k.side||k.attack||k.skill||k.turn||game.tapAttack||game.tapSkill||game.tapEvade||
        u.draw||u.pendingPower!=null||u.attackAnimation||u.evade||u.chargeLeft||u.recovery||u.queuedAction||u.nextAttack>0||
        game.waveRest!=null||!game.mobs.some(m=>m.hp);
      idle=busy?0:idle+dt;
      return idle>.65&&game.defeated===0&&!game.lessonUsed.primary&&!game.lessonUsed.mobility;
    }
    function targetCue(now,u,foe,ready,turn){
      // Leave the crosshair and charge gauge clear until the player releases.
      if(u.draw?.age>.12)return;
      const c=pilot.ctx,w=pilot.canvas.clientWidth,h=pilot.canvas.clientHeight;
      const p=pilot.project([foe.x,foe.y,1.08]),pulse=reduce.matches?0:Math.sin(now*.006);
      const size=Math.max(9,Math.min(19,h*.024));
      c.save();c.setTransform(pilot.canvas.width/w,0,0,pilot.canvas.height/h,0,0);
      c.lineCap=c.lineJoin='round';
      if(turn){
        const sign=turn>0?1:-1;
        for(let i=0;i<2;i++)chevron(c,w/2+sign*(w*.23+(i*1.35+pulse*.4)*size),h*.5,sign>0?0:Math.PI,size,gold);
      }else if(p.z>.2){
        const r=Math.min(h*.11,Math.max(size*1.4,pilot.f*.52/p.z))+pulse*2;
        const color=ready?mint:gold;
        for(const a of [-1,1])for(const b of [-1,1]){
          const pts=[[p.x+a*r*.47,p.y+b*r],[p.x+a*r,p.y+b*r],[p.x+a*r,p.y+b*r*.55]];
          line(c,pts,'#132123bb',5);line(c,pts,color,2.6);
        }
        if(!ready){
          for(let i=1;i<=3;i++){
            const k=i/4,q=pilot.project([u.x+(foe.x-u.x)*k,u.y+(foe.y-u.y)*k,.09]);
            if(q.z>.3&&q.y<h*.88&&q.y>p.y+r)chevron(c,q.x,q.y,-Math.PI/2,size*(1.2-.14*i),i===1+Math.floor(now/260)%3?mint:gold);
          }
        }
      }
      c.restore();
    }
    function draw(now,inField){
      if(enabled&&game.world&&!game.journey&&!game.paused&&
        (game.phase==='command'||game.phase==='running'&&(game.watchArmy||inField&&!pilot.suspended))){
        visible(false);march.draw(now,inField);return;
      }
      march.hide();
      if(!enabled||!game.stage.training||!inField||pilot.suspended||game.paused){
        visible(false);mark(null);return;
      }
      const u=game.units[0],journey=game.journey;
      const foe=journey?journey.exits[0]:game.mobs.find(m=>m.hp&&m===game.target)||game.mobs.find(m=>m.hp);
      const first=game.stageIndex===6;
      const canHit=foe&&!journey&&game.frontEnemies(u,MarchGame.types[u.type].range+1,u.type==='guard'?.72:.94).length>0;
      const needSpecial=!first&&!journey&&!game.lessonUsed[game.stage.requiredAction];
      const justMoved=!moved&&Math.hypot(u.x-38,(u.y-55)/1.95)>1;
      const justHit=!hit&&game.events.some(e=>e.kind==='attack'&&e.amount>0);
      if(!journey&&((first&&(justMoved||justHit))||(!first&&!special&&!needSpecial))){
        success=now+650;chime([523,784],.018,[0,.09]);
      }
      moved||=justMoved;hit||=justHit;special||=!needSpecial;
      let turn=0;
      if(foe){
        const angle=Math.atan2((foe.y-u.y)/1.95,foe.x-u.x)-game.yaw;
        const diff=Math.atan2(Math.sin(angle),Math.cos(angle));
        if(Math.abs(diff)>.35&&!canHit)turn=Math.sign(diff);
        targetCue(now,u,foe,canHit||needSpecial,turn);
      }
      const touch=!pilot.requiresLock;
      if(journey||(!foe&&!needSpecial)){
        visible(false);mark(journey&&touch?$('pilot-pad'):null,now,'push');return;
      }
      const next=needSpecial&&game.stageIndex===8?'mobility':turn?'turn':needSpecial?'primary':
        first&&!moved&&!hit&&!game.defeated&&!u.draw?'move':canHit?'basic':'move';
      if(action!==next){
        action=next;start=now;lastFrame=0;
        demo.dataset.action=action;
      }
      visible(true);
      const title=touch?'×':'H 關閉';
      if(hide.textContent!==title)hide.textContent=title;
      const hint=action==='turn'?(touch?'滑動畫面':'移動滑鼠')+(turn>0?'向右轉':'向左轉'):
        action==='move'?(touch?'向上推搖桿':'按住 W 前進'):
        action==='basic'?(u.draw?.power===1?'鬆開，打出重擊':touch?'長按普攻再鬆開':'長按左鍵再鬆開'):
        action==='primary'?(touch?'點「技能」':'按 E ')+MarchGame.types[u.type].skill:
        (touch?'點「位移」':'按 Shift ')+MarchGame.types[u.type].mobility.short;
      if($('lesson-heading').textContent!==hint)$('lesson-heading').textContent=hint;
      const button=action==='move'?$('pilot-pad'):action==='turn'?pilot.canvas:slots[action];
      if(touch)mark(button,now,action==='move'?'push':action==='turn'?'pan':'tap',turn);
      else mark(slots[action]||null,now,'ring');
      if(lastFrame&&now-lastFrame<1000/24)return;
      lastFrame=now;
      const time=reduce.matches?(action==='move'?1.1:.86):((now-start)/1000)%2.25;
      demonstrate(ctx,u.type,action,time,touch,now<success,turn||1);
    }
    return {reset,prompt,waiting,draw,toggle,select:march.select,enable(){enabled=true;},get enabled(){return enabled;}};
  }
  return {create};
})();
