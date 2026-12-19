// The pendant opens between battles. Keep its page separate from the
// campaign bookmark so a trip home never advances either eastern route.
const Crossing=(()=>{
  const pages=[
    ['現代　／　修配廠　凌晨 02:17','工牌背面',
      '白班的人叫你「夜班那個」。換了三次領班，還沒人記住你的名字。今夜，打卡機吞了你的工牌，吐出來時，背面多了一道濕漉漉的魚尾。',
      '你從領口摸出外公留下的青魚護符。隔著機器的轟鳴，你聽見有人敲船舷。三長，兩短。',
      '第一次聽見這聲音，你才十三歲。','握住護符'],
    ['嵐川　／　十二年前的渡口','多添一雙筷子',
      '那年，你在外公的遺物裡找到護符。兩枚銅魚一合，樓梯間的門便通往一條陌生的河。你跌進水裡，是個七歲的小姑娘把竹竿遞給你。',
      '「娘，今晚多添一雙筷子。」她叫阿禾。後來這雙筷子在她家擱了十二年，她也喊了你十二年的哥。',
      '她畫第一盞青魚燈時，照著護符描，唯獨漏了一片鱗。','翻過銅魚'],
    ['兩界　／　今夜','兩個地方的鑰匙',
      '銅魚相合便過河，分開便回家。這些年，你在嵐川跟老兵學劍，從替村民押船到領軍守渡。回到現代，還是得趕末班車去上夜班。',
      '你試過把嵐川的碎銀帶回來，也曾把廠裡做的鋼刀帶過去。兩邊都能留下的，還有掌心磨出的繭。',
      '這回，門縫底下滲進了冰水。你推開門，嵐川下起了第一場雪。','踏入嵐川']
  ];
  // A pair of copper fish in a jade ring, suspended above the two shorelines.
  const pendant=`<svg class="rift-pendant" viewBox="0 0 240 340" aria-hidden="true">
    <defs>
      <linearGradient id="rift-brass" x2=".8" y2="1"><stop stop-color="#fff5bb"/><stop offset=".24" stop-color="#c4934b"/><stop offset=".55" stop-color="#ffe8a0"/><stop offset="1" stop-color="#936439"/></linearGradient>
      <radialGradient id="rift-jade" cx=".35" cy=".28" r=".75"><stop stop-color="#6ed4b4"/><stop offset=".44" stop-color="#157873"/><stop offset=".88" stop-color="#073b43"/><stop offset="1" stop-color="#42b5a3"/></radialGradient>
      <g id="rift-fish">
        <path d="M66 183 Q67 121 130 126 Q160 129 165 152 Q184 150 189 132 Q194 158 179 167 Q187 177 184 197 Q174 178 158 174 Q138 190 116 171 Q94 156 66 183Z" fill="url(#rift-brass)" stroke="#643e24" stroke-width="2"/>
        <path d="M100 133Q89 152 108 163 M120 135q11 8 0 15 M133 138q10 8 0 15 M144 144q9 7 0 14" stroke="#996331" fill="none" stroke-width="2"/>
        <circle cx="87" cy="153" r="4" fill="#103837"/>
      </g>
    </defs>
    <path d="M82 -20L120 87L162 -20 M120 235V302" fill="none" stroke="#682d22" stroke-width="8"/>
    <path d="M82 -20L120 87L162 -20 M120 235V302" fill="none" stroke="#eb8554" stroke-width="4" stroke-dasharray="3 3"/>
    <path d="M120 262L136 280L120 298L104 280Z" fill="url(#rift-brass)"/>
    <path d="M120 293L106 337L120 329L134 337Z" fill="#b14b32"/>
    <circle cx="120" cy="89" r="14" fill="none" stroke="url(#rift-brass)" stroke-width="7"/>
    <circle cx="120" cy="180" r="83" fill="url(#rift-jade)" stroke="url(#rift-brass)" stroke-width="8"/>
    <circle cx="120" cy="180" r="75" fill="none" stroke="#c4ffde" stroke-dasharray="1 5" stroke-width="3"/>
    <use href="#rift-fish"/><use href="#rift-fish" transform="rotate(180 120 180)"/>
  </svg>`;
  function skyline(){
    const towers=[88,132,81,186,148,65,112,159,92,139,74,128];
    return '<svg class="rift-city" viewBox="0 0 360 245" preserveAspectRatio="none" aria-hidden="true">'+
      '<circle cx="275" cy="47" r="23" fill="#fae7bc"/>'+
      towers.map((h,i)=>{
        let lights='';
        for(let j=0;j<h/11-1;j++)for(let k=0;k<3;k++){
          const n=(j*31+k*11+i*23+j*i)%17;
          if(n<10)lights+='<rect x="'+(i*30+6+k*8)+'" y="'+(229-h+j*10)+'" width="4" height="5" fill="'+(n<3?'#ffc68e':'#64bace')+'"/>';
        }
        return '<path d="M'+i*30+' 224v-'+h+'h31v'+h+'Z" fill="'+(i%2?'#122435':'#193248')+'"/>'+lights;
      }).join('')+'<path d="M0 224h360v21H0Z" fill="#0c1e2a"/><path d="M0 226h360" stroke="#ebbd86" stroke-width="2"/></svg>';
  }
  const city=skyline();
  function create(game,story,ui){
    const gear=MarchGame.relics,state=game.crossing;
    let fromStory=false,modern=false,selected=game.chosenType,reading=-1,replay=false;
    const button=(key,label,major=false,disabled=false)=>'<button data-cross="'+key+'" class="'+(major?'rift-major':'rift-link')+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
    function show(body,night){
      ui.show('<div class="rift '+(night?'rift-night':'rift-day')+'"><aside>'+(night?city:'')+pendant+
        '<b>'+(night?'現代　·　河西市':'異界　·　嵐川')+'</b></aside><section>'+body+'</section></div>','crossing');
      document.getElementById('dialog').scrollTop=0;
    }
    function page(){
      const [place,title,a,b,c,next]=pages[reading];
      show('<small>穿越序章　0'+(reading+1)+' / 03　 ·　'+place+'</small><h2 id="dialog-title">'+title+'</h2>'+
        '<div class="rift-prose"><p>'+a+'</p><p>'+b+'</p><p>'+c+'</p></div><footer>'+
        button('skip',replay?'返回護符':'略過序章')+(reading?button('prev','上一頁'):'')+
        button('next',replay&&reading===2?'返回護符':next,true)+'</footer>',reading!==1);
    }
    function epilogue(){
      modern=true;
      show('<small>現代後記　／　河西修配廠　清晨 06:12</small><h2 id="dialog-title">今天誰接班</h2>'+
        '<div class="rift-prose"><p>'+letter()+'</p>'+
        '<p>交班前，你看見新來的臨時工蹲在門邊，一身雨水。領班喊他「喂」。你走過去，問他叫甚麼名字。</p>'+
        '<p>「阿榮。」他把工牌翻過來，背面是一條他女兒畫的小魚。「那你呢？」</p>'+
        '<p>你在這間廠做了六年。這是頭一回，有人等你把自己的名字說完。</p></div>'+
        '<footer>'+button('workshop','進入工坊')+button('back','返回嵐川',true)+'</footer>',true);
    }
    function letter(){
      const s=story.state;
      if(s.ending==='pact')return '你把空了的將印匣改成飯盒。工友問起盒蓋上的七個手印，你說，那是合夥人的簽名。';
      if(s.ending==='seal')return '你把老秦等了三天的公文攤在影印機上。一張新渡票從機器裡滑出來，背面是阿禾補完的那片魚鱗。';
      if(s.seen.includes(27))return '薑糖在夜班的口袋裡化了。你去便利店買了兩包，一包自己吃，一包留給阿禾。';
      if(s.seen.includes(4))return '廠裡的舊城圖也畫錯了河道。這一回，你在拆遷線旁用紅筆圈出了每一戶人家。';
      if(s.seen.includes(2))return '你在工單背面試著寫了十遍「歸」。沒有一個魚尾，能像阿禾寫的那樣翹起來。';
      if(s.ferry==='aid')return '你把廠裡的急救箱掛到門邊。往後不管誰趕船，都能伸手就拿到。';
      if(s.ferry==='writ')return '門衛替你留了通行證。你想起北灘那三船人，原來一張紙真能放人回家。';
      return '換班鐘響了。你把沾著河泥的工牌翻過來，刻下了自己的第一把劍的名字。';
    }
    function hub(note=''){
      reading=-1;
      const t=selected,item=gear[t],equipped=game.modernWeapon(t),owned=state.owned.includes(t);
      const unlocked=game.unlockedTypes.includes(t),current=game.chosenType===t;
      const silver=game.silver.length;
      const tabs=Object.entries(gear).map(([k,v])=>'<button data-cross="pick-'+k+'" aria-pressed="'+(k===t)+'">'+v.style+
        '<small>'+(game.unlockedTypes.includes(k)?game.modernWeapon(k)?'已裝備':k===game.chosenType?'出戰中':'已習得':'待拜師')+'</small></button>').join('');
      const price=owned?(equipped?'換回古兵':'裝備現代兵器'):'委製並裝備 · '+item.cost+' 點';
      const action=!unlocked?ui.unlock(t):modern?
        (owned||game.credit>=item.cost?button('forge',price):'尚差 '+(item.cost-game.credit)+' 點'):
        current?(game.trainingComplete(t)?'已出師 · 出戰中':button('train','入營習武')):button('learn','改用此武藝');
      const detail=modern?item.name+' · 普攻 +'+item.bonus: item.teacher+'傳授 · '+MarchGame.types[t].skill;
      const sub=modern?(owned?equipped?'已裝備':'已收藏':'工坊報價　'+item.cost+' 點'):
        'Lv.'+game.level(t)+'　'+(equipped?equipped.name:'嵐川兵器')+' · 普攻 '+game.basicDamage(t);
      const info=modern?letter():'七門武藝共用一枚護符。結識師父後可改用其招式，回營完成三場訓練，分別累積各門功夫。';
      const tip=modern?'每 1 兩銀可換 3 點。委製後自動裝備，返程時帶回嵐川。':'主線每關首次勝利得 1 兩銀。回現代可兌成工坊額度，初始有 3 點。';
      show('<small>青魚護符　／　'+(modern?'現代 · 夜班工坊':'嵐川 · 武藝傳承')+'</small>'+
        '<h2 id="dialog-title">'+(modern?'河西修配廠':'渡口行營')+'</h2>'+
        '<p class="rift-note">'+info+'</p><div class="rift-ledger"><b>碎銀　'+silver+' 兩</b><b>工坊　'+game.credit+' 點</b>'+
        (modern?button('exchange','兌換全部',false,!silver):button('replay','重讀序章'))+'</div>'+
        '<div class="rift-tabs">'+tabs+'</div><div class="rift-item"><div><strong>'+detail+'</strong><small>'+sub+'</small></div><div>'+action+'</div></div>'+
        '<p class="rift-tip" role="status">'+(note||tip)+'</p><footer>'+
        (modern?(story.state.ending?button('coda','現代後記'):''):button('back',fromStory?'繼續劇情':'返回主畫面'))+
        button('travel',modern?'攜兵返回嵐川　›':silver?'攜銀回現代　›':'前往現代　›',true)+'</footer>',modern);
    }
    function open(inStory,coda=false){
      fromStory=inStory;modern=false;selected=game.chosenType;reading=-1;
      if(coda&&story.state.ending)return epilogue();
      hub();
    }
    function start(){
      if(state.intro===3)return story.resume();
      fromStory=true;reading=state.intro;replay=false;
      page();
    }
    function click(key){
      if(reading>=0){
        if(key==='next')reading++;
        else if(key==='skip')reading=3;
        else if(key==='prev'&&reading)reading--;
        else return;
        if(!replay){state.intro=reading;ui.save();}
        if(reading<3)return page();
        reading=-1;
        return replay?hub():story.resume();
      }
      if(key==='back')return fromStory?story.resume():ui.close();
      if(key==='coda'&&story.state.ending)return epilogue();
      if(key==='workshop')return hub();
      if(key==='train'&&!modern&&!game.trainingComplete(game.chosenType))return ui.train();
      if(key==='replay'){replay=true;reading=0;return page();}
      if(key.startsWith('pick-')&&Object.hasOwn(gear,key.slice(5))){
        selected=key.slice(5);return hub();
      }
      if(key==='travel'){
        modern=!modern;
        return hub(modern?'已抵達現代。每 1 兩銀可兌換 3 點，委製後自動裝備。':
          '已返回嵐川。出戰武藝為'+gear[game.chosenType].style+'，攜帶'+(game.modernWeapon(game.chosenType)?.name||'嵐川兵器')+'。');
      }
      let note;
      if(modern&&key==='exchange'){
        const points=game.exchangeSilver();
        note='兌換 '+points/3+' 兩碎銀，工坊額度增加 '+points+' 點。';
      }else if(modern&&key==='forge'&&game.changeWeapon(selected)){
        note=game.modernWeapon(selected)?'已裝備'+gear[selected].name+'。返回嵐川後使用'+gear[selected].style+'即可帶上戰場。':'已換回嵐川兵器。工坊會為你保管這件兵器。';
      }else if(!modern&&key==='learn'&&game.unlockedTypes.includes(selected)){
        ui.choose(selected);
        note='已改用'+gear[selected].style+'。'+(game.trainingComplete(selected)?'此門武藝已完成訓練。':'按「入營習武」開始訓練，保留主線書籤。');
      }else return;
      ui.save();hub(note);
    }
    return {start,open,click};
  }
  return {create};
})();
