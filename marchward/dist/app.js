(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const stages = [
    {chapter:"第一章", region:"北境边地", english:"Greystone Pass", fort:"石津边军", description:"石津军守在河东。你有十六名盾卫、十二名游弓和八名疾行枪兵。分派三队争夺战旗，迫使石津军让出渡口。", art:"terrain.webp"},
    {chapter:"第二章", region:"雾松高地", english:"Mistpine Hold", fort:"雾松军团", description:"雾松军在北滩集结，后续援军也将从那里到场。守住军旗，赢得苔林守望者的支持。", art:"terrain-2.webp"},
    {chapter:"第三章", region:"秋冠王领", english:"Crown Citadel", fort:"冠岭联军", description:"冠岭联军分守三线，中桥还有一支预备队。取得会战胜利，邀游骑骑士加入远征军。", art:"terrain-3.webp"}
  ].concat(MarchGame.stages.filter(s=>s.rival || s.swarm));
  const classes = {
    guard:{icon:"swords",line:"近战先锋 · 直线推进"},
    ranger:{icon:"bow",line:"远程射手 · 迂回行进"},
    mage:{icon:"spark",line:"奥术施法 · 驻足吟唱"},
    warden:{icon:'spark',line:'林地法杖 · 治疗步卒'},storm:{icon:'spark',line:'雷纹法杖 · 连锁电弧'},knight:{icon:'flag',line:'骑马骑枪 · 速度与冲击'},spearman:{icon:'swords',line:'长枪突刺 · 距离控制'}
  };
  const numerals = ["I","II","III",'IV','V'];
  const phases = {ready:"整备中",running:"行军中",command:"指挥中",won:"已攻克",lost:"已撤军"};
  const formatTime = seconds => String(Math.floor(seconds / 60)).padStart(2,"0") + ":" + String(Math.floor(seconds % 60)).padStart(2,"0");
  const elIcon = (name) => '<i aria-hidden="true">' + icon(name) + '</i>';
  let speed = 1;
  let soundEnabled = true;
  let audio;
  let best = {};
  let progress = {};
  try {
    soundEnabled = localStorage.getItem("marchward-sound") !== "off";
    best = JSON.parse(localStorage.getItem("marchward-records") || "{}") || {};
  } catch { /* Local files can run with browser storage disabled. */ }
  try {progress=JSON.parse(localStorage.getItem('marchward-progress') || '{}') || {};}catch{}
  // Earlier versions stored winning times; retain those earned unlocks.
  const legacy=Object.keys(best).filter(k=>/^\d+$/.test(k) && Number.isFinite(best[k]) && best[k]>=0).map(Number);
  const completed=[...new Set([...MarchGame.normalizeProgress(progress),...legacy])].filter(i=>i<MarchGame.stages.length);
  const practiceXP=MarchGame.normalizePractice(progress.practiceXP);
  const game = new MarchGame(MarchGame.recommendedStage(completed),{...progress,completed,practiceXP});
  let homeVisible=true,homeStage=game.recommendedFor();
  const pilot=new FirstPerson(game);
  const dialog = $("dialog");
  function saveProgress(){
    try{localStorage.setItem('marchward-progress',JSON.stringify({version:7,ranks:game.ranks,waveBest:game.waveBest,selectedType:game.chosenType,completed:game.completedStages,practiceXP:game.practiceXP,primaryUnlockedTypes:game.primaryUnlockedTypes,mobilityUnlockedTypes:game.mobilityUnlockedTypes,trainedTypes:game.trainedTypes}));return true;}catch{return false;}
  }
  function unlockText(type){return game.unlockedTypes.includes(type)?'已解锁':'通关'+MarchGame.stages[MarchGame.unlocks[type]].name+'解锁';}
  let lastPhase = game.phase;
  let lastResult = "";
  let lastCombatSound = 0;
  let lastPracticeRevision=game.practiceRevision;
  let lastFrame = performance.now();
  let lastHud = 0;
  let noticeTimer;
  const keyCache = new Map();

  function text(id, value) {
    if ($(id).textContent !== value) $(id).textContent = value;
  }
  function keyed(id, key, html) {
    if (keyCache.get(id) === key) return;
    keyCache.set(id,key);
    $(id).innerHTML = html;
  }
  function notify(message, duration=2300) {
    clearTimeout(noticeTimer);
    text("map-notice",message);
    $("map-notice").classList.add("show");
    noticeTimer = setTimeout(() => $("map-notice").classList.remove("show"), duration);
  }
  function chime(notes, volume=.035) {
    if (!soundEnabled) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio ||= new Context();
      if (audio.state === "suspended") audio.resume().catch(() => {});
      notes.forEach((frequency,i) => {
        const start = audio.currentTime + i * .085;
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(.0001,start);
        gain.gain.exponentialRampToValueAtTime(volume,start+.011);
        gain.gain.exponentialRampToValueAtTime(.0001,start+.20);
        oscillator.connect(gain).connect(audio.destination);
        oscillator.start(start);
        oscillator.stop(start+.22);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      });
    } catch { /* The simulation also runs silently. */ }
  }
  // Short, locally synthesized sounds. The player gesture that starts a battle unlocks audio.
  let noiseBuffer,lastStrike=-1,lastHurtSound=-1;
  function combatSound(e){
    if(!soundEnabled || !audio || audio.state!=='running')return;
    const now=audio.currentTime,type=game.units[0].type;
    const layer=(voice,from,to,duration,volume)=>{
      const gain=audio.createGain(),filter=voice==='noise'?audio.createBiquadFilter():null;
      const source=filter?audio.createBufferSource():audio.createOscillator();
      if(filter){
        if(!noiseBuffer){noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.35),audio.sampleRate);const samples=noiseBuffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;}
        source.buffer=noiseBuffer;filter.type='bandpass';filter.Q.value=.75;source.connect(filter);filter.connect(gain);
      }else{source.type=voice;source.connect(gain);}
      const freq=(filter||source).frequency;freq.setValueAtTime(from,now);freq.exponentialRampToValueAtTime(to,now+duration);
      gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
      gain.connect(audio.destination);source.start(now);source.stop(now+duration+.01);
      source.onended=()=>{source.disconnect();filter?.disconnect();gain.disconnect();};
    };
    if(e.impact && e.amount>0){
      if(now-lastStrike<.035)return;lastStrike=now;
      const stone=e.impact==='stone',magic=e.impact==='arcane',metal=e.impact==='metal';
      layer('noise',stone?610:metal?3400:1800,stone?180:510,.13,.19);
      layer('sine',stone?121:170,stone?42:63,.15,.13);
      if(metal||magic)layer('triangle',magic?950:1410,magic?1420:820,.19,.056);
    }else if(e.kind==='volley' && e.amount>0){
      if(now-lastHurtSound<.065)return;lastHurtSound=now;layer('sine',128,43,.22,.16);layer('noise',740,260,.14,.13);
    }else if(e.kind==='swing'){
      if(type==='ranger')layer('triangle',470,155,.12,.055);
      else if(['mage','warden','storm'].includes(type))layer('sine',310,680,.15,.06);
      else layer('noise',720,2600,.16,.145);
    }else if(['cast','technique','meteor'].includes(e.kind)||e.kind==='skill'&&!e.amount){layer('triangle',220,550,.18,.04);}
  }
  function select(id) {
    if(!game.select(id))return;
    chime([392],.018);
    updateHUD();
    $('roster').querySelector('[data-unit="'+id+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function aim(x,y) {
    const unit = game.units[game.selected];
    if (!unit.hp) { notify("角色已撤退，请重新挑战。"); return; }
    if (game.aim(unit.id,x,y)) {
      notify(game.world?MarchGame.companies[game.company].name+'已收到行军路线':"朝向已调整",1250);
      chime([392,494],.023);
      updateHUD();
    } else if(game.world && game.phase==='command'){notify('请选择可通行的地面。');}
    else if (game.phase === "running") {
      notify("请打开军令沙盘再下达指令");
    }
  }
  const field = new Battlefield($("map-scene"), {onSelect:select,onAim:aim});

  function buildRoster() {
    $("roster").innerHTML = game.units.map(unit => {
      const type = MarchGame.types[unit.type];
      return '<article class="fighter" data-unit="'+unit.id+'"><button class="unit-select" data-select="'+unit.id+'" aria-label="选中'+type.name+'"><img src="'+MarchGame.artwork(unit.type)+'" alt=""><span class="fighter-info"><strong>'+type.name+'</strong><span class="fighter-stats"><span class="life"></span><span>攻击 '+type.damage+'</span></span><span class="life-track"><i></i></span></span></button><button class="fighter-config" data-config="'+unit.id+'" aria-label="配置'+type.name+'" title="配置兵种与技能">'+icon("settings")+'</button></article>';
    }).join("");

  }

  function updateHUD() {
    const phase = game.phase;
    const stage = stages[game.stageIndex];
    text("chapter",stage.chapter); text("region",stage.region); text("stage-title",game.stage.name);
    text("target-name",stage.fort);
    text("objective-kind",game.stage.training?'新兵练习':game.swarm ? "敌方小兵" : game.duel ? "决斗对手" : "战场目标");
    text("hp-label",game.swarm ? "剩余敌军" : game.duel ? "对手生命" : "敌军士气");
    text("enemy-detail",game.swarm ? (game.stage.training&&game.waveRest!=null?'下一波 '+Math.ceil(game.waveRest)+' 秒':'第 '+game.wave+' / '+game.waveCount+' 波 · 场上 '+game.mobs.filter(m=>m.hp).length+' 名')+(game.stage.training?' · 击退 +10 经验':'') : game.duel ? game.target.state : "");
    if(game.stage.requiredAction && game.defeated>=game.swarmTotal && !game.lessonUsed[game.stage.requiredAction])text('enemy-detail','击退完成 · 再使用一次 '+(game.stage.requiredAction==='primary'?'右键技能':'Shift 位移')+' 完成练习');
    keyed("objective-icon",stage.fort,elIcon(game.swarm?"squad":game.duel ? classes[game.stage.portrait==="hunter"?"ranger":"mage"].icon : "castle"));
    text('roster-heading','出战角色');
    const status = game.paused || pilot.suspended && phase==='running' ? "已暂停" : game.duel && phase==="won" ? "已胜出" : phases[phase];
    keyed("phase-badge",status,"<b></b>"+status);
    $("phase-badge").className = "phase-badge " + (phase === "command" ? "command" : phase === "running" || phase === "won" ? "active":"");
    text("health-numbers",game.swarm ? (game.swarmTotal-game.defeated)+" / "+game.swarmTotal : game.target.hp.toLocaleString("en-US")+" / "+game.target.maxHp.toLocaleString("en-US"));
    $("hp-fill").style.width = ((game.swarm ? (game.swarmTotal-game.defeated)/game.swarmTotal : game.target.hp/game.target.maxHp)*100)+"%";
    if(game.stage.endless){const alive=game.mobs.filter(m=>m.hp).length;
      text('objective-kind','无尽哨站 · 第 '+game.wave+' 波');text('health-numbers',alive+' / '+game.mobs.length);
      text('enemy-detail',game.waveRest!=null?'波次完成 · 休整恢复生命':'本波'+(game.wave%3===0?'精锐突击':game.wave%3===2?'弓手压阵':'步兵推进')+' · 累计击退 '+game.defeated);
      $('hp-fill').style.width=100*alive/game.mobs.length+'%';}
    if(game.stage.endless){
      const boss=game.mobs[0];
      if(boss.bossType){
        const ability=MarchGame.bossSkills[boss.bossType];
        text('target-name','英雄首领 · '+boss.name);text('hp-label','首领生命');
        text('health-numbers',boss.hp+' / '+boss.maxHp);$('hp-fill').style.width=100*boss.hp/boss.maxHp+'%';
        text('enemy-detail',!boss.hp?'首领已击退 · 休整中':(boss.cast?'正在施放':'绝技')+'「'+ability.name+'」 · '+ability.hint);
      }else if(game.wave%10===9 && game.waveRest!=null)text('enemy-detail','下一波将迎战英雄首领');
    }
    const time = formatTime(game.elapsed);
    const limit = game.stage.endless?'无时限':formatTime(game.stage.limit);
    keyed("time-value",time+limit,"<b>"+time+"</b> / "+limit);
    const inCommand = phase === "command";
    text('window-label',game.world?'步卒军令':'单人战斗');
    const tactical=game.world&&(inCommand||game.watchArmy&&phase==='running');
    $('army-orders').hidden=!tactical;
    $('troop-map').hidden=!game.world||phase!=='running'||game.watchArmy;
    text('troop-map','指挥 M · 暂停');
    $('lane-order').hidden=!game.world||!inCommand;text('lane-order','渡河路线 · '+['北滩','中桥','南滩'][game.line]);
    $('front-lines').hidden=!game.battle;
    if(game.battle){
      const battle=game.battle,flags=battle.flags;
      flags.forEach((f,i)=>{
        const el=$('front-lines').children[i];
        el.dataset.side=f.owner===1?'ally':f.owner===-1?'enemy':'open';
        el.textContent=f.name+' '+(f.owner===1?'我':f.owner===-1?'敌':'争');
        el.style.setProperty('--control',Math.abs(f.control)+'%');
        el.style.setProperty('--tint',f.control<0?'#d7856f':'#a0d4ad');
      });
      const living=game.troops.filter(u=>u.hp);
      text('objective-kind','会战 · 战旗优势消耗敌方士气');
      text('target-name',stage.fort);text('hp-label','我军 / 敌军士气');
      text('health-numbers',Math.ceil(battle.alliedMorale)+' / '+Math.ceil(battle.enemyMorale));
      $('hp-fill').style.width=battle.enemyMorale+'%';
      const reserve=battle.reserve?' · '+Math.ceil(battle.reserveAt-game.elapsed)+' 秒后敌援抵达'+flags[battle.reserveLane].name:'';
      text('enemy-detail','我军 '+living.length+' · 敌军 '+game.mobs.filter(m=>m.hp).length+reserve);
      text('army-state',inCommand?'军令沙盘 · 时间暂停':'观察行军 · 时间流动');
      text('army-tip',battle.noticeUntil>game.elapsed?battle.notice:inCommand?'选一支队伍，再点战旗或地面下令。':'点「暂停改令」重新部署，或按 M 回到英雄。');
      for(const b of $('army-orders').querySelectorAll('[data-company]')){
        const key=b.dataset.company,count=living.filter(u=>u.company===key).length;
        b.disabled=!inCommand||!count;b.setAttribute('aria-pressed',String(key===game.company));
        b.textContent=MarchGame.companies[key].name+' '+count;
      }
      for(const b of $('army-orders').querySelectorAll('[data-flag]')){
        const flag=flags[Number(b.dataset.flag)];
        b.textContent=flag.name+' · '+(flag.owner===1?'我':flag.owner===-1?'敌':'争');
        b.disabled=!inCommand||!living.some(u=>u.company===game.company);
      }
      text('rally-order',game.orders[game.company].escort?'停止跟随':'跟随英雄');
      $('rally-order').disabled=!inCommand||!living.some(u=>u.company===game.company);
      text('watch-army',inCommand?'观察行军':'暂停改令');
    }
    text('window-value',['won','lost'].includes(phase)?'已结束':'Esc 随时暂停');
    const selected=game.units[game.selected];
    const timing=selected.skillDelay ? "延后 "+selected.skillDelay+" 秒" : "就绪即放";
    text("quick-timing",numerals[selected.id]+" · "+timing);
    $("quick-orders").setAttribute("aria-label","查看"+selected.name+"施法时机，当前"+timing);
    const mainMode = phase==='ready'&&!game.canEnterStage(game.stageIndex)?'training':game.paused ? "paused" : pilot.suspended && phase==='running' ? 'mouse' : phase;
    const buttons = {training:['book','前往角色训练'],ready:["swords","开始行军"],running:["pause","暂停行军"],mouse:["play","继续战斗"],paused:["play","继续行军"],command:["flag","完成指挥"],won:["trophy","查看战果"],lost:["book","查看战报"]};
    const [actionIcon,label] = buttons[mainMode];
    keyed("main-action",mainMode+game.stageIndex+!!tactical,elIcon(actionIcon)+"<span>"+(tactical?'返回英雄 · M':game.stage.training&&mainMode==='ready'?'开始训练':game.swarm && mainMode==="ready" ? "开始迎战" : game.duel && mainMode==="ready" ? "开始决斗" : label)+"</span>");
    keyed("speed",speed,elIcon("speed")+"<span>"+speed+"× 速度</span>");
    text('roster-count',game.world?'英雄 1 · 士兵 '+game.troops.filter(u=>u.hp).length+'/8':'单人出战');
    for (const card of $("roster").querySelectorAll("[data-unit]")) {
      const unit = game.units[Number(card.dataset.unit)];
      const selected = game.selected === unit.id;
      card.classList.toggle("selected",selected);
      card.querySelector(".unit-select").setAttribute("aria-pressed",String(selected));
      card.querySelector(".life").textContent="生命 "+unit.hp+"/"+unit.maxHp;
      if(game.stage.endless)card.querySelector('.fighter-stats span:last-child').textContent='攻击 '+Math.round(MarchGame.types[unit.type].damage*(1+.12*game.runRanks.power));
      card.querySelector(".life-track i").style.width=(unit.hp/unit.maxHp*100)+"%";
      card.querySelector(".fighter-info strong").textContent=(unit.id===game.captain?"★ ":"")+unit.name;
      card.title=unit.status+" · "+MarchGame.types[unit.type].skill;
    }
    $("appoint").hidden=game.phase!=="ready" || game.units.length===1;
    syncSound();
  }
  function syncSound() {
    const label = soundEnabled ? "关闭音效" : "开启音效";
    text('home-sound',soundEnabled?'音效 · 开':'音效 · 关');$('home-sound').setAttribute('aria-pressed',String(soundEnabled));
    keyed("sound",label,elIcon(soundEnabled?"sound":"muted"));
    $("sound").setAttribute("aria-label",label); $("sound").title=label;
    $("sound").setAttribute("aria-pressed",String(soundEnabled));
  }
  function showDialog(html, view) {
    pilot.release();
    const sameView = dialog.open && dialog.dataset.view === view;
    const oldFocus = sameView && document.activeElement?.closest("#dialog-content button");
    const focusIndex = oldFocus ? Array.from($("dialog-content").querySelectorAll("button")).indexOf(oldFocus) : -1;
    $("dialog-content").innerHTML=html;
    dialog.dataset.view=view;
    if (!dialog.open) dialog.showModal();
    if (sameView && focusIndex >= 0) $("dialog-content").querySelectorAll("button")[focusIndex]?.focus({preventScroll:true});
    $("nav-codex").classList.toggle("current",view === "codex");

  }
  function closeDialog(){ if (dialog.open && !(dialog.dataset.view==='run-upgrade' && game.upgradePending)) {dialog.close();if(pilot.active())pilot.engage();} }
  function runUpgrade(){
    const u=game.units[game.captain],r=game.runRanks;
    const choices=[
      ['vitality','强健体魄','生命上限 '+u.maxHp+' → '+(u.maxHp+35)+'，同时恢复 35 点生命。'],
      ['power','战技精通','技能伤害加成 '+25*r.power+'% → '+25*(r.power+1)+'%，普攻加成 '+12*r.power+'% → '+12*(r.power+1)+'%。'],
      ['recovery','乘胜回春','每击退一名敌人，恢复生命 '+5*r.recovery+' → '+5*(r.recovery+1)+' 点。']
    ];
    showDialog(title('ENDLESS WATCH','第 '+game.wave+' 波已通过')+'<p class="dialog-desc">选择一项本局强化。相同强化可以叠加，选好后继续迎战。</p><div class="talent-grid">'+
      choices.map(([key,name,detail])=>'<button type="button" class="talent-card run-choice" data-run-upgrade="'+key+'"><strong>'+name+'</strong><p>'+detail+'</p><small>选择强化 →</small></button>').join('')+'</div>','run-upgrade');
  }
  function title(eyebrow,name) { return '<div class="dialog-label" lang="en">'+eyebrow+'</div><h2 id="dialog-title">'+name+'</h2>'; }
  function dialogButton(action, label, primary=false, image="") {
    return '<button class="'+(primary?"primary-button":"paper-button")+'" data-action="'+action+'">'+(image?elIcon(image):"")+label+'</button>';
  }
  function guide() {
    const rows=[
      ['squad','会战军令','按 M 暂停，选择盾卫、游弓或疾行枪队，点战旗即可按对应渡口前进。也可以点地面指定阵地，或用 F 让选中队伍持续跟随英雄，再按一次即可驻守。英雄在附近时，友军每次攻击增加四点伤害。'],
      ['spark','战役学习技能','初始只有 WASD 移动与左键普攻。通关营地初试开放右键研习；通关右键演练开放 Shift 研习；位移演练需实际使用 Shift，完成后可研习位移并解锁枪兵。每名角色独立训练。'],
      ['swords','战斗操作','图标右下角的 LMB 表示鼠标左键普攻，RMB 表示鼠标右键技能（学会后），J / E 也可触发。完成右键演练并达到 70 经验后可点亮 R，完成位移演练并达到 120 经验后可点亮 T。重玩训练时只开放该课允许的操作。鼠标控制视角，Esc 释放鼠标并暂停。'],
      ['compass','角色专属位移','Shift 学会后：剑士滑铲、游侠翻滚、法师传送、骑士策马疾行、枪兵撤步。WASD 指定位移方向，注意消耗与冷却，所有位移都受墙体和河流阻挡。'],
      ['flag','战旗与士气','旗圈内至少要有三人。人数占优的一方推动夺旗进度。控制的战旗越多，对方士气下降越快。敌军援兵会从预告的战线加入；敌军士气耗尽或全军撤退即可获胜。'],
      ['camp','返回主界面','结算时点击返回主界面，或按 Esc 后点击顶部主界面按钮。中途返回会结束本场战斗，已获得的经验与解锁会保存。']
    ];
    showDialog(title('FIELD MANUAL','玩法指南')+'<ol class="guide-list">'+rows.map(r=>'<li>'+elIcon(r[0])+'<div><strong>'+r[1]+'</strong><p>'+r[2]+'</p></div></li>').join('')+'</ol><div class="dialog-actions">'+dialogButton('close','返回',true,'map')+'</div>','guide');
  }
  const inlineSkill=(type,slot)=>'<i class="skill-inline">'+skillIcon(type,slot)+'</i>';
  function codex(type=game.units[game.selected].type) {
    const t=MarchGame.types[type];
    const tabs=Object.keys(classes).map(k=>'<button data-codex="'+k+'" aria-pressed="'+(k===type)+'">'+MarchGame.types[k].name+(game.unlockedTypes.includes(k)?'':' · 未解锁')+'</button>').join("");
    const lessons=MarchGame.skillbook[type].map(s=>'<p><strong>'+inlineSkill(type,s.slot)+s.key+' · '+s.name+'</strong><br>'+s.description+'<br>'+(game.ranks[type][s.slot]?'已点亮':game.learned(type,s.slot)?'可在技能研习点亮':s.slot==='primary'?'通关营地初试解锁':(s.slot==='secondary'?'完成右键演练':'完成位移演练')+'并累计 '+s.xp+' 经验解锁')+' · 冷却 '+s.cooldown+' 秒</p>').join('');
    showDialog(title("FIELD BESTIARY","兵种图鉴")+'<div class="book-tabs">'+tabs+'</div><div class="codex-panel"><img src="'+MarchGame.artwork(type)+'" alt="'+t.name+'"><div class="codex-copy"><h3>'+t.name+'</h3><p class="unlock-note">'+unlockText(type)+' · 练习经验 '+game.practiceXP[type]+'</p><p>'+classes[type].line+'</p>'+lessons+'<strong>'+inlineSkill(type,'mobility')+'Shift · '+t.mobility.name+'</strong><p>'+(game.ranks[type].mobility?'已点亮。':game.mobilityLearned(type)?'可在技能研习点亮。':'通关该角色的右键技能演练解锁。')+t.mobility.description+' 消耗 '+t.mobility.cost+' '+t.mobility.resource+'，冷却 '+t.mobility.cooldown+' 秒。</p></div></div><div class="dialog-actions">'+dialogButton("close","返回",true,"map")+'</div>',"codex");
  }
  function talents(){
    const t=game.chosenType,hero=MarchGame.types[t],points=game.points(t);
    const list=[...MarchGame.skillbook[t],{slot:'mobility',key:'Shift',...hero.mobility}];
    const cards=list.map(({slot,key,name,description,cooldown})=>{
      const r=game.ranks[t][slot],ready=game.eligible(t,slot);
      const need={primary:'完成营地初试',mobility:'完成右键演练',secondary:'完成右键演练并积累 70 经验',ultimate:'完成位移演练并积累 120 经验'}[slot];
      return '<article class="talent-card"><header>'+inlineSkill(t,slot)+'<strong>'+name+'</strong><kbd>'+key+'</kbd></header><p>'+description+'</p><small>'+(!ready?need:r?'已点亮 '+r+' / 3 阶':'可点亮')+' · 冷却 '+(cooldown*game.cdFactor(t,slot)).toFixed(1)+' 秒</small><button class="paper-button" data-invest="'+slot+'" '+(!ready||!points||r===3?'disabled':'')+'>'+(r===3?'已满阶':!ready?'尚未开放':!points?'需要 1 能力点':r?'强化 · 1 点':'点亮 · 1 点')+'</button></article>';
    }).join('');
    showDialog(title('SKILL BOOK',hero.name+' · 技能研习')+'<p class="dialog-desc">等级 '+game.level(t)+'　可用能力点 '+points+'。每 30 经验升一级，获得 1 点。无尽首次通过每组三波再得 1 点。训练课提供试用招式，实战技能在这里点亮。二阶、三阶分别缩短基础冷却 18%、36%。</p><div class="talent-grid">'+cards+'</div>','talents');
  }
  function stagePicker(duelsOnly=false) {
    const options=stages.map((s,i)=>{
      const thumbnail=s.portrait ? s.portrait+".webp" : s.art;
      const reward=i===3?' · 招募森林游侠':i===4?' · 招募星辉法师':i===5?' · 解锁鸣雷使':i===1?' · 解锁守望者':i===2?' · 解锁骑士':i===8?' · 解锁枪兵':'';
      const allowed=game.canEnterStage(i),reason=i===7?'先学右键技能':i===8?'先完成右键演练':'先完成角色训练';
      return '<button class="stage-choice '+(i===game.stageIndex?"chosen":"")+'" data-stage="'+i+'" '+(allowed?'':'disabled title="'+reason+'"')+'><img class="stage-thumb '+(s.portrait?"duel-thumb":"")+'" src="assets/'+thumbnail+'" alt=""><span><strong>'+MarchGame.stages[i].name+'</strong><small>'+s.chapter+' · '+s.region+reward+'</small></span><span class="choice-status">'+(!allowed?reason:typeof best[i]==="number"?"最佳 "+formatTime(best[i]):(i===game.stageIndex?"当前战役":"待攻克"))+'</span></button>';
    });
    const group=(name,items)=>'<h3 class="atlas-group">'+name+'</h3><div class="choice-list">'+items.join("")+'</div>';
    showDialog(title("CAMPAIGN ATLAS",duelsOnly?"角色决斗":"选择战役")+(duelsOnly?'':group('序章 · 从新兵开始',options.slice(6,9))+group("进阶篇 · 军团会战",options.slice(0,3)))+group("试炼篇 · 首领挑战",options.slice(3,5))+(duelsOnly?"":group("遭遇篇 · 独闯林道",options.slice(5,6))),"stages");
  }
  function resetStage(i) {
    pilot.release();
    if(dialog.open)dialog.close();
    clearTimeout(noticeTimer); $("map-notice").classList.remove("show");
    game.reset(i);
    lastPhase=game.phase; lastResult=""; lastCombatSound=game.eventId;
    buildRoster(); updateHUD(); field.draw(game);
  }
  function confirmReset(i) {
    if (game.phase==="ready" || game.phase==="won" || game.phase==="lost") { resetStage(i); return; }
    showDialog(title("REDEPLOYMENT",i===game.stageIndex?"重新部署部队？":"切换战役？")+'<p class="dialog-desc">本次战斗将结束，角色会回到营地。已取得的经验与通关记录会保留。</p><div class="dialog-actions">'+dialogButton("close","留在战场")+dialogButton("restart-"+i,"确认部署",true,"camp")+'</div>',"confirm");
  }
  function result() {
    const won=game.phase==="won";
    if(game.stage.endless){showDialog(title('ENDLESS WATCH','无尽挑战结束')+'<p class="dialog-desc">抵达第 '+game.wave+' 波，累计击退 '+game.defeated+' 名敌人。经验与波次奖励已保留，当前可分配 '+game.points(game.chosenType)+' 点。</p><div class="dialog-actions">'+dialogButton('home','返回主界面',true,'camp')+'</div>','result');return;}
    const next=MarchGame.campaign[MarchGame.campaign.indexOf(game.stageIndex)+1]??null;
    const alive=game.units.filter(u=>u.hp>0).length;
    let note=won ? stages[game.stageIndex].fort+"的旗帜已经降下，你赢得了这场战役。" : "留意敌人的蓄力与地面预警，利用走位和攻击收势寻找反击机会。经验已保留。";
    if(game.world)note=won?['石津签下通商约，第一批车马从灰石河东岸启程。雾松关仍挡在山口。','雾松军收起战旗。守望者交出山道图，带远征军穿过雾松林。','冠岭联军退出平原。三国商道相连，游骑骑士邀你前往林地，争取边境英雄的效忠。'][game.stageIndex]:(game.events.at(-1)?.text||'远征军撤回营地。');
    if(game.duel) note=won ? game.stage.rival+"收起武器，向你的角色致意。" : game.stage.tactic;
    if(game.swarm) note=won?(game.stage.training?'本次训练完成，继续下一场练习。':'巡兵已经全部退场。'):"已击退 "+game.defeated+" 名巡兵。经验已保留，可以重新练习。";
    if(game.learnedThisBattle.length)note+=' 开放研习：'+game.learnedThisBattle.map(s=>s.key+' · '+s.name).join('、')+'。';
    if(won && game.newUnlocks.length)note+=' 新角色已解锁：'+game.newUnlocks.map(type=>MarchGame.types[type].name+'（Shift · '+MarchGame.types[type].mobility.short+'）').join('、')+'。已加入角色库，可在主界面单独选择出战。';
    showDialog(title(won?"VICTORY · CAMPAIGN REPORT":"CAMPAIGN REPORT",won?(game.stage.training?"训练完成":game.swarm?"林道大捷":game.duel?"决斗胜利":"会战胜利"):(alive?(game.swarm?"迎战超时":game.duel?"决斗超时":"远征受挫"):"角色已撤退"))+'<p class="dialog-desc">'+note+'</p><div class="result-stats"><div><span>战役用时</span><b>'+formatTime(game.elapsed)+'</b></div><div><span>'+(game.swarm?'已击退':game.duel?'对手生命':'我军余部')+'</span><b>'+(game.swarm?game.defeated+' / '+game.swarmTotal:game.world?game.troops.filter(u=>u.hp).length+' / '+game.troops.length:game.target.hp)+'</b></div><div><span>出战角色</span><b>'+alive+' / '+game.units.length+'</b></div></div><div class="dialog-actions">'+dialogButton("home","返回主界面",true,"camp")+dialogButton(won&&next!==null?"restart-"+next:"restart-"+game.stageIndex,won&&next!==null?"下一场战役":"再次出征",false,"flag")+'</div>',"result");
  }
  function onMainAction() {
    if(game.watchArmy){game.watchArmy=false;pilot.engage();updateHUD();return;}
    if(game.phase==="ready") {if(!game.start()){const reason=game.blockedStart;resetStage(6);notify(reason,4000);return;}chime([261.63,329.63,392]);}
    else if(game.paused) game.togglePause();
    else if(game.phase==="command") game.resumeCommand();
    else if(game.phase==="running" && pilot.suspended) { /* A click below reacquires the mouse. */ }
    else if(game.phase==="running") game.togglePause();
    else result();
    if(pilot.active() && !dialog.open)pilot.engage();else pilot.release();
    updateHUD();
  }
  const chapters=['新兵训练营','北境大会战','林地与星阵'];
  const routeGoals=[
    '石津军守在河东。你有十六名盾卫、十二名游弓和八名疾行枪兵。分派三队争夺战旗，迫使石津军让出渡口。',
    '雾松军在北滩集结，后续援军也将从那里到场。守住军旗，赢得苔林守望者的支持。',
    '冠岭联军分守三线，中桥还有一支预备队。取得会战胜利，邀游骑骑士加入远征军。',
    '逐风猎手守着林地商道。赢下她的决斗，森林游侠将加入远征军。',
    '星镜城邦要求以试炼换取结盟。获胜后，星辉法师将随军出征。',
    '在林道独自迎战三波巡兵，击退全部九名敌人，招募鸣雷使。',
    '用移动和左键普攻击退三名陪练。通关后可点亮右键技能。',
    '至少使用一次右键技能，并击退巡兵。通关后可点亮 Shift 位移。',
    '用一次 Shift 专属位移，再击退所有巡兵。通关后招募边境枪兵。'
  ];
  let routePage;
  function renderHome(resetRoute=true){
    const type=game.chosenType,t=MarchGame.types[type];
    text('home-talents','技能研习 · '+game.points(type)+' 点可分配');
    const expedition=nextExpedition();
    text('expedition-enter',expedition<3?'率军出征 →':'前往会盟 →');
    text('expedition-name',MarchGame.stages[expedition].name);
    text('expedition-brief',routeGoals[expedition]);
    text('endless-record','最高通过 '+game.waveBest[type]+' 波 · 每三波选强化 · 每十波战首领');
    $('home-portrait').src=MarchGame.artwork(type);$('home-portrait').alt=t.name;
    text('home-hero-name',t.name);text('home-hero-line',classes[type].line);text('home-xp','Lv.'+game.level(type)+' · '+game.practiceXP[type]+' 经验');
    text('home-collection','已解锁 '+game.unlockedTypes.length+' / '+Object.keys(classes).length);
    $('home-heroes').innerHTML=Object.keys(classes).map(k=>'<button data-hero="'+k+'" aria-pressed="'+(type===k)+'" '+(game.unlockedTypes.includes(k)?'':'disabled')+' title="'+unlockText(k)+'"><img src="'+MarchGame.artwork(k)+'" alt=""><strong>'+MarchGame.types[k].name+'</strong><small>'+(game.unlockedTypes.includes(k)?(type===k?'已选择':'可出战'):unlockText(k))+'</small></button>').join('');
    $('home-skills').innerHTML='<div><b>'+inlineSkill(type,'basic')+'左键 · 普通攻击</b><span>已掌握</span></div><div><b>'+inlineSkill(type,'primary')+'右键 · '+t.skill+'</b><span>'+(game.ranks[type].primary?'已点亮':game.learned(type)?'可在技能研习点亮':'先完成营地初试')+'</span></div><div><b>'+inlineSkill(type,'mobility')+'Shift · '+t.mobility.name+'</b><span>'+(game.ranks[type].mobility?'已点亮':game.mobilityLearned(type)?'可在技能研习点亮':'先完成右键演练')+'</span></div>';
    const order=MarchGame.campaign,done=i=>i===6?game.learned(type):i===7?game.mobilityLearned(type):i===8?game.trainingComplete(type):game.completedStages.includes(i);
    const next=order.find(i=>!done(i)),num=i=>String(order.indexOf(i)+1).padStart(2,'0');
    if(resetRoute)routePage=Math.floor(order.indexOf(homeStage)/3);
    const current=order.indexOf(homeStage),count=order.filter(done).length;
    text('route-progress',count+' / '+order.length+' 站已完成');
    text('route-caption',(next==null?'全程完成 · 自由重玩':homeStage===next?'◆ 下一站':done(homeStage)?'✓ 重温战役':'自选挑战')+'　／　第 '+num(homeStage)+' 站');
    text('home-stage-name',MarchGame.stages[homeStage].name);
    text('home-stage-detail',type==='ranger'&&homeStage>=6?['游侠进化一 · 在远处用单箭击退陪练，开放穿云连射研习。','游侠进化二 · 用右键连射追踪游射陪练，通关开放翻滚研习。','游侠进化三 · 用 Shift 翻滚避箭，击退弓手完成训练。'][homeStage-6]:routeGoals[homeStage]);
    $('home-enter').disabled=!game.canEnterStage(homeStage);
    text('home-enter',done(homeStage)?'重玩此关 →':current===0?'开始训练 →':'进入此关 →');
    text('route-chapter','第 '+['一','二','三'][routePage]+' 章 · '+(routePage+1)+' / 3');text('route-name',chapters[routePage]);
    $('route-prev').disabled=routePage===0;$('route-next').disabled=routePage===2;
    $('route-back').hidden=homeStage===(next??0)&&routePage===Math.floor(order.indexOf(homeStage)/3);
    const sigils=['swords','spark','compass','castle','castle','castle','bow','spark','flag'];
    $('home-stages').dataset.page=routePage;
    $('home-stages').innerHTML='<svg class="route-trail" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 67 Q9 66 17 55 C27 33 38 65 50 39 S71 28 83 53 Q94 65 100 41"/></svg>'+order.map((i,n)=>{
      const allowed=game.canEnterStage(i),label=done(i)?'已完成':i===next?'下一站':allowed?'可挑战':'未解锁';
      const locked=i===7?'先通关营地初试':i===8?'先通关右键技能演练':'先完成该角色的三场训练';
      return '<button class="route-stop stop-'+n%3+'" data-home-stage="'+i+'" data-state="'+(done(i)?'done':i===next?'next':'later')+'" aria-pressed="'+(homeStage===i)+'" title="'+(allowed?routeGoals[i]:locked)+'" aria-label="第 '+num(i)+' 站，'+MarchGame.stages[i].name+'，'+(allowed?label:locked)+'" '+(Math.floor(n/3)!==routePage?'hidden ':'')+(allowed?'':'disabled')+'><i>'+icon(sigils[n])+'</i><b>'+num(i)+' · '+MarchGame.stages[i].name+'</b><small>'+(done(i)?'✓ ':i===next?'◆ ':'')+label+'</small></button>';
    }).join('');

  }
  function showHome(){
    pilot.release();if(dialog.open)dialog.close();saveProgress();
    game.reset(game.stageIndex);homeVisible=true;homeStage=game.recommendedFor();
    $('battle-screen').hidden=true;$('home-screen').hidden=false;
    lastResult='';lastPhase=game.phase;lastFrame=performance.now();renderHome();
  }
  function enterFromHome(startInCommand=false){
    if(!game.canEnterStage(homeStage))return;
    resetStage(homeStage);homeVisible=false;$('home-screen').hidden=true;$('battle-screen').hidden=false;
    if(startInCommand===true && game.world && game.start()){game.openOrders();updateHUD();}
    else onMainAction();
  }
  $('home-heroes').addEventListener('click',e=>{const b=e.target.closest('[data-hero]');if(!b||b.disabled)return;if(game.setType(0,b.dataset.hero)){homeStage=game.recommendedFor();saveProgress();renderHome();}});
  $('home-stages').addEventListener('click',e=>{const b=e.target.closest('[data-home-stage]');if(!b||b.disabled)return;homeStage=Number(b.dataset.homeStage);renderHome();});
  for(const [id,delta] of [['route-prev',-1],['route-next',1]])$(id).onclick=()=>{routePage=Math.max(0,Math.min(2,routePage+delta));renderHome(false);};
  $('route-back').onclick=()=>{homeStage=game.recommendedFor();renderHome();};
  $('troop-map').onclick=()=>{if(game.openOrders()){pilot.release();updateHUD();}};
  $('army-orders').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.company)game.selectCompany(b.dataset.company);
    if(b.dataset.flag!==undefined){
      const lane=Number(b.dataset.flag),flag=game.battle.flags[lane];
      game.orderLane(lane);aim(flag.x,flag.y);
    }
    if(b.id==='rally-order')game.toggleEscort();
    if(b.id==='watch-army'){
      if(game.watchArmy)game.openOrders();else{game.resumeCommand();game.watchArmy=true;}
    }
    updateHUD();
  };
  $('lane-order').onclick=()=>{game.orderLane((game.line+1)%3);updateHUD();};
  $('home-talents').onclick=talents;
  function nextExpedition(){return [0,1,2,3,4,5].find(i=>!game.completedStages.includes(i))??0;}
  $('expedition-enter').onclick=()=>{homeStage=nextExpedition();enterFromHome(true);};
  $('home-endless').onclick=()=>{homeStage=9;enterFromHome();};
  $('home-enter').onclick=enterFromHome;$('battle-home').onclick=showHome;
  $('home-guide').onclick=guide;$('home-codex').onclick=()=>codex();
  function unitSettings(id){codex(game.units[id].type);}
  $('quick-orders').hidden=true;
  $("appoint").onclick=()=>{game.captain=game.selected;updateHUD();notify(game.units[game.captain].name+"已任命为统领");};
  $("main-action").addEventListener("click",onMainAction);
  $("speed").addEventListener("click",()=>{speed=speed===1?2:1; updateHUD();});
  $("reset").addEventListener("click",()=>confirmReset(game.stageIndex));
  $("quick-orders").addEventListener("click",()=>unitSettings(game.selected));
  $("home-sound").onclick=()=>$("sound").click();
  $("sound").addEventListener("click",()=>{
    soundEnabled=!soundEnabled;
    try {localStorage.setItem("marchward-sound",soundEnabled?"on":"off");} catch {}
    syncSound(); chime([330,440]);
  });
  $("help").addEventListener("click",guide);
  $("nav-codex").addEventListener("click",()=>codex());
  const fullscreen=$("fullscreen");
  fullscreen.hidden=!document.fullscreenEnabled;
  fullscreen.addEventListener("click",async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {notify("此窗口未能进入全屏，可使用浏览器的全屏功能。");}
  });
  document.addEventListener("fullscreenchange",()=>{
    fullscreen.title=document.fullscreenElement?"退出全屏":"进入全屏";
    fullscreen.setAttribute("aria-label",fullscreen.title);
  });
  $("stages").addEventListener("click",()=>stagePicker());
  $("duels").addEventListener("click",()=>stagePicker(true));
  $("close-dialog").addEventListener("click",closeDialog);
  dialog.addEventListener('cancel',e=>{if(dialog.dataset.view==='run-upgrade' && game.upgradePending)e.preventDefault();});
  dialog.addEventListener("close",()=>{$("nav-codex").classList.remove("current");lastFrame=performance.now();});
  dialog.addEventListener("click",e=>{if(e.target===dialog)closeDialog();});
  $("roster").addEventListener("click",e=>{
    const entry=e.target.closest('[data-entry-type]');if(entry){codex(entry.dataset.entryType);return;}
    const cfg=e.target.closest("[data-config]");
    if(cfg) {select(Number(cfg.dataset.config)); unitSettings(game.selected); return;}
    const card=e.target.closest("[data-select]"); if(card)select(Number(card.dataset.select));
  });
  $("dialog-content").addEventListener("click",e=>{
    const b=e.target.closest("button"); if (!b) return;
    if(b.dataset.runUpgrade){
      if(game.chooseRunUpgrade(b.dataset.runUpgrade)){closeDialog();updateHUD();}
      return;
    }
    if(b.dataset.invest){if(game.invest(game.chosenType,b.dataset.invest)){saveProgress();renderHome();talents();}return;}
    if(b.dataset.codex)codex(b.dataset.codex);
    else if(b.dataset.delay!==undefined){game.setSkillDelay(Number(b.dataset.id),Number(b.dataset.delay));chime([392],.015);unitSettings(Number(b.dataset.id));}
    else if(b.dataset.stage!==undefined){const i=Number(b.dataset.stage); if(i===game.stageIndex) closeDialog(); else confirmReset(i);}
    else if(b.dataset.action==="home")showHome();
    else if(b.dataset.action==="close")closeDialog();
    else if(b.dataset.action==="gate"){closeDialog();aim(game.target.x,game.target.y);}
    else if(b.dataset.action?.startsWith("restart-")) resetStage(Number(b.dataset.action.slice(8)));
  });
  document.addEventListener("keydown",e=>{
    if(homeVisible || dialog.open || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if(e.code==='KeyM'&&game.world&&(game.phase==='command'||game.watchArmy)){
      e.preventDefault();e.stopPropagation();onMainAction();return;
    }
    if(["1","2","3","4","5"].includes(e.key)){select(Number(e.key)-1);return;}
    if(game.phase==="running" && !game.paused)return;
    if(e.code==="Space" && !e.target.closest("button,select,input")){
      e.preventDefault(); onMainAction();
    }
  });
  document.addEventListener("visibilitychange",()=>{lastFrame=performance.now();});

  function advance(now) {
    const step=Math.max(0,Math.min(.15,(now-lastFrame)/1000));
    lastFrame=now;
    pilot.syncInputState();
    if (!homeVisible && !document.hidden && !dialog.open && !pilot.suspended) game.tick(step*(game.phase==="command"?1:speed));
    if(!homeVisible && game.upgradePending && !dialog.open)runUpgrade();
    if(game.practiceRevision!==lastPracticeRevision){
      lastPracticeRevision=game.practiceRevision;
      if(!saveProgress())notify('当前浏览器无法保存经验，本次学习在当前窗口有效。',4000);
      const learned=game.latestLearned.splice(0);
      if(learned.length){notify('可在技能研习点亮：'+learned.map(s=>s.key+' · '+s.name).join('、'),3800);chime([523,659,784],.025);}
    }
    if(game.phase!==lastPhase) {
      if(game.phase==="command"){chime([523,659]);notify(game.swarm?"指挥时机 · 点击小兵调整方向":game.duel?"指挥时机 · 点击对手或符印转向":"时间已暂停 · 选择部队后下令",3100);}
      lastPhase=game.phase; updateHUD();
    }
    if((game.phase==="won" || game.phase==="lost") && !lastResult){
      lastResult=game.phase;
      if(game.phase==="won"){
        const seconds=Math.floor(game.elapsed);
        if(typeof best[game.stageIndex]!=="number" || seconds<best[game.stageIndex]) best[game.stageIndex]=seconds;
        try{localStorage.setItem("marchward-records",JSON.stringify(best));}catch{}
        if(!saveProgress())notify('当前浏览器无法保存进度，本次解锁在当前窗口有效。',4000);
        buildRoster();
        chime([392,494,587,784]);
      }else chime([392,330,262]);
      result();
    }
    if(!homeVisible && !document.hidden){
      for(const event of game.events)if(event.id>lastCombatSound){
        if(event.kind==='reinforcements'||event.kind==='standard'||event.kind==='maneuver'){notify(event.text,1800);chime([392,494],.025);}
        combatSound(event);lastCombatSound=event.id;
      }
      if(!pilot.draw())field.draw(game,now/1000);
      if(now-lastHud>180){updateHUD();lastHud=now;}
    }
    requestAnimationFrame(advance);
  }
  buildRoster();updateHUD();renderHome();
  if(!saveProgress())text('home-save','当前浏览器无法保存进度，学习仅在本窗口有效');
  requestAnimationFrame(advance);
})();
