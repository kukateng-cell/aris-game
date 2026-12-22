(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const stages = [
    {chapter:"第一章", region:"北境邊地", english:"Greystone Pass", fort:"石津邊軍", description:"石津軍守在河東。你有十六名盾衛、十二名遊弓和八名疾行槍兵。分派三隊爭奪戰旗，迫使石津軍讓出渡口。", art:"terrain.webp"},
    {chapter:"第二章", region:"霧松高地", english:"Mistpine Hold", fort:"霧松軍團", description:"霧松軍在北灘集結，後續援軍也將從那裡到場。守住軍旗，贏得苔林守望者的支持。", art:"terrain-2.webp"},
    {chapter:"第三章", region:"秋冠王領", english:"Crown Citadel", fort:"冠嶺聯軍", description:"冠嶺聯軍分守三線，中橋還有一支預備隊。取得會戰勝利，邀遊騎騎士加入遠征軍。", art:"terrain-3.webp"}
  ].concat(MarchGame.stages.slice(3));
  const classes = {
    guard:{icon:"swords",line:"近戰先鋒 · 直線推進"},
    ranger:{icon:"bow",line:"遠程射手 · 迂迴行進"},
    mage:{icon:"spark",line:"奧術施法 · 駐足吟唱"},
    warden:{icon:'spark',line:'林地法杖 · 治療步卒'},storm:{icon:'spark',line:'雷紋法杖 · 連鎖電弧'},knight:{icon:'flag',line:'騎馬騎槍 · 速度與衝擊'},spearman:{icon:'swords',line:'長槍突刺 · 距離控制'}
  };
  for(const [type,f] of Object.entries(MarchGame.forms))classes[type]={icon:'spark',line:f.line};
  const numerals = ["I","II","III",'IV','V'];
  const phases = {ready:"整備中",running:"行軍中",command:"指揮中",won:"已攻克",lost:"已撤軍"};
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
  let storyStage=null;
  const story=MarchStory.create(game,progress.story,{
    show:showDialog,home:showHome,walk:closeDialog,access:accessHint,
    save(){updateStoryBookmark();saveProgress();},
    rewards:battleRewards,chime,foley:combatSound,
    goal:id=>stages[id].province?Kingdom.goal(stages[id]):lessonHint(routeGoals[id]),
    launch(id){
      if(!game.canEnterStage(id))return;
      storyStage=id;homeStage=id;
      enterFromHome(true);
    }
  });
  const hall=HeroHall.create(game,story,{show:showDialog,choose:selectHero,chime,foley:combatSound,codex,unlockText});
  let homeVisible=true,homeStage=game.recommendedFor();
  const pilot=new FirstPerson(game);
  const coach=TrainingCoach.create(game,pilot,chime);
  const dialog = $("dialog");
  const rotate=$('rotate-device');
  const portrait=matchMedia('(orientation: portrait) and (pointer: coarse)');
  rotate.oncancel=e=>e.preventDefault();
  function checkOrientation(){
    if(portrait.matches&&!rotate.open){
      pilot.release();
      if(!homeVisible&&!dialog.open&&game.phase==='running'&&!game.paused){
        if(game.watchArmy)game.openOrders();
        else game.togglePause();
        updateHUD();
      }
      rotate.showModal();
    }else if(!portrait.matches&&rotate.open){
      lastFrame=performance.now();
      rotate.close();
    }
  }
  function saveProgress(){
    try{localStorage.setItem('marchward-progress',JSON.stringify({version:8,story:story.state,hall:game.hall,ranks:game.ranks,waveBest:game.waveBest,selectedType:game.chosenType,completed:game.completedStages,practiceXP:game.practiceXP,primaryUnlockedTypes:game.primaryUnlockedTypes,mobilityUnlockedTypes:game.mobilityUnlockedTypes,trainedTypes:game.trainedTypes}));return true;}catch{return false;}
  }
  function unlockText(type){return game.unlockedTypes.includes(type)?'已解鎖':'通關'+MarchGame.stages[MarchGame.unlocks[type]].name+'解鎖';}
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
  function chime(notes, volume=.035, times=[]) {
    if (!soundEnabled) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio ||= new Context();
      if (audio.state === "suspended") audio.resume().catch(() => {});
      notes.forEach((frequency,i) => {
        const start = audio.currentTime + (times[i] ?? i * .085);
        const duration = times[i+1] == null ? .2 : Math.min(.44,(times[i+1]-times[i]) * 1.14);
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(.0001,start);
        gain.gain.exponentialRampToValueAtTime(volume,start+.011);
        gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
        oscillator.connect(gain).connect(audio.destination);
        oscillator.start(start);
        oscillator.stop(start+duration+.02);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      });
    } catch { /* The simulation also runs silently. */ }
  }
  // Short, locally synthesized sounds. The player gesture that starts a battle unlocks audio.
  let noiseBuffer,lastStrike=-1,lastHurtSound=-1;
  function combatSound(e){
    if(!soundEnabled || !audio || audio.state!=='running')return;
    if(e.kind==='arcade'){chime(/受傷|伏兵|失足/.test(e.text)?[294,196]:[659,988],.022);return;}
    const now=audio.currentTime,type=game.units[0].type;
    const layer=(voice,from,to,duration,volume)=>{
      const gain=audio.createGain(),filter=voice==='noise'?audio.createBiquadFilter():null;
      const source=filter?audio.createBufferSource():audio.createOscillator();
      if(filter){
        if(!noiseBuffer){noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*1.4),audio.sampleRate);const samples=noiseBuffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;}
        source.buffer=noiseBuffer;filter.type='bandpass';filter.Q.value=.75;source.connect(filter);filter.connect(gain);
      }else{source.type=voice;source.connect(gain);}
      const freq=(filter||source).frequency;freq.setValueAtTime(from,now);freq.exponentialRampToValueAtTime(to,now+duration);
      gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+(duration>1 ? .23 : .008));gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
      gain.connect(audio.destination);source.start(now);source.stop(now+duration+.01);
      source.onended=()=>{source.disconnect();filter?.disconnect();gain.disconnect();};
    };
    if(e.kind==='water'){
      layer('noise',480,1050,1.25,.058);layer('noise',240,95,1.35,.052);
    }else if(e.kind==='paper'){
      layer('noise',1170,4720,.24,.064);layer('noise',430,710,.34,.05);
    }else if(e.kind==='gate'){
      layer('noise',270,90,1.2,.115);layer('triangle',84,39,1.25,.06);
    }else if(e.kind==='seal'){
      layer('sine',205,48,.25,.095);layer('noise',950,170,.16,.085);
    }else if(e.kind==='lantern'){
      layer('sine',587,585,1.3,.047);layer('sine',1179,1174,.82,.02);
    }else if(e.impact && e.amount>0){
      if(now-lastStrike<.035)return;lastStrike=now;
      const stone=e.impact==='stone',magic=e.impact==='arcane',metal=e.impact==='metal';
      layer('noise',stone?610:metal?3400:1800,stone?180:510,.13,.19);
      layer('sine',stone?121:170,stone?42:63,.15,.13);
      if(metal||magic)layer('triangle',magic?950:1410,magic?1420:820,.19,.056);
    }else if(e.kind==='draw'){
      layer('sine',180,490,.68,.035);layer('noise',330,1900,.30,.045);
    }else if(e.kind==='charged'){
      chime([740,988],.033);
    }else if(e.kind==='release'){
      layer('noise',1200,230,.23,.065+.07*e.power);
      layer('triangle',154,54,.23,.055+.07*e.power);
    }else if(e.kind==='evade'||e.kind==='blink'){
      layer('noise',e.kind==='blink'?2800:1050,240,.26,.095);
      if(e.kind==='blink')chime([880,1175],.023);
    }else if(e.kind==='step'){
      layer('noise',440,165,.11,.048);layer('sine',92,49,.09,.038);
      if(e.stone)layer('triangle',330,215,.19,.014);
    }else if(e.kind==='parry'){
      layer('noise',2700,730,.095,.16);layer('triangle',1640,1150,.27,.065);
    }else if(e.kind==='volley' && e.amount>0){
      if(now-lastHurtSound<.065)return;lastHurtSound=now;layer('sine',128,43,.22,.16);layer('noise',740,260,.14,.13);
    }else if(e.kind==='prepare'){
      if(MarchGame.forms[type]){
        const hz=MarchGame.forms[type].tone;
        layer('triangle',hz*.55,hz*1.45,.32,.039);layer('noise',hz*2,hz*5,.19,.036);
      }else if(type==='ranger')layer('noise',340,1050,.32,.045);
      else if(['guard','knight','spearman'].includes(type))layer('noise',320,730,.17,.03);
    }else if(e.kind==='swing'){
      if(MarchGame.forms[type]){
        const hz=MarchGame.forms[type].tone;
        layer('sine',hz*1.55,hz*.64,.32,.088);layer('noise',hz*5,hz,.22,.08);
      }else if(type==='ranger')layer('triangle',470,155,.12,.055);
      else if(['mage','warden','storm'].includes(type))layer('sine',310,680,.15,.06);
      else layer('noise',720,2600,.16,.145);
    }else if(['cast','technique','meteor'].includes(e.kind)||e.kind==='skill'&&!e.amount){layer('triangle',220,550,.18,.04);}
  }
  let footstep=0,parryCue=null;
  function fieldSounds(dt){
    const u=game.units[game.captain];
    if(!pilot.active()||pilot.suspended||dialog.open)return;
    if(!u.evade&&(game.input.forward||game.input.side)&&game.actionSpeed(u)>0){
      footstep-=dt;
      if(footstep<=0){combatSound({kind:'step'});footstep=u.type==='knight' ? .24 : .38;}
    }else footstep=.1;
    const p=game.parry;
    if(p&&p!==parryCue&&game.parryTime(p.foe)<=p.window){
      chime([830,1245],.05,[0,.06]);parryCue=p;
    }
  }
  function select(id) {
    if(!game.select(id))return;
    chime([392],.018);
    updateHUD();
    $('roster').querySelector('[data-unit="'+id+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function aim(x,y,lane) {
    const unit = game.units[game.selected];
    if (!unit.hp) { notify("角色已撤退，請重新挑戰。"); return; }
    const gathering=game.gathering;
    const issued=gathering?game.gatherAt({x,y},lane):game.world&&game.phase==='command'&&lane!==undefined?
      game.orderCompany({x,y},game.company,false,lane):game.aim(unit.id,x,y);
    if (issued) {
      if(game.world)coach.select(null);
      if(gathering)notify(game.battle.notice,1350);
      else if(!game.world)notify("朝向已調整",1250);
      chime([392,494],.023);
      updateHUD();
    } else if(game.world && game.phase==='command'){notify('請選擇可通行的地面。');}
    else if (game.phase === "running") {
      notify("請打開軍令沙盤再下達指令");
    }
  }
  const field = new Battlefield($("map-scene"), {onSelect:select,onAim:aim});
  let lastReview=null;
  function undoOrder(){
    game.gathering=false;
    if(!game.undoOrder())return;
    coach.select(null);
    if(!Object.values(game.orders).some(o=>o.goal)&&game.elapsed===0)lessonStep=0;
    chime([392,294],.021);updateHUD();
  }
  $('undo-order').onclick=undoOrder;
  $('journey-report').onclick=result;
  $('last-review').onclick=()=>BattleReview.open(lastReview,showDialog,formatTime,closeDialog);

  function buildRoster() {
    $("roster").innerHTML = game.units.map(unit => {
      const type = MarchGame.types[unit.type];
      return '<article class="fighter" data-unit="'+unit.id+'"><button class="unit-select" data-select="'+unit.id+'" aria-label="選中'+type.name+'"><img src="'+MarchGame.artwork(unit.type)+'" alt=""><span class="fighter-info"><strong>'+type.name+'</strong><span class="fighter-stats"><span class="life"></span><span>攻擊 '+game.basicDamage(unit.type)+'</span></span><span class="life-track"><i></i></span></span></button><button class="fighter-config" data-config="'+unit.id+'" aria-label="配置'+type.name+'" title="配置兵種與技能">'+icon("settings")+'</button></article>';
    }).join("");

  }

  function battleRewards(){
    const rewards=game.newUnlocks.map(t=>MarchGame.types[t].name).concat(game.learnedThisBattle.map(s=>s.name));
    if(game.earnedMemory)rewards.push('記憶點 +1');
    return rewards;
  }
  function updateHUD() {
    const phase = game.phase;
    const touch=!pilot.requiresLock;
    const stage = stages[game.stageIndex];
    text("chapter",stage.chapter); text("region",stage.region); text("stage-title",game.stage.name);
    text("target-name",stage.fort);
    text("objective-kind",game.stage.training?'新兵練習':game.swarm ? "敵方小兵" : game.duel ? "決鬥對手" : "戰場目標");
    text("hp-label",game.swarm ? "剩餘敵軍" : game.duel ? "對手生命" : "敵軍士氣");
    text("enemy-detail",game.swarm ? (game.stage.training&&game.waveRest!=null?'下一波 '+Math.ceil(game.waveRest)+' 秒':'第 '+game.wave+' / '+game.waveCount+' 波 · 場上 '+game.mobs.filter(m=>m.hp).length+' 名')+(game.stage.training?' · 擊退 +10 經驗':'') : game.duel ? game.target.state : "");
    if(game.stage.requiredAction && game.defeated>=game.swarmTotal && !game.lessonUsed[game.stage.requiredAction])text('enemy-detail','擊退完成 · 再使用一次 '+(game.stage.requiredAction==='primary'?'技能':'位移')+' 完成練習');
    keyed("objective-icon",stage.fort,elIcon(game.swarm?"squad":game.duel ? classes[game.stage.portrait==="hunter"?"ranger":"mage"].icon : "castle"));
    text('roster-heading','出戰角色');
    const status = game.paused || pilot.suspended && phase==='running' ? "已暫停" : game.duel && phase==="won" ? "已勝出" : phases[phase];
    keyed("phase-badge",status,"<b></b>"+status);
    $("phase-badge").className = "phase-badge " + (phase === "command" ? "command" : phase === "running" || phase === "won" ? "active":"");
    text("health-numbers",game.swarm ? (game.swarmTotal-game.defeated)+" / "+game.swarmTotal : game.target.hp.toLocaleString("en-US")+" / "+game.target.maxHp.toLocaleString("en-US"));
    $("hp-fill").style.width = ((game.swarm ? (game.swarmTotal-game.defeated)/game.swarmTotal : game.target.hp/game.target.maxHp)*100)+"%";
    if(game.stage.endless){const alive=game.mobs.filter(m=>m.hp).length;
      text('objective-kind','無盡哨站 · 第 '+game.wave+' 波');text('health-numbers',alive+' / '+game.mobs.length);
      text('enemy-detail',game.waveRest!=null?'波次完成 · 休整恢復生命':'本波'+(game.wave%3===0?'精銳突擊':game.wave%3===2?'弓手壓陣':'步兵推進')+' · 累計擊退 '+game.defeated);
      $('hp-fill').style.width=100*alive/game.mobs.length+'%';}
    if(game.stage.endless){
      const boss=game.mobs[0];
      if(boss.bossType){
        const ability=MarchGame.bossSkills[boss.bossType];
        text('target-name','英雄首領 · '+boss.name);text('hp-label','首領生命');
        text('health-numbers',boss.hp+' / '+boss.maxHp);$('hp-fill').style.width=100*boss.hp/boss.maxHp+'%';
        text('enemy-detail',!boss.hp?'首領已擊退 · 休整中':(boss.cast?'正在施放':'絕技')+'「'+ability.name+'」 · '+ability.hint);
      }else if(game.wave%10===9 && game.waveRest!=null)text('enemy-detail','下一波將迎戰英雄首領');
    }
    if(game.trial){
      text('objective-kind','孤鋒試煉 · '+stage.name);
      text('target-name',stage.name);
      text('hp-label',stage.objective);
      text('health-numbers',game.trial.score+' / '+stage.goal);
      $('hp-fill').style.width=100*game.trial.score/stage.goal+'%';
      text('enemy-detail',game.trialHint());
    }
    $('battle-screen').dataset.arcade=stage.arcade||'';
    if(game.arcade){
      text('objective-kind','奇境遊樂場');
      text('target-name',stage.name);text('hp-label',stage.objective);
      text('health-numbers',Math.floor(game.arcade.score)+' / '+stage.goal+' '+stage.unit);
      $('hp-fill').style.width=Math.min(100,100*game.arcade.score/stage.goal)+'%';
      text('enemy-detail',game.arcadeHint());
    }
    const time = formatTime(game.elapsed);
    const limit = game.stage.endless?'無時限':formatTime(game.stage.limit);
    keyed("time-value",time+limit,"<b>"+time+"</b> / "+limit);
    const inCommand = phase === "command";
    text('window-label',game.world?'步卒軍令':'單人戰鬥');
    const tactical=game.world&&(inCommand||game.watchArmy&&phase==='running');
    $('battle-screen').dataset.mode=tactical?'orders':pilot.active()?'hero':'idle';
    $('battle-screen').dataset.journey=String(!!game.journey);
    $('wayfarer').hidden=!game.journey;
    if(game.journey){
      const earned=battleRewards();
      text('journey-title',game.stage.name+' · 勝利'+(earned.length?'　獲得 '+earned.join('、'):''));
      text('journey-hint',(touch?'推動搖桿':'WASD 移動 · ← → 轉向')+'，走進路門前往下一站');
      text('journey-report',touch?'戰報':'戰報 · B');
    }
    $('army-orders').hidden=!tactical;
    $('undo-order').hidden=!inCommand||!game.orderHistory.length;
    text('undo-order',touch?'↶ 撤銷':'↶ 撤銷軍令 · Z');
    $('troop-map').hidden=!game.world||phase!=='running'||game.watchArmy;
    text('troop-map',touch?'指揮':'指揮 M · 暫停');
    $('lane-order').hidden=!game.world||game.stage.plain||!inCommand;text('lane-order','渡河路線 · '+['北灘','中橋','南灘'][game.line]);
    $('front-lines').hidden=!game.battle||game.stage.plain;
    if(game.battle){
      const battle=game.battle,flags=battle.flags;
      flags.forEach((f,i)=>{
        const el=$('front-lines').children[i];
        el.dataset.side=f.owner===1?'ally':f.owner===-1?'enemy':'open';
        el.textContent=f.name+' '+(f.owner===1?'我':f.owner===-1?'敵':'爭');
        el.style.setProperty('--control',Math.abs(f.control)+'%');
        el.style.setProperty('--tint',f.control<0?'#d7856f':'#a0d4ad');
      });
      const living=game.troops.filter(u=>u.hp);
      text('objective-kind','會戰 · 戰旗優勢消耗敵方士氣');
      text('target-name',stage.fort);text('hp-label','我軍 / 敵軍士氣');
      text('health-numbers',Math.ceil(battle.alliedMorale)+' / '+Math.ceil(battle.enemyMorale));
      $('hp-fill').style.width=battle.enemyMorale+'%';
      const reserve=battle.reserve?' · '+Math.ceil(battle.reserveAt-game.elapsed)+' 秒後敵援抵達'+flags[battle.reserveLane].name:'';
      text('enemy-detail','我軍 '+living.length+' · 敵軍 '+game.mobs.filter(m=>m.hp).length+reserve);
      const general=battle.general;
      if(general?.hp && (general.rush||general.recoverUntil>game.elapsed)){
        text('enemy-detail',general.rush?'赫嵐 · '+general.state+'　'+general.hp+' / '+general.maxHp:'赫嵐喘息 · 部隊傷害恢復');
      }
      if(stage.plain){
        const remaining=game.mobs.filter(m=>m.hp).length+battle.reserve;
        const total=game.mobs.length+battle.reserve;
        const hold=stage.objective==='堅守',leader=battle.leader;
        text('objective-kind',(stage.province?stage.name:'平原遭遇戰')+' · '+stage.objective);
        text('hp-label',hold?'堅守倒數':leader?'主將生命':'剩餘敵軍（含增援）');
        text('health-numbers',hold?formatTime(Math.ceil(Math.max(0,stage.limit-game.elapsed))):leader?leader.hp+' / '+leader.maxHp:remaining+' / '+total);
        $('hp-fill').style.width=100*(hold?Math.max(0,1-game.elapsed/stage.limit):leader?leader.hp/leader.maxHp:remaining/total)+'%';
      }
      text('army-state',stage.province?stage.name+' · '+stage.objective+(inCommand?'（暫停）':'（行軍）'):inCommand?'軍令沙盤 · 時間暫停':'觀察行軍 · 時間流動');
      if(game.gathering)text('army-state','點地面或戰旗集結');
      text('army-tip',inCommand&&game.orderHistory.length?'確認路線後可觀察行軍，或返回英雄。':battle.noticeUntil>game.elapsed?battle.notice:inCommand?'選一支隊伍，再點地面下令。':'點「暫停改令」重新部署，或返回英雄。');
      for(const b of $('army-orders').querySelectorAll('[data-company]')){
        const key=b.dataset.company,count=living.filter(u=>u.company===key).length;
        b.disabled=!inCommand||!count;b.setAttribute('aria-pressed',String(key===game.company));
        const order=game.orders[key],flag=order.goal&&flags.find(f=>Math.hypot(f.x-order.goal.x,f.y-order.goal.y)<1);
        const status=!count?'已撤退':order.escort?'跟隨英雄':!order.goal?'待命':flag?flag.name:order.gather?'集結點':'指定地點';
        const label=MarchGame.companies[key].name+' '+count;
        if(b.dataset.route!==status||b.dataset.label!==label||b.dataset.input!==(touch?'touch':'mouse')){
          b.dataset.label=label;b.dataset.route=status;b.dataset.input=touch?'touch':'mouse';
          const shortcut=Object.keys(MarchGame.companies).indexOf(key)+1;
          b.innerHTML='<span>'+(touch?'':'<kbd>'+shortcut+'</kbd>')+label+'</span><small>'+status+'</small>';
          b.setAttribute('aria-keyshortcuts',String(shortcut));
        }
      }
      for(const b of $('army-orders').querySelectorAll('[data-flag]')){
        const flag=flags[Number(b.dataset.flag)];
        b.textContent=stage.plain?flag.name:flag.name+' · '+(flag.owner===1?'我':flag.owner===-1?'敵':'爭');
        b.disabled=!inCommand||!living.some(u=>u.company===game.company);
      }
      text('rally-order',game.orders[game.company].escort?'停止跟隨':'跟隨英雄');
      $('rally-order').disabled=!inCommand||!living.some(u=>u.company===game.company);
      $('gather-order').disabled=!inCommand||!living.length;
      $('gather-order').setAttribute('aria-pressed',String(game.gathering));
      text('gather-order',game.gathering?'取消選點':touch?'全軍集結':'全軍集結 G');
      if(game.gathering)text('army-tip','點一下集結位置，所有仍在場的部隊都會前往。');
      text('watch-army',inCommand?'觀察行軍':'暫停改令');
    }
    text('window-value',['won','lost'].includes(phase)?'已結束':'Esc 隨時暫停');
    const selected=game.units[game.selected];
    const timing=selected.skillDelay ? "延後 "+selected.skillDelay+" 秒" : "就緒即放";
    text("quick-timing",numerals[selected.id]+" · "+timing);
    $("quick-orders").setAttribute("aria-label","查看"+selected.name+"施法時機，目前"+timing);
    const mainMode = phase==='ready'&&!game.canEnterStage(game.stageIndex)?'training':game.paused ? "paused" : pilot.suspended && phase==='running' ? 'mouse' : phase;
    const buttons = {training:['book','前往角色訓練'],ready:["swords","開始行軍"],running:["pause","暫停行軍"],mouse:["play","繼續戰鬥"],paused:["play","繼續行軍"],command:["flag","完成指揮"],won:["trophy","查看戰果"],lost:["book","查看戰報"]};
    const [actionIcon,label] = buttons[mainMode];
    const touchLabel=tactical?'返回英雄':mainMode==='running'?'暫停':mainMode==='paused'?'繼續':label;
    keyed("main-action",mainMode+game.stageIndex+!!tactical+touch,elIcon(actionIcon)+"<span>"+(touch?touchLabel:tactical?'返回英雄 · M':game.stage.training&&mainMode==='ready'?'開始訓練':game.swarm && mainMode==="ready" ? "開始迎戰" : game.duel && mainMode==="ready" ? "開始決鬥" : label)+"</span>");
    keyed("speed",speed,elIcon("speed")+"<span>"+speed+"× 速度</span>");
    text('roster-count',game.world?'英雄 1 · 士兵 '+game.troops.filter(u=>u.hp).length+'/'+game.troops.length:'單人出戰');
    for (const card of $("roster").querySelectorAll("[data-unit]")) {
      const unit = game.units[Number(card.dataset.unit)];
      const selected = game.selected === unit.id;
      card.classList.toggle("selected",selected);
      card.querySelector(".unit-select").setAttribute("aria-pressed",String(selected));
      card.querySelector(".life").textContent="生命 "+unit.hp+"/"+unit.maxHp;
      if(game.stage.endless)card.querySelector('.fighter-stats span:last-child').textContent='攻擊 '+Math.round(game.basicDamage(unit.type)*(1+.12*game.runRanks.power));
      card.querySelector(".life-track i").style.width=(unit.hp/unit.maxHp*100)+"%";
      card.querySelector(".fighter-info strong").textContent=(unit.id===game.captain?"★ ":"")+unit.name;
      card.title=unit.status+" · "+MarchGame.types[unit.type].skill;
    }
    $("appoint").hidden=game.phase!=="ready" || game.units.length===1;
    updateLesson();syncSound();
  }
  function syncSound() {
    const label = soundEnabled ? "關閉音效" : "開啓音效";
    for(const id of ['home-sound','modern-sound']){
      keyed(id,label,elIcon(soundEnabled?'sound':'muted')+'音效'+(soundEnabled?'開':'關'));
      $(id).setAttribute('aria-pressed',String(soundEnabled));
    }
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
    if(!sameView)dialog.scrollTop=0;
    if (!dialog.open) dialog.showModal();
    if (sameView && focusIndex >= 0) $("dialog-content").querySelectorAll("button")[focusIndex]?.focus({preventScroll:true});
    $("nav-codex").classList.toggle("current",view === "codex");

  }
  function closeDialog(){ if (dialog.open && !(dialog.dataset.view==='run-upgrade' && game.upgradePending)) {dialog.close();if(pilot.active())pilot.engage();} }
  function runUpgrade(){
    const u=game.units[game.captain],r=game.runRanks;
    const choices=[
      ['vitality','強健體魄','生命上限 '+u.maxHp+' → '+(u.maxHp+35)+'，同時恢復 35 點生命。'],
      ['power','戰技精通','技能傷害加成 '+25*r.power+'% → '+25*(r.power+1)+'%，普攻加成 '+12*r.power+'% → '+12*(r.power+1)+'%。'],
      ['recovery','乘勝回春','每擊退一名敵人，恢復生命 '+5*r.recovery+' → '+5*(r.recovery+1)+' 點。']
    ];
    showDialog(title('ENDLESS WATCH','第 '+game.wave+' 波已通過')+'<p class="dialog-desc">選擇一項本局強化。相同強化可以疊加，選好後繼續迎戰。</p><div class="talent-grid">'+
      choices.map(([key,name,detail])=>'<button type="button" class="talent-card run-choice" data-run-upgrade="'+key+'"><strong>'+name+'</strong><p>'+detail+'</p><small>選擇強化 →</small></button>').join('')+'</div>','run-upgrade');
  }
  function title(eyebrow,name) { return '<div class="dialog-label" lang="en">'+eyebrow+'</div><h2 id="dialog-title">'+name+'</h2>'; }
  function dialogButton(action, label, primary=false, image="") {
    return '<button class="'+(primary?"primary-button":"paper-button")+'" data-action="'+action+'">'+(image?elIcon(image):"")+label+'</button>';
  }
  function confirmProgressReset(){
    if(!homeVisible)return;
    showDialog(title('MARCHWARD','重置所有遊戲進度？')+
      '<p class="dialog-desc">將清除這個瀏覽器中本遊戲的劇情與結局、通關紀錄、英雄解鎖、經驗、技能和記憶。音效與視角設定會保留。</p>'+
      '<p class="reset-warning">清除後無法復原。只想複習操作，可以在英雄殿同步後點「玩法指南」重練。</p>'+
      '<div class="dialog-actions">'+dialogButton('close','取消，保留進度',true)+dialogButton('erase-progress','清除並重新開始')+'</div>','reset-progress');
    dialog.querySelector('[data-action=close]').focus({preventScroll:true});
  }
  function resetProgress(){
    if(!homeVisible||!dialog.open||dialog.dataset.view!=='reset-progress')return;
    try{
      // The legacy records also unlock stages on startup.
      localStorage.removeItem('marchward-records');
      localStorage.removeItem('marchward-progress');
    }catch{
      showDialog(title('MARCHWARD','重置未完成')+'<p class="dialog-desc">無法清除瀏覽器中的遊戲資料。請檢查網站儲存權限後再試。</p>'+
        '<div class="dialog-actions">'+dialogButton('close','返回',true)+'</div>','reset-error');
      return;
    }
    location.reload();
  }
  $('reset-progress').onclick=confirmProgressReset;

  function trainingGoal(i,type){
    const mouse=pilot.requiresLock;
    if(i===6){
      const aim=MarchGame.types[type].range>7?'瞄準':'靠近';
      return aim+'陪練，長按'+(mouse?'左鍵':'普攻')+'再鬆開';
    }
    if(i===7)return (mouse?'按 E':'點技能')+' 出招，擊退 4 人';
    return (mouse?'按 Shift':'點位移')+' 閃避，擊退 5 人';
  }
  function guide() {
    const rows=[
      ['squad','會戰軍令','按 M 暫停，選擇盾衛、遊弓或疾行槍隊，點戰旗即可按對應渡口前進。也可以點地面指定陣地，或用 F 讓選中隊伍持續跟隨英雄，再按一次即可駐守。英雄在附近時，友軍每次攻擊增加四點傷害。'],
      ['spark','戰役學習技能','WASD 移動，輕點左鍵或 J 普攻，按住一秒再鬆開可打出兩倍傷害。通關營地初試開放右鍵研習；通關技能演練開放 Shift 研習；位移演練需實際使用 Shift，完成後可研習位移並解鎖槍兵。每名角色獨立訓練。'],
      ['swords','戰鬥操作','圖示右下角的 LMB 表示滑鼠左鍵普攻，RMB 表示滑鼠右鍵技能（學會後），J / E 也可觸發。完成技能演練並達到 70 經驗後可點亮 R，完成位移演練並達到 120 經驗後可點亮 T。重玩訓練時只開放該課允許的操作。滑鼠控制視角，Esc 釋放滑鼠並暫停。'],
      ['compass','角色專屬位移','Shift 學會後：劍士滑鏟、遊俠翻滾、法師傳送、騎士策馬疾行、槍兵撤步。WASD 指定位移方向，注意消耗與冷卻，所有位移都受牆體和河流阻擋。'],
      ['flag','戰旗與士氣','旗圈內至少要有三人。人數佔優的一方推動奪旗進度。控制的戰旗越多，對方士氣下降越快。敵軍援兵會從預告的戰線加入；敵軍士氣耗盡或全軍撤退即可獲勝。'],
      ['camp','返回英雄殿','結算時點選返回英雄殿，或按 Esc 後點選頂部英雄殿按鈕。中途返回會結束本場戰鬥，已獲得的經驗與解鎖會儲存。']
    ];
    if(!pilot.requiresLock){
      rows.splice(0,4,
        ['compass','移動與視角','左手拖曳搖桿移動，右手在戰場空白處滑動轉向。點左上「視角」切換第一、第三人稱。可在「選單」調整視野。'],
        ['swords','普攻與技能','輕點普攻出招，長按一秒再鬆開可打出兩倍傷害。點技能或位移圖示出招，倒數結束後可以再次使用。'],
        ['squad','指揮部隊','點「指揮」暫停，先選隊伍，再點地圖或「跟隨英雄」。點「觀察行軍」看部隊移動，點「返回英雄」親自帶隊。'],
        ['spark','學習招式','完成三堂訓練後，到英雄殿開啟「技能研習」，花費能力點解鎖和強化招式。']);
      rows.at(-1)[2]='點「選單」可查看關卡或返回英雄殿。中途返回會結束本場戰鬥。';
    }
    rows.splice(2,0,['swords','首領技能格擋','只有首領、主將與決鬥英雄的傷害技能可以接招。小兵攻擊和首領普攻都要閃避。'+(pilot.requiresLock?'出現提示時按一次空白鍵，等外圈轉金，沿箭頭移動滑鼠。':'點「接招」，等外圈轉金，再沿箭頭滑動手指。')+'連擊要逐次接招。出招和收勢時無法格擋。']);
    rows.unshift(['helm','英雄殿','在工作臺按 F 或點「上傳意識」。身體留在河西修配廠，意識進入英雄殿。用 WASD、方向鍵或搖桿走近英雄，也可點地面或英雄移動。點「前往異靈庭」或按 Q 可走訪七位異靈。靠近後按 E 或點「同步」再選戰場。按「回殿中走動」可換人。主線首次過關獲得記憶點，可用來喚醒英雄的記憶。']);
    const start=hall.walking?
      dialogButton('approach','走向'+MarchGame.types[hall.recommended()].name,true,'compass'):
      '<button class="primary-button" data-deploy="6">'+(game.learned(game.chosenType)?'重練第一課':'開始第一課')+'</button>';
    const help='<section class="first-steps"><h3>第一次玩，從這裡開始</h3><p>'+
      (hall.walking?'走近一位彩色英雄，'+(pilot.requiresLock?'按 E 同步。':'點「同步」。')+'選金色的「開始訓練」，用普攻擊退 3 名陪練。':
        '已同步'+MarchGame.types[game.chosenType].name+'。第一課要'+trainingGoal(6,game.chosenType)+'。')+
      '接著走進路門練習技能和位移。重練會保留進度。</p>'+
      '<div class="dialog-actions">'+start+dialogButton('confirm-reset','重置進度')+'</div></section>';
    showDialog(title('FIELD MANUAL','玩法指南')+help+'<ol class="guide-list">'+rows.map(r=>'<li>'+elIcon(r[0])+'<div><strong>'+r[1]+'</strong><p>'+r[2]+'</p></div></li>').join('')+'</ol><div class="dialog-actions">'+dialogButton('close','返回',true,'map')+'</div>','guide');
  }
  const inlineSkill=(type,slot)=>'<i class="skill-inline">'+skillIcon(type,slot)+'</i>';
  function controlLabel(key){
    if(pilot.requiresLock)return key;
    return ({'左鍵':'普攻','右鍵':'技能',Shift:'位移',R:'副技',T:'絕技'})[key]||key;
  }
  function codex(type=game.units[game.selected].type) {
    const t=MarchGame.types[type];
    const tabs=Object.keys(classes).map(k=>'<button data-codex="'+k+'" aria-pressed="'+(k===type)+'">'+MarchGame.types[k].name+(game.unlockedTypes.includes(k)?'':' · 未解鎖')+'</button>').join("");
    const lessons=MarchGame.skillbook[type].map(s=>'<p><strong>'+inlineSkill(type,s.slot)+controlLabel(s.key)+' · '+s.name+'</strong><br>'+s.description+'<br>'+(game.ranks[type][s.slot]?'已點亮':game.learned(type,s.slot)?'可在技能研習點亮':s.slot==='primary'?'通關營地初試解鎖':(s.slot==='secondary'?'完成技能演練':'完成位移演練')+'並累計 '+s.xp+' 經驗解鎖')+' · 冷卻 '+s.cooldown+' 秒<br>'+timingText(s)+'</p>').join('');
    showDialog(title("FIELD BESTIARY","英雄圖鑑")+'<div class="book-tabs">'+tabs+'</div><div class="codex-panel"><img src="'+MarchGame.artwork(type)+'" alt="'+t.name+'"><div class="codex-copy"><h3>'+t.name+' · '+MarchGame.memories[type].hero+'</h3><p class="unlock-note">'+unlockText(type)+' · 練習經驗 '+game.practiceXP[type]+'</p><p>'+classes[type].line+'</p>'+(MarchGame.forms[type]?'<p>異靈庭 · '+MarchGame.forms[type].title+'。在殿中按 Q 換庭，走近同步後可看傳記。</p>':'')+lessons+'<strong>'+inlineSkill(type,'mobility')+controlLabel('Shift')+' · '+t.mobility.name+'</strong><p>'+(game.ranks[type].mobility?'已點亮。':game.mobilityLearned(type)?'可在技能研習點亮。':'通關該角色的主動技能演練解鎖。')+t.mobility.description+' 消耗 '+t.mobility.cost+' '+t.mobility.resource+'，冷卻 '+t.mobility.cooldown+' 秒。<br>'+timingText(t.mobility)+'</p></div></div><div class="dialog-actions">'+dialogButton("close","返回",true,"map")+'</div>',"codex");
  }
  function timingText(s){
    return (s.windup?'前搖 '+s.windup.toFixed(2)+' 秒':'即時起動')+' · 收勢 '+s.recovery.toFixed(2)+' 秒';
  }
  function talents(){
    const t=game.chosenType,hero=MarchGame.types[t],points=game.points(t);
    const list=[...MarchGame.skillbook[t],{slot:'mobility',key:'Shift',...hero.mobility}];
    const cards=list.map(skill=>{
      const {slot,key,name,description,cooldown}=skill;
      const r=game.ranks[t][slot],ready=game.eligible(t,slot);
      const need={primary:'完成營地初試',mobility:'完成技能演練',secondary:'完成技能演練並積累 70 經驗',ultimate:'完成位移演練並積累 120 經驗'}[slot];
      return '<article class="talent-card"><header>'+inlineSkill(t,slot)+'<strong>'+name+'</strong><kbd>'+controlLabel(key)+'</kbd></header><p>'+description+'</p><small>'+(!ready?need:r?'已點亮 '+r+' / 3 階':'可點亮')+' · 冷卻 '+(cooldown*game.cdFactor(t,slot)).toFixed(1)+' 秒<br>'+timingText(skill)+'</small><button class="paper-button" data-invest="'+slot+'" '+(!ready||!points||r===3?'disabled':'')+'>'+(r===3?'已滿階':!ready?'尚未開放':!points?'需要 1 能力點':r?'強化 · 1 點':'點亮 · 1 點')+'</button></article>';
    }).join('');
    showDialog(title('SKILL BOOK',hero.name+' · 技能研習')+'<p class="dialog-desc">等級 '+game.level(t)+'　可用能力點 '+points+'。每 30 經驗升一級，獲得 1 點。無盡首次通過每組三波再得 1 點。訓練課提供試用招式，實戰技能在這裡點亮。二階、三階分別縮短基礎冷卻 18%、36%。</p><div class="talent-grid">'+cards+'</div>','talents');
  }
  const modeGroups=[
    ['奇境遊樂場',MarchGame.arcade.map(t=>t.id)],
    ['孤鋒試煉 · 單人迎戰首領',MarchGame.trials.map(t=>t.id)],
    ['王國版圖 · 東境遠征',MarchGame.provinces.map(p=>p.id)],
    ['新手訓練',[6,7,8]],['北境軍團會戰',[0,1,2]],['英雄試煉與遭遇戰',[3,4,5]],['無盡挑戰',[9]],['長風平原 · 遭遇戰',MarchGame.stages.map((s,i)=>s.plain&&!s.province?i:null).filter(i=>i!==null)]
  ];
  let lessonStep=0;
  function accessHint(i){
    if(game.canEnterStage(i))return '可進入';
    if(stages[i].province)return '先佔領'+Kingdom.missing(game,stages[i]).join('、');
    if(i===7)return '先用此英雄完成營地初試';
    if(i===8)return '先用此英雄完成主動技能演練';
    return '先通過「'+MarchGame.stages[i-1].name+'」，或完成此英雄的三堂訓練';
  }
  function stagePicker(duelsOnly=false){
    const groups=duelsOnly?[['英雄決鬥',[3,4]]]:modeGroups;
    const sections=groups.map(([name,ids])=>'<h3 class="atlas-group">'+name+'</h3><div class="atlas-list">'+ids.map(i=>
      '<button class="stage-choice" data-brief="'+i+'"><strong>'+MarchGame.stages[i].name+'</strong><span>'+(!game.canEnterStage(i)?'未解鎖 · 看教學':game.completedStages.includes(i)?'已通關':'可進入')+' ›</span></button>').join('')+'</div>').join('');
    showDialog(title('CAMPAIGN ATLAS',duelsOnly?'英雄決鬥':'關卡總覽')+sections,'stages');
  }
  function arcadePicker(){
    const cards=MarchGame.arcade.map(s=>{
      const record=best[s.id],done=game.completedStages.includes(s.id);
      const stat=done?(s.arcade==='ice'?'已完成':Number.isFinite(record)?'最佳 '+formatTime(record):'已完成'):'首勝 +30 經驗';
      return '<button class="arcade-card" data-deploy="'+s.id+'" data-game="'+s.arcade+'">'+
        '<canvas aria-hidden="true" width="480" height="244"></canvas><span><strong>'+s.name+
        '</strong><small>'+s.limit+' 秒</small></span><p>'+s.description+'</p><b>'+stat+'<em>出發 ›</em></b></button>';
    }).join('');
    showDialog(title('HALL ARCADE','奇境遊樂場')+'<div class="arcade-grid">'+cards+'</div>','arcade');
    ArcadeView.preview(dialog);
  }
  function trialPicker(){
    const rows=MarchGame.trials.map((t,i)=>{
      const done=game.completedStages.includes(t.id);
      const faces=t.bosses.map(k=>'<img alt="'+MarchGame.types[k].name+'" src="'+MarchGame.artwork(k)+'">').join('');
      return '<button class="trial-row" data-brief="'+t.id+'"><b>0'+(i+1)+'</b><span><strong>'+t.name+'</strong><small>'+
        t.objective+' · '+t.limit+' 秒'+(done?' · 已通關':'')+'</small></span><i>'+faces+'</i><em>›</em></button>';
    }).join('');
    showDialog(title('SOLO TRIALS','孤鋒試煉')+'<p class="dialog-desc">'+MarchGame.types[game.chosenType].name+
      '獨自出戰。任選一關，首次通關獲得 30 經驗。</p><div class="trial-list">'+rows+'</div>','trials');
  }
  function briefing(i){
    const here=!homeVisible&&i===game.stageIndex,allowed=game.canEnterStage(i);
    const demo=here&&(stages[i].training||game.world)&&!homeVisible?
      '<div class="dialog-actions">'+dialogButton('coach',coach.enabled?'關閉動作示範':'開啟動作示範',false,'guide')+'</div>':'';
    const steps=MarchLessons[i].map(([heading,hint])=>'<li><strong>'+heading+'</strong><p>'+lessonHint(hint)+'</p></li>').join('');
    const action=here&&!['won','lost'].includes(game.phase)?dialogButton('close','返回戰場',true):allowed?
      '<button class="primary-button" data-deploy="'+i+'">開始'+(i>=6&&i<=8?'練習':'挑戰')+'</button>':'<p>'+accessHint(i)+'</p>';
    const generalTip=(i<3||stages[i].plain||stages[i].province)?'<p class="dialog-desc"><strong>★ 赤騎將・赫嵐</strong>　'+
      (stages[i].objective==='主將'?'他會隨援軍登場，擊退他即可獲勝。':'他會率領中路部隊進場。')+
      '赤騎突進時可側移離開紅色路線，或'+(pilot.requiresLock?'按空白鍵':'點「接招」')+'，等外圈轉金後向上滑動。格擋只保護英雄。他在突進後會喘息 1.6 秒，這時部隊可打出完整傷害。生命降至一半後，他會更頻繁地突進。</p>':'';
    const commands=generalTip?'<p class="dialog-desc">暫停時先選隊伍，再點戰旗或地面。點「全軍集結」再指定一處，三隊就會一起前往。勝利後走進路門前往下一站。'+(pilot.requiresLock?'按 1、2、3 選隊，G 集結，Z 撤銷，B 看戰報。':'')+'</p>':'';
    const trial=stages[i].trial?'<p class="dialog-desc">單人出戰 · 限時 '+stages[i].limit+' 秒</p><div class="trial-foes">'+
      stages[i].bosses.map(k=>'<span><img src="'+MarchGame.artwork(k)+'" alt=""><b>'+MarchGame.types[k].name+'</b><small>'+MarchGame.bossSkills[k].name+'</small></span>').join('')+'</div>':'';
    showDialog(title('FIELD GUIDE',MarchGame.stages[i].name)+demo+commands+generalTip+trial+'<ol class="brief-steps">'+steps+'</ol>'+
      '<div class="dialog-actions">'+(stages[i].trial?dialogButton('trials','孤鋒試煉'):homeVisible&&stages[i].province?dialogButton('realm','王國版圖'):homeVisible&&stages[i].plain?dialogButton('plains','返回平原地圖'):dialogButton('atlas','關卡總覽'))+action+'</div>','brief');
  }
  function lessonHint(hint){
    if(pilot.requiresLock)return hint;
    return hint.replace('按空白鍵或點「接招」','點「接招」').replace('按 W、A、S、D 移動，滑鼠轉向。按 V 或點視角按鈕','拖曳左下搖桿移動，在戰場空白處滑動轉向。點視角按鈕')
      .replace('用 WASD 移動、滑鼠轉向','用搖桿移動、滑動轉向')
      .replace('按 M 或點「指揮」','點「指揮」').replace('按 M 返回英雄身邊，F 可讓選中的部隊跟隨你','點「跟隨英雄」後再點「返回英雄」，所選部隊就會跟著你')
      .replace('按 M 可切換指揮與英雄視角','點「指揮」或「返回英雄」切換視角').replace('按 M','點「指揮」')
      .replace('按右鍵、E 或點技能圖示','點「技能」').replace('按 Shift，或點位移圖示','推動搖桿，再點「位移」')
      .replace(/(?:按|用)?左鍵(?:、J 或點普攻圖示|或 J)/g,'點「普攻」').replace('點「普攻」普攻','點「普攻」');
  }
  function updateLesson(){
    const entries=MarchLessons[game.stageIndex];
    while(lessonStep<entries.length&&entries[lessonStep][2](game))lessonStep++;
    const hidden=homeVisible||!!game.arcade||lessonStep===entries.length||['won','lost'].includes(game.phase);
    if($('lesson-hud').classList.contains('march'))return;
    $('lesson-hud').hidden=hidden;
    const lessonTitle=hidden?game.stage.name:entries[lessonStep][0];
    $('touch-lesson').ariaLabel='本關教學 · '+lessonTitle;
    text('touch-lesson',lessonTitle+' ›');
    if(hidden)return;
    const [heading,hint]=entries[lessonStep];
    const training=game.stage.training;
    $('lesson-hud').classList.toggle('training',!!training);
    if(training){
      text('lesson-count','步驟 '+(lessonStep+1)+' / '+entries.length+'　·　已擊退 '+game.defeated+' / '+game.swarmTotal);
      const aim=MarchGame.types[game.chosenType].range>7?'瞄準陪練':'靠近陪練';
      const basic=pilot.requiresLock?'按住左鍵再鬆開':'按住「普攻」再鬆開';
      const move=pilot.requiresLock?'按 WASD 移動，滑鼠轉向':'左手推搖桿，右手滑動轉向';
      const action=game.stageIndex===7?(pilot.requiresLock?'按 E 施放技能':'點右側「技能」出招'):
        (pilot.requiresLock?'按 Shift 位移':'推搖桿並點「位移」');
      const step=lessonStep===0?(game.stageIndex===6?move:action):lessonStep===1?aim+'，'+basic:'避開紅圈，'+basic;
      if($('coach-demo').hidden)text('lesson-heading',step);
      text('lesson-hint',lessonStep===0&&game.stageIndex===6?aim+'，'+basic+'。':lessonHint(hint));
      return;
    }
    text('lesson-count','本關教學　'+(lessonStep+1)+' / '+entries.length);
    text('lesson-heading',heading);text('lesson-hint',lessonHint(hint));
  }
  function resetStage(i,walking=false) {
    if(storyStage!==i)storyStage=null;
    if(walking)pilot.clear();else pilot.release();
    if(dialog.open)dialog.close();
    clearTimeout(noticeTimer); $("map-notice").classList.remove("show");
    game.reset(i);lessonStep=0;coach.reset();
    if(walking){
      game.start();
      if(game.world){game.openOrders();pilot.release();}
      lastFrame=performance.now();
      chime([392,523,659],.025);
      notify('抵達 '+game.stage.name+(game.world?' · 請部署部隊':''),2100);
    }
    lastPhase=game.phase; lastResult=""; lastCombatSound=game.eventId;
    buildRoster(); updateHUD(); field.draw(game);
  }
  function redeploy(i){
    resetStage(i);
    if(game.trial||game.arcade)onMainAction();
    else if(game.world&&game.start()){game.openOrders();updateHUD();}
  }
  function confirmReset(i) {
    if (game.phase==="ready" || game.phase==="won" || game.phase==="lost") { redeploy(i); return; }
    showDialog(title("REDEPLOYMENT",i===game.stageIndex?"重新部署部隊？":"切換戰役？")+'<p class="dialog-desc">本次戰鬥將結束，角色會回到營地。已取得的經驗與通關紀錄會保留。</p><div class="dialog-actions">'+dialogButton("close","留在戰場")+dialogButton("restart-"+i,"確認部署",true,"camp")+'</div>',"confirm");
  }
  function result() {
    const won=game.phase==="won";
    if(game.record)lastReview=game.record;
    if(game.arcade){
      const a=game.arcade,s=game.stage;
      const reward=won&&a.first?'　首勝 +30 經驗':'';
      const stat=a.ice?'剩餘 '+a.lives+' 次機會':'用時 '+formatTime(game.elapsed)+'　擊退 '+game.defeated+' 人';
      showDialog(title('HALL ARCADE',s.name+' · '+(won?'挑戰成功':game.events.at(-1).text))+
        '<p class="dialog-desc">'+s.objective+' '+Math.floor(a.score)+' / '+s.goal+' '+s.unit+'　'+stat+reward+'</p>'+
        '<p class="dialog-desc">'+s.hint+'</p><div class="dialog-actions">'+dialogButton('home','返回英雄殿')+
        dialogButton('arcade','換個玩法')+dialogButton('restart-'+s.id,'再來一局',true)+'</div>','result');
      return;
    }
    if(game.trial){
      const s=game.stage;
      const action=game.journey?dialogButton('close','繼續行軍',true):dialogButton('restart-'+game.stageIndex,'再次挑戰',true);
      showDialog(title('SOLO TRIALS',s.name+' · '+(won?'試煉完成':game.events.at(-1).text))+
        '<p class="dialog-desc">'+s.objective+' '+game.trial.score+' / '+s.goal+'　用時 '+formatTime(game.elapsed)+'</p>'+
        '<p class="dialog-desc">'+(won?'已通過 '+MarchGame.trials.filter(t=>game.completedStages.includes(t.id)).length+' / 5 場孤鋒試煉。':s.hint)+'</p>'+
        '<div class="dialog-actions">'+dialogButton('home','返回英雄殿')+dialogButton('trials','選擇試煉')+action+'</div>','result');
      return;
    }
    if(game.stage.endless){showDialog(title('ENDLESS WATCH','無盡挑戰結束')+'<p class="dialog-desc">抵達第 '+game.wave+' 波，累計擊退 '+game.defeated+' 名敵人。經驗與波次獎勵已保留，目前可分配 '+game.points(game.chosenType)+' 點。</p><div class="dialog-actions">'+dialogButton('home','返回英雄殿',true,'camp')+'</div>','result');return;}
    const next=game.stage.plain?(stages[game.stageIndex+1]?.mapX?game.stageIndex+1:null):MarchGame.campaign[MarchGame.campaign.indexOf(game.stageIndex)+1]??null;
    const alive=game.units.filter(u=>u.hp>0).length;
    let note=won ? stages[game.stageIndex].fort+"的旗幟已經降下，你贏得了這場戰役。" : "留意敵人的蓄力與地面預警，利用走位和攻擊收勢尋找反擊機會。經驗已保留。";
    if(game.stage.province){
      const n=Kingdom.count(game);
      note=won?game.stage.name+'已歸入嵐川王國。'+(n===MarchGame.provinces.length?'兩路會師，東境七地全數收復。':'已佔領 '+n+' / '+MarchGame.provinces.length+' 處領地。'):
        game.events.at(-1)?.text+'。先前取得的領地仍然保留。';
    }
    else if(game.stage.plain)note=game.events.at(-1)?.text+'。'+game.stage.name+'的戰報已送返營地。';
    else if(game.world)note=won?['石津簽下通商約，第一批車馬從灰石河東岸啓程。霧松關仍擋在山口。','霧松軍收起戰旗。守望者交出山道圖，帶遠征軍穿過霧松林。','冠嶺聯軍退出平原。三國商道相連，遊騎騎士邀你前往林地，爭取邊境英雄的效忠。'][game.stageIndex]:(game.events.at(-1)?.text||'遠征軍撤回營地。');
    if(game.duel) note=won ? game.stage.rival+"收起武器，向你的角色致意。" : game.stage.tactic;
    if(game.swarm) note=won?(game.stage.training?'本次訓練完成，繼續下一場練習。':'巡兵已經全部退場。'):"已擊退 "+game.defeated+" 名巡兵。經驗已保留，可以重新練習。";
    if(game.learnedThisBattle.length)note+=' 開放研習：'+game.learnedThisBattle.map(s=>controlLabel(s.key)+' · '+s.name).join('、')+'。';
    if(won && game.earnedMemory)note+=' 初次通關，英雄殿記憶點 +1。';
    if(won && game.newUnlocks.length)note+=' 新角色已解鎖：'+game.newUnlocks.map(type=>MarchGame.types[type].name+'（'+controlLabel('Shift')+' · '+MarchGame.types[type].mobility.short+'）').join('、')+'。回英雄殿即可操控這位英雄。';
    showDialog(title(won?"VICTORY · CAMPAIGN REPORT":"CAMPAIGN REPORT",won?(game.stage.training?"訓練完成":game.swarm?"林道大捷":game.duel?"決鬥勝利":"會戰勝利"):(alive?(game.swarm?"迎戰超時":game.duel?"決鬥超時":"遠征受挫"):"角色已撤退"))+'<p class="dialog-desc">'+note+'</p><div class="result-stats"><div><span>戰役用時</span><b>'+formatTime(game.elapsed)+'</b></div><div><span>'+(game.swarm?'已擊退':game.duel?'對手生命':'我軍餘部')+'</span><b>'+(game.swarm?game.defeated+' / '+game.swarmTotal:game.world?game.troops.filter(u=>u.hp).length+' / '+game.troops.length:game.target.hp)+'</b></div><div><span>出戰角色</span><b>'+alive+' / '+game.units.length+'</b></div></div>'+(game.record?BattleReview.summary(game.record):'')+'<div class="dialog-actions">'+dialogButton("home","返回英雄殿",true,"camp")+(game.journey?dialogButton('close','繼續行軍',true,'flag')+(game.stage.province?dialogButton('realm','王國版圖',false,'map'):''):game.stage.province?dialogButton("realm","返回王國版圖",true,"map")+(won?"":dialogButton("restart-"+game.stageIndex,"再次出征",false,"flag")):dialogButton(won&&next!==null?"restart-"+next:"restart-"+game.stageIndex,won&&next!==null?"下一場戰役":"再次出征",false,"flag"))+'</div>',"result");
  }
  function onMainAction() {
    if(game.watchArmy){game.watchArmy=false;pilot.engage();updateHUD();return;}
    if(game.phase==="ready") {if(!game.start()){const reason=game.blockedStart;resetStage(6);notify(reason,4000);return;}chime([261.63,329.63,392]);}
    else if(game.paused) game.togglePause();
    else if(game.phase==="command"){coach.select(null);game.resumeCommand();}
    else if(game.phase==="running" && pilot.suspended) { /* A click below reacquires the mouse. */ }
    else if(game.phase==="running") game.togglePause();
    else result();
    if(pilot.active() && !dialog.open)pilot.engage();else pilot.release();
    updateHUD();
  }
  const chapters=['新兵訓練營','北境大會戰','林地與星陣'];
  const routeGoals=[
    '石津軍守在河東。你有十六名盾衛、十二名遊弓和八名疾行槍兵。分派三隊爭奪戰旗，迫使石津軍讓出渡口。',
    '霧松軍在北灘集結，後續援軍也將從那裡到場。守住軍旗，贏得苔林守望者的支持。',
    '冠嶺聯軍分守三線，中橋還有一支預備隊。取得會戰勝利，邀遊騎騎士加入遠征軍。',
    '逐風獵手守著林地商道。贏下決鬥，查明木牌上那些人的去向。',
    '星鏡城邦要求以試煉換取結盟。擊敗術士，取回河道改道前的地圖。',
    '在林道獨自迎戰三波巡兵，擊退全部九名敵人，招募鳴雷使。',
    '靠近陪練，用普攻擊退三人。通關後可研習主動技能。',
    '至少使用一次主動技能，並擊退巡兵。通關後可研習位移。',
    '用一次專屬位移，再擊退所有巡兵。通關後招募邊境槍兵。'
  ];
  let routePage;
  function updateStoryBookmark(){
    const {page,id}=story.state;
    text('story-bookmark',page==='ending'?'重溫結局　›':id===6&&page==='before'?'展開卷首　›':'續讀 · '+MarchGame.stages[id].name+'　›');
  }
  function renderHome(resetRoute=true){
    updateStoryBookmark();
    $('last-review').hidden=!lastReview;
    if(lastReview)text('last-review','▷ 上場回放 · '+lastReview.stage.name+'　'+formatTime(lastReview.frames.at(-1).time));
    text('realm-count',Kingdom.count(game)+' / '+MarchGame.provinces.length);
    const type=game.chosenType,t=MarchGame.types[type];
    text('talent-count',String(game.points(type)));
    const form=MarchGame.forms[type];
    text('memory-label',form?'異靈傳記':'記憶共鳴');
    text('memory-count',form?'›':String(game.memoryPoints));
    $('home-portrait').classList.toggle('spirit-art',!!form);
    $('home-memory').classList.toggle('legend',!!form);
    const expedition=nextExpedition();
    $('expedition-enter').disabled=!game.canEnterStage(expedition);
    text('expedition-name',MarchGame.stages[expedition].name);
    text('expedition-brief',routeGoals[expedition]);
    text('trial-count',MarchGame.trials.filter(t=>game.completedStages.includes(t.id)).length+' / 5');
    text('endless-record','最高通過 '+game.waveBest[type]+' 波 · 每三波選強化 · 每十波戰首領');
    const portrait=$('home-portrait');
    if(portrait.alt!==t.name){
      portrait.src=MarchGame.artwork(type);
      portrait.alt=t.name;
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        portrait.animate([{opacity:.3,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:310});
    }
    text('home-hero-name',t.name);
    text('home-hero-line',MarchGame.memories[type].hero+'　/　'+classes[type].line);
    text('home-xp','Lv. '+game.level(type));
    $('home-xp').title=game.practiceXP[type]+' 經驗';
    text('home-hp','生命 '+t.hp);
    text('home-attack','普攻 '+game.basicDamage(type));
    $('home-attack').classList.toggle('resonant',!!game.memory(type));
    text('home-collection',game.unlockedTypes.length+' / '+Object.keys(classes).length+' 位英雄');
    hall.refresh();
    $('home-skills').innerHTML=[['primary',t.skill,game.learned(type),'營地初試'],['mobility',t.mobility.name,game.mobilityLearned(type),'技能演練']].map(([slot,name,ready,lesson])=>
      '<div>'+inlineSkill(type,slot)+'<b>'+name+'</b><small>'+(game.ranks[type][slot]?'已點亮 · '+game.ranks[type][slot]+' 階':ready?'可研習':'先過'+lesson)+'</small></div>').join('');
    const order=MarchGame.campaign,done=i=>i===6?game.learned(type):i===7?game.mobilityLearned(type):i===8?game.trainingComplete(type):game.completedStages.includes(i);
    const next=order.find(i=>!done(i)),num=i=>String(order.indexOf(i)+1).padStart(2,'0');
    if(resetRoute)routePage=Math.floor(order.indexOf(homeStage)/3);
    const current=order.indexOf(homeStage),count=order.filter(done).length;
    text('route-progress',count+' / '+order.length+' 站已完成');
    text('route-caption',(next==null?'全程完成 · 自由重玩':homeStage===next?'◆ 下一站':done(homeStage)?'✓ 重溫戰役':'自選挑戰')+'　／　第 '+num(homeStage)+' 站');
    text('home-stage-name',MarchGame.stages[homeStage].name);
    text('home-stage-detail',type==='ranger'&&homeStage>=6?['遊俠進化一 · 在遠處用單箭擊退陪練，開放穿雲連射研習。','遊俠進化二 · 用穿雲連射追蹤遊射陪練，通關開放翻滾研習。','遊俠進化三 · 翻滾避箭，擊退弓手完成訓練。'][homeStage-6]:routeGoals[homeStage]);
    $('home-enter').disabled=$('route-enter').disabled=!game.canEnterStage(homeStage);
    const launch=done(homeStage)?'重玩此關':current===0?'開始訓練':'進入此關';
    const training=stages[homeStage].training&&!done(homeStage);
    const quick=$('home-enter'),storyButton=$('home-story');
    if(training&&storyButton.previousElementSibling!==quick)storyButton.before(quick);
    if(!training&&storyButton.nextElementSibling!==quick)storyButton.after(quick);
    text('quick-stage',training?'新手訓練 '+(homeStage-5)+'/3 · '+['營地初試','技能演練','位移演練'][homeStage-6]:'快速出戰　·　'+stages[homeStage].name);
    text('quick-label',training?(homeStage===6?'開始訓練':homeStage===7?'練習技能':'練習位移'):launch);
    $('quick-goal').hidden=!training;
    if(training)text('quick-goal',trainingGoal(homeStage,type));
    text('route-enter',launch+' →');
    text('route-chapter','第 '+['一','二','三'][routePage]+' 章 · '+(routePage+1)+' / 3');text('route-name',chapters[routePage]);
    $('route-prev').disabled=routePage===0;$('route-next').disabled=routePage===2;
    $('route-back').hidden=homeStage===(next??0)&&routePage===Math.floor(order.indexOf(homeStage)/3);
    const sigils=['swords','spark','compass','castle','castle','castle','bow','spark','flag'];
    $('home-stages').dataset.page=routePage;
    $('home-stages').innerHTML='<svg class="route-trail" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 67 Q9 66 17 55 C27 33 38 65 50 39 S71 28 83 53 Q94 65 100 41"/></svg>'+order.map((i,n)=>{
      const allowed=game.canEnterStage(i),label=done(i)?'已完成':i===next?'下一站':allowed?'可挑戰':'未解鎖';
      const locked=i===7?'先通關營地初試':i===8?'先通關主動技能演練':'先完成該角色的三場訓練';
      return '<button class="route-stop stop-'+n%3+'" data-home-stage="'+i+'" data-state="'+(done(i)?'done':i===next?'next':'later')+'" aria-pressed="'+(homeStage===i)+'" title="'+(allowed?routeGoals[i]:locked)+'" aria-label="第 '+num(i)+' 站，'+MarchGame.stages[i].name+'，'+(allowed?label:locked)+'" '+(Math.floor(n/3)!==routePage?'hidden ':'')+(allowed?'':'disabled')+'><i>'+icon(sigils[n])+'</i><b>'+num(i)+' · '+MarchGame.stages[i].name+'</b><small>'+(done(i)?'✓ ':i===next?'◆ ':'')+label+'</small></button>';
    }).join('');

  }
  function showHome(){
    storyStage=null;
    pilot.release();if(dialog.open)dialog.close();saveProgress();
    game.reset(game.stageIndex);homeVisible=true;homeStage=game.recommendedFor();
    $('battle-screen').hidden=true;hall.arrive();
    lastResult='';lastPhase=game.phase;lastFrame=performance.now();renderHome();
  }
  function enterFromHome(startInCommand=false){
    if(!game.canEnterStage(homeStage))return;
    resetStage(homeStage);homeVisible=false;$('home-screen').hidden=true;$('battle-screen').hidden=false;
    const firstBattle=game.stageIndex===0&&!game.completedStages.includes(0);
    if((startInCommand===true || firstBattle || game.stage.plain || game.stage.province) && game.world && game.start()){game.openOrders();updateHUD();}
    else onMainAction();
  }
  function selectHero(type){
    if(game.setType(0,type)){
      homeStage=game.recommendedFor();saveProgress();renderHome();
    }
  }
  $('home-stages').addEventListener('click',e=>{const b=e.target.closest('[data-home-stage]');if(!b||b.disabled)return;homeStage=Number(b.dataset.homeStage);renderHome();});
  for(const [id,delta] of [['route-prev',-1],['route-next',1]])$(id).onclick=()=>{routePage=Math.max(0,Math.min(2,routePage+delta));renderHome(false);};
  $('route-back').onclick=()=>{homeStage=game.recommendedFor();renderHome();};
  $('troop-map').onclick=()=>{if(game.openOrders()){pilot.release();updateHUD();}};
  $('army-orders').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='gather-order')game.gathering=!game.gathering;
    if(b.dataset.company){game.gathering=false;game.selectCompany(b.dataset.company);coach.select(b.dataset.company);}
    if(b.dataset.flag!==undefined){
      const lane=Number(b.dataset.flag),flag=game.battle.flags[lane];
      aim(flag.x,flag.y,lane);
    }
    if(b.id==='rally-order'){game.gathering=false;game.toggleEscort();coach.select(null);}
    if(b.id==='watch-army'){
      coach.select(null);
      if(game.watchArmy)game.openOrders();else{game.resumeCommand();game.watchArmy=true;}
    }
    updateHUD();
  };
  $('lane-order').onclick=()=>{game.gathering=false;game.orderLane((game.line+1)%3);updateHUD();};
  $('home-talents').onclick=talents;
  function nextExpedition(){return [0,1,2,3,4,5].find(i=>!game.completedStages.includes(i))??0;}
  $('expedition-enter').onclick=()=>{homeStage=nextExpedition();enterFromHome(true);};
  $('home-endless').onclick=()=>{homeStage=9;enterFromHome();};
  $('home-trials').onclick=trialPicker;
  $('home-arcade').onclick=arcadePicker;
  $('home-story').onclick=story.resume;
  $('route-enter').onclick=()=>enterFromHome();
  $('home-enter').onclick=enterFromHome;$('battle-home').onclick=showHome;
  $('plain-map').onclick=()=>openPlainMap(game,showDialog,title);
  $('kingdom-map').onclick=()=>Kingdom.open(game,showDialog);
  $('home-atlas').onclick=()=>stagePicker();
  $('touch-lesson').onclick=()=>briefing(game.stageIndex);
  function fieldMenu(){
    const actions=[['help','本關教學'],['stages','關卡總覽'],['nav-codex','英雄圖鑑'],
      ['speed','行軍速度 ×'+speed],['music-settings','背景配樂'],['sound',soundEnabled?'關閉音效':'開啟音效'],
      ['wide','視野 · '+(pilot.wide?'廣角':'標準')],['reset','重新部署'],['battle-home','返回英雄殿']];
    if(document.fullscreenEnabled)actions.push(['fullscreen',document.fullscreenElement?'退出全螢幕':'進入全螢幕']);
    const items=actions.map(([id,label])=>'<button class="paper-button" data-tool="'+id+'">'+label+'</button>').join('');
    showDialog(title('MARCHWARD',game.stage.name)+'<div class="field-tools">'+items+'</div><div class="dialog-actions">'+dialogButton('close','返回戰場',true)+'</div>','field-tools');
  }
  $('field-menu').onclick=fieldMenu;
  $('home-tutorial').onclick=()=>briefing(6);
  $('home-guide').onclick=guide;$('home-codex').onclick=()=>codex();
  function unitSettings(id){codex(game.units[id].type);}
  $('quick-orders').hidden=true;
  $("appoint").onclick=()=>{game.captain=game.selected;updateHUD();notify(game.units[game.captain].name+"已任命為統領");};
  $("main-action").addEventListener("click",onMainAction);
  $("speed").addEventListener("click",()=>{speed=speed===1?2:1; updateHUD();});
  $("reset").addEventListener("click",()=>confirmReset(game.stageIndex));
  $("quick-orders").addEventListener("click",()=>unitSettings(game.selected));
  $('hall-music').onclick=$('music-settings').onclick=()=>MarchMusic.settings(showDialog);
  $("modern-sound").onclick=$("home-sound").onclick=()=>$("sound").click();
  $("sound").addEventListener("click",()=>{
    soundEnabled=!soundEnabled;
    try {localStorage.setItem("marchward-sound",soundEnabled?"on":"off");} catch {}
    syncSound(); chime([330,440]);
  });
  $("help").addEventListener("click",()=>briefing(game.stageIndex));
  $("nav-codex").addEventListener("click",()=>codex());
  const fullscreen=$("fullscreen");
  fullscreen.hidden=!document.fullscreenEnabled;
  fullscreen.addEventListener("click",async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {notify("此視窗未能進入全螢幕，可使用瀏覽器的全螢幕功能。");}
  });
  document.addEventListener("fullscreenchange",()=>{
    fullscreen.title=document.fullscreenElement?"退出全螢幕":"進入全螢幕";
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
    if(b.dataset.action==='coach'){coach.toggle();closeDialog();return;}
    if(b.dataset.action==='confirm-reset'){confirmProgressReset();return;}
    if(b.dataset.action==='erase-progress'){resetProgress();return;}
    if(b.dataset.action==='approach'){closeDialog();hall.approach();return;}
    if(b.hasAttribute('data-memory')){
      if(game.toggleMemory(game.chosenType)){
        saveProgress();renderHome(false);closeDialog();chime([440,554,659]);
      }
      return;
    }
    if(b.dataset.story==='coda'){
      showHome();hall.returnToDesk(true);return;
    }
    if(b.dataset.story){story.click(b.dataset.story);return;}
    if(b.dataset.tool){
      const id=b.dataset.tool;
      if(id==='wide'){
        pilot.wide=!pilot.wide;pilot.groundKey='';
        try{localStorage.setItem('marchward-wide',pilot.wide?'on':'off');}catch{}
        fieldMenu();return;
      }
      if(id==='fullscreen')closeDialog();
      $(id).click();
      if(id==='speed'||id==='sound')fieldMenu();
      return;
    }
    if(b.dataset.action==='plains'){openPlainMap(game,showDialog,title);return;}
    if(b.dataset.action==='review'){BattleReview.open(game.record,showDialog,formatTime,result);return;}
    if(b.dataset.action==='realm'){
      const retry=game.phase==='lost'?game.stage:game.phase==='won'?MarchGame.provinces.find(p=>
        p.requires.includes(game.stageIndex)&&game.canEnterStage(p.id)&&!game.completedStages.includes(p.id)):null;
      if(!homeVisible)showHome();
      Kingdom.open(game,showDialog,retry);return;
    }
    if(b.dataset.brief!==undefined){briefing(Number(b.dataset.brief));return;}
    if(b.dataset.action==='atlas'){stagePicker();return;}
    if(b.dataset.action==='arcade'){arcadePicker();return;}
    if(b.dataset.action==='trials'){trialPicker();return;}
    if(b.dataset.deploy!==undefined){
      const i=Number(b.dataset.deploy);if(!game.canEnterStage(i))return;
      if(homeVisible){
        if(dialog.dataset.view==='guide'&&stages[i].training)coach.enable();
        homeStage=i;enterFromHome(i<3);
      }
      else if((stages[i].trial||stages[i].arcade)&&['won','lost','ready'].includes(game.phase)){resetStage(i);onMainAction();}
      else confirmReset(i);
      return;
    }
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
    else if(b.dataset.action?.startsWith("restart-")){
      redeploy(Number(b.dataset.action.slice(8)));
    }
  });
  document.addEventListener("keydown",e=>{
    if(homeVisible&&!dialog.open&&e.repeat&&e.code==='Enter'){e.preventDefault();return;}
    if(dialog.open || rotate.open || e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
    if(e.code==='KeyN'&&$('transfer').hidden){e.preventDefault();MarchMusic.settings(showDialog);return;}
    if(homeVisible)return hall.keydown(e);
    if(e.code==='KeyH'&&(game.stage.training||game.world)){coach.toggle();return;}
    if(game.journey){
      if(e.code==='KeyB'){e.preventDefault();result();}
      return;
    }
    if(game.phase==='command'&&game.world&&!e.shiftKey){
      if(e.code==='KeyG'){e.preventDefault();$('gather-order').click();return;}
      if(e.code==='KeyZ'){e.preventDefault();undoOrder();return;}
      const company=Object.keys(MarchGame.companies)[Number(e.key)-1];
      if(company){e.preventDefault();$('army-orders').querySelector('[data-company="'+company+'"]').click();return;}
    }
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
    const blocked=dialog.open||document.hidden||rotate.open;
    if(homeVisible)hall.tick(step,blocked);
    coach.prompt(homeVisible,blocked,now);
    const reading=dialog.open&&['story','night'].includes(dialog.dataset.view);
    MarchMusic.setScene(!homeVisible&&!reading&&!game.journey,reading||(!homeVisible&&(game.paused||pilot.suspended)));
    if(homeVisible || document.hidden || rotate.open){requestAnimationFrame(advance);return;}
    pilot.syncInputState();
    if(!dialog.open&&!pilot.suspended){
      if(game.journey){
        const destination=game.walkJourney(step);
        if(destination!==null){
          if(storyStage!==null&&story.includes(destination)){
            storyStage=destination;
            resetStage(destination);
            story.scene(destination);
          }else resetStage(destination,true);
        }
      }else{
        const p=game.parry;
        const focused=p&&!p.ready&&!game.watchArmy&&game.phase==='running';
        // Ease into slow motion before Space, then stretch the gold cue.
        const warning=!p&&game.incoming()?.left;
        const rate=focused?(game.parryTime(p.foe)>p.window ? .6 : .31):
          warning&&warning<.85 ? .82 : speed;
        if(!coach.waiting(step))game.tick(step*(game.phase==="command"?1:rate));
      }
    }
    if(!homeVisible && game.upgradePending && !dialog.open)runUpgrade();
    if(game.practiceRevision!==lastPracticeRevision){
      lastPracticeRevision=game.practiceRevision;
      if(!saveProgress())notify('目前瀏覽器無法儲存經驗，本次學習在目前視窗有效。',4000);
      const learned=game.latestLearned.splice(0);
      if(learned.length){notify('可在技能研習點亮：'+learned.map(s=>controlLabel(s.key)+' · '+s.name).join('、'),3800);chime([523,659,784],.025);}
    }
    if(game.phase!==lastPhase) {
      if(game.phase==="command"){chime([523,659]);if(pilot.requiresLock&&!game.world)notify(game.swarm?"指揮時機 · 點選小兵調整方向":game.duel?"指揮時機 · 點選對手或符印轉向":"時間已暫停 · 選擇部隊後下令",3100);}
      if(lastPhase==='command')$('map-notice').classList.remove('show');
      lastPhase=game.phase; updateHUD();
    }
    if((game.phase==="won" || game.phase==="lost") && !lastResult){
      lastResult=game.phase;
      if(game.phase==="won"){
        const seconds=Math.floor(game.elapsed);
        if(typeof best[game.stageIndex]!=="number" || seconds<best[game.stageIndex]) best[game.stageIndex]=seconds;
        try{localStorage.setItem("marchward-records",JSON.stringify(best));}catch{}
        if(!saveProgress())notify('目前瀏覽器無法儲存進度，本次解鎖在目前視窗有效。',4000);
        buildRoster();
        chime([392,494,587,784]);
      }else chime([392,330,262]);
      const journey=game.phase==='won'&&game.beginJourney();
      if(journey){
        if(game.record)lastReview=game.record;
        pilot.clear();lastCombatSound=game.eventId;
        $('map-notice').classList.remove('show');
        updateHUD();
      }
      if(game.phase==='won'&&storyStage===game.stageIndex)story.scene(game.stageIndex,'after');
      else if(!journey)result();
    }
    if(!homeVisible && !document.hidden && !dialog.open){
      for(const event of game.events)if(event.id>lastCombatSound){
        if(event.kind==='reinforcements'||event.kind==='standard'||event.kind==='maneuver'||event.kind==='generalDown'){notify(event.text,1800);chime([392,494],.025);}
        if(event.kind==='rushWarning')chime([294,196],.04);
        if(event.kind==='trial'){notify(event.text,1100);chime([440,660],.04);}
        combatSound(event);lastCombatSound=event.id;
      }
      fieldSounds(step);
      const inField=pilot.draw();
      if(!inField)field.draw(game,now/1000);
      coach.draw(now,inField);
      if(now-lastHud>180){updateHUD();lastHud=now;}
    }
    requestAnimationFrame(advance);
  }
  buildRoster();updateHUD();renderHome();
  portrait.addEventListener('change',checkOrientation);
  checkOrientation();
  if(!saveProgress())text('home-save','目前瀏覽器無法儲存進度，學習僅在本視窗有效');
  requestAnimationFrame(advance);
})();
