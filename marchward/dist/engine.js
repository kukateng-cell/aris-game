(() => {
  "use strict";

  // Positions are map percentages. Heading and attack ranges use the map's
  // horizontal scale, so moving north or east covers the same visible distance.
  const ASPECT = 1.95;
  const COMMAND_INTERVAL = 9;
  const COMMAND_DURATION = 7;
  // Seconds to contact / end of recovery. The renderers read the same clock.
  const ATTACK_TIMING={
    guard:[.36,.86],spearman:[.46,.94],knight:[.42,.93],ranger:[.56,1.05],
    mage:[.4,.88],warden:[.4,.88],storm:[.4,.88]
  };
  const COMPANIES = {
    infantry:{name:'盾衛',type:'guard',count:16,hp:138,speed:3.3,range:3.4,damage:16,interval:1.55},
    archers:{name:'遊弓',type:'ranger',count:12,hp:82,speed:3.5,range:11,damage:13,interval:2.1},
    scouts:{name:'疾行槍隊',type:'spearman',count:8,hp:105,speed:5,range:4.7,damage:19,interval:1.6}
  };
  const BATTLE_LINES = [
    {name:'北灘',x:53,y:23},{name:'中橋',x:61,y:55},{name:'南原',x:65,y:82}
  ];
  const GENERAL_STATS={speed:4.1,range:3.8,damage:25,interval:1.45};
  const TYPES = {
    guard: {
      name: "先鋒劍士", role: "近戰", skill: "破陣衝鋒", color: "#a8793a",
      description: "貼近敵軍揮劍，帶領同伴爭奪戰旗。",
      skillDescription: "向瞄準方向衝鋒兩秒，沿途重擊敵人；可邊衝鋒邊揮劍。",
      mobility:{kind:'slide',name:'戰術滑鏟',short:'滑鏟',cost:28,cooldown:1.05,duration:.7,resource:'體力',description:'壓低身體向移動方向滑鏟，前段可避開直射箭。'},
      hp: 185, speed: 2.04, range: 3.3, damage: 26, interval: 1.65, cooldown: 9, power: 56
    },
    ranger: {
      name: "森林遊俠", role: "遠程", skill: "穿雲連射", color: "#507851",
      description: "沿前進方向左右穿行，進入射程後駐足射擊。",
      skillDescription: "連續射出三支穿雲箭，連射期間可用滑鼠調整方向。",
      mobility:{kind:'roll',name:'遊俠翻滾',short:'翻滾',cost:36,cooldown:1.05,duration:.52,resource:'體力',description:'向移動方向翻滾，前段可閃避攻擊。'},
      hp: 130, speed: 2.45, range: 13.8, damage: 18, interval: 1.32, cooldown: 8, power: 45
    },
    mage: {
      name: "星輝法師", role: "法術", skill: "星隕術", color: "#70659a",
      description: "行走數步後短暫停留吟唱，在遠處發射星芒。",
      skillDescription: "瞄準目標或地面，短暫蓄勢後召喚落星，打擊範圍內所有敵人。",
      mobility:{kind:'blink',name:'奧術傳送',short:'傳送',cost:40,cooldown:5.5,duration:.22,resource:'法力',description:'向移動方向瞬間傳送一小段距離，受障礙物阻擋，冷卻較長。'},
      hp: 115, speed: 2.12, range: 17, damage: 26, interval: 2.2, cooldown: 10, power: 79
    },
    knight:{name:'遊騎騎士',role:'騎兵',skill:'騎槍衝鋒',color:'#718795',
      description:'騎馬作戰，以騎槍刺擊，行軍速度更快。',skillDescription:'策馬先蓄速再衝鋒，以騎槍撞退沿途小兵。建築不會被推動。',
      mobility:{kind:'gallop',name:'策馬疾行',short:'疾行',cost:34,cooldown:3,duration:.8,resource:'體力',description:'短暫策馬加速，不提供翻滾式的閃避保護。'},
      hp:230,speed:2.7,range:5.2,damage:30,interval:1.9,cooldown:11,power:72},
    spearman:{name:'邊境槍兵',role:'長兵器',skill:'疾風突刺',color:'#a58d58',
      description:'持長槍保持距離，普攻比劍士更遠，但出手更慢。',skillDescription:'向瞄準方向突刺，貫穿一條直線上的近敵。',
      mobility:{kind:'backstep',name:'槍兵撤步',short:'撤步',cost:26,cooldown:1.4,duration:.38,resource:'體力',description:'快速撤步。無方向輸入時向後退，有方向輸入時按該方向移動。'},
      hp:165,speed:2.2,range:6.2,damage:24,interval:1.7,cooldown:9,power:62}
  };
  const STAGES = [
    {name: "灰石渡河戰", hp: 1150, limit: 150, volleyDamage: 18, volleyInterval: 5.2},
    {name: "霧松爭旗戰", hp: 1750, limit: 170, volleyDamage: 22, volleyInterval: 5},
    {name: "冠嶺大會戰", hp: 2400, limit: 190, volleyDamage: 26, volleyInterval: 4.5},
    {name:"林間追影", rival:"逐風獵手", portrait:"hunter", skill:"定點飛矢", hp:500, limit:78, volleyInterval:4.8, volleyDamage:23,
      chapter:"決鬥試煉 I", region:"風鈴獵場", english:"The Windrunner", fort:"逐風獵手", art:"arena.webp",
      description:"迎戰逐風獵手。預判她的巡遊路線，趁她停步瞄準時逼近。",
      tactic:"獵手的紅圈會鎖定你當時的位置。瞄準期間她會停步，適合切入近戰。"},
    {name:"鏡星之環", rival:"星鏡術士", portrait:"oracle", skill:"回響星落", hp:650, limit:92, volleyInterval:5.8, volleyDamage:32,
      chapter:"決鬥試煉 II", region:"古石星陣", english:"The Astral Mirror", fort:"星鏡術士", art:"arena.webp",
      description:"挑戰星鏡術士。觀察下一枚發光符印，提前趕到他的換位地點。",
      tactic:"術士每 18 秒在兩枚符印間換位。星落蓄力時用技能命中他，即可打斷。"},
    {name:"林道遭遇戰", swarm:true, hp:9, limit:110, chapter:"遭遇戰", region:"北境林道", english:"Woodland Skirmish", art:"arena.webp", fort:"林道巡兵",
      description:"獨自迎戰三波巡兵。盾兵會包抄，弓兵會預瞄射擊；擊退全部九名小兵即可獲勝。"},
    {name:'營地初試',swarm:true,training:true,hp:3,limit:180,waveSizes:[1,1,1],enemyHp:40,enemyDamage:5,enemySpeed:1.7,windup:1,
      chapter:'序章 I',region:'西岸訓練營',english:'First Steps',art:'arena.webp',fort:'營地陪練',
      description:'只用移動和普攻，逐個擊退三名陪練。擊退全部陪練後，可用能力點點亮主動技能。'},
    {name:'主動技能演練',swarm:true,training:true,requiredAction:'primary',hp:4,limit:180,waveSizes:[1,1,2],enemyHp:52,enemyDamage:7,enemySpeed:2.1,windup:.85,
      chapter:'序章 II',region:'營地林緣',english:'Edge of the Woods',art:'arena.webp',fort:'林緣巡兵',
      description:'本關至少使用一次主動技能，並擊退巡兵。完成後可在技能研習點亮 專屬位移。'},
    {name:'專屬位移演練',swarm:true,training:true,requiredAction:'mobility',hp:5,limit:180,waveSizes:[2,3],enemyHp:60,enemyDamage:9,enemySpeed:2.5,windup:.75,
      chapter:'序章 III',region:'北境哨道',english:'Road to the Outpost',art:'arena.webp',fort:'哨道巡兵',
      description:'至少使用一次 專屬位移，擊退混合巡兵。完成訓練後可招募邊境槍兵。'}
  ];
  STAGES.push({name:'無盡哨站',chapter:'無盡挑戰',region:'邊境哨站',fort:'無盡巡兵',art:'arena.webp',description:'每通過三波選擇一次本局強化，每十波單挑一位英雄首領。',swarm:true,endless:true,hp:1,limit:Infinity});
  // Map position, initial formations, reinforcements, arrival time, objective.
  const plains=[
    ['風鈴草甸',12,74,[5,10,5],6,1,22,'清場'],
    ['白鹿古道',31,65,[11,6,5],8,2,20,'清場'],
    ['孤松哨野',50,79,[6,12,8],10,0,18,'堅守'],
    ['南風驛站',72,70,[4,10,12],9,1,16,'主將'],
    ['暮金麥田',87,49,[9,10,9],10,2,24,'清場'],
    ['長草坡',65,44,[12,7,10],12,0,19,'堅守'],
    ['野馬原',43,48,[9,12,9],12,1,15,'主將'],
    ['赤土營地',19,42,[13,6,12],12,2,18,'清場'],
    ['霜露丘',10,18,[16,8,8],14,0,20,'堅守'],
    ['星落牧場',34,20,[9,14,10],14,2,16,'主將'],
    ['獵隼荒原',57,15,[12,12,11],15,1,20,'清場'],
    ['王旗之野',82,22,[12,14,12],16,1,15,'主將']
  ];
  plains.forEach(([name,mapX,mapY,groups,reserve,lane,arrival,objective],i)=>{
    const duration=objective==='堅守'?45+i*2:150;
    STAGES.push({name,mapX,mapY,groups,reserve,lane,arrival,objective,plain:true,
      region:'長風平原',chapter:'遭遇戰 '+(i+1),fort:name,hp:1,limit:duration,
      tier:Math.floor(i/3),theme:Math.floor(i/4)});
  });
  // Region order is part of the save format. Each entry also defines its battle.
  const PROVINCES=[
    {name:'蘆灣渡',site:[27,27],via:[],terrain:'河谷',objective:'奪旗',theme:0,tier:0,
      groups:[7,10,6],reserve:7,lane:2,arrival:36,limit:160,
      zones:[['reed',38,39,8,10],['reed',68,72,7,10]],
      detail:'灰石河貫穿南北。中橋和兩處淺灘可渡河，蘆葦地會拖慢行軍。'},
    {name:'金穗原',site:[27,73],via:[],terrain:'麥田',objective:'清場',theme:1,tier:0,
      groups:[6,9,7],reserve:8,lane:0,arrival:20,limit:145,
      zones:[['wheat',47,26,14,16],['wheat',60,77,16,13],['road',52,52,36,6]],
      detail:'兩片麥田夾著驛道。金色大道上行軍加快兩成，麥田中減速兩成。'},
    {name:'蒼杉林',site:[47,25],via:[0],terrain:'森林',objective:'堅守',theme:2,tier:1,
      groups:[11,5,9],reserve:11,lane:2,arrival:21,limit:56,
      zones:[['wood',48,27,13,23],['wood',58,72,17,14],['road',54,53,29,4]],
      detail:'杉林環繞營地，林帶內減速三成。中央林道是通往東邊的快線。'},
    {name:'雙泉澤',site:[47,70],via:[1],terrain:'濕地',objective:'主將',theme:2,tier:1,
      groups:[8,11,7],reserve:12,lane:1,arrival:19,limit:155,
      zones:[['marsh',44,41,10,14],['marsh',61,62,11,16],['reed',55,21,13,8]],
      detail:'兩片藍綠色沼澤交錯，涉水時速度減半。南緣有一條乾燥的草坡。'},
    {name:'白脊關',site:[67,30],via:[2],terrain:'山隘',objective:'主將',theme:2,tier:2,
      groups:[7,14,8],reserve:14,lane:0,arrival:22,limit:165,
      zones:[['scree',50,19,19,23],['scree',52,84,20,20],['road',53,52,24,6]],
      detail:'兩側碎石坡減速四成。沿著雙塔之間的山道可快速通行。'},
    {name:'潮汐口',site:[67,75],via:[3],terrain:'河口',objective:'奪旗',theme:1,tier:2,
      groups:[10,9,13],reserve:15,lane:2,arrival:26,limit:180,
      zones:[['marsh',38,76,13,15],['marsh',65,22,10,13],['reed',44,18,7,8]],
      detail:'北灘東側和南灘西側都有潮池，涉水時速度減半。中橋兩端地勢平坦。'},
    {name:'曜石王城',site:[87,49],via:[4,5],terrain:'王都外城',objective:'主將',theme:1,tier:3,
      groups:[12,15,11],reserve:16,lane:1,arrival:24,limit:180,
      zones:[['road',52,52,42,8],['scree',60,28,13,10],['scree',61,77,15,11]],
      detail:'石鋪大道直抵城下，兩翼的碎石會拖慢行軍。最後一場會戰在城門外展開。'}
  ];
  const REGION_START=STAGES.length;
  const GROUND={wood:['#527359',.7],marsh:['#549495',.5],reed:['#949d55',.75],
    wheat:['#d9ac4f',.8],scree:['#9c9582',.6],road:['#e6c985',1.2]};
  PROVINCES.forEach((p,n)=>{
    Object.assign(p,{id:REGION_START+n,province:true,chapter:'嵐川拓土',region:p.terrain,fort:p.name,
      plain:p.objective!=='奪旗',hp:1,requires:p.via.map(v=>v+REGION_START)});
    STAGES.push(p);
  });
  // Keep the existing campaign and province save IDs stable.
  const TRIALS=[
    {trial:'twins',name:'雙生誓約',theme:3,limit:100,bosses:['guard','ranger'],goal:2,objective:'同時擊退',
      description:'先削弱兩人，再於 12 秒內接連擊退兩位首領。',
      hint:'第一人倒下就開始倒數。超時後他會恢復四成生命。'},
    {trial:'seals',name:'借雷破印',theme:4,limit:80,bosses:['storm','knight'],goal:3,objective:'破除雷印',
      description:'站上青色雷印，讓鳴雷使的十字雷陣瞄準你。用落雷擊碎三枚雷印。',
      hint:'等腳下出現紅圈再離開或接招。避開騎士的衝鋒，別讓鳴雷使離你太遠。'},
    {trial:'relay',name:'烽火夜奔',theme:2,limit:32,bosses:['knight','spearman','ranger'],goal:5,objective:'傳遞烽火',
      description:'三位首領追擊中，依次穿過四座金色烽臺，再把火種帶回起點。',
      hint:'烽臺會回復 12 點生命，也會召來首領攔截。跟隨箭頭衝過光圈，不必擊退追兵。'},
    {trial:'mirror',name:'映刃之陣',theme:5,limit:75,bosses:['mage','ranger','spearman'],goal:8,objective:'接招蓄能',
      description:'格擋首領技能，累積 8 點能量。按空白鍵或點「接招」，等外圈轉金後沿箭頭滑動。',
      hint:'接招得 1 點，完美接招得 2 點。普攻仍須閃避。靠近首領才會引出技能。'},
    {trial:'crown',name:'流轉王冠',theme:1,limit:120,bosses:['guard','mage','knight'],goal:3,objective:'擊退冠主',
      description:'只有金冠持有者會受傷。王冠每 9 秒換人，追著金色標記擊退三位首領。',
      hint:'冠主倒下，王冠立即轉移。每擊退一位冠主回復 30 點生命。'}
  ];
  for(const t of TRIALS){
    Object.assign(t,{id:STAGES.length,chapter:'孤鋒試煉',region:'試煉場',fort:t.objective,art:'arena.webp',
      swarm:true,hp:t.bosses.length,waveSizes:[t.bosses.length]});
    STAGES.push(t);
  }
  const ARCADE=[
    {arcade:'escort',name:'夜渡糧車',objective:'護送糧車',limit:105,goal:54,unit:'米',theme:2,
      description:'走進車旁的青圈，陪糧車走完 54 米。離開太遠，車就會停下。',
      hint:'紅圈代表有人攔路。擊退車旁的伏兵，或把他們引開。每過一道旗門回復 25 點生命。'},
    {arcade:'bank',name:'聚星歸爐',objective:'存入星火',limit:90,goal:16,unit:'點',theme:4,
      description:'穿過金色星火收集，帶回中央青色星爐自動得分。存滿 16 點獲勝。',
      hint:'受傷會掉 1 枚。一次存入 4 或 5 枚，分數加倍。存入後回復生命，擊退追兵也會掉星火。'},
    {arcade:'ice',name:'浮冰逐影',objective:'撐過冰河',limit:45,goal:45,unit:'秒',theme:1,
      description:'只需移動。在冰面上撐過 45 秒。踩過的冰會變紅、破裂，幾秒後重新凍結。',
      hint:'第 15、30 秒外圈會崩落。黃線亮起時往內走。失足三次就會落敗，所有英雄移速相同。'}
  ];
  for(const mode of ARCADE){
    Object.assign(mode,{id:STAGES.length,chapter:'奇境遊樂場',region:'英雄殿',fort:mode.objective,art:'arena.webp',swarm:true,hp:1});
    STAGES.push(mode);
  }
  const SPAWNS = [
    {x: 23, y: 57, heading: -0.5},
    {x: 26, y: 54, heading: 0.14},
    {x: 27, y: 62, heading: -0.17},{x:20,y:70,heading:-.1},{x:25,y:77,heading:-.2}
  ];
  TYPES.warden={...TYPES.mage,name:'苔林守望者',role:'支援',skill:'春潮',skillDescription:'為自己與附近的步卒恢復 42 生命，並獲得短時護盾。',damage:18,hp:150,cooldown:12,color:'#659268'};
  TYPES.storm={...TYPES.mage,name:'鳴雷使',role:'雷術',skill:'連鎖雷鳴',skillDescription:'擊中前方目標，電弧再跳向附近兩個敵人。',damage:22,range:15,cooldown:9,color:'#689fab'};
  TYPES.warden.mobility={...TYPES.mage.mobility,kind:'rootstep',name:'藤甲踏步',short:'藤步',cost:32,cooldown:4,duration:.68,description:'以藤甲護身前移，獲得 20 點護盾，持續 3 秒。適合頂住一次反擊。'};
  TYPES.storm.mobility={...TYPES.mage.mobility,kind:'surge',name:'掣電穿行',short:'雷馳',cost:36,cooldown:4.8,duration:.32,description:'沿選定方向極速突進，近身掠過敵人時造成一次 24 點電擊。'};
  const CLASS_ORDER = Object.keys(TYPES);
  const BOSS_SKILLS={
    guard:{name:'裂地回旋',hint:'劍士原地蓄力，退到圓外或接招',range:5,radius:4.6,windup:1.35,parry:['left']},
    ranger:{name:'三連追矢',hint:'三次箭擊會分別瞄準，可逐擊接招',range:19,radius:1.8,windup:.85,parry:['left','right','up']},
    mage:{name:'雙重星隕',hint:'同一片落點會被擊中兩次',range:20,radius:3.8,windup:1.4,parry:['up','up']},
    knight:{name:'鐵騎奔襲',hint:'向側面移動，讓開衝鋒路線',range:14,radius:2.1,windup:1.45,parry:['up']},
    spearman:{name:'貫陣長槍',hint:'向側面走，避開直線槍陣',range:8,radius:1.35,windup:.95,parry:['right']},
    warden:{name:'林息復甦',hint:'命中正在施法的守望者可打斷回血',range:22,windup:2.2},
    storm:{name:'十字雷陣',hint:'離開中心，斜向穿過雷圈間隙',range:20,radius:2.1,windup:1.5,parry:['up']}
  };
  const UNLOCKS={guard:null,ranger:null,mage:null,knight:2,spearman:8,warden:1,storm:5};
  const CAMPAIGN=[6,7,8,0,1,2,3,4,5];
  const SKILLS={
    guard:[{slot:'primary',key:'右鍵',name:'破陣衝鋒',xp:30,cooldown:9,description:TYPES.guard.skillDescription},
      {slot:'secondary',key:'R',name:'旋風斬',xp:70,cooldown:12,description:'揮劍橫掃身邊敵人，適合被近戰圍住時使用。'},
      {slot:'ultimate',key:'T',name:'戰意護盾',xp:120,cooldown:18,description:'獲得可吸收 45 點傷害的護盾，持續 7 秒。'}],
    ranger:[{slot:'primary',key:'右鍵',name:'穿雲連射',xp:30,cooldown:8,description:TYPES.ranger.skillDescription},
      {slot:'secondary',key:'R',name:'散射箭雨',xp:70,cooldown:12,description:'向前方扇形射擊，命中多名敵人。'},
      {slot:'ultimate',key:'T',name:'鷹眼專注',xp:120,cooldown:20,description:'8 秒內普攻射程增加、箭矢傷害提高。'}],
    mage:[{slot:'primary',key:'右鍵',name:'星隕術',xp:30,cooldown:10,description:TYPES.mage.skillDescription},
      {slot:'secondary',key:'R',name:'霜環',xp:70,cooldown:12,description:'傷害身邊敵人，並使其移動減慢 4 秒。'},
      {slot:'ultimate',key:'T',name:'星輝護盾',xp:120,cooldown:18,description:'獲得可吸收 38 點傷害的護盾，持續 7 秒。'}]
  };
  SKILLS.knight=[{slot:'primary',key:'右鍵',name:'騎槍衝鋒',xp:30,cooldown:11,description:TYPES.knight.skillDescription},
    {slot:'secondary',key:'R',name:'馬蹄震擊',xp:70,cooldown:12,description:'震擊周圍敵人，騰出策馬的空間。'},
    {slot:'ultimate',key:'T',name:'護騎屏障',xp:120,cooldown:20,description:'獲得 60 點護盾，持續 7 秒。'}];
  SKILLS.spearman=[{slot:'primary',key:'右鍵',name:'疾風突刺',xp:30,cooldown:9,description:TYPES.spearman.skillDescription},
    {slot:'secondary',key:'R',name:'橫掃槍陣',xp:70,cooldown:12,description:'橫掃較大範圍內的敵人。'},
    {slot:'ultimate',key:'T',name:'列陣護佑',xp:120,cooldown:18,description:'獲得 40 點護盾，持續 7 秒。'}];
  for(const k of ['warden','storm'])SKILLS[k]=SKILLS.mage.map(s=>s.slot==='primary'?{...s,name:TYPES[k].skill,cooldown:TYPES[k].cooldown,description:TYPES[k].skillDescription}:{...s});
  // Windup and recovery in seconds, in skill-book order. A channel or
  // charge finishes before its recovery starts. Cooldowns stay independent.
  const skillTimes={
    guard:   [[.34,.48],[.42,.56],[.23,.30]],
    ranger:  [[.42,.46],[.48,.49],[.25,.28]],
    mage:    [[.55,.48],[.38,.42],[.23,.30]],
    knight:  [[.46,.58],[.44,.54],[.26,.34]],
    spearman:[[.34,.56],[.43,.53],[.24,.32]],
    warden:  [[.38,.36],[.38,.42],[.23,.30]],
    storm:   [[.40,.44],[.38,.42],[.23,.30]]
  };
  // Echoes of the second court have their own training and loadouts. Endless
  // bosses keep their existing rotation and telegraphed attacks.
  const FORMS={
    wolf:{
      name:'霜脊雪狼',hero:'踏白',role:'近戰',line:'追獵 · 近身回復',basic:'霜牙',color:'#85e5ff',tone:175,
      hp:164,damage:24,range:4.3,interval:1.22,pace:5.5,timing:[.31,.74],
      mobility:['surge','飛雪撲躍','飛撲',32,1.75,.31,'撲向移動方向，沿途撞擊敵人。'],
      skills:[
        ['雪線獵殺','撕咬前方一名敵人，造成 64 點傷害。咬中時回復 24 點生命。',7,.32,.41,{mode:'single',reach:7,power:64,drain:24}],
        ['寒谷長嘯','對身邊敵人造成 31 點傷害，緩速 4 秒。',11,.38,.42,{mode:'ring',reach:7,power:31,slow:4}],
        ['月下追獵','獲得 25 點護盾，8 秒內普攻傷害增加四成、射程增加 4。',20,.25,.30,{shield:25,focus:8}]
      ],
      title:'雪地裡的兩行腳印',bonus:4,scene:'snow',
      tale:['雪崩把山道埋了。獵人阿嶺鬆開套索，讓我走。他的腿卻拔不出雪堆。','我叼走他的一隻靴子。走幾步就停下來，等搜山的狗嗅到氣味。','開春時，他把靴子留在了山口。每年初雪，我都把它送回他家門前。']
    },
    fox:{
      name:'燼尾靈狐',hero:'三燭',role:'遠程',line:'狐火 · 多重追擊',basic:'流火',color:'#ff9b59',tone:485,
      hp:120,damage:18,range:14,interval:1.30,pace:5,timing:[.36,.78],
      mobility:['blink','煙影遁','煙遁',35,1.8,.25,'化為煙火向前閃現，無法穿越牆壁。'],
      skills:[
        ['三尾流螢','放出三道狐火，每道造成 22 點傷害。敵人少時會集中在同一目標。',8,.42,.44,{mode:'multi',reach:17,power:22,count:3}],
        ['落燈','在瞄準處引爆狐火，對附近敵人造成 42 點傷害。',11,.45,.4,{mode:'burst',reach:4,power:42}],
        ['不滅燈芯','回復 40 點生命，並獲得 32 點護盾，持續 7 秒。',21,.32,.34,{heal:40,shield:32}]
      ],
      title:'偷燈的賊',bonus:3,scene:'lantern',
      tale:['村裡每晚都少一盞燈。小木匠追著我，一直追到山腹裡的舊窯。','窯裡躺著一窩剛睜眼的幼狐。我的三條尾巴都凍熄了。','第二天，窯口多了一扇木門。門上挖了個小洞，剛好能塞進一盞燈。']
    },
    tortoise:{
      name:'馱碑玄龜',hero:'長岸',role:'守護',line:'重甲 · 守住陣地',basic:'岩擊',color:'#84e4b6',tone:105,
      hp:258,damage:33,range:4.5,interval:1.95,pace:3.8,timing:[.49,1.05],
      mobility:['rootstep','穩甲移山','穩甲',26,1.6,.60,'向前穩步移動，同時獲得短暫護盾。'],
      skills:[
        ['山門震','震退身邊小兵並造成 46 點傷害，獲得 32 點護盾。',10,.46,.54,{mode:'ring',reach:6,power:46,shield:32}],
        ['青石封路','以碎岩擊中前方扇形內敵人，造成 37 點傷害並緩速 5 秒。',12,.41,.46,{mode:'fan',reach:9,power:37,slow:5}],
        ['萬載不移','獲得 90 點護盾，持續 7 秒。',22,.31,.39,{shield:90}]
      ],
      title:'背上的新地名',bonus:5,scene:'river',
      tale:['古鎮沉入湖底那天，里長把刻著全鎮戶名的石碑綁在我背上。','我背了兩百年。直到一個姑娘划船來，指著磨平的字說，那是她的家。','她在岸上重開了一間茶館。招牌上，刻著我背了兩百年的第一個地名。']
    },
    crane:{
      name:'丹霞仙鶴',hero:'銜書',role:'支援',line:'羽刃 · 群體治療',basic:'風羽',color:'#fff0ac',tone:720,
      hp:134,damage:17,range:15,interval:1.27,pace:4.9,timing:[.34,.8],
      mobility:['backstep','振翼迴翔','迴翔',25,1.2,.44,'振翅避開攻擊，未指定方向時向後退。'],
      skills:[
        ['春風歸巢','為自己和周圍 14 格內的友軍回復 38 點生命。',9,.39,.4,{heal:38,allies:14}],
        ['六羽分風','向前射出六片風羽，依次尋找目標，每片造成 12 點傷害。',12,.47,.45,{mode:'multi',reach:17,power:12,count:6}],
        ['白露結界','為自己與周圍 12 格內的友軍回復 26 點生命，自身獲得 48 點護盾。',21,.31,.35,{heal:26,allies:12,shield:48}]
      ],
      title:'寄往明春的信',bonus:3,scene:'petal',
      tale:['我飛過鹽場時，女孩把一封信繫在我腳上。收信人寫著「明年的我」。','那年冬天很長。我在南方換完最後一根飛羽，才等到北風停歇。','她讀完信就跑去敲隔壁的門。「我記起來了，我還欠你一句對不起。」']
    },
    automaton:{
      name:'銅心機獸',hero:'初九',role:'砲擊',line:'重砲 · 直線貫穿',basic:'銅丸',color:'#ffc468',tone:215,
      hp:195,damage:26,range:12,interval:1.69,pace:4.1,timing:[.45,.97],
      mobility:['slide','履輪突進','滑行',28,1.45,.65,'收起支架向前滑行，起步時可避開直射箭。'],
      skills:[
        ['破城軌砲','以重砲貫穿正前方一路敵人，造成 68 點傷害。',9,.53,.54,{mode:'line',reach:19,power:68}],
        ['齒輪暴雨','震飛近身的齒輪，對周圍敵人造成 43 點傷害。',11,.39,.42,{mode:'ring',reach:6.5,power:43}],
        ['重啟爐心','回復 35 點生命，6 秒內普攻射程增加 4、傷害增加四成。',20,.33,.4,{heal:35,focus:6}]
      ],
      title:'第一千聲鐘',bonus:4,scene:'ember',
      tale:['師傅把我留在鐘樓，吩咐我敲滿一千聲就能下班。','敲到九百九十九聲，最後一顆齒輪斷了。樓下的孩子們一年年長大。','有一天，一位白髮的鐘匠爬了上來。「小九，我替爺爺接你回家。」']
    },
    ray:{
      name:'星海浮鰩',hero:'夜帆',role:'控制',line:'星潮 · 遠距緩速',basic:'星砂',color:'#bfadff',tone:360,
      hp:140,damage:19,range:15.5,interval:1.44,pace:4.7,timing:[.4,.86],
      mobility:['blink','折光潛游','潛游',34,1.6,.26,'躍入星光，在可通行的前方地面現身。'],
      skills:[
        ['沉星渦','在瞄準處捲起星渦，造成 45 點範圍傷害並緩速 5 秒。',9,.47,.42,{mode:'burst',reach:5,power:45,slow:5}],
        ['光潮','星光貫穿前方一線，造成 46 點傷害。',10,.4,.42,{mode:'line',reach:20,power:46}],
        ['無重之海','對周圍敵人造成 35 點傷害並緩速 6 秒，獲得 35 點護盾。',20,.36,.42,{mode:'ring',reach:10,power:35,shield:35,slow:6}]
      ],
      title:'沒有北星的夜晚',bonus:3,scene:'star',
      tale:['海上的星星全被雲吞了。一條小船在霧裡打轉，船長把最後一張海圖撕成了兩半。','我游到船底，把背上的星點一顆顆點亮。那是我每年洄游的路。','天亮後，小船靠了岸。船長把那兩半海圖縫在一起，畫下了我的模樣。']
    },
    dragon:{
      name:'潮汐蛟龍',hero:'聽雨',role:'突擊',line:'吐息 · 扇形壓制',basic:'水刃',color:'#56eee4',tone:143,
      hp:182,damage:23,range:8.5,interval:1.5,pace:4.75,timing:[.39,.86],
      mobility:['gallop','乘浪行','乘浪',32,1.7,.48,'乘浪向移動方向快速穿行。'],
      skills:[
        ['滄浪吐息','向前方扇形噴出浪潮，造成 53 點傷害並緩速 3 秒。',8,.44,.49,{mode:'fan',reach:12,power:53,slow:3}],
        ['回潮','以龍尾掃擊身邊敵人，造成 37 點傷害，每次命中回復 7 點生命，最多 35 點。',12,.39,.5,{mode:'ring',reach:6,power:37,drain:7}],
        ['喚雨','在瞄準處降下暴雨，造成 76 點範圍傷害，並獲得 25 點護盾。',22,.56,.51,{mode:'burst',reach:5.5,power:76,shield:25}]
      ],
      title:'借來的一場雨',bonus:4,scene:'rain',
      tale:['山村旱了三年。村民拿來金銀求雨，我只討了一口井水。','我把那口水含在嘴裡，翻過九道山，才把海上的雲引了回來。','雨停時，孩子們捧來一碗水。這是新井的第一口，他們說，該還給我了。']
    }
  };
  for(const [type,f] of Object.entries(FORMS)){
    const [kind,name,short,cost,cooldown,duration,description]=f.mobility;
    const [skill,skillDescription,cd,,,effect]=f.skills[0];
    TYPES[type]={name:f.name,role:f.role,description:f.line,color:f.color,hp:f.hp,range:f.range,damage:f.damage,
      speed:f.pace/2,interval:f.interval,skill,skillDescription,cooldown:cd,power:effect.power||effect.heal,
      mobility:{kind,name,short,cost,cooldown,duration,resource:'體力',description}};
    SKILLS[type]=f.skills.map(([name,description,cooldown,,,effect],i)=>({name,description,cooldown,effect,
      slot:['primary','secondary','ultimate'][i],key:['右鍵','R','T'][i],xp:[30,70,120][i]}));
    ATTACK_TIMING[type]=f.timing;skillTimes[type]=f.skills.map(s=>s.slice(3,5));
    CLASS_ORDER.push(type);UNLOCKS[type]=null;
  }
  for(const [type,skills] of Object.entries(SKILLS)){
    skills.forEach((s,i)=>{[s.windup,s.recovery]=skillTimes[type][i];});
    TYPES[type].mobility.recovery=type==='knight'?.22:.16;
  }
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const distanceSquared=(a,b)=>{const dx=a.x-b.x,dy=(a.y-b.y)/ASPECT;return dx*dx+dy*dy;};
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
        (!this.water(x,y) || [23,82].some(f=>Math.abs(y-f)<3.5) || (x>=b.left && x<=b.right && Math.abs(y-b.y)<b.halfWidth-.4));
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
      stamina:100, evade:null, evadeCooldown:0, staminaWait:0,auxCooldowns:{secondary:0,ultimate:0},
      recovery:null,queuedAction:null,attackAnimation:null
    };
  }

  // Record only the information needed for the overhead replay. Positions use
  // hundredths of a map unit. A zero x-coordinate means the unit is absent.
  class BattleRecord {
    constructor(game){
      this.stage=game.stage;
      this.groups=['hero',...Object.keys(COMPANIES)];
      this.soldiers=game.troops.map(u=>u.company);
      this.hero=game.units[game.captain].name;
      this.flags=game.stage.plain?[]:game.battle.flags.map(({x,y,name})=>({x,y,name}));
      this.totals=Object.fromEntries(this.groups.map(key=>[key,{damage:0,defeated:0}]));
      this.frames=[];this.moments=[];this.next=0;
    }
    capture(g,final=false){
      // Also take a frame on the tick of a milestone, without shifting the
      // regular half-second samples or recording duplicate timestamps.
      const due=g.elapsed+1e-7>=this.next;
      if(!final && !due && !this.changed)return;
      if(due)this.next+=.5;
      this.changed=false;
      const b=g.battle,points=new Uint16Array((1+g.troops.length+g.mobs.length)*2);
      let i=0;
      for(const unit of [g.units[g.captain],...g.troops,...g.mobs]){
        if(unit.hp){points[i]=Math.round(unit.x*100);points[i+1]=Math.round(unit.y*100);}
        i+=2;
      }
      const frame={time:g.elapsed,points,hero:g.units[g.captain].hp,
        general:b.general?.hp?1+g.troops.length+g.mobs.indexOf(b.general):-1,
        flags:this.flags.map((_,i)=>b.flags[i].owner),morale:[Math.ceil(b.alliedMorale),Math.ceil(b.enemyMorale)]};
      if(this.frames.at(-1)?.time===g.elapsed)this.frames.pop();
      this.frames.push(frame);
      if(final)this.won=g.phase==='won';
    }
    log(time,label){this.moments.push({time,label});this.changed=true;}
  }

  // A memory belongs to the hall. Its cost and effect stay with one hero.
  const JOURNAL=[...CAMPAIGN,...PROVINCES.map(p=>p.id)];
  const MEMORIES={
    guard:   {hero:'江溯',name:'守渡誓言',cost:1,bonus:4,
      voice:'阿禾七歲那年，拿竹竿在泥地裡畫了條河。她守左岸，我守右岸。河水漲了，我們就把河挖寬一點。'},
    spearman:{hero:'石九',name:'岸邊蘆影',cost:2,bonus:5,
      voice:'娘教我使槍，頭一課是撐船。她說手要穩，船頭一晃，後頭的人都得掉進河裡。'},
    warden:  {hero:'青苔',name:'林間春雨',cost:2,bonus:3,
      voice:'阿禾牽著我兒子去添燈油，在每盞燈下都種了一株草藥。她說，夜裡找藥的人最需要燈。'},
    knight:  {hero:'洛川',name:'踏雪歸途',cost:2,bonus:6,
      voice:'渡簿上每個名字我都念過一遍。那天騎馬巡岸，念到第三十個，雪地裡忽然有人應了一聲。'},
    ranger:  {hero:'晚弦',name:'無聲之箭',cost:2,bonus:4,
      voice:'我把箭頭拆了，綁上引路的麻線。水太急，第一箭斷了。第二箭，對岸有雙手接住了。'},
    mage:    {hero:'司辰',name:'星河倒影',cost:2,bonus:3,
      voice:'我用星鏡替王庭畫了半輩子地圖。有一天，一個孩子問我，為甚麼圖上的河流過了他家的灶臺。'},
    storm:   {hero:'鳴夏',name:'回港雷鳴',cost:2,bonus:3,
      voice:'青魚號進港那晚，我敲到銅盆都凹了。等了很久，霧裡終於傳來回音。三長，兩短。'}
  };
  for(const [type,f] of Object.entries(FORMS)){
    MEMORIES[type]={hero:f.hero,name:f.title,cost:0,bonus:f.bonus,voice:f.tale.join('')};
  }
  class MarchGame {
    static forms=FORMS;
    static memories=MEMORIES;
    static types = TYPES;
    static stages = STAGES;
    static arcade = ARCADE;
    static trials=TRIALS;
    static provinces=PROVINCES;
    static ground=GROUND;
    static aspect = ASPECT;
    static world = WORLD;
    static unlocks=UNLOCKS;
    static skillbook=SKILLS;
    static bossSkills=BOSS_SKILLS;
    static campaign=CAMPAIGN;
    static artwork(type){return `assets/${TYPES[type].art || type+'.webp'}`;}
    static recommendedStage(completed=[]){return CAMPAIGN.find(i=>!completed.includes(i))??0;}
    static normalizePractice(values={}){
      return Object.fromEntries(CLASS_ORDER.map(type=>[type,Number.isFinite(values?.[type])?Math.max(0,Math.min(1000000,Math.floor(values[type]))):0]));
    }
    static normalizeProgress(progress={}) {
      const values=progress && Array.isArray(progress.completed)?progress.completed:[];
      return [...new Set(values.filter(i=>Number.isInteger(i) && i>=0 && i<STAGES.length))].sort((a,b)=>a-b);
    }
    static get companies(){return COMPANIES;}
    static fortress(t) {
      const x=t.x,y=t.y;
      return {
        walls:[{x:x-2,y:y-12,w:4,d:9.5,h:6.5},{x:x-2,y:y+2.5,w:4,d:9.5,h:6.5}],
        gate:{x:x-2.1,y:y-2.5,w:.25,d:5},
        towers:[[x,y-12,10],[x,y+12,10],[x+6,y-7,13],[x+6,y+7,13],[x+9,y,16]]
      };
    }

    constructor(stageIndex,progress={}) {
      this.eventId = 0;
      this.completedStages=MarchGame.normalizeProgress(progress);
      // v7 earned three credits per chapter. Each chapter now counts once,
      // including victories that had not yet been redeemed in that save.
      const stored=progress.hall ?? progress.crossing;
      const has=(field,key)=>Array.isArray(stored?.[field])&&stored[field].includes(key);
      this.hall={awakened:[],active:[]};
      for(const type of Object.keys(MEMORIES)){
        if(has(progress.hall?'awakened':'owned',type)&&this.unlockedTypes.includes(type)&&this.memoryPoints>=MEMORIES[type].cost){
          this.hall.awakened.push(type);
          if(has(progress.hall?'active':'equipped',type))this.hall.active.push(type);
        }
      }
      this.practiceXP=MarchGame.normalizePractice(progress.practiceXP);this.practiceRevision=0;
      const record=(key)=>Array.isArray(progress[key])?progress[key]:[];
      const cleared=i=>this.completedStages.includes(i);
      // Timings and XP belong to the save, but neither proves a role completed a lesson.
      const primary=Array.isArray(progress.primaryUnlockedTypes)?progress.primaryUnlockedTypes:
        [...(cleared(6)?['guard']:[]),...record('mobilityUnlockedTypes')];
      this.primaryUnlockedTypes=this.unlockedTypes.filter(t=>cleared(6)&&primary.includes(t));
      this.mobilityUnlockedTypes=this.primaryUnlockedTypes.filter(t=>cleared(7)&&record('mobilityUnlockedTypes').includes(t));
      this.trainedTypes=this.mobilityUnlockedTypes.filter(t=>cleared(8)&&record('trainedTypes').includes(t));
      this.waveBest=MarchGame.normalizePractice(progress.waveBest);
      this.ranks={};
      for(const t of CLASS_ORDER){
        this.ranks[t]={};
        for(const slot of ['primary','mobility','secondary','ultimate']){
          const old=slot==='mobility'?this.mobilityLearned(t):this.learned(t,slot);
          this.ranks[t][slot]=progress.ranks?clamp(Math.floor(Number(progress.ranks[t]?.[slot])||0),0,3):Number(old);
        }
      }
      this.chosenType=this.unlockedTypes.includes(progress.selectedType)?progress.selectedType:'guard';
      this.reset(stageIndex??MarchGame.recommendedStage(this.completedStages));
    }

    get unlockedTypes(){return CLASS_ORDER.filter(type=>UNLOCKS[type]===null || this.completedStages.includes(UNLOCKS[type]));}
    get memoryPoints(){
      return 1+JOURNAL.filter(i=>this.completedStages.includes(i)).length-
        this.hall.awakened.reduce((sum,t)=>sum+MEMORIES[t].cost,0);
    }
    toggleMemory(type){
      if(this.phase!=='ready'||!this.unlockedTypes.includes(type))return false;
      const {awakened,active}=this.hall;
      if(!awakened.includes(type)){
        if(this.memoryPoints<MEMORIES[type].cost)return false;
        awakened.push(type);
      }
      const i=active.indexOf(type);
      if(i<0)active.push(type);
      else active.splice(i,1);
      return true;
    }
    memory(type){return this.hall.active.includes(type)?MEMORIES[type]:null;}
    basicDamage(type){return TYPES[type].damage+(this.memory(type)?.bonus||0);}
    get waveCount(){return this.stage.endless?Infinity:this.stage.waveSizes?.length||3;}
    get swarmTotal(){return this.stage.endless?Infinity:this.stage.waveSizes?.reduce((sum,n)=>sum+n,0)||9;}
    learned(type,slot='primary'){return slot==='primary'?this.primaryUnlockedTypes.includes(type):(slot==='secondary'?this.mobilityLearned(type):this.trainingComplete(type)) && this.practiceXP[type]>=(SKILLS[type].find(s=>s.slot===slot)?.xp??Infinity);}
    mobilityLearned(type){return this.mobilityUnlockedTypes.includes(type);}
    trainingComplete(type){return this.trainedTypes.includes(type);}
    level(t){return 1+Math.floor(this.practiceXP[t]/30);}
    points(t){return Math.max(0,this.level(t)-1+Math.floor(this.waveBest[t]/3)-Object.values(this.ranks[t]).reduce((a,b)=>a+b,0));}
    eligible(t,slot){return slot==='mobility'?this.mobilityLearned(t):this.learned(t,slot);}
    invest(t,slot){
      if(this.phase!=='ready'||!this.unlockedTypes.includes(t)||!Object.hasOwn(this.ranks[t],slot)||!this.eligible(t,slot)||this.ranks[t][slot]>=3||!this.points(t))return false;
      this.ranks[t][slot]++;this.practiceRevision++;return true;
    }
    cdFactor(t,slot){return 1-.18*Math.max(0,this.ranks[t][slot]-1);}
    canUse(type,slot){
      if(this.stageIndex===6)return false;
      if(this.stageIndex===7)return slot==='primary'&&this.learned(type);
      if(this.stageIndex===8&&slot==='mobility')return this.mobilityLearned(type);
      return !!this.ranks[type][slot]&&this.eligible(type,slot)&&(this.stageIndex!==8||slot!=='ultimate');
    }
    recommendedFor(type=this.chosenType){return !this.learned(type)?6:!this.mobilityLearned(type)?7:!this.trainingComplete(type)?8:MarchGame.recommendedStage(this.completedStages);}
    canEnterStage(index){
      const stage=STAGES[index],type=this.units[this.captain].type;
      if(stage?.trial||stage?.arcade)return true;
      if(stage?.province)return stage.requires.every(i=>this.completedStages.includes(i));
      return !!stage?.plain || index===0 || index===9 || index===6 || index===7&&this.learned(type) || index===8&&this.mobilityLearned(type) || index>0&&index<6&&(this.completedStages.includes(index-1)||this.trainingComplete(type));
    }
    // Join the three existing routes. A branch may only lead to a frontier
    // the kingdom map has already opened for the current save.
    destinations(){
      if(this.phase!=='won'||this.stage.endless||this.stage.arcade)return [];
      if(this.stage.trial)return STAGES[this.stageIndex+1]?.trial?[this.stageIndex+1]:[];
      const next=CAMPAIGN[CAMPAIGN.indexOf(this.stageIndex)+1];
      const plains=STAGES.findIndex(s=>s.mapX!=null);
      if(this.stage.mapX!=null&&STAGES[this.stageIndex+1]?.mapX!=null)return [this.stageIndex+1];
      if(CAMPAIGN.includes(this.stageIndex)&&next!==undefined)return this.canEnterStage(next)?[next]:[];
      const frontier=PROVINCES.filter(p=>this.canEnterStage(p.id)&&!this.completedStages.includes(p.id));
      if(frontier.length){
        frontier.sort((a,b)=>Number(b.requires.includes(this.stageIndex))-Number(a.requires.includes(this.stageIndex)));
        return frontier.map(p=>p.id);
      }
      return this.stage.mapX!=null?[0]:[plains];
    }

    beginJourney(){
      const ids=this.destinations();
      if(!ids.length)return false;
      const hero=this.units[this.captain],origin={x:hero.x,y:hero.y};
      // Find a clear approach on the actual ground, even when a battle ends
      // on a bridge or with the player facing a wall. Never relocate the hero.
      const point=(angle,d)=>({x:origin.x+d*Math.cos(angle),y:origin.y+d*ASPECT*Math.sin(angle)});
      const clear=(angle,length)=>{
        for(let i=1;i<=length*5;i++){
          const {x,y}=point(angle,i/5);
          if(x<2||x>97||y<4||y>96||!this.walkable(x,y,hero.type==='knight'?.85:.48))return false;
        }
        return true;
      };
      const exits=[];
      for(const id of ids){
        let gate;
        const facing=exits[0]?.angle??this.yaw;
        const direction=exits.length&&STAGES[id].site?.[1]>STAGES[exits[0].id].site?.[1]?1:-1;
        for(const length of [14,11,9,6,4,3.5]){
          for(let i=0;i<144;i++){
            const angle=facing+(i%2?direction:-direction)*Math.ceil(i/2)*Math.PI/72;
            const p=point(angle,length);
            const radius=length<=6?1.15:2.2;
            if(exits.length&&(Math.cos(angle-facing)>(length<=6?.9:.83)||distance(p,exits[0])<radius+exits[0].radius+.2))continue;
            if(clear(angle,length)){gate={...p,id,angle,length,radius};break;}
          }
          if(gate)break;
        }
        if(gate)exits.push(gate);
      }
      if(!exits.length)return false;
      this.journey={origin,exits,time:0};
      this.yaw=hero.heading=exits[0].angle;this.pitch=0;
      hero.evade=null;hero.skillMotion=null;hero.chargeLeft=0;
      this.input={};
      return true;
    }

    walkJourney(seconds){
      if(!this.journey||this.phase!=='won'||this.paused)return null;
      const hero=this.units[this.captain],{forward=0,side=0,turn=0}=this.input;
      const pace=(hero.type==='knight'?7:5.6)/Math.max(1,Math.hypot(forward,side));
      // Travel runs on its own clock. Battle time, damage and replay stay final.
      for(let left=seconds;left>1e-8;left-=1/30){
        const dt=Math.min(1/30,left);
        this.journey.time+=dt;this.yaw+=turn*2.3*dt;hero.heading=this.yaw;
        if(!forward&&!side)continue;
        const c=Math.cos(this.yaw),s=Math.sin(this.yaw);
        this.moveUnit(hero,hero.x+pace*dt*(forward*c-side*s),hero.y+pace*dt*ASPECT*(forward*s+side*c));
        const gate=this.journey.exits.find(e=>distance(hero,e)<=e.radius);
        if(gate&&this.canEnterStage(gate.id))return gate.id;
      }
      return null;
    }
    terrainAt(x,y){
      const zones=this.stage.zones;
      if(zones)for(let i=zones.length-1;i>=0;i--){
        const [k,cx,cy,rx,ry]=zones[i];
        if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)return k;
      }
      return null;
    }
    marchSpeed(u){
      const ground=this.terrainAt(u.x,u.y);
      return ground?GROUND[ground][1]:1;
    }

    reset(stageIndex = this.stageIndex) {
      this.stageIndex = Number.isInteger(stageIndex) ? clamp(stageIndex, 0, STAGES.length - 1) : 0;
      this.stage = STAGES[this.stageIndex];
      this.phase = "ready";
      this.journey=null;this.gathering=false;this.trial=null;this.arcade=null;
      this.paused = false;
      this.elapsed = 0;
      this.parry=null;this.parryResult=null;
      this.runRanks={vitality:0,power:0,recovery:0};
      this.upgradePending=false;
      this.commandIn = Infinity;
      this.commandLeft = 0;
      this.commandCount = 0;
      this.selected = 0;
      this.events = [];
      this.earnedMemory=false;this.newUnlocks=[];this.learnedThisBattle=[];this.latestLearned=[];this.lessonUsed={};this.blockedStart='';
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
      this.line=1;this.soldierGoal=null;this.watchArmy=false;this.company='infantry';
      this.orders={};this.orderHistory=[];this.record=null;
      this.troops=[];this.mobs=[];this.battle=null;
      this.fortification=this.world&&!this.stage.plain?MarchGame.fortress(this.castle):null;
      const fort=this.fortification;
      this.openWalls=fort?[...fort.walls,...fort.towers.map(([x,y])=>({x:x-1.8,y:y-2.6,w:3.6,d:5.2}))]:[];
      this.closedWalls=fort?[...this.openWalls,fort.gate]:this.openWalls;
      this.gateOpenLeft=0;this.mobId=100;
      this.warnings=[]; this.follow=false; this.pitch=0; this.lastHurt=-10;
      this.tapAttack=false; this.tapSkill=false; this.tapAux=null; this.tapEvade=null; this.aimDistance=20; this.captain=0; this.input={}; this.yaw=0; this.units = [makeUnit(0,this.chosenType, this.stageIndex)];
      for(const u of this.units){u.auxCooldowns={secondary:0,ultimate:0};if(this.stage.training){u.x=38+u.id*2;u.y=55+u.id*5;}}
      if(this.world)this.deployArmies();
      if (this.swarm) {
        this.wave=0; this.defeated=0; this.spawnWave();
      }
      for(const u of this.units) u.order={x:this.target.x,y:this.target.y};
      return this;
    }

    startArcade(){
      const u=this.units[0],mode=this.stage.arcade;
      const a=this.arcade={score:0,first:!this.completedStages.includes(this.stageIndex),note:'',until:0};
      this.priority=null;
      u.x=u.y=50;u.heading=0;
      if(mode==='escort'){
        u.x=14;
        a.cart={x:21,y:50,radius:5};
        a.gate=0;a.blocked=false;
      }else if(mode==='bank'){
        a.bank={x:50,y:50,radius:3.1};
        a.held=0;a.spawnAt=3;a.bloom=0;
        a.stars=Array.from({length:10},(_,i)=>{
          const angle=i*Math.PI/5,r=i%2?15:10;
          return {x:50+r*Math.cos(angle),y:50+r*ASPECT*Math.sin(angle)};
        });
      }else{
        a.lives=3;a.edge=4;a.row=a.col=0;a.grace=2;
        a.ice=Array.from({length:81},(_,i)=>({row:Math.floor(i/9)-4,col:i%9-4,breakAt:0}));
      }
    }

    arcadeNote(note){
      Object.assign(this.arcade,{note,until:this.elapsed+1.6});
      this.emit('arcade',note);
    }

    arcadeFoe(x,y,bow=false){
      const hp=bow?32:44;
      this.mobs.push({id:this.mobId++,x,y,bow,hp,maxHp:hp,heading:Math.PI,
        speed:bow?2.2:2.9,damage:bow?7:9,flank:.4,windupTime:.85,
        action:'march',state:bow?'遊弓':'攔路兵',cooldown:1,dodgeLeft:0,dodgeIn:99});
    }

    arcadeGoal(){
      const a=this.arcade,u=this.units[0];
      if(a.cart){
        if(a.blocked&&distance(u,a.cart)<=5)return {x:a.blocked.x,y:a.blocked.y,name:'擊退攔路兵'};
        return {...a.cart,name:distance(u,a.cart)>5?'靠近糧車':'跟隨糧車'};
      }
      if(a.bank){
        if(a.held>=4||a.held+a.score>=this.stage.goal||!a.stars.length)return {...a.bank,name:'回爐交付'};
        const star=a.stars.reduce((best,p)=>distance(u,p)+.001<distance(u,best)?p:best);
        return {...star,name:'拾取星火'};
      }
      return null;
    }

    arcadeHint(){
      const a=this.arcade;
      if(a.until>this.elapsed)return a.note;
      if(a.cart)return a.blocked?'紅圈內有敵人，清出道路':distance(this.units[0],a.cart)>5?'走進青圈讓車前進':'護送中 · 保持在青圈內';
      if(a.bank)return '攜帶 '+a.held+' / 5　'+(a.held>=4?'回爐得雙倍':a.held+a.score>=this.stage.goal?'回爐交付':'集滿 4 枚得雙倍');
      return '剩餘 '+a.lives+' 次機會 · 避開裂冰';
    }

    advanceArcade(dt){
      const a=this.arcade,u=this.units[0],t=this.elapsed,s=this.stage;
      if(!u.hp)return this.finish('lost','英雄已撤退');
      if(a.cart){
        const p=a.cart;
        this.mobs=this.mobs.filter(m=>m.hp);
        a.blocked=this.mobs.find(m=>distance(m,p)<4.5);
        if(!a.blocked&&distance(u,p)<=p.radius){
          a.score=Math.min(s.goal,a.score+2*dt);p.x=21+a.score;
        }
        if(a.gate<3&&a.score>=4+a.gate*18){
          this.arcadeFoe(p.x+9,50);
          if(a.gate===1)this.arcadeFoe(p.x+12,60,true);
          if(a.gate===2)this.arcadeFoe(p.x+10,41);
          a.gate++;this.arcadeNote('前方有伏兵');
        }
        if(Math.floor(a.score/18)>Math.floor((a.last||0)/18)){
          u.hp=Math.min(u.maxHp,u.hp+25);this.arcadeNote('通過旗門 · 回復生命');
        }
        a.last=a.score;
      }else if(a.bank){
        for(const m of this.mobs)if(!m.hp)a.stars.push({x:m.x,y:m.y});
        this.mobs=this.mobs.filter(m=>m.hp);
        if(t>=a.spawnAt&&this.mobs.length<4){
          const angle=this.mobId*2.4;
          this.arcadeFoe(50+19*Math.cos(angle),50+37*Math.sin(angle),this.mobId%3===0);
          a.spawnAt=t+6;
        }
        for(let i=a.stars.length-1;i>=0&&a.held<5;i--){
          if(distance(u,a.stars[i])>1.85)continue;
          a.stars.splice(i,1);a.held++;
          this.arcadeNote('星火 '+a.held+' / 5　'+(a.held>=4?'雙倍已就緒':'帶回青色星爐'));
        }
        if(a.held&&distance(u,a.bank)<=a.bank.radius){
          const points=a.held*(a.held>=4?2:1);
          a.score=Math.min(s.goal,a.score+points);u.hp=Math.min(u.maxHp,u.hp+5*a.held);a.held=0;
          // Small deposits must never exhaust the available route.
          if(a.stars.length<=4&&a.score<s.goal){
            a.bloom++;
            for(let i=0;i<6;i++){
              const angle=i*Math.PI/3+a.bloom*.54;
              a.stars.push({x:50+12*Math.cos(angle),y:50+12*ASPECT*Math.sin(angle)});
            }
          }
          this.arcadeNote('星火入爐　+'+points);
        }
      }else{
        this.advanceIce(u,dt);
        if(!a.lives)return this.finish('lost','冰面崩落');
        a.score=t+1e-8>=s.limit?s.goal:t;
      }
      if(a.score>=s.goal)return this.finish('won','奇境完成');
      if(t+1e-8>=s.limit)this.finish('lost','時間已到');
    }

    advanceIce(u,dt){
      const a=this.arcade,t=this.elapsed;
      const f=this.input.forward||0,b=this.input.side||0,step=dt*1.94/Math.max(1,Math.hypot(f,b));
      a.edge=t+1e-8>=30?2:t+1e-8>=15?3:4;
      a.row=clamp(a.row-f*step,-4.45,4.45);a.col=clamp(a.col+b*step,-4.45,4.45);
      this.yaw=0;
      if(f||b)u.heading=Math.atan2(b,f);
      for(const tile of a.ice)if(tile.breakAt&&t>tile.breakAt+6)tile.breakAt=0;
      const tile=a.ice[(Math.round(a.row)+4)*9+Math.round(a.col)+4];
      if(Math.max(Math.abs(tile.row),Math.abs(tile.col))>a.edge||tile.breakAt&&t>=tile.breakAt){
        a.lives--;a.row=a.col=0;a.grace=t+1;
        for(const p of a.ice)if(Math.abs(p.row)+Math.abs(p.col)<=1)p.breakAt=0;
        this.arcadeNote('失足！剩餘 '+a.lives+' 次機會');
      }else if(!tile.breakAt&&t>=a.grace){
        tile.breakAt=t+(t<15?1.7:t<30?1.4:1.1);
      }
    }

    startTrial(){
      const {trial,bosses}=this.stage;
      const route=trial==='relay'?[[38,57],[52,30],[68,61],[44,85],[23,57]]:
        trial==='seals'?[[30,57],[41,41],[43,73]]:[];
      this.trial={score:0,marks:route.map(([x,y])=>({x,y,radius:2.5})),crown:0,swapAt:9};
      this.mobs=bosses.map((type,i)=>{
        const bow=['ranger','mage','storm'].includes(type);
        const hp=trial==='twins'?150:trial==='crown'?104:100;
        const x=trial==='relay'?[32,46,57][i]:[34,37,35][i];
        const y=bosses.length===2?[51,64][i]:[57,42,72][i];
        return {id:i,bossType:type,name:TYPES[type].name,x,y,hp,maxHp:hp,bow,
          speed:trial==='relay'?4:bow?2.45:3.25,damage:trial==='crown'?8:10,
          heading:Math.PI,specialIn:1.6+i*1.65,cooldown:1+i*.7,windupTime:.8,
          action:'march',state:'首領迎戰',dodgeLeft:0,dodgeIn:5+i,flank:bow?.9:.55};
      });
      this.target=this.mobs[0];
    }

    trialGoal(){
      const t=this.trial;
      if(this.stage.trial==='crown')return this.mobs[t.crown];
      if(this.stage.trial==='relay')return t.marks[t.score];
      if(this.stage.trial==='seals'){
        const hero=this.units[0];
        return t.marks.filter(m=>!m.broken).sort((a,b)=>distance(hero,a)-distance(hero,b))[0];
      }
      if(this.stage.trial==='twins'&&t.score===1)return this.mobs.find(m=>m.hp);
    }

    trialHint(){
      const t=this.trial,mode=this.stage.trial;
      if(mode==='twins'){
        const down=this.mobs.find(m=>!m.hp);
        return down?'復甦倒數 '+Math.max(0,Math.ceil(down.returnAt-this.elapsed))+' 秒':'先削弱兩人，再於 12 秒內擊退雙首領';
      }
      if(mode==='relay')return t.score===4?'火種齊備 · 返回起點':'穿過金色烽臺 · 回復 12 生命';
      if(mode==='seals')return this.mobs[0].cast?'落雷已鎖定 · 快離開紅圈':'站進青色雷印，等鳴雷使瞄準';
      if(mode==='mirror')return '格擋首領技能 · 完美接招 ＋2';
      return this.mobs[t.crown].name+' · '+Math.max(0,Math.ceil(t.swapAt-this.elapsed))+' 秒後換冠';
    }

    advanceTrial(){
      const t=this.trial,hero=this.units[0],mode=this.stage.trial;
      if(!hero.hp){this.finish('lost','英雄已撤退');return;}
      if(mode==='relay'){
        const mark=t.marks[t.score];
        if(mark&&distance(hero,mark)<=mark.radius){
          t.score++;hero.hp=Math.min(hero.maxHp,hero.hp+12);
          const next=t.marks[t.score];
          if(next){
            const ambusher=this.mobs[(t.score-1)%this.mobs.length];
            if(ambusher.hp){
              if(ambusher.cast)this.endBossCast(ambusher);
              Object.assign(ambusher,{x:next.x,y:next.y,cooldown:1.2,specialIn:.8,
                dodgeLeft:0,windup:null,aimSpot:null,action:'ready'});
              this.emit('trial',ambusher.name+'在前方攔截',hero,next);
            }else this.emit('trial','烽火已點燃',hero,mark);
          }
        }
      }
      if(mode==='twins'||mode==='crown')t.score=this.mobs.filter(m=>!m.hp).length;
      if(t.score>=this.stage.goal){this.finish('won',this.stage.name+'試煉完成');return;}
      if(this.elapsed+1e-8>=this.stage.limit){this.finish('lost','試煉時間已到');return;}
      if(mode==='crown'){
        const last=this.mobs[t.crown];
        if(!last.hp||this.elapsed>=t.swapAt){
          if(!last.hp)hero.hp=Math.min(hero.maxHp,hero.hp+30);
          do{t.crown=(t.crown+1)%this.mobs.length;}while(!this.mobs[t.crown].hp);
          t.swapAt=this.elapsed+9;
        }
      }else for(const boss of this.mobs){
        if(boss.hp||this.elapsed<boss.returnAt)continue;
        Object.assign(boss,{hp:Math.ceil(boss.maxHp*(mode==='twins'?.4:1)),returnAt:null,
          cooldown:1,specialIn:2,windup:null,aimSpot:null,dodgeLeft:0,action:'march'});
        if(mode==='twins')t.score=0;
        this.emit('trial',boss.name+'重新入陣',boss,boss);
      }
    }

    spawnWave() {
      this.wave++;
      this.waveRest=null;
      if(this.stage.arcade){this.startArcade();return;}
      if(this.stage.trial){this.startTrial();return;}
      this.priority=null;
      const hero=this.units[this.captain],training=this.stage.training;
      const bossWave=this.stage.endless&&this.wave%10===0;
      const count=bossWave?1:this.stage.endless?Math.min(8,2+Math.floor((this.wave-1)/2)):this.stage.waveSizes?.[this.wave-1]??Math.min(10,this.wave+1);
      this.mobs=Array.from({length:count},(_,i)=>{
        const bow=training?this.stageIndex===8 && i===this.stage.waveSizes[this.wave-1]-1:i%2===1;
        const hp=training?this.stage.enemyHp-(bow?18:0):bow?110:160;
        const heading=hero.x>84?Math.PI:this.yaw,a=heading+(i-(this.stage.waveSizes?.[this.wave-1]||1)/2)*.4;
        return {id:i,x:training?clamp(hero.x+Math.cos(a)*(this.stageIndex===6?6:10),5,94):70+i%2*8,
          y:training?clamp(hero.y+Math.sin(a)*14,8,92):28+i*13,hp,maxHp:hp,bow,cooldown:1+i*.3,aimSpot:null,
          damage:training?this.stage.enemyDamage:undefined,speed:training?this.stage.enemySpeed:undefined,
          windupTime:training?this.stage.windup:undefined,flank:training?this.stageIndex===6?0:.5:undefined,
          action:'march',state:training?'陪練接近':'接近中',dodgeIn:training&&this.stageIndex!==8?999:1.8+i*.7,dodgeLeft:0};
      });
      if(this.stageIndex===5){this.mobs.forEach((m,i)=>{
        m.bow=this.wave===2?i>0:this.wave===3?i===1:m.bow;
        if(this.wave===3&&i===0){m.elite=true;m.hp=m.maxHp=216;m.damage=23;m.windupTime=1.05;}
        const a=this.yaw+(i-(this.mobs.length-1)/2)*.72,d=14+i%2*4;
        m.x=clamp(hero.x+Math.cos(a)*d,4,96);m.y=clamp(hero.y+Math.sin(a)*d*ASPECT,5,95);
      });}
      if(this.stage.endless){
        const w=this.wave,angle=this.yaw+(w%3-1)*.7;
        this.mobs.forEach((m,i)=>{
          const a=angle+(i-(this.mobs.length-1)/2)*.55;
          m.x=clamp(hero.x+Math.cos(a)*(10+i%3),4,96);m.y=clamp(hero.y+Math.sin(a)*(19+i%3),6,94);
          m.elite=w%3===0&&i===0;m.bow=w%3===2?i%3!==0:i%3===2;
          m.hp=m.maxHp=(m.bow?32:46)+w*8+(m.elite?55+w*3:0);
          m.damage=6+Math.floor(w*1.4)+(m.elite?6:0);m.speed=Math.min(4.4,1.95+w*.14);m.windupTime=Math.max(.4,.9-w*.023);
          if(bossWave){
            const bosses=Object.keys(BOSS_SKILLS),type=bosses[(w/10-1)%bosses.length];
            m.bossType=type;m.name=TYPES[type].name;m.elite=false;
            m.bow=['ranger','mage','warden','storm'].includes(type);
            m.hp=m.maxHp=Math.round(TYPES[type].hp*(1.6+w*.055));
            m.specialIn=1.8;m.state='首領迎戰';
          }
        });
      }
      if(training && hero.type==='ranger'){
        // Archer evolution trains range first, then tracking, then evasive movement.
        this.mobs.forEach((m,i)=>{
          const a=this.yaw+(i-(this.mobs.length-1)/2)*.48,d=this.stageIndex===6?11:this.stageIndex===7?13:10;
          m.x=clamp(hero.x+Math.cos(a)*d,5,94);m.y=clamp(hero.y+Math.sin(a)*d*ASPECT,5,95);
          if(this.stageIndex!==6){m.bow=true;m.flank=1;m.state='遊射陪練';}
        });
      }
      this.target=this.mobs[0];
    }

    deployArmies(){
      const lines=this.stage.plain?[{name:'北野',x:48,y:22},{name:'中原',x:50,y:52},{name:'南坡',x:48,y:81}]:BATTLE_LINES;
      const flags=lines.map(f=>({...f,control:0,owner:0}));
      this.battle={flags,alliedMorale:100,enemyMorale:100,maneuverAt:47,reserveAt:[38,32,28][this.stageIndex],
        reserve:8+4*this.stageIndex,reserveLane:[2,0,1][this.stageIndex],notice:'選隊伍，再點戰旗下令。旗數領先會削減敵方士氣。',noticeUntil:8};
      if(this.stage.plain){
        Object.assign(this.battle,{reserve:this.stage.reserve,reserveLane:this.stage.lane,
          reserveAt:this.stage.arrival,maneuverAt:Infinity,notice:'選一隊，再點平原上的任意位置部署。',nextPursuit:0});
      }
      if(this.stage.province)Object.assign(this.battle,{reserve:this.stage.reserve,reserveLane:this.stage.lane,
        reserveAt:this.stage.arrival,notice:this.stage.name+' · '+this.stage.objective+'，選擇部隊後點地圖下令。'});
      for(const [company,stats] of Object.entries(COMPANIES)){
        const lane={infantry:1,archers:0,scouts:2}[company];
        this.orders[company]={lane,goal:null};
        for(let i=0;i<stats.count;i++){
          const x=34-Math.floor(i/4)*1.25,y=flags[lane].y+(i%4-1.5)*2;
          this.troops.push({id:-4-this.troops.length,company,type:stats.type,name:stats.name,
            x,y,hp:stats.hp,maxHp:stats.hp,index:i,path:[],home:{x,y},nextAttack:i*.09,action:'ready'});
        }
      }
      this.units[0].x=33;this.units[0].y=55;
      const weights=this.stage.groups||[[8,12,6],[12,8,10],[10,14,12]][this.stageIndex];
      weights.forEach((n,lane)=>this.fieldEnemies(lane,n));
      // Keep the original army size and the delayed arrival of objective leaders.
      if(this.stage.objective!=='主將')this.promoteGeneral(this.mobs[weights[0]]);
    }

    promoteGeneral(m){
      const tier=this.stage.tier??this.stageIndex,objective=this.stage.objective==='主將';
      const hp=340+55*tier+(objective?120:0);
      Object.assign(m,{general:true,elite:true,type:'knight',bow:false,name:'赫嵐',hp,maxHp:hp,
        heading:Math.PI,state:'進軍',nextRush:this.elapsed+2,recoverUntil:0,rush:null,
        rushDamage:36+tier*4});
      this.battle.general=m;
      if(objective)this.battle.leader=m;
    }

    planRush(m,target){
      const gap=distance(m,target);
      if(!target.hp||gap>12||gap<.1)return null;
      const dx=(target.x-m.x)/gap,dy=(target.y-m.y)/gap;
      const length=Math.min(13,Math.max(6,gap+2));
      let reach=0;
      // Stop the preview and the actual dash on the same side of blocked terrain.
      for(let n=1;n<=Math.ceil(length/.2);n++){
        const d=Math.min(length,n*.2),x=m.x+dx*d,y=m.y+dy*d;
        if(x<2||x>97||y<4||y>96||!this.walkable(x,y,.85))break;
        reach=d;
      }
      if(reach<3||reach<gap)return null;
      const radius=1.5,sx=-dy/ASPECT*radius,sy=dx*ASPECT*radius;
      const end={x:m.x+dx*reach,y:m.y+dy*reach};
      return {x:m.x,y:m.y,dx,dy,end,reach,radius,travel:0,hit:new Set(),
        corners:[[m.x+sx,m.y+sy],[end.x+sx,end.y+sy],[end.x-sx,end.y-sy],[m.x-sx,m.y-sy]],
        launch:this.elapsed+1.35,speed:21};
    }

    inRushPath(r,u,start=r.travel,end=r.reach){
      const x=u.x-r.x,y=(u.y-r.y)/ASPECT,along=x*r.dx+y*r.dy/ASPECT;
      return along>=start && along<=end && Math.abs(y*r.dx-x*r.dy/ASPECT)<=r.radius;
    }

    advanceGeneral(m,allies,dt){
      if(this.elapsed<m.recoverUntil){m.action='ready';m.state='喘息';return;}
      if(!m.rush && !m.windup && !m.path.length && this.elapsed>=m.nextRush){
        // The hero takes priority. Otherwise threaten the nearest formation.
        let plan=this.planRush(m,allies[0]);
        if(!plan){
          let victim=null,best=144;
          for(const u of allies)if(u.hp&&distanceSquared(m,u)<=best){victim=u;best=distanceSquared(m,u);}
          if(victim)plan=this.planRush(m,victim);
        }
        m.nextRush=this.elapsed+.25;
        if(plan){
          m.rush=plan;m.heading=Math.atan2(plan.dy/ASPECT,plan.dx);
          this.emit('rushWarning','赫嵐蓄力 · 接招或離開紅色路線',m,plan.end);
        }
      }
      const r=m.rush;
      if(!r){
        this.fightInFormation(m,allies,GENERAL_STATS,dt);
        m.state=m.action==='march'?'進軍':m.hp<=m.maxHp/2?'激戰':'迎戰';
        return;
      }
      if(this.elapsed<r.launch){m.action='windup';m.state='蓄力';return;}
      m.action='charge';m.state='突進';
      const start=r.travel;
      r.travel=Math.min(r.reach,start+dt*r.speed);
      this.moveUnit(m,r.x+r.dx*r.travel,r.y+r.dy*r.travel);
      for(const u of allies){
        if(!u.hp||r.hit.has(u.id)||!this.inRushPath(r,u,start,r.travel))continue;
        r.hit.add(u.id);
        this.hurtUnit(u,m.rushDamage,m,'赤騎突進','melee',r);
      }
      if(r.travel>=r.reach){
        m.rush=null;m.action='ready';m.state='喘息';m.recoverUntil=this.elapsed+1.6;
        m.nextRush=this.elapsed+(m.hp<=m.maxHp/2?5:7.5);
      }
    }

    fieldEnemies(lane,count){
      const flag=this.battle.flags[lane];
      for(let i=0;i<count;i++){
        const bow=i%4===3,hp=(bow?64:88)+(this.stage.tier??this.stageIndex)*7;
        this.mobs.push({id:this.mobId++,lane,bow,hp,maxHp:hp,x:72+i%3,y:flag.y+(i%7-3)*2,
          home:{x:flag.x+1+(bow?3:0)+i%3,y:flag.y+(i%5-2)*1.8},
          action:'march',state:'爭奪戰旗',nextAttack:(i%6)*.17,path:[],type:bow?'ranger':'guard'});
      }
    }

    advanceSwarm(dt) {
      const hero=this.units[this.captain];
      for (const mob of this.mobs) {
        if (!mob.hp || !hero.hp) continue;
        const victim=[...this.units,...this.troops].filter(u=>u.hp).sort((a,b)=>distance(mob,a)-distance(mob,b))[0];
        const gap=distance(mob,victim);
        const range=mob.bow?11:3.2;
        mob.heading=Math.atan2((victim.y-mob.y)/ASPECT,victim.x-mob.x);
        mob.cooldown=Math.max(0,mob.cooldown-dt);
        if(mob.bossType && this.advanceBossSkill(mob,victim,dt))continue;
        if(this.enemyDodge(mob,victim,dt))continue;
        if(mob.windup) {
          mob.windup.left-=dt;mob.action='windup';mob.state=mob.bow?'拉弓瞄準':'舉劍蓄力';
          if(mob.windup.left<=0) {
            const spot=mob.aimSpot;mob.swing=this.elapsed;
            const victims=this.world?[...this.units,...this.troops].filter(u=>u.hp)
              .sort((a,b)=>distance(a,spot)-distance(b,spot)).slice(0,1):this.units;
            for(const u of victims)if(u.hp && distance(u,spot)<2.4)
              this.hurtUnit(u,mob.damage??(mob.bow?14:16),mob,mob.bow?'弓兵射擊':'盾兵揮砍',mob.bow?'arrow':'melee');
            mob.windup=null;mob.aimSpot=null;mob.cooldown=mob.bow?2.4:1.65;
            mob.action='attack';mob.state='攻擊後收勢';
          }
          continue;
        }
        if(mob.cooldown<.1 && gap<=range && this.lineOfSight(mob,victim)) {
          const windup=mob.windupTime??(mob.bow?.85:.65);
          this.beginIncoming(mob,victim,windup);
          mob.action='windup';mob.state=mob.bow?'拉弓瞄準':'舉劍蓄力';continue;
        }
        const recovery=this.elapsed-(mob.swing??-10)<.3;
        if(recovery){mob.action='recover';mob.state='攻擊後收勢';continue;}
        const advance=gap>range*.92?1:mob.bow && gap<7?-1:0;
        const flank=(mob.id%2?1:-1)*(mob.flank??(mob.bow?1.5:1.05));
        const goal=this.route(mob,victim),routed=distance(goal,victim)>.1;
        const speed=(mob.speed??(mob.bow?2.5:3.1))*(mob.slowUntil>this.elapsed?.5:1),a=routed?Math.atan2((goal.y-mob.y)/ASPECT,goal.x-mob.x):mob.heading;
        const forward=routed?1:advance,lateral=routed?0:flank;
        this.moveUnit(mob,mob.x+dt*(Math.cos(a)*forward*speed-Math.sin(a)*lateral),
          mob.y+ASPECT*dt*(Math.sin(a)*forward*speed+Math.cos(a)*lateral));
        mob.action=advance<0?'retreat':advance?'march':'strafe';
        mob.state=advance<0?'後撤拉距':advance?'繞側接近':'側步遊走';
      }
      if(!this.swarm)return;
      const nearest=this.mobs.filter(m=>m.hp).sort((a,b)=>distance(a,hero)-distance(b,hero))[0];
      const priority=this.mobs[this.priority];
      this.target=priority?.hp && distance(priority,hero)<=TYPES[hero.type].range ? priority : nearest || this.target;
    }

    advanceBossSkill(boss,hero,dt){
      const type=boss.bossType,skill=BOSS_SKILLS[type];
      if(!boss.cast){
        boss.specialIn=Math.max(0,boss.specialIn-dt);
        if(boss.specialIn || boss.windup || boss.dodgeLeft || distance(boss,hero)>skill.range ||
          type==='warden' && boss.hp>=boss.maxHp)return false;
        const mark=(x,y)=>({x:clamp(x,2,97),y:clamp(y,4,96),radius:skill.radius});
        const dx=Math.cos(boss.heading),dy=Math.sin(boss.heading);
        let spots=[mark(hero.x,hero.y)];
        if(type==='guard')spots=[mark(boss.x,boss.y)];
        if(type==='knight'||type==='spearman'){
          const reach=type==='knight'?Math.min(14,distance(boss,hero)+2):8;
          spots=Array.from({length:Math.ceil(reach)+1},(_,i)=>{
            const d=Math.min(i,reach);return mark(boss.x+dx*d,boss.y+dy*d*ASPECT);
          });
        }
        if(type==='storm')for(const [sx,sy] of [[1,0],[-1,0],[0,1],[0,-1]])
          spots.push(mark(hero.x+sx*4,hero.y+sy*4*ASPECT));
        if(type==='warden')spots=[];
        boss.cast={left:skill.windup,hitsLeft:skill.parry?.length??1,spots};
        this.refreshWarnings();
        boss.action='windup';boss.state=skill.name;
        return true;
      }
      boss.cast.left-=dt;
      if(boss.cast.left>0)return true;
      const spots=boss.cast.spots;
      if(type==='warden'){boss.hp=Math.min(boss.maxHp,boss.hp+Math.round(boss.maxHp*.12));this.emit('bossHeal',skill.name,boss,boss);}
      else{
        if(type==='knight'){
          const end=spots[spots.length-1];this.moveUnit(boss,end.x,end.y);
        }
        if(this.stage.trial==='seals'&&type==='storm'){
          for(const mark of this.trial.marks){
            if(mark.broken||!spots.some(s=>distance(mark,s)<=mark.radius))continue;
            mark.broken=true;this.trial.score++;
            this.emit('trial','雷印破除',hero,mark);
          }
        }
        if(spots.some(s=>distance(s,hero)<=s.radius))
          this.hurtUnit(hero,Math.round(boss.damage*(type==='ranger'?.85:1.45)),boss,skill.name,type==='ranger'?'arrow':'area',boss.cast);
        for(const s of spots)Object.assign(this.emit('bossImpact',skill.name,boss,s),{radius:s.radius,bossType:type});
      }
      if(boss.cast.hitsLeft>1){
        boss.cast={left:type==='mage'?.9:.7,hitsLeft:boss.cast.hitsLeft-1,
          spots:type==='ranger'?[{x:hero.x,y:hero.y,radius:skill.radius}]:spots};
        this.refreshWarnings();
      }else this.endBossCast(boss);
      return true;
    }

    refreshWarnings(){
      this.warnings=this.mobs.flatMap(m=>m.cast?.spots||[]);
    }

    endBossCast(boss){
      boss.cast=null;this.refreshWarnings();boss.specialIn=this.stage.trial==='seals'?4:5.5;boss.cooldown=1.1;
      boss.swing=this.elapsed;boss.action='recover';boss.state='收勢中';
    }

    chooseRunUpgrade(key){
      if(!this.upgradePending || !Object.hasOwn(this.runRanks,key))return false;
      this.runRanks[key]++;this.upgradePending=false;
      if(key==='vitality'){const u=this.units[this.captain];u.maxHp+=35;u.hp+=35;}
      return true;
    }

    start() {
      if (this.phase !== "ready") return false;
      if(this.stage.province&&!this.canEnterStage(this.stageIndex)){this.blockedStart='先佔領相連的領地。';return false;}
      if(!this.canEnterStage(this.stageIndex)){this.blockedStart=this.stageIndex===7?'先通關營地初試，學會主動技能。':this.stageIndex===8?'先完成主動技能演練，學會 專屬位移。':'目前角色需先完成三場技能訓練，才能出征。';return false;}
      // A march straight ahead should reach the bridge, clear of the riverbank.
      const facing=this.battle&&!this.stage.plain?this.battle.flags[1]:this.target;
      this.yaw=Math.atan2((facing.y-this.units[this.captain].y)/ASPECT,facing.x-this.units[this.captain].x);
      if(this.trial||this.arcade)this.yaw=0;
      this.phase = "running";
      this.units[this.captain].nextSkill=0;
      if(this.battle){this.record=new BattleRecord(this);this.record.capture(this);}
      for (const unit of this.units) unitAction(unit, "march", "行軍中");
      this.emit("launch", "角色已出發");
      return true;
    }

    select(id) {
      if (!Number.isInteger(id) || !this.units[id]) return false;
      this.selected = id;
      return true;
    }

    setType(id, type) {
      if (this.phase !== "ready" || !this.units[id] || !Object.hasOwn(TYPES, type) || !this.unlockedTypes.includes(type)) return false;
      const old = this.units[id];
      const next = makeUnit(id, type, this.stageIndex);
      this.units[id] = Object.assign(next, {heading: old.heading, skillDelay: old.skillDelay, order:old.order});
      this.chosenType=type;
      return true;
    }

    canOrder(id) {
      return (this.phase === "ready" || this.phase === "command") && this.units[id]?.hp > 0;
    }

    aim(id, x, y) {
      if (!this.canOrder(id) || !Number.isFinite(x) || !Number.isFinite(y)) return false;
      if(this.world)return this.orderCompany({x:clamp(x,3,96),y:clamp(y,5,95)});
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
      this.emit("aim", unit.name + "已轉向", unit, {x: tx, y: ty});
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
      if(this.orderHistory.length){
        const names=[...new Set(this.orderHistory.flatMap(o=>o.teams.map(t=>COMPANIES[t.key].name)))];
        this.record?.log(this.elapsed,names.join('、')+' 接令');
        this.record?.capture(this);
        this.orderHistory=[];
      }
      this.phase = "running";
      this.gathering=false;
      this.commandLeft = 0;
      this.commandIn = Infinity;
      this.emit("march", "繼續戰鬥");
      return true;
    }

    emit(kind, text, unit = null, target = null, amount = 0) {
      if(this.record && ['reinforcements','standard','maneuver','generalDown','won','lost'].includes(kind)){
        this.record.log(this.elapsed,text);
      }
      this.events.push({
        id: ++this.eventId, kind, text, t: this.elapsed, unitId: unit?.bow !== undefined ? null : unit?.id ?? null,
        x: unit?.x ?? this.target.x, y: unit?.y ?? this.target.y,
        tx: target?.x ?? this.target.x, ty: target?.y ?? this.target.y, amount
      });
      if (this.events.length > 80) this.events.shift();
      return this.events[this.events.length-1];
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
        if (this.phase !== "running" || this.upgradePending) return;
        const step = Math.min(left, 1 / 30, this.commandIn);
        left -= step;
        this.elapsed += step;
        this.commandIn -= step;
        if(this.stage.arcade==='ice'){this.advanceArcade(step);continue;}
        if(this.tapEvade){this.beginEvade(this.tapEvade);this.tapEvade=null;}
        if (this.swarm && this.mobs.length) this.advanceSwarm(step);
        if (this.duel) this.moveRival(step);
        for (const unit of this.units) {
          if (unit.hp<=0 || unit.id!==this.captain && this.target.hp<=0) continue;
          if(unit.id===this.captain) this.controlHero(unit,step);
          else this.advanceUnit(unit,step);
        }
        if(this.world){
          this.advanceBattle(step);
          if(this.phase!=='running')return;
          this.record?.capture(this);
        }else if(this.duel && this.target.hp>0)this.rivalAttack(step);
        if(this.parry&&!this.parryLive(this.parry))this.parry=null;
        if(this.arcade){this.advanceArcade(step);continue;}
        if(this.trial){this.advanceTrial();continue;}
        if (this.swarm && !this.target.hp) {
          const next=this.mobs.find(m=>m.hp);
          if (next) this.target=next;
          else if (this.wave<this.waveCount){
            if(this.stage.training||this.stage.endless){
              if(this.stage.endless&&this.waveRest==null){const t=this.chosenType;
                if(this.wave>this.waveBest[t]){this.waveBest[t]=this.wave;this.practiceRevision++;}
                const u=this.units[0];if(u.hp)u.hp=Math.min(u.maxHp,u.hp+Math.round(u.maxHp*.16));
                if(u.hp && this.wave%3===0){
                  this.upgradePending=true;this.waveRest=2.5;return;
                }
              }
              this.waveRest=(this.waveRest??2.5)-step;
              if(this.waveRest<=0)this.spawnWave();
            }else this.spawnWave();
          }
        }
        if (this.swarm && this.defeated>=this.swarmTotal && (!this.stage.requiredAction || this.lessonUsed[this.stage.requiredAction])) this.finish("won",this.stage.training?'訓練完成':'林道已肅清');
        else if (this.duel && this.target.hp <= 0) this.finish("won","對手認輸");
        else if (this.units[this.captain].hp<=0) this.finish("lost", "角色已撤退");
        else if (this.elapsed + 1e-8 >= this.stage.limit) this.finish("lost", this.duel ? "決鬥時限已到" : "遠征時限已到");
        else if (this.commandIn < 1e-8) {
          this.phase = "command";
          this.commandIn = 0;
          this.commandLeft = COMMAND_DURATION;
          this.commandCount++;
          this.emit("command", "指揮時機已到");
        }
      }
    }

    // Physical controls send edges. A tap still has a windup, holding only
    // draws the weapon, and a release commits exactly one strike.
    beginBasic(){
      const u=this.units[this.captain];
      if(this.phase!=='running'||this.paused||this.journey||this.watchArmy||this.parry||
        !u.hp||this.committed(u)||u.chargeLeft||u.draw)return;
      u.draw={age:0,power:0};
    }
    releaseBasic(){
      const u=this.units[this.captain];
      if(!u.draw)return;
      if(!this.paused&&this.phase==='running'&&!this.parry&&(u.nextAttack<=.18||u.draw.power>0))u.pendingPower=u.draw.power;
      u.draw=null;
    }
    cancelBasic(){
      const u=this.units[this.captain];
      u.draw=null;u.pendingPower=null;
    }
    controlHero(u,dt) {
      const k=this.input, t=TYPES[u.type];
      if(!this.parry)this.yaw+=(k.turn||0)*2.3*dt;
      u.heading=this.yaw;
      let f=k.forward||0, side=k.side||0;
      if(this.tapEvade){this.beginEvade(this.tapEvade);this.tapEvade=null;}
      u.evadeCooldown=Math.max(0,u.evadeCooldown-dt);
      u.staminaWait=Math.max(0,u.staminaWait-dt);
      if(!u.evade && !u.staminaWait)u.stamina=Math.min(100,u.stamina+22*dt);
      if(u.recovery){
        u.recovery.left-=dt;
        if(u.recovery.left<1e-8)u.recovery=null;
      }
      if(u.chargeLeft>0){
        u.chargeLeft=Math.max(0,u.chargeLeft-dt);
        if(!u.chargeLeft)this.startRecovery(u,'primary',SKILLS[u.type][0].recovery);
      }
      if(u.chargeLeft>0)f=Math.max(1,f);
      const pace=u.chargeLeft>0?(u.type==='knight'?1+1.8*Math.min(1,(2-u.chargeLeft)*1.8):1.85):
        this.marchSpeed(u)*this.actionSpeed(u);
      const stride=(FORMS[u.type]?.pace??(u.type==='knight'?6.3:4.5))*pace*dt/Math.max(1,Math.hypot(f,side));
      if(u.evade) {
        const e=u.evade,progress=e.age/e.total,speed=e.kind==='rootstep'?6:e.kind==='surge'?21:e.kind==='slide'?13*(1-progress*.6):e.kind==='gallop'?15*(1-progress*.3):e.kind==='backstep'?12:11;
        if(e.kind!=='blink')this.moveUnit(u,u.x+e.dx*speed*dt,u.y+e.dy*speed*dt*ASPECT);
        if(e.kind==='surge')for(const foe of this.enemies())if(foe.hp&&distance(u,foe)<2.8&&!e.struck.has(foe)&&this.lineOfSight(u,foe)){e.struck.add(foe);this.skillHit(u,foe,24,t.mobility.name);}
        e.age+=dt;e.left=Math.max(0,e.left-dt);
        if(e.left<1e-8){u.evade=null;this.startRecovery(u,'mobility',t.mobility.recovery);}
      }else this.moveUnit(u,u.x+stride*(f*Math.cos(this.yaw)-side*Math.sin(this.yaw)),
        u.y+ASPECT*stride*(f*Math.sin(this.yaw)+side*Math.cos(this.yaw)));
      u.nextAttack=Math.max(0,u.nextAttack-dt);
      u.nextSkill=Math.max(0,u.nextSkill-dt);
      for(const slot of ['secondary','ultimate'])u.auxCooldowns[slot]=Math.max(0,u.auxCooldowns[slot]-dt);
      if(u.shieldUntil<=this.elapsed)u.shield=0;
      if(u.draw){
        u.draw.age+=dt;
        const was=u.draw.power;
        u.draw.power=clamp(Math.min((u.draw.age-.16)/.84,1-u.nextAttack)+1e-8,0,1);
        if(!was&&u.draw.power)this.emit('draw','蓄力',u,u);
        if(was<1&&u.draw.power===1)this.emit('charged','蓄力完成',u,u);
      }
      const primary=k.skill||this.tapSkill,attack=(!k.manualBasic&&k.attack)||this.tapAttack||u.pendingPower!=null;
      const slot=this.tapAux||(primary?'primary':null);
      this.tapAttack=false;this.tapSkill=false;this.tapAux=null;
      // Keep one deliberate next action, never a whole chain of stale taps.
      if(!this.parry&&slot&&this.skillReady(u,slot)){this.cancelBasic();u.queuedAction=slot;}
      if(!this.parry&&attack&&!u.nextAttack&&!u.queuedAction&&!u.evade)u.queuedAction='basic';
      if(u.queuedAction&&!this.committed(u)){
        const next=u.queuedAction;u.queuedAction=null;
        if(next==='basic'){
          u.nextAttack=t.interval;
          const power=u.pendingPower??0;
          u.pendingPower=null;
          const [wind,duration]=ATTACK_TIMING[u.type];
          this.prepareStrike(u,next,wind,duration);
          // Continue the pose that was already drawn while the key was held.
          u.attackAnimation.age=power*wind*.78;
          u.attackAnimation.power=power;
          if(power>0)this.emit('release','蓄力出手',u,u).power=power;
        }else this.startSkill(u,next);
      }
      this.advanceHeroAttack(u,dt);
      this.advanceHeroSkills(u);
      unitAction(u,'commanding',u.evade?'位移中':u.chargeLeft?'衝鋒中':u.recovery?'收勢中':u.attackAnimation?'準備出手':'統領中');
    }

    beginIncoming(foe,victim,delay){
      const index=foe.swingIndex??((Number(foe.id)||0)+(this.swarm?this.wave-1:0));
      foe.swingIndex=(index+1)%3;
      foe.windup={left:delay,total:delay,victim,direction:foe.bow?'up':['left','right','up'][index%3]};
      foe.aimSpot={x:victim.x,y:victim.y};
    }

    // Only named boss skills have an impact token. A normal windup never qualifies.
    parryMark(foe){
      if(foe.general)return foe.rush;
      if(foe.bossType&&BOSS_SKILLS[foe.bossType].parry)return foe.cast;
      if(this.duel&&foe===this.target&&this.stage.skill)return foe.aimSpot;
      return null;
    }
    parryTime(foe){
      if(foe.rush){
        const r=foe.rush,hero=this.units[this.captain];
        const along=(hero.x-r.x)*r.dx+(hero.y-r.y)*r.dy/(ASPECT*ASPECT);
        return Math.max(0,r.launch-this.elapsed)+(along-r.travel)/r.speed;
      }
      return foe.cast?.left??foe.volleyIn;
    }
    parryLive({foe,mark}){
      return foe.hp>0&&this.parryMark(foe)===mark&&this.units[this.captain].hp>0;
    }
    incoming(){
      const hero=this.units[this.captain];
      if(this.phase!=='running'||this.paused||this.watchArmy||this.upgradePending||!hero.hp||
         hero.chargeLeft>0||this.committed(hero))return null;
      if(this.trial){
        let next=null;
        for(const boss of this.mobs){
          const hit=this.incomingSkill(boss,hero);
          if(hit&&(!next||hit.left<next.left))next=hit;
        }
        return next;
      }
      return this.incomingSkill(this.world?this.battle.general:this.target,hero);
    }
    incomingSkill(foe,hero){
      if(!foe?.hp)return null;
      const mark=this.parryMark(foe);
      if(!mark||mark.attempted)return null;
      const left=this.parryTime(foe);
      if(!(left>0))return null;
      if(foe.general){
        if(mark.hit.has(hero.id)||!this.inRushPath(mark,hero))return null;
        return {foe,mark,left,name:'赤騎突進',direction:'up'};
      }
      if(this.duel){
        if(distance(hero,mark)>3.4)return null;
        return {foe,mark,left,name:this.stage.skill,direction:'up'};
      }
      if(!mark.spots.some(s=>distance(s,hero)<=s.radius))return null;
      const skill=BOSS_SKILLS[foe.bossType];
      return {foe,mark,left,name:skill.name,direction:skill.parry[skill.parry.length-mark.hitsLeft]};
    }
    beginParry(){
      const p=this.incoming();
      if(!p)return false;
      p.mark.attempted=true;
      this.cancelBasic();
      this.parry={...p,window:.44,dx:0,dy:0};
      this.units[this.captain].queuedAction=null;
      this.parryResult=null;
      return true;
    }
    swipeParry(dx,dy){
      const p=this.parry;
      if(!p||p.ready||this.paused||this.phase!=='running'||!this.parryLive(p))return;
      p.dx+=dx;p.dy+=dy;
      if(Math.hypot(p.dx,p.dy)<26)return;
      const direction=Math.abs(p.dx)>Math.abs(p.dy)?(p.dx<0?'left':'right'):(p.dy<0?'up':'down');
      const left=this.parryTime(p.foe);
      if(direction!==p.direction||left>p.window){
        this.parryResult={text:direction!==p.direction?'方向錯誤':'接招太早',until:this.elapsed+.75};
        this.parry=null;
      }else{
        p.ready=true;p.perfect=left<=.14;
      }
    }

    committed(u){
      return !!(this.parry&&u===this.units[this.captain]||u.evade||u.recovery||u.attackAnimation&&!u.attackAnimation.struck);
    }

    actionSpeed(u){
      if(this.parry&&u===this.units[this.captain])return .15;
      if(u.recovery){
        // Plant the feet on contact, then ease smoothly back to full speed.
        const p=clamp((1-u.recovery.left/u.recovery.total-.32)/.68,0,1);
        return p*p*(3-2*p);
      }
      if(u.draw?.power)return .7;
      if(u.attackAnimation&&!u.attackAnimation.struck)return u.type==='ranger'?.65:.48;
      return 1;
    }

    startRecovery(u,slot,seconds){
      if(!u.recovery||u.recovery.left<seconds)u.recovery={slot,total:seconds,left:seconds};
    }


    prepareStrike(u,slot,hitAt,duration){
      u.attackAnimation={age:0,type:u.type,slot,hitAt,duration,struck:false};
      this.emit('prepare',u.name+'準備出手',u,u);
    }

    advanceHeroAttack(u,dt) {
      const a=u.attackAnimation;if(!a)return;
      a.age+=dt;
      if(!a.struck && a.age+1e-8>=a.hitAt) {
        a.struck=true;
        if(a.slot==='basic'||u.type==='ranger'&&a.slot!=='ultimate'||u.type==='spearman'&&a.slot==='primary'){
          u.shotAt=u.swing=this.elapsed;
          this.emit('swing',u.name+'出手',u,u);
        }
        if(a.slot==='basic'){
          const t=TYPES[a.type],focused=u.focusUntil>this.elapsed;
          const enemy=this.frontEnemies(u,t.range+1+(focused?4:0),a.type==='guard'?.72:.94)[0];
          if(enemy){if(this.swarm)this.target=enemy;this.hitTarget('attack',u,Math.round(this.basicDamage(a.type)*(focused?1.4:1)*(1+(a.power||0))),u.name+(a.power?'蓄力攻擊':'普通攻擊'),enemy);}
          if(a.type==='ranger')this.emit('arrowFlight','普攻',u,enemy||this.skillAim(u)).burstArrow=true;
          else if(FORMS[a.type])this.emit('spirit',t.name,u,enemy||this.skillAim(u));
          else if(!enemy&&['mage','warden','storm'].includes(a.type))this.emit('shot',u.name+'普通攻擊',u,this.skillAim(u));
        }else{
          this.recordSkillMotion(u,a.slot);
          u.skillSwing=this.elapsed;
          if(a.slot==='primary'){
            this.lessonUsed.primary=true;
            this.releasePrimary(u,a);
          }else this.releaseAux(u,a.slot);
        }
        // The first two shots re-arm the same action. Charging has its own
        // active movement and enters recovery when the charge actually ends.
        if(a.struck&&u.attackAnimation===a)this.startRecovery(u,a.slot,a.duration-a.hitAt);
      }
      if(a.age+1e-8>=a.duration)u.attackAnimation=null;
    }


    beginEvade(kind='ability') {
      const u=this.units[this.captain],ability=TYPES[u.type].mobility,cost=ability.cost;
      if(kind==='ability')kind=ability.kind;
      const canCancel=kind==='roll'&&u.attackAnimation&&!u.attackAnimation.struck&&u.attackAnimation.slot!=='ultimate';
      if(u.recovery||u.chargeLeft>0||this.upgradePending||this.committed(u)&&!canCancel)return false;
      if(!this.canUse(u.type,'mobility') || kind!==ability.kind || this.phase!=='running' || this.paused || !u.hp || u.evade || u.evadeCooldown>0 || u.stamina<cost)return false;
      const f=this.input.forward||0,side=this.input.side||0;
      const angle=this.yaw+(f||side?Math.atan2(side,f):kind==='backstep'?Math.PI:0),total=ability.duration;
      if(kind==='blink'){
        const from={x:u.x,y:u.y};let landing=from;
        for(let distance=.2;distance<=6.41;distance+=.2){
          const point={x:from.x+Math.cos(angle)*distance,y:from.y+Math.sin(angle)*distance*ASPECT};
          if(point.x<2 || point.x>97 || point.y<4 || point.y>96 || !this.walkable(point.x,point.y))break;
          landing=point;
        }
        if(Math.hypot(landing.x-from.x,(landing.y-from.y)/ASPECT)<.6){u.mobilityBlockedAt=this.elapsed;return false;}
        Object.assign(u,landing);u.blinkAt=this.elapsed;
        this.emit('blink',ability.name,from,landing);
      }
      if(kind==='rootstep'){u.shield=Math.max(u.shield||0,20);u.shieldUntil=Math.max(u.shieldUntil||0,this.elapsed+3);}
      u.evade={kind,struck:new Set(),total,left:total,age:0,dx:Math.cos(angle),dy:Math.sin(angle)};
      this.cancelBasic();
      this.lessonUsed.mobility=true;
      u.stamina-=cost;u.staminaWait=1;u.evadeCooldown=ability.cooldown*this.cdFactor(u.type,'mobility');u.chargeLeft=0;
      u.queuedAction=null;
      if(kind==='roll'){u.attackAnimation=null;u.burstShots=0;}
      this.emit('evade',ability.name,u,u);return true;
    }

    hurtUnit(u,amount,source,text,kind='area',impact=null) {
      const p=this.parry;
      if(p&&impact===p.mark&&u===this.units[this.captain]&&source===p.foe&&this.parryLive(p)){
        this.parry=null;
        const label=p.ready?(p.perfect?'完美接招':'格擋成功'):'錯過時機';
        this.parryResult={text:label,success:p.ready,direction:p.direction,until:this.elapsed+.75};
        if(p.ready){
          if(this.stage.trial==='mirror'){
            this.trial.score=Math.min(this.stage.goal,this.trial.score+(p.perfect?2:1));
            this.emit('trial',p.perfect?'蓄能 ＋2':'蓄能 ＋1',u,source);
          }
          this.emit('parry',label,source,u);
          return 0;
        }
      }
      const e=u.evade;
      const avoided=e && (e.kind==='roll' && e.age<.28 || e.kind==='backstep' && e.age<.15 || e.kind==='blink' && e.age<.12 || e.kind==='slide' && e.age<.5 && kind==='arrow');
      const absorbed=!avoided && u.shieldUntil>this.elapsed?Math.min(u.shield||0,amount):0;
      if(absorbed)u.shield-=absorbed;
      const damage=avoided?0:Math.min(u.hp,amount-absorbed);u.hp-=damage;
      this.emit('volley',avoided?'閃避成功':text,source,u,damage);
      if(damage&&this.stage.arcade==='bank'&&this.arcade.held){
        this.arcade.held--;this.arcade.stars.push({x:clamp(u.x-3*Math.cos(this.yaw),3,96),y:clamp(u.y-6*Math.sin(this.yaw),5,95)});
        this.arcadeNote('受傷掉落 1 枚星火');
      }
      if(damage){u.hurtAt=this.elapsed;if(u.id===this.captain)this.lastHurt=this.elapsed;}
      if(!u.hp)unitAction(u,'down','已退場');return damage;
    }

    enemyDodge(foe,victim,dt) {
      foe.dodgeIn=Math.max(0,(foe.dodgeIn??2)-dt);
      const hero=this.units[this.captain],gap=distance(foe,hero);
      const danger=hero.meteor && distance(foe,hero.meteor)<4.5 || hero.chargeLeft>0 && gap<8 ||
        hero.burstShots>0 && gap<21 || (hero.attackAnimation&&!hero.attackAnimation.struck || this.elapsed-(hero.swing??-10)<.25) && gap<7;
      if(!foe.dodgeLeft && !foe.dodgeIn && danger) {
        const a=Math.atan2((victim.y-foe.y)/ASPECT,victim.x-foe.x)+(foe.id%2?1:-1)*Math.PI/2;
        foe.dodgeDX=Math.cos(a);foe.dodgeDY=Math.sin(a);foe.dodgeLeft=.42;foe.dodgeIn=5.5;
        if(foe.aimSpot && Number.isFinite(foe.volleyIn))foe.volleyIn=Math.max(2,foe.volleyIn);
        foe.windup=null;foe.aimSpot=null;foe.cooldown=Math.max(foe.cooldown||0,.6);
      }
      if(foe.dodgeLeft>0) {
        const t=Math.min(dt,foe.dodgeLeft);foe.dodgeLeft=Math.max(0,foe.dodgeLeft-t);
        this.moveUnit(foe,foe.x+foe.dodgeDX*9*t,foe.y+foe.dodgeDY*9*t*ASPECT);
        foe.action='dodge';foe.state='側翻閃避';return true;
      }
      return false;
    }

    frontEnemies(u,reach,cosine=.94) {
      const candidates=this.stage.trial==='crown'?[this.mobs[this.trial.crown]]:this.enemies();
      return candidates.filter(m=>m.hp>0 && distance(u,m)<=reach &&
        Math.cos(Math.atan2((m.y-u.y)/ASPECT,m.x-u.x)-this.yaw)>cosine && this.lineOfSight(u,m)).sort((a,b)=>distance(u,a)-distance(u,b));
    }

    enemies(){return this.swarm||this.world?this.mobs:[this.target];}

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

    recordSkillMotion(u,slot){
      u.skillMotion={slot,start:this.elapsed,x:u.x,y:u.y,heading:this.yaw};
      (u.skillMotions??={})[slot]=u.skillMotion;
    }

    skillReady(u,slot){
      if(u.chargeLeft>0||!this.canUse(u.type,slot))return false;
      return slot==='primary'?!u.nextSkill:u.auxCooldowns[slot]===0;
    }

    heroSkill(u){return this.startSkill(u,'primary');}
    heroAux(u,slot){return slot!=='primary'&&this.startSkill(u,slot);}

    startSkill(u,slot){
      const skill=SKILLS[u.type].find(s=>s.slot===slot);
      if(!skill||!u.hp||this.phase!=='running'||this.paused||this.upgradePending||
         this.committed(u)||!this.skillReady(u,slot))return false;
      const cooldown=skill.cooldown*this.cdFactor(u.type,slot);
      if(slot==='primary')u.nextSkill=cooldown;
      else u.auxCooldowns[slot]=cooldown;
      this.prepareStrike(u,slot,skill.windup,skill.windup+skill.recovery);
      if(slot==='primary'&&u.type==='ranger')u.burstShots=3;
      if(slot==='primary'&&u.type==='mage'){
        // The reticle and falling-star effect keep the original target.
        u.meteor=this.skillAim(u);
        this.emit('cast',skill.name,u,u.meteor);
      }
      return true;
    }

    releaseForm(u,slot){
      const skill=SKILLS[u.type].find(s=>s.slot===slot);
      const {mode,reach,power,slow,drain,heal,allies,shield,focus,count}=skill.effect;
      const spot=mode==='burst'?this.skillAim(u):u;
      const radial=mode==='ring'||mode==='burst';
      const area=this.stage.trial==='crown'?[this.mobs[this.trial.crown]]:this.enemies();
      const targets=radial?area.filter(e=>e.hp&&distance(spot,e)<=reach&&this.lineOfSight(u,e)):
        mode?this.frontEnemies(u,reach,mode==='line'?.968:mode==='single'?.72:.58):[];
      const event=this.emit('technique',skill.name,u,spot);
      event.formSlot=slot;event.mode=mode;event.radius=reach;event.hits=[];
      const limit=count||(mode==='single'?1:targets.length);
      for(let i=0;i<limit&&targets.length;i++){
        const foe=targets[i%targets.length];
        if(slow)foe.slowUntil=Math.max(foe.slowUntil||0,this.elapsed+slow);
        this.skillHit(u,foe,power,skill.name);
        event.hits.push({x:foe.x,y:foe.y});
        if(count&&!foe.hp)targets.splice(targets.indexOf(foe),1);
        if(u.type==='tortoise'&&slot==='primary'&&foe.hp&&this.mobs.includes(foe)&&!foe.general&&!foe.bossType){
          const gap=distance(u,foe)||1;
          this.moveUnit(foe,foe.x+2*(foe.x-u.x)/gap,foe.y+2*(foe.y-u.y)/gap);
        }
      }
      const recovery=heal||(drain?drain*Math.min(5,event.hits.length):0);
      if(recovery){
        for(const ally of allies?[u,...this.troops]:[u]){
          if(ally.hp&&(ally===u||distance(ally,u)<=allies))ally.hp=Math.min(ally.maxHp,ally.hp+recovery);
        }
      }
      if(shield){u.shield=Math.max(u.shield||0,shield);u.shieldUntil=this.elapsed+7;}
      if(focus)u.focusUntil=this.elapsed+focus;
    }

    releasePrimary(u,a){
      if(FORMS[u.type])return this.releaseForm(u,'primary');
      const t=TYPES[u.type];
      if(u.type==='ranger'){
        const enemy=this.frontEnemies(u,t.range+4,.94)[0];
        if(enemy)this.skillHit(u,enemy,t.power/3);
        this.emit('arrowFlight',t.skill,u,enemy||this.skillAim(u)).burstArrow=true;
        if(--u.burstShots>0){
          a.age-=a.hitAt;a.hitAt=.24;a.duration=.24+SKILLS.ranger[0].recovery;a.struck=false;a.repeat=true;
        }
      }else if(u.type==='spearman'){
        for(const enemy of this.frontEnemies(u,t.range+3,.96))this.skillHit(u,enemy,t.power);
        u.auxAt=this.elapsed;this.emit('technique',t.skill,u,u);
      }else if(u.type==='warden'){
        for(const ally of [u,...this.troops])if(ally.hp&&distance(ally,u)<14)ally.hp=Math.min(ally.maxHp,ally.hp+42);
        u.shield=Math.max(u.shield||0,18);u.shieldUntil=Math.max(u.shieldUntil||0,this.elapsed+3);u.auxAt=this.elapsed;this.emit('technique',t.skill,u,u);
      }else if(u.type==='storm'){
        const first=this.frontEnemies(u,18,.85)[0];
        const chain=first?[first,...this.enemies().filter(e=>e!==first&&e.hp&&distance(e,first)<7&&this.lineOfSight(first,e)).slice(0,2)]:[];
        chain.forEach((e,i)=>this.skillHit(u,e,54-i*12));
        const cast=this.emit('cast',t.skill,u,first||this.skillAim(u));
        cast.chain=chain.map(e=>({x:e.x,y:e.y}));
      }else if(u.type==='guard'||u.type==='knight'){
        u.attackAnimation=null;u.chargeLeft=2;u.chargeHits=new Set();
        this.emit('skill',t.skill,u,u);
      }else{
        const spot=u.meteor;u.meteor=null;
        this.emit('meteor',t.skill,u,spot);
        for(const enemy of this.enemies())
          if(enemy.hp&&distance(enemy,spot)<=3.5&&this.lineOfSight(u,enemy))this.skillHit(u,enemy,t.power);
      }
    }

    releaseAux(u,slot){
      u.auxAt=this.elapsed;u.auxSlot=slot;
      if(FORMS[u.type])return this.releaseForm(u,slot);
      if(slot==='ultimate'){
        if(u.type==='ranger')u.focusUntil=this.elapsed+8;
        else {u.shield=u.type==='guard'?45:u.type==='knight'?60:u.type==='spearman'?40:38;u.shieldUntil=this.elapsed+7;}
      }else if(u.type==='ranger'){
        for(const enemy of this.frontEnemies(u,TYPES[u.type].range+2,.65))this.skillHit(u,enemy,32);
      }else{
        const targets=this.enemies().filter(e=>e.hp && distance(u,e)<(u.type==='guard'?4.6:u.type==='spearman'?7:6) && this.lineOfSight(u,e));
        for(const enemy of targets){
          if(['mage','warden','storm'].includes(u.type))enemy.slowUntil=this.elapsed+4;
          this.skillHit(u,enemy,u.type==='guard'?44:u.type==='knight'?38:u.type==='spearman'?36:24);
        }
      }
      this.emit('technique',SKILLS[u.type].find(s=>s.slot===slot).name,u,u);
    }


    awardPractice(amount){
      const type=this.units[this.captain].type,before=this.practiceXP[type];
      this.practiceXP[type]=Math.min(1000000,before+amount);this.practiceRevision++;
      const learned=SKILLS[type].filter(s=>s.slot!=='primary' && before<s.xp && this.learned(type,s.slot)).map(s=>({type,...s}));
      this.latestLearned.push(...learned);this.learnedThisBattle.push(...learned);
      this.emit('experience','練習經驗 +'+amount,this.units[this.captain]);
    }

    advanceHeroSkills(u) {
      const t=TYPES[u.type];
      if(u.chargeLeft>0)for(const enemy of this.frontEnemies(u,t.range+1,.72)) {
        if(u.chargeHits?.has(enemy))continue;
        u.chargeHits?.add(enemy);this.skillHit(u,enemy,t.power);
        if(u.type==='knight'&&enemy.hp&&!enemy.rush&&this.mobs.includes(enemy))this.moveUnit(enemy,enemy.x+2*Math.cos(this.yaw),enemy.y+2*ASPECT*Math.sin(this.yaw));
      }
    }

    skillHit(u,enemy,amount,name=TYPES[u.type].skill) {
      this.hitTarget('skill',u,amount,u.name+'釋放'+name,enemy);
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
      if (!unit.nextSkill && skillInReach && !regroup && !threat && this.learned(unit.type)) {
        if (unit.castWait === null) unit.castWait = unit.skillDelay;
        unit.castWait -= dt;
        if (unit.castWait <= 0) this.cast(unit, entry, gap,foe);
      }
      if (foe.hp <= 0) return;
      if (inReach) {
        unitAction(unit, "attack", "交鋒中");
        if (!unit.nextAttack) {
          this.hitTarget("attack", unit, entry.damage, unit.name + "命中敵軍",foe);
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
        if(remaining<.6){unitAction(unit,"waiting","駐守中");return;}
        goal=this.route(unit,goal);
        unit.heading=Math.atan2((goal.y-unit.y)/ASPECT,goal.x-unit.x);
      }
      const steer=this.world && Math.abs(unit.x-this.world.riverX(unit.y))<11?0:weave;
      const nextX = unit.x + Math.cos(unit.heading + steer) * stride;
      const nextY = unit.y + Math.sin(unit.heading + steer) * stride * ASPECT;
      // The map edge holds a lost unit in place until the player redirects it.
      const bounded = nextX < 3 || nextX > 95 || nextY < 6 || nextY > 94;
      if (bounded) {
        unitAction(unit, "waiting", "等待轉向");
        return;
      }
      this.moveUnit(unit,nextX,nextY);
      if (unit.chargeLeft > 0) unitAction(unit, "charge", "衝鋒中");
      else unitAction(unit, "march", "行軍中");
    }

    cast(unit, entry, gap,foe=this.target) {
      unit.nextSkill = entry.cooldown;
      unit.castWait = null;
      if (unit.type === "guard" && gap > entry.range + 1.5) {
        unit.chargeLeft = 2;
        this.emit("skill", unit.name + "發動" + entry.skill, unit, unit);
      } else {
        this.hitTarget("skill", unit, entry.power, unit.name + "釋放" + entry.skill,foe);
        // Timing a skill into a warning interrupts the castle's next volley.
        if (foe.aimSpot || foe===this.castle && foe.volleyIn < 1.4) {
          foe.volleyIn = this.stage.volleyInterval;foe.windup=null;foe.aimSpot=null;
          if(foe===this.castle)this.warnings=[];
          this.emit("interrupt","成功打斷",unit,foe);
        }
      }
    }

    hitTarget(kind, unit, amount, text, target=this.target) {
      if(this.world && target===this.castle)return;
      if(this.stage.trial==='crown'&&target!==this.mobs[this.trial.crown])return;
      if(target.general && unit.company && this.elapsed>=target.recoverUntil)amount=Math.round(amount*.65);
      if(this.stage.endless && unit===this.units[this.captain] && this.runRanks.power){
        amount=Math.round(amount*(1+this.runRanks.power*(kind==='skill'?.25:.12)));
      }
      const dealt = Math.min(target.hp, amount);
      target.hp -= dealt;
      if(dealt&&this.record){
        const totals=this.record.totals[unit.company||'hero'];
        totals.damage+=dealt;
        if(!target.hp)totals.defeated++;
      }
      if(dealt && target.general && !target.hp){
        target.rush=null;
        this.emit('generalDown','赤騎將赫嵐已撤退',unit,target);
      }
      if(dealt && target.cast && (!target.hp || target.bossType==='warden'))this.endBossCast(target);
      if(dealt && !target.hp && this.runRanks.recovery && unit.hp)
        unit.hp=Math.min(unit.maxHp,unit.hp+5*this.runRanks.recovery);
      if(target.post&&dealt&&!target.hp){this.emit('breach','碉堡失守，投石停止',unit,target);}

      if(kind==='attack')unit.swing=this.elapsed;
      if(dealt)target.hurtAt=this.elapsed;
      if(dealt && unit.id===this.captain)unit.lastHit=this.elapsed;
      if(this.swarm && dealt && !target.hp)this.defeated++;
      if(this.trial&&dealt&&!target.hp){
        target.returnAt=this.elapsed+(this.stage.trial==='twins'?12:5);
        target.aimSpot=target.windup=null;
      }
      if(!this.trial && !this.arcade && dealt && !target.hp && target!==this.castle && !target.practiceAwarded && (!this.world||unit===this.units[this.captain])){
        target.practiceAwarded=true;this.awardPractice(target===this.target && this.duel?30:10);
      }
      const event=this.emit(kind,text,unit,target,dealt);
      if(dealt>0){event.impact=target===this.castle||target.post?'stone':unit.type==='mage'?'arcane':target.bow?'leather':'metal';event.defeated=!target.hp;}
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
          const stride=dt*(foe.slowUntil>this.elapsed?.5:1);
          this.moveUnit(foe,foe.x+stride*(Math.cos(a)*forward-Math.sin(a)*side),foe.y+stride*ASPECT*(Math.sin(a)*forward+Math.cos(a)*side));
          foe.action=forward<0?'retreat':'strafe';foe.state=forward<0?'後撤拉距':'側步遊走';
        }else {foe.action='windup';foe.state='拉弓瞄準';}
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
        foe.state=foe.aimSpot ? "星落蓄力" : "換位倒計時 "+Math.ceil(foe.warpIn)+" 秒";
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
        this.hurtUnit(u,this.stage.volleyDamage,foe,this.stage.skill+'命中',this.stage.portrait==='hunter'?'arrow':'area',foe.aimSpot);hit=true;
      }
      if(!hit)this.emit("volley","成功閃避",null,foe.aimSpot);
      foe.aimSpot=null;
      foe.volleyIn=this.stage.volleyInterval;
      foe.swing=this.elapsed;foe.action='attack';
    }

    openOrders(){
      if(!this.world||this.phase!=='running')return false;
      if(!this.troops.some(u=>u.hp&&u.company===this.company)){
        const survivor=this.troops.find(u=>u.hp);
        if(survivor)this.selectCompany(survivor.company);
      }
      this.paused=false;this.watchArmy=false;this.phase='command';this.commandLeft=Infinity;return true;
    }
    // Only orders issued during the current pause can be undone. Restore the
    // exact remaining waypoints, including a partly completed crossing.
    rememberOrder(company,keys=[company]){
      if(this.phase!=='command')return;
      const {notice,noticeUntil}=this.battle;
      const teams=keys.map(key=>({key,order:{...this.orders[key]}}));
      const troops=this.troops.filter(u=>keys.includes(u.company)&&u.hp)
        .map(u=>({u,home:u.home,path:u.path.slice()}));
      this.orderHistory.push({company,teams,troops,notice,noticeUntil});
      if(this.orderHistory.length>32)this.orderHistory.shift();
    }
    undoOrder(){
      if(this.phase!=='command'||!this.orderHistory.length)return false;
      const {company,teams,troops,notice,noticeUntil}=this.orderHistory.pop();
      for(const {key,order} of teams)this.orders[key]=order;
      for(const {u,home,path} of troops){u.home=home;u.path=path;}
      Object.assign(this.battle,{notice,noticeUntil});
      this.selectCompany(company);
      return true;
    }
    gatherAt(goal,lane){
      if(this.phase!=='command'||!this.battle||!Number.isFinite(goal.x)||!Number.isFinite(goal.y)||
         goal.x<2||goal.x>97||goal.y<4||goal.y>96||!this.walkable(goal.x,goal.y))return false;
      const troops=this.troops.filter(u=>u.hp);
      if(!troops.length)return false;
      const teams=[...new Set(troops.map(u=>u.company))];
      const routes=this.gatherRoutes(goal);
      this.rememberOrder(this.company,teams);
      for(const key of teams){
        const order=this.orders[key];
        if(this.battle.flags[lane])order.lane=lane;
        order.goal={x:goal.x,y:goal.y};order.escort=false;order.gather=true;
      }
      // Form six ranks around the marker. Keep every slot on the same
      // accessible patch of ground as the marker, even at a river's edge.
      for(const u of troops){
        const position={infantry:0,archers:24,scouts:16}[u.company]+u.index;
        const slot={x:clamp(goal.x+(2.5-Math.floor(position/6))*.98,2,97),y:clamp(goal.y+(position%6-2.5)*1.65,4,96)};
        u.home=routes.clear(goal,slot)?slot:{...goal};
        u.path=routes.path(u,u.home);
      }
      this.selectCompany(this.company);
      this.gathering=false;
      this.battle.notice='全軍集結 · '+troops.length+' 人接令';
      this.battle.noticeUntil=this.elapsed+4;
      return true;
    }
    // Share one reverse search across all three companies. Only build it
    // when a river or a wall obstructs a soldier's direct approach.
    gatherRoutes(goal){
      const clear=(a,b)=>{
        if(this.stage.plain)return true;
        const d=distance(a,b),n=Math.ceil(d*(d<1.2?5:20));
        for(let i=1;i<=n;i++)if(!this.walkable(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
        return true;
      };
      let next;
      const build=()=>{
        next=new Map();
        const queue=[goal];
        for(let i=0;i<queue.length;i++){
          const p=queue[i],cx=Math.round(p.x),cy=Math.round(p.y);
          for(let x=cx-1;x<=cx+1;x++)for(let y=cy-1;y<=cy+1;y++){
            const key=x*100+y;
            if(next.has(key)||!this.walkable(x,y)||!clear(p,{x,y}))continue;
            const node={x,y,next:p};
            next.set(key,node);queue.push(node);
          }
        }
      };
      const path=(u,home)=>{
        if(clear(u,home))return [{...home}];
        if(!next)build();
        let p=next.get(Math.round(u.x)*100+Math.round(u.y));
        if(!p){
          for(const node of next.values())if(distance(node,u)<1.6&&clear(u,node)){p=node;break;}
        }
        const route=[];
        let from=u;
        while(p){
          if(p.next&&!clear(from,p.next)){from={x:p.x,y:p.y};route.push(from);}
          p=p.next;
        }
        if(!clear(from,home))route.push({...goal});
        route.push({...home});
        return route;
      };
      return {clear,path};
    }
    selectCompany(company){
      this.company=company;this.line=this.orders[company].lane;this.soldierGoal=this.orders[company].goal;
    }
    orderLane(lane){
      if(!this.world||!this.battle.flags[lane]||this.line===lane)return;
      const order=this.orders[this.company];
      if(order.goal)return this.orderCompany(order.goal,this.company,order.escort,lane);
      this.rememberOrder(this.company);
      order.lane=this.line=lane;
    }
    toggleEscort(){
      if(!this.battle || !this.troops.some(u=>u.hp&&u.company===this.company))return;
      const order=this.orders[this.company],hero=this.units[this.captain];
      this.orderCompany(hero,this.company,!order.escort);
      this.battle.notice=COMPANIES[this.company].name+(order.escort?'開始跟隨英雄':'將在此集結');
      this.battle.noticeUntil=this.elapsed+3;
    }
    orderCompany(goal,company=this.company,escort=false,lane=this.orders[company]?.lane){
      if(!this.world || !this.battle.flags[lane] || !this.walkable(goal.x,goal.y) ||
         !this.troops.some(u=>u.company===company&&u.hp))return false;
      const order=this.orders[company];
      this.rememberOrder(company);
      delete order.gather;
      order.lane=lane;
      if(company===this.company)this.line=lane;
      order.goal={x:goal.x,y:goal.y};order.escort=escort;
      if(company===this.company)this.soldierGoal=order.goal;
      const y=[23,55,82][order.lane],bank=this.world.riverX(y);
      for(const u of this.troops.filter(u=>u.hp && u.company===company)){
        const side=Math.sign(u.x-this.world.riverX(u.y)),other=Math.sign(goal.x-this.world.riverX(goal.y));
        const crossingY=y+(u.index%4-1.5)*1.15;
        const farBank=bank+other*9;
        if(this.stage.plain||side===other)u.path=[];
        else if(u.path.at(-1)?.x!==farBank || u.path.at(-1)?.y!==crossingY){
          const crossing=Math.abs(u.y-y)<3 && Math.abs(u.x-bank)<8;
          u.path=crossing?[]:[{x:bank+side*9,y:crossingY}];
          u.path.push({x:farBank,y:crossingY});
        }
        const x=clamp(goal.x-Math.floor(u.index/4)*1.1,3,96),fy=clamp(goal.y+(u.index%4-1.5)*1.8,4,96);
        u.home=this.walkable(x,fy)?{x,y:fy}:{...order.goal};
      }
      return true;
    }
    fightInFormation(u,foes,stats,dt){
      u.nextAttack=Math.max(0,u.nextAttack-dt);
      if(u.windup){
        u.windup.left-=dt;u.action='windup';
        if(u.windup.left<=0){
          const victim=u.windup.victim;
          if(victim.hp && distance(victim,u.aimSpot)<2.5 && this.lineOfSight(u,victim)){
            this.hurtUnit(victim,stats.damage,u,u.bow?'遊弓射擊':'步兵交鋒',u.bow?'arrow':'melee');
          }
          u.swing=this.elapsed;u.action='attack';u.windup=null;u.aimSpot=null;
        }
        return;
      }
      let goal=u.path[0],victim=null,nearest=Infinity;
      if(!goal && distance(u,u.home)<14){
        for(const foe of foes){
          if(!foe.hp)continue;
          const gap=distanceSquared(u,foe);
          if(gap<nearest && (gap<=stats.range*stats.range || (gap<144 && distanceSquared(foe,u.home)<144))){
            nearest=gap;victim=foe;
          }
        }
        goal=victim||u.home;
      }
      goal=goal||u.home;
      if(victim && nearest<=stats.range*stats.range && this.lineOfSight(u,victim)){
        u.action='attack';
        if(!u.nextAttack){
          u.nextAttack=stats.interval;
          if(u.company){
            u.swing=this.elapsed;
            const rally=distance(u,this.units[this.captain])<9;
            this.hitTarget('attack',u,stats.damage+(rally?4:0),u.name+'攻擊',victim);
          }else{
            const delay=u.bow?.6:.4;
            this.beginIncoming(u,victim,delay);
            u.action='windup';
          }
        }
        return;
      }
      const d=distance(u,goal);
      // A loose waypoint tolerance cuts corners on narrow bridges.
      const gathering=u.path.length&&this.orders[u.company]?.gather;
      const moving=d>(gathering?.001:.35);
      u.action=moving?'march':'ready';
      if(moving){
        const f=Math.min(1,dt*stats.speed*this.marchSpeed(u)*(u.slowUntil>this.elapsed?.5:1)/d);
        u.heading=Math.atan2((goal.y-u.y)/ASPECT,goal.x-u.x);
        this.moveUnit(u,u.x+(goal.x-u.x)*f,u.y+(goal.y-u.y)*f);
      }
      if(u.path.length && distance(u,goal)<(gathering?.001:.45))u.path.shift();
    }

    advanceBattle(dt){
      const b=this.battle,hero=this.units[this.captain];
      for(const [company,order] of Object.entries(this.orders)){
        if(order.escort && distance(order.goal,hero)>2.5)this.orderCompany(hero,company,true);
      }
      if(b.reserve && this.elapsed>=b.reserveAt){
        const lane=b.reserveLane;
        this.fieldEnemies(lane,b.reserve);b.reserve=0;
        if(this.stage.objective==='主將')this.promoteGeneral(this.mobs.at(-1));
        b.notice=b.flags[lane].name+'出現敵方援軍';b.noticeUntil=this.elapsed+6;
        this.emit('reinforcements',b.notice,null,b.flags[lane]);
      }
      const troops=this.troops.filter(u=>u.hp),enemies=this.mobs.filter(m=>m.hp),allies=[hero,...troops];
      if(this.stage.plain && this.elapsed>=b.nextPursuit){
        b.nextPursuit=this.elapsed+.6;
        for(const foe of enemies){
          let nearest=hero,gap=distanceSquared(foe,hero);
          for(const ally of troops){
            const d=distanceSquared(foe,ally);
            if(d<gap){nearest=ally;gap=d;}
          }
          foe.home={x:nearest.x,y:nearest.y};
        }
      }
      if(this.elapsed>=b.maneuverAt){
        b.maneuverAt=this.elapsed+18;
        const source=b.flags.findIndex((f,i)=>f.owner<0 && !allies.some(u=>distance(u,f)<12) &&
          enemies.filter(m=>!m.general&&m.lane===i&&distance(m,f)<11).length>=7);
        const next=b.flags.filter(f=>f.owner>=0).sort((a,c)=>c.control-a.control)[0];
        if(source>=0 && next){
          const detachment=enemies.filter(m=>!m.general&&m.lane===source&&distance(m,b.flags[source])<11).slice(0,4);
          detachment.forEach((m,i)=>{
            m.lane=b.flags.indexOf(next);m.home={x:next.x+2+i*.6,y:next.y+i-2};
            m.path=[{x:70+i*.6,y:m.y},{x:70+i*.6,y:m.home.y}];
          });
          b.notice='敵軍正從'+b.flags[source].name+'轉向'+next.name;b.noticeUntil=this.elapsed+5;
          this.emit('maneuver',b.notice,null,next);
        }
      }
      for(const u of troops)this.fightInFormation(u,enemies,COMPANIES[u.company],dt);
      for(const m of enemies)if(m.hp){
        if(m.general){this.advanceGeneral(m,allies,dt);continue;}
        const stats=m.bow?COMPANIES.archers:COMPANIES.infantry;
        this.fightInFormation(m,allies,stats,dt);
      }
      if(this.stage.plain){
        if(!hero.hp || !troops.some(u=>u.hp))this.finish('lost',hero.hp?'所有部隊已撤退':'統領已撤退');
        else if(b.leader && !b.leader.hp)this.finish('won','敵方主將撤退');
        else if(!b.reserve&&!enemies.some(m=>m.hp))this.finish('won','平原已肅清');
        else if(this.stage.objective==='堅守'&&this.elapsed+1e-8>=this.stage.limit)this.finish('won','援軍抵達，堅守成功');
        return;
      }
      let advantage=0;
      for(const flag of b.flags){
        const presence=group=>group.reduce((n,u)=>n+Number(u.hp>0&&distance(u,flag)<8),0);
        const ours=presence(allies),theirs=presence(enemies),lead=ours-theirs;
        if(Math.max(ours,theirs)>=3 && lead){
          flag.control=clamp(flag.control+Math.sign(lead)*Math.min(14,3+Math.abs(lead))*dt,-100,100);
          const owner=flag.control>=100?1:flag.control<=-100?-1:flag.owner*flag.control<=0?0:flag.owner;
          if(owner!==flag.owner){
            flag.owner=owner;b.notice=flag.name+(owner===1?'升起我方戰旗':owner===-1?'被敵軍佔領':'重新進入爭奪');
            b.noticeUntil=this.elapsed+4;this.emit('standard',b.notice,null,flag);
          }
        }
        advantage+=flag.owner;
      }
      if(advantage>0)b.enemyMorale=Math.max(0,b.enemyMorale-advantage*dt*1.35);
      if(advantage<0)b.alliedMorale=Math.max(0,b.alliedMorale+advantage*dt*1.35);
      if(!hero.hp || !troops.some(u=>u.hp) || !b.alliedMorale)this.finish('lost',!hero.hp?'統領撤離戰場':!b.alliedMorale?'遠征軍士氣耗盡':'遠征軍各隊已撤離');
      else if(!b.enemyMorale || (!b.reserve&&!enemies.some(m=>m.hp)))this.finish('won','敵軍退離戰場');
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
      const radius=unit.type==='knight'?.85:.48;
      for(let i=0;i<steps;i++) {
        const nx=unit.x+dx,ny=unit.y+dy;
        if(this.walkable(nx,ny,radius)){unit.x=nx;unit.y=ny;continue;}
        if(this.walkable(unit.x,ny,radius))unit.y=ny;
        if(this.walkable(nx,unit.y,radius))unit.x=nx;
      }
    }

    solidParts() {
      return this.gateOpenLeft>0 || !this.castle.hp?this.openWalls:this.closedWalls;
    }

    walkable(x,y,r=.48) {
      if(this.world && !this.stage.plain && !this.world.walkable(x,y))return false;
      return !this.solidParts().some(b=>x>b.x-r && x<b.x+b.w+r && y>b.y-r*ASPECT && y<b.y+b.d+r*ASPECT);
    }

    lineOfSight(a,b) {
      if(!this.fortification || b===this.castle || b.post)return true;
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
      this.parry=null;
      if(phase==='won'){
        const type=this.units[this.captain].type;
        if((this.trial||this.arcade)&&!this.completedStages.includes(this.stageIndex))this.awardPractice(30);
        const pending=SKILLS[type].slice(1).filter(s=>!this.learned(type,s.slot));
        if(this.stageIndex===6 && this.practiceXP[type]>=30 && !this.primaryUnlockedTypes.includes(type)){
          this.primaryUnlockedTypes.push(type);this.learnedThisBattle.push({key:'右鍵',name:TYPES[type].skill});
        }
        if(this.stageIndex===7 && !this.mobilityUnlockedTypes.includes(type)){this.mobilityUnlockedTypes.push(type);this.learnedThisBattle.push({key:'Shift',name:TYPES[type].mobility.name});}
        if(this.stageIndex===8 && !this.trainedTypes.includes(type))this.trainedTypes.push(type);
        this.learnedThisBattle.push(...pending.filter(s=>this.learned(type,s.slot)));
        this.earnedMemory=JOURNAL.includes(this.stageIndex)&&!this.completedStages.includes(this.stageIndex);
        const before=this.unlockedTypes;
        if(!this.completedStages.includes(this.stageIndex))this.completedStages.push(this.stageIndex);
        this.completedStages.sort((a,b)=>a-b);
        this.newUnlocks=this.unlockedTypes.filter(type=>!before.includes(type));
      }
      this.phase = phase;
      this.watchArmy=false;
      this.paused = false;
      this.commandLeft = 0;
      this.emit(phase, text);
      this.record?.capture(this,true);
    }
  }

  globalThis.MarchGame = MarchGame;
})();
