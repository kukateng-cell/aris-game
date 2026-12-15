// The political map and the scouting inset are drawn locally for offline play.
const Kingdom=(()=>{
  const regions=MarchGame.provinces;
  const held=(g,p)=>g.completedStages.includes(p.id);
  const count=g=>regions.filter(p=>held(g,p)).length;
  const missing=(g,p)=>p.requires.filter(i=>!g.completedStages.includes(i)).map(i=>MarchGame.stages[i].name);
  const goal=p=>({奪旗:'奪取戰旗，耗盡敵方士氣',清場:'擊退守軍及所有援軍',堅守:'守住 '+p.limit+' 秒，至少保住一名士兵',主將:'擊退隨援軍登場的赫嵐'})[p.objective];
  const positions=[[10,51],...regions.map(p=>p.site)];
  const land=new Path2D('M-20 210 L42 198 85 150 133 141 146 83 225 81 264 41 319 58 370 32 421 37 460 7 537 20 591 10 663 31 706 16 769 69 817 58 861 91 939 90 943 148 1010 175 1030 400 952 388 892 416 876 453 815 440 780 473 748 465 695 522 651 505 635 537 597 502 566 517 523 492 481 527 393 494 345 512 292 480 249 507 185 464 127 472 109 434 40 415 -15 380Z');
  const cells=[
    '0,0 188,0 200,118 175,175 192,227 156,285 187,343 158,400 189,560 0,560',
    '188,0 386,0 353,82 382,145 352,215 370,269 305,253 224,281 156,285 192,227 175,175 200,118',
    '156,285 224,281 305,253 370,269 353,323 385,395 357,470 392,560 189,560 158,400 187,343',
    '386,0 566,0 598,87 552,146 584,221 561,298 483,266 430,298 370,269 352,215 382,145 353,82',
    '370,269 430,298 483,266 561,298 592,366 564,412 600,470 571,560 392,560 357,470 385,395 353,323',
    '566,0 798,0 756,88 790,148 743,211 775,300 711,278 650,313 561,298 584,221 552,146 598,87',
    '561,298 650,313 711,278 775,300 744,379 799,445 775,560 571,560 600,470 564,412 592,366',
    '798,0 1000,0 1000,560 775,560 799,445 744,379 775,300 743,211 790,148 756,88'
  ].map(points=>new Path2D('M'+points+'Z'));
  function tools(ctx,seed){
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    function path(d,fill,edge,w=1){
      const p=typeof d==='string'?new Path2D(d):d;
      if(fill){ctx.fillStyle=fill;ctx.fill(p);}
      if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w;ctx.stroke(p);}
    }
    function stamp(x,y,scale,fn){
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);fn();ctx.restore();
    }
    const tree=(x,y,s)=>stamp(x,y,s,()=>{
      path('M-7 0L-2 -8H-5L0 -19 5 -8H2L7 0Z','#355a46','#2b503f',.8);
      path('M-6 -1L0 -17 -1 -3Z','#90a66b');
      path('M0 0V3',null,'#56442b',1.6);
    });
    const peak=(x,y,s)=>stamp(x,y,s,()=>{
      path('M-34 0L-18 -19 -12 -22 0 -44 10 -28 13 -29 33 0Z','#c9b38c','#695e49',1.4);
      path('M0 -44L10 -28 13 -29 33 0 12 -7 15 -2 -3 -15 3 -22 -4 -24Z','#81735c');
      path('M-11 -24L0 -44 9 -28 4 -29 1 -22 -4 -30Z','#fff3d3');
      for(let i=1;i<5;i++)path('M'+(-5-i*4)+' -10l-6 8',null,'#998057',1);
    });
    function town(x,y,s,own,grand){
      stamp(x,y,s,()=>{
        ctx.fillStyle='#61432860';ctx.beginPath();ctx.ellipse(2,3,34,8,0,0,Math.PI*2);ctx.fill();
        const colour=own?'#256153':'#9e432c';
        const tower=(x,y,w)=>stamp(x,y,w,()=>{
          path('M-10 0V-28H10V0Z','#f7e0a1','#674932',1.6);
          path('M0 0V-28H9V0Z','#b09165');
          path('M-14 -28L0 -47 14 -28Z',colour,'#563e2b',1.6);
          path('M-12 -29L0 -46 -2 -29Z','#ffda8555');
          path('M-2 -20V-13',null,'#3b392b',3);
        });
        tower(0,-5,grand?1.3:1);
        tower(-21,1,.7);tower(21,1,.7);
        path('M-19 2V-15H19V2Z','#dbc08b','#5b432d',1.5);
        path('M-5 2V-5Q0 -13 5 -5V2Z','#4a3929');
        const top=grand?-65:-52;
        path('M0 '+top+'v-23',null,'#59442d',1.8);
        path('M0 '+(top-23)+'l23 3 -5 5 5 5 -23 -3Z',colour,'#f7d297',1);
      });
    }
    return {path,stamp,tree,peak,town,random};
  }
  function drawMap(canvas,g,choice){
    const ctx=canvas.getContext('2d'),{path,stamp,tree,peak,town,random}=tools(ctx,20261216);
    ctx.setTransform(canvas.width/1000,0,0,canvas.height/560,0,0);
    ctx.lineJoin='round';ctx.fillStyle='#67948e';ctx.fillRect(0,0,1000,560);
    for(let i=0;i<600;i++)path('M'+random()*1000+' '+random()*560+'q7 -4 14 0t14 0',null,'#f5e5bc4f',1.4);
    path(land,null,'#bad2af85',25);path(land,'#e5c58c','#f4e9be',9);
    ctx.save();ctx.clip(land);
    const colours=['#99b886','#c1bc7d','#daba68','#88a975','#acb98c','#cec1a1','#c6b581','#dbad78'];
    cells.forEach((cell,i)=>path(cell,colours[i]));
    for(let i=0;i<12500;i++){
      ctx.fillStyle=i%2?'#ffeeb445':'#66482120';
      ctx.fillRect(random()*1000,random()*560,random()*5+1,random()*2+.7);
    }
    for(let i=0;i<78;i++){
      ctx.fillStyle=i%3?'#edc46599':'#ad81404d';
      ctx.fillRect(184+random()*152,319+random()*138,10+random()*19,3+random()*6);
    }
    for(const d of ['M265 0Q318 87 263 150T252 238Q235 272 158 285T-4 330',
      'M663 5Q629 49 657 113T635 223Q612 252 681 324T677 416L636 543',
      'M425 180Q490 224 444 302T496 394Q565 457 677 416']){
      path(d,null,'#f5d99e',15);path(d,null,'#49898b',10);path(d,null,'#91c2ac',4);
    }
    for(const [x,y] of [[420,378],[518,418],[713,410],[617,465]]){
      stamp(x,y,1,()=>path('M-33 -3Q-10 -34 14 -18T39 0Q11 21 -18 12Z','#639a91','#e9d293',3));
    }
    for(const [x,y,n,dx,dy] of [[228,200,22,93,68],[452,144,125,164,212],[484,451,28,120,42],[101,355,44,105,119],[858,336,27,118,70]]){
      for(let i=0;i<n;i++)tree(x+dx*(random()-.5),y+dy*(i/n-.5),.55+random()*.7);
    }
    for(let i=0;i<28;i++)peak(40+i*34,48+random()*42,.5+random()*.9);
    for(let i=0;i<26;i++)peak(596+random()*142,100+i*6,.55+random()*.96);
    for(let i=0;i<9;i++)peak(823+i*19,161+random()*38,.8+random()*.7);
    cells.forEach((cell,i)=>{
      const ours=i===0||held(g,regions[i-1]);
      path(cell,ours?'#1d715b4a':choice===regions[i-1]?'#ffd57432':null,ours?'#296a55':'#67452e9c',ours?4:1.9);
    });
    path(cells[regions.indexOf(choice)+1],null,'#fff1a5',6);
    for(const p of regions){
      for(const prev of p.via.length?p.via:[-1]){
        const [x,y]=positions[prev+1],[u,v]=p.site;
        const road='M'+x*10+' '+y*5.6+' Q'+(x+u)*5+' '+((y+v)*2.8-31)+' '+u*10+' '+v*5.6;
        path(road,null,'#ffe7b1c0',7);
        ctx.setLineDash([7,6]);path(road,null,held(g,p)?'#146153':'#79402c',3);ctx.setLineDash([]);
      }
    }
    ctx.restore();path(land,null,'#625637',2.5);
    positions.forEach(([x,y],i)=>{
      const ours=!i||held(g,regions[i-1]),u=x*10,v=y*5.6-3;
      if(i===5){
        town(u-22,v,.78,ours);town(u+22,v,.78,ours);return;
      }
      if(i===7){
        town(u-42,v,.82,ours);town(u+42,v,.82,ours);
      }
      if(i===1||i===6){
        stamp(u-14,v-7,1,()=>path('M-36 -4H30V7H-36Z','#b7955d','#553c21',2));
      }
      if(i===2){
        stamp(u+29,v,.95,()=>{
          path('M-10 0L-6 -29H6L10 0Z','#f6dfa9','#674932',2);
          path('M-12 -29L0 -42 12 -29Z','#99442a','#674932',2);
          for(let j=0;j<4;j++){
            stamp(0,-27,1,()=>path('M0 0L-4 -24H3Z','#f9e7b9','#674932',1.4));ctx.translate(0,-27);ctx.rotate(Math.PI/2);ctx.translate(0,27);
          }
        });
      }
      town(u,v,i===7?1.32:i===3||i===4?.86:1,ours,!i||i===7);
    });
    stamp(69,73,1,()=>{
      ctx.beginPath();ctx.arc(0,0,31,0,Math.PI*2);ctx.strokeStyle='#f5e7be';ctx.lineWidth=2;ctx.stroke();
      for(let i=0;i<4;i++){path('M0 -43L-7 0H7Z','#264d45','#f5e7be');path('M0 -43L-7 0H0Z','#f5e7be');ctx.rotate(Math.PI/2);}
      ctx.font='bold 17px Georgia';ctx.fillStyle='#fff5cf';ctx.textAlign='center';ctx.fillText('N',0,-49);
    });
  }

  // Same terrain footprints for scouting, command view and the field simulation.
  const cache=new Map();
  function terrain(p){
    if(cache.has(p.id))return cache.get(p.id);
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=500;
    const ctx=canvas.getContext('2d'),{path,tree,peak,town,random}=tools(ctx,928+p.id);
    ctx.fillStyle=['#abbb77','#c5af69','#8da580'][p.theme];ctx.fillRect(0,0,960,500);
    for(let i=0;i<6500;i++){
      ctx.fillStyle=i%2?'#ffedba3b':'#523d241a';ctx.fillRect(random()*960,random()*500,2+random()*8,2);
    }
    if(!p.plain){
      const river='M'+MarchGame.world.river.map(([y,x])=>[x*9.6,y*5].join(' ')).join('L');
      path(river,null,'#cfbd87',74);path(river,null,'#49878a',54);path(river,null,'#96c2bd',30);
      for(const y of [23,55,82]){
        const x=MarchGame.world.riverX(y)*9.6;
        ctx.fillStyle=y===55?'#a09073':'#d9c68e';ctx.fillRect(x-52,y*5-14,104,28);
        ctx.strokeStyle='#68563c';ctx.strokeRect(x-52,y*5-14,104,28);
      }
    }
    for(const [k,x,y,rx,ry] of p.zones){
      ctx.fillStyle=MarchGame.ground[k][0];ctx.beginPath();ctx.ellipse(x*9.6,y*5,rx*9.6,ry*5,0,0,Math.PI*2);ctx.fill();
      ctx.save();ctx.clip();
      for(let i=0;i<135;i++){
        const a=(x+(random()*2-1)*rx)*9.6,b=(y+(random()*2-1)*ry)*5;
        if(k==='wood')tree(a,b,1.2);
        else if(k==='scree')peak(a,b,.36);
        else {ctx.fillStyle=i%2?'#f4edb268':'#5d4c2e3b';ctx.fillRect(a,b,k==='wheat'?3:14,k==='wheat'?14:2);}
      }
      ctx.restore();
    }
    for(let i=0;i<90;i++)tree(random()*960,i%2?random()*45:500-random()*39,1+random());
    if(p.terrain==='山隘'){town(505,203,.75,false);town(505,355,.75,false);}
    if(!p.plain||p.terrain==='王都外城')town(p.plain?918:780,242,1.5,false,true);
    const url='url("'+canvas.toDataURL()+'")';cache.set(p.id,url);return url;
  }
  function open(g,showDialog,choice){
    const selected=choice||regions.find(p=>g.canEnterStage(p.id)&&!held(g,p))||regions.at(-1);
    const n=count(g);
    const markers=regions.map(p=>'<button class="province-pin" data-region="'+p.id+'" style="left:'+p.site[0]+'%;top:'+p.site[1]+'%" data-status="'+(held(g,p)?'own':g.canEnterStage(p.id)?'open':'locked')+'">'+p.name+'</button>').join('');
    showDialog('<div class="realm-header"><h2 id="dialog-title">嵐川王國</h2><strong>疆域 '+n+' / '+regions.length+'</strong><span>'+(n===regions.length?'全境已統一':'點選領地查看地形　◆ 可出征　✓ 已佔領')+'</span></div>'+
      '<div class="realm-layout"><div class="realm-chart"><canvas width="1500" height="840"></canvas><span class="realm-home">嵐川</span>'+markers+'</div>'+
      '<section class="realm-intel" aria-live="polite"></section></div>','realm');
    const root=document.querySelector('.realm-layout');
    const select=p=>{
      const own=held(g,p),locked=missing(g,p),ok=!locked.length;
      drawMap(root.querySelector('canvas'),g,p);
      for(const b of root.querySelectorAll('button[data-region]'))b.setAttribute('aria-pressed',String(+b.dataset.region===p.id));
      const info=root.querySelector('.realm-intel');
      info.innerHTML='<div class="realm-title"><h3>'+p.name+'</h3><span>'+p.terrain+' · '+p.objective+'</span></div>'+
        '<div class="scout-map" role="img" aria-label="'+p.name+'地形預覽"></div>'+
        '<div class="intel-copy"><strong>'+goal(p)+'</strong><p>'+p.detail+'</p><small>駐軍 '+p.groups.reduce((a,b)=>a+b)+' 人　'+p.arrival+' 秒後增援 '+p.reserve+' 人</small></div>'+
        (ok?'<button class="primary-button" data-deploy="'+p.id+'">'+(own?'重返戰場':'率軍出征')+' →</button>':'<b class="realm-lock">先佔領'+locked.join('、')+'</b>');
      const preview=info.querySelector('.scout-map');
      preview.style.backgroundImage=terrain(p);
      const lanes=p.plain?[22,52,81]:[23,55,82];
      preview.innerHTML=lanes.map((y,i)=>'<i class="scout-ally" style="top:'+y+'%"></i><i class="scout-foe" style="top:'+y+'%">'+p.groups[i]+'</i>').join('');
    };
    root.querySelector('.realm-chart').onclick=e=>{
      const b=e.target.closest('[data-region]');
      if(b){select(MarchGame.stages[+b.dataset.region]);return;}
      const canvas=root.querySelector('canvas'),box=canvas.getBoundingClientRect();
      const x=(e.clientX-box.left)*canvas.width/box.width,y=(e.clientY-box.top)*canvas.height/box.height;
      const ctx=canvas.getContext('2d');
      if(!ctx.isPointInPath(land,x,y))return;
      const i=cells.findIndex(cell=>ctx.isPointInPath(cell,x,y));
      if(i>0)select(regions[i-1]);
    };
    select(selected);
  }
  return {open,terrain,goal,missing,count};
})();
