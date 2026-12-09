(() => {
  "use strict";

  // Positions are map percentages. Heading and attack ranges use the map's
  // horizontal scale, so moving north or east covers the same visible distance.
  const ASPECT = 1.95;
  const COMMAND_INTERVAL = 9;
  const COMMAND_DURATION = 7;
  const TYPES = {
    guard: {
      name: "先锋剑士", role: "近战", skill: "破阵冲锋", color: "#a8793a",
      description: "沿直线推进，贴近城门后持续挥剑。",
      skillDescription: "向瞄准方向冲锋两秒，沿途重击敌人；可边冲锋边挥剑。",
      hp: 185, speed: 2.04, range: 3.3, damage: 26, interval: 1.65, cooldown: 9, power: 56
    },
    ranger: {
      name: "森林游侠", role: "远程", skill: "穿云连射", color: "#507851",
      description: "沿前进方向左右穿行，进入射程后驻足射击。",
      skillDescription: "连续射出三支穿云箭，连射期间可用鼠标调整方向。",
      hp: 130, speed: 2.45, range: 13.8, damage: 18, interval: 1.32, cooldown: 8, power: 45
    },
    mage: {
      name: "星辉法师", role: "法术", skill: "星陨术", color: "#70659a",
      description: "行走数步后短暂停留吟唱，在远处发射星芒。",
      skillDescription: "瞄准目标或地面，短暂蓄势后召唤落星，打击范围内所有敌人。",
      hp: 115, speed: 2.12, range: 17, damage: 26, interval: 2.2, cooldown: 10, power: 79
    }
  };
  const STAGES = [
    {name: "灰石关隘", hp: 1450, limit: 110, volleyDamage: 22, volleyInterval: 5.2},
    {name: "雾松要塞", hp: 1850, limit: 120, volleyDamage: 28, volleyInterval: 4.6},
    {name: "王冠堡垒", hp: 2300, limit: 130, volleyDamage: 34, volleyInterval: 4},
    {name:"林间追影", rival:"逐风猎手", portrait:"hunter", skill:"定点飞矢", hp:500, limit:78, volleyInterval:4.8, volleyDamage:23,
      chapter:"决斗试炼 I", region:"风铃猎场", english:"The Windrunner", fort:"逐风猎手", art:"arena.webp",
      description:"迎战逐风猎手。预判她的巡游路线，趁她停步瞄准时逼近。",
      tactic:"猎手的红圈会锁定你当时的位置。瞄准期间她会停步，适合切入近战。"},
    {name:"镜星之环", rival:"星镜术士", portrait:"oracle", skill:"回响星落", hp:650, limit:92, volleyInterval:5.8, volleyDamage:32,
      chapter:"决斗试炼 II", region:"古石星阵", english:"The Astral Mirror", fort:"星镜术士", art:"arena.webp",
      description:"挑战星镜术士。观察下一枚发光符印，提前赶到他的换位地点。",
      tactic:"术士每 18 秒在两枚符印间换位。星落蓄力时用技能命中他，即可打断。"},
    {name:"林道遭遇战", swarm:true, hp:9, limit:110, chapter:"遭遇战", region:"北境林道", english:"Woodland Skirmish", art:"arena.webp", fort:"林道巡兵",
      description:"率领小队迎战三波巡兵。盾兵会包抄，弓兵会预瞄射击；击退全部九名小兵即可获胜。"}
  ];
  const SPAWNS = [
    {x: 23, y: 57, heading: -0.5},
    {x: 26, y: 54, heading: 0.14},
    {x: 27, y: 62, heading: -0.17}
  ];
  const CLASS_ORDER = ["guard", "ranger", "mage"];
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) / ASPECT);
  const unitAction = (unit, action, status) => Object.assign(unit, {action, status});
  // Shared by the simulation, tactical overlay and first-person renderer.
  const WORLD = {
    bridge: {x:53, y:55, left:46.5, right:59.5, halfWidth:3.5},
    river: [[0,43],[15,43],[30,47],[43,48],[55,53],[70,60],[85,56],[100,63]],
    riverX(y) {
      const nodes=this.river;
      for(let i=1;i<nodes.length;i++) if(y<=nodes[i][0]) {
        const [a,x]=nodes[i-1], [b,z]=nodes[i];
        return x+(z-x)*clamp((y-a)/(b-a),0,1);
      }
      return nodes[nodes.length-1][1];
    },
    water(x,y) {return Math.abs(x-this.riverX(y))<2.8;},
    walkable(x,y) {
      const b=this.bridge;
      return x>=2 && x<=97 && y>=4 && y<=96 &&
        (!this.water(x,y) || (x>=b.left && x<=b.right && Math.abs(y-b.y)<b.halfWidth-.4));
    }
  };

  function makeUnit(id, type, stageIndex) {
    const entry = TYPES[type];
    const spawn = SPAWNS[id];
    return {
      id, type, name: entry.name, x: spawn.x, y: spawn.y,
      heading: spawn.heading + stageIndex * (id === 2 ? 0.04 : -0.035),
      hp: entry.hp, maxHp: entry.hp, action: "ready", status: "待命",
      nextSkill: type === "guard" ? 5 : 0,
      skillDelay: 0, castWait: null, nextAttack: 0, chargeLeft: 0,
      stamina:100, evade:null, evadeCooldown:0, staminaWait:0
    };
  }

  class MarchGame {
    static types = TYPES;
    static stages = STAGES;
    static aspect = ASPECT;
    static world = WORLD;
    static fortress(t) {
      const x=t.x,y=t.y;
      return {
        walls:[{x:x-2,y:y-12,w:4,d:9.5,h:6.5},{x:x-2,y:y+2.5,w:4,d:9.5,h:6.5}],
        gate:{x:x-2.1,y:y-2.5,w:.25,d:5},
        towers:[[x,y-12,10],[x,y+12,10],[x+6,y-7,13],[x+6,y+7,13],[x+9,y,16]]
      };
    }

    constructor(stageIndex = 0) {
      this.eventId = 0;
      this.reset(stageIndex);
    }

    reset(stageIndex = this.stageIndex) {
      this.stageIndex = Number.isInteger(stageIndex) ? clamp(stageIndex, 0, STAGES.length - 1) : 0;
      this.stage = STAGES[this.stageIndex];
      this.phase = "ready";
      this.paused = false;
      this.elapsed = 0;
      this.commandIn = COMMAND_INTERVAL;
      this.commandLeft = 0;
      this.commandCount = 0;
      this.selected = 0;
      this.events = [];
      this.castle = {
        x: 79, y: 43, hp: this.stage.hp, maxHp: this.stage.hp,
        volleyIn: this.stage.volleyInterval
      };
      this.duel = Boolean(this.stage.rival);
      this.target = this.castle;
      if (this.duel) {
        this.target = {x:64, y:50, hp:this.stage.hp, maxHp:this.stage.hp, volleyIn:this.stage.volleyInterval,
          pathTime:0, warpIn:18, destination:{x:55,y:67}, aimSpot:null, state:"待命"};
      }
      this.swarm = Boolean(this.stage.swarm);
      this.world=this.duel || this.swarm ? null : WORLD;
      this.fortification=this.world?MarchGame.fortress(this.castle):null;
      this.mobs=[];this.garrisonWaves=0;this.garrisonIn=4.5;this.gateOpenLeft=0;this.mobId=100;
      this.warnings=[]; this.follow=false; this.pitch=0; this.lastHurt=-10;
      this.tapAttack=false; this.tapSkill=false; this.tapEvade=null; this.aimDistance=20; this.captain=0; this.input={}; this.yaw=0; this.units = CLASS_ORDER.map((type, id) => makeUnit(id, type, this.stageIndex));
      if (this.swarm) {
        this.wave=0; this.defeated=0; this.spawnWave();
      }
      for(const u of this.units) u.order={x:this.target.x,y:this.target.y};
      return this;
    }

    spawnWave() {
      this.wave++;
      this.priority=null;
      this.mobs=Array.from({length:this.wave+1},(_,i)=>{
        const bow=i%2===1;
        const hp=bow?110:160;
        return {id:i,x:70+i%2*8,y:28+i*13,hp,maxHp:hp,bow,cooldown:1+i*.3,aimSpot:null,
          action:'march',state:'接近中',dodgeIn:1.8+i*.7,dodgeLeft:0};
      });
      this.target=this.mobs[0];
    }

    advanceGarrison(dt) {
      if(!this.world || !this.castle.hp)return;
      const wasOpen=this.gateOpenLeft>0;
      this.gateOpenLeft=Math.max(0,this.gateOpenLeft-dt);
      const gate=this.fortification.gate;
      // Hold a closing gate while a body is in its doorway.
      if(wasOpen && this.gateOpenLeft===0 && [...this.units,...this.mobs].some(u=>u.hp && Math.abs(u.x-gate.x)<.85 && u.y>gate.y-.7 && u.y<gate.y+gate.d+.7))this.gateOpenLeft=.2;
      const engaged=this.units.some(u=>u.hp && distance(u,this.castle)<34);
      if(!engaged || this.garrisonWaves>=2+this.stageIndex)return;
      this.garrisonIn=Math.max(0,this.garrisonIn-dt);
      if(this.garrisonIn || this.mobs.filter(m=>m.hp).length>=5)return;
      this.garrisonWaves++;this.garrisonIn=18-this.stageIndex*2;this.gateOpenLeft=3.5;
      const count=this.stageIndex===2?3:2;
      for(let i=0;i<count;i++) {
        const bow=i===count-1,hp=bow?48+this.stageIndex*8:68+this.stageIndex*10;
        this.mobs.push({id:this.mobId++,x:this.castle.x+1+i*.6,y:this.castle.y+(i-(count-1)/2)*1.1,
          hp,maxHp:hp,bow,cooldown:1.3+i*.3,aimSpot:null,action:'march',state:'出城迎战',
          exiting:true,dodgeIn:2+i*.5,dodgeLeft:0});
      }
      this.emit('sortie','城门开启 · 守军出击',null,this.castle);
    }

    advanceSwarm(dt) {
      const hero=this.units[this.captain];
      for (const mob of this.mobs) {
        if (!mob.hp || !hero.hp) continue;
        if(mob.exiting) {
          this.moveUnit(mob,mob.x-3.7*dt,mob.y);
          mob.action='march';mob.state='出城迎战';
          if(mob.x<this.fortification.gate.x-.9)mob.exiting=false;
          continue;
        }
        const victim=this.units.filter(u=>u.hp).sort((a,b)=>distance(mob,a)-distance(mob,b))[0];
        const gap=distance(mob,victim);
        const range=mob.bow?11:3.2;
        mob.heading=Math.atan2((victim.y-mob.y)/ASPECT,victim.x-mob.x);
        mob.cooldown=Math.max(0,mob.cooldown-dt);
        if(this.enemyDodge(mob,victim,dt))continue;
        if(mob.windup) {
          mob.windup.left-=dt;mob.action='windup';mob.state=mob.bow?'拉弓瞄准':'举剑蓄力';
          if(mob.windup.left<=0) {
            const spot=mob.aimSpot;mob.swing=this.elapsed;
            for(const u of this.units)if(u.hp && distance(u,spot)<2.4)
              this.hurtUnit(u,mob.bow?14:16,mob,mob.bow?'弓兵射击':'盾兵挥砍',mob.bow?'arrow':'melee');
            mob.windup=null;mob.aimSpot=null;mob.cooldown=mob.bow?2.4:1.65;
            mob.action='attack';mob.state='攻击后收势';
          }
          continue;
        }
        if(mob.cooldown<.1 && gap<=range && this.lineOfSight(mob,victim)) {
          mob.aimSpot={x:victim.x,y:victim.y};mob.windup={left:mob.bow?.85:.65,total:mob.bow?.85:.65};
          mob.action='windup';mob.state=mob.bow?'拉弓瞄准':'举剑蓄力';continue;
        }
        const recovery=this.elapsed-(mob.swing??-10)<.3;
        if(recovery){mob.action='recover';mob.state='攻击后收势';continue;}
        const advance=gap>range*.92?1:mob.bow && gap<7?-1:0;
        const flank=(mob.id%2?1:-1)*(mob.bow?1.5:1.05);
        const goal=this.route(mob,victim),routed=distance(goal,victim)>.1;
        const speed=mob.bow?2.5:3.1,a=routed?Math.atan2((goal.y-mob.y)/ASPECT,goal.x-mob.x):mob.heading;
        const forward=routed?1:advance,lateral=routed?0:flank;
        this.moveUnit(mob,mob.x+dt*(Math.cos(a)*forward*speed-Math.sin(a)*lateral),
          mob.y+ASPECT*dt*(Math.sin(a)*forward*speed+Math.cos(a)*lateral));
        mob.action=advance<0?'retreat':advance?'march':'strafe';
        mob.state=advance<0?'后撤拉距':advance?'绕侧接近':'侧步游走';
      }
      if(!this.swarm)return;
      const nearest=this.mobs.filter(m=>m.hp).sort((a,b)=>distance(a,hero)-distance(b,hero))[0];
      const priority=this.mobs[this.priority];
      this.target=priority?.hp && distance(priority,hero)<=TYPES[hero.type].range ? priority : nearest || this.target;
    }

    start() {
      if (this.phase !== "ready") return false;
      this.yaw=Math.atan2((this.target.y-this.units[this.captain].y)/ASPECT,this.target.x-this.units[this.captain].x);
      this.phase = "running";
      this.units[this.captain].nextSkill=0;
      for (const unit of this.units) unitAction(unit, "march", "行军中");
      this.emit("launch", "小队已出发");
      return true;
    }

    select(id) {
      if (!Number.isInteger(id) || !this.units[id]) return false;
      this.selected = id;
      return true;
    }

    setType(id, type) {
      if (this.phase !== "ready" || !this.units[id] || !Object.hasOwn(TYPES, type)) return false;
      const old = this.units[id];
      const next = makeUnit(id, type, this.stageIndex);
      this.units[id] = Object.assign(next, {heading: old.heading, skillDelay: old.skillDelay, order:old.order});
      return true;
    }

    canOrder(id) {
      return (this.phase === "ready" || this.phase === "command") && this.units[id]?.hp > 0;
    }

    aim(id, x, y) {
      if (!this.canOrder(id) || !Number.isFinite(x) || !Number.isFinite(y)) return false;
      const unit = this.units[id];
      const tx = clamp(x, 0, 100);
      const ty = clamp(y, 0, 100);
      if (distance(unit, {x: tx, y: ty}) < 0.45) return false;
      unit.order={x:tx,y:ty};
      this.follow=false;
      unit.heading = Math.atan2((ty - unit.y) / ASPECT, tx - unit.x);
      if (this.duel && this.phase === "command") {
        const direction = Math.atan2((this.target.y-unit.y)/ASPECT,this.target.x-unit.x);
        unit.dodgeLeft = Math.cos(unit.heading-direction)<0.4 ? 3 : 0;
      }
      if (this.mobs.length) {
        this.priority=this.mobs.find(m=>m.hp && distance(m,{x:tx,y:ty})<3)?.id ?? null;
      }
      this.emit("aim", unit.name + "已转向", unit, {x: tx, y: ty});
      return true;
    }

    setSkillDelay(id, seconds) {
      if (!this.canOrder(id) || ![0, 3, 6].includes(seconds)) return false;
      const unit = this.units[id];
      if (unit.skillDelay !== seconds) {
        unit.skillDelay = seconds;
        if (unit.castWait !== null) unit.castWait = seconds;
      }
      return true;
    }

    togglePause() {
      if (this.phase !== "running" && this.phase !== "command") return false;
      this.paused = !this.paused;
      return this.paused;
    }

    resumeCommand() {
      if (this.phase !== "command") return false;
      this.phase = "running";
      this.commandLeft = 0;
      this.commandIn = COMMAND_INTERVAL;
      this.emit("march", "小队继续行军");
      return true;
    }

    emit(kind, text, unit = null, target = null, amount = 0) {
      this.events.push({
        id: ++this.eventId, kind, text, t: this.elapsed, unitId: unit?.bow !== undefined ? null : unit?.id ?? null,
        x: unit?.x ?? this.target.x, y: unit?.y ?? this.target.y,
        tx: target?.x ?? this.target.x, ty: target?.y ?? this.target.y, amount
      });
      if (this.events.length > 80) this.events.shift();
    }

    // A fixed maximum step prevents fast-forward and low frame rates from
    // skipping a target or a command window. Skill and movement clocks freeze
    // together while orders are being issued.
    tick(seconds) {
      if (!Number.isFinite(seconds) || seconds <= 0 || this.paused) return;
      let left = seconds;
      while (left > 1e-8) {
        if (this.phase === "command") {
          const step = Math.min(left, this.commandLeft);
          left -= step;
          this.commandLeft -= step;
          if (this.commandLeft < 1e-8) this.resumeCommand();
          continue;
        }
        if (this.phase !== "running") return;
        const step = Math.min(left, 1 / 30, this.commandIn);
        left -= step;
        this.elapsed += step;
        this.commandIn -= step;
        if(this.tapEvade){this.beginEvade(this.tapEvade);this.tapEvade=null;}
        this.advanceGarrison(step);
        if (this.mobs.length) this.advanceSwarm(step);
        if (this.duel) this.moveRival(step);
        for (const unit of this.units) {
          if (unit.hp<=0 || this.target.hp<=0) continue;
          if(unit.id===this.captain) this.controlHero(unit,step);
          else this.advanceUnit(unit,step);
        }
        if (!this.swarm && this.target.hp > 0) {
          if (this.duel) this.rivalAttack(step);
          else this.defend(step);
        }
        if (this.swarm && !this.target.hp) {
          const next=this.mobs.find(m=>m.hp);
          if (next) this.target=next;
          else if (this.wave<3) this.spawnWave();
        }
        if (this.swarm && this.defeated===9) this.finish("won","林道已肃清");
        else if (!this.swarm && this.target.hp <= 0) this.finish("won", this.duel ? "对手认输" : "城门已攻破");
        else if (this.units[this.captain].hp<=0) this.finish("lost", "小队已撤退");
        else if (this.elapsed + 1e-8 >= this.stage.limit) this.finish("lost", this.duel ? "决斗时限已到" : "攻城时限已到");
        else if (this.commandIn < 1e-8) {
          this.phase = "command";
          this.commandIn = 0;
          this.commandLeft = COMMAND_DURATION;
          this.commandCount++;
          this.emit("command", "指挥时机已到");
        }
      }
    }

    controlHero(u,dt) {
      const k=this.input, t=TYPES[u.type];
      this.yaw+=(k.turn||0)*2.3*dt;
      u.heading=this.yaw;
      let f=k.forward||0, side=k.side||0;
      if(this.tapEvade){this.beginEvade(this.tapEvade);this.tapEvade=null;}
      u.evadeCooldown=Math.max(0,u.evadeCooldown-dt);
      u.staminaWait=Math.max(0,u.staminaWait-dt);
      if(!u.evade && !u.staminaWait)u.stamina=Math.min(100,u.stamina+22*dt);
      u.chargeLeft=Math.max(0,u.chargeLeft-dt);
      if(u.chargeLeft>0)f=Math.max(1,f);
      const stride=4.5*(u.chargeLeft>0?1.85:1)*dt/Math.max(1,Math.hypot(f,side));
      if(u.evade) {
        const e=u.evade,progress=e.age/e.total,speed=e.kind==='slide'?13*(1-progress*.6):11;
        this.moveUnit(u,u.x+e.dx*speed*dt,u.y+e.dy*speed*dt*ASPECT);
        e.age+=dt;e.left=Math.max(0,e.left-dt);if(e.left<1e-8)u.evade=null;
      }else this.moveUnit(u,u.x+stride*(f*Math.cos(this.yaw)-side*Math.sin(this.yaw)),
        u.y+ASPECT*stride*(f*Math.sin(this.yaw)+side*Math.cos(this.yaw)));
      u.nextAttack=Math.max(0,u.nextAttack-dt);
      u.nextSkill=Math.max(0,u.nextSkill-dt);
      unitAction(u,"commanding","统领中");
      const skill=(k.skill || this.tapSkill) && !u.nextSkill;
      const attack=k.attack || this.tapAttack;this.tapAttack=false;this.tapSkill=false;
      const rolling=u.evade?.kind==='roll';
      if(skill && !rolling)this.heroSkill(u);
      this.advanceHeroSkills(u,dt);
      // Basic attacks and skills have separate timers and can overlap.
      if(attack && !u.nextAttack && !rolling) {
        u.swing=this.elapsed;u.nextAttack=t.interval;
        u.attackAnimation={age:0,type:u.type,hitAt:u.type==='ranger'?.26:.18,duration:u.type==='ranger'?.74:.66,struck:false};
        this.emit('swing',u.name+'准备普通攻击',u,u);
      }
      this.advanceHeroAttack(u,dt);
    }

    advanceHeroAttack(u,dt) {
      const a=u.attackAnimation;if(!a)return;
      a.age+=dt;
      if(!a.struck && a.age>=a.hitAt) {
        a.struck=true;u.shotAt=this.elapsed;
        const t=TYPES[a.type],enemy=this.frontEnemies(u,t.range+1,a.type==='guard'?.72:.94)[0];
        if(enemy){if(this.swarm)this.target=enemy;this.hitTarget('attack',u,t.damage,u.name+'普通攻击',enemy);}
        else if(a.type!=='guard')this.emit('shot',u.name+'普通攻击',u,this.skillAim(u));
      }
      if(a.age>=a.duration)u.attackAnimation=null;
    }

    beginEvade(kind) {
      const u=this.units[this.captain],cost=kind==='slide'?28:36;
      if(!['slide','roll'].includes(kind) || this.phase!=='running' || this.paused || !u.hp || u.evade || u.evadeCooldown>0 || u.stamina<cost)return false;
      const f=this.input.forward||0,side=this.input.side||0;
      const angle=this.yaw+(f||side?Math.atan2(side,f):0),total=kind==='slide'?.7:.52;
      u.evade={kind,total,left:total,age:0,dx:Math.cos(angle),dy:Math.sin(angle)};
      u.stamina-=cost;u.staminaWait=1;u.evadeCooldown=1.05;u.chargeLeft=0;
      if(kind==='roll')u.attackAnimation=null;
      this.emit('evade',kind==='slide'?'滑铲':'翻滚',u,u);return true;
    }

    hurtUnit(u,amount,source,text,kind='area') {
      const e=u.evade;
      const avoided=e && (e.kind==='roll' && e.age<.28 || e.kind==='slide' && e.age<.5 && kind==='arrow');
      const damage=avoided?0:Math.min(u.hp,amount);u.hp-=damage;
      this.emit('volley',avoided?'闪避成功':text,source,u,damage);
      if(damage){u.hurtAt=this.elapsed;if(u.id===this.captain)this.lastHurt=this.elapsed;}
      if(!u.hp)unitAction(u,'down','已退场');return damage;
    }

    enemyDodge(foe,victim,dt) {
      foe.dodgeIn=Math.max(0,(foe.dodgeIn??2)-dt);
      const hero=this.units[this.captain],gap=distance(foe,hero);
      const danger=hero.meteor && distance(foe,hero.meteor)<4.5 || hero.chargeLeft>0 && gap<8 ||
        hero.burstShots>0 && gap<21 || this.elapsed-(hero.swing??-10)<.25 && gap<7;
      if(!foe.dodgeLeft && !foe.dodgeIn && danger) {
        const a=Math.atan2((victim.y-foe.y)/ASPECT,victim.x-foe.x)+(foe.id%2?1:-1)*Math.PI/2;
        foe.dodgeDX=Math.cos(a);foe.dodgeDY=Math.sin(a);foe.dodgeLeft=.42;foe.dodgeIn=5.5;
        if(foe.aimSpot && Number.isFinite(foe.volleyIn))foe.volleyIn=Math.max(2,foe.volleyIn);
        foe.windup=null;foe.aimSpot=null;foe.cooldown=Math.max(foe.cooldown||0,.6);
      }
      if(foe.dodgeLeft>0) {
        const t=Math.min(dt,foe.dodgeLeft);foe.dodgeLeft=Math.max(0,foe.dodgeLeft-t);
        this.moveUnit(foe,foe.x+foe.dodgeDX*9*t,foe.y+foe.dodgeDY*9*t*ASPECT);
        foe.action='dodge';foe.state='侧翻闪避';return true;
      }
      return false;
    }

    frontEnemies(u,reach,cosine=.94) {
      return this.enemies().filter(m=>m.hp>0 && distance(u,m)<=reach &&
        Math.cos(Math.atan2((m.y-u.y)/ASPECT,m.x-u.x)-this.yaw)>cosine && this.lineOfSight(u,m)).sort((a,b)=>distance(u,a)-distance(u,b));
    }

    enemies(){return this.swarm?this.mobs:this.world?[...this.mobs,this.castle]:[this.target];}

    unitTarget(unit) {
      if(!this.world)return this.target;
      const foes=this.mobs.filter(m=>m.hp && distance(unit,m)<18 && this.lineOfSight(unit,m));
      const priority=foes.find(m=>m.id===this.priority);
      return priority || foes.sort((a,b)=>distance(unit,a)-distance(unit,b))[0] || this.castle;
    }

    skillAim(u) {
      const reach=TYPES[u.type].range+4;
      const enemy=Math.abs(this.pitch)<.22?this.frontEnemies(u,reach,.97)[0]:null;
      if(enemy)return {x:enemy.x,y:enemy.y};
      const gap=clamp(this.aimDistance,3,reach);
      return {x:clamp(u.x+Math.cos(this.yaw)*gap,2,97),y:clamp(u.y+Math.sin(this.yaw)*gap*ASPECT,4,96)};
    }

    heroSkill(u) {
      const t=TYPES[u.type];u.nextSkill=t.cooldown;u.skillSwing=this.elapsed;
      if(u.type==='guard') {
        u.chargeLeft=2;u.chargeHits=new Set();
        this.emit('skill',t.skill,u,u);
      }else if(u.type==='ranger') {
        u.burstShots=3;u.burstIn=0;
        this.emit('skill',t.skill,u,u);
      }else {
        u.meteor={...this.skillAim(u),left:.55};
        this.emit('cast',t.skill,u,u.meteor);
      }
    }

    advanceHeroSkills(u,dt) {
      const t=TYPES[u.type];
      if(u.chargeLeft>0)for(const enemy of this.frontEnemies(u,t.range+1,.72)) {
        if(u.chargeHits?.has(enemy))continue;
        u.chargeHits?.add(enemy);this.skillHit(u,enemy,t.power);
      }
      if(u.burstShots>0) {
        u.burstIn-=dt;
        while(u.burstShots>0 && u.burstIn<=0) {
          u.burstShots--;u.burstIn+=.16;u.swing=this.elapsed;u.shotAt=this.elapsed;
          const enemy=this.frontEnemies(u,t.range+4,.94)[0];
          if(enemy)this.skillHit(u,enemy,t.power/3);
          else this.emit('shot',t.skill,u,this.skillAim(u));
        }
      }
      if(u.meteor) {
        u.meteor.left-=dt;
        if(u.meteor.left<=0) {
          const spot=u.meteor;u.meteor=null;
          this.emit('meteor',t.skill,u,spot);
          for(const enemy of this.enemies())
            if(enemy.hp && distance(enemy,spot)<=3.5 && this.lineOfSight(u,enemy))this.skillHit(u,enemy,t.power);
        }
      }
    }

    skillHit(u,enemy,amount) {
      this.hitTarget('skill',u,amount,u.name+'释放'+TYPES[u.type].skill,enemy);
      if(enemy.aimSpot){enemy.aimSpot=null;enemy.windup=null;enemy.action='recover';enemy.volleyIn=this.stage.volleyInterval;enemy.cooldown=Math.max(enemy.cooldown||0,1.2);}
      if(!this.swarm && enemy===this.target){enemy.volleyIn=this.stage.volleyInterval;this.warnings=[];}
    }

    advanceUnit(unit, dt) {
      const entry = TYPES[unit.type];
      const foe=this.unitTarget(unit),gap = distance(unit, foe);
      unit.nextSkill = Math.max(0, unit.nextSkill - dt);
      unit.nextAttack = Math.max(0, unit.nextAttack - dt);
      unit.chargeLeft = Math.max(0, unit.chargeLeft - dt);

      unit.dodgeLeft = Math.max(0,(unit.dodgeLeft || 0)-dt);
      const hero=this.units[this.captain];
      const regroup=this.follow && distance(unit,hero)>5;
      const threat=this.warnings.find(w=>distance(unit,w)<w.radius+.8);
      const inReach = gap <= entry.range && !unit.dodgeLeft && !regroup && !threat;
      const skillInReach = unit.type === "guard" || gap <= entry.range + 1.5;
      if (!unit.nextSkill && skillInReach && !regroup && !threat) {
        if (unit.castWait === null) unit.castWait = unit.skillDelay;
        unit.castWait -= dt;
        if (unit.castWait <= 0) this.cast(unit, entry, gap,foe);
      }
      if (foe.hp <= 0) return;
      if (inReach) {
        unitAction(unit, "attack", this.duel || this.swarm ? "交锋中" : "攻城中");
        if (!unit.nextAttack) {
          this.hitTarget("attack", unit, entry.damage, unit.name + (foe===this.castle?"击中城门":"命中敌军"),foe);
          unit.nextAttack = entry.interval;
        }
        return;
      }

      const mageRest = unit.type === "mage" && (this.elapsed + unit.id * 0.37) % 4.4 > 3.55;
      if (mageRest) {
        unitAction(unit, "channel", "聚星中");
        return;
      }
      const weave = unit.type === "ranger" ? 0.40 * Math.sin(this.elapsed * 1.52 + unit.id) : 0;
      const stride = entry.speed * (unit.chargeLeft > 0 ? 1.85 : 1) * dt;
      let goal=unit.order;
      if(this.world && foe!==this.castle && !this.follow)goal=foe;
      if(this.follow)goal={x:hero.x-2.4*Math.cos(this.yaw)+(unit.id===1?-2:2)*Math.sin(this.yaw),
        y:hero.y-4.7*Math.sin(this.yaw)+(unit.id===1?4:-4)*Math.cos(this.yaw)};
      if(threat) {
        const a=Math.atan2((unit.y-threat.y)/ASPECT,unit.x-threat.x)+unit.id*.3;
        goal={x:unit.x+Math.cos(a)*4,y:unit.y+Math.sin(a)*8};
      }
      if(goal){
        const remaining=distance(unit,goal);
        if(remaining<.6){unitAction(unit,"waiting","驻守中");return;}
        goal=this.route(unit,goal);
        unit.heading=Math.atan2((goal.y-unit.y)/ASPECT,goal.x-unit.x);
      }
      const steer=this.world && Math.abs(unit.x-this.world.riverX(unit.y))<11?0:weave;
      const nextX = unit.x + Math.cos(unit.heading + steer) * stride;
      const nextY = unit.y + Math.sin(unit.heading + steer) * stride * ASPECT;
      // The map edge holds a lost unit in place until the player redirects it.
      const bounded = nextX < 3 || nextX > 95 || nextY < 6 || nextY > 94;
      if (bounded) {
        unitAction(unit, "waiting", "等待转向");
        return;
      }
      this.moveUnit(unit,nextX,nextY);
      if (unit.chargeLeft > 0) unitAction(unit, "charge", "冲锋中");
      else unitAction(unit, "march", "行军中");
    }

    cast(unit, entry, gap,foe=this.target) {
      unit.nextSkill = entry.cooldown;
      unit.castWait = null;
      if (unit.type === "guard" && gap > entry.range + 1.5) {
        unit.chargeLeft = 2;
        this.emit("skill", unit.name + "发动" + entry.skill, unit, unit);
      } else {
        this.hitTarget("skill", unit, entry.power, unit.name + "释放" + entry.skill,foe);
        // Timing a skill into a warning interrupts the castle's next volley.
        if (foe.aimSpot || foe===this.castle && foe.volleyIn < 1.4) {
          foe.volleyIn = this.stage.volleyInterval;foe.windup=null;foe.aimSpot=null;
          if(foe===this.castle)this.warnings=[];
          this.emit("interrupt","成功打断",unit,foe);
        }
      }
    }

    hitTarget(kind, unit, amount, text, target=this.target) {
      const dealt = Math.min(target.hp, amount);
      target.hp -= dealt;
      if(kind==='attack')unit.swing=this.elapsed;
      if(dealt)target.hurtAt=this.elapsed;
      if(dealt && unit.id===this.captain)unit.lastHit=this.elapsed;
      if(this.swarm && dealt && !target.hp)this.defeated++;
      this.emit(kind, text, unit, target, dealt);
    }

    moveRival(dt) {
      const foe=this.target;
      const victim=this.units.filter(u=>u.hp).sort((a,b)=>distance(a,foe)-distance(b,foe))[0];
      if(!victim)return;
      foe.heading=Math.atan2((victim.y-foe.y)/ASPECT,victim.x-foe.x);
      if(this.enemyDodge(foe,victim,dt))return;
      if (this.stage.portrait === "hunter") {
        if(!foe.aimSpot) {
          foe.pathTime+=dt;
          const gap=distance(foe,victim),forward=gap<9?-2.8:gap>17?2:0,side=Math.sin(foe.pathTime*.6)>0?1.6:-1.6,a=foe.heading;
          this.moveUnit(foe,foe.x+dt*(Math.cos(a)*forward-Math.sin(a)*side),foe.y+dt*ASPECT*(Math.sin(a)*forward+Math.cos(a)*side));
          foe.action=forward<0?'retreat':'strafe';foe.state=forward<0?'后撤拉距':'侧步游走';
        }else {foe.action='windup';foe.state='拉弓瞄准';}
      } else {
        foe.warpIn-=dt;
        if (foe.warpIn<=0) {
          const previous={x:foe.x,y:foe.y};
          Object.assign(foe,foe.destination);
          foe.destination=previous;
          foe.warpIn+=18;
          foe.action='dodge';
        }
        else foe.action=foe.aimSpot?'windup':'ready';
        foe.state=foe.aimSpot ? "星落蓄力" : "换位倒计时 "+Math.ceil(foe.warpIn)+" 秒";
      }
    }

    rivalAttack(dt) {
      const foe=this.target, hero=this.units[this.captain];
      const victim=this.units.filter(u=>u.hp).sort((a,b)=>distance(a,foe)-distance(b,foe))[0];
      if(foe.dodgeLeft>0)return;
      if (!foe.aimSpot && (!victim || distance(victim,foe)>26)) return;
      foe.volleyIn-=dt;
      if (foe.volleyIn<=1.6 && !foe.aimSpot) foe.aimSpot={x:victim.x,y:victim.y};
      if (foe.volleyIn>0) return;
      let hit=false;
      for(const u of this.units)if(u.hp && distance(u,foe.aimSpot)<=3.4) {
        this.hurtUnit(u,this.stage.volleyDamage,null,this.stage.skill+'命中',this.stage.portrait==='hunter'?'arrow':'area');hit=true;
      }
      if(!hit)this.emit("volley","成功闪避",null,foe.aimSpot);
      foe.aimSpot=null;
      foe.volleyIn=this.stage.volleyInterval;
      foe.swing=this.elapsed;foe.action='attack';
    }

    defend(dt) {
      const nearby=this.units.filter(u=>u.hp && distance(u,this.target)<32)
        .sort((a,b)=>distance(a,this.target)-distance(b,this.target));
      if(!nearby.length && !this.warnings.length)return;
      this.target.volleyIn = Math.max(0, this.target.volleyIn - dt);
      if(this.target.volleyIn<1.65 && !this.warnings.length) {
        this.warnings=nearby.slice(0,this.stageIndex===2?3:2).map(u=>({x:u.x,y:u.y,radius:3.1}));
      }
      if (this.target.volleyIn > 0) return;
      for(const spot of this.warnings) {
        for(const u of this.units) if(u.hp && distance(u,spot)<=spot.radius) {
          this.hurtUnit(u,this.stage.volleyDamage,null,'城头箭雨','area');
        }
      }
      this.warnings=[];
      this.target.volleyIn = this.stage.volleyInterval;
    }

    route(unit,goal) {
      if(!this.world)return goal;
      const w=this.world,b=w.bridge,side=unit.x<w.riverX(unit.y)?-1:1;
      const other=goal.x<w.riverX(goal.y)?-1:1;
      if(unit.x>=b.left && unit.x<=b.right && Math.abs(unit.y-b.y)<b.halfWidth)
        return {x:other<0?b.left-1:b.right+1,y:b.y};
      if(side===other && !w.water(unit.x,unit.y))return goal;
      if(Math.abs(unit.y-b.y)>1.2)return {x:side<0?b.left-1:b.right+1,y:b.y};
      return {x:side<0?b.right+1:b.left-1,y:b.y};
    }

    moveUnit(unit,x,y) {
      x=clamp(x,2,97);y=clamp(y,4,96);
      // Substeps prevent a slide, roll or low frame rate from tunnelling through a wall.
      const steps=Math.max(1,Math.ceil(distance(unit,{x,y})/.22)),dx=(x-unit.x)/steps,dy=(y-unit.y)/steps;
      for(let i=0;i<steps;i++) {
        const nx=unit.x+dx,ny=unit.y+dy;
        if(this.walkable(nx,ny)){unit.x=nx;unit.y=ny;continue;}
        if(this.walkable(unit.x,ny))unit.y=ny;
        if(this.walkable(nx,unit.y))unit.x=nx;
      }
    }

    solidParts() {
      if(!this.fortification)return [];
      const f=this.fortification;
      return [...f.walls,...f.towers.map(([x,y])=>({x:x-1.8,y:y-2.6,w:3.6,d:5.2})),...(this.gateOpenLeft>0 || !this.castle.hp?[]:[f.gate])];
    }

    walkable(x,y) {
      if(this.world && !this.world.walkable(x,y))return false;
      const r=.48;
      return !this.solidParts().some(b=>x>b.x-r && x<b.x+b.w+r && y>b.y-r*ASPECT && y<b.y+b.d+r*ASPECT);
    }

    lineOfSight(a,b) {
      if(!this.fortification || b===this.castle)return true;
      const dx=b.x-a.x,dy=b.y-a.y;
      return !this.solidParts().some(box=>{
        let low=0,high=1;
        for(const [origin,delta,min,max] of [[a.x,dx,box.x,box.x+box.w],[a.y,dy,box.y,box.y+box.d]]) {
          if(Math.abs(delta)<1e-8){if(origin<min || origin>max)return false;}
          else {const p=(min-origin)/delta,q=(max-origin)/delta;low=Math.max(low,Math.min(p,q));high=Math.min(high,Math.max(p,q));if(low>high)return false;}
        }
        return high>0 && low<1;
      });
    }

    finish(phase, text) {
      this.phase = phase;
      this.paused = false;
      this.commandLeft = 0;
      this.emit(phase, text);
    }
  }

  globalThis.MarchGame = MarchGame;
})();
