// Project the escort and collection objectives in the same depth queue as the fighters.
const ArcadeView=(()=>{
  const tau=2*Math.PI,A=1.95;
  function ground(v,c){
    const a=v.g.arcade;
    const veil=c.createLinearGradient(0,0,0,v.h);
    veil.addColorStop(0,a.cart?'#061538e3':'#15103de0');
    veil.addColorStop(1,a.cart?'#26304955':'#153e6170');
    c.fillStyle=veil;c.fillRect(0,0,v.w,v.h);
    c.fillStyle='#f6ecca';
    for(let i=0;i<70;i++){
      const xx=(i*239-v.yaw*v.f)%v.w;
      c.fillRect((xx+v.w)%v.w,(i*113)%Math.max(1,v.horizon*.72),1.6,1.6);
    }
    if(a.cart){
      for(let x=9;x<84;x+=3){
        v.poly([[x,43],[x+3,43],[x+3,57],[x,57]],x%2?'#8f7761':'#978269');
        for(const y of [44,56])v.poly([[x,y],[x+3,y],[x+3,y+.4],[x,y+.4]],'#f6da98');
        v.poly([[x,48,.02],[x+1.1,50,.02],[x,52,.02],[x+.52,50,.02]],'#ffe6a3');
      }
      const color=a.blocked?'#ff7759':'#4cffe2';
      v.danger(a.cart,color+'40',color);
      v.danger({...a.cart,radius:4.8},'#00000000',color);
    }else{
      v.danger(a.bank,'#00b8a28c','#6bffeb');
      v.danger({...a.bank,radius:2.8},'#00000000','#bffff0');
      for(const p of a.stars)v.danger({...p,radius:1.25},'#f5c12252','#ffe396');
    }
  }
  function crystal(v,p,y,size,colors){
    if(v.camera([p.x,p.y]).z<1.6)return;
    const top=[p.x,p.y,y+size],bottom=[p.x,p.y,y-size];
    const ring=Array.from({length:6},(_,i)=>{
      const t=i*tau/6+(v.reduceMotion?0:v.g.elapsed);
      return [p.x+.56*size*Math.cos(t),p.y+A*.56*size*Math.sin(t),y];
    });
    for(let j=0;j<6;j++){
      const a=ring[j],b=ring[(j+1)%6];
      v.poly([a,b,top],colors[j%3],'#fffbd2');
      v.poly([a,b,bottom],colors[(j+1)%3],'#ffe6a4');
    }
  }
  function props(v){
    const a=v.g.arcade,t=v.reduceMotion?0:v.g.elapsed;
    // Give the cart wooden sides on both viewing axes.
    const crate=(x,y,z,w,d,h,color)=>{
      v.cuboid(x,y,z,w,d,h,color);
      for(const xx of [x-.01,x+w+.01]){
        v.poly([[xx,y,z],[xx,y+d,z],[xx,y+d,z+h],[xx,y,z+h]],color,'#693725');
      }
    };
    if(a.bank){
      for(const [i,p] of a.stars.entries())crystal(v,p,1.29+.19*Math.sin(t*3+i),.83,['#fff7a3','#ffb728','#ec7320']);
      const p=a.bank;
      for(let i=0;i<8;i++){
        const k=i*tau/8;
        v.cuboid(p.x+Math.cos(k)*2.95-.2,p.y+Math.sin(k)*2.95*A-.4,0,.4,.8,.48,'#105c61');
      }
      crystal(v,p,2+.16*Math.sin(t*2),1.39,['#7ffff4','#17c6b2','#207284']);
      return;
    }
    const {x,y}=a.cart;
    for(const gate of [39,57,75]){
      if(gate<x-8)continue;
      for(const s of [-1,1]){
        const yy=y+s*8;
        crate(gate,yy,0,.22,.43,5,'#803f26');
        v.poly([[gate,yy,5],[gate,yy+s*2.5,5],[gate+.2,yy+s*2.5,2.4],[gate+.1,yy+s*1.25,2.95],[gate,yy,2.4]],gate===75?'#08786f':'#b12d22','#ffcb65');
      }
      crate(gate-.08,41.7,4.93,.38,17,.24,'#8e4829');
      crate(gate-.16,47.5,4.25,.55,5,.88,gate===75?'#08786f':'#9f3327');
    }
    const depth=v.camera([x,y]).z;
    if(depth<1.85)return;
    const start=v.queue.length;
    crate(x-1.1,y-1.55,.54,2.2,3.1,.43,'#7e4224');
    for(const s of [-1,1]){
      crate(x-1.13,y+s*1.48-.1,.89,2.28,.2,.36,'#ad5027');
      for(const dx of [-.71,.71]){
        const wheel=i=>{
          const b=tau*i/12-a.score*2;
          return [x+dx+.52*Math.cos(b),y+s*1.8,.53+.52*Math.sin(b)];
        };
        v.poly(Array.from({length:12},(_,i)=>wheel(i)),'#4b3229','#ffd07c');
        for(let i=0;i<12;i+=2)v.poly([wheel(i),wheel(i+.48),[x+dx,y+s*1.8,.53]],'#d09245');
      }
      crate(x-.95,y+s*.63-.51,1,1.9,1.02,.52,'#d49744');
      crate(x+s*.59-.08,y-1.47,.95,.16,2.96,.65,'#804323');
    }
    crate(x-.83,y-.79,1.52,1.66,1.58,.36,'#efc16b');
    for(const xx of [x-1.14,x+1.14]){
      for(let i=0;i<3;i++)crate(xx,48.36,.53+.18*i,.09,3.28,.14,'#a1522b');
      for(const yy of [48.6,51.3])crate(xx-.04,yy,.45,.16,.15,.78,'#f2b64d');
    }
    crate(x-.95,y+1.21,1,.1,.18,2.28,'#623227');
    v.poly([[x-.95,y+1.3,3.28],[x-.89,y+3.77,3.22],[x-.95+.21*Math.sin(4*t),y+3.35,2.45],[x-.95,y+1.3,2.5]],'#117567','#fff2ba');
    // Preserve visibility of the attackers while standing next to the cart.
    if(depth<5.6||a.blocked)for(const part of v.queue.slice(start)){
      const draw=part.draw;
      part.draw=()=>{v.ctx.save();v.ctx.globalAlpha=depth<3?.16:.46;draw();v.ctx.restore();};
    }
  }
  function map(c,a,point){
    const dot=(p,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(...point(p),r,0,tau);c.fill();};
    if(a.bank){
      dot(a.bank,4,'#5cffe7');
      for(const s of a.stars)dot(s,2,'#ffce59');
    }else{
      c.strokeStyle='#fcd28b';c.beginPath();c.moveTo(...point(a.cart));c.lineTo(...point({x:75,y:50}));c.stroke();
      dot(a.cart,4,'#5cffe7');
    }
  }
  function label(c,x,y,text,color,size=14){
    c.save();c.font='bold '+size+'px sans-serif';c.textAlign='center';
    const half=c.measureText(text).width/2+12;
    c.fillStyle='#092434ed';c.strokeStyle=color+'8f';
    c.beginPath();c.roundRect(x-half,y-13,half*2,26,6);c.fill();c.stroke();
    c.fillStyle=color;c.fillText(text,x,y+5);c.restore();
  }
  function hints(v,c,u,goal){
    const {arcade:a,elapsed:t}=v.g;
    const dx=goal.x-u.x,dy=(goal.y-u.y)/A,d=Math.hypot(dx,dy);
    const angle=Math.atan2(dy,dx)-v.yaw;
    const dir=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*8/tau)+16)%8];
    const close=a.cart&&!a.blocked&&d<=5;
    const text=close?'護送中 · 留在青圈':dir+'  '+goal.name+'  '+Math.ceil(d)+' m';
    const y=Math.max(57,v.h*.132);
    label(c,v.w/2,y,text,a.blocked?'#ffac7a':close||goal.name==='回爐交付'?'#86ffea':'#ffe095',v.h<440?12:15);
    if(a.bank){
      const p=v.project([50,50,4.2]);
      if(p.z>1.5&&p.x>53&&p.x<v.w-53&&p.y>y+34&&p.y<v.h*.73)label(c,p.x,p.y,'星爐 · 交付','#80ffef',12);
      if(t<a.until)label(c,v.w/2,v.h*.66,a.note,'#ffe48d',13);
      else if(a.held&&a.held<4&&goal.name!=='回爐交付'){
        const angle=Math.atan2((50-u.y)/A,50-u.x)-v.yaw;
        const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*8/tau)+16)%8];
        label(c,v.w/2,y+29,arrow+'  星爐 · 可交 '+a.held+' 點','#89ffea',12);
      }
    }
  }

  // Screen-relative board. The same coordinates feed movement, collision and artwork.
  function ice(c,g,w,h,reduced){
    const a=g.arcade,u=g.units[0],t=g.elapsed,anim=reduced?0:t;
    const size=Math.min(w*.063,h*.104),dy=size*.744,x=w*.5,y=h*.54;
    const sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#101632');sky.addColorStop(.52,'#135671');sky.addColorStop(1,'#07182d');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    for(let i=0;i<125;i++){
      const xx=i*172.33%w,yy=(i*313+anim*(7+i%12))%h;
      c.fillStyle=i%2?'#a5f6ff60':'#a7deef33';c.fillRect(xx,yy,1+i%4,1+i%4);
    }
    const warning=a.edge>2&&t>=(5-a.edge)*15-3;
    for(const tile of a.ice){
      const r=Math.max(Math.abs(tile.col),Math.abs(tile.row));
      if(r>a.edge||tile.breakAt&&tile.breakAt<=t)continue;
      const px=x+size*(tile.col-.48),py=y+dy*(tile.row-.48);
      const hot=tile.breakAt>0,edge=warning&&r===a.edge;
      c.fillStyle=hot?'#79384a':'#176489';c.fillRect(px,py,size*.955,dy*1.09);
      c.fillStyle=hot?'#d35647':edge?'#e9ac4e':(tile.row+tile.col)%2?'#5fc1d7':'#87ddeb';
      c.strokeStyle=hot?'#ffd6ab':edge?'#fff3aa':'#c6faff';
      c.beginPath();c.roundRect(px,py,size*.95,dy*.94,size*.08);c.fill();c.stroke();
      c.fillStyle='#ffffff36';c.beginPath();c.moveTo(px+2,py+2);c.lineTo(px+size*.69,py+2);c.lineTo(px+2,py+dy*.45);c.fill();
      if(hot){
        c.strokeStyle='#812946';c.lineWidth=2;
        c.beginPath();for(const [i,j] of [[.4,0],[.61,.32],[.36,.56],[.53,.94]])c.lineTo(px+i*size,py+j*dy);
        c.stroke();c.lineWidth=1;
        c.fillStyle='#fff190';c.fillRect(px+2,py+dy*.82,(size*.95-4)*Math.min(1,(tile.breakAt-t)/1.1),3);
      }
    }
    const hx=x+a.col*size,hy=y+a.row*dy;
    c.fillStyle='#04254cab';c.beginPath();c.ellipse(hx,hy,size*.38,dy*.32,0,0,tau);c.fill();
    c.save();c.translate(hx,hy);
    const scale=size*(u.type==='knight'?.57:.81);
    c.strokeStyle='#fff190';c.lineWidth=2;
    c.beginPath();c.ellipse(0,0,.42*size,.39*dy,0,0,tau);c.stroke();
    FieldFigures.draw({w:0,horizon:-scale*5.1,f:scale*10,yaw:0,g},
      {kind:u.type,heading:u.heading,action:g.input.forward||g.input.side?'march':'idle'},
      {x:0,y:0,z:10},c);c.restore();
    const message=a.until>t?a.note:warning?'外圈將沉 · 往內走':t<4?'一直移動 · 別踩紅冰':'還有 '+Math.ceil(45-t)+' 秒　'+'◆ '.repeat(a.lives);
    label(c,x,h<500?h-23:Math.max(59,h*.137),message,warning?'#ffcb70':'#b0fff4',h<450?13:17);
  }

  function preview(dialog){
    const canvases=dialog.querySelectorAll('.arcade-card canvas');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start=performance.now();
    function frame(now){
      if(!dialog.open||!canvases[0].isConnected)return;
      const t=reduced?1:(now-start)/1000;
      for(const [index,canvas] of canvases.entries()){
        const c=canvas.getContext('2d');
        c.setTransform(2,0,0,2,0,0);
        const sky=c.createLinearGradient(0,0,0,122);
        sky.addColorStop(0,['#572e33','#14162e','#0d294b'][index]);sky.addColorStop(1,['#fcb966','#315869','#398da1'][index]);
        c.fillStyle=sky;c.fillRect(0,0,240,122);
        const disk=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();};
        disk(181,34,21,index?'#c2feef55':'#ffda88');
        for(let i=0;i<40;i++)disk(i*71%240,(i*79+t*6)%122,.85,'#fff3c299');
        if(!index){
          for(let i=0;i<10;i++){
            c.fillStyle='#4e343b88';c.beginPath();c.moveTo(i*35-79,94);c.lineTo(i*35-29,40+Math.sin(i*3.8)*19);c.lineTo(i*35+21,94);c.fill();
          }
          c.fillStyle='#402d36';c.fillRect(0,94,240,28);
          for(let i=0;i<10;i++){c.fillStyle='#c69061';c.fillRect(i*30-t*33%30,104,19,2);}
          c.fillStyle='#593028';c.fillRect(85,17,4,65);
          c.fillStyle='#54ead7';c.fillRect(55,18,30,17);
          for(let i=0;i<3;i++){disk(100+i*23,56,16,'#ffcd6b');disk(112+i*14,45,12,'#ffe493');}
          for(let i=0;i<3;i++){c.fillStyle=i===1?'#a75932':'#783b2b';c.fillRect(76,56+i*8,96,8);}
          for(const x of [94,154]){
            disk(x,83,16,'#362332');disk(x,83,12,'#edac53');disk(x,83,9,'#362332');
            for(let i=0;i<6;i++)disk(x+7*Math.cos(t*2+i*tau/6),83+7*Math.sin(t*2+i*tau/6),1.8,'#ffce6d');
          }
        }else if(index===1){
          for(let i=0;i<3;i++){
            c.save();c.translate(120+(i-1)*57,54+Math.sin(t*2+i)*5);c.scale(i===1?1:.6,i===1?1:.6);
            for(const s of [-1,1]){
              c.fillStyle=s>0?'#ffb440':'#fff393';
              c.beginPath();c.moveTo(0,-34);c.lineTo(s*21,0);c.lineTo(0,36);c.fill();
            }
            c.restore();
          }
          c.strokeStyle='#79ffe4';c.lineWidth=2;
          for(const r of [48,65]){c.beginPath();c.ellipse(120,98,r,9,0,0,tau);c.stroke();}
        }else{
          for(let r=0;r<4;r++)for(let k=0;k<5;k++){
            const age=(k+r*5+Math.floor(t*2))%11;
            if(age<2)continue;
            const x=109+(k-r)*24,y=14+(r+k)*12;
            for(const offset of [6,0]){
              c.fillStyle=offset?'#185779':age===2?'#fa7950':'#80eaff';
              c.beginPath();c.moveTo(x,y-11+offset);c.lineTo(x+22,y+offset);c.lineTo(x,y+11+offset);c.lineTo(x-22,y+offset);c.fill();
            }
          }
        }
      }
      if(!reduced)requestAnimationFrame(frame);
    }
    frame(start);
  }
  return {ground,props,map,hints,ice,preview};
})();
