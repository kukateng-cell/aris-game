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
      skillDescription: "冲锋加速两秒，近身时重击城门。",
      hp: 185, speed: 2.04, range: 3.3, damage: 26, interval: 1.65, cooldown: 9, power: 56
    },
    ranger: {
      name: "森林游侠", role: "远程", skill: "穿云连射", color: "#507851",
      description: "沿前进方向左右穿行，进入射程后驻足射击。",
      skillDescription: "向射程内的城门释放一轮穿云箭。",
      hp: 130, speed: 2.45, range: 13.8, damage: 18, interval: 1.32, cooldown: 8, power: 45
    },
    mage: {
      name: "星辉法师", role: "法术", skill: "星陨术", color: "#70659a",
      description: "行走数步后短暂停留吟唱，在远处发射星芒。",
      skillDescription: "从远处召唤落星，重创城门。",
      hp: 115, speed: 2.12, range: 17, damage: 26, interval: 2.2, cooldown: 10, power: 79
    }
  };
  const STAGES = [
    {name: "灰石关隘", hp: 1000, limit: 65, volleyDamage: 13, volleyInterval: 6},
    {name: "雾松要塞", hp: 1230, limit: 86, volleyDamage: 19, volleyInterval: 5.3},
    {name: "王冠堡垒", hp: 1520, limit: 90, volleyDamage: 22, volleyInterval: 4.6},
    {name:"林间追影", rival:"逐风猎手", portrait:"hunter", skill:"定点飞矢", hp:285, limit:78, volleyInterval:6, volleyDamage:16,
      chapter:"决斗试炼 I", region:"风铃猎场", english:"The Windrunner", fort:"逐风猎手", art:"arena.webp",
      description:"迎战逐风猎手。预判她的巡游路线，趁她停步瞄准时逼近。",
      tactic:"猎手的红圈会锁定你当时的位置。瞄准期间她会停步，适合切入近战。"},
    {name:"镜星之环", rival:"星镜术士", portrait:"oracle", skill:"回响星落", hp:360, limit:92, volleyInterval:8, volleyDamage:24,
      chapter:"决斗试炼 II", region:"古石星阵", english:"The Astral Mirror", fort:"星镜术士", art:"arena.webp",
      description:"挑战星镜术士。观察下一枚发光符印，提前赶到他的换位地点。",
      tactic:"术士每 18 秒在两枚符印间换位。星落蓄力时用技能命中他，即可打断。"},
    {name:"林道遭遇战", swarm:true, hp:9, limit:110, chapter:"遭遇战", region:"北境林道", english:"Woodland Skirmish", art:"arena.webp", fort:"林道巡兵",
      description:"独自迎战三波巡兵。盾兵会逼近，弓兵会停在远处射击；击退全部九名小兵即可获胜。"}
  ];
  const SPAWNS = [
    {x: 23, y: 57, heading: -0.5},
    {x: 18, y: 65, heading: 0.14},
    {x: 25, y: 72, heading: -0.17}
  ];
  const CLASS_ORDER = ["guard", "ranger", "mage"];
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) / ASPECT);
  const unitAction = (unit, action, status) => Object.assign(unit, {action, status});

  function makeUnit(id, type, stageIndex) {
    const entry = TYPES[type];
    const spawn = SPAWNS[id];
    return {
      id, type, name: entry.name, x: spawn.x, y: spawn.y,
      heading: spawn.heading + stageIndex * (id === 2 ? 0.04 : -0.035),
      hp: entry.hp, maxHp: entry.hp, action: "ready", status: "待命",
      nextSkill: type === "guard" ? 5 : 0,
      skillDelay: 0, castWait: null, nextAttack: 0, chargeLeft: 0
    };
  }

  class MarchGame {
    static types = TYPES;
    static stages = STAGES;
    static aspect = ASPECT;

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
      this.units = (this.duel || this.swarm ? ["guard"] : CLASS_ORDER).map((type, id) => makeUnit(id, type, this.stageIndex));
      if (this.swarm) {
        this.wave=0; this.defeated=0; this.spawnWave();
      }
      return this;
    }

    spawnWave() {
      this.wave++;
      this.priority=null;
      this.mobs=Array.from({length:this.wave+1},(_,i)=>{
        const bow=i%2===1;
        const hp=bow?32:47;
        return {id:i,x:76+i%2*8,y:30+i*13,hp,maxHp:hp,bow,cooldown:1+i*.3};
      });
      this.target=this.mobs[0];
    }

    advanceSwarm(dt) {
      const hero=this.units[0];
      let nearest=null;
      for (const mob of this.mobs) {
        if (!mob.hp || !hero.hp) continue;
        const gap=distance(mob,hero);
        const range=mob.bow?9:2.9;
        mob.cooldown=Math.max(0,mob.cooldown-dt);
        if (gap>range) {
          const stride=Math.min(gap-range,dt*(mob.bow?1.65:2.35));
          mob.x+=(hero.x-mob.x)*stride/gap;
          mob.y+=(hero.y-mob.y)*stride/gap;
        } else if (!mob.cooldown) {
          const damage=Math.min(hero.hp,mob.bow?4:5);
          hero.hp-=damage;
          mob.cooldown=mob.bow?3.6:3.1;
          this.emit("volley",mob.bow?"弓兵射击":"盾兵挥砍",mob,hero,damage);
          if (!hero.hp) unitAction(hero,"down","已退场");
        }
        if (!nearest || distance(mob,hero)<distance(nearest,hero)) nearest=mob;
      }
      const priority=this.mobs[this.priority];
      this.target=priority?.hp && distance(priority,hero)<=TYPES[hero.type].range ? priority : nearest;
    }

    start() {
      if (this.phase !== "ready") return false;
      this.phase = "running";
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
      this.units[id] = Object.assign(next, {heading: old.heading, skillDelay: old.skillDelay});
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
      unit.heading = Math.atan2((ty - unit.y) / ASPECT, tx - unit.x);
      if (this.duel && this.phase === "command") {
        const direction = Math.atan2((this.target.y-unit.y)/ASPECT,this.target.x-unit.x);
        unit.dodgeLeft = Math.cos(unit.heading-direction)<0.4 ? 3 : 0;
      }
      if (this.swarm) {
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
        if (this.swarm) this.advanceSwarm(step);
        if (this.duel) this.moveRival(step);
        for (const unit of this.units) {
          if (unit.hp > 0 && this.target.hp > 0) this.advanceUnit(unit, step);
        }
        if (!this.swarm && this.target.hp > 0) {
          if (this.duel) this.rivalAttack(step);
          else this.defend(step);
        }
        if (this.swarm && !this.target.hp) {
          this.defeated++;
          const next=this.mobs.find(m=>m.hp);
          if (next) this.target=next;
          else if (this.wave<3) this.spawnWave();
        }
        if (this.swarm && this.defeated===9) this.finish("won","林道已肃清");
        else if (!this.swarm && this.target.hp <= 0) this.finish("won", this.duel ? "对手认输" : "城门已攻破");
        else if (!this.units.some(unit => unit.hp > 0)) this.finish("lost", "小队已撤退");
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

    advanceUnit(unit, dt) {
      const entry = TYPES[unit.type];
      const gap = distance(unit, this.target);
      unit.nextSkill = Math.max(0, unit.nextSkill - dt);
      unit.nextAttack = Math.max(0, unit.nextAttack - dt);
      unit.chargeLeft = Math.max(0, unit.chargeLeft - dt);

      unit.dodgeLeft = Math.max(0,(unit.dodgeLeft || 0)-dt);
      const inReach = gap <= entry.range && !unit.dodgeLeft;
      const skillInReach = unit.type === "guard" || gap <= entry.range + 1.5;
      if (!unit.nextSkill && skillInReach) {
        if (unit.castWait === null) unit.castWait = unit.skillDelay;
        unit.castWait -= dt;
        if (unit.castWait <= 0) this.cast(unit, entry, gap);
      }
      if (this.target.hp <= 0) return;
      if (inReach) {
        unitAction(unit, "attack", this.duel || this.swarm ? "交锋中" : "攻城中");
        if (!unit.nextAttack) {
          this.hitTarget("attack", unit, entry.damage, unit.name + (this.duel ? "命中对手" : "击中城门"));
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
      const nextX = unit.x + Math.cos(unit.heading + weave) * stride;
      const nextY = unit.y + Math.sin(unit.heading + weave) * stride * ASPECT;
      // The map edge holds a lost unit in place until the player redirects it.
      const bounded = nextX < 3 || nextX > 95 || nextY < 6 || nextY > 94;
      if (bounded) {
        unitAction(unit, "waiting", "等待转向");
        return;
      }
      unit.x = nextX;
      unit.y = nextY;
      if (unit.chargeLeft > 0) unitAction(unit, "charge", "冲锋中");
      else unitAction(unit, "march", "行军中");
    }

    cast(unit, entry, gap) {
      unit.nextSkill = entry.cooldown;
      unit.castWait = null;
      if (unit.type === "guard" && gap > entry.range + 1.5) {
        unit.chargeLeft = 2;
        this.emit("skill", unit.name + "发动" + entry.skill, unit, unit);
      } else {
        this.hitTarget("skill", unit, entry.power, unit.name + "释放" + entry.skill);
        // Timing a skill into a warning interrupts the castle's next volley.
        if (this.duel ? this.target.aimSpot : this.target.volleyIn < 1.4) {
          this.target.volleyIn = this.stage.volleyInterval;
          if (this.duel) {
            this.target.aimSpot = null;
            this.emit("interrupt","成功打断"+this.stage.skill,unit,this.target);
          }
        }
      }
    }

    hitTarget(kind, unit, amount, text) {
      const dealt = Math.min(this.target.hp, amount);
      this.target.hp -= dealt;
      this.emit(kind, text, unit, this.target, dealt);
    }

    moveRival(dt) {
      const foe=this.target;
      if (this.stage.portrait === "hunter") {
        if (!foe.aimSpot) foe.pathTime+=dt;
        foe.x=61+3*Math.cos(foe.pathTime*.19);
        foe.y=50+13*Math.sin(foe.pathTime*.19);
        foe.state=foe.aimSpot ? "瞄准中" : "沿林巡游";
      } else {
        foe.warpIn-=dt;
        if (foe.warpIn<=0) {
          const previous={x:foe.x,y:foe.y};
          Object.assign(foe,foe.destination);
          foe.destination=previous;
          foe.warpIn+=18;
        }
        foe.state=foe.aimSpot ? "星落蓄力" : "换位倒计时 "+Math.ceil(foe.warpIn)+" 秒";
      }
    }

    rivalAttack(dt) {
      const foe=this.target, hero=this.units[0];
      if (!foe.aimSpot && distance(hero,foe)>26) return;
      foe.volleyIn-=dt;
      if (foe.volleyIn<=2.2 && !foe.aimSpot) foe.aimSpot={x:hero.x,y:hero.y};
      if (foe.volleyIn>0) return;
      const hit=distance(hero,foe.aimSpot)<=3.4;
      const damage=hit ? Math.min(hero.hp,this.stage.volleyDamage) : 0;
      hero.hp-=damage;
      this.emit("volley",hit ? this.stage.skill+"命中" : "成功闪避",null,foe.aimSpot,damage);
      if (!hero.hp) unitAction(hero,"down","已退场");
      foe.aimSpot=null;
      foe.volleyIn=this.stage.volleyInterval;
    }

    defend(dt) {
      let target = null;
      let closest = 20;
      for (const unit of this.units) {
        const gap = distance(unit, this.target);
        if (unit.hp > 0 && gap < closest) {
          closest = gap;
          target = unit;
        }
      }
      if (!target) return;
      this.target.volleyIn = Math.max(0, this.target.volleyIn - dt);
      if (this.target.volleyIn > 0) return;
      const damage = Math.min(target.hp, this.stage.volleyDamage);
      target.hp -= damage;
      this.emit("volley", "守军向" + target.name + "射击", null, target, damage);
      this.target.volleyIn = this.stage.volleyInterval;
      if (target.hp <= 0) {
        unitAction(target, "down", "已撤退");
        this.emit("down", target.name + "撤离战场", target, target);
      }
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
