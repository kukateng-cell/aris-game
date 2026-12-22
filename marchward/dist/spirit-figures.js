// Right-handed local rig, shared by the hall, the training demo and the field.
// X is lateral, Y is height and the animal faces positive Z.
const SpiritFigures=(()=>{
  const sides=[-1,1],dark='#182837',gold='#dfa04b',pale='#ffe29b',ivory='#fff0d3';
  function build(type,resonant,{joint,face,rings,rod}){
    const light=resonant?'#d1fff6':MarchGame.forms[type].color;
    const metal=resonant?'#5abfba':gold;
    const body='body',head='skull';
    joint(body,'base',[0,0,0]);
    function oval(b,x,y,z,w,h,d,col,n=8){
      rings(b,[[-.98,.19],[-.6,.81],[.12,1],[.72,.72],[1,.14]].map(([v,r])=>[y+h*v,w*r,d*r,z,x]),col,n);
    }
    function jewel(b,x,y,z,r,col=light){
      rings(b,[[y-r,r*.08,r*.05,z,x],[y,r*.7,r*.68,z,x],[y+r,r*.04,r*.08,z,x]],col,5);
    }
    function spike(b,a,bend,end,width,col,tip=col){
      rod(b,a,bend,width,width*.68,col);rod(b,bend,end,width*.69,.004,tip);
    }
    function eye(b,s,x,y,z,r){
      oval(b,s*x,y,z,r*1.35,r,.55*r,dark,6);
      oval(b,s*x,y,z+.37*r,r*.82,r*.77,r*.48,light,6);
      oval(b,s*x,y,z+.84*r,r*.25,r*.68,.15*r,dark,5);
      jewel(b,s*(x-r*.21),y+.32*r,z+.96*r,r*.2,ivory);
    }
    function crest(b,x,y,z,r){
      jewel(b,x,y,z,r,metal);jewel(b,x,y,z+r*.23,r*.74,dark);
      jewel(b,x,y,z+r*.45,r*.52);
    }
    function pawLegs(width,front,y,length,r,col,boot){
      for(const s of sides)for(const i of sides){
        const key='leg'+s+':'+i;
        joint(key,body,[s*width,y,i*front]);
        const knee=i===1?-.08:.12;
        rod(key,[0,0,0],[0,-length*.53,knee],r,r*.72,col,7);
        joint(key+'Foot',key,[0,-length*.53,knee]);
        const foot=key+'Foot',end=[0,-length*.47,-knee];
        rod(foot,[0,0,0],end,r*.7,r*.44,boot);
        rod(foot,[0,-length*.21,-knee*.46],[0,-length*.26,-knee*.55],r*.72,r*.66,metal);
        oval(foot,0,end[1],end[2]+.04,r*.78,.105,r*.96,boot,7);
        for(const dx of [-1,0,1])rod(foot,[dx*r*.32,end[1],end[2]+r*.59],[dx*r*.46,end[1]-.07,end[2]+r*1.32],r*.20,.007,pale,5);
      }
    }
    if(type==='wolf'||type==='fox'){
      const fox=type==='fox',fur=fox?'#ec662d':'#a6c8dd',ruff=fox?'#ffe2b7':'#e0f5fc',shade=fox?'#85263a':'#354f78';
      oval(body,0,.81,0,.415,.43,.79,fur,10);
      pawLegs(.255,.46,.81,.72,.186,fur,shade);
      oval(body,0,1,.45,.441,.507,.478,ruff);
      for(const s of sides){
        for(let i=0;i<4;i++)rod(body,[s*.23,1.28-i*.13,.48],[s*(.50-i*.043),1.20-i*.18,.20-i*.02],.151,.005,i===1?fur:ruff);
        rod(body,[s*.02,.73,.88],[s*.40,1.17,.57],.046,.063,shade);
        rod(body,[s*.02,.75,.91],[s*.43,1.19,.56],.018,.02,metal);
      }
      crest(body,0,.74,.91,.15);
      joint(head,body,[0,1.31,.65]);
      oval(head,0,.05,.08,.41,.36,.41,fur,10);
      for(const s of sides){
        const height=fox?.72:.59;
        rings(head,[[.18,.174,.14,.03,s*.225],[.36,.135,.094,.012,s*.29],[height,.008,.015,-.03,s*.37]],shade,6);
        face(head,[[s*.12,.27,.162],[s*.39,.28,.112],[s*.365,height-.042,.02]],fur);
        face(head,[[s*.185,.29,.164],[s*.344,.31,.136],[s*.35,height-.11,.055]],fox?'#ffac8c':'#8bc2dd');
        for(let i=0;i<3;i++)rod(head,[s*.235,.067-i*.083,.20],[s*(.53-.032*i),.03-i*.137,.033],.146,.006,i===0?fur:ruff);
        rod(head,[s*.071,.089,.46],[s*.31,.144,.319],.036,.086,shade);
        eye(head,s,.181,.04,.431,.074);
        rod(head,[s*.05,.125,.45],[s*.27,.22,.318],.045,.015,ruff);
        rod(head,[s*.09,-.12,.40],[s*.37,-.04,.315],.078,.036,ruff);
      }
      rings(head,[[-.23,.128,.16,.41],[-.13,.208,.239,.445],[.009,.11,.17,.42]],ruff,8);
      oval(head,0,-.071,.645,.098,.068,.067,dark,7);
      rod(head,[-.10,-.162,.62],[.10,-.162,.62],.012,.012,shade);
      crest(head,0,.22,.414,.102);
      for(const i of fox?[-1,0,1]:[0]){
        const tail='tail'+i,x=i*.83;
        joint(tail,body,[i*.15,.83,-.51]);
        const mid=[x*.64,fox?.26:-.11,-.56],high=[x,fox?.87:-.036,-.97];
        if(fox){
          rings(tail,[[0,.102,.13,0],[.30,.22,.215,-.51,x*.56],[.62,.237,.233,-.76,x*.78],[.93,.163,.173,-.89,x]],fur,9);
          rings(tail,[[.84,.197,.20,-.869,x*.94],[1.06,.125,.124,-.941,x*1.11],[1.32-.15*Math.abs(i),.006,.007,-.863,x*1.06]],ruff);
          for(const s of sides)rod(tail,[s*.115+x*.75,.59,-.68],[s*.242+x*.995,.915,-.87],.089,.009,fur);
          continue;
        }
        rod(tail,[0,0,0],mid,.106,.225,shade,8);
        rod(tail,mid,high,.225,.233,fur,8);
        spike(tail,high,[x*1.15,high[1]+.21,-1.05],[x*1.04,high[1]+.48,-.953],.236,ruff,fox?light:ruff);
        rod(tail,[x*.92,high[1]-.09,-.91],[x*.95,high[1]-.052,-.945],.24,.242,metal,8);
      }
    }else if(type==='tortoise'){
      const shell='#17463f',jade='#318174';
      pawLegs(.438,.44,.52,.41,.265,jade,shell);
      oval(body,0,.6,0,.787,.422,.888,'#ad7b43',10);
      rings(body,[[.525,.85,.93],[.63,.88,.988],[.69,.843,.91]],metal,12);
      rings(body,[[.65,.86,.955],[.98,.71,.737],[1.24,.365,.402]],shell,12);
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,ray=(r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r*1.13];
        rod(body,ray(.84,.697),ray(.366,1.23),.024,.015,metal);
        const b=a+.314;
        oval(body,Math.sin(b)*.681,.946,Math.cos(b)*.75,.126,.104,.128,jade,6);
      }
      rings(body,[[1.16,.49,.44],[1.26,.45,.4]],metal,8);
      rings(body,[[1.22,.325,.21],[1.78,.29,.17],[1.91,.16,.12]],'#455763',6);
      for(const s of sides){
        rod(body,[s*.267,1.25,0],[s*.215,1.77,0],.04,.036,metal);
        crest(body,0,1.506,.163*s,.153);
      }
      rings(body,[[1.75,.353,.24],[1.83,.34,.23],[1.93,.12,.1]],metal);
      joint(head,body,[0,.65,.75]);
      oval(head,0,0,.235,.33,.28,.351,jade);
      oval(head,0,-.132,.42,.244,.108,.202,'#e8bf7d');
      for(const s of sides){
        eye(head,s,.157,.059,.529,.065);
        rod(head,[s*.061,.119,.555],[s*.30,.185,.355],.036,.065,shell);
        rod(head,[s*.21,.136,.143],[s*.35,.35,-.041],.085,.002,pale);
      }
      crest(head,0,.22,.431,.081);
    }else if(type==='crane'){
      oval(body,0,1,-.10,.378,.35,.63,ivory);
      for(const s of sides){
        const leg='stilt'+s;
        joint(leg,body,[s*.115,.85,0]);
        rod(leg,[0,0,0],[0,-.43,-.083],.076,.039,dark);
        rod(leg,[0,-.43,-.083],[0,-.818,.03],.04,.026,'#974a2c');
        for(const i of [-1,0,1])rod(leg,[0,-.81,.031],[i*.088,-.84,.218],.026,.008,metal);
        const wing='wing'+s;joint(wing,body,[s*.235,1.11,.154]);
        rod(wing,[0,0,0],[s*.66,.246,-.12],.159,.09,ivory);
        for(let i=0;i<10;i++){
          const t=i/9,a=[s*(.05+.59*t),.212*t,-.09*t],b=[s*(.27+1.09*t),-.212+.72*t,-.72+.24*t];
          const mid=a.map((v,k)=>v*.37+b[k]*.63);
          spike(wing,a,mid,b,.11,i%2?'#cfdfeb':ivory,i%2?'#20344c':'#3d5060');
        }
        rod(wing,[s*.26,.121,.084],[s*.725,.297,-.06],.047,.033,metal);
        jewel(wing,s*.622,.266,.008,.075);
        for(let i=0;i<3;i++)rod(body,[s*i*.072,1,-.54],[s*(.115+i*.05),.815+i*.067,-1.04-i*.07],.086,.008,dark);
      }
      joint(head,body,[0,1.08,.29]);
      rings(head,[[-.11,.17,.19],[.23,.11,.116,.18],[.53,.091,.105,.083],[.77,.133,.134,.124]],ivory);
      rings(head,[[.23,.119,.131,.18],[.29,.116,.126,.159]],metal);
      oval(head,0,.762,.171,.172,.159,.208,ivory);
      oval(head,0,.872,.152,.143,.09,.15,'#e43e28');
      rod(head,[0,.75,.298],[0,.64,.882],.081,.005,'#d88932');
      for(const s of sides){
        rod(head,[s*.116,.734,.272],[s*.13,.71,-.068],.055,.02,dark);
        eye(head,s,.117,.761,.31,.043);
        spike(head,[s*.09,.777,.04],[s*.116,.739,-.145],[s*.16,.548,-.338],.044,dark,metal);
      }
    }else if(type==='automaton'){
      const copper='#b96033',steel='#34424c';
      rings(body,[[.54,.324,.258],[.65,.442,.321],[1.17,.555,.39],[1.31,.385,.321]],steel,8);
      for(const y of [.64,.74,1.16,1.25])rings(body,[[y,.511,.39],[y+.043,.511,.39]],metal);
      for(const s of sides){
        const limb='leg'+s;
        joint(limb,body,[s*.257,.69,0]);
        rod(limb,[0,0,0],[0,-.51,0],.166,.157,copper);
        rings(limb,[[-.67,.227,.298,.06],[-.59,.223,.29,.06],[-.46,.174,.183]],steel);
        rings(limb,[[-.494,.19,.202],[-.426,.193,.205]],metal);
        joint('cannon'+s,body,[s*.581,1.17,.045]);
        const b='cannon'+s;
        oval(b,0,.034,0,.24,.266,.265,copper);
        rod(b,[0,-.081,0],[0,-.29,.258],.14,.18,steel);
        for(const [z,r,col] of [[.03,.201,steel],[.205,.223,copper],[.365,.19,steel],[.512,.22,metal],[.652,.165,dark],[.676,.098,light]]){
          rod(b,[0,-.31,z],[0,-.31,z+(r<.18?.02:.133)],r,r,col,8);
        }
        if(s===1)for(const dir of sides){
          const z=dir*.39;
          rod(body,[0,.94,z*.77],[0,.94,z],.31,.30,copper,10);
          rod(body,[0,.94,z],[0,.94,z*1.08],.24,.235,metal,10);
          rod(body,[0,.94,z*1.08],[0,.94,z*1.15],.178,.171,dark);
          jewel(body,0,.94,z*1.16,.145,light);
        }
      }
      joint(head,body,[0,1.31,0]);
      rings(head,[[0,.251,.25],[.327,.308,.25],[.47,.212,.19]],copper);
      rings(head,[[.095,.311,.271],[.264,.339,.27]],steel);
      for(const s of sides){
        eye(head,s,.126,.18,.256,.083);
        rod(head,[s*.237,.287,.023],[s*.414,.533,-.054],.082,.012,metal);
      }
      jewel(head,0,.48,0,.108);
    }else if(type==='ray'){
      const violet='#57459f',night='#203461';
      oval(body,0,1,0,.527,.265,.785,night,10);
      oval(body,0,.904,.064,.486,.169,.76,'#a89ce3');
      for(const s of sides){
        const b='wing'+s;
        joint(b,body,[s*.286,1,.12]);
        for(let i=0;i<7;i++){
          const t=i/6;
          const a=[0,.102,-.67+t*1.07],mid=[s*(.42+t*.31),.087+.091*t,-.71+t*.833],end=[s*(.542+t*.797),.20+.315*t,-.927+t*.654];
          spike(b,a,mid,end,.161,i%2?night:violet,i===6?light:violet);
          jewel(b,mid[0],mid[1]+.106,mid[2],.027+i*.004,i%2?light:ivory);
        }
        spike(body,[s*.22,.97,.613],[s*.313,1.039,.796],[s*.321,1.234,.969],.074,violet,pale);
        eye(body,s,.222,1.034,.68,.066);
        rod(body,[s*.241,1.14,.403],[0,1.274,.06],.017,.022,metal);
        rod(body,[0,1.271,.066],[s*.182,1.173,-.431],.024,.015,light);
      }
      jewel(body,0,1.31,0,.16,light);
      joint('tail0',body,[0,1,-.54]);
      spike('tail0',[0,0,0],[0,.064,-.62],[0,.32,-1.29],.103,violet,light);
      jewel('tail0',0,.32,-1.24,.093);
    }else if(type==='dragon'){
      const teal='#13878a',scale='#164b64';
      // Follow the spine backwards from the crown to the caudal fin.
      const spine=[[0,1.43,.53],[0,1.17,.55],[.01,.894,.42],[.17,.683,.236],[.27,.649,-.065],
        [.245,.729,-.382],[.07,.869,-.579],[-.19,.993,-.743],[-.393,1.042,-.898],[-.52,1.17,-1.04],[-.524,1.382,-1.133]];
      let parent=body,prev=[0,0,0];
      for(let i=0;i<spine.length;i++){
        const name='spine'+i,pos=spine[i],r=.217-i*.011;
        joint(name,parent,pos.map((v,j)=>v-prev[j]));
        oval(name,0,0,0,r,.202-i*.006,r*1.06,i%2?teal:scale);
        if(i<4)oval(name,0,0,r*.55,r*.68,.172,r*.63,'#eedb9b');
        if(i>2)rod(name,[0,r*.53,0],[0,r+.17,-.133],r*.43,.001,i%2?metal:light,5);
        parent=name;prev=pos;
      }
      for(const s of sides)spike(parent,[0,0,0],[s*.121,.158,0],[s*.165,.359,-.048],.082,teal,light);
      joint(head,'spine0',[0,0,0]);
      oval(head,0,.04,.093,.333,.304,.31,teal);
      oval(head,0,-.068,.367,.223,.134,.263,'#60c7b9');
      oval(head,0,-.166,.36,.218,.068,.232,'#f7da9e');
      for(const s of sides){
        spike(head,[s*.158,.225,-.089],[s*.25,.43,-.245],[s*.31,.586,-.428],.082,metal,pale);
        rod(head,[s*.231,.381,-.191],[s*.419,.457,-.156],.04,.004,pale);
        for(let i=0;i<4;i++)rod(head,[s*.20,.181-i*.084,.061],[s*(.45-i*.032),.25-i*.17,-.29],.118,.004,i%2?teal:light);
        eye(head,s,.187,.06,.344,.073);
        rod(head,[s*.076,.109,.362],[s*.321,.181,.202],.039,.044,metal);
        rod(head,[s*.12,-.032,.547],[s*.17,.029,.608],.036,.024,scale);
        spike(head,[s*.155,-.074,.46],[s*.516,-.10,.39],[s*.679,.078,.278],.018,pale);
        spike('spine2',[s*.095,0,0],[s*.341,-.13,-.042],[s*.389,-.228,.296],.076,teal,metal);
      }
      crest(head,0,.242,.295,.087);
      jewel(body,0,.79,.955,.139);
    }
  }

  function pose(type,rot,offset,{time,step,moving,ev,attack,cast,wind,hit}){
    const float=type==='ray'||type==='dragon',strike=hit?attack:cast;
    const crouch=hit?0:Math.max(wind,attack);
    offset.body=[0,(float?.12*Math.sin(time*2.7):.019*Math.sin(time*2)+Math.abs(step)*.032)+ev*.14-.085*crouch,.21*strike-.086*crouch];
    rot.body=[.12*strike-.08*crouch,.07*step,float?Math.sin(time*2)*.073:0];
    rot.skull=[-.13*crouch+.26*strike,Math.sin(time*1.66)*.09,0];
    for(const s of sides){
      for(const i of sides){
        const key='leg'+s+':'+i;
        rot[key]=[step*i*s*.49,0,0];
        rot[key+'Foot']=[Math.max(0,step*i*s)*.65,0,0];
      }
      rot['leg'+s]=[s*step*.48,0,0];
      rot['cannon'+s]=[-.14-.44*strike+s*.15*step,0,s*.06];
      rot['stilt'+s]=[step*s*.57+ev*.88,0,0];
      rot['wing'+s]=[.05*step,0,s*(Math.sin(time*(moving?7:3))*.22+.42*crouch-.33*strike+.33*ev)];
    }
    for(let i=-1;i<=1;i++)rot['tail'+i]=[.116*Math.sin(time*3.5+i)+.22*cast,.186*Math.sin(time*2.65+i)+step*.112,0];
    for(let i=0;i<11;i++)rot['spine'+i]=[.051*Math.sin(time*3-i*.6),.157*Math.sin(time*3.6-i*.71),.017*step];
  }
  return {build,pose};
})();
