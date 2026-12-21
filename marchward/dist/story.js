// The journal follows existing stage IDs. North and south findings stand alone
// so either approach to the capital can be played first.
const MarchStory=(()=>{
  const order=[...MarchGame.campaign,...MarchGame.provinces.map(p=>p.id)];
  const cast={
    you:['江溯','遠征統領 · 阿禾的哥哥'],sister:['阿禾','青魚號領航員'],
    helm:['赫嵐','曜石王城 · 赤騎將'],king:['嵐川王','王庭來令'],
    spear:['石九','邊境槍兵','spearman'],warden:['青苔','苔林守望者','warden'],
    horse:['洛川','遊騎騎士','knight'],hunter:['晚弦','逐風獵手','ranger'],
    mage:['司辰','星鏡術士','mage'],storm:['鳴夏','鳴雷使','storm'],
    ferryman:['老秦','灰石渡船夫'],clerk:['小滿','金穗原糧吏']
  };
  // Each scene has a setting followed by a short exchange.
  const scenes={
    6:['青魚歸來','你選中的英雄睜開雙眼。統領江溯的記憶裡，嵐川正落著初雪。十七艘冬糧船失蹤後的第八天，營門外漂來一盞青魚燈。',
      [['you','這條魚少一片鱗。阿禾七歲那年畫的，還說等我回家再補上。'],['spear','統領，燈肚裡有張紙。只剩半張了。這字你認得嗎？']],
      '燈上的青魚跟修配廠那尾投影一樣，左鰭下都缺了一片鱗。江溯撥開燈芯，薄紙上只剩兩行小字。',
      [['sister','哥，別信沉船的消息。數一數，岸上還亮著幾盞燈？'],['you','東境七站，往年入夜就亮。今晚，連離我們最近的那一盞也黑了。']]],
    7:['空白的軍令','王庭送來一卷東境圖。七座燈站旁，各留了一格蓋印的空白。',
      [['king','封河前拿下東境七地。找到糧船，把領航員帶回來受審。'],['you','阿禾還沒回來，罪名倒比她先到了。']],
      '營地演練結束，石九從王令的封蠟下挑出一截藍線。',
      [['spear','封蠟裡有兩層線。這道命令，被人拆過。'],['you','把線留著。等見到送信的人，我要親自問他。']]],
    8:['第三十七雙靴','雨水灌進新兵的靴子。石九把三十六雙靴子倒扣在長凳上，另留了一雙放在火邊。',
      [['spear','河對岸的孩子都拿蘆葦當槍。真要過河，先學會在泥裡把腳拔出來。'],['you','火邊那雙是誰的？']],
      '最後一場演練結束，石九背起長槍，站到隊尾。',
      [['spear','我的。原本打算明早就回鄉。可我娘也在青魚號上，替你妹妹煮飯。'],['you','那就一起走。等找到她們，你去洗碗。']]],
    0:['渡船只剩一班','石津邊軍封了灰石渡。河灘擠滿了等藥的病人，王庭的驛使則抱著七地通行文書。',
      [['ferryman','等潮水一退，今晚只夠渡一班。你搶下這面旗，誰先上船就得你說了算。'],['you','先把兩岸的戰旗拿下。別讓船再空跑一趟。']],
      '石津簽了通商約。老秦把跳板搭上岸，左邊是藥車，右邊是急著趕路的驛使。',
      [['ferryman','兩邊都說自己等不得。統領，你來點名。']]],
    1:['松枝上的線','霧松軍的援軍沿北灘而來。一名守望者背著藥簍，站在兩軍之間。',
      [['warden','你們的王說，是我們熄了燈。他有沒有告訴你，最後一個來添燈油的人是誰？'],['you','等兩邊收起旗，我就到林子裡聽你說。']],
      '守望者交出山道圖。圖上縫路的藍線，和王令封蠟裡那截一模一樣。',
      [['warden','我拆了你的軍令，想看看你們給阿禾定了甚麼罪。去年冬天，是她帶著我兒子一站站添燈油。這回她又救了整村的人。'],['you','救了整村的人？船艙裡還裝得下這麼多人？']]],
    2:['馬背上的渡簿','冠嶺聯軍把渡簿鎖進了騎兵的鞍箱。三條河道上，只有中橋仍有馬蹄聲。',
      [['horse','你若能讓三支隊伍平安過河，我就信你有本事把人帶回去。'],['you','那你把鞍箱留好。我要看原簿。']],
      '聯軍退去。洛川卸下馬鞍，讓江溯親手翻到最後一頁。',
      [['horse','十七艘船，出港時吃水深，進東境時更深。沿路多載了四百一十二人。'],['you','最後這行字我認得。阿禾每次寫「歸」，都把末筆拖得像條魚尾。'],['horse','我替你牽馬。去問問林子裡那位獵手，她見過上船的人。']]],
    3:['沒有箭頭的箭','一支鈍箭釘在江溯腳邊。逐風獵手從樹上跳下來，腰間掛著一串小木牌。',
      [['hunter','軍隊留在林外。你一個人來，贏了我，木牌就給你。'],['you','給我看一眼就夠了。這些名字，渡簿上都有。']],
      '晚弦把木牌一張張攤開。每一張背面，都刻著同一個日期。',
      [['hunter','那一夜，河水淹過屋頂。阿禾讓我們把人送上糧船。上岸時，她要我收好這些牌。'],['you','為甚麼？'],['hunter','因為王庭的簿子上，這些村子早就沒人了。我帶你去看那張圖。']]],
    4:['星鏡背面','星鏡城邦的術士把兩張羊皮紙疊在一起。星光一照，河面上浮出第二條岸線。',
      [['mage','王庭的圖每年抄一次。河卻在三年前改了道。想帶走底圖，先過我的星陣。'],['you','你每次換位，腳下都亮起一座村子。原來你在教我認路。']],
      '司辰翻轉星鏡。鏡面掠過一道青光，英雄殿的星盤在你眼前展開。兩岸地名逐一重合，只有七座燈站的位置從未改過。',
      [['mage','依舊圖，四百一十二人住在河底。依新圖，他們住在王庭劃給遠征軍的糧田上。'],['you','我們開疆拓土，頭一筆就把他們的家抹掉了。'],['mage','帶我同行。我可以在王城當眾重畫一次。']]],
    5:['打雷的人','九名巡兵守著林道的信塔。有人在塔頂敲銅盆，三長兩短。你在修配廠聽過這個節奏。原來終端第一次開機時，播的就是這段記憶。',
      [['storm','聽見了嗎？這是青魚號的回港號。底下那九個人一天砸我三回銅盆，怕你聽見。'],['you','你繼續敲。我來清路。']],
      '鳴夏從塔頂放下一條繩，繩尾纏著阿禾的第二封信。',
      [['sister','是我請七站一起熄燈的。水漲得太快，得讓每條船都回頭救人。如今十七艘船都進了王城內港。赫嵐肯開城救人，卻不肯放糧。我留下來陪他算這筆帳。'],['storm','北路藏著舊約，南路留著糧帳。兩樣都帶去，才有人肯開口。']]],
    22:['蘆花下的石碑','蘆灣渡的燈座被淤泥埋了大半。老秦認出那是他祖父曾經守過的渡口。',
      [['ferryman','昔日船夫過關，只消喊出對岸守燈人的名字。如今喊破喉嚨，也得等王印。'],['you','拿下渡口，請你帶我去燈座下面看看。']],
      '北路第一盞燈亮了。碑上刻著七個手印，大小不同，最小的只有半個巴掌。',
      [['ferryman','那是當年替渡船解纜的小孩。立約那天，他也分到一票。']]],
    23:['穀袋上的補丁','金穗原的糧倉門口，空麻袋堆得比人還高。一個小糧吏拿著剪子，正逐個剪下袋角。',
      [['clerk','他們要燒舊袋。我得留下這些補丁，才知道誰家交過糧。'],['you','到驛道旁等我。等守軍退了，我們一起數。']],
      '小滿點亮金穗原的燈。燈火下，金色補丁拼成了十七條長紋。每條都對應一艘糧船。',
      [['clerk','嵐川只付了半船錢，另半船是沿河七地寄存的種糧。明春要下地的。']]],
    24:['等一盞燈的工夫','蒼杉林裡，守燈人正把泡透的舊約一頁頁揭開。遠處的馬蹄聲越來越近。',
      [['warden','不能催。紙一撕開，那幾個字就永遠黏在背面了。'],['you','你慢慢揭。等援軍抵達之前，林口交給我。']],
      '守望者捧著烘乾的舊約，指尖沾滿松脂。',
      [['warden','看清了。七地共掌燈鑰。遇上水患，最後一盞燈要等最後一艘船靠岸才能點。'],['you','難怪阿禾要我數燈。只要有一盞沒亮，渡船就得繼續找人。']]],
    25:['水裡的帳房','雙泉澤的糧吏坐在沒膝的水裡，頭上頂著一冊帳簿。赤騎將赫嵐領著援兵趕來。',
      [['helm','簿子可以給你。先讓我看看，等大路沒了，你敢不敢跟士兵一起下水。'],['you','小滿，把帳舉穩。']],
      '赫嵐勒馬退上草坡，朝小滿點了點頭。',
      [['clerk','十七艘糧船的封條全在這裡。赫嵐怕開了第一袋，明年七地就得拿最後一袋種糧過冬。'],['you','今年要吃飯，明年也得有田種。把兩筆都記上。']]],
    26:['半枚銅鑰','白脊關兩座石塔之間，赫嵐把半枚銅鑰掛在馬鞍上。那道斷口光滑得像一面鏡子。',
      [['helm','你的王要我交出七地。我的王要我焚掉舊約。兩道命令，我都還沒答應。'],['you','那就讓白脊關的人看清楚，今天誰能帶走這把鑰匙。']],
      '赫嵐解下銅鑰，連著手套一起拋了過來。',
      [['helm','北岸保管這一半，南岸保管另一半。誰想獨自開門，都得先學會求人。']]],
    27:['退潮以後','潮汐口最後一塊泥灘露出水面。一條青色小艇擱在上頭，船底朝天。',
      [['sister','若你找到這條小艇，別急著把它翻過來。摸一摸龍骨底下，我們小時候藏糖的地方。'],['you','字是新刻的。她知道我會來。']],
      '潮池裡的旗換了顏色。江溯從龍骨下摸出南岸的半枚銅鑰，還有一小塊薑糖。包糖的紙上畫著一條缺了鱗的青魚。',
      [['sister','哥，小時候偷吃了你的糖。這塊還你。到了王城，記得從水門進來。']]],
    28:['第七盞燈','南北兩軍在曜石王城外會師。兩枚銅鑰嚴絲合縫。城牆下，赫嵐最後一次牽馬擋在江溯面前。',
      [['helm','我若開門，城裡的人便成了降民。你若退兵，嵐川就要挨餓。統領，這一仗打完，誰來守燈？'],['you','我會進城。我要聽聽那四百一十二個人的答案。']],
      '赤騎退去，水門開了。阿禾把最後一名乘客扶上岸。第七盞燈亮了。石九還沒喊出那聲「娘」，懷裡就多了一摞要洗的碗。',
      [['you','王庭要你回去受審。'],['sister','好啊，四百一十二個證人都在這兒。他們願意借出一半種糧。條件只有一個，明春得有人把糧送回來。哥，你要把燈鑰交給誰？']]]
  };
  const endings={
    seal:['一印七燈','王庭讀完渡簿，撤了對阿禾的指控。江溯在借糧契上蓋了王印。七地納入嵐川，王庫為來年的種糧作保。赫嵐交了佩劍，留下來做第一任巡河官。',
      '春汛來時，還糧的船準時到了。老秦卻在岸邊等了三天，等一張准他渡河看孫女的公文。我拿起筆，把第一道新令寫給了他。'],
    pact:['七岸同盟','江溯把銅鑰重新分成兩半，請七地各推一人按印。嵐川取得商路，七地保留自己的燈站。王庭撤了阿禾的罪名，收回了江溯的將印。',
      '開春，七艘小船各載著一份還糧，先後進港。最後一艘晚了九天。我和阿禾坐在渡口補船，抬頭一看，老秦正帶著孫女來接班。']
  };
  const ferry={
    aid:['讓藥車先渡','藥送到霧松那晚，我兒子的燒退了。驛使卻耽擱了一天，關上沒收到停戰的文書。'],
    writ:['讓驛使先渡','通行文書先到了，北灘放過了三船難民。我背著藥簍走了一夜，才趕上替兒子換藥。']
  };
  const lantern=`<svg class="ink-lamp" viewBox="0 0 220 310" aria-hidden="true">
    <defs>
      <radialGradient id="lamp-core"><stop stop-color="#fffad2"/><stop offset=".52" stop-color="#ffd584"/><stop offset="1" stop-color="#c46831"/></radialGradient>
      <linearGradient id="lamp-rim"><stop stop-color="#5a3825"/><stop offset=".32" stop-color="#bf8d46"/><stop offset=".6" stop-color="#e1ae61"/><stop offset="1" stop-color="#553c2b"/></linearGradient>
    </defs>
    <g fill="none" stroke="#eac77a" stroke-width="3"><path d="M75 73Q76 18 110 18T145 73"/><path d="M110 0V30"/></g>
    <path d="M42 100L80 70H140L178 100L168 202L133 228H87L52 202Z" fill="url(#lamp-core)" stroke="#ffdc8a" stroke-width="4"/>
    <g fill="none" stroke="#965229" opacity=".58"><path d="M96 72Q55 100 85 222M124 72Q165 100 135 222" stroke-width="3"/>
      <path d="M43 104Q110 82 177 104M49 195Q110 210 171 195M45 115Q110 95 175 115M50 184Q110 198 170 184"/></g>
    <g fill="url(#lamp-rim)" stroke="#f1ca7a"><path d="M33 95L74 65H146L187 95Q110 72 33 95ZM73 56H147V66H73Z"/>
      <path d="M51 201Q110 219 169 201L134 231H86ZM83 232H137V241H83Z"/></g>
    <g fill="#20595a"><path d="M69 162Q82 127 129 135L153 116L146 144L160 162L129 152Q107 178 69 162Z"/>
      <path d="M93 133L106 120L124 133M106 165L129 170L120 158"/></g>
    <circle cx="84" cy="153" r="3" fill="#ffefbc"/>
    <path d="M99 142Q109 146 103 154M111 140Q121 144 116 153M122 140Q130 143 126 148" stroke="#ffdf91" stroke-width="2" fill="none"/>
    <path d="M110 241V265M101 304L110 266L119 304M110 268V302" fill="none" stroke="#ba5838" stroke-width="5"/>
    <path d="M110 242L99 255L110 268L121 255Z" fill="#d4ae55"/>
  </svg>`;
  function create(game,stored,ui){
    const cleared=id=>game.completedStages.includes(id);
    const valid=id=>Number.isInteger(id)&&order.includes(id);
    const state={
      id:valid(stored?.id)?stored.id:6,
      page:['before','after','ending'].includes(stored?.page)?stored.page:'before',
      ferry:Object.hasOwn(ferry,stored?.ferry)?stored.ferry:null,
      ending:Object.hasOwn(endings,stored?.ending)?stored.ending:null,
      seen:order.filter(id=>cleared(id)&&Array.isArray(stored?.seen)&&stored.seen.includes(id))
    };
    const number=id=>String(order.indexOf(id)+1).padStart(2,'0');
    const stage=id=>MarchGame.stages[id];
    const action=(key,label,major=false)=>'<button data-story="'+key+'" class="'+(major?'ink-major':'ink-link')+'">'+label+'</button>';
    function show(html){
      ui.show(html,'story');
      document.getElementById('dialog').scrollTop=0;
    }
    function contents(){
      const groups=[['序章 · 雪夜來信',[6,7,8]],['第一卷 · 北境三旗',[0,1,2]],['第二卷 · 渡簿上的人',[3,4,5]],
        ['北路 · 燈約',[22,24,26]],['南路 · 種糧',[23,25,27]],['終章 · 兩軍會師',[28]]];
      const list=groups.map(([name,ids])=>'<section><h3>'+name+'</h3>'+ids.map(id=>{
        const done=cleared(id),open=done||game.canEnterStage(id);
        return '<button data-story="read-'+id+'" '+(open?'':'disabled')+'><i>'+number(id)+'</i>'+
          (open?scenes[id][0]:stage(id).name)+'<small>'+(done?'重讀':open?'戰前':'未解鎖')+'</small></button>';
      }).join('')+'</section>').join('');
      show('<div class="ink-index"><small>行軍手記　／　劇情戰役</small><h2 id="dialog-title">第七盞燈</h2>'+
        '<div class="ink-chapters">'+list+'</div><footer>'+action('resume','回到書籤',true)+
        (state.ending&&cleared(28)?action('ending','重溫結局'):'')+'</footer></div>');
    }
    function nextIds(id){
      if(id===28)return [];
      if(id<5||id>=6&&id<=8)return [order[order.indexOf(id)+1]];
      const routes=[[22,24,26],[23,25,27]];
      if(id===5)return [22,23];
      if(id<26)return [id+2];
      const other=routes[id===26?1:0];
      const next=other.find(i=>!state.seen.includes(i));
      if(next!=null)return [next];
      return game.canEnterStage(28)?[28]:[22,23].filter(i=>!cleared(i+4));
    }
    function scene(id,page='before'){
      if(!valid(id))return;
      if(!cleared(id))page='before';
      if(page==='ending'&&(!state.ending||id!==28))page='after';
      const after=page!=='before',last=page==='ending',s=stage(id);
      state.id=id;state.page=page;
      if(after&&!state.seen.includes(id))state.seen.push(id);
      ui.save();
      const entry=scenes[id];
      let name=entry[0],setting=entry[after?3:1],lines=entry[after?4:2].slice();
      // A duel can be replayed with the original opponent as the player's hero.
      if(!after&&((id===3&&game.chosenType==='ranger')||(id===4&&game.chosenType==='mage'))){
        setting+=' 星盤映出兩個'+MarchGame.memories[game.chosenType].hero+'。你操控其中一位，另一位會照著當年的招式迎戰。';
      }
      if(id===1&&!after&&state.ferry)lines[0]=['warden',ferry[state.ferry][1]];
      if(id===24&&after&&state.ferry==='aid')setting+='她身後，那個在霧松退了燒的孩子正踮起腳，替母親掌燈。';
      if(id===27&&after&&state.ferry==='writ')setting+='替江溯撐船的三戶人家，正是當日靠通行文書渡過北灘的難民。';
      if(last){
        const ending=endings[state.ending];
        name=ending[0];setting=ending[1];
        lines=[['you',ending[2]],['sister','青魚燈的鱗，還差一片。筆拿來，這一回我們一起畫。'],['you','我畫到一半，筆尖碰上她的。我們把那片鱗畫成了一扇小小的水門。']];
      }
      const buttons=[action('index','章節'),last?action('coda','現代後記'):action('home','英雄殿')];
      const goals=[];
      if(after&&!last&&game.stageIndex===id&&game.phase==='won'){
        const rewards=ui.rewards();
        if(rewards.length)goals.push('本戰收穫 · '+rewards.join('、'));
      }
      if(!after){
        if(cleared(id))buttons.push(action('after','讀戰後'));
        if(game.canEnterStage(id))buttons.push(action('deploy','出戰 · '+s.name,true));
        else {
          goals.push(ui.access(id));
          if(id===7||id===8){
            const training=game.canEnterStage(7)&&id===8?7:6;
            buttons.push(action('read-'+training,'補訓 · '+stage(training).name,true));
          }
        }
        if(game.canEnterStage(id))goals.push(ui.goal(id));
        const memory=game.memory(game.chosenType);
        goals.push('操控英雄 · '+MarchGame.types[game.chosenType].name+' '+MarchGame.memories[game.chosenType].hero+(memory?'（'+memory.name+' · 普攻 +'+memory.bonus+'）':''));
      }else if(last){
        buttons.push(action('after','重選燈鑰歸屬'),action('home','返回英雄殿',true));
      }else if(id===0||id===28){
        const keys=id===0?['aid','writ']:['seal','pact'];
        const labels=id===0?keys.map(k=>ferry[k][0]):['交給王庭','交給七地'];
        for(const [i,key] of keys.entries())buttons.push(action(key,labels[i],i===0));
        goals.push(id===0?'渡船只能再走一趟。你的決定會留在後面的故事裡。':'你的決定將寫下東境的結局。');
      }else{
        const ids=nextIds(id);
        if(game.journey&&game.stageIndex===id)buttons.push(action('walk','步行前往'));
        for(const to of ids)buttons.push(action('read-'+to,(ids.length>1?(to===22?'北路':'南路'):'下章')+' · '+stage(to).name,true));
      }
      const actor=lines.find(([key])=>cast[key][2])?.[0];
      const portrait=actor?'<img src="'+MarchGame.artwork(cast[actor][2])+'" alt="'+cast[actor][0]+'">':lantern;
      const dialogue=lines.map(([key,line])=>'<div class="ink-speech"><b>'+cast[key][0]+'<small>'+cast[key][1]+'</small></b><p>'+line+'</p></div>').join('');
      const light=MarchGame.provinces.filter(p=>cleared(p.id)).length;
      const lamps=Array.from({length:7},(_,i)=>'<i class="'+(i<light?'lit':'')+'"></i>').join('');
      show('<header class="river-heading"><span>第七盞燈　／　'+number(id)+'　'+(last?'尾聲':after?'戰後':'戰前')+'</span><b>'+name+'</b></header>'+
        RiverTheatre.markup+'<footer class="river-actions">'+buttons.join('')+'</footer>'+
        '<article class="ink-scene"><aside class="ink-art ink-land-'+(id===28?2:id%3)+'">'+
        '<small>江溯的記憶　／　第七盞燈</small>'+portrait+'<div><div class="ink-lights">'+lamps+'</div>東境燈火　'+light+' / 7</div></aside>'+
        '<section class="ink-page"><small>卷頁 '+number(id)+' ／ '+s.name+'　·　'+(last?'尾聲':after?'戰後':'戰前')+'</small>'+
        '<h2 id="dialog-title">'+name+'</h2><p class="ink-setting">'+setting+'</p>'+dialogue+
        (goals.length?'<p class="ink-goal">'+goals.join(' ')+'</p>':'')+'</section></article>');
      RiverTheatre.attach(id,after,last?state.ending:null,state.ferry,light,ui);
    }
    function click(key){
      if(key==='index')contents();
      else if(key==='resume')scene(state.id,state.page);
      else if(key==='deploy')ui.launch(state.id);
      else if(key==='home')ui.home();
      else if(key==='walk')ui.walk();
      else if(key==='after'||key==='ending')scene(state.id,key);
      else if(key.startsWith('read-'))scene(Number(key.slice(5)));
      else if(state.id===0&&cleared(0)&&Object.hasOwn(ferry,key)){
        state.ferry=key;scene(1);
      }else if(state.id===28&&cleared(28)&&Object.hasOwn(endings,key)){
        state.ending=key;scene(28,'ending');
      }
    }
    return {state,click,scene,resume:()=>scene(state.id,state.page),includes:valid};
  }
  return {create};
})();

