// Each instruction is shared by the pre-battle briefing and the live field guide.
const MarchLessons=(()=>{
  const won=g=>g.phase==='won';
  const hitRival=g=>g.target.hp<g.target.maxHp;
  const dispatched=g=>Object.values(g.orders).some(o=>o.goal);
  const holdsFlag=g=>g.battle.flags.some(f=>f.owner===1);
  const command=['派出第一隊','在沙盤選一支部隊，再點北灘、中橋或南原。若已進入英雄視角，按 M 或點「指揮」開啟沙盤。',dispatched];
  const capture=['讓戰旗換色','點「觀察行軍」讓時間流動。旗圈裡至少要有三名友軍，而且人數要多於敵軍，才能奪旗。',holdsFlag];
  const lessons=[
    [command,capture,['守住旗數優勢','再派一隊爭奪另一面旗。按 M 返回英雄身邊，F 可讓選中的部隊跟隨你。敵軍士氣歸零即可獲勝。',won]],
    [command,['搶先佔旗','霧松軍會增援北灘。先拿下一面旗，留意右上角的援軍倒數。',holdsFlag],['增援抵達後重新下令','按 M 查看三線兵力，把空閒隊伍派到正在爭奪的旗圈。保持旗數領先，直到敵方士氣耗盡。',won]],
    [command,capture,['應對中橋預備隊','敵方預備隊會從中橋加入。可以改派部隊，或讓一隊跟著英雄轉往另一面旗。守住優勢直到敵軍撤退。',won]],
    [['追上逐風獵手','用 WASD 移動、滑鼠轉向。留意她停步拉弓的時機，瞄準後按左鍵或 J 命中一次。',hitRival],['走出落點','定點飛矢可側移閃避，也可按空白鍵或點「接招」，等外圈轉金後向上滑動。把她的生命降至一半。',g=>g.target.hp<=g.target.maxHp/2],['贏下決鬥','保持在自己武器的射程內，在時限結束前擊敗獵手，即可招募她。',won]],
    [['找到星鏡術士','轉向術士，接近至武器射程內，瞄準後用左鍵或 J 攻擊。',hitRival],['看下一枚符印','術士每隔 18 秒換位。留意發光的符印，接招或避開星落紅圈，再追上他。',g=>g.target.hp<=g.target.maxHp/2],['完成試煉','持續攻擊直到術士認輸。已學會的攻擊技能命中施法中的術士，可以打斷星落。',won]],
    [['擊退第一名巡兵','面向最近的巡兵，移動到射程內，用左鍵或 J 普攻。',g=>g.defeated>0],['迎接下一波','清空場上的敵人才會出現下一波。遇到弓手瞄準，先橫移再反擊。',g=>g.wave>=2],['清空林道','共有三波、九名巡兵。在時限內全數擊退即可通關。',won]],
    [['走向陪練','按 W、A、S、D 移動，滑鼠轉向。按 V 或點視角按鈕可切換第三人稱。',g=>Math.hypot(g.units[0].x-38,g.units[0].y-55)>1||g.defeated>0],['命中第一名陪練','按左鍵、J 或點普攻圖示。輕點即可出招。長按一秒，外圈變青時鬆開，傷害加倍。蓄力期間可以轉向。',g=>g.defeated>0],['完成三次對練','陪練蓄力時走出紅圈，等他收勢再反擊。擊退三人即可研習技能。',won]],
    [['試用角色技能','面向陪練，按右鍵、E 或點技能圖示。金圈蓄滿時出手，青色圈消退時完成收勢。',g=>g.lessonUsed.primary],['趁冷卻時普攻','收勢時會短暫停步，接著逐漸恢復移速。收勢後用左鍵或 J 普攻，擊退一名陪練。',g=>g.defeated>0],['清空三波陪練','保持移動，待技能恢復後再用。擊退全部四人即可完成本課。',won]],
    [['試用專屬位移','朝想移動的方向按 Shift，或點位移圖示。每位英雄的動作不同，本課需要成功使用一次。',g=>g.lessonUsed.mobility],['避開瞄準','看到弓手瞄準時離開原位，注意位移的消耗與冷卻，再回身普攻。',g=>g.defeated>0],['完成最後一課','擊退兩波共五名陪練，完成這名英雄的訓練。',won]],
    [['守過第一波','擊退場上所有敵人即可進入下一波。無盡挑戰沒有時限，先熟悉普攻與走位。',g=>g.wave>=2],['選第一次強化','每通過三波會暫停戰鬥。從生命、傷害或恢復中選一項，強化只在本次挑戰生效。',g=>Object.values(g.runRanks).some(n=>n>0)],['挑戰英雄首領','每十波會出現一位英雄首領。首領施放傷害技能時，按空白鍵或點「接招」。等外圈轉金，沿箭頭滑動。連擊要逐次接招。',g=>g.wave>10]]
  ];
  for(const stage of MarchGame.stages.filter(s=>s.plain||s.province)){
    if(stage.province){
      const lane=(stage.plain?['北野','中原','南坡']:['北灘','中橋','南原'])[stage.lane];
      lessons.push([
        ['部署部隊',stage.detail+'選一支部隊，點地圖下令。',dispatched],
        ['留意援軍',stage.arrival+' 秒後，'+lane+'將出現 '+stage.reserve+' 名援軍。點「觀察行軍」查看動向。',g=>!g.battle.reserve],
        ['佔領'+stage.name,Kingdom.goal(stage)+'。勝利後回到版圖，查看新開放的領地。',won]
      ]);
      continue;
    }
    const objective={
      '清場':'擊退所有敵軍，包括後續增援。右上角顯示剩餘人數。',
      '堅守':'堅守 '+stage.limit+' 秒，保住英雄與至少一名士兵。提前清場也能獲勝。',
      '主將':'敵方主將隨援軍登場。找到沙盤上的星號，擊退主將即可獲勝。'
    }[stage.objective];
    lessons.push([
      ['平原部署','選擇部隊後點地面下令，點「觀察行軍」開始。'+objective,dispatched],
      ['迎接增援',stage.arrival+' 秒後，'+['北野','中原','南坡'][stage.lane]+'將出現 '+stage.reserve+' 名援軍。按 M 可切換指揮與英雄視角。',g=>!g.battle.reserve],
      [stage.objective,objective,won]
    ]);
  }
  for(const s of MarchGame.trials){
    lessons[s.id]=[[s.objective,s.description,g=>g.trial.score>0],['試煉訣竅',s.hint,won]];
  }
  for(const s of MarchGame.arcade){
    lessons[s.id]=[[s.objective,s.description,g=>g.arcade.score>0],['訣竅',s.hint,won]];
  }
  return lessons;
})();
