(() => {
  'use strict';

  const roman = ['I', 'II', 'III','IV','V'];
  const terrains = ['terrain.webp', 'terrain-2.webp', 'terrain-3.webp', 'arena.webp', 'arena.webp', 'arena.webp','arena.webp','arena.webp','arena.webp','arena.webp'];
  const colors = {guard: '#943f32', ranger: '#365a3f', mage: '#615077',knight:'#526c7c',spearman:'#8a764c'};
  const fullCircle = Math.PI * 2;

  function element(tag, className, parent) {
    const node = document.createElement(tag);
    node.className = className;
    parent.append(node);
    return node;
  }

  class Battlefield {
    static terrainFor(stage){
      if(stage.province)return Kingdom.terrain(stage);
      if(stage.plain)return plainTerrain(stage.theme);
      const art=stage.trial||stage.arcade?stage.art:terrains[MarchGame.stages.indexOf(stage)];
      return `url("assets/${art}")`;
    }
    constructor(root, {onSelect, onAim}) {
      this.root = root;
      this.onSelect = onSelect;
      this.onAim = onAim;
      this.pieces = new Map();
      this.terrain = element('div', 'terrain-art', root);
      this.canvas = element('canvas', 'map-ink', root);
      this.canvas.setAttribute('aria-hidden', 'true');
      this.context = this.canvas.getContext('2d');
      this.overlay = element('canvas','map-ink attack-layer',root);
      this.overlay.setAttribute('aria-hidden','true');
      this.effects = this.overlay.getContext('2d');
      this.fort = element('button', 'fort-label', root);
      this.fort.type = 'button';
      this.fort.innerHTML = '<svg viewBox="0 0 14 15" fill="none" aria-hidden="true"><path d="M2.2 13.5V1.4" stroke="currentColor" stroke-width="1.4"/><path d="M2.8 2h9.5L9.5 5.1l2.8 3.1H2.8z" fill="currentColor"/></svg><span></span>';
      this.fortName = this.fort.lastElementChild;
      this.fort.addEventListener('click', event => {
        event.stopPropagation();
        if (this.game) this.onAim(this.game.target.x, this.game.target.y);
      });
      root.addEventListener('click', event => this.aimAtGround(event));
      this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.stageIndex = -1;
      this.lastEvent = -1;
      this.lastAim = null;
    }

    aimAtGround(event) {
      if (!this.game) return;
      const rect = this.root.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width * 100;
      const y = (event.clientY - rect.top) / rect.height * 100;
      if(this.game.world && this.game.phase==='command'){
        // Labels sit above their anchors. A tap on the label selects that exact destination.
        const lane=this.game.battle.flags.findIndex(f=>{
          const dx=(x-f.x)*rect.width/100,dy=(y-f.y)*rect.height/100;
          return Math.abs(dx)<(this.game.stage.plain?20:27)&&dy>-(this.game.stage.plain?16:26)&&dy<7;
        });
        if(lane>=0){
          const f=this.game.battle.flags[lane];this.onAim(f.x,f.y,lane);return;
        }
        if(this.game.gathering){this.onAim(x,y);return;}
      }
      if (this.game.swarm) {
        const hit=this.game.mobs.find(m=>m.hp && Math.abs(x-m.x)*rect.width/100<13 && (m.y-y)*rect.height/100>=-3 && (m.y-y)*rect.height/100<30);
        this.onAim(hit?hit.x:x,hit?hit.y:y);
        return;
      }
      const soldier=this.game.mobs.find(m=>m.hp && Math.abs(x-m.x)*rect.width/100<13 && (m.y-y)*rect.height/100>=-3 && (m.y-y)*rect.height/100<30);
      if(soldier){this.onAim(soldier.x,soldier.y);return;}
      const gate = this.game.target;
      // Hitting a tower or wall should aim at that fortress's gate.
      const onFort = !this.game.duel && Math.abs(x - gate.x) < 9 && y >= gate.y - 32 && y <= gate.y + 6;
      this.onAim(onFort ? gate.x : x, onFort ? gate.y : y);
    }

    makePiece(id) {
      const button = element('button', 'map-piece', this.root);
      button.type = 'button';
      const sprite = element('img', 'piece-figure', button);
      sprite.alt = '';
      sprite.draggable = false;
      const numeral = element('span', 'unit-numeral', button);
      numeral.textContent = roman[id] || String(id + 1);
      numeral.setAttribute('aria-hidden', 'true');
      const health = element('span', 'piece-health', button);
      const fill = element('i', '', health);
      health.setAttribute('aria-hidden', 'true');
      button.addEventListener('click', event => {
        event.stopPropagation();
        if(this.game.gathering){const hero=this.game.units[id];this.onAim(hero.x,hero.y);return;}
        this.onSelect(id);
      });
      const piece = {button, sprite, health, fill, type: '', accessibleLabel: ''};
      this.pieces.set(id, piece);
      return piece;
    }

    draw(game, clock = performance.now() / 1000) {
      this.game = game;
      const width = this.root.clientWidth;
      const height = this.root.clientHeight;
      if (!width || !height) return;
      // A paused war table changes only on input, resize or redeployment.
      if(game.world && game.phase==='command'){
        const last=this.still,edit=game.orderHistory.at(-1);
        if(last&&last.battle===game.battle&&last.elapsed===game.elapsed&&last.edit===edit&&
          last.company===game.company&&last.width===width&&last.height===height&&last.scale===devicePixelRatio)return;
        this.still={battle:game.battle,elapsed:game.elapsed,edit,company:game.company,width,height,scale:devicePixelRatio};
      }else this.still=null;
      if (this.stageIndex !== game.stageIndex) {
        this.stageIndex = game.stageIndex;
        this.terrain.style.backgroundImage = Battlefield.terrainFor(game.stage);
        this.root.dataset.rival = game.stage.portrait || '';
        for (const [id,piece] of this.pieces) {
          if (!game.units[id]) { piece.button.remove(); this.pieces.delete(id); }
        }
        this.fort.style.display=game.duel?'':'none';
        if(game.duel){
          this.fortName.textContent=game.stage.rival;
          this.fort.setAttribute('aria-label','指向'+game.stage.rival);
        }
        this.lastAim = null;
      }
      const ordering = game.phase === 'ready' || game.phase === 'command';
      this.root.classList.toggle('can-aim', ordering);
      this.fort.style.left = `${game.target.x}%`;
      this.fort.style.top = `${game.target.y + (game.duel ? 1 : 9)}%`;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      if (this.canvas.width !== Math.round(width * scale) || this.canvas.height !== Math.round(height * scale)) {
        this.canvas.width = Math.round(width * scale);
        this.canvas.height = Math.round(height * scale);
        this.overlay.width = this.canvas.width;
        this.overlay.height = this.canvas.height;
      }
      const ctx = this.context;
      ctx.setTransform(this.canvas.width / width, 0, 0, this.canvas.height / height, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const reduced = this.prefersReducedMotion.matches;
      for(const warning of game.warnings)this.drawMark(ctx,warning,width,height,'#b64e35',true);
      if(game.world && !game.stage.plain && ordering) {
        const b=game.world.bridge;
        ctx.strokeStyle='#ecda9ab0';ctx.lineWidth=2;
        ctx.strokeRect(b.left*width/100,(b.y-b.halfWidth)*height/100,(b.right-b.left)*width/100,b.halfWidth*2*height/100);
      }

      if(game.mobs.length){
        for(const mob of game.mobs) if(mob.hp) {
          if(mob.aimSpot)this.drawMark(ctx,mob.aimSpot,width,height,'#a13f2e',true);
          if(game.world){
            ctx.beginPath();ctx.arc(mob.x*width/100,mob.y*height/100,3.8,0,fullCircle);ctx.fillStyle=mob.bow?'#e0955f':'#a84439';ctx.fill();ctx.strokeStyle='#f6d5aa';ctx.stroke();
          }else this.drawSoldier(ctx,mob,width,height,game.target===mob);
        }
      }
      if (game.duel) {
        const foe=game.target;
        if (game.stage.portrait==='oracle') this.drawMark(ctx,foe.destination,width,height,'#645384',false);
        if (foe.aimSpot) this.drawMark(ctx,foe.aimSpot,width,height,'#a13f2e',true);
        this.fort.classList.toggle('charging',Boolean(foe.aimSpot));
      }
      if(game.world){
        const marker=(x,y,label,color)=>{ctx.save();ctx.font='bold 11px sans-serif';ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(label,x*width/100,y*height/100);ctx.restore();};
        for(const group of Object.keys(MarchGame.companies)){
          const troops=game.troops.filter(u=>u.hp&&u.company===group),order=game.orders[group];
          const lead=troops.find(u=>u.path.length||u.action==='march')||troops[0];
          const color={infantry:'#1b5350',archers:'#385329',scouts:'#423d69'}[group];
          if(lead&&order.goal){
            const active=group===game.company,route=[lead,...lead.path,order.goal];
            const points=route.map(p=>[p.x*width/100,p.y*height/100]);
            ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
            ctx.globalAlpha=active?1:.7;
            ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);
            ctx.strokeStyle='#fff1be';ctx.lineWidth=active?5:3;ctx.stroke();
            ctx.strokeStyle=color;ctx.lineWidth=active?3:2;ctx.setLineDash([7,5]);ctx.stroke();
            ctx.setLineDash([]);
            for(let i=1;i<points.length;i++){
              const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
              if(Math.hypot(dx,dy)<26)continue;
              ctx.save();ctx.translate(x+dx*.6,y+dy*.6);ctx.rotate(Math.atan2(dy,dx));
              ctx.beginPath();ctx.moveTo(-5,-5);ctx.lineTo(5,0);ctx.lineTo(-5,5);ctx.closePath();
              ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fff1be';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();
            }
            ctx.restore();
          }
          if(group===game.company&&troops.length){
            const x=troops.reduce((sum,u)=>sum+u.x,0)/troops.length*width/100;
            const y=troops.reduce((sum,u)=>sum+u.y,0)/troops.length*height/100;
            ctx.save();ctx.strokeStyle='#fff5bf';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,Math.max(14,width*.023),0,fullCircle);ctx.stroke();ctx.restore();
          }
          for(const u of troops)marker(u.x,u.y,group==='infantry'?'◆':group==='archers'?'●':'▲',color);
        }
        if(!game.stage.plain)for(const f of game.battle.flags){
          const x=f.x*width/100,y=f.y*height/100;
          const tint=f.owner===1?'#236555':f.owner===-1?'#a34a3c':'#705933';
          ctx.save();ctx.beginPath();ctx.ellipse(x,y,width*.08,height*.156,0,0,fullCircle);
          ctx.fillStyle=tint+'18';ctx.strokeStyle=tint+'aa';ctx.lineWidth=1.5;ctx.fill();ctx.stroke();
          ctx.fillStyle='#20372e';ctx.fillRect(x-25,y-24,50,20);
          ctx.textAlign='center';ctx.fillStyle='#ffedc5';ctx.font='bold 11px sans-serif';ctx.fillText('⚑ '+f.name,x,y-11);
          ctx.fillStyle=f.control<0?'#d88167':'#90ccac';ctx.fillRect(x-25,y-7,Math.abs(f.control)*.5,3);ctx.restore();
        }
        if(!game.stage.plain)for(const y of [23,82])marker(game.world.riverX(y),y,'淺灘','#29483a');
        if(game.stage.plain){
          for(const f of game.battle.flags){
            ctx.fillStyle='#192e26d9';ctx.fillRect(f.x*width/100-17,f.y*height/100-13,34,18);
            marker(f.x,f.y,f.name,'#ffefc5');
          }
        }
        const markers=new Set();
        for(const order of Object.values(game.orders)){
          if(!order.gather)continue;
          const {x,y}=order.goal,key=x+','+y;
          if(markers.has(key))continue;
          markers.add(key);
          ctx.save();ctx.translate(x*width/100,y*height/100);
          ctx.lineWidth=2;ctx.strokeStyle='#fbe398';ctx.fillStyle='#154535e8';
          ctx.beginPath();ctx.arc(0,0,10,0,fullCircle);ctx.fill();ctx.stroke();
          ctx.font='bold 12px system-ui';ctx.fillStyle='#ffeaab';ctx.textAlign='center';ctx.fillText('集',0,4);
          ctx.restore();
        }
        const general=game.battle.general;
        if(general?.hp){
          const r=general.rush,x=general.x*width/100,y=general.y*height/100;
          ctx.save();
          if(r){
            ctx.beginPath();
            for(const [cx,cy] of r.corners)ctx.lineTo(cx*width/100,cy*height/100);
            ctx.closePath();ctx.fillStyle='#c32e24a8';ctx.fill();
            ctx.strokeStyle='#ffe7a4';ctx.lineWidth=1.5;ctx.stroke();
          }
          ctx.textAlign='center';ctx.font='bold 12px sans-serif';
          const nearFlag=game.battle.flags.some(f=>Math.abs(f.x*width/100-x)<61&&Math.abs(f.y*height/100-y)<32);
          const labelX=Math.max(36,Math.min(width-36,x)),labelY=y<35||nearFlag&&y+36<height?y+12:y-34;
          ctx.fillStyle='#612223';ctx.fillRect(labelX-34,labelY,68,22);
          ctx.fillStyle='#ffdda0';ctx.fillText('赫嵐 '+general.state,labelX,labelY+14);
          ctx.fillStyle='#ffaa54';ctx.fillRect(labelX-33,labelY+18,66*general.hp/general.maxHp,3);
          ctx.font='bold 19px sans-serif';ctx.strokeStyle='#712217';ctx.lineWidth=3;
          ctx.strokeText('★',x,y+6);ctx.fillStyle='#ffdf73';ctx.fillText('★',x,y+6);
          ctx.restore();
        }
        if(game.soldierGoal)this.drawMark(ctx,game.soldierGoal,width,height,'#2c6555',false);
      }
      for (const unit of game.units) {
        const selected = game.selected === unit.id;
        if(ordering && selected && unit.order && unit.id!==game.captain) this.drawMark(ctx,unit.order,width,height,"#2c6555",false);
        this.displayPiece(unit, selected, game, reduced);
        const moving = unit.action === 'march' || unit.action === 'charge' || unit.action === 'channel';
        if (!game.world && unit.hp > 0 && (ordering || (game.phase === 'running' && moving))) {
          this.drawRoute(ctx, unit, game, width, height, selected, reduced);
        }
      }
      this.effects.setTransform(this.canvas.width / width,0,0,this.canvas.height / height,0,0);
      this.effects.clearRect(0,0,width,height);
      this.drawEffects(this.effects, game, clock, width, height, reduced);
    }

    drawSoldier(ctx,mob,width,height,targeted) {
      ctx.save();ctx.translate(mob.x*width/100,mob.y*height/100);
      ctx.lineWidth=1.7;ctx.lineCap='round';ctx.strokeStyle='#473c32';
      ctx.beginPath();ctx.ellipse(0,0,10,3,0,0,fullCircle);
      ctx.fillStyle='#5a472344';ctx.fill();
      if(targeted){ctx.strokeStyle='#94442f';ctx.stroke();}
      ctx.strokeStyle='#473c32';
      ctx.beginPath();ctx.moveTo(-3,-8);ctx.lineTo(-5,-1);ctx.moveTo(3,-8);ctx.lineTo(5,-1);ctx.stroke();
      ctx.fillStyle=mob.bow?'#986738':'#90493b';ctx.fillRect(-5,-16,10,10);ctx.strokeRect(-5,-16,10,10);
      ctx.fillStyle='#dec094';ctx.beginPath();ctx.arc(0,-20,4.6,0,fullCircle);ctx.fill();ctx.stroke();
      ctx.fillStyle=mob.bow?'#655532':'#8e9590';
      ctx.beginPath();ctx.arc(0,-21,5.4,Math.PI,2*Math.PI);ctx.closePath();ctx.fill();ctx.stroke();
      if(mob.bow){
        ctx.beginPath();ctx.moveTo(-8,-20);ctx.quadraticCurveTo(-17,-13,-8,-5);ctx.closePath();ctx.stroke();
      }else{
        ctx.fillStyle='#a17752';ctx.beginPath();ctx.moveTo(-11,-17);ctx.lineTo(-3,-17);ctx.lineTo(-3,-11);ctx.lineTo(-7,-7);ctx.lineTo(-11,-11);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.beginPath();ctx.moveTo(6,-8);ctx.lineTo(9,-24);ctx.stroke();
      }
      ctx.fillStyle='#534539';ctx.fillRect(-8,-31,16,3);
      ctx.fillStyle='#d27959';ctx.fillRect(-8,-31,16*mob.hp/mob.maxHp,3);
      ctx.restore();
    }

    drawMark(ctx,point,width,height,color,danger) {
      const x=point.x*width/100, y=point.y*height/100;
      const radius=width*(point.radius ? point.radius/100 : danger ? .034 : .023);
      ctx.save();
      ctx.strokeStyle=color;
      ctx.fillStyle=color+'30';
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.ellipse(x,y,radius,radius*1.95*height/width,0,0,fullCircle);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle=color; ctx.font='bold 17px Georgia'; ctx.textAlign='center';
      ctx.fillText(danger?'!':'✧',x,y+5);
      ctx.restore();
    }

    displayPiece(unit, selected, game, reduced) {
      const piece = this.pieces.get(unit.id) || this.makePiece(unit.id);
      const {button, sprite, health, fill} = piece;
      button.hidden = unit.hp <= 0;
      if (button.hidden) {
        button.style.display = 'none';
        return;
      }
      button.style.display = '';
      if (piece.type !== unit.type) {
        piece.type = unit.type;
        sprite.src = MarchGame.artwork(unit.type);
      }
      const label = `${roman[unit.id]} ${unit.name}，${unit.status}`;
      if (piece.accessibleLabel !== label) {
        piece.accessibleLabel = label;
        button.title = label;
        button.setAttribute('aria-label', label);
      }
      button.setAttribute('aria-pressed', String(selected));
      button.classList.toggle('is-selected', selected);
      button.style.left = `${unit.x}%`;
      button.style.top = `${unit.y}%`;
      button.style.zIndex = String(Math.round(unit.y) + 3);
      const facing = unit.action === 'attack' ? Math.sign(game.target.x - unit.x) : Math.sign(Math.cos(unit.heading));
      button.style.setProperty('--facing', String(facing || 1));
      const walking = unit.action === 'march' || unit.action === 'charge';
      const beat = walking && !reduced ? Math.sin(game.elapsed * (unit.action === 'charge' ? 14 : 9.5) + unit.id * 1.4) : 0;
      button.style.setProperty('--step', `${(-Math.abs(beat) * 2.4).toFixed(1)}px`);
      button.style.setProperty('--lean', `${(beat * 3).toFixed(1)}deg`);
      health.style.display = unit.hp < unit.maxHp ? 'block' : 'none';
      fill.style.transform = `scaleX(${unit.hp / unit.maxHp})`;
    }

    drawRoute(ctx, unit, game, width, height, selected, reduced) {
      const x = unit.x * width / 100;
      const y = unit.y * height / 100;
      const dx = Math.cos(unit.heading);
      const dy = Math.sin(unit.heading) * height / width * 1.95;
      const castleDistance = Math.hypot(game.target.x - unit.x, (game.target.y - unit.y) / 1.95);
      const distance = width * Math.min(selected ? 24 : 17, Math.max(3, castleDistance)) / 100;
      const direction = Math.atan2(dy, dx);
      const tipX = x + distance * dx;
      const tipY = y + distance * dy;
      const color = selected ? '#2e5748' : '#5d6451';
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(tipX, tipY);
      ctx.setLineDash(selected ? [6, 5] : [3, 5]);
      ctx.lineDashOffset = reduced ? 0 : -game.elapsed * 7;
      ctx.strokeStyle = '#fff2cdcc';
      ctx.lineWidth = selected ? 4 : 3.5;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = selected ? 2.1 : 1.4;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.translate(tipX, tipY);
      ctx.rotate(direction);
      const size = selected ? 7 : 5.5;
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(-size * .8, -size * .65);
      ctx.lineTo(-size * .36, 0);
      ctx.lineTo(-size * .8, size * .65);
      ctx.closePath();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#fbebc2';
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }

    drawEffects(ctx, game, clock, width, height, reduced) {
      if (!game.events.length) {
        this.lastAim = null;
        this.lastEvent = -1;
        return;
      }
      const latest = game.events[game.events.length - 1];
      if (latest.id !== this.lastEvent) {
        if (latest.kind === 'aim') this.lastAim = {x: latest.tx, y: latest.ty, clock};
        this.lastEvent = latest.id;
      }
      if (this.lastAim && clock - this.lastAim.clock < .9) {
        const age = Math.max(0, clock - this.lastAim.clock);
        const x = this.lastAim.x * width / 100;
        const y = this.lastAim.y * height / 100;
        ctx.save();
        ctx.globalAlpha = 1 - age / .9;
        ctx.strokeStyle = '#2e5748';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, reduced ? 9 : 5 + age * 13, 0, fullCircle);
        ctx.stroke();
        ctx.restore();
      }
      const captions = new Map();
      for (let i = game.events.length - 1; i >= 0; i--) {
        const event = game.events[i];
        const age = game.elapsed - event.t;
        if (age > 1.9) break;
        const unit = game.units[event.unitId] ?? game.troops.find(u=>u.id===event.unitId);
        if(game.battle && (unit?.company || event.kind==='volley'&&event.unitId===null))continue;
        const impact = ['volley', 'skill', 'attack'].includes(event.kind);
        if (impact && age <= .94) this.drawHit(ctx, game, event, unit, age, width, height, reduced);
        if (!impact && event.kind !== 'interrupt') continue;

        // A skill and a basic attack may resolve in the same simulation step.
        const priority = event.kind === 'interrupt' ? 3 : event.kind === 'skill' ? 2 : 1;
        const previous = captions.get(event.unitId);
        if (!previous || (previous.event.t - event.t < .12 && priority > previous.priority)) {
          captions.set(event.unitId, {event, unit, age, priority});
        }
      }
      const boxes = [];
      for (const caption of captions.values()) {
        this.drawCaption(ctx, game, caption, width, height, reduced, boxes);
      }
    }

    drawCaption(ctx, game, {event, unit, age}, width, height, reduced, boxes) {
      let label;
      if (event.kind === 'volley') {
        const action = game.duel ? game.stage.skill : event.text;
        label = action + (event.amount ? ' −' + event.amount : ' · 閃避');
      } else if (event.kind === 'interrupt') {
        label = MarchGame.types[unit.type].skill + ' · 打斷';
      } else {
        const strikes = {guard:'劍士揮砍', ranger:'遊俠射箭', mage:'法師星芒'};
        label = unit?.company ? event.text : event.kind === 'skill' ? MarchGame.types[unit.type].skill : strikes[unit?.type]||event.text;
        if (event.amount) label += ' −' + event.amount;
      }
      ctx.save();
      ctx.font = '600 13px "Microsoft JhengHei", sans-serif';
      const w = Math.ceil(ctx.measureText(label).width) + 12;
      const x = Math.max(3, Math.min(width-w-3, event.x*width/100-w/2));
      const anchorY = event.y*height/100 - (game.duel ? 75 : 55);
      let y = Math.max(3, Math.min(height-23, anchorY - (reduced ? 0 : age*5)));
      // Keep simultaneous actions legible when several units reach the same target.
      while (boxes.some(box => x < box.x+box.w+2 && x+w+2 > box.x && Math.abs(y-box.y)<22)) {
        y += 22;
      }
      boxes.push({x,y,w});
      ctx.globalAlpha = Math.min(1,(1.9-age)/.30);
      ctx.fillStyle = unit ? '#284537' : '#743d38';
      ctx.fillRect(x,y,w,20);
      ctx.fillStyle = '#fff6df';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label,x+w/2,y+10);
      ctx.restore();
    }

    drawSlash(ctx, x, y, bearing, progress, heavy) {
      const radius = heavy ? 39 : 30;
      const angle = -1.25 + 2.6 * progress;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(bearing);
      ctx.rotate(angle);
      // A tapered edge follows the tip as the blade pivots about the hand.
      ctx.beginPath();
      ctx.arc(0,0,radius,-1.22,0);
      ctx.quadraticCurveTo(radius-7,-13,radius*Math.cos(-1.22),radius*Math.sin(-1.22));
      ctx.fillStyle = heavy ? '#f4ce78dc' : '#fff3cddd';
      ctx.fill();
      ctx.strokeStyle='#584936'; ctx.lineWidth=1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0,-1); ctx.lineTo(radius-6,-2.6);
      ctx.lineTo(radius+2,0); ctx.lineTo(3,2.5); ctx.closePath();
      ctx.fillStyle='#f5f5dd';ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(3,-4);ctx.lineTo(3,4);ctx.stroke();
      ctx.restore();
    }

    drawArrow(ctx, x, y, angle, enemy) {
      ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
      ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(-2,0);
      ctx.strokeStyle='#fff2cd';ctx.lineWidth=3.6;ctx.stroke();
      ctx.strokeStyle='#57402a';ctx.lineWidth=1.7;ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2,0);ctx.lineTo(-6,-3.3);ctx.lineTo(-4,0);ctx.lineTo(-6,3.3);
      ctx.closePath();ctx.fillStyle='#48483d';ctx.fill();
      ctx.beginPath();ctx.moveTo(-16,0);ctx.lineTo(-20,-3.4);ctx.lineTo(-25,-3.4);
      ctx.lineTo(-22,0);ctx.lineTo(-25,3.4);ctx.lineTo(-20,3.4);ctx.closePath();
      ctx.fillStyle=enemy?'#a65241':'#476a48';ctx.fill();
      ctx.restore();
    }

    drawHit(ctx, game, event, unit, age, width, height, reduced) {
      const direction = event.tx < event.x ? -1 : 1;
      const handY = Math.min(game.duel ? 43 : 30, width * .041);
      const x = event.x * width / 100 + direction * 7;
      const y = event.y * height / 100 - handY;
      const tx = event.tx * width / 100;
      const ty = event.ty * height / 100 - (event.kind==='volley' && !event.amount ? 2 : handY*.7);
      const guard = ['guard','knight','spearman'].includes(unit?.type) || event.text==='盾兵揮砍';
      const magic = unit?.type==='mage' || (!unit && game.stage.portrait==='oracle');
      const skill = event.kind==='skill';
      const shots = unit?.type==='ranger' && skill ? 3 : 1;
      const flight = guard ? .43 : .54;
      ctx.save();
      if (guard && age < flight) {
        const bearing = !event.amount ? unit.heading : Math.atan2(ty-y,tx-x);
        this.drawSlash(ctx,x,y,bearing,reduced ? .58 : age/flight,skill);
      } else if (!guard) {
        for (let i=0;i<shots;i++) {
          const travel = (age-i*.09)/flight;
          if (travel<0 || travel>=1) continue;
          const t = reduced ? .64 : travel;
          const lift = magic && skill ? 30 : 9+i*5;
          const px = x+(tx-x)*t, py = y+(ty-y)*t-lift*Math.sin(Math.PI*t);
          const angle = Math.atan2(ty-y-lift*Math.PI*Math.cos(Math.PI*t),tx-x);
          if (magic) {
            ctx.save();ctx.translate(px,py);ctx.rotate(angle);
            ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(0,-4);ctx.lineTo(4,0);ctx.lineTo(0,4);ctx.closePath();
            ctx.fillStyle='#78629c';ctx.fill();ctx.strokeStyle='#f5e6f8';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
          } else this.drawArrow(ctx,px,py,angle,!unit);
        }
      }
      if (age>=flight && event.amount) {
        const t=(age-flight)/(.94-flight);
        ctx.globalAlpha=Math.max(0,1-t);
        ctx.strokeStyle='#785c37';ctx.lineWidth=3;
        ctx.beginPath();
        for(let i=0;i<5;i++){
          const angle=i*fullCircle/5, r=5+(reduced?0:t*5);
          ctx.moveTo(tx+Math.cos(angle)*r,ty+Math.sin(angle)*r);
          ctx.lineTo(tx+Math.cos(angle)*(r+5),ty+Math.sin(angle)*(r+5));
        }
        ctx.stroke();ctx.strokeStyle='#fff3c8';ctx.lineWidth=1.5;ctx.stroke();
      }
      ctx.restore();
    }
  }

  globalThis.Battlefield = Battlefield;
})();
