// Both tracks are bundled locally. These controls deliberately remain
// independent of the short Web Audio effects.
const MarchMusic=(()=>{
  const names=['eastern-thought','five-armies'];
  const tracks=names.map(name=>{
    const track=new Audio();
    track.loop=true;track.preload='none';track.volume=0;
    track.src=`assets/${name}.mp3`;
    return track;
  });
  let volume=40,started=false,scene=0,quiet=false,frame=0,last=0;
  try{
    const saved=localStorage.getItem('marchward-music');
    if(saved!==null&&Number.isFinite(+saved))volume=Math.min(100,Math.max(0,+saved));
    else if(localStorage.getItem('marchward-sound')==='off')volume=0;
  }catch{}
  const pending=new Set();
  function play(){
    const track=tracks[scene];
    if(volume&&started&&!document.hidden&&track.paused&&!pending.has(track)){
      pending.add(track);
      track.play().catch(()=>{}).finally(()=>pending.delete(track));
    }
  }
  function fade(now){
    const step=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
    frame=0;
    tracks.forEach((track,i)=>{
      // Five Armies averages about 8 dB higher than Eastern Thought.
      const mix=(i===1 ? .50 : 1)*(quiet ? .75 : 1);
      const target=i===scene&&!document.hidden?volume/100*mix:0;
      const delta=target-track.volume;
      if(Math.abs(delta)<=step*.55)track.volume=target;
      else{
        track.volume=Math.max(0,Math.min(1,track.volume+Math.sign(delta)*step*.55));
        if(!frame)frame=requestAnimationFrame(fade);
      }
      if(target===0&&!track.volume&&!track.paused)track.pause();
    });
  }
  function update(){
    if(!volume||document.hidden){
      for(const track of tracks){track.pause();track.volume=0;}
      return;
    }
    play();
    if(!frame&&started){last=performance.now();frame=requestAnimationFrame(fade);}
  }
  function unlock(){
    if(!started){started=true;update();}
    else play();
  }
  for(const key of ['pointerdown','keydown'])document.addEventListener(key,unlock,{capture:true});
  document.addEventListener('visibilitychange',update);
  function setScene(battle,soft){
    if(scene===Number(battle)&&quiet===soft)return;
    scene=Number(battle);quiet=soft;update();
  }
  function settings(show){
    const credit=(id,name)=>'<a target="_blank" rel="noopener" href="https://incompetech.com/music/royalty-free/index.html?isrc='+id+'">'+name+'</a>';
    show('<section class="music-settings"><div class="dialog-label">MARCHWARD</div><h2 id="dialog-title">背景配樂</h2>'+
      '<label>音量　<output id="volume-value">'+volume+'%</output><input aria-label="配樂音量" type="range" id="music-volume" value="'+volume+'" min="0" max="100"></label>'+
      '<p>英雄殿與劇情　'+credit('USUAN1100682','Eastern Thought')+'</p><p>戰場　'+credit('USUAN1100875','Five Armies')+'</p>'+
      '<p class="dialog-desc">Kevin MacLeod (incompetech.com) · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a><br>原曲轉為 128 kbps MP3，遊戲中循環播放並淡入淡出。</p>'+
      '<div class="dialog-actions"><button class="paper-button" id="music-mute"></button><button class="primary-button" data-action="close">返回</button></div></section>','music');
    const slider=document.getElementById('music-volume'),mute=document.getElementById('music-mute');
    let previous=volume||40;
    function apply(){
      volume=Number(slider.value);
      if(volume)previous=volume;
      document.getElementById('volume-value').textContent=volume+'%';
      mute.textContent=volume?'關閉配樂':'開啟配樂';
      try{localStorage.setItem('marchward-music',String(volume));}catch{}
      update();
    }
    slider.oninput=apply;
    mute.onclick=()=>{slider.value=volume?0:previous;apply();};
    mute.textContent=volume?'關閉配樂':'開啟配樂';
  }
  return {settings,setScene};
})();
