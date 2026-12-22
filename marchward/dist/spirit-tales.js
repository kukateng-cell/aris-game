// Reuse the articulated field figures for the three scenes of each biography.
function openSpiritTale(game,ui,type){
  const f=MarchGame.forms[type],scene=f.scene;
  const active=!!game.memory(type),owned=game.hall.awakened.includes(type);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  ui.show(`<article class="spirit-tale">
    <header><small>${f.name}　／　${f.hero}</small><h2 id="dialog-title">${f.title}</h2></header>
    <canvas width="1440" height="520" aria-hidden="true"></canvas>
    <p aria-live="polite"></p>
    <footer><button id="tale-prev">上一幕</button><span></span>
      <button id="tale-next" class="primary-button">下一幕 ›</button>
      <button hidden class="primary-button" data-memory>${active?'暫停共鳴':(owned?'恢復共鳴':'喚醒記憶')+' · 普攻 +'+f.bonus}</button>
    </footer></article>`,'legend');
  const dialog=document.getElementById('dialog'),root=dialog.querySelector('.spirit-tale');
  const canvas=root.querySelector('canvas'),c=canvas.getContext('2d');
  const prev=root.querySelector('#tale-prev'),next=root.querySelector('#tale-next'),awaken=root.querySelector('[data-memory]');
  let page=0,start=0,lastFrame=0;
  const tau=Math.PI*2,water=['river','star','rain'].includes(scene);
  const sky={snow:'#93bdd4',lantern:'#995746',river:'#50958d',petal:'#e8a89e',ember:'#be6745',star:'#424d93',rain:'#458998'}[scene];
  function circle(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function poly(color,...coords){
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
    c.closePath();c.fill();
  }
  function house(x,y){
    c.save();c.translate(x,y);
    c.fillStyle='#372f35';c.fillRect(-48,-55,96,55);
    c.fillStyle='#ffcb76';for(const a of [-38,-24,16,30])c.fillRect(a,-40,9,21);
    poly('#172c36',-71,-62,-53,-63,-10,-82,10,-82,53,-63,71,-62,54,-51,-54,-51);
    c.fillStyle='#c78043';c.fillRect(-22,-57,44,10);c.restore();
  }
  function motif(t){
    c.save();c.translate(502+Math.sin(t)*5,187);
    if(scene==='snow'){
      for(let i=0;i<5;i++)for(const s of [-1,1]){
        const x=120-i*24+s*7,y=-47+i*10+s*3;
        circle(x,y,3,'#415578');circle(x-3,y-3,1.7,'#415578');
      }
      poly('#57372a',-16,-39,16,-39,11,-13,22,-9,27,-4,25,1,-14,1);
      c.fillStyle='#ffe3b7';c.fillRect(-19,-43,37,10);c.fillRect(-15,-4,41,4);
    }else if(scene==='lantern'){
      for(let i=0;i<3;i++){
        c.save();c.translate((i-1)*71,-82+Math.sin(t+i)*9+(i===1?36:0));
        c.fillStyle='#342432';c.fillRect(-1,-145,2,180);
        circle(0,0,41,'#ffbb4430');circle(0,0,22,'#d94d2b');circle(0,0,15,'#ffcb67');
        c.fillStyle='#5d2821';for(const y of [-24,19])c.fillRect(-12,y,24,6);
        c.restore();
      }
    }else if(scene==='river'||scene==='star'){
      c.translate(7*Math.sin(t*.75),6+Math.sin(t*2)*2);c.rotate(.045*Math.sin(t*2));
      poly('#142639',-63,-17,-24,-10,39,-11,62,-19,37,0,-41,0);
      poly('#ffe0a8',-4,-84,-4,-16,-46,-26);poly('#d08b52',1,-91,39,-24,1,-16);
      c.fillStyle='#453034';c.fillRect(-4,-92,4,83);
      if(scene==='star'&&page>0)for(let i=0;i<17;i++)circle(i*12-142,17+Math.sin(i*.55+t)*6,2,'#ffe499');
    }else if(scene==='petal'){
      c.translate(15*Math.sin(t),-60+12*Math.cos(t*1.5));c.rotate(-.2+Math.sin(t)*.18);
      c.fillStyle='#f7dfaf';c.fillRect(-39,-22,78,44);
      poly('#bf835c',-39,-22,39,-22,0,12);poly('#fff5ce',-39,-22,39,-22,0,7);
      circle(0,4,7,'#bc4233');
    }else if(scene==='ember'){
      c.translate(0,-58);c.rotate(page===1?.25:t*.5);
      for(let i=0;i<12;i++){
        c.rotate(tau/12);c.fillStyle='#db9343';
        if(page!==1||i!==6)c.fillRect(-7,33,14,20);
      }
      circle(0,0,42,'#ffce83');circle(0,0,32,'#613739');
      for(let i=0;i<4;i++){c.rotate(tau/4);c.fillStyle='#d39150';c.fillRect(-4,0,8,34);}
      circle(0,0,14,'#ffd999');circle(0,0,7,'#352f32');
    }else{
      poly('#b6ded7',-35,-22,35,-22,16,0,-16,0);poly('#366b77',-31,-20,31,-20,19,-14,-19,-14);
      const y=-48-Math.sin(t*2)*12;
      poly('#90f5f9',-11,y,0,y-23,11,y);circle(0,y,11,'#90f5f9');circle(-4,y-3,3,'#fff');
    }
    c.restore();
  }
  function paint(t){
    c.setTransform(2,0,0,2,0,0);
    const glow=page===2?'#ffcc87':sky;
    const grad=c.createLinearGradient(0,0,0,250);
    grad.addColorStop(0,page===2?sky:'#0c1b37');grad.addColorStop(.65,glow);grad.addColorStop(1,'#112437');
    c.fillStyle=grad;c.fillRect(0,0,720,260);
    const moonX=403+page*88;
    for(const [r,color] of [[58,'#ffe5a91a'],[40,'#ffe5a930'],[31,'#ffefc7']])circle(moonX,61+page*6,r,color);
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(0,245);
      for(let j=-1;j<=23;j++){
        const x=j*36-Math.min(t,2.6)*3*(i+1);
        c.lineTo(x,113+i*25+Math.sin(j*2.1+i)*19+Math.sin(j*.6-i)*20);
      }
      c.lineTo(720,260);c.fillStyle=['#17365355','#142e4588','#0f2538bb'][i];c.fill();
    }
    c.fillStyle=scene==='snow'?'#d3e2ee':water?'#315269':'#132635';c.fillRect(0,175,720,85);
    if(water)for(let i=0;i<62;i++){
      c.fillStyle=i%3?'#8ed6e440':'#ffd98277';c.fillRect((i*131)%720+Math.sin(t*2+i)*9,176+i*13%84,7+i%26,1.4);
    }
    if(page===2||scene==='lantern'||scene==='ember')house(page===2?628:96,177);
    if(scene!=='snow')poly('#0e2030',0,188,110,178,274,190,396,224,449,260,0,260);
    motif(t);
    const progress=Math.min(1,t/2.6),x=179+progress*62;
    // The second scene is seen in profile, the last one faces the viewer.
    const turn=[.79,1.14,.43][page];
    const actor={kind:type,heading:Math.PI-(1.35-progress*(1.35-turn))+Math.sin(t*.8)*.11,action:progress<1?'march':'idle'};
    if(page===2)actor.skillMotion={start:2.65,slot:'primary'};
    FieldFigures.draw({w:720,horizon:type==='ray'?-334:46,f:type==='crane'?755:855,yaw:0,g:{elapsed:t}},
      actor,{x,y:218,z:10},c);
    const rain=scene==='rain'&&page===1,fall=['snow','petal'].includes(scene)||rain;
    c.fillStyle=rain?'#bceeff88':scene==='petal'?'#ffcabf99':fall?'#ffffff88':'#ffe08b99';
    for(let i=0;i<(rain?119:51);i++){
      const x=(i*173+Math.sin(t+i)*6+t*5)%720,y=(i*67+260+t*(rain?168:fall?27:-9)%260)%260;
      c.fillRect(x,y,i%3+1,rain?14:scene==='petal'?4:2);
    }
  }
  function turn(n){
    page=n;start=performance.now();
    root.querySelector('p').textContent=f.tale[page];
    root.querySelector('footer span').textContent=['壹','貳','參'][page]+'　/　參';
    prev.disabled=page===0;next.hidden=page===2;awaken.hidden=!next.hidden;
    paint(reduced?3:0);ui.chime([f.tone,Math.round(f.tone*(1.2+page*.15))],.012);
    if(page===2)awaken.focus({preventScroll:true});
    else if(prev.disabled)next.focus({preventScroll:true});
  }
  function frame(now){
    if(!dialog.open||!canvas.isConnected)return;
    if(now-lastFrame>33){paint(Math.max(0,(now-start)/1000));lastFrame=now;}
    requestAnimationFrame(frame);
  }
  prev.onclick=()=>turn(page-1);
  next.onclick=()=>turn(page+1);
  turn(0);
  if(!reduced)requestAnimationFrame(frame);
}
