'use strict';
(() => {
  const el=id=>document.getElementById(id);
  const palettes={
    lake:['Moon lake','#0e0e20','#4e4888','#bca6ff'],
    cyber:['Cyberpunk','#110d22','#62195b','#ff85d6'],
    midnight:['Midnight','#071120','#183b61','#86cfff'],
    sakura:['Sakura','#1f1221','#763957','#ffaccc'],
    matrix:['Matrix','#04100c','#064a2c','#75f4af'],
    space:['Space','#0c0a22','#3f2668','#bea6ff'],
    minimal:['Minimal','#131517','#131517','#eeeeef'],
    aurora:['Aurora','#07181b','#15574f','#81f6dd'],
    tide:['High tide','#061729','#165476','#75dcff'],
    dunes:['Sunset dunes','#21161a','#9e463d','#ffbc80'],
    winter:['First snow','#10192b','#4f668d','#c0e3ff'],
    ember:['Ember','#1b1115','#782726','#ff996c'],
    ...window.ArenaThemes?.palettes
  };
  const fonts={
    jet:['JetBrains Mono','Jet,monospace'],
    system:['System mono','ui-monospace,SFMono-Regular,Consolas,monospace'],
    courier:['Courier','"Courier New",Courier,monospace'],
    sans:['DM Sans','DM,system-ui,sans-serif'],
    serif:['Serif','Georgia,serif']
  };
  const motion={none:'Off',rain:'Rain',snow:'Snow',stars:'Shooting stars'};
  const keys={tactile:'Tactile',click:'Clicky',linear:'Linear',bubble:'Bubble'};
  const store='arena2.studio';
  let options={theme:'lake',font:'jet',effect:'none',key:'tactile',accent:'',volume:34};
  try{
    const prefs=JSON.parse(localStorage.getItem(store));
    if(prefs){
      for (const [k,items] of Object.entries({theme:palettes,font:fonts,effect:motion,key:keys})) {
        if(Object.keys(items).includes(prefs[k])) options[k]=prefs[k];
      }
      if(/^#[0-9a-f]{6}$/i.test(prefs.accent)) options.accent=prefs.accent;
      if(Number.isFinite(prefs.volume)) options.volume=Math.min(100,Math.max(0,prefs.volume));
    }
  } catch {}
  function save(){try{localStorage.setItem(store,JSON.stringify(options));}catch{}}
  // Brighten very dark custom accents enough for text on the dark surfaces.
  function accentColor(hex) {
    const [r,g,b]=hex.slice(1).match(/../g).map(n=>parseInt(n,16));
    const y=(.21*r+.72*g+.07*b);
    if(y>=155) return hex;
    const mix=(155-y)/(255-y);
    return '#'+[r,g,b].map(n=>Math.round(n+(255-n)*mix).toString(16).padStart(2,'0')).join('');
  }

  function scenery(theme) {
    const illustration=window.ArenaThemes?.scenery(theme);
    if(illustration)return illustration;
    let seed=442;
    const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
    const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
    const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
    const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
    const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
    const ridge=(y,jag,c)=>path('M0 250 '+repeat(22,i=>'L'+i*58+' '+(y+rand(jag))+' ')+'V250Z',c);
    const pines=(y,c)=>repeat(63,i=>{
      const x=i*20-15, height=19+rand(50), width=height*.27;
      return '<g transform="translate('+x+' '+(y+rand(15))+') scale('+width+' '+height+')">'+path('M-1 0L-.5-.4H-.78L-.36-.7H-.54L0-1L.54-.7H.36L.78-.4H.5L1 0Z',c)+'</g>';
    });
    const city=(base,h,c,windows)=>repeat(39,i=>{
      const x=32*i-15,top=base-rand(h),w=22+rand(22);
      return rect(x,top,w,250-top,c)+rect(x+4,top-5,12,5,c)+rect(x+7,top-15,1,11,c)+
        repeat(Math.floor((246-top)/9),j=>rand(6)<3?rect(x+4+rand(4)*4,top+4+j*9,3+rand(7),2,windows):'');
    });
    let art='';
    switch(theme){
      case 'lake':case 'minimal':return '';
      case 'matrix':return repeat(38,i=>'<i style="--x:'+i*2.8+'%;--speed:'+(10+rand(14))+'s;--offset:-'+rand(23)+'s">'+repeat(21,()=>String(rand(2)))+'</i>');
      case 'cyber':
        art=dot(803,128,69,'#ff7896')+repeat(8,i=>rect(729,104+i*11,148,1+i*.86,'#6d2557'))+
          city(192,74,'#351f58','#6aeaff')+city(231,78,'#130f2c','#fe81cc')+rect(0,224,1200,26,'#201539')+
          repeat(21,i=>path('M'+(i*60)+' 224l'+((i-10)*15)+' 26h1l'+((10-i)*15)+'-26','#c96ef5'))+
          [224,227,232,241].map(y=>rect(0,y,1200,1,'#c96ef5')).join('');
        break;
      case 'midnight':
        art=dot(350,102,33,'#c4e7ff')+dot(365,93,31,'#112844')+city(178,62,'#183458','#7aa2c7')+
          city(200,61,'#091526','#efbe82')+rect(0,193,1200,58,'#112643')+
          repeat(72,()=>rect(301+rand(95),194+rand(54),2+rand(27),1,'#7aa9cd'))+
          repeat(45,()=>rect(rand(1200),194+rand(54),22+rand(25),1,'#325176'));
        break;
      case 'sakura':
        art=dot(403,111,49,'#ffb4bd')+ridge(150,34,'#844366')+
          path('M330 215L560 132L605 95H650L711 149L928 221Z','#512c52')+
          path('M552 135L605 95H650L706 146L653 121L638 132L619 117L597 132L603 116Z','#ffd3df')+
          ridge(189,23,'#3a213d')+ridge(219,14,'#211327')+
          [false,true].map(flip=>'<g'+(flip?' transform="translate(1200 13) scale(-1 1)"':'')+'>'+
          path('M72 250L93 202L77 125L31 72L91 116L108 146L151 110L168 46L160 112L237 73L163 126L121 178L136 250Z','#211222')+
          repeat(130,()=>dot(rand(264),54+rand(72),4+rand(18),['#7f344f','#c45d86','#ea8daa','#aa4a76'][rand(4)]))+'</g>').join('')+
          repeat(99,()=>dot(rand(1200),86+rand(154),1+rand(2),'#feadc7'));
        break;
      case 'space':
        art=dot(345,118,53,'#ad7bd6')+dot(329,106,47,'#7347ad')+
          '<ellipse cx="345" cy="118" rx="99" ry="12" transform="rotate(-18 345 118)" fill="none" stroke="#e6bcff" stroke-width="5"/>'+
          dot(888,139,18,'#95caff')+dot(881,135,16,'#6380bb')+
          repeat(115,()=>dot(rand(1200),rand(250),rand(2)+.5,'#e1dbff'))+
          path('M-40 255Q570 100 1250 255Z','#8273d7')+path('M-40 255Q570 110 1250 255Z','#272048')+
          repeat(18,()=>'<ellipse cx="'+rand(1200)+'" cy="'+(222+rand(34))+'" rx="'+(10+rand(29))+'" ry="5" fill="#17152f"/>');
        break;
      case 'aurora':
        art=repeat(126,i=>'<path d="M'+(i*10-5)+' '+(92+Math.sin(i*.08)*39)+'l25 -96h13l-29 123Z" fill="'+(i%3?'#46ffca':'#6999ff')+'" opacity="'+(.065+rand(19)*.01)+'"/>')+
          ridge(128,59,'#155151')+ridge(169,36,'#0b3938')+pines(238,'#081e23')+rect(0,234,1200,18,'#081e23');
        break;
      case 'tide':
        art=dot(868,136,44,'#a4deff')+path('M352 156L395 98V156ZM399 111V156H424Z','#caf1f8')+path('M337 161H437L420 183H355Z','#07172e')+
          ['#297798','#206287','#0d4467','#0c2d49','#0a1e35'].map((c,i)=>path('M-100 '+(170+i*18)+' '+repeat(10,j=>'q35 '+(i%2?'-20':'16')+' 71 0t71 0 ')+'V260H-100Z',c)).join('')+
          repeat(49,()=>rect(rand(1200),179+rand(65),4+rand(12),1,'#79c6de'));
        break;
      case 'dunes':
        art=dot(772,139,66,'#ffb564')+path('M0 139Q116 97 360 168T880 147T1200 161V250H0Z','#a54e37')+
          path('M0 225Q255 116 516 174T920 182T1200 175V250H0Z','#722f2d')+
          path('M0 147Q236 255 600 197T1200 199V250H0Z','#481f28')+
          path('M0 230Q160 172 402 216T880 220T1200 213V250H0Z','#25161d')+
          repeat(5,i=>'<path d="M'+(403+i*25)+' '+(85+rand(33))+'q6 -4 10 1q6 -6 11 -3" stroke="#24141a" fill="none" stroke-width="2"/>');
        break;
      case 'winter':
        art=dot(406,111,44,'#e9f6ff')+ridge(123,40,'#a3c3e2')+ridge(135,48,'#52688b')+
          pines(228,'#2d4664')+path('M0 227Q166 204 335 224T816 215T1200 231V250H0Z','#7e9fc1')+
          pines(256,'#18293e')+rect(0,249,1200,2,'#18293e')+repeat(98,()=>dot(rand(1200),35+rand(209),1.6,'#e9f6ff'));
        break;
      case 'ember':
        art=ridge(148,40,'#893926')+path('M224 219L483 142L568 81H660L744 154L999 229Z','#341825')+
          path('M537 105L568 81H661L706 121L651 98L668 129L633 96L614 114L592 94Z','#fa633f')+
          path('M590 96L511 166L536 164L458 219L550 160L529 158L609 93Z','#ffaf62')+
          ridge(178,38,'#2b141a')+ridge(197,32,'#1a1015')+repeat(93,()=>dot(438+rand(306),30+rand(89),1+rand(2),'#ff9a5d'));
    }
    return '<svg viewBox="0 0 1200 250" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">'+art+'</svg>';
  }
  function weather(){
    const fx=el('studio-motion'), mode=options.effect;
    fx.dataset.fx=mode;
    const count={rain:76,snow:45,stars:5,none:0}[mode];
    fx.innerHTML=Array.from({length:count},(_,i)=>{
      const speed=mode==='rain'?1.1+Math.random()*.7:6+Math.random()*8;
      return '<i style="--x:'+Math.random()*121+'%;--y:'+Math.random()*64+'%;--speed:'+speed+'s;--offset:-'+(speed*i/count)+'s;--fluff:'+(2+Math.random()*3)+'px"></i>';
    }).join('');
  }
  function palette(){
    const [_,deep,horizon,accent]=palettes[options.theme], body=document.body;
    const ink=options.accent?accentColor(options.accent):accent;
    body.style.setProperty('--deep',deep);
    body.style.setProperty('--horizon',horizon);
    body.style.setProperty('--accent',ink);
    body.dataset.studio=options.theme;
    el('studio-accent').value=ink;
    el('studio-reset').disabled=!options.accent;
    el('studio-theme').value=options.theme;
    document.querySelectorAll('[data-studio-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.studioPick===options.theme)));
    window.ArenaThemes?.sync(options.theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',deep);
  }
  function choose(theme,fromUser=true){
    if(!Object.hasOwn(palettes,theme))return;
    if(fromUser)window.ArenaClub?.useTheme?.('');
    options.theme=theme;
    options.accent='';
    palette();
    el('studio-scenery').innerHTML=scenery(theme);
    save();
  }
  function typeface(){
    document.body.style.setProperty('--studio-type',fonts[options.font][1]);
    if(window.Event) window.dispatchEvent(new window.Event('resize'));
  }

  // All sounds are built locally. Unlock audio only after a user gesture.
  let ac=null, noise=null, music=null, timer=0;
  function audio(){
    if(!ac) {
      ac=new (window.AudioContext || window.webkitAudioContext)();
      noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.32),ac.sampleRate);
      const values=noise.getChannelData(0);
      for(let i=0;i<values.length;i++) values[i]=Math.random()*2-1;
    }
    if(ac.state==='suspended') ac.resume().catch(audioError);
    el('studio-warning').textContent='';
    return ac;
  }
  function audioError(){
    stopMusic();
    el('studio-warning').textContent='Audio is unavailable. Check your browser sound settings.';
  }
  function envelope(out,t,attack,length,peak){
    const level=ac.createGain();
    level.gain.setValueAtTime(.00001,t);
    level.gain.linearRampToValueAtTime(peak,t+attack);
    level.gain.exponentialRampToValueAtTime(.00001,t+length);
    level.connect(out);
    return level;
  }
  function note(out,t,pitch,length,peak,wave='sine',endPitch=null,attack=.006){
    const osc=ac.createOscillator();
    osc.type=wave;
    osc.frequency.setValueAtTime(pitch,t);
    if(endPitch) osc.frequency.exponentialRampToValueAtTime(endPitch,t+length*.65);
    osc.connect(envelope(out,t,attack,length,peak));
    osc.start(t);osc.stop(t+length+.01);
  }
  function tap(out,t,cutoff,decay,peak){
    const src=ac.createBufferSource(), filter=ac.createBiquadFilter();
    filter.type='bandpass';filter.frequency.value=cutoff;filter.Q.value=1.1;
    src.buffer=noise;
    src.connect(filter);filter.connect(envelope(out,t,.001,decay,peak));
    src.start(t,Math.random()*.06);src.stop(t+decay);
  }
  function play(kind){
    try {
      const out=audio().destination, t=ac.currentTime+.002;
      if(kind==='on'||kind==='finish'){
        const tones=kind==='on'?[490,659]:[440,554,659,880];
        tones.forEach((f,i)=>note(out,t+i*.079,f,.32,.058));
      }else if(kind==='miss'){
        note(out,t,171,.125,.077,'triangle',95);
      }else{
        const k=options.key, detune=.94+Math.random()*.12;
        if(k==='bubble') note(out,t,370*detune,.075,.074,'sine',920);
        else {
          const [impact,tick,level]={
            tactile:[295,2080,.13], click:[460,4870,.13],linear:[182,910,.085]
          }[k];
          note(out,t,impact*detune,.064,.072,'triangle',impact*.43,.001);
          tap(out,t,tick*detune,.049,level);
          if(k!=='linear') tap(out,t+.011,tick*.72,.04,.08);
          if(k==='click') tap(out,t+.037,5500,.029,.059);
        }
      }
      return true;
    }catch{audioError();return false;}
  }

  // Eight bars of electric piano, syncopated bass and brushed percussion.
  const chords=[
    [41,53,57,60,64,67],[40,52,55,59,62,67],[38,53,57,60,64,69],[43,53,55,59,62,69],
    [36,52,55,59,62,67],[45,52,55,60,64,71],[38,53,57,60,64,69],[43,53,57,59,62,67]
  ];
  const melody=[[4,3,2],[2,3,5],[3,4,2],[3,2,0],[5,3,4],[4,2,1],[2,3,4],[3,2,0]];
  const hz=n=>440*2**((n-69)/12);
  function stepSound(index,time) {
    const s=index%16, bar=Math.floor(index/16)%8, chord=chords[bar];
    const t=time+(s%2===1 ? .026 : 0);
    if(s===0||s===10){
      for(let i=1;i<5;i++){
        const when=t+i*.013, freq=hz(chord[i]);
        note(music,when,freq,s===0?3.15:1.3,.094,'sine',null,.022);
        note(music,when,freq*2.004,.54,.014,'sine',null,.009);
      }
    }
    if(s===0||s===7||s===11) note(music,t,hz(chord[0]+(s===7?7:0)),1.55,.215,'sine',null,.023);
    const phrase=[3,8,13].indexOf(s);
    if(phrase>=0 && melody[bar][phrase]){
      const freq=hz(chord[melody[bar][phrase]]+12);
      note(music,t,freq,1.34,.052,'sine',null,.024);
      note(music,t+.34,freq,1.2,.014,'sine',null,.013);
    }
    if(s===0||s===9||(s===14&&bar%2)) note(music,t,102,.28,.19,'sine',37,.003);
    if(s===4||s===12) {
      tap(music,t+.02,1450,.205,.101);
      note(music,t+.02,170,.096,.059,'triangle',113);
    }
    if(s%2===0) tap(music,t,7200,.108,s%4===2 ? .046 : .026);
  }
  function stopMusic(){
    clearInterval(timer);timer=0;
    const bus=music;
    if(bus){
      bus.gain.setTargetAtTime(0,ac.currentTime,.034);
      setTimeout(()=>bus.disconnect(),220);
    }
    music=null;
    if(el('studio-music')) el('studio-music').checked=false;
  }
  function startMusic(){
    if(music) return;
    try{
      audio();
      music=ac.createGain();
      music.gain.value=options.volume/100;
      music.connect(ac.destination);
      let step=0, next=ac.currentTime+.045;
      const schedule=()=>{
        if(!music) return;
        if(next<ac.currentTime) next=ac.currentTime+.02;
        while(next<ac.currentTime+.3){
          stepSound(step++,next);
          next+=60/74/4;
        }
      };
      schedule(); timer=window.setInterval(schedule,90);
    }catch{audioError();}
  }
  function select(id,title,items){
    const list=Object.entries(items).map(([key,n])=>'<option value="'+key+'">'+(Array.isArray(n)?n[0]:n)+'</option>').join('');
    return '<div class="pref studio-'+id+'-row"><label for="studio-'+id+'">'+title+'</label><div class="studio-select"><select id="studio-'+id+'">'+list+'</select></div></div>';
  }
  function init(){
    const root=el('studio'), dialog=el('preferences');
    if(!root||!dialog||dialog.classList.contains('studio-ready')) return;
    dialog.classList.add('studio-ready');
    const shell=document.createElement('div'), base=document.createElement('div');
    shell.className='studio-shell';
    dialog.insertBefore(shell,root);
    base.innerHTML='<h3>Typing</h3>';
    for(const row of [...dialog.children]) if(row.classList.contains('pref')) base.append(row);
    shell.append(base,root);
    const sceneLabel=base.querySelector('label[for=scene]');
    if(sceneLabel) sceneLabel.textContent='Background scenery';
    const swatches=Object.entries(palettes).filter(([key])=>!window.ArenaThemes?.extra.includes(key)).map(([k,[name,deep,hue,accent]])=>
      '<button type="button" aria-label="'+name+'" title="'+name+'" data-studio-pick="'+k+'" style="--sw-deep:'+deep+';--sw-hue:'+hue+';--sw-accent:'+accent+'"></button>').join('');
    root.innerHTML='<h3>Look &amp; sound</h3>'+select('theme','Theme',palettes)+
      '<div class="studio-swatches" role="group" aria-label="Theme presets">'+swatches+'</div>'+
      '<div class="pref"><label for="studio-accent">Accent</label><div class="studio-tone"><button type="button" id="studio-reset">Default</button><input id="studio-accent" type="color" title="Dark shades are brightened for readability"></div></div>'+
      select('font','Typing font',fonts)+select('effect','Animation',motion)+select('key','Key sound',keys)+
      '<div class="pref"><label for="studio-music">Lo-fi music</label><div class="studio-tone"><input type="range" id="studio-volume" min="0" max="100" aria-label="Music volume"><input id="studio-music" type="checkbox" role="switch"></div></div>'+
      '<p id="studio-warning" class="studio-warning" role="status"></p>';
    el('sky').insertAdjacentHTML('beforeend','<div id="studio-scenery"></div><div id="studio-motion"></div>');
    for(const [id,action] of Object.entries({
      theme:choose,font:typeface,effect:weather,
      key:()=>{if(play('key')) window.arenaEnableSound?.();}
    })){
      const input=el('studio-'+id);
      input.value=options[id];
      input.onchange=()=>{
        options[id]=input.value;
        action(input.value);
        save();
      };
    }
    for(const b of root.querySelectorAll('[data-studio-pick]')) b.onclick=()=>choose(b.dataset.studioPick);
    el('studio-accent').oninput=e=>{
      options.accent=e.target.value;
      document.body.style.setProperty('--accent',accentColor(options.accent));
      el('studio-reset').disabled=false;
      save();
    };
    el('studio-accent').onchange=e=>{options.accent=e.target.value;palette();save();};
    el('studio-reset').onclick=()=>{options.accent='';palette();save();};
    el('studio-music').onchange=e=>e.target.checked?startMusic():stopMusic();
    el('studio-volume').value=options.volume;
    el('studio-volume').oninput=e=>{
      options.volume=Number(e.target.value);save();
      if(music) music.gain.setTargetAtTime(options.volume/100,ac.currentTime,.034);
    };
    document.addEventListener('visibilitychange',()=>document.body.classList.toggle('studio-idle',document.hidden));
    window.addEventListener('pagehide',stopMusic);
    palette();
    el('studio-scenery').innerHTML=scenery(options.theme);
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const motionState=()=>{
      const select=el('studio-effect');
      select.disabled=Boolean(reduced?.matches);
      select.options[0].textContent=select.disabled?'Reduced motion':'Off';
      select.value=select.disabled?'none':options.effect;
    };
    reduced?.addEventListener?.('change',motionState);
    motionState();
    weather();
    typeface();
  }
  window.ArenaStudio={init,play,stopMusic,choose};
})();
