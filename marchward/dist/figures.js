// Articulated field figures. Local X points right, Y points up and Z points forward.
const FieldFigures=(()=>{
  const tau=Math.PI*2,models=new Map(),paints=new Map();
  const outfits={
    visitor:['#2d4961','#80f1e4','#dda459'],guard:['#963e34','#c49a4d','#85979d'],knight:['#375d80','#d1ae67','#98a7af'],
    spearman:['#ac773d','#e7c78b','#72898c'],ranger:['#42694d','#b4a471','#625447'],
    mage:['#67598c','#d6b479','#a9aad4'],warden:['#466e59','#ccaf72','#92bf87'],
    storm:['#315d73','#b9d4ca','#79bcce']
  };
  const iron='#4f6269', leather='#634732', wood='#79563a',skin='#bf926d';
  function makeModel(type,general=false,resonant=false){
    const [cloth,trim,metal]=general?['#b82e2c','#ffcb65','#4e4248']:(outfits[type]||[]),mounted=type==='knight',archer=type==='ranger';
    const armored=['guard','knight','spearman'].includes(type),caster=!armored&&!archer;
    const parts=[],bones={};
    function joint(name,parent,offset){bones[name]={parent,offset,faces:[]};parts.push(name);}
    function face(bone,points,color){
      const [a,b,c]=points,u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
      const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const length=Math.hypot(...normal)||1;
      bones[bone].faces.push({points,color,normal:normal.map(n=>n/length)});
    }
    // Successive elliptical sections give armor, cloth and faces their own profiles.
    function rings(bone,sections,color,n=8){
      const rows=sections.map(([y,rx,rz,z=0,x=0])=>Array.from({length:n},(_,i)=>{
        const a=(i+.5)*tau/n;return [x+Math.sin(a)*rx,y,z+Math.cos(a)*rz];
      }));
      for(let r=1;r<rows.length;r++)for(let i=0;i<n;i++){
        const j=(i+1)%n;face(bone,[rows[r-1][i],rows[r-1][j],rows[r][j],rows[r][i]],color);
      }
      face(bone,[...rows[0]].reverse(),color);face(bone,rows.at(-1),color);
    }
    // A tapered strut between two points, used for taut bowstrings and reins as well as limbs.
    function rod(bone,a,b,r,s,color,n=6){
      const axis=b.map((v,i)=>v-a[i]),len=Math.hypot(...axis)||1;
      const [x,y,z]=axis.map(v=>v/len),h=Math.hypot(x,z);
      const u=h?[z/h,0,-x/h]:[1,0,0],v=[y*u[2]-z*u[1],z*u[0]-x*u[2],x*u[1]-y*u[0]];
      const row=(p,radius)=>Array.from({length:n},(_,i)=>p.map((q,k)=>q+radius*(u[k]*Math.cos(tau*i/n)+v[k]*Math.sin(tau*i/n))));
      const start=row(a,r),end=row(b,s);
      for(let i=0;i<n;i++){const j=(i+1)%n;face(bone,[start[i],start[j],end[j],end[i]],color);}
      face(bone,end,color);
    }
    joint('base',null,[0,0,0]);
    if(MarchGame.forms[type]){
      SpiritFigures.build(type,resonant,{joint,face,rings,rod});
      return mesh(parts,bones);
    }
    // The operator keeps his work clothes, with the terminal's light on his back.
    if(type==='visitor'){
      const hair='#162332',pants='#213347',boot='#18212d';
      joint('hips','base',[0,.9,0]);
      joint('chest','hips',[0,.05,0]);
      joint('head','chest',[0,.60,0]);
      rings('chest',[[-.13,.235,.165],[.06,.212,.164],[.29,.25,.18],[.447,.286,.166],[.51,.14,.12]],cloth,12);
      rings('chest',[[-.136,.236,.17],[-.096,.24,.175]],pants);
      rings('chest',[[.46,.194,.16],[.55,.185,.165,-.018]],pants);
      rings('chest',[[.526,.185,.17,-.018],[.54,.187,.172,-.018]],metal);
      rod('chest',[0,-.09,.17],[0,.46,.184],.009,.009,metal);
      for(const sign of [-1,1]){
        rod('chest',[sign*.22,.407,-.103],[sign*.10,.38,-.172],.014,.012,metal);
        rod('chest',[sign*.09,.264,-.196],[0,.374,-.196],.011,.011,trim);
        rod('chest',[sign*.09,.264,-.196],[0,.152,-.196],.011,.011,trim);
        rod('chest',[sign*.054,.264,-.196],[0,.306,-.196],.008,.008,metal);
        rod('chest',[sign*.054,.264,-.196],[0,.222,-.196],.008,.008,metal);
      }
      rings('head',[[-.13,.073,.08],[-.04,.083,.105,.028],[.066,.151,.146],[.207,.146,.147],[.266,.092,.10]],'#daa37d',12);
      rings('head',[[-.024,.107,.107,-.055],[.058,.154,.143,-.035],[.15,.177,.176,-.016],[.232,.181,.178,-.018],[.307,.126,.127,-.026],[.342,.05,.058,-.022]],hair,12);
      for(let i=0;i<16;i++){
        const a=i*tau/16,x=Math.sin(a),z=Math.cos(a);
        rod('head',[x*.13,.196,z*.15-.01],[x*.137+.03*z,.054+.079*z+.025*Math.sin(i*5),z*.151-.028],.065,.008,i%3?hair:"#19293b",5);
        if(i%2)rod('head',[x*.11,.221,z*.105],[x*.192-.016,.264+.055*Math.sin(i*3),z*.198-.02],.068,.001,'#1d3043',5);
      }
      for(const sign of [-1,1]){
        rod('head',[sign*.034,.084,.15],[sign*.085,.089,.124],.009,.008,hair);
        rod('head',[sign*.03,.112,.148],[sign*.089,.127,.126],.012,.008,hair);
        rings('head',[[.007,.02,.021,0,sign*.14],[.083,.03,.03,0,sign*.14]],skin);
        const arm='arm'+sign,hand='hand'+sign,leg='leg'+sign,shin='shin'+sign;
        joint(arm,'chest',[sign*.251,.411,0]);joint(hand,arm,[0,-.273,0]);
        rings(arm,[[-.29,.078,.08],[-.09,.10,.096],[.017,.095,.097],[.061,.05,.065]],cloth);
        rings(arm,[[-.148,.1,.1],[-.108,.104,.104]],metal);
        rings(hand,[[-.235,.057,.061],[-.195,.069,.07],[-.08,.087,.083],[.016,.076,.081]],cloth);
        rings(hand,[[-.222,.064,.068],[-.193,.072,.076]],trim);
        rings(hand,[[-.336,.043,.049],[-.30,.052,.063],[-.225,.051,.05]],skin);
        joint(leg,'hips',[sign*.115,-.014,0]);joint(shin,leg,[0,-.407,0]);
        rings(leg,[[-.42,.085,.09],[-.27,.098,.112],[.021,.116,.13]],pants);
        rings(shin,[[-.38,.068,.08],[-.2,.093,.096],[.016,.088,.094]],pants);
        rings(shin,[[-.46,.089,.161,.064],[-.40,.089,.162,.064],[-.337,.079,.091]],boot);
        rings(shin,[[-.464,.091,.163,.064],[-.445,.092,.164,.064]],metal);
      }
      return mesh(parts,bones);
    }
    if(mounted){
      rings('base',[[.76,.18,.46],[.9,.32,.76],[1.18,.38,.88],[1.4,.28,.65],[1.48,.19,.45]],'#86624b',12);
      rings('base',[[1.26,.36,.48,-.1],[1.43,.34,.48,-.1],[1.51,.25,.39,-.1]],cloth);
      for(const s of [-1,1]){
        const drape=[[s*.36,1.36,.34],[s*.39,1.27,-.49],[s*.36,.92,-.48],[s*.33,.81,-.28],[s*.36,.99,.31]];
        face('base',drape,cloth);
        rod('base',drape[2],drape[3],.019,.019,trim);rod('base',drape[3],drape[4],.019,.019,trim);
      }
      rings('base',[[1.42,.32,.37,-.09],[1.54,.25,.31,-.09]],leather);
      joint('horseHead','base',[0,1.16,.51]);
      rings('horseHead',[[0,.22,.27],[.36,.17,.25,.16],[.64,.115,.17,.31]],'#966e51');
      rings('horseHead',[[.39,.09,.11,.61],[.49,.13,.23,.54],[.68,.15,.22,.4],[.77,.105,.13,.34]],'#a78261');
      for(const sign of [-1,1]){
        rod('horseHead',[sign*.085,.72,.32],[sign*.116,.94,.30],.057,.008,'#674c3f');
        rod('horseHead',[sign*.115,.59,.56],[sign*.20,.29,-.12],.014,.012,'#493a32');
        rod('horseHead',[sign*.113,.50,.68],[sign*.141,.67,.39],.023,.017,leather);
        rings('horseHead',[[.62,.022,.025,.49,sign*.124],[.655,.022,.025,.49,sign*.124]],'#302f2b');
      }
      rod('horseHead',[-.10,.49,.711],[.10,.49,.711],.023,.023,leather);
      rod('horseHead',[0,.13,-.07],[0,.75,.26],.115,.063,'#483d36');
      rod('base',[0,1.28,-.75],[0,.65,-1.02],.122,.048,'#4c4039');
      for(const sign of [-1,1])for(const end of [-1,1]){
        const leg='horse'+sign+':'+end;joint(leg,'base',[sign*.23,.99,end*.54]);
        rod(leg,[0,.08,0],[0,-.44,-end*.07],.112,.072,'#82614a');
        joint(leg+'Shin',leg,[0,-.44,-end*.07]);
        rings(leg+'Shin',[[-.53,.09,.13,.03],[-.42,.074,.09],[-.35,.05,.05],[0,.071,.075]],'#55493c');
      }
    }
    joint('hips','base',[0,mounted?1.62:.9,mounted?-.08:0]);
    joint('chest','hips',[0,.05,0]);joint('head','chest',[0,.60,0]);
    rings('chest',[[-.12,.205,.15],[.08,.186,.14],[.30,.25,.16],[.46,.28,.155],[.50,.17,.13]],caster?cloth:armored?metal:leather,10);
    rings('chest',[[-.24,.25,.18],[-.12,.222,.16],[.07,.19,.14]],cloth,10);
    rings('chest',[[.028,.207,.156],[.092,.201,.156]],leather,10);
    rod('chest',[-.19,.43,.095],[.14,.09,.119],.031,.029,trim);
    if(armored){
      for(let i=0;i<3;i++)rings('chest',[[.105+i*.079,.218+i*.01,.161],[.139+i*.079,.215+i*.01,.18],[.17+i*.079,.205+i*.01,.16]],metal,10);
      rings('chest',[[.46,.204,.155],[.52,.145,.124]],trim,10);
    }
    rings('head',[[-.14,.080,.086],[-.06,.091,.095],[-.028,.097,.108,.025],[.045,.134,.134],[.18,.134,.14],[.245,.089,.095]],skin,10);
    for(const sign of [-1,1]){
      rod('head',[sign*.028,.111,.13],[sign*.084,.115,.116],.009,.008,'#463b35');
      rod('head',[sign*.028,.136,.133],[sign*.093,.145,.11],.012,.009,'#70523f');
    }
    rod('head',[0,.11,.125],[0,.055,.155],.017,.021,skin);
    rod('head',[-.045,.01,.137],[.044,.008,.136],.005,.004,'#915f4c');
    if(armored){
      rings('head',[[.135,.153,.155],[.171,.158,.163],[.24,.132,.14],[.291,.05,.065]],metal,12);
      rings('head',[[.125,.156,.16],[.146,.162,.166]],trim,12);
      for(const sign of [-1,1])rod('head',[sign*.133,.129,0],[sign*.124,-.016,.025],.040,.027,iron);
      for(let i=0;i<8;i++){
        const a=1.46+i*.42,b=a+.42;
        const rim=(a,y,r)=>[Math.sin(a)*r,y,Math.cos(a)*r];
        face('head',[rim(a,.14,.151),rim(b,.14,.151),rim(b,-.041,.129),rim(a,-.041,.129)],iron);
      }
      if(general){
        rings('head',[[.26,.065,.08],[.34,.075,.09],[.39,.052,.07]],trim);
        rings('head',[[.36,.05,.06],[.49,.092,.15,-.03],[.62,.072,.19,-.14],[.68,.018,.085,-.32]],cloth);
      }else if(type!=='spearman')rings('head',[[.266,.033,.09],[.35,.044,.13,-.025],[.414,.027,.135,-.083],[.44,.009,.055,-.15]],cloth);
      else rings('head',[[.14,.213,.209],[.16,.16,.158]],metal,12);
    }else{
      // The open hood frames the face and extends down the nape.
      const hood=(a,y,r,z)=>[Math.sin(a)*r,y,Math.cos(a)*r+z];
      for(let i=0;i<12;i++){
        const a=.87+i*(tau-1.74)/12,b=.87+(i+1)*(tau-1.74)/12;
        face('head',[hood(a,-.105,.16,-.018),hood(b,-.105,.16,-.018),hood(b,.19,.16,0),hood(a,.19,.16,0)],cloth);
      }
      rings('head',[[.182,.165,.164],[.25,.14,.143],[caster?.39:.292,.041,.05,-.055]],cloth,10);
      rings('chest',[[.415,.282,.175],[.48,.25,.168],[.56,.125,.116]],cloth);
    }
    if(caster){
      rings('hips',[[-.65,.263,.22],[-.61,.266,.214],[-.32,.214,.178],[.085,.19,.145]],cloth,12);
      rings('hips',[[-.62,.266,.22],[-.595,.267,.216]],trim,12);
      for(const s of [-1,1]){
        const border=type==='storm'?'#84c6ce':type==='mage'?'#dec18b':'#aab782';
        face('chest',[[s*.16,.48,.155],[s*.073,.47,.166],[s*.039,.10,.161],[s*.123,.08,.157]],border);
        face('hips',[[s*.126,.094,.156],[s*.042,.09,.163],[s*.055,-.58,.216],[s*.145,-.525,.207]],border);
      }
    }
    if(type==='warden'){
      for(const s of [-1,1]){
        rod('head',[s*.11,.16,-.02],[s*.17,.32,-.045],.025,.019,wood);
        rod('head',[s*.17,.32,-.045],[s*.26,.40,-.039],.022,.006,wood);
        rod('head',[s*.173,.31,-.045],[s*.165,.435,-.065],.016,.004,wood);
        for(let i=0;i<4;i++)face('chest',[[s*.08,.52,-.08+i*.045],[s*.26,.46,-.14+i*.054],[s*(.33+i*.008),.28,-.16+i*.07],[s*.15,.38,-.11+i*.065]],i%2?'#6d895e':'#85a174');
      }
    }else if(type==='storm'){
      face('head',[[-.116,.075,.104],[0,.055,.152],[.116,.075,.104],[.083,-.058,.099],[0,-.105,.118],[-.083,-.058,.099]],'#40545b');
    }
    joint('cloak','chest',[0,.46,-.132]);
    const panels=10,length=archer?.60:caster?.98:type==='spearman'?.51:.72;
    const edge=(i,t)=>{const x=i/panels*2-1;return [x*(.236+t*.089),-t*(length-.105*x*x),-.026-.075*t-.065*(1-x*x)+Math.cos(i*Math.PI)*.029*t];};
    for(let i=0;i<panels;i++){
      face('cloak',[edge(i,0),edge(i+1,0),edge(i+1,.92),edge(i,.92)],cloth);
      face('cloak',[edge(i,.92),edge(i+1,.92),edge(i+1,.95),edge(i,.95)],trim);
      face('cloak',[edge(i,.95),edge(i+1,.95),edge(i+1,1),edge(i,1)],cloth);
    }
    // Embroidered insignia sits on the outside of the folded mantle.
    const crestZ=-.161;
    const stitch=(a,b,r=.008,color=trim)=>rod('cloak',[...a,crestZ],[...b,crestZ],r,r,color,4);
    if(type==='storm'){
      stitch([.075,-.15],[-.05,-.28],.016);stitch([-.05,-.28],[.035,-.26],.016);stitch([.035,-.26],[-.06,-.43],.016);
    }else if(type==='mage'){
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;stitch([.032*Math.sin(a),-.28+.032*Math.cos(a)],[.11*Math.sin(a),-.28+.13*Math.cos(a)],.009);
      }
    }else if(type==='warden'||archer){
      stitch([-.065,-.37],[.073,-.17]);for(let i=0;i<3;i++){
        const x=-.049+i*.032,y=-.344+i*.047;stitch([x,y],[x-.043,y+.055]);stitch([x,y],[x+.063,y+.002]);
      }
    }else{
      for(const s of [-1,1]){
        stitch([0,-.16],[s*.084,-.235]);stitch([s*.084,-.235],[0,-.35]);
        stitch([s*.12,-.235],[s*.152,-.185],.011);
      }
      stitch([0,-.19],[0,-.313],.012);
    }
    if(type==='guard'||type==='spearman'){
      rod('hips',[-.198,.034,-.11],[-.277,-.46,-.22],.044,.032,leather);
      rod('hips',[-.275,-.43,-.215],[-.277,-.47,-.22],.036,.031,trim);
    }
    if(archer){
      rod('chest',[-.13,-.04,-.22],[.18,.43,-.245],.065,.073,leather);
      for(let i=0;i<4;i++){
        const x=.16+i*.022;rod('chest',[x,.40,-.25],[x+.09,.61+(i%2)*.035,-.26],.008,.009,wood);
        rod('chest',[x+.053,.53,-.26],[x+.09,.61+(i%2)*.035,-.26],.022,.009,'#d5cda8');
      }
    }
    for(const sign of [-1,1]){
      const arm='arm'+sign,hand='hand'+sign,leg='leg'+sign,shin='shin'+sign;
      joint(arm,'chest',[sign*.255,.411,0]);joint(hand,arm,[0,-.273,0]);
      rings(arm,[[-.268,.067,.07],[-.16,.079,.081],[-.035,.098,.095],[.03,.069,.071]],cloth);
      rings(arm,[[-.105,.111,.105],[-.078,.126,.119],[.009,.113,.115],[.071,.048,.061]],armored?metal:cloth);
      rings(arm,[[-.109,.113,.105],[-.092,.119,.113]],trim);
      rings(hand,[[-.23,.051,.052],[-.19,.060,.064],[-.056,.077,.079],[.008,.067,.069]],armored?metal:leather);
      rings(hand,[[-.306,.048,.05],[-.281,.061,.060],[-.222,.057,.055]],skin);
      joint(leg,'hips',[sign*.126,-.014,0]);joint(shin,leg,[0,-.407,0]);
      rings(leg,[[-.41,.077,.077],[-.29,.092,.093],[-.10,.115,.106],[0,.11,.117]],'#514a43');
      rings(shin,[[-.36,.06,.073],[-.22,.079,.083],[-.09,.09,.095],[.015,.075,.082]],armored?iron:leather);
      rings(shin,[[-.079,.089,.096],[-.043,.092,.098]],trim);
      rings(shin,[[-.461,.085,.144,.051],[-.419,.09,.158,.052],[-.365,.076,.109,.02],[-.323,.065,.072]],leather);
    }
    if(type==='storm')rings('arm1',[[-.095,.14,.124],[-.04,.153,.146],[.045,.108,.116],[.139,.047,.061]],metal,5);
    joint('weapon',archer?'hand-1':'hand1',[0,-.265,.035]);
    const shaft=resonant?'#354e68':wood,band=resonant?'#70ede6':trim;
    if(archer){
      for(const s of [-1,1]){
        rod('weapon',[0,0,0],[0,s*.34,.105],.035,.025,shaft);
        rod('weapon',[0,s*.34,.105],[0,s*.63,-.055],.025,.011,band);
        rod('weapon',[0,s*.63,-.055],[0,0,-.19],.005,.005,'#dfd4af');
      }
    }else if(type==='guard'){
      rod('weapon',[0,-.18,0],[0,.07,0],.033,.035,leather);
      rod('weapon',[-.14,.065,0],[.14,.065,0],.024,.024,band);
      rings('weapon',[[.084,.061,.019],[.18,.071,.024],[.835,.049,.014],[.97,.002,.002]],resonant?'#8edce9':'#c2cfd1',4);
      if(resonant)for(const s of [-1,1])rod('weapon',[0,.12,s*.022],[0,.8,s*.014],.014,.009,shaft,4);
      rod('weapon',[0,-.21,0],[0,-.162,0],.044,.035,trim);
      joint('shield','hand-1',[0,-.22,.065]);
      const outline=[[-.199,.25],[-.14,.295],[.14,.295],[.199,.25],[.176,-.07],[.101,-.22],[0,-.31],[-.101,-.22],[-.176,-.07]];
      for(let i=0;i<outline.length;i++){
        const a=outline[i],b=outline[(i+1)%outline.length];
        face('shield',[[...a,0],[...b,0],[0,0,.068]],cloth);
        rod('shield',[...a,.008],[...b,.008],.014,.014,trim);
      }
      face('shield',[[-.033,.22,.039],[.033,.22,.039],[.027,-.18,.041],[0,-.23,.029],[-.027,-.18,.041]],trim);
    }else{
      const pole=armored;
      rod('weapon',[0,-.72,0],[0,pole?1.09:.80,0],.03,.023,shaft);
      for(const y of [-.16,-.06,.06,.67])rod('weapon',[0,y,0],[0,y+.042,0],.034,.034,band);
      if(pole){
        rings('weapon',[[1.06,.036,.031],[1.15,.097,.034],[1.45,.004,.003]],'#c5d3d0',4);
        if(resonant)rod('weapon',[0,.93,0],[0,1.08,0],.044,.044,band);
        else face('weapon',[[0,.99,0],[.028,.84,0],[.35,.73,-.085],[.25,.86,-.068],[.38,.925,-.084]],cloth);
      }else if(type==='storm'){
        for(const s of [-1,1]){
          rod('weapon',[0,.73,0],[s*.14,.93,0],.033,.023,'#a2c0c2');
          rod('weapon',[s*.14,.93,0],[s*.098,1.13,0],.023,.004,metal);
        }
        rings('weapon',[[.85,.013,.014],[.975,.067,.068],[1.085,.004,.006]],'#9ee1df',5);
      }else{
        for(const s of [-1,1]){
          rod('weapon',[0,.66,0],[s*.115,.82,0],.032,.026,trim);
          rod('weapon',[s*.115,.82,0],[s*.079,.98,0],.026,.009,type==='warden'?wood:trim);
        }
        rings('weapon',[[.76,.015,.013],[.87,.088,.077],[1.05,.012,.011]],metal,6);
        if(type==='warden')for(const s of [-1,1])face('weapon',[[s*.05,.84,0],[s*.22,.88,0],[s*.23,.98,0],[s*.115,.96,.032]],'#89a86b');
      }
    }
    return mesh(parts,bones);
  }
  function mesh(parts,bones){
    for(const node of Object.values(bones)){
      const indices=new Map();node.vertices=[];
      for(const face of node.faces){
        face.indices=face.points.map(point=>{
          if(!indices.has(point)){indices.set(point,node.vertices.length);node.vertices.push(point);}
          return indices.get(point);
        });
        delete face.points;
      }
    }
    return {parts,bones};
  }

  function transform(parent,pos,rx=0,ry=0,rz=0){
    const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(ry),d=Math.sin(ry),e=Math.cos(rz),f=Math.sin(rz);
    const m=[c*e,d*b*e-a*f,d*a*e+b*f,pos[0],c*f,d*b*f+a*e,d*a*f-b*e,pos[1],-d,c*b,c*a,pos[2]];
    if(!parent)return m;
    const out=[];
    for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)
      out[i+j]=parent[i]*m[j]+parent[i+1]*m[4+j]+parent[i+2]*m[8+j]+(j===3?parent[i+3]:0);
    return out;
  }
  function shade(color,light){
    let palette=paints.get(color);
    if(!palette){const rgb=parseInt(color.slice(1),16);palette=Array.from({length:32},(_,i)=>{
      const v=.55+i*.022;return 'rgb('+[rgb>>16,(rgb>>8)&255,rgb&255].map(k=>Math.min(255,Math.round(k*v))).join(',')+')';});paints.set(color,palette);}
    return palette[Math.max(0,Math.min(31,Math.round(light)))];
  }
  function draw(view,o,p,ctx){
    const type=o.kind,resonant=o.player&&!!view.g.memory(type);
    const key=o.general?'general':resonant?type+'-resonant':type;
    if(!models.has(key))models.set(key,makeModel(type,o.general,resonant));
    const {parts,bones}=models.get(key),time=view.g.elapsed+(view.g.journey?.time||0);
    const moving=o.player?!!(o.evade||o.chargeLeft||(view.g.input.forward||view.g.input.side)&&(view.g.journey||view.g.actionSpeed(o)>0)):['march','charge','strafe','retreat','dodge'].includes(o.action);
    const gait=time*(o.chargeLeft||o.evade?13:8)+(o.id||0),step=moving?Math.sin(gait):0;
    const evade=o.evade?o.evade.age/o.evade.total:0,ev=Math.sin(evade*Math.PI),mounted=type==='knight';
    const anim=o.skillMotion,age=time-(anim?.start??-10),sweep=age>=0&&age<.74?Math.sin(age/.74*Math.PI):0;
    const basic=o.attackAnimation,attack=o.draw?.power?o.draw.power:basic?(basic.struck?
      Math.max(0,1-(basic.age-basic.hitAt)/(basic.duration-basic.hitAt)):
      Math.pow(basic.age/basic.hitAt,type==='ranger'?1:2)):Math.max(0,1-(time-(o.swing??-10))/.42);
    const ready=o.action==='windup'||o.cast,cast=ready?.72+.17*Math.sin(time*6):sweep;
    const bow=type==='ranger',pole=type==='knight'||type==='spearman',staff=['mage','warden','storm'].includes(type);
    const charge=o.chargeLeft>0?1:0,thrust=pole?Math.max(attack,cast,charge):0;
    const rot={},offset={};
    if(MarchGame.forms[type]){
      SpiritFigures.pose(type,rot,offset,{time:view.reduceMotion?0:time,step,gait,moving,ev,attack,cast,wind:o.draw?.power||0,hit:basic?.struck});
    }else{
    rot.base=[0,0,0];
    const roll=o.evade?.kind==='roll'&&!view.reduceMotion,slide=o.evade?.kind==='slide';
    offset.hips=[0,(mounted?1.62:.9)+(moving?Math.abs(step)*.025:0)-(slide?.40:roll?.24:.04)*ev,mounted?-.08:0];
    if(roll)rot.hips=[evade*tau,0,0];
    rot.chest=[.08*charge+(slide?-.38*ev:0)+thrust*.13,anim?.slot==='secondary'&&type==='guard'?sweep*2.8:attack*.38,0];
    const pending=o.windup?.direction;
    if(pending&&!o.bow){
      const side=pending==='left'?-1:pending==='right'?1:0;
      rot.chest[1]=side*.58;
      rot.chest[2]=side*.16;
      rot.chest[0]=side?-.06:-.22;
    }
    rot.cloak=[.06+Math.max(0,step)*.11+charge*.24,-step*.04,0];
    rot.head=[-.04*cast,-rot.chest[1]*.5,0];
    if(mounted)rot.horseHead=[step*.065,Math.sin(time*1.3)*.045,0];
    for(const s of [-1,1]){
      const stride=s*step;
      rot['leg'+s]=[mounted?-.77:-stride*.46-ev*.56,0,mounted?s*.27:0];
      rot['shin'+s]=[mounted?1.10:Math.max(0,-stride)*.69+ev*.82,0,0];
      const raised=bow?(s<0?.9:.70):staff?cast*.84:s>0?thrust*.81+attack*.66:cast*.36;
      rot['arm'+s]=[-.12+stride*.16-raised,-s*(bow?.25:.08),s*(.13+cast*.11)];
      if(pending&&!o.bow&&s>0){
        rot['arm'+s][0]-=pending==='up'?1.7:1;
        rot['arm'+s][2]+=pending==='left'?-.9:pending==='right'?.7:0;
      }
      rot['hand'+s]=[-.44-(bow&&s>0?.82:.29)*Math.max(attack,cast),0,0];
      if(o.player&&view.g.parry){
        const p=view.g.parry,side=p.direction==='left'?-1:p.direction==='right'?1:0;
        rot.chest[1]=side*.35;
        rot['arm'+s]=[side?-1.15:-1.65,-side*.44,s*.2+side*.23];
        rot['hand'+s][0]=p.ready?-1.18:-.88;
      }
      if(mounted)for(const end of [-1,1]){
        const leg='horse'+s+':'+end,phase=Math.sin(gait+s*.9+end*1.5)*(moving?1:0);
        rot[leg]=[-phase*.39,0,0];rot[leg+'Shin']=[Math.max(0,phase)*.51,0,0];
      }
    }
    rot.weapon=[bow?.8:pole?.57+thrust*2.05:staff?.55+cast*.65:.61+attack*1.65,bow?.7:0,bow?.29:staff?-.12:-.22];
    if(type==='visitor'){
      rot.chest=[moving?.08:0,step*.12,0];
      rot.head=[.03,-step*.07,0];
      for(const s of [-1,1]){
        rot['arm'+s]=[s*step*.49,0,s*.08];
        rot['hand'+s]=[-.19-s*step*.12,0,0];
      }
    }
    }
    const heading=o.heading??view.g.yaw,angle=heading-view.yaw,C=Math.cos(angle),S=Math.sin(angle),matrices={},faces=[];
    const f=view.f,side=(p.x-view.w/2)*p.z/f,up=(p.y-view.horizon)*p.z/f;
    for(const name of parts){
      const node=bones[name],m=transform(matrices[node.parent],offset[name]||node.offset,...(rot[name]||[]));matrices[name]=m;
      const screen=node.vertices.map(([x,y,z])=>{
        const X=m[0]*x+m[1]*y+m[2]*z+m[3],Y=m[4]*x+m[5]*y+m[6]*z+m[7],Z=m[8]*x+m[9]*y+m[10]*z+m[11];
        const depth=p.z+C*Z-S*X;
        return [view.w/2+f*(side+C*X+S*Z)/depth,view.horizon+f*(up-Y)/depth,depth];
      });
      for(const face of node.faces){
        const [nx,ny,nz]=face.normal;
        const lx=m[0]*nx+m[1]*ny+m[2]*nz,ly=m[4]*nx+m[5]*ny+m[6]*nz,lz=m[8]*nx+m[9]*ny+m[10]*nz;
        const light=15+12*ly-7*(C*lx+S*lz)-6*(C*lz-S*lx);
        const xy=[];let sum=0;
        for(const index of face.indices){
          const q=screen[index];if(q[2]<.12)break;
          xy.push(q);sum+=q[2];
        }
        if(xy.length===face.indices.length)faces.push({xy,z:sum/xy.length,color:shade(face.color,light)});
      }
    }
    ctx.save();ctx.globalAlpha=o.opacity??1;
    if(!o.portrait){const size=f/p.z;ctx.fillStyle='#22342940';ctx.beginPath();ctx.ellipse(p.x,p.y,size*(mounted?.53:.34),size*.075,0,0,tau);ctx.fill();}
    faces.sort((a,b)=>b.z-a.z);
    for(const {xy,color} of faces){
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(xy[0][0],xy[0][1]);for(let i=1;i<xy.length;i++)ctx.lineTo(xy[i][0],xy[i][1]);ctx.closePath();ctx.fill();
    }
    ctx.restore();
  }
  return {draw};
})();
