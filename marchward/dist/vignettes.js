// Illustrated river theatre. Each scene is three beats, timed independently
// of combat and the saved story. Scrubbing never changes a campaign decision.
const RiverTheatre=(()=>{
  const beats={
    6:['十七艘糧船，趁雪夜出港。','第八天，一艘也沒回來。','只有妹妹阿禾的青魚燈，逆流漂回了營地。',
       '江溯挑開燈芯，抽出一張濕透的紙。','「哥，船沒沉。替我數一數燈。」','東境七站，竟然一盞都沒亮。'],
    7:['王令到了。','「封河前，取下七站。」','「押領航員阿禾回京受審。」',
       '石九撬開了封蠟。','一條藍線，竟在蠟底打了兩個結。','有人比江溯先拆過這封信。'],
    8:['營地有三十六個新兵。','火邊還有第三十七雙靴子。','「石九，你明早不回家了？」',
       '石九穿好那雙靴子。','「我娘也在青魚號上，替你妹妹煮飯。」','「那就一起去接她們。」'],
    0:['灰石渡，潮水快退了。','病人等著藥，驛使等著送停戰文書。','今晚只來得及再渡一船。',
       '老秦放下跳板。','「我得趁水還深，現在就走。」','先送藥車，還是先送驛使？'],
    1:['霧松的守燈人來了。','「你可知道，去年是誰來添的燈油？」','她手上的藍線，跟封蠟下的一樣。',
       '「軍令是我拆的。」','「去年，阿禾牽著我兒子去添燈油。」','「這一回，她救了我們整村人。」'],
    2:['三條河道，只有中橋還有馬蹄聲。','洛川的鞍箱裡，鎖著原本的渡簿。','「先把三隊人平安帶過河。」',
       '十七艘船，吃水一道比一道深。','渡簿最後一頁，多出四百一十二個名字。','簽字那一筆魚尾，是阿禾的字。'],
    3:['一支鈍箭攔住去路。','晚弦握著一串刻了名字的木牌。','「留下軍隊。你一個人來。」',
       '木牌背面，都刻著洪水來的那一天。','阿禾讓糧船靠上屋頂，接走了全村人。','可王庭的圖上，這裡早就沒有村子了。'],
    4:['司辰將兩張河圖疊在一起。','星光穿過紙面，照出另一條河。','「河改道三年了。王庭還在抄舊圖。」',
       '舊圖上，村子沉在水底。','新圖上，四百一十二人住在軍糧田裡。','「我們的第一道界線，抹掉了他們的家。」'],
    5:['塔頂響起修配廠的那段回港號。','三長，兩短。','鳴夏還在敲。巡兵已經衝上塔去。',
       '「哥，是我請七站熄了燈。」','「船見到黑燈，就得回頭找人。」','「我們都在王城內港。赫嵐救了人，卻不肯放糧。」'],
    22:['蘆灣渡，舊燈座陷在泥裡。','老秦記得，祖父曾守在這裡。','「從前，喊一聲名字就能過河。」',
        '燈座下，石碑重見天日。','碑上壓著七個手印。','最小的一個，屬於當年解纜的孩子。'],
    23:['守軍要把舊糧袋燒掉。','小滿搶在火前剪下袋角。','「補丁上縫著交糧人的名字。」',
        '補丁拼成十七道紋，正好十七艘船。','王庭只付了半船錢。','另一半，是七地明春要播的種子。'],
    24:['河水泡透了舊約。','青苔一頁頁揭開黏住的紙。','「再替我守一會兒。」',
        '七地共掌燈鑰。','洪水來時，守燈人必須熄燈。','最後一艘船靠岸，才能點亮最後一盞燈。'],
    25:['洪水淹了大路。','小滿頭上舉著僅存的一本糧帳。','赫嵐帶著援軍，踏水而來。',
        '赫嵐交出了十七艘船的封條。','「今天分掉種子，明春拿什麼下地？」','江溯攤開帳簿。「兩筆都記上。」'],
    26:['北岸的銅鑰只剩一半。','嵐川要赫嵐交城，故國要他燒掉舊約。','「兩道命令，我都沒答應。」',
        '赫嵐鬆開手。','「北岸保管這一半，南岸保管另一半。」','「誰想開水門，都得先學會求人。」'],
    27:['退潮了。青色小艇倒扣在泥灘上。','熟悉的魚尾字，刻在龍骨底下。','「哥，你還記得我們藏糖的地方嗎？」',
        '船底藏著南岸的半枚銅鑰。','旁邊還有一塊薑糖。','「小時候偷吃你的，還你。記得走水門。」'],
    28:['兩岸銅鑰，終於合在了一起。','城門後，是阿禾和四百一十二名乘客。','赫嵐最後一次擋住去路。「往後誰來守燈？」',
        '水門開了。阿禾扶最後一名乘客上岸。','第七盞燈，終於亮了。','「我們願意借出種糧。哥，誰來保證明春還糧？」']
  };
  const endings={
    seal:['江溯蓋下王印，王庫為種糧作保。','春船準時到了。老秦卻等了三天過河的公文。','江溯寫下第一道新令。讓守渡人先回家。'],
    pact:['七地各按一印，江溯交還將印。','還糧的七艘船，最後一艘晚了九天。','老秦牽著孫女來接班。阿禾把船槳遞給了她。']
  };
  function script(id,after,ending,ferry){
    if(ending)return endings[ending];
    const lines=beats[id].slice(after?3:0,after?6:3);
    if(id===1&&!after&&ferry)lines[0]=ferry==='aid'?'藥到了。青苔的孩子退了燒，停戰文書卻遲了一天。':'文書放行了三船難民。青苔背著藥走了一夜。';
    if(id===24&&after&&ferry==='aid')lines[0]='退了燒的孩子替母親掌燈。紙上寫著「七地共掌燈鑰」。';
    if(id===27&&after&&ferry==='writ')lines[0]='當日過關的三戶人家幫忙撐船，找到了南岸銅鑰。';
    return lines;
  }
  const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
  const tau=Math.PI*2;
  function paint(c,id,after,ending,ferry,t,light){
    const sunset=!!ending,beat=Math.min(2,Math.floor(t)),p=t-beat;
    const dark='#0a202a',teal='#62dac7',amber='#ffcb72',rice='#ffefc4';
    function path(points,fill,stroke,width=2){
      c.beginPath();for(const pair of points)c.lineTo(...pair);
      if(fill){c.closePath();c.fillStyle=fill;c.fill();}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
    }
    function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
    function oval(x,y,w,h,color){
      c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
    }
    function glow(x,y,r,color){
      const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');oval(x,y,r,r,g);
    }
    function local(x,y,s,draw,angle=0){
      c.save();c.translate(x,y);c.scale(s,s);c.rotate(angle);draw();c.restore();
    }
    function person(x,y,k,coat,walking=0){
      local(x,y,k,()=>{
        const d=walking*Math.sin(t*24)*7;
        for(const side of [-1,1])path([[0,-20],[side*(4+d),-1]],null,'#081923',5);
        path([[-7,-40],[7,-40],[14,-10],[-12,-10]],coat);
        oval(1,-46,7,8,dark);oval(-3,-54,4,4,dark);
        path([[-8,-39],[7,-39],[22,-33-3*Math.cos(t*5)]],null,amber,3);
        path([[-6,-35],[6,-20]],null,'#ecd19680',1.5);
      });
    }
    function boat(x,y,k,loaded=false){
      local(x,y+Math.sin(t*6+x/90)*2,k,()=>{
        for(let i=0;i<4;i++)rect(-55+i*8,6+i*3,102-i*15,1,'#b6edda70');
        path([[-66,-20],[-38,-12],[39,-12],[68,-22],[48,0],[-48,0]],dark,'#d5b377',1.5);
        rect(-33,-33,54,21,'#563e31');rect(-28,-29,41,10,'#ffb75b');
        for(let i=0;i<4;i++)rect(i*11-30,-31,4,18,dark);
        path([[-46,-31],[-26,-46],[11,-46],[34,-31]],dark,'#baa677');
        if(loaded)for(let i=0;i<3;i++)person(23+i*10,-13,.44,i===1?'#c56447':dark);
        path([[-45,-13],[-45,-60],[-24,-60+Math.sin(t*9)*2],[-45,-48]],'#b14e39',dark,2);
        glow(-6,-24,25,'#ffb04f85');rect(-20,4,35,2,'#ffba59a0');
      },Math.sin(t*4+x)*.022);
    }
    function tower(x,y,k,on){
      local(x,y,k,()=>{
        path([[-15,2],[-10,-68],[10,-68],[16,2]],'#152f38');
        rect(-15,-73,30,24,dark);rect(-11,-70,22,17,on?amber:'#31505a');
        path([[-24,-72],[-9,-80],[0,-96],[8,-80],[23,-72]],dark,'#c99c61',1.3);
        rect(-2,-74,4,23,dark);
        if(on){glow(0,-60,46,'#ffbf52bb');oval(0,-62,6,7,rice);}
      });
    }
    function lamp(x,y,k){
      local(x,y,k,()=>{
        glow(0,0,110,'#ffb548a8');oval(0,-36,20,24,'#ae7640');oval(0,-38,17,18,'#203a40');
        path([[-40,-26],[-26,-43],[26,-43],[40,-26],[32,33],[17,43],[-17,43],[-32,33]],amber,'#80512b',4);
        glow(0,0,42,'#fffee9ff');rect(-32,-43,64,6,dark);rect(-23,39,46,6,dark);
        oval(-4,0,18,10,'#187571');path([[8,0],[24,-12],[21,0],[24,11]],'#187571');oval(-14,-2,2,2,rice);
        if(ending&&t>2)oval(0,0,4,3,amber);
      },Math.sin(t*5)*.11);
    }
    const bg=c.createLinearGradient(0,0,0,398);
    [sunset?'#854453':'#0a1a34',sunset?'#ffca82':'#4d8891',sunset?'#be8c6f':'#296472','#092332'].forEach((col,i)=>bg.addColorStop([0,.53,.56,1][i],col));
    rect(0,0,960,400,bg);glow(700-t*19,104,146,'#f5d99677');oval(700-t*19,104,44,44,rice);
    for(let j=0;j<3;j++){
      const pts=[[-20,226]];
      for(let x=-20;x<=990;x+=10){
        const a=x+t*13*(j+1);
        pts.push([x,128+j*34+34*Math.sin(a*.009+j*17)+13*Math.sin(a*.036)+4*Math.sin(a*.113)]);
      }
      pts.push([990,226]);path(pts,['#396070','#294952','#173640'][j]);
    }
    for(let i=0;i<190;i++){
      const x=(i*293.92+t*7*(1+i%3))%1010-37,y=227+(i*31.53)%177;
      rect(x,y,8+i%34,1.3,Math.abs(700-t*19-x)<28+(y-223)*.62?'#ffe6a976':'#abedf030');
    }
    for(let i=0;i<7;i++){
      const on=ending||(id===6?(after?i<7-t*4:t<1-i*.09):id===28?(i<6||after&&t>1.1):id>=22?i<light:false);
      tower(78+i*137-t*5,228,.62,on);
    }

    function house(x,y,k){
      local(x,y,k,()=>{
        rect(-58,-65,116,65,'#442f2d');rect(-39,-54,79,32,'#f5ae58');
        for(let i=-3;i<=3;i++)rect(i*12,-55,4,35,dark);
        path([[-84,-61],[-42,-91],[37,-91],[85,-61]],dark,'#ab996e',3);
      });
    }
    function scroll(x,y,q,mode){
      local(x,y,1,()=>{
        const w=206*ease(q);
        rect(-w,-74,2*w,148,'#ead3a2');rect(-w,-75,2*w,5,'#faf0ca');
        for(const a of [-1,1])rect(a*w-7,-86,14,172,'#96603b');
        if(w<100)return;
        c.save();c.beginPath();c.rect(-w,-73,w*2,146);c.clip();
        if(mode==='map'){
          for(let i=0;i<7;i++){
            const x=i*55-164;
            path([[x-9,-2],[x,-13],[x+9,-2],[x+9,9],[x-9,9]],'#915441');
          }
          for(let j=0;j<2;j++){
            const pathY=j?47*ease(t-.6):0;
            path(Array.from({length:70},(_,i)=>[i*6-210,pathY+Math.sin(i/9)*12]),null,j?'#206973':'#5b838375',j?9:14);
          }
        }else{
          for(let i=-7;i<=7;i++)for(let j=0;j<6;j++){
            if((i+j*4)%5)rect(i*22-4,-52+j*19,9,11,'#62453395');
          }
          if(mode==='seal'){
            const count=ending==='pact'||id===22?7:1;
            for(let i=0;i<count;i++){
              const show=ease((t-.37-i*.18)*4);
              const x=count===1?106:i*50-150;
              if(!show)continue;
              local(x,15,show,()=>{
                rect(-20,-20,40,40,'#ad3824');rect(-15,-15,30,30,'#e7bb8a');
                rect(-10,-10,21,21,'#a63723');rect(-4,-12,8,18,'#e7bb8a');
              });
            }
            if(id===7&&after)path([[88,25],[53,65],[56,44],[34,44],[39,69],[14,89],[2,49],[-35,68],[-94,55+Math.sin(t*5)*7]],null,'#12627b',5);
          }
        }
        c.restore();
      },-.05);
    }
    function key(x,y,part,angle){
      local(x,y,1,()=>{
        const side=part*1;
        path([[0,-51],[side*78,-51],[side*101,-23],[side*81,10],[side*16,10],[side*16,49],[side*34,49],[side*34,66],[0,66]],'#b87c38','#ffe394',4);
        oval(side*63,-21,17,16,dark);rect(side*10-4,-31,8,27,amber);
      },angle);
    }
    if(ending){
      if(!beat)scroll(480,192,p*4,'seal');
      else{
        const n=ending==='seal'?1:7;
        for(let i=0;i<n;i++)boat(60+174*(t-1)+i*78-(i===0&&n===7?80:0),247+i*11,n===1?1.54:.63,true);
        path([[628,319],[960,269],[960,400],[534,400]],dark);
        person(798-34*ease(t-1),300,1.5,'#427570',1);
        if(n===7)person(832-34*ease(t-1),298,1,'#9b4430',1);
        else if(beat===2)scroll(510,170,p*3,'letter');
        if(beat===2&&n===7)lamp(470,148,1.1);
      }
    }else if(id===6){
      if(!after){
        for(let i=0;i<17;i++){
          const x=8+i%7*130+108*t+Math.floor(i/7)*41;
          c.save();c.globalAlpha=1-ease(t-.76);boat(x,242+Math.floor(i/7)*39,.68+i%3*.07);c.restore();
        }
        const mist=ease(t-.65)*(1-ease(t-1.6));
        c.fillStyle='rgba(170,211,213,'+mist*.65+')';c.fillRect(0,0,960,400);
        if(t>1.34){
          const q=ease((t-1.34)/1.46),x=975-535*q;
          lamp(x,227-18*q+Math.sin(t*9)*5,.72+q*.78);
          for(let i=0;i<10;i++)rect(x-36+6*Math.sin(i+t*12),282+i*4,67-i*4,2,'#fddd9499');
        }
      }else{
        lamp(480-251*ease(t*1.8),180,1.53);scroll(567,182,(t-.2)*2,'letter');
        if(t>.8){c.font='bold 29px serif';c.fillStyle='#472f25';rect(392,134,351,92,'#ead3a2');c.fillText('哥，船沒沉。',408,171);c.fillText('替我數一數燈。',460,213);}
      }
    }else if(id===28){
      const open=after?ease(t):0;
      for(const s of [-1,1]){
        const x=480+s*open*235-(s<0?480:0);
        rect(x,143,480,142,'#172d38');
        for(let i=0;i<12;i++)rect(x+i*41,126,28,21,dark);
        rect(x+(s<0?348:0),163,132,122,'#653e30');
        for(let i=0;i<4;i++)rect(x+(s<0?348:0),179+i*28,132,4,'#bc8448');
        tower(x+240,147,1.28,true);
        if(!after)key(480+s*150*(1-ease(t)),184,s,s*(1-ease(t))*.42);
      }
      if(after){
        boat(322+105*open,265,1.04,true);
        path([[502,307],[960,291],[960,400],[485,400]],dark);
        person(867-235*ease(t/1.7),297,1.63,'#b14a33',1);
        person(465+102*ease(t/1.5),297,1.45,'#297f80',1);
        if(t>1)lamp(595,189,ease((t-1)*2));
      }else person(749-t*18,316,2.4,'#8e3629',1);
    }else if(id===8){
      house(262,264,1.65);path([[0,260],[525,232],[960,280],[960,400],[0,400]],'#152d35');
      for(let i=0;i<36;i++){
        const x=34+(i%12)*32,y=237+Math.floor(i/12)*27;
        for(const shift of [0,10]){rect(x+shift,y,8,19,'#875438');rect(x+shift,y+14,13,8,'#af7647');}
      }
      if(!after)for(const x of [537,567]){rect(x,274,19,37,'#b46933');rect(x,302,30,14,'#d68b47');}
      for(let i=0;i<9;i++){const y=(t*195+i*17)%88;oval(486+Math.sin(y*.08+i)*12,293-y,18-y*.17,32-y*.29,i%2?amber:'#f2792d');}
      glow(485,252,121,'#ff822676');
      const x=785-190*ease(t*.8);person(x,300,2.5,'#496374',1);path([[x-23,287],[x+16,118]],null,'#d3bf93',6);
      if(after){boat(900-t*85,242,.75,true);lamp(278,165,1);}
    }else if(id===0||id===1&&!after){
      const aid=ferry==='aid';
      boat(id===0?254+142*ease(t):260+131*t,280,1.37,true);
      if(id===1&&!aid)for(let i=0;i<2;i++)boat(160+t*97-i*136,246+i*52,.78,true);
      path([[0,312],[292,267],[337,350],[0,400]],dark);
      rect(75,212,91,54,'#864832');rect(114,222,12,32,rice);rect(103,233,34,10,rice);
      for(const x of [89,152])oval(x,266,14,14,'#624930');
      person(230,278,1.6,'#8d4138');scroll(735,167,Math.min(t,1)*2,'letter');
      if(id===1&&aid)lamp(486,190,1);
    }else if(id===3){
      if(after){
        house(261,310,1.6);
        const flood=65*ease(t);
        rect(0,296-flood,960,108+flood,'#20505bee');
        person(229,169,1.1,'#a7432f');boat(852-429*ease(t/2),288-flood*.38,1.14,true);
      }else{
        for(let i=0;i<6;i++)local(115+i*134,142+Math.sin(t*3+i)*17,1,()=>{
          rect(-27,-2,54,110,'#c78e51');rect(-2,-188,4,196,amber);
          for(let j=0;j<3;j++)rect(-9,23+j*26,18,16,'#4e3423');
        },Math.sin(t*4+i)*.17);
        const tip=1150-733*ease(t*2.6);
        path([[tip,247],[tip+250,145]],null,'#debd74',6);oval(tip,247,7,7,rice);
      }
    }else if(id===5){
      tower(436,266,2.16,true);
      const times=[0,.48,.96,1.53,1.76];
      for(const start of times){
        const q=(t-start)/.86;if(q<=0||q>1)continue;
        c.save();c.globalAlpha=1-q;c.beginPath();c.arc(436,134,q*218,0,tau);c.strokeStyle=amber;c.lineWidth=4;c.stroke();c.restore();
      }
      if(after)boat(790-150*t,292,1,true);
      else person(438,139,1.1,'#ac5340');
    }else if(id===26||id===27){
      if(id===27){
        local(399,248,1,()=>boat(0,0,1.6),Math.PI);
        if(after&&t>1.1)local(356,183,ease(t-1.1),()=>{
          path([[-24,-10],[-49,-29],[-49,21],[-15,10],[46,-20],[50,23],[21,6]],'#f4d798');
          rect(-25,-13,50,26,'#da862e');oval(0,0,12,6,'#227878');
        },-.22);
      }else for(const x of [237,714])tower(x,265,1.75,true);
      if(id===26||after){
        const q=ease(t*.72);
        key(755-265*q,181-79*Math.sin(q*Math.PI),id===26?-1:1,(1-q)*5);
        glow(480,160,132,'#ffcc6055');
      }else lamp(506,191+17*Math.cos(t*3),1.25);
    }else if(id===23||id===25){
      house(696,245,1.72);
      for(let i=0;i<17;i++){
        const x=120+i%6*67,y=271-40*Math.floor(i/6);
        oval(x,y,33,40,'#b68c56');rect(x-16,y-40,32,6,dark);
        if(t*10>i)rect(x-14,y-8,28,17,i%2?amber:teal);
      }
      if(after||id===25)scroll(604,168,(t-.42)*2,'letter');
      if(id===25)rect(0,289-40*ease(t),960,155,'#285863ad');
    }else{
      const mode=id===4||id===1?'map':id===7||id===22?'seal':'letter';
      if(id===2)boat(250+t*114,307,1.28,after);
      scroll(475,166+Math.sin(t*3)*5,t*1.7,mode);
      if(id===2&&after&&t>1){rect(349,124,258,76,'#e9d4a2');c.fillStyle='#7f321e';c.font='bold 35px serif';c.fillText('乘客　'+Math.round(412*ease(t-1))+' 人',370,175);}
      if(id===24||id===22)lamp(744,184,1.1);
      if(id===4)glow(235+162*t,130,76,'#edfff9bc');
    }
    if(!ending)for(let i=0;i<82;i++){
      const x=(i*373.4+50*t)%960,y=(i*i*13.4+t*102)%393;
      if(id===8||id===25)path([[x,y],[x-3,y+14]],null,'#c2e8ec55',1);
      else oval(x,y,1+i%3*.47,1+i%3*.47,id===6?'#ebffffbd':'#ffe89468');
    }
  }

  function attach(id,after,ending,ferry,light,{chime,foley}){
    const panel=document.querySelector('.river-theatre'),canvas=panel.querySelector('canvas');
    const c=canvas.getContext('2d'),caption=panel.querySelector('strong'),play=panel.querySelector('button');
    const bar=panel.querySelector('input'),lines=script(id,after,ending,ferry);
    const dialog=document.getElementById('dialog');
    let time=0,stamp=0,last=-1,frame=0,playing=false,signal=-1;
    const duration=9;
    function render(audible){
      const t=Math.min(2.999,time/3),i=Math.floor(t);
      paint(c,id,after,ending,ferry,t,light);
      if(id===5){
        const note=[0,1.44,2.88,4.59,5.28].filter(at=>at<=time).length;
        if(audible&&note!==signal)chime([note>3?523:392],.04);
        signal=note;
      }
      if(i!==last){
        caption.textContent=lines[i];last=i;
        if(audible){
          const sound=ending?['seal','water','lantern']:id===28?['gate','lantern','water']:
            [7,22,23,24,26].includes(id)?['paper','seal','lantern']:['water','paper','lantern'];
          if(id!==5)foley({kind:sound[i]});
          if(ending&&i===2)chime([392,494,587],.02);
        }
      }
      bar.value=String(time);
      play.textContent=time>=duration?'重播':playing?'暫停':'播放';
    }
    function loop(now){
      if(!panel.isConnected||!dialog.open)return;
      if(stamp&&now-stamp<1000/30){frame=requestAnimationFrame(loop);return;}
      if(!document.hidden&&stamp)time=Math.min(duration,time+Math.min(150,now-stamp)/1000);
      stamp=now;playing=time<duration;render(true);
      if(playing)frame=requestAnimationFrame(loop);
    }
    function pause(){cancelAnimationFrame(frame);stamp=0;playing=false;}
    function toggle(){
      if(playing){pause();render(false);return;}
      if(time>=duration){time=0;last=-1;}
      playing=true;render(true);frame=requestAnimationFrame(loop);
    }
    play.onclick=toggle;
    bar.oninput=()=>{pause();time=Number(bar.value);render(false);};
    panel.querySelector('.river-skip').onclick=()=>{pause();time=duration;render(false);};
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)render(false);
    else toggle();
  }
  const markup='<section class="river-theatre"><canvas width="960" height="400" aria-label="劇情短片"></canvas>'+
    '<strong aria-live="polite"></strong><div><button>播放</button><input type="range" min="0" max="9" step=".01" value="0" aria-label="劇情短片進度"><button class="river-skip">略過</button></div></section>';
  return {attach,markup};
})();
