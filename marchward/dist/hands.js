// Weapon-only foreground. Coordinates are relative to the centre of the
// 720-unit view. Keep the near end below the frame in every attack pose.
const HeroHands=(()=>{
  const paths=new Map(),clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
  function draw(view,ctx,hero,w,h){
    let origin;
    // Remember where effects leave the weapon after all pose transforms.
    function emitter(x,y){
      origin=ctx.getTransform().transformPoint({x,y});
    }
    const g=view.g,action=hero.draw?.power?{slot:'basic',age:hero.draw.power*.78,hitAt:1,duration:1.5}:hero.attackAnimation,time=g.elapsed;
    const bracing=action?.slot==='ultimate'||(action?.slot==='primary'&&['guard','knight'].includes(hero.type));
    const brace=bracing?(action.struck?1-ease((action.age-action.hitAt)/(action.duration-action.hitAt)):ease(action.age/action.hitAt)):0;
    const a=bracing?null:action;
    const type=hero.type,mobile=!view.requiresLock;
    const resonant=g.memory(type);
    const alloy=['#142836','#4a6478','#c4e1e9','#587683','#172431'];
    const inlay='#68e1de';
    const scale=Math.min(h/720,w/1040),W=w/scale,H=h/scale;
    const t=a?a.age:0,contact=a?a.hitAt:1,after=t-contact;
    const ready=a?ease(t/(contact*.73)):0;
    // A held basic attack ends its wind-up at 78% of the time to contact.
    // The same pose starts the release, regardless of the hero's attack speed.
    const swing=a?ease((t/contact-.78)/.22):0;
    const follow=a?ease((after-.075)/Math.max(.01,a.duration-contact-.075)):0;
    const cock=ready*(1-swing),strike=swing*(1-follow);
    const bottom=H/2;
    // Leave room for the actual touch controls, including safe area insets.
    const edge=(view.weaponEdge-w/2)/scale;
    const reach=Math.min(W*.25,360,mobile&&edge>0?Math.max(184,edge-54):Infinity);
    const compact=clamp((330-reach)/135);
    const motion=view.reduceMotion?0:1;
    const parry=g.parry,blocked=g.parryResult?.success&&g.parryResult.until>time;
    const lift=parry?(parry.ready?1:.48):blocked?ease((g.parryResult.until-time-.48)/.27):0;
    const walking=!!(g.input.forward||g.input.side)&&g.actionSpeed(hero)>0;
    const bob=motion*(walking?5*Math.sin(time*9):2*Math.sin(time*2));
    const dip=hero.evade?Math.sin(Math.PI*hero.evade.age/hero.evade.total)*75:0;
    const ink='#312623',brass='#d9ae64',lit='#fff0b3';
    const metal=['#34454b','#809190','#dce4d7','#96a7a4','#536564','#263335'];
    const gold=['#643817','#b27937','#fbe09a','#ddb360','#855329','#482c1c'];
    const hide=['#2d1c19','#6d3b27','#9a5f39','#643422','#341e1b'];
    const green=['#132823','#315344','#54765d','#344e41','#152e28'];
    function gradient(x,y,X,Y,colors){
      const gr=ctx.createLinearGradient(x,y,X,Y);
      colors.forEach((c,i)=>gr.addColorStop(i/(colors.length-1),c));return gr;
    }
    const across=(x1,x2,colors)=>gradient(x1,0,x2,0,colors);
    function shape(d,fill,stroke=ink,width=1.6){
      if(!paths.has(d))paths.set(d,new Path2D(d));
      const p=paths.get(d);
      if(fill){ctx.fillStyle=fill;ctx.fill(p);}
      if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(p);}
    }
    function line(points,color,width){
      ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    function dot(x,y,r,fill,edge=ink){
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
      if(edge){ctx.lineWidth=1;ctx.strokeStyle=edge;ctx.stroke();}
    }
    function place(x,y,angle,s,fn){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s);fn();ctx.restore();
    }
    function stud(x,y,r=3.4){
      dot(x,y,r,'#a27039');dot(x-.6,y-1,r*.55,'#ffe6a0',null);
    }

    // Nonhuman forms carry a floating focus. No human hand, gauntlet or arm
    // appears when a form changes, even while parrying or charging.
    function spirit(){
      const f=MarchGame.forms[type],light=f.color,power=Math.max(cock,strike,brace);
      const x=reach-36+25*cock-88*strike;
      const y=bottom-153-55*cock-39*strike-37*brace+motion*6*Math.sin(time*2.6);
      place(x,y,-.39+.2*cock-.26*strike,.96+.13*power,()=>{
        emitter(0,0);
        const glow=ctx.createRadialGradient(0,0,5,0,0,95);
        glow.addColorStop(0,light+'c9');glow.addColorStop(1,light+'00');
        dot(0,0,95,glow,null);
        const crystal=across(-26,28,['#11213a',light,'#fffdda',light,'#25364d']);
        if(type==='wolf'){
          for(let i=-1;i<=1;i++)place(i*28,12*i*i,i*.16,1-.19*i*i,()=>{
            shape('M-12 44 L-17 1 L-9 -45 L9 -101 L15 -31 L12 17 L0 48Z',crystal,'#224354',2);
            shape('M9 -100 L2 3 L-12 34 L-9 -42Z','#ffffffac',null);
            shape('M-15 11 L12 0 L11 12 L-14 24Z',across(-12,12,gold));
          });
        }else if(type==='fox'){
          for(const i of [-1,1,0])place(38*i,14*i*i+5*Math.sin(time*3*motion+i),i*.32,1-.38*i*i,()=>{
            shape('M0 45 Q-55 24 -19 -35 L-14 -12 Q13 -43 -1 -82 Q64 -20 23 31Z',gradient(0,-72,4,42,['#ffefa3','#ff6f2c','#a71a3b']),'#ffe594');
            shape('M0 32 Q-23 9 3 -28 Q27 11 0 32Z','#fffacc',null);
          });
        }else if(type==='crane'){
          for(let i=-1;i<=1;i++)place(25*i,10*i*i,.27*i,1-i*i*.2,()=>{
            shape('M0 62 Q-29 16 -16 -31 L-7 -42 L-12 -43 L4 -113 Q22 -84 19 -18 L6 -6 L18 -10 Q15 32 0 62Z',gradient(0,-108,0,60,['#263344','#58727a','#fffbee','#fffbd6']),'#443b2b');
            line([[2,-89],[0,73]],brass,2.4);
            shape('M-7 36 L6 24 L3 53 L-4 58Z','#c34730',null);
          });
        }else if(type==='automaton'){
          shape('M-41 -10 L-68 520 L76 520 L43 -10Z',across(-48,48,['#261913','#ce7339','#ffc261','#754425','#1c2931']));
          for(const y of [4,67,102,164]){
            place(0,y,0,1+y/590,()=>shape('M-43 -8 L-25 -22 L25 -22 L43 -8 L43 12 L25 24 L-25 24 L-43 12Z',across(-42,42,metal)));
          }
          dot(0,-15,41,across(-38,38,gold));dot(0,-15,32,'#1b3345');dot(0,-15,14+12*power,light);
          for(let i=0;i<8;i++)place(0,-15,i*Math.PI/4,1,()=>stud(0,35,2.6));
        }else if(type==='tortoise'){
          for(let i=0;i<6;i++)place(0,0,i*Math.PI/3,1,()=>shape('M-24 -56 L0 -74 L24 -56 L19 -35 L-19 -35Z',gradient(0,-74,0,-35,['#87fbc9','#286452','#102f3b']),brass,2));
          shape('M-34 -20 L0 -40 L34 -20 L34 20 L0 40 L-34 20Z',across(-33,33,['#152530','#377969','#102d34']),lit,2);
          shape('M0 -29 L17 1 L0 28 L-17 1Z',crystal,brass,2);
        }else{
          for(const i of [-1,1])place(0,0,i*(motion*time*.6+power*.86),1,()=>{
            ctx.beginPath();ctx.ellipse(0,0,69,24,i*.58,0,Math.PI*2);ctx.strokeStyle=i<0?lit:light;ctx.lineWidth=2.3;ctx.stroke();
            dot(i*58,32,4,light);
          });
          if(type==='ray')shape('M0 -68 L21 -13 L56 0 L20 12 L0 65 L-19 12 L-57 0 L-19 -13Z',crystal,lit,2);
          else{
            const pearl=ctx.createRadialGradient(-9,-12,1,0,0,34);
            pearl.addColorStop(0,lit);pearl.addColorStop(.47,light);pearl.addColorStop(1,'#135372');
            dot(0,0,34,pearl,brass);
            for(const i of [-1,1])place(0,0,i*Math.PI/2,1,()=>shape('M-53 12 Q-44 -61 47 -51 Q-17 -35 -30 -3 L-35 24Z',crystal,lit));
          }
        }
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3+time*motion*.71;
          dot(Math.cos(a)*82,Math.sin(a)*74,1.5+power*1.8,resonant?inlay:light,null);
        }
      });
    }

    function sword(){
      const moving=hero.chargeLeft>0;
      // Raise the shield from below the frame only while defending or charging.
      const cover=Math.max(lift,brace,moving?clamp(hero.chargeLeft*4):0);
      if(cover)place(-reach+65*cover,bottom+219-296*cover,-.16,.98,()=>{
        shape('M-169 -95 Q-131 -142 0 -166 Q114 -146 157 -94 L148 12 Q135 133 -3 211 Q-149 147 -165 3Z',across(-170,151,metal),ink,3);
        shape('M-151 -89 Q-115 -128 0 -147 Q99 -130 140 -87 L130 9 Q119 128 -3 188 Q-126 123 -144 -2Z',across(-150,140,['#221919','#59412e','#754930','#432f24','#261f1a']),brass,4);
        for(let j=-3;j<=3;j++){
          const px=j*36,top=-140+Math.abs(j)*13;
          line([[px,top],[px*.87,140-Math.abs(j)*20]],'#281e17',3);
          line([[px+2,top],[px*.87+2,140-Math.abs(j)*20]],'#9d6d43',1.4);
          stud(j*40,top-13,4);
        }
        for(const yy of [-71,70])place(0,yy,0,1,()=>{
          shape('M-135 -9 L134 -9 L130 10 L-132 10Z',across(-132,134,green));
          for(const x of [-112,-22,22,112])stud(x,0,4);
        });
      });
      const cut=ease(after/.105)*strike*(a?.slot==='secondary'?1.2:1);
      const x=reach+(32-25*compact)*cock-(reach-Math.min(242,reach))*strike-51*cut;
      const y=bottom-35-37*cock-11*strike+24*cut;
      const rest=-.42+.147*compact;
      const angle=rest+(-.1-rest)*cock+(-.655-rest+.115*compact)*strike-.54*cut;
      place(x,y,angle,1.25-.14*compact,()=>{
        shape('M-13 -63 L13 -63 L13 340 L-13 340Z',across(-13,13,hide));
        for(let j=-54;j<337;j+=9)line([[-12,j],[12,j-6]],'#bd8c51',1.6);
        shape('M-16 49 H16 V60 H-16Z',across(-16,16,gold));
        shape('M-24 -65 L-17 -291 L0 -358 L17 -291 L24 -65Z',across(-21,21,metal),'#263a3d',2);
        shape('M0 -356 L1 -68 L-17 -68 L-12 -289Z',gradient(-6,-350,0,-71,['#fffad8','#a8c3c6','#f6faf1','#819793']),null);
        shape('M0 -356 L12 -288 L17 -69 L1 -69Z',gradient(0,-345,21,-80,['#90a5a3','#526876','#819ba4','#44565b']),null);
        shape('M0 -331 L4 -277 L6 -131 L0 -109 L-5 -132 L-3 -276Z','#4c666a','#b9ccbb',1);
        shape('M0 -350 L-1 -109 M16 -290 L23 -74',null,moving?'#ffc555':'#fffae0',2);
        shape('M-23 -106 L0 -85 L23 -106 L24 -71 L-24 -71Z',across(-24,24,gold));
        shape('M-87 -81 L-74 -77 L-70 -67 L-14 -76 L0 -92 L16 -76 L70 -67 L74 -77 L87 -81 L82 -58 L68 -52 L18 -56 L0 -45 L-19 -56 L-67 -52 L-82 -58Z',gradient(0,-78,0,-49,gold),ink,2.4);
        shape('M-76 -64 L-27 -69 L-20 -61 L-71 -59Z M76 -64 L27 -69 L20 -61 L71 -59Z','#3a5351',null);
        shape('M0 -86 L16 -68 L0 -50 L-16 -68Z','#173739',lit,2);
        shape('M0 -82 L9 -68 L0 -59 L-11 -68Z','#4faba0',null);
        shape('M-11 -68 L0 -82 L0 -68Z','#cffff0',null);
        if(resonant){
          shape('M0 -351 L13 -291 L18 -92 L-18 -92 L-13 -291Z',across(-16,16,alloy),'#d0f0f7');
          shape('M0 -314 L5 -287 L6 -128 L0 -107 L-6 -128 L-5 -287Z','#0e3544','#97c6d6');
          line([[0,-288],[0,-137]],inlay,2.4);
          shape('M-87 -81 L-62 -81 L-30 -74 L0 -96 L30 -74 L62 -81 L87 -81 L82 -58 L21 -58 L0 -45 L-21 -58 L-82 -58Z',across(-87,87,alloy));
          line([[-73,-71],[-28,-67],[0,-82],[28,-67],[73,-71]],inlay,3);
          for(const j of [-55,55])dot(j,-64,3,'#0c1820','#aac4ca');
        }
      });
      if(a&&after>-.065&&after<.19&&motion){
        ctx.save();ctx.globalAlpha=.52*(1-ease((after+.03)/.22));
        shape('M329 -113 Q61 -131 -217 169 Q29 -156 329 -113Z','#fff0b7',null);
        ctx.restore();
      }
    }

    function pole(){
      const mounted=type==='knight',rush=mounted&&hero.chargeLeft>0?clamp((2-hero.chargeLeft)*3)*clamp(hero.chargeLeft*5):0;
      const lunge=Math.max(strike,rush);
      // Only the head approaches the reticle. The shaft continues past the
      // bottom edge and narrows towards the socket as it recedes in depth.
      const tipX=92-22*compact+(92-36*compact)*cock-(80-22*compact)*lunge+27*brace;
      const tipY=-25+48*cock+35*lunge-58*brace;
      const base=mobile?reach+30:reach+98;
      const dx=base+(mobile?0:42*cock-30*lunge)-tipX,dy=bottom+34-tipY;
      const len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
      const blade=1+.19*cock-.28*lunge-.07*compact;
      const wood=resonant?alloy:['#382119','#a36739','#e5b16c','#8e5233','#40271c'];
      place(tipX,tipY,angle,1,()=>{
        const start=100*blade,end=len+W*.5;
        const radius=d=>8*blade+(11-2*lunge)*(d-start)/(len-start);
        const band=(low,high,fill,stroke)=>{
          ctx.beginPath();ctx.moveTo(start,low*radius(start));ctx.lineTo(end,low*radius(end));
          ctx.lineTo(end,high*radius(end));ctx.lineTo(start,high*radius(start));ctx.closePath();
          ctx.fillStyle=fill;ctx.fill();
          if(stroke){ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.stroke();}
        };
        band(-1,1,gradient(0,-16,0,16,wood),true);
        band(-.61,-.36,'#fff1b04d');band(.52,.96,'#1c121758');
        const wrap=len*(.75+.11*cock-.18*lunge);
        place(wrap,0,0,radius(wrap)/12,()=>{
          shape('M-63 -12 H63 V12 H-63Z',gradient(0,-12,0,12,hide));
          for(let j=-5;j<=5;j++){
            const d=j*10;
            line([[d-5,-11],[d+5,11]],'#321f1a',2.6);
            line([[d-3,-11],[d+7,10]],'#c69764',1.2);
          }
          line([[-61,-6],[61,-6]],'#ffe7a62e',3);
          for(const d of [-63,63])place(d,0,0,1,()=>{
            shape('M-3 -14H3V14H-3Z',gradient(0,-14,0,14,gold));
          });
        });
      });
      place(tipX,tipY,angle-Math.PI/2,blade,()=>{
        shape('M0 0 L23 75 L12 102 L-12 102 L-23 75Z',across(-22,22,metal),ink,2);
        shape('M0 2 L-15 76 L0 98Z','#ebefda',null);
        shape('M0 2 L16 76 L0 98Z','#70858b',null);
        shape('M0 17 L3 79 L0 93 L-3 78Z','#fffacf',null);
        shape('M-11 94 L11 94 L13 132 L-13 132Z',across(-13,13,gold));
        shape('M-14 102 L14 102 L14 122 L-14 122Z',mounted?'#164563':'#913c23');
        stud(0,112);
        if(mounted){
          shape('M-11 88 L-36 70 L-24 100 L0 112 L24 100 L36 70 L11 88Z',across(-36,36,gold));
          shape('M0 79 L10 95 L0 109 L-10 95Z','#225771',lit,1.5);
        }
        if(resonant){
          shape('M0 10 L17 74 L0 96 L-17 74Z',across(-17,17,alloy),'#e1f4f6');
          shape('M0 30 L4 73 L0 87 L-4 73Z',inlay,null);
          shape('M-15 94H15V134H-15Z',across(-15,15,alloy));
          for(const y of [101,109,126])line([[-14,y],[14,y]],mounted?'#f8c46a':inlay,3);
          return;
        }
        const drift=motion*Math.sin(time*4)*.07;
        place(-7,118,.36+drift+.15*cock+.45*lunge,1,()=>{
          const red=mounted?'#2c6378':'#a53521';
          shape('M0 0 Q-29 30 -8 88 L-20 72 L-13 107 Q-48 54 -9 -4Z',red,'#48271f');
          shape('M-8 1 Q-44 49 -24 83 L-37 73 L-38 91 Q-58 33 -12 -2Z',red,'#572e25');
          shape('M-8 6 Q-26 33 -14 69 M-14 7 Q-44 39 -37 65',null,mounted?'#76c8d9':'#eb8052',2.5);
        });
      });
    }

    function bow(){
      const reset=a?ease((after-.12)/.30):1;
      const prepare=a?.repeat?ease((t-.045)/.18):ease(t/(contact*.78));
      const fired=!!a?.struck;
      const pull=fired?1-reset:prepare;
      const release=fired?ease(after/.075):0;
      const tension=pull*(1-release);
      const bowX=reach*.60-(70-27*compact)*pull,bowY=bottom-209-73*pull;
      const anchorX=bowX+118+tension*24;
      const slack=fired?1-release+reset:1;
      const nockX=anchorX+44*slack+(82-36*compact)*tension;
      const nockY=bowY+46+(68-27*compact)*tension;
      const span=324-16*tension;
      // Both flexible limbs end at the same anchors used by the string.
      place(bowX,bowY,0,1,()=>{
        const wood=across(-26,125,resonant?alloy:['#482919','#d39851','#754223','#e1b66d','#63321e']);
        for(const sign of [-1,1]){
          ctx.save();ctx.scale(1,sign);
          const end=anchorX-bowX;
          ctx.beginPath();ctx.moveTo(-14,-36);
          ctx.bezierCurveTo(-29,-146,50+tension*52,-197,end-11,-span+44);
          ctx.quadraticCurveTo(end-2,-span+26,end-8,-span-9);
          ctx.lineTo(end+3,-span-7);
          ctx.bezierCurveTo(end+24,-span+77,5+tension*41,-166,14,-36);
          ctx.closePath();ctx.fillStyle=wood;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=ink;ctx.stroke();
          ctx.beginPath();ctx.moveTo(-6,-47);ctx.bezierCurveTo(-16,-148,66+tension*48,-213,end-5,-span+38);
          ctx.strokeStyle=resonant?inlay:'#f3ce83';ctx.lineWidth=3;ctx.stroke();
          place(end,-span,0,1,()=>shape('M-12 -18 L2 -13 L5 11 L-7 14Z',across(-12,4,gold)));
          shape('M-17 -57 L-16 -101 L0 -133 L15 -89 L17 -57Z',across(-17,17,green),brass,2);
          shape('M-10 -81 L0 -112 L8 -81 L0 -68Z',brass,null);
          shape('M-19 -64 L19 -64 L18 -49 L-18 -49Z',across(-18,18,gold));
          if(resonant){
            shape('M-19 -49L-22 -110L0 -146L21 -111L19 -49Z',across(-22,21,alloy));
            for(const y of [-111,-93,-75])dot(0,y,6,'#122537',inlay);
            line([[-18,-57],[18,-57]],inlay,3);
          }
          ctx.restore();
        }
        shape('M-15 -52 L14 -52 L17 52 L-14 52Z',across(-16,16,hide));
        for(let i=-4;i<=4;i++)line([[-15,i*10-4],[15,i*10+3]],'#b28853',2);
      });
      emitter(bowX+16,bowY-56);
      // Keep the arrow on the string as the bow bends and re-nocks.
      const string=[[anchorX,bowY-span],[nockX,nockY],[anchorX,bowY+span]];
      line(string,'#392c22',3.2);line(string,'#f5e7b4',1.6);
      if(!fired||reset>.05){
        const dx=bowX+16-nockX,dy=bowY-56-nockY;
        const arrowAngle=Math.atan2(dy,dx),length=Math.hypot(dx,dy)+77;
        place(nockX,nockY,arrowAngle,1,()=>{
          ctx.globalAlpha=fired?reset:a?.repeat?ease(t/.06):1;
          line([[0,0],[length,0]],'#402919',8);
          line([[0,0],[length,0]],'#d4a562',5);
          line([[0,1.5],[length,1.5]],'#ffe8b3',1.2);
          for(const k of [-1,1]){
            ctx.save();ctx.scale(1,k);
            shape('M15 3 L34 16 Q71 14 92 3Z','#e4d8b3','#553d28',1);
            shape('M20 4 L35 14 L55 12 L45 4Z','#a64732',null);
            for(let j=0;j<4;j++)line([[48+j*7,4],[59+j*7,10-j*1.5]],'#b89367',1);
            ctx.restore();
          }
          place(length,0,0,1,()=>{
            shape('M-12 0 L-22 -12 L17 0 L-22 12Z','#9daaa5',ink,1.6);
            shape('M-13 0 L-19 9 L15 0Z','#eff4dc',null);
          });
        });
      }
    }

    function staff(){
      const light=type==='storm'?'#8cf1ff':type==='warden'?'#aaed88':'#e0b2ff';
      const deep=type==='storm'?'#3260a8':type==='warden'?'#26735c':'#7946a3';
      const spell=Math.max(brace,cock,strike,hero.meteor?1:1-clamp((time-(hero.skillSwing??-10))/.68));
      const x=reach+(25-18*compact)*cock-(64-34*compact)*strike;
      const rest=-.305+.118*compact;
      const angle=rest+(-.095-rest)*cock+(-.645+.27*compact-rest)*strike;
      place(x,bottom-107-34*cock+12*strike,angle,1.15-.13*compact,()=>{
        emitter(0,-292);
        if(spell>0){
          const glow=ctx.createRadialGradient(0,-292,6,0,-292,83);
          glow.addColorStop(0,'#fffae4');glow.addColorStop(.34,light);glow.addColorStop(1,light+'00');
          ctx.globalAlpha=spell*.88;
          dot(0,-292,83,glow,null);
          ctx.globalAlpha=1;
        }
        shape('M-13 720 L-11 -217 L-22 -251 L0 -267 L22 -251 L11 -217 L13 720Z',across(-14,14,hide));
        for(const y of [-211,-199,-76,55,115])place(0,y,0,1,()=>{
          shape('M-14 -6 L14 -6 L14 5 L-14 5Z',across(-14,14,gold));
        });
        shape('M0 -210 Q-60 -253 -39 -301 Q-38 -262 0 -248 Q38 -262 39 -301 Q60 -253 0 -210Z',across(-45,45,gold));
        shape('M0 -349 L28 -293 L0 -244 L-28 -293Z',gradient(0,-349,20,-246,['#fffcdf',light,deep]),lit,2);
        shape('M0 -348 L-11 -294 L0 -248 L-28 -293Z','#ffffff99',null);
        shape('M0 -348 L28 -293 L0 -248 L10 -294Z',deep,null);
        shape('M0 -181 L7 -153 L0 -115 L-7 -153Z',light,brass);
        if(resonant){
          shape('M-12 -70L-13 -218L-44 -256L-44 -311L-33 -324L-32 -261L0 -234L32 -261L33 -324L44 -311L44 -256L13 -218L12 -70Z',across(-36,36,alloy));
          line([[-38,-303],[-38,-261],[0,-226],[38,-261],[38,-303]],light,3);
          for(const y of [-190,-179,-168,-157])line([[-8,y],[8,y]],light,4);
        }
        if(spell>0){
          ctx.globalAlpha=spell*.82;
          dot(0,-292,13,'#fffee6',null);
          shape('M0 -353 L-39 -293 L0 -235 L39 -293Z',null,light,2);
        }
      });
    }

    ctx.save();ctx.translate(w/2,h/2);ctx.scale(scale,scale);
    if(lift){
      const d=parry?.direction||g.parryResult.direction,side=d==='left'?-1:d==='right'?1:0;
      ctx.translate(44*side*lift,-(side?36:92)*lift);
      ctx.rotate(.14*side*lift*motion);
    }
    const settle=hero.recovery?Math.sin(Math.PI*hero.recovery.left/hero.recovery.total):0;
    ctx.translate(0,bob+dip+motion*settle*16-(type==='ranger'?brace*54:0)-(mobile?28:0));
    ctx.lineJoin='round';ctx.lineCap='round';
    if(MarchGame.forms[type])spirit();
    else if(type==='guard')sword();
    else if(type==='ranger')bow();
    else if(type==='spearman'||type==='knight')pole();
    else staff();
    ctx.restore();
    return origin;
  }
  return {draw};
})();
