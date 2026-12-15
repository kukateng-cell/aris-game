// A read-only view of a completed battle. Playback never advances the game.
const BattleReview=(()=>{
  const colours={hero:'#ffc956',infantry:'#155e61',archers:'#587524',scouts:'#5e4590',enemy:'#b83f32'};
  const icons={hero:'★',infantry:'◆',archers:'●',scouts:'▲'};
  const name=(r,k)=>k==='hero'?r.hero:MarchGame.companies[k].name;
  function summary(r){
    const rows=r.groups.map(k=>{
      const t=r.totals[k];
      return '<div><span><i style="color:'+colours[k]+'">'+icons[k]+'</i> '+name(r,k)+'</span><b>'+t.defeated+'</b></div>';
    });
    return '<section class="report-line"><header>各隊擊退人數<button data-action="review">▷ 沙盤回放</button></header>'+
      '<div>'+rows.join('')+'</div></section>';
  }
  function open(r,showDialog,clock,back){
    const frames=r.frames,end=frames.at(-1).time;
    const entries=r.moments[0]?.time===0?r.moments:[{time:0,label:'列隊出發'},...r.moments];
    const marks=entries.map((e,i)=>'<button data-moment="'+i+'"><time>'+clock(e.time)+'</time><span>'+e.label+'</span></button>').join('');
    const groups=r.groups.map(k=>'<div class="review-unit"><span><i style="color:'+colours[k]+'">'+icons[k]+'</i> '+name(r,k)+'</span><b data-headcount="'+k+'"></b><b>'+r.totals[k].damage+'</b></div>').join('');
    showDialog('<div class="review-title"><h2 id="dialog-title">'+r.stage.name+' · 沙盤回放</h2><b>'+(r.won?'勝利':'撤退')+'</b></div>'+
      '<div class="review-layout"><div class="review-field"><canvas aria-label="部隊移動回放"></canvas><div class="review-score"></div></div>'+
      '<div class="review-info"><div class="review-unit"><span>出戰隊伍</span><span>在場</span><span>總傷害</span></div>'+groups+
      '<div class="review-log" aria-label="跳至戰場事件">'+marks+'</div></div></div>'+
      '<div class="review-controls"><button id="review-play">播放</button><button id="review-speed">2×</button><time></time>'+
      '<input type="range" id="review-time" aria-label="回放進度" min="0" step="any" max="'+end+'" value="0"><button id="review-back">返回</button></div>','review');
    const dialog=document.getElementById('dialog'),canvas=dialog.querySelector('.review-field canvas');
    canvas.style.backgroundImage=Battlefield.terrainFor(r.stage);
    const ctx=canvas.getContext('2d'),play=dialog.querySelector('#review-play'),speed=dialog.querySelector('#review-speed');
    const time=dialog.querySelector('#review-time'),readout=dialog.querySelector('.review-controls time');
    const score=dialog.querySelector('.review-score'),log=dialog.querySelector('.review-log');
    const counts=r.groups.map(k=>dialog.querySelector('[data-headcount="'+k+'"]'));
    let position=0,rate=2,playing=false,last=0,frame=0,highlight=-1;
    const alive=(f,i)=>f.points[i*2]>0;
    function draw(){
      if(!canvas.isConnected||!dialog.open)return;
      const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(2,devicePixelRatio);
      if(!w||!h)return;
      if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
        canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
      }
      ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
      while(frame>0&&frames[frame].time>position)frame--;
      while(frame+1<frames.length&&frames[frame+1].time<=position)frame++;
      const f=frames[frame],next=frames[frame+1]||f,t=(position-f.time)/(next.time-f.time||1);
      const xy=i=>{
        const pt=f.points,q=alive(next,i)?next.points:pt;
        return [(pt[i*2]+t*(q[i*2]-pt[i*2]))*w/10000,(pt[i*2+1]+t*(q[i*2+1]-pt[i*2+1]))*h/10000];
      };
      ctx.textAlign='center';ctx.textBaseline='middle';
      r.flags.forEach((flag,i)=>{
        const x=flag.x*w/100,y=flag.y*h/100,top=Math.max(2,y-18-Math.min(34,h*.085));
        ctx.fillStyle=['#932e22','#4c4633','#174f45'][f.flags[i]+1];
        ctx.fillRect(x-1,top+17,2,y-top-17);
        ctx.fillRect(x-24,top,48,17);ctx.font='bold 11px system-ui';ctx.fillStyle='#fff4c8';ctx.fillText(flag.name,x,top+8);
      });
      const numbers={hero:0,infantry:0,archers:0,scouts:0,enemy:0};
      // Short trails make direction readable while scrubbing.
      function drawUnit(i){
        if(!alive(f,i))return;
        const group=i===0?'hero':r.soldiers[i-1]||'enemy';
        numbers[group]++;
        const [x,y]=xy(i),old=frames[Math.max(0,frame-4)];
        if(alive(old,i)){
          ctx.strokeStyle=colours[group]+'92';ctx.lineWidth=1.7;ctx.beginPath();
          ctx.moveTo(old.points[i*2]*w/10000,old.points[i*2+1]*h/10000);ctx.lineTo(x,y);ctx.stroke();
        }
        const leader=i===0||i===f.general;
        ctx.fillStyle=colours[group];ctx.strokeStyle=leader?'#422613':'#fff3cd';ctx.lineWidth=leader?1.7:.9;
        const size=leader?9:Math.min(5,Math.max(3,w/158));
        ctx.beginPath();
        if(group==='infantry'){ctx.moveTo(x-size,y);ctx.lineTo(x,y-size);ctx.lineTo(x+size,y);ctx.lineTo(x,y+size);ctx.closePath();}
        else if(group==='scouts'){ctx.moveTo(x,y-size);ctx.lineTo(x+size,y+size);ctx.lineTo(x-size,y+size);ctx.closePath();}
        else ctx.arc(x,y,size,0,Math.PI*2);
        ctx.fill();ctx.stroke();
        if(leader){ctx.font='bold 12px system-ui';ctx.fillStyle=i===0?'#42351d':'#fff0b5';ctx.fillText('★',x,y);}
      }
      // Leaders stay visible even in a crowded crossing.
      for(let i=f.points.length/2-1;i>0;i--)if(i!==f.general)drawUnit(i);
      if(f.general>0)drawUnit(f.general);
      drawUnit(0);
      const totals='我軍 '+(numbers.infantry+numbers.archers+numbers.scouts)+'　敵軍 '+numbers.enemy;
      score.textContent=totals+(r.flags.length?'　士氣 '+f.morale.join(' / '):'　英雄生命 '+f.hero);
      counts.forEach((node,i)=>node.textContent=numbers[r.groups[i]]);
      readout.textContent=clock(position)+' / '+clock(end);
      time.value=String(position);
      let current=entries.length-1;
      while(current>0&&entries[current].time>position)current--;
      if(current!==highlight){
        log.children[highlight]?.removeAttribute('aria-current');
        const item=log.children[current];item.setAttribute('aria-current','true');
        const above=Math.floor(Math.max(0,log.clientHeight/item.offsetHeight-1)/2);
        log.scrollTop=log.children[Math.max(0,current-above)].offsetTop;highlight=current;
      }
    }
    let request=0;
    function pause(){
      playing=false;play.textContent=position>=end?'重播':'播放';cancelAnimationFrame(request);
    }
    function tick(now){
      if(!canvas.isConnected||!dialog.open||!playing)return;
      if(!document.hidden&&!document.getElementById('rotate-device').open){
        position=Math.min(end,position+rate*Math.min(.15,(now-last)/1000));draw();
      }
      last=now;
      if(position>=end)pause();else request=requestAnimationFrame(tick);
    }
    play.onclick=()=>{
      if(playing){pause();return;}
      if(position>=end)position=0;
      playing=true;play.textContent='暫停';last=performance.now();request=requestAnimationFrame(tick);
    };
    speed.onclick=()=>{rate=rate===4?1:rate*2;speed.textContent=rate+'×';};
    time.oninput=()=>{position=+time.value;pause();draw();};
    log.onclick=e=>{
      const item=e.target.closest('[data-moment]');if(!item)return;
      position=entries[+item.dataset.moment].time;pause();draw();
    };
    const observer=new ResizeObserver(draw);
    function dispose(){pause();observer.disconnect();dialog.removeEventListener('close',dispose);}
    dialog.addEventListener('close',dispose);
    dialog.querySelector('#review-back').onclick=()=>{dispose();back();};
    observer.observe(canvas);draw();
  }
  return {summary,open};
})();
