'use strict';
(() => {
  const prefs={sparks:true,fireworks:true,jingles:false,voices:false};
  const key='arena.effects.1', $=id=>document.getElementById(id);
  const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const hasSpeech=()=>!!(window.SpeechSynthesisUtterance&&window.speechSynthesis);
  let audio,spoken,layer,expiry;
  function init(){
    try{
      const data=JSON.parse(localStorage.getItem(key));
      for(const option in prefs)if(typeof data?.[option]==='boolean')prefs[option]=data[option];
    }catch{}
    for(const name in prefs){
      const field=$(name);
      field.checked=prefs[name];
      field.onchange=()=>{
        prefs[name]=field.checked;
        try{localStorage.setItem(key,JSON.stringify(prefs));}catch{}
        if(field.checked&&name==='jingles')jingle(4);
        if(name==='voices'){
          if(field.checked)say('Chalo, ek aur round!');
          else quiet();
        }
      };
    }
    if(!hasSpeech()){
      $('voices').checked=false;
      $('voices').disabled=true;
      $('voices').previousElementSibling.textContent='Voice unavailable in this browser';
    }
    if(!window.AudioContext&&!window.webkitAudioContext){
      $('jingles').disabled=true;
      $('jingles').checked=false;
      $('jingles').previousElementSibling.textContent='Sound unavailable in this browser';
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  }
  const palette=['#ffe08b','#78fff0','#ff97c2','#bfb1ff','#fff5de'];
  function tap(pad,event,count){
    if(prefs.jingles&&!audio)prepareAudio();
    if(pad.id==='rmTap')window.ArenaPets?.react(Math.min(90,count*3),100);
    if(!prefs.sparks||reduced()||!event||event.type==='click'&&!event.detail)return;
    const bounds=pad.getBoundingClientRect();
    const mark=document.createElement('span');
    mark.className='tap-flash';
    mark.setAttribute('aria-hidden','true');
    mark.style.cssText='left:'+(event.clientX-bounds.left)+'px;top:'+(event.clientY-bounds.top)+'px;color:'+palette[count%palette.length]+';--turn:'+(count*53%360)+'deg';
    mark.innerHTML='<svg viewBox="-44 -44 88 88"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle r="14" opacity=".5"/><path d="M23 0h10M-26 0h-9M0 21v7M0-23v-8M-15-15l-4-4M15 15l4 4M19-19l7-7M-16 16l-6 6"/></g><path d="M4-13 -9 2H-1L-4 13 10-2H2Z" fill="#fff"/></svg>';
    mark.onanimationend=()=>mark.remove();
    pad.append(mark);
    if(pad.children.length>18)pad.querySelector('.tap-flash')?.remove();
  }
  function celebrate(){
    if(!prefs.fireworks||document.hidden||reduced()||!document.body.animate)return;
    layer?.remove();clearTimeout(expiry);
    const wrap=document.createElement('div');
    layer=wrap;wrap.className='arena-burst';wrap.setAttribute('aria-hidden','true');
    document.body.append(wrap);
    for(const [x,y,delay] of [[19,31,0],[80,30,130],[14,60,360],[84,58,470],[50,19,620]]){
      const size=Math.max(70,Math.min(155,window.innerWidth*.14));
      for(let i=0;i<21;i++){
        const th=i*Math.PI*2/21,dist=size*(.55+.45*Math.random());
        const dx=dist*Math.cos(th),dy=dist*Math.sin(th);
        const spark=document.createElement('i');
        spark.style.cssText='left:'+x+'%;top:'+y+'%;color:'+palette[i%5];
        wrap.append(spark);
        const pose=(s,fall)=>'translate('+dx*s+'px,'+(dy*s+fall)+'px) rotate('+(th*180/Math.PI)+'deg)';
        spark.animate([
          {opacity:0,transform:pose(0,0)},
          {opacity:1,offset:.13,transform:pose(.35,0)},
          {opacity:.86,offset:.55,transform:pose(.86,12)},
          {opacity:0,transform:pose(1,55)}
        ],{duration:780+Math.random()*180,delay,fill:'both',easing:'ease-out'});
      }
    }
    expiry=setTimeout(()=>{wrap.remove();if(layer===wrap)layer=null;},1750);
  }
  function prepareAudio(){
    try{
      audio ||= new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function jingle(stars){
    if(document.hidden)return;
    prepareAudio();
    if(!audio)return;
    const tune=[[340,223,146],[322,468,300],[330,440,660],[525,722,880,1240],[523,659,784,1046,1568]][stars-1];
    tune.forEach((f,i)=>{
      const note=audio.createOscillator(),volume=audio.createGain(),at=audio.currentTime+.02+i*.105;
      note.type=stars<3?'triangle':'sine';
      note.frequency.setValueAtTime(f,at);note.frequency.exponentialRampToValueAtTime(f*(stars<3?.67:1.16),at+.12);
      volume.gain.setValueAtTime(0,at);volume.gain.linearRampToValueAtTime(.069,at+.012);
      volume.gain.exponentialRampToValueAtTime(.0001,at+.22);
      note.connect(volume);volume.connect(audio.destination);note.start(at);note.stop(at+.24);
    });
  }
  function quiet(){
    if(spoken&&hasSpeech())window.speechSynthesis.cancel();
    spoken=null;
  }
  function say(line,stars=3){
    if(!hasSpeech()||document.hidden)return;
    try{
      quiet();
      const msg=new window.SpeechSynthesisUtterance(line);
      const voices=window.speechSynthesis.getVoices();
      const local=voices.find(v=>v.localService&&/^en[-_]IN/i.test(v.lang))||voices.find(v=>v.localService&&/^en/i.test(v.lang));
      if(local)msg.voice=local;
      msg.lang=local?.lang||'en-IN';
      msg.rate=.96+stars*.03;msg.pitch=.76+stars*.11;
      spoken=msg;msg.onend=msg.onerror=()=>{if(spoken===msg)spoken=null;};
      window.speechSynthesis.speak(msg);
    }catch{spoken=null;}
  }
  const roasts=[
    'Bhai, trackpad connected hai na?',
    'File aage badhi hai. Agla click lunch ke baad.',
    'Thoda aur zor laga, mere sher!',
    'Aap Mumbai aa sakte hain!',
    'Bhai sahab, ye kya dekh liya!',
    'Ungli hai ya express train?',
    'Autoclicker toh nahi laga rakha?'
  ];
  function reaction(node,joke,stars,rate){
    const alt=roasts[[2,4,6,8,10,15].filter(n=>rate>=n).length];
    const box=document.createElement('span');
    box.className='meme-controls';
    box.innerHTML='<button type="button" class="desi-toggle" aria-pressed="false">Desi roast</button><button type="button" class="meme-listen" aria-label="Play meme voice"><svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q5 6 0 12"/></svg>Listen</button>';
    const caption=document.createElement('span');
    caption.lang='hi-Latn';caption.className='meme-alt';caption.setAttribute('aria-live','polite');caption.hidden=true;
    const toggle=box.firstElementChild,listen=box.lastElementChild;
    toggle.onclick=()=>{
      caption.hidden=!caption.hidden;
      caption.textContent=caption.hidden?'':'“'+alt+'”';
      toggle.setAttribute('aria-pressed',String(!caption.hidden));
      toggle.textContent=caption.hidden?'Desi roast':'Hide roast';
      if(!caption.hidden){if(prefs.jingles)jingle(stars);if(prefs.voices)say(alt,stars);}
    };
    listen.hidden=!hasSpeech();
    listen.onclick=()=>say(caption.hidden?joke:alt,stars);
    node.append(box,caption);
    if(prefs.jingles)jingle(stars);
    if(prefs.voices)say(joke,stars);
  }
  function reward(node,earned){
    if(!earned||!node)return;
    const label=document.createElement('span');
    label.className='round-prize';
    label.textContent=['+'+earned.coins+(earned.coins===1?' coin':' coins'),earned.collected?'New meme':null,...earned.badges].filter(Boolean).join(' · ');
    node.append(label);
  }
  function stop(){
    clearTimeout(expiry);layer?.remove();layer=null;
    quiet();
  }
  window.ArenaEffects={init,tap,celebrate,reaction,reward,stop};
})();
