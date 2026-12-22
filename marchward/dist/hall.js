// Only the modern operator sees the terminal. The campaign records Jiang Su's
// choices independently of which hero the operator controls in battle.
const HeroHall=(()=>{
  function create(game,story,ui){
    const $=id=>document.getElementById(id);
    const modern=$('modern-screen'),hall=$('home-screen'),transfer=$('transfer');
    const missions=$('missions'),gallery=$('hall-view');
    let timer;
    const walk=HallWalk.create(game,ui);

    function reflection(){
      const {ending,seen,ferry}=story.state;
      if(ending==='seal')return '老秦等了三天，才等到那張渡河的公文。我把交班簿上「訪客不得入內」那一行圈了起來。';
      if(ending==='pact')return '七個人按手印的樣子還在眼前。我把交班簿上「夜班一人」劃掉，給每個工友留了一格名字。';
      if(seen.includes(27))return '下次經過便利店，我也想買一包薑糖。想知道阿禾惦記了這麼多年的糖，到底甜不甜。';
      if(seen.includes(5))return '收音機裡的三長兩短，原來是青魚號在報平安。';
      if(ferry==='aid')return '我把急救箱從上鎖的櫃子裡拿出來，掛到值班室門邊。有人急著用時，少等一分鐘也好。';
      if(ferry==='writ')return '門衛大叔替我留了通行證。想起北灘那三船人，原來一張紙真能放人回家。';
      if(seen.includes(6))return '我在工單背面畫了一尾青魚。落筆的時候，竟也給它留了一片空白的鱗。';
      return '摘下耳機，窗外還在下雨。我用手指在起霧的玻璃上寫下了剛才那位英雄的名字。';
    }
    function journal(kind){
      const entry={
        log:['值班手記',
          '凌晨兩點，清理舊料架時，我翻到一台沒有銘牌的終端。補好斷線，喇叭響了三長兩短，一尾青魚就從掌心游了出來。',
          '「這裡是英雄殿，保存著嵐川遠征軍的記憶。連線時，你的身體會留在原處。走到英雄面前，和他同步，就能操控他出戰。」',
          '「這段記憶來自統領江溯。選誰出戰都能替他找到妹妹阿禾。你的決定，會在殿裡寫出不同的結局。」'],
        radio:['深夜電臺',
          '「河西市今晚有雨。跨河末班車已經收班，還在值夜的朋友，記得關好窗。」',
          '你轉了半圈旋鈕。沙沙聲裡，傳來三長兩短的敲擊。'+(story.state.seen.includes(5)?'這回，你跟著鳴夏敲了一遍回港號。':'青魚也跟著擺了五下尾巴。')],
        coda:['清晨交班',reflection(),
          '舊終端的電源燈已經熄了。工單上，那條昨夜隨手畫的小魚，缺鱗的地方多了半扇水門。我拿起筆，補上了另一半。',
          '清晨六點十二分，新來的臨時工蹲在門邊，一身雨水。領班喊他「喂」。我走過去，問他叫甚麼名字。',
          '「阿榮。」他把工牌翻過來，背面是女兒畫的小魚。「那你呢？」',
          '在修配廠做了六年，頭一回有人等我把自己的名字說完。']
      }[kind];
      if(kind==='log'&&(story.state.seen.length||story.state.ending))entry.push(reflection());
      if(kind==='radio')ui.chime([392,392,392,523,523],.045,[0,.36,.72,1.12,1.27]);
      ui.show('<article class="journal"><small>河西修配廠　／　'+(kind==='coda'?'現代後記':'夜班')+'</small>'+
        '<h2 id="dialog-title">'+entry[0]+'</h2>'+entry.slice(1).map(line=>'<p>'+line+'</p>').join('')+
        '<button class="primary-button" data-action="close">回到工作臺</button></article>','night');
    }
    function more(open){
      gallery.hidden=open;
      missions.hidden=!open;
      hall.scrollTop=0;
    }
    function transmitting(active){
      transfer.hidden=!active;
      for(const child of modern.children)if(child!==transfer)child.inert=active;
    }
    function arrive(fromDesk=false){
      transmitting(false);
      modern.hidden=true;
      more(false);
      hall.hidden=false;
      if(fromDesk)walk.enter(true);
    }
    function upload(){
      if(modern.hidden||!transfer.hidden)return;
      ui.chime([293.66,440,587.33,880],.04,[0,.14,.32,.56]);
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return arrive(true);
      transmitting(true);
      timer=setTimeout(()=>arrive(true),950);
    }
    function updateDesk(returning=false){
      const finished=!!story.state.ending;
      $('night-ending').hidden=!finished;
      $('shift-time').textContent=finished?'06:12':'02:17';
      if(finished||game.completedStages.length||story.state.seen.length){
        $('shift-line').textContent=reflection();
      }else if(returning){
        $('shift-line').textContent='睜開眼，手邊的茶還冒著熱氣。青魚在等你，英雄殿記住了你的選擇。';
      }
    }
    function returnToDesk(coda=false){
      walk.stop();
      hall.hidden=true;
      ui.chime([659,494,330],.015);
      modern.hidden=false;
      updateDesk(true);

      if(coda&&story.state.ending)journal('coda');
    }
    function memory(){
      const type=game.chosenType,item=MarchGame.memories[type];
      if(MarchGame.forms[type])return openSpiritTale(game,ui,type);
      const active=!!game.memory(type),owned=game.hall.awakened.includes(type);
      const available=owned||game.memoryPoints>=item.cost;
      const label=owned?(active?'暫停共鳴':'恢復共鳴'):available?'喚醒記憶 · '+item.cost+' 點':'還差 '+(item.cost-game.memoryPoints)+' 點';
      ui.show('<article class="journal"><small>英雄殿　／　'+MarchGame.types[type].name+'</small>'+
        '<h2 id="dialog-title">'+item.name+'</h2><p>'+item.hero+'「'+item.voice+'」</p><p>記憶共鳴 · 普攻傷害 +'+item.bonus+'　'+(active?'已啟用':owned?'已暫停':'尚未喚醒')+'</p>'+
        '<p>初次連線獲得 1 點記憶。主線共十六關，每關首勝再得 1 點，所有英雄共用。喚醒後可自由開關，僅首次扣點。</p>'+
        '<p>剩餘記憶點　'+game.memoryPoints+'</p><button class="primary-button" data-memory '+(available?'':'disabled')+'>'+label+'</button></article>','memory');
    }
    function keydown(e){
      const key=e.code;
      if(!modern.hidden){
        if(key==='KeyF')upload();
        else if(key==='Escape'&&!transfer.hidden){clearTimeout(timer);transmitting(false);}
        else return;
      }else if(!missions.hidden){
        if(key!=='Escape')return;
        more(false);
      }else if(!walk.hidden){
        if(key==='Escape')returnToDesk();
        else if(!walk.keydown(key))return;
      }else if(key==='Escape')walk.enter();
      else if(key==='Enter'&&!e.target.closest('button'))$('home-enter').click();
      else return;
      e.preventDefault();
      e.stopPropagation();
    }
    $('upload').onclick=upload;
    $('night-log').onclick=()=>journal('log');
    $('night-radio').onclick=()=>journal('radio');
    $('night-ending').onclick=()=>journal('coda');
    updateDesk();
    $('disconnect').onclick=()=>returnToDesk();
    $('resume-walk').onclick=()=>walk.enter();
    $('home-memory').onclick=memory;
    $('other-modes').onclick=()=>more(true);
    $('back-hall').onclick=()=>more(false);
    return {arrive,keydown,returnToDesk,refresh:walk.refresh,
      get walking(){return !walk.hidden;},
      approach:walk.approach,recommended:walk.recommended,
      tick(step,blocked){
        if(!hall.hidden&&!gallery.hidden&&!walk.hidden)walk.tick(step,blocked);
      }
    };
  }
  return {create};
})();
