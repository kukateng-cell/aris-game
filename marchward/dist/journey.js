// Gates are scenery in the current first/third-person scene. Their names and
// bearing remain readable when the player turns away or moves past the arch.
const JourneyView=(()=>{
  function roads(view){
    const {exits,time}=view.g.journey;
    const wave=view.reduceMotion?0:Math.sin(time*3);
    exits.forEach(({x,y,angle,length,radius},index)=>{
      const c=Math.cos(angle),s=Math.sin(angle);
      const scale=radius/2.2;
      const at=(side,z,depth=0)=>[x-side*s*scale+depth*c,y+1.95*(side*c*scale+depth*s),z*(.5+.5*scale)];
      const gold='#ffda80',dark='#422916',cloth=index?'#823922':'#154637';
      const panel=(points,colour,edge)=>view.poly(points.map(p=>at(...p)),colour,edge);
      for(let d=3;d<length-1;d+=2.4){
        panel([[-.59,.12,-d],[0,.12,.48-d],[.59,.12,-d],[.55,.12,-d-.29],[0,.12,.15-d],[-.55,.12,-d-.29]],'#ffe89adf','#805432');
      }
      for(const k of [-1,1]){
        const b=k*2.45;
        panel([[b-.2,0],[b+.2,0],[b+.15,5],[b-.15,5]],'#68412a',dark);
        panel([[b-.35,0],[b+.35,0],[b+.25,.73],[b-.25,.73]],'#90714a',dark);
        for(const z of [.74,3.9,4.8])panel([[b-.25,z],[b+.25,z],[b+.25,z+.14],[b-.25,z+.14]],gold,dark);
        const tip=b+k*(1.22+wave*.09);
        panel([[b,3.9],[tip,3.9],[tip,1.35],[b+k*.61,1.76],[b,1.35]],cloth,gold);
        panel([[b+k*.6,3.52,-.12],[b+k*.95,2.99,-.12],[b+k*.6,2.46,-.12],[b+k*.25,2.99,-.12]],gold);
      }
      panel([[-3,4.19],[3,4.19],[3.23,4.63],[-3.23,4.63]],cloth,gold);
      panel([[-3.5,4.69],[0,5.47],[3.5,4.69],[2.9,4.46],[0,4.97],[-2.9,4.46]],'#3e3221',gold);
      panel([[-2.18,.04],[2.18,.04],[2.18,4.13],[-2.18,4.13]],'#ffda8128','#ffe59295');
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
        panel([[2.2*Math.cos(a),.13,2.2*Math.sin(a)],[2.2*Math.cos(b),.13,2.2*Math.sin(b)],
          [2.04*Math.cos(b),.13,2.04*Math.sin(b)],[2.04*Math.cos(a),.13,2.04*Math.sin(a)]],gold);
      }
    });
  }
  function signs(view,ctx,hero){
    const {w,h,g}=view;
    const small=h<500;
    ctx.save();ctx.font='bold '+(small?12:15)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    const positions=[];
    for(const gate of g.journey.exits){
      const dx=gate.x-hero.x,dy=(gate.y-hero.y)/1.95,meters=Math.ceil(Math.hypot(dx,dy)-1e-7);
      const a=Math.atan2(dy,dx)-view.yaw;
      const p=view.project([gate.x,gate.y,5.8]);
      const side=Math.sin(a)<0?-1:1;
      const off=p.z<=0||p.x<0||p.x>w;
      const name=MarchGame.stages[gate.id].name+'  ·  '+meters+' m';
      const label=off?(side<0?'◀ '+name:name+' ▶'):name;
      const half=ctx.measureText(label).width/2+12;
      const x=Math.max(half+6,Math.min(w-half-6,off?(side<0?0:w):p.x));
      let y=off?h*.44:Math.min(h*.64,Math.max(small?84:116,p.y-14));
      if(positions.some(b=>Math.abs(x-b.x)<half+b.half+4&&Math.abs(y-b.y)<34))y+=35;
      positions.push({x,y,half});
      ctx.fillStyle=positions.length===1?'#14382ef5':'#723520f5';ctx.strokeStyle='#ffda87';ctx.lineWidth=1.3;
      ctx.beginPath();ctx.roundRect(x-half,y-14,2*half,28,5);ctx.fill();ctx.stroke();
      ctx.fillStyle='#ffedba';ctx.fillText(label,x,y);
      if(!off){ctx.beginPath();ctx.moveTo(x-5,y+15);ctx.lineTo(x+5,y+15);ctx.lineTo(x,y+21);ctx.fill();}
    }
    ctx.restore();
  }
  function inRoad(journey,o){
    const dx=o.x-journey.origin.x,dy=(o.y-journey.origin.y)/1.95;
    return journey.exits.some(e=>{
      if(Math.hypot(o.x-e.x,(o.y-e.y)/1.95)<4)return true;
      if(o.footman)return false;
      const c=Math.cos(e.angle),s=Math.sin(e.angle),along=dx*c+dy*s;
      return along>0&&along<e.length&&Math.abs(dy*c-dx*s)<1.45;
    });
  }
  return {roads,signs,inRoad};
})();
