// Draw the atlas and the tactical ground once per palette.
const plainTerrain=(()=>{
  const cache=new Map();
  return function(theme){
    if(cache.has(theme))return cache.get(theme);
    const canvas=document.createElement('canvas');
    canvas.width=1440;canvas.height=800;
    const ctx=canvas.getContext('2d');
    let seed=3821;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    const colors=[['#aabb80','#e2cf95'],['#c9a961','#ede1ac'],['#89a28a','#d9ce9e']][theme];
    const wash=ctx.createLinearGradient(0,0,900,800);
    wash.addColorStop(0,colors[0]);wash.addColorStop(1,colors[1]);
    ctx.fillStyle=wash;ctx.fillRect(0,0,1440,800);
    for(let i=0;i<360;i++){
      ctx.fillStyle=i%2?'#f7eec013':'#5e784512';
      ctx.beginPath();ctx.ellipse(random()*1440,random()*800,35+random()*110,10+random()*34,-.32,0,Math.PI*2);ctx.fill();
    }
    for(let i=0;i<15000;i++){
      ctx.fillStyle=i%2?'#fff5c93b':'#5b633529';
      ctx.fillRect(random()*1440,random()*800,1+random()*4,1.5);
    }
    for(let i=0;i<620;i++){
      const x=random()*1440,y=random()*800;
      if(x>86&&x<1354&&y>76&&y<724)continue;
      const h=10+random()*22;
      ctx.fillStyle='#52613e55';ctx.beginPath();ctx.ellipse(x+5,y,h*.55,4,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=i%3?'#56734b':'#365c4a';ctx.beginPath();ctx.moveTo(x,y-h);
      ctx.lineTo(x-h*.35,y);ctx.lineTo(x+h*.35,y);ctx.fill();
      ctx.fillStyle='#92a367';ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x-h*.35,y);ctx.lineTo(x,y-3);ctx.fill();
    }
    const background='url("'+canvas.toDataURL()+'")';
    cache.set(theme,background);
    return background;
  };
})();

function openPlainMap(game,showDialog,title){
  const battles=MarchGame.stages.filter(stage=>stage.plain&&!stage.province);
  const markers=battles.map((stage,n)=>{
    const id=MarchGame.stages.indexOf(stage),done=game.completedStages.includes(id);
    return '<button data-brief="'+id+'" class="map-battle '+(done?'cleared':'')+'" style="left:'+stage.mapX+'%;top:'+stage.mapY+'%">'+
      '<b>'+(done?'✓':n+1)+'</b><span>'+stage.name+'</span><small>'+stage.objective+'</small></button>';
  });
  showDialog(title('LONGWIND PLAINS','長風平原')+'<p class="dialog-desc">選擇一處營地查看任務。金色標記代表已完成的遭遇戰。</p>'+
    '<div class="plains-chart"><canvas width="1440" height="800"></canvas>'+markers.join('')+'</div>','plains');
  const chart=document.querySelector('.plains-chart');
  chart.style.backgroundImage=plainTerrain(0);
  const ctx=chart.querySelector('canvas').getContext('2d');
  ctx.beginPath();
  for(const stage of battles)ctx.lineTo(stage.mapX*14.4,stage.mapY*8);
  ctx.lineJoin='round';ctx.strokeStyle='#fff0c58a';ctx.lineWidth=12;ctx.stroke();
  ctx.setLineDash([9,8]);ctx.strokeStyle='#705939';ctx.lineWidth=3;ctx.stroke();
}
