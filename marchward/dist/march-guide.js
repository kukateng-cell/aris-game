// Follow the player's orders. All destinations and capture counts come from
// the live battle, so undo, regrouping and manual map clicks stay usable.
const MarchGuide=(()=>{
  const $=id=>document.getElementById(id);
  const distance=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/MarchGame.aspect);
  const preferred={infantry:1,archers:0,scouts:2};
  const gold='#ffdc76',mint='#89ffdb';
  function create(game,pilot,{mark,targetCue,chevron,reduce}){
    const panel=$('lesson-hud'),close=$('coach-hide'),map=$('map-scene');
    const overlay=document.createElement('canvas'),c=overlay.getContext('2d');
    overlay.className='march-preview';overlay.setAttribute('aria-hidden','true');
    overlay.hidden=true;map.append(overlay);
    const companies=Object.fromEntries([...document.querySelectorAll('[data-company]')].map(b=>[b.dataset.company,b]));
    const flags=[...$('army-orders').querySelectorAll('[data-flag]')];
    let chosen=null;
    // Reuse the game's navigable paths. Cache the reverse search per flag,
    // never apply its waypoints to the player's movement.
    const paths=new WeakMap();
    function waypoint(hero,flag){
      if(!paths.has(flag))paths.set(flag,game.gatherRoutes(flag));
      const route=paths.get(flag);
      if(route.clear(hero,flag))return flag;
      return route.path(hero,flag).find(p=>distance(p,hero)>.6)||flag;
    }
    function hide(){
      if(!panel.classList.contains('march'))return;
      panel.classList.remove('march');delete panel.dataset.step;
      close.hidden=overlay.hidden=panel.hidden=true;mark(null);
    }
    function label(id,value){
      const el=$(id);
      if(el.textContent!==value)el.textContent=value;
    }
    function show(step,title,action,hint,button,now,mode,turn){
      if(panel.dataset.step!==step)panel.dataset.step=step;
      label('lesson-count',title);label('lesson-heading',action);label('lesson-hint',hint);
      label('coach-hide',pilot.requiresLock?'H 關閉':'×');
      mark(button,now,mode,turn);
    }

    // Layer above the cached, paused map. Match its independent X/Y scales,
    // including the narrow map beside the touch controls.
    function arrows(now,routes,focus,capture){
      const w=map.clientWidth,h=map.clientHeight,dpr=Math.min(devicePixelRatio,1.5);
      if(!w||!h)return;
      overlay.hidden=false;
      if(overlay.width!==Math.round(w*dpr)||overlay.height!==Math.round(h*dpr)){
        overlay.width=Math.round(w*dpr);overlay.height=Math.round(h*dpr);
      }
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
      const t=reduce.matches?.4:now/1400%1;
      const size=Math.min(12,Math.max(6,w*.014));
      c.lineCap=c.lineJoin='round';
      for(const {from,to,plan} of routes){
        const x=from.x*w/100,y=from.y*h/100,dx=(to.x-from.x)*w/100,dy=(to.y-from.y)*h/100;
        const len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
        const color=plan?gold:mint;
        if(len<3*size)continue;
        const end=len-(to.name?Math.min(26,len*.3):size);
        c.save();c.translate(x,y);c.rotate(angle);
        c.beginPath();c.moveTo(size,0);c.lineTo(end,0);
        c.strokeStyle='#12332fb5';c.lineWidth=size*.65;c.stroke();
        c.setLineDash([size*.4,size*.6]);c.lineDashOffset=-t*size*4;
        c.strokeStyle=color;c.lineWidth=2;c.stroke();c.setLineDash([]);
        const count=Math.max(1,Math.round((end-size)/(size*10)));
        for(let i=0;i<count;i++)chevron(c,size+(end-size)*((t+i/count)%1),0,0,size*.86,color);
        c.restore();
      }
      if(!focus)return;
      const x=focus.x*w/100,y=focus.y*h/100;
      const pulse=1+Math.sin(t*2*Math.PI)*.08;
      c.beginPath();
      if(focus.name)c.roundRect(x-30*pulse,y-(game.stage.plain?17:29),60*pulse,30,7);
      else c.ellipse(x,y,Math.max(15,w*.031)*pulse,Math.max(14,h*.048)*pulse,0,0,Math.PI*2);
      c.lineWidth=5;c.strokeStyle='#133732';c.stroke();
      c.lineWidth=2.5;c.strokeStyle=gold;c.stroke();
      if(!capture){
        chevron(c,x,y-(focus.name?38:Math.max(22,h*.065))-pulse*size,Math.PI/2,size,gold);
        return;
      }
      // The same radius and control value used by the simulation. The three
      // lamps show minimum presence. Red indicates an enemy majority.
      const {friendly,enemy}=capture,winning=friendly>=3&&friendly>enemy;
      const color=winning?mint:enemy>friendly?'#ff9675':gold;
      const top=-Math.PI/2,arc=top+Math.PI*2*Math.abs(focus.control)/100;
      c.beginPath();c.ellipse(x,y,w*.08,h*.156,0,top,top+2*Math.PI);
      c.strokeStyle='#122822c9';c.lineWidth=4;c.stroke();
      c.beginPath();c.ellipse(x,y,w*.08,h*.156,0,top,arc);
      c.strokeStyle=focus.control>=0?mint:'#ff9675';c.lineWidth=3;c.stroke();
      const tagY=Math.max(11,y-45);
      c.fillStyle='#122e29';c.beginPath();c.roundRect(x-46,tagY-10,92,20,8);c.fill();
      for(let i=0;i<3;i++){
        c.beginPath();c.arc(x-37+i*9,tagY,3,0,Math.PI*2);
        c.fillStyle=i<friendly?mint:'#53645c';c.fill();
      }
      c.font='bold 11px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
      c.fillText('我 '+friendly+'　敵 '+enemy,x+13,tagY);
    }

    function draw(now,inField){
      const touch=!pilot.requiresLock,hero=game.units[0],battle=game.battle;
      const plain=game.stage.plain,points=battle.flags,orders=game.orders;
      const groups=Object.keys(orders).filter(k=>game.troops.some(u=>u.hp&&u.company===k));
      const idle=groups.filter(k=>!orders[k].goal);
      const placed=groups.length-idle.length;
      const paused=game.phase==='command';
      const act=(step,title,action,hint,button,mode,turn)=>show(step,title,action,hint,button,now,mode,turn);
      if(!panel.classList.contains('march')){
        panel.classList.remove('training');panel.classList.add('march');
        close.hidden=panel.hidden=false;
      }
      const center=k=>{
        const troops=game.troops.filter(u=>u.hp&&u.company===k);
        return {x:troops.reduce((v,u)=>v+u.x,0)/troops.length,y:troops.reduce((v,u)=>v+u.y,0)/troops.length};
      };
      if(paused&&(chosen||idle.length||game.gathering)){
        const key=groups.includes(chosen)?chosen:idle[0]||game.company;
        const name=MarchGame.companies[key].name,from=center(key);
        const sending=game.gathering||!!chosen,all=game.gathering;
        const occupied=f=>groups.some(k=>k!==key&&orders[k].goal&&distance(orders[k].goal,f)<8);
        const lane=all?1:preferred[key];
        const goal=!all&&occupied(points[lane])?points.find(f=>!occupied(f))||points[lane]:points[lane];
        const count=placed+' / '+groups.length+' 隊已下令';
        arrows(now,sending?[{from,to:goal,plan:true}]:[],sending?goal:from);
        if(!sending){
          act('select','沙盤暫停　·　'+count,'點「'+name+'」選隊',
            placed?'上一隊已收到軍令。再派一隊，守住另一路。':'金圈是你要指揮的部隊。選隊後，再指定去處。',companies[key]);
        }else{
          act('destination','指定目的地　·　'+count,'點「'+goal.name+'」派出'+(all?'全軍':name),
            all?'各隊會往同一點集結。也可以點地面。':'點亮框裡的地名，或直接點地圖下令。',flags[points.indexOf(goal)]);
        }
        return;
      }
      const lead=points.reduce((n,f)=>n+f.owner,0);
      const routes=[];
      if(!inField){
        for(const k of groups){
          const order=orders[k];if(!order.goal)continue;
          const u=game.troops.find(u=>u.hp&&u.company===k);
          let from=u;
          const goal=points.find(p=>distance(p,order.goal)<1)||order.goal;
          for(const to of [...u.path,goal]){
            routes.push({from,to});from=to;
          }
        }
      }
      if(paused){
        const together=!plain&&points.filter(f=>groups.some(k=>distance(orders[k].goal,f)<8)).length<2;
        arrows(now,routes);
        act('march','部署就緒　·　時間暫停','點「觀察行軍」出發',
          together?'建議分兵守兩旗。點隊伍可以改令。':'部隊會沿路線自動前進、交戰。點「返回英雄」也能出發。',$('watch-army'));
        return;
      }
      if(inField)overlay.hidden=true;
      if(idle.length){
        if(!inField)arrows(now,routes,center(idle[0]));
        act('orders',MarchGame.companies[idle[0]].name+'待命',inField?(touch?'點「指揮」派兵':'按 M 暫停並派兵'):'點「暫停改令」派兵',
          '還有部隊未收到軍令。打開沙盤，時間會暫停。',inField?$('troop-map'):$('watch-army'),inField&&!touch?'ring':'tap');
        return;
      }

      const inside=(units,f)=>units.filter(u=>u.hp&&distance(u,f)<8).length;
      const front=points[1],contested=points.filter(f=>f.owner!==1||inside(game.mobs,f));
      const goal=contested.includes(front)?front:contested[0]||points[battle.reserveLane]||front;
      const friendly=inside([hero,...game.troops],goal),enemy=inside(game.mobs,goal);
      const hold=plain&&game.stage.objective==='堅守',boss=game.stage.objective==='主將';
      const status=plain?(hold?'守住 '+Math.ceil(game.stage.limit-game.elapsed)+' 秒':boss?'擊退敵方主將':'擊退全部敵兵'):
        lead>0?'我方領先　·　敵軍士氣 '+Math.ceil(battle.enemyMorale):goal.name+'　我 '+friendly+'　敵 '+enemy;
      const hint=plain?(hold?'保護英雄和友軍，撐到援軍抵達。':boss?'★ 主將會隨援軍登場。靠近後出擊。':'消滅在場敵兵和後續援軍。'):
        lead>0?'守住旗數優勢，敵軍士氣降到 0 就能取勝。':'旗圈內至少 3 名友軍，且人數多於敵軍，就能奪旗。';
      if(!inField){
        arrows(now,routes,plain?null:goal,{friendly,enemy});
        const underway=game.elapsed<3;
        if(touch&&!plain&&!underway){
          const tip=lead>0?'守住戰旗 · 敵軍士氣歸零即勝':'旗圈內至少 3 人，且多於敵軍';
          act('join',status,tip,hint,$('main-action'));return;
        }
        act(underway?'watch':'join',underway?'時間流動　·　部隊自行交戰':status,
          underway?'行軍中 · 點「暫停改令」可改路':'點「返回英雄」親自出戰',hint,underway?null:$('main-action'));
        return;
      }

      const canHit=game.frontEnemies(hero,MarchGame.types[hero.type].range+1+(hero.focusUntil>game.elapsed?4:0),hero.type==='guard'?.72:.94)[0];
      let near=null;
      for(const m of game.mobs)if(m.hp&&(!near||distance(hero,m)<distance(hero,near)))near=m;
      const target=canHit||(near&&(distance(hero,near)<9||!plain&&!contested.length)?near:null)||
        (plain?(battle.leader?.hp?battle.leader:near):goal);
      const atFlag=target===goal&&distance(hero,goal)<6;
      if(!target||atFlag){
        act('hold',status,atFlag?'留在'+goal.name+'旗圈內':'守住陣地，等候援軍',hint,null);
        return;
      }
      const next=target===goal?waypoint(hero,goal):target;
      const angle=Math.atan2((next.y-hero.y)/MarchGame.aspect,next.x-hero.x)-game.yaw;
      const diff=Math.atan2(Math.sin(angle),Math.cos(angle));
      const turn=!canHit&&Math.abs(diff)>(target===goal?.08:.32)?Math.sign(diff):0;
      targetCue(now,hero,next,!!canHit,turn);
      const title=next!==target?'渡口':target===goal?goal.name:'敵軍';
      if(canHit)act('attack',status,hero.draw?.power===1?'鬆開打出重擊':touch?'點普攻迎擊':'左鍵攻擊 · 長按可蓄力',hint,document.querySelector('.ability-row [data-slot=basic]'),touch?'tap':'ring');
      else if(turn)act('turn',status,(touch?'滑動':'移動滑鼠')+(turn>0?'向右轉':'向左轉'),hint,touch?pilot.canvas:null,'pan',turn);
      else act('advance',status,(touch?'推搖桿':'按住 W')+'前往'+title,hint,touch?$('pilot-pad'):null,'push');
    }
    return {draw,hide,select(key){chosen=key;},reset(){chosen=null;hide();}};
  }
  return {create};
})();
