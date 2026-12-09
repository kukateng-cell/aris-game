(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const stages = [
    {chapter:"第一章", region:"北境边地", english:"Greystone Pass", fort:"灰石城堡", description:"率领小队穿过溪谷，攻下东岸的灰石城堡。", art:"terrain.webp"},
    {chapter:"第二章", region:"雾松高地", english:"Mistpine Hold", fort:"雾松要塞", description:"穿过薄雾笼罩的松林，在守军的箭雨中夺下要塞。", art:"terrain-2.webp"},
    {chapter:"第三章", region:"秋冠王领", english:"Crown Citadel", fort:"王冠堡垒", description:"集结穿越秋原的部队，攻破王领最后一道城门。", art:"terrain-3.webp"}
  ].concat(MarchGame.stages.filter(s=>s.rival || s.swarm));
  const classes = {
    guard:{icon:"swords",line:"近战先锋 · 直线推进"},
    ranger:{icon:"bow",line:"远程射手 · 迂回行进"},
    mage:{icon:"spark",line:"奥术施法 · 驻足吟唱"}
  };
  const numerals = ["I","II","III"];
  const phases = {ready:"整备中",running:"行军中",command:"指挥中",won:"已攻克",lost:"已撤军"};
  const game = new MarchGame();
  const pilot=new FirstPerson(game);
  const dialog = $("dialog");
  const formatTime = seconds => String(Math.floor(seconds / 60)).padStart(2,"0") + ":" + String(Math.floor(seconds % 60)).padStart(2,"0");
  const elIcon = (name) => '<i aria-hidden="true">' + icon(name) + '</i>';
  let speed = 1;
  let soundEnabled = false;
  let audio;
  let best = {};
  try {
    soundEnabled = localStorage.getItem("marchward-sound") === "on";
    best = JSON.parse(localStorage.getItem("marchward-records") || "{}") || {};
  } catch { /* Local files can run with browser storage disabled. */ }
  let lastPhase = game.phase;
  let lastResult = "";
  let lastCombatSound = 0;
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
  function select(id) {
    game.select(id);
    chime([392],.018);
    updateHUD();
  }
  function aim(x,y) {
    const unit = game.units[game.selected];
    if (!unit.hp) { notify("这支部队已撤退，请选择其他部队。"); return; }
    if (game.aim(unit.id,x,y)) {
      notify(unit.name + "已收到转向指令",1250);
      chime([392,494],.023);
      updateHUD();
    } else if (game.phase === "running") {
      notify("下次指挥还有 " + Math.ceil(game.commandIn) + " 秒");
    }
  }
  const field = new Battlefield($("map-scene"), {onSelect:select,onAim:aim});

  function buildRoster() {
    $("roster").innerHTML = game.units.map(unit => {
      const type = MarchGame.types[unit.type];
      return '<article class="fighter" data-unit="'+unit.id+'"><button class="unit-select" data-select="'+unit.id+'" aria-label="选中'+type.name+'"><img src="assets/'+unit.type+'.webp" alt=""><span class="fighter-info"><strong>'+type.name+'</strong><span class="fighter-stats"><span class="life"></span><span>攻击 '+type.damage+'</span></span><span class="life-track"><i></i></span></span></button><button class="fighter-config" data-config="'+unit.id+'" aria-label="配置'+type.name+'" title="配置兵种与技能">'+icon("settings")+'</button></article>';
    }).join("");
  }

  function updateHUD() {
    const phase = game.phase;
    const stage = stages[game.stageIndex];
    text("chapter",stage.chapter); text("region",stage.region); text("stage-title",game.stage.name);
    text("target-name",stage.fort);
    text("objective-kind",game.swarm ? "敌方小兵" : game.duel ? "决斗对手" : "攻城目标");
    text("hp-label",game.swarm ? "剩余敌军" : game.duel ? "对手生命" : "城防耐久");
    text("enemy-detail",game.swarm ? "第 "+game.wave+" / 3 波 · 场上 "+game.mobs.filter(m=>m.hp).length+" 名" : game.duel ? game.target.state : game.warnings.length ? "箭雨预警 · 离开红圈！" : game.gateOpenLeft>0 ? "城门开启 · 守军出击！" : "城外守军 "+game.mobs.filter(m=>m.hp).length+" 名 · 目标仍为城门");
    keyed("objective-icon",stage.fort,elIcon(game.swarm?"squad":game.duel ? classes[game.stage.portrait==="hunter"?"ranger":"mage"].icon : "castle"));
    text("roster-heading",game.swarm ? "遭遇战阵容" : game.duel ? "对决双方" : "出征编队");
    const status = game.paused || pilot.suspended && phase==='running' ? "已暂停" : game.duel && phase==="won" ? "已胜出" : phases[phase];
    keyed("phase-badge",status,"<b></b>"+status);
    $("phase-badge").className = "phase-badge " + (phase === "command" ? "command" : phase === "running" || phase === "won" ? "active":"");
    text("health-numbers",game.swarm ? (9-game.defeated)+" / 9" : game.target.hp.toLocaleString("en-US")+" / "+game.target.maxHp.toLocaleString("en-US"));
    $("hp-fill").style.width = ((game.swarm ? (9-game.defeated)/9 : game.target.hp/game.target.maxHp)*100)+"%";
    const time = formatTime(game.elapsed);
    const limit = formatTime(game.stage.limit);
    keyed("time-value",time+limit,"<b>"+time+"</b> / "+limit);
    const inCommand = phase === "command";
    text("window-label",inCommand ? "指挥剩余" : phase === "ready" ? "指挥间隔" : "下次指挥");
    text("window-value",["won","lost"].includes(phase) ? "已结束" : Math.ceil(inCommand ? game.commandLeft : game.commandIn) + " 秒");
    const selected=game.units[game.selected];
    const timing=selected.skillDelay ? "延后 "+selected.skillDelay+" 秒" : "就绪即放";
    text("quick-timing",numerals[selected.id]+" · "+timing);
    $("quick-orders").setAttribute("aria-label","查看"+selected.name+"施法时机，当前"+timing);
    const mainMode = game.paused ? "paused" : pilot.suspended && phase==='running' ? 'mouse' : phase;
    const buttons = {ready:["swords","开始行军"],running:["pause","暂停行军"],mouse:["play","继续战斗"],paused:["play","继续行军"],command:["flag","完成指挥"],won:["trophy","查看战果"],lost:["book","查看战报"]};
    const [actionIcon,label] = buttons[mainMode];
    keyed("main-action",mainMode+game.stageIndex,elIcon(actionIcon)+"<span>"+(game.swarm && mainMode==="ready" ? "开始迎战" : game.duel && mainMode==="ready" ? "开始决斗" : label)+"</span>");
    keyed("speed",speed,elIcon("speed")+"<span>"+speed+"× 速度</span>");
    text("roster-count",game.units.filter(u=>u.hp>0).length+" / "+game.units.length);
    for (const card of $("roster").querySelectorAll("[data-unit]")) {
      const unit = game.units[Number(card.dataset.unit)];
      const selected = game.selected === unit.id;
      card.classList.toggle("selected",selected);
      card.querySelector(".unit-select").setAttribute("aria-pressed",String(selected));
      card.querySelector(".life").textContent="生命 "+unit.hp+"/"+unit.maxHp;
      card.querySelector(".life-track i").style.width=(unit.hp/unit.maxHp*100)+"%";
      card.querySelector(".fighter-info strong").textContent=(unit.id===game.captain?"★ ":"")+unit.name;
      card.title=unit.status+" · "+MarchGame.types[unit.type].skill;
    }
    $("appoint").hidden=game.phase!=="ready";
    syncSound();
  }
  function syncSound() {
    const label = soundEnabled ? "关闭音效" : "开启音效";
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
  function closeDialog(){ if (dialog.open) {dialog.close();if(pilot.active())pilot.engage();} }
  function title(eyebrow,name) { return '<div class="dialog-label" lang="en">'+eyebrow+'</div><h2 id="dialog-title">'+name+'</h2>'; }
  function dialogButton(action, label, primary=false, image="") {
    return '<button class="'+(primary?"primary-button":"paper-button")+'" data-action="'+action+'">'+(image?elIcon(image):"")+label+'</button>';
  }
  function guide() {
    const rows=[
      ["squad","部署小队","点击编队卡片选中部队。卡片上的齿轮可以更换兵种，或调整技能准备好后的释放延迟。"],
      ["compass","校准方向","地图虚线表示前进方向。整备和指挥期间，先选一支部队，再点地图或城堡旗标为它转向。"],
      ["hourglass","把握指挥时机","出发后每行军 9 秒，战场停驻 7 秒供你下令。可以提前完成指挥，也可以让小队自动继续。"],
      ["castle","攻破城门","兵种会按自己的规律推进，进入射程后自动攻击。限时内将城防耐久降至零即可取胜。"]
    ];
    if (game.duel) rows.splice(0,4,
      ["swords","选择出战角色","每场只派一名角色。点击角色卡上的设置，可任选剑士、游侠或法师。"],
      ["compass","跟上移动的对手","每行军 9 秒，你有 7 秒指挥。点击对手转向，或点击空地预判对手的位置。"],
      ["spark",game.stage.skill,game.stage.tactic],
      ["trophy","赢得试炼","在时限内将对手生命降到零。技能在蓄力期间命中可以打断对手。"]);
    if(game.swarm) rows.splice(0,4,
      ["squad","选择角色","整备时用角色卡上的设置选择剑士、游侠或法师。"],
      ["compass","指挥方向","每 9 秒可以调整方向和技能。点击小兵会转向它，并在射程内优先攻击它。"],
      ["flag","击退三波巡兵","首波两名、次波三名、末波四名。盾兵逼近挥砍，弓兵会在远处停步射击。"]);
    rows.splice(0,rows.length,
      ["squad","任命统领","整备时选角色并任命为统领。其余两人自动执行沙盘军令。"],
      ["compass","部署士兵","选一名士兵，再点地图指定地点。士兵沿途自动接敌，到达后驻守。每九秒返回沙盘调整指令。"],
      ["swords","亲自出战","开始或继续战斗时会锁定鼠标，光标不会跑出游戏窗口。Esc 释放鼠标并暂停；切换窗口或锁定意外中断也会暂停，点击继续后再战。WASD 移动，左键普通攻击，右键技能；J 与 E 也可分别触发。按住 Q 回望。"],
      ["compass","滑铲与翻滚","Shift 向移动方向滑铲，压低身体并快速滑行，前段可以避开直射箭；空格向移动方向翻滚，前段可以闪避攻击。没有方向输入时向前闪避。消耗体力并有短暂恢复间隔，停止闪避后体力自动回复。滑铲不能躲掉原地的范围箭雨，仍需离开红圈。"],
      ["target","观察敌人","盾兵会侧移包抄，举剑后朝预先锁定的位置挥砍；弓兵会后撤、侧步与拉弓。部分敌人能侧翻躲避技能，抓住他们攻击后的收势时机反击。"],
      ["castle","城门守军","接近要塞后，守军会分批开门出击，队友也会迎击附近的小兵。墙体、塔楼和关闭的城门无法穿过，滑铲与翻滚也不能穿墙。清理小兵能缓解压力，攻破城门才会取得攻城胜利。"],
      ["spark","普攻与技能","剑士普攻挥剑、技能冲锋；游侠普攻单箭、技能三连射（可边连射边瞄准）；法师普攻法弹、技能对紫色瞄准圈释放范围落星。普攻与技能各自计时，技能冷却时仍可普攻。"],
      ["squad","协同推进","绿色标记和小地图显示队友方位。F 召集队友，再按一次恢复沙盘军令。队友会自行寻桥过河，留意他们的生命。"],
      ["target","突破桥头","河流不能直接穿过，需从桥面通过。城头箭雨和弓兵会预先锁定地面，出现红圈后马上离开；技能命中可打断城头箭雨。"],
      ["flag","战斗目标",stages[game.stageIndex].description+" 统领生命归零则战败。"]);
    showDialog(title("FIELD MANUAL","玩法指南")+'<ol class="guide-list">'+rows.map(row=>'<li>'+elIcon(row[0])+'<div><strong>'+row[1]+'</strong><p>'+row[2]+'</p></div></li>').join("")+'</ol><div class="dialog-actions">'+dialogButton("close","返回沙盘",true,"map")+'</div>',"guide");
  }
  function codex(type=game.units[game.selected].type) {
    const t=MarchGame.types[type];
    const tabs=Object.keys(classes).map(k=>'<button data-codex="'+k+'" aria-pressed="'+(k===type)+'">'+MarchGame.types[k].name+'</button>').join("");
    showDialog(title("FIELD BESTIARY","兵种图鉴")+'<div class="book-tabs">'+tabs+'</div><div class="codex-panel"><img src="assets/'+type+'.webp" alt="'+t.name+'"><div class="codex-copy"><h3>'+t.name+'</h3><p>'+classes[type].line+'</p><p>'+((game.duel||game.swarm)?t.description.replaceAll('城门','对手'):t.description)+'</p><strong>'+t.skill+'</strong><p>'+((game.duel||game.swarm)?t.skillDescription.replaceAll('城门','对手'):t.skillDescription)+' 技能冷却 '+t.cooldown+' 秒。</p></div></div><div class="dialog-actions">'+dialogButton("close","返回沙盘",true,"map")+'</div>',"codex");
  }
  function unitSettings(id) {
    const u=game.units[id], t=MarchGame.types[u.type];
    const typeButtons=Object.keys(classes).map(k=>'<button data-type="'+k+'" data-id="'+id+'" aria-pressed="'+(k===u.type)+'">'+MarchGame.types[k].name+'</button>').join("");
    const delayButtons=[0,3,6].map(d=>'<button data-delay="'+d+'" data-id="'+id+'" aria-pressed="'+(d===u.skillDelay)+'">'+(d?"延后 "+d+" 秒":"就绪即释放")+'</button>').join("");
    const typeRow=game.phase==="ready" ? '<div class="setting-field"><strong>出征兵种</strong><div class="segments">'+typeButtons+'</div></div>' : "";
    const timing=game.canOrder(id) ? '<div class="segments">'+delayButtons+'</div>' : '<p class="dialog-desc">'+(u.skillDelay?'就绪后延迟 '+u.skillDelay+' 秒':'技能就绪即释放')+'。可在整备或指挥期间调整。</p>';
    showDialog(title("UNIT ORDERS · "+numerals[id],u.name+'的军令')+'<div class="config-top"><img src="assets/'+u.type+'.webp" alt=""><div><strong>'+t.skill+'</strong><p>'+((game.duel||game.swarm)?t.skillDescription.replaceAll('城门','对手'):t.skillDescription)+'</p><p>生命 '+u.hp+' / '+u.maxHp+'　冷却 '+t.cooldown+' 秒</p></div></div>'+typeRow+'<div class="setting-field"><strong>施法时机</strong>'+timing+'</div><div class="dialog-actions">'+(game.canOrder(id)?dialogButton("gate",game.swarm?"朝向小兵":game.duel?"朝向对手":"朝向城门",false,"target"):"")+dialogButton("close","返回沙盘",true,"check")+'</div>',"unit");
  }
  function stagePicker(duelsOnly=false) {
    const options=stages.map((s,i)=>{
      const thumbnail=s.portrait ? s.portrait+".webp" : s.art;
      return '<button class="stage-choice '+(i===game.stageIndex?"chosen":"")+'" data-stage="'+i+'"><img class="stage-thumb '+(s.portrait?"duel-thumb":"")+'" src="assets/'+thumbnail+'" alt=""><span><strong>'+MarchGame.stages[i].name+'</strong><small>'+s.chapter+' · '+s.region+'</small></span><span class="choice-status">'+(typeof best[i]==="number"?"最佳 "+formatTime(best[i]):(i===game.stageIndex?"当前战役":"待攻克"))+'</span></button>';
    });
    const group=(name,items)=>'<h3 class="atlas-group">'+name+'</h3><div class="choice-list">'+items.join("")+'</div>';
    showDialog(title("CAMPAIGN ATLAS",duelsOnly?"角色决斗":"选择战役")+(duelsOnly?"":group("入门篇 · 城池攻坚",options.slice(0,3)))+group("试炼篇 · 首领挑战",options.slice(3,5))+(duelsOnly?"":group("遭遇篇 · 一人迎战多兵",options.slice(5))),"stages");
  }
  function resetStage(i) {
    closeDialog();
    clearTimeout(noticeTimer); $("map-notice").classList.remove("show");
    game.reset(i); lastPhase=game.phase; lastResult=""; lastCombatSound=game.eventId;
    buildRoster(); updateHUD(); field.draw(game);
  }
  function confirmReset(i) {
    if (game.phase==="ready" || game.phase==="won" || game.phase==="lost") { resetStage(i); return; }
    showDialog(title("REDEPLOYMENT",i===game.stageIndex?"重新部署部队？":"切换战役？")+'<p class="dialog-desc">本次行军将结束，小队会回到营地。已取得的通关记录会保留。</p><div class="dialog-actions">'+dialogButton("close","留在战场")+dialogButton("restart-"+i,"确认部署",true,"camp")+'</div>',"confirm");
  }
  function result() {
    const won=game.phase==="won";
    const next=(game.stageIndex+1)%stages.length;
    const alive=game.units.filter(u=>u.hp>0).length;
    let note=won ? stages[game.stageIndex].fort+"的旗帜已经降下，小队赢得了这场战役。" : "注意每支部队脚下的方向线。下次指挥时，试着先将剑士的朝向对准城门。";
    if(won && !game.duel && [0,1,2].every(i=>typeof best[i]==="number")) note="三座城池均已攻克。你可以尝试不同编队，刷新各关的最佳用时。";
    if(game.duel) note=won ? game.stage.rival+"收起武器，向你的角色致意。" : game.stage.tactic;
    if(game.swarm) note=won?"三波巡兵已经全部退场。":"已击退 "+game.defeated+" 名巡兵。试试优先压制远处的弓兵。";
    showDialog(title(won?"VICTORY · CAMPAIGN REPORT":"CAMPAIGN REPORT",won?(game.swarm?"林道大捷":game.duel?"决斗胜利":"攻城胜利"):(alive?(game.swarm?"迎战超时":game.duel?"决斗超时":"攻城超时"):"小队已撤退"))+'<p class="dialog-desc">'+note+'</p><div class="result-stats"><div><span>战役用时</span><b>'+formatTime(game.elapsed)+'</b></div><div><span>'+(game.swarm?'已击退':game.duel?'对手生命':'城防剩余')+'</span><b>'+(game.swarm?game.defeated+' / 9':game.target.hp)+'</b></div><div><span>在阵部队</span><b>'+alive+' / '+game.units.length+'</b></div></div><div class="dialog-actions">'+dialogButton("close","查看战场")+dialogButton(won&&next!==0?"restart-"+next:"restart-"+game.stageIndex,won&&next!==0?"下一场战役":"再次出征",true,"flag")+'</div>',"result");
  }
  function onMainAction() {
    if(game.phase==="ready") {game.start(); chime([261.63,329.63,392]);}
    else if(game.paused) game.togglePause();
    else if(game.phase==="command") game.resumeCommand();
    else if(game.phase==="running" && pilot.suspended) { /* A click below reacquires the mouse. */ }
    else if(game.phase==="running") game.togglePause();
    else result();
    if(pilot.active() && !dialog.open)pilot.engage();else pilot.release();
    updateHUD();
  }
  $("appoint").onclick=()=>{game.captain=game.selected;updateHUD();notify(game.units[game.captain].name+"已任命为统领");};
  $("main-action").addEventListener("click",onMainAction);
  $("speed").addEventListener("click",()=>{speed=speed===1?2:1; updateHUD();});
  $("reset").addEventListener("click",()=>confirmReset(game.stageIndex));
  $("quick-orders").addEventListener("click",()=>unitSettings(game.selected));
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
  dialog.addEventListener("close",()=>{$("nav-codex").classList.remove("current");lastFrame=performance.now();});
  dialog.addEventListener("click",e=>{if(e.target===dialog)closeDialog();});
  $("roster").addEventListener("click",e=>{
    const cfg=e.target.closest("[data-config]");
    if(cfg) {select(Number(cfg.dataset.config)); unitSettings(game.selected); return;}
    const card=e.target.closest("[data-select]"); if(card)select(Number(card.dataset.select));
  });
  $("dialog-content").addEventListener("click",e=>{
    const b=e.target.closest("button"); if (!b) return;
    if(b.dataset.codex)codex(b.dataset.codex);
    else if(b.dataset.type){game.setType(Number(b.dataset.id),b.dataset.type);buildRoster();updateHUD();unitSettings(Number(b.dataset.id));}
    else if(b.dataset.delay!==undefined){game.setSkillDelay(Number(b.dataset.id),Number(b.dataset.delay));chime([392],.015);unitSettings(Number(b.dataset.id));}
    else if(b.dataset.stage!==undefined){const i=Number(b.dataset.stage); if(i===game.stageIndex) closeDialog(); else confirmReset(i);}
    else if(b.dataset.action==="close")closeDialog();
    else if(b.dataset.action==="gate"){closeDialog();aim(game.target.x,game.target.y);}
    else if(b.dataset.action?.startsWith("restart-")) resetStage(Number(b.dataset.action.slice(8)));
  });
  document.addEventListener("keydown",e=>{
    if(dialog.open || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if(["1","2","3"].includes(e.key)){select(Number(e.key)-1);return;}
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
    if (!document.hidden && !dialog.open && !pilot.suspended) game.tick(step*(game.phase==="command"?1:speed));
    if(game.phase!==lastPhase) {
      if(game.phase==="command"){chime([523,659]);notify(game.swarm?"指挥时机 · 点击小兵调整方向":game.duel?"指挥时机 · 点击对手或符印转向":"指挥时机 · 选中部队，点击城门转向",3100);}
      lastPhase=game.phase; updateHUD();
    }
    if((game.phase==="won" || game.phase==="lost") && !lastResult){
      lastResult=game.phase;
      if(game.phase==="won"){
        const seconds=Math.floor(game.elapsed);
        if(typeof best[game.stageIndex]!=="number" || seconds<best[game.stageIndex]) best[game.stageIndex]=seconds;
        try{localStorage.setItem("marchward-records",JSON.stringify(best));}catch{}
        chime([392,494,587,784]);
      }else chime([392,330,262]);
      result();
    }
    if(!document.hidden){
      const recent=game.events[game.events.length-1];
      if(recent && recent.id>lastCombatSound){
        if(recent.kind==="skill")chime([440,554],.012);
        lastCombatSound=recent.id;
      }
      if(!pilot.draw())field.draw(game,now/1000);
      if(now-lastHud>180){updateHUD();lastHud=now;}
    }
    requestAnimationFrame(advance);
  }
  buildRoster();updateHUD();field.draw(game);
  requestAnimationFrame(advance);
})();
