// First-person foreground, drawn in a 720-unit camera frame. Hands, wrists
// and props share animated anchors, independent of device pixel ratio.
const HeroHands=(()=>{
  const paths=new Map(),clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
  function draw(view,ctx,hero,w,h){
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
    const swing=a?ease((after+.135)/.21):0;
    const follow=a?ease((after-.095)/(a.duration-contact-.095)):0;
    const cock=ready*(1-swing),strike=swing*(1-follow);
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
    const skin=['#f9d6a2','#e9b17e','#bd7950','#8a4a31'];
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

    // The cuff tapers into the actual wrist, not the centre of the prop.
    function forearm(x,y,side,size,armour=true){
      const dx=side*Math.min(W*.42,500)-x,dy=H*.64-y;
      place(x,y,Math.atan2(-dx,dy),size,()=>{
        shape('M-20 -6 Q-38 45 -55 205 L-86 1600 L86 1600 L54 192 Q30 42 20 -6Z',across(-56,56,green));
        for(let i=0;i<5;i++)place(0,183+i*35,i%2?-.17:.14,1,()=>{
          shape('M-52 -13 Q-15 22 53 -7 L56 4 Q-18 39 -52 -13Z','#16292199',null);
          shape('M-48 -9 Q-2 13 48 -6',null,'#90a078',1.4);
        });
        shape('M-26 4 L-37 61 L-53 161 Q4 208 54 164 L36 55 L25 4Z',across(-50,50,hide));
        shape('M-28 30 L-45 146 L-10 178 L34 158 L45 139 L28 31 Q0 45 -28 30Z',across(-43,47,armour?metal:green));
        shape('M-20 49 L-34 142 L-12 160 L-13 65 L17 47Z','#fffae42b',null);
        shape('M-21 43 L-36 142 L-10 167 L28 150 L37 137 L21 45',null,brass,2);
        shape('M-11 64 L13 103 L-10 143 L-24 101Z','#233c36',brass,2);
        shape('M-11 74 L-1 102 L-10 131 L-16 102Z',brass,null);
        for(const s of [-1,1]){stud(s*23,57);stud(s*29,136);}
        shape('M-30 8 Q-8 24 30 7 L34 34 Q2 52 -34 34Z',across(-34,34,hide));
        shape('M-32 26 Q0 43 32 26 L34 35 Q-2 53 -34 35Z',across(-34,34,gold));
        shape('M-29 14 Q-1 28 30 14',null,'#e6b979',1.4);
        stud(-16,24);stud(16,24);
      });
    }
    // Segmented fingers, leather palm and overlapping thumb. Local Y follows
    // the handle. Mirroring the palm keeps the thumbs on opposite sides.
    function fist(x,y,angle,side,size=1){
      const X=side*36,Y=26;
      forearm(x+size*(X*Math.cos(angle)-Y*Math.sin(angle)),y+size*(X*Math.sin(angle)+Y*Math.cos(angle)),side,size,['guard','knight','spearman'].includes(type));
      return front=>{
        place(x,y,angle,size,()=>{
          ctx.scale(side,1);
          if(!front){
            shape('M-25 -24 Q-28 -44 -5 -45 Q15 -48 32 -28 Q55 -14 60 23 Q50 52 23 52 L-3 41 L-26 23Z',across(-22,52,hide));
            return;
          }
          shape('M-17 -35 Q-6 -43 15 -34 Q51 -22 58 15 L53 31 Q38 50 20 47 L-8 36 L-24 13Z',gradient(0,-26,20,42,hide));
          shape('M15 -24 Q35 -21 50 10 L50 28 L32 41 L6 30 L8 3Z',gradient(8,-20,38,37,green),'#37271c');
          shape('M18 -15 Q37 -9 46 12 L45 26 L32 35 L15 28',null,'#bb905e',1.5);
          stud(37,20,3);
          for(let i=3;i>=0;i--){
            const y=[-29,-11,7,24][i],s=[1.04,1.08,1,.84][i];
            place([0,-2,0,3][i],y,[.06,.015,-.055,-.12][i],s,()=>{
              shape('M-25 -5 Q-23 -10 -13 -10 L3 -11 Q12 -11 17 -6 L22 2 Q20 9 13 10 L-12 10 Q-24 10 -25 3Z',gradient(-2,-10,-4,11,skin),'#572f22',1.4);
              shape('M-23 1 L-14 5 Q-7 5 -5 3 L-4 7 L-14 8 Q-22 7 -23 1Z','#88432986',null);
              shape('M-16 -7 Q-10 -9 -4 -7 M0 -7 L8 -7',null,'#ffe4b9',1.6);
              shape('M-5 -7 Q-8 -1 -4 5 M-2 -4 Q-4 0 -2 2',null,'#945436',1);
              shape('M11 -9 Q19 -9 23 0 L21 8 L13 10 L8 6 Q13 0 11 -9Z',across(9,23,hide),'#49291c',1);
            });
          }
          shape('M31 8 Q17 9 11 -4 L-15 -20 Q-23 -26 -20 -36 Q-17 -44 -6 -42 L17 -33 Q36 -24 39 -10Z','#391d1999',null);
          shape('M36 -1 Q23 2 14 -8 L2 -19 L-14 -25 Q-23 -28 -20 -37 Q-17 -45 -7 -44 L13 -38 Q26 -34 33 -21 L41 -12Z',gradient(12,-40,1,-10,skin),'#5b3225',1.6);
          shape('M-17 -36 Q-17 -42 -10 -41 L-1 -37 L-5 -29 L-14 -31 Q-18 -32 -17 -36Z','#f3c698','#b27251',1);
          shape('M-13 -39 L-6 -37 M7 -37 Q16 -35 20 -29',null,'#ffe6b9',1.7);
          shape('M4 -23 Q7 -27 8 -32 M8 -22 L11 -27',null,'#995437',1.1);
          shape('M29 -25 Q42 -19 49 -5 L45 12 L29 7 L23 -5Z',across(21,48,hide));
          shape('M28 -18 L26 -5 L32 3 L43 7',null,'#d4a669',1.5);
        });
      };
    }

    function grip(x,y,angle,side,size,object){
      const fingers=fist(x,y,angle,side,size);
      fingers(false);place(x,y,angle,size,object);fingers(true);
    }

    function sword(){
      const cut=strike*(a?.slot==='secondary'?1.25:1);
      const x=Math.min(W*.235,330)+64*cock-318*cut,y=H*.218-46*cock+22*cut;
      const angle=-.29+cock*.9-1.41*cut;
      const moving=hero.chargeLeft>0;
      // The inside of the shield is recessed behind the supporting hand.
      const cover=Math.max(lift,brace,hero.chargeLeft>0?clamp(hero.chargeLeft*4):0);
      const sx=-Math.min(W*.27,384)-20*cut+98*cover,sy=H*.275-32*cock-76*cover;
      place(sx,sy,-.16,.98,()=>{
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
      grip(sx,sy,-.14,-1,.94,()=>{
        shape('M-13 -75 L13 -75 L13 73 L-13 73Z',across(-13,13,hide));
      });
      grip(x,y,angle,1,1.22,()=>{
        shape('M-13 -63 L13 -63 L13 69 L-13 69Z',across(-13,13,hide));
        for(let j=-54;j<69;j+=8)line([[-12,j],[12,j-6]],'#bd8c51',1.6);
        shape('M-17 57 L17 57 L21 76 L0 92 L-21 76Z',across(-21,21,gold));
        shape('M-10 72 L0 64 L10 72 L0 82Z','#205452',lit,1.4);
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
      if(a&&Math.abs(after)<.105&&motion){
        ctx.save();ctx.globalAlpha=.6*(1-Math.abs(after)/.105);
        shape('M360 -183 Q116 -245 -225 123 Q70 -235 360 -183Z','#fff0b7',null);ctx.restore();
      }
    }

    function pole(){
      const mounted=type==='knight',rush=mounted&&hero.chargeLeft>0?clamp((2-hero.chargeLeft)*3)*clamp(hero.chargeLeft*5):0;
      const lunge=Math.max(strike,rush);
      const rear=[Math.min(W*.235,334)+cock*65-lunge*123,H*.257+cock*31-lunge*78];
      const tip=[-226+cock*160+232*lunge+75*brace,35+cock*49-40*lunge-72*brace];
      const dx=tip[0]-rear[0],dy=tip[1]-rear[1],len=Math.hypot(dx,dy);
      const angle=Math.atan2(dx,-dy),q=.66-.14*lunge;
      const front=[rear[0]+dx*q,rear[1]+dy*q];
      if(mounted){
        place(-85,H*.5-bob-dip+(mobile?28:0),0,1,()=>{
          shape('M-102 10 L-76 -87 L-69 -145 L-41 -104 Q0 -119 38 -103 L67 -145 L72 -86 L102 10Z',across(-90,90,['#533822','#967355','#b9986b','#61432e']));
          shape('M-38 -98 Q0 -130 28 -101 L11 -74 L30 -80 L7 -42 L17 -13 L-12 10 L-29 -62 L-14 -55Z','#3d2a20');
          shape('M-78 -75 Q0 -33 78 -75',null,'#352119',14);
          shape('M-78 -78 Q0 -36 78 -78',null,brass,3);
        });
        const base=H*.5-bob-dip+(mobile?28:0);
        for(const side of [-1,1]){
          const rein=[[-235,H*.28],[-185,base-40],[-85+side*77,base-78]];
          line(rein,ink,13);line(rein,'#71432a',9);
          stud(-85+side*77,base-78,6);
        }
        grip(-235,H*.28,-.5,-1,1,()=>shape('M-9 -43 L9 -43 L9 52 L-9 52Z',across(-9,12,hide)));
      }
      const backHand=fist(...rear,angle,1,1.26-.24*lunge);
      const frontHand=mounted?null:fist(...front,angle,-1,.89-.13*lunge);
      backHand(false);frontHand?.(false);
      place(...rear,angle,1,()=>{
        const end=-len+98*(1-.36*lunge);
        ctx.beginPath();ctx.moveTo(-24,W);ctx.lineTo(-7,end);ctx.lineTo(7,end);ctx.lineTo(24,W);ctx.closePath();
        ctx.fillStyle=across(-14,14,resonant?alloy:['#251c19','#88512e','#d3a269','#8a5335','#38211b']);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.stroke();
        for(const loc of mounted?[0]:[0,-len*q]){
          for(let j=-6;j<7;j++){
            const y=loc+j*9,r=loc?11:14;
            line([[-r,y+3],[r,y-3]],'#402a20',9);
            line([[-r,y],[r,y-6]],'#95643b',1.5);
          }
          for(const offset of [-61,61])line([[-14,loc+offset],[14,loc+offset]],brass,5);
        }
      });
      place(...tip,angle,1-.36*lunge,()=>{
        shape('M0 0 L23 75 L12 102 L-12 102 L-23 75Z',across(-22,22,metal),ink,2);
        shape('M0 2 L-15 76 L0 98Z','#ebefda',null);
        shape('M0 2 L16 76 L0 98Z','#70858b',null);
        shape('M0 17 L3 79 L0 93 L-3 78Z','#fffacf',null);
        shape('M-11 94 L11 94 L13 132 L-13 132Z',across(-13,13,gold));
        shape('M-14 102 L14 102 L14 122 L-14 122Z',mounted?'#164563':'#913c23');
        stud(0,112);
        if(resonant){
          shape('M0 10 L17 74 L0 96 L-17 74Z',across(-17,17,alloy),'#e1f4f6');
          shape('M0 30 L4 73 L0 87 L-4 73Z',inlay,null);
          shape('M-15 94H15V134H-15Z',across(-15,15,alloy));
          for(const y of [101,109,126])line([[-14,y],[14,y]],mounted?'#f8c46a':inlay,3);
          return;
        }
        const drift=motion*Math.sin(time*4)*6;
        place(10,114,drift*.018,1,()=>{
          shape('M0 0 Q43 23 71 2 L57 22 L77 25 Q28 36 0 14Z',mounted?'#2c6378':'#b04029','#632d20');
          shape('M1 6 Q30 24 57 15',null,'#ffcc77',2);
        });
      });
      frontHand?.(true);backHand(true);
    }

    function bow(){
      const reset=a?ease((after-.14)/.29):1;
      const prepare=a?.repeat?ease((t-.045)/.18):ease(t/contact);
      const draw=a&&!a.struck?prepare:0;
      const relax=a&&a.struck?1-reset:0;
      const pull=draw+relax;
      const bowX=-Math.min(195,W*.16)+pull*77,bowY=H*.18-57*pull;
      const nockX=bowX+190+pull*172,nockY=bowY+15+pull*44;
      const release=a&&a.struck?ease(after/.075):0;
      const tension=draw+relax*(1-release);
      const anchorX=bowX+121+tension*31;
      const sx=nockX+(anchorX-nockX)*release,sy=nockY-(42+pull*10)*release;
      const hookX=nockX+relax*36,hookY=nockY+relax*18;
      const span=337-30*tension;
      const left=fist(bowX,bowY,-.1,-1,.95);
      left(false);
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
      left(true);
      forearm(hookX+55,hookY+19,1,1.12,false);
      const string=[[anchorX,bowY-span],[sx,sy],[anchorX,bowY+span]];
      line(string,'#392c22',3.2);line(string,'#f5e7b4',1.6);
      // The shaft and the drawing fingers meet at the same moving nock.
      if(!a||!a.struck||reset>.15){
        const dx=bowX+16-nockX,dy=bowY-56-nockY;
        const arrowAngle=Math.atan2(dy,dx),length=Math.hypot(dx,dy)+68;
        place(nockX,nockY,arrowAngle,1,()=>{
          ctx.globalAlpha=a?.struck?reset:a?.repeat?ease(t/.06):1;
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
      const open=relax*release+(a?.repeat?1-prepare:0);
      place(hookX,hookY,.17,1.13,()=>{
        shape('M20 -27 Q41 -33 68 -4 L78 28 L49 45 Q25 49 9 28 L-2 0Z',gradient(17,-27,45,43,hide));
        shape('M37 -17 Q63 -9 68 14 L56 34 L35 33 L21 13Z',across(24,72,green),brass,1.5);
        stud(55,14);
        for(let i=3;i>=0;i--){
          place(28,[ -18,3,18,30 ][i],(.16-i*.15)+open*(1.5-i)*.24,1-i*.065,()=>{
            ctx.scale(1+.6*open,1);
            shape('M7 -7 Q-5 -11 -23 -10 Q-36 -10 -37 0 Q-37 9 -27 9 L-5 9 Q10 10 11 1Z',gradient(0,-10,0,10,skin),'#502d1f',1.5);
            shape('M-28 -5 L-21 -5 Q-18 0 -21 4 L-29 4 Q-35 0 -28 -5Z','#f0c49c','#b76b4c',1);
            shape('M-12 -7 Q-15 -1 -12 6 M-8 -5 L-9 3',null,'#a46343',1);
            shape('M-4 -8 Q9 -13 13 2 L7 9 L-3 8Q1 1 -4 -8Z','#714429');
          });
        }
        shape('M59 -5 L40 -10 L26 -20 L11 -23 Q3 -24 5 -32 Q7 -38 17 -38 L41 -33 Q53 -29 59 -5Z',gradient(15,-38,15,-12,skin),'#582d1f');
        shape('M9 -34 L17 -34 L20 -27 L12 -26 Q6 -27 9 -34Z','#f4c69e','#b76b4c',1);
      });
    }

    function staff(){
      const light=type==='storm'?'#8cf1ff':type==='warden'?'#aaed88':'#e0b2ff';
      const deep=type==='storm'?'#3260a8':type==='warden'?'#26735c':'#7946a3';
      const spell=Math.max(brace,cock,strike,hero.meteor?1:1-clamp((time-(hero.skillSwing??-10))/.68));
      const x=Math.min(W*.226,314)+36*cock-51*strike;
      grip(x,H*.206-23*cock+47*strike,-.14+.38*cock-.45*strike,1,1.15,()=>{
        shape('M-12 210 L-11 -217 L-22 -251 L0 -267 L22 -251 L11 -217 L12 210Z',across(-14,14,hide));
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
      const px=-Math.min(338,W*.25)+52*strike,py=H*.255-66*spell;
      forearm(px-16,py+31,-1,1.08,false);
      place(px,py,.28-.22*spell,1.12,()=>{
        for(let j=0;j<4;j++){
          const length=[.72,.94,1,.88][j];
          place(-29+j*17,-7,(j-1.7)*(.16+.08*spell),length,()=>{
            shape('M-8 8 L-9 -27 L-5 -53 Q-3 -62 3 -63 L13 -62 Q20 -61 18 -55 L9 -49 L8 -27 L11 10Z',across(-10,13,skin),'#532e23');
            shape('M-8 -30 L8 -32 M-5 -47 L7 -49',null,'#935338',1.3);
            shape('M-10 -13 L10 -16 L11 6 L-9 5Z',across(-9,11,hide));
          });
        }
        shape('M-36 -10 L-1 -14 L25 -18 L33 -2 L47 -15 Q58 -23 62 -15 Q66 -9 57 -3 L39 24 L9 45 L-26 42 L-40 9Z',gradient(0,-16,6,35,skin));
        shape('M-39 -6 L-15 -13 L21 -11 L36 6 L42 19 L9 45 L-29 41 L-41 8Z',across(-38,38,hide));
        shape('M-32 -3 L10 -5 L24 13 L4 37 L-26 30Z',across(-31,29,green),brass);
        shape('M-8 0 L5 13 L-9 29 L-20 14Z',light,brass);
        if(spell>0){
          ctx.globalAlpha=spell;
          const glow=ctx.createRadialGradient(0,-91,2,0,-91,50);
          glow.addColorStop(0,'#fffae4');glow.addColorStop(.34,light);glow.addColorStop(1,light+'00');
          dot(0,-91,50,glow,null);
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
    if(type==='guard')sword();
    else if(type==='ranger')bow();
    else if(type==='spearman'||type==='knight')pole();
    else staff();
    ctx.restore();
  }
  return {draw};
})();
