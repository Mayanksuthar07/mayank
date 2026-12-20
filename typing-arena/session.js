'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const fmt = ms => (ms/1000).toFixed(1)+'s';
  let round, events, ghost, allowGhost, label, result, race, comparison, clock;
  let frame=0, replay, pointer=0, position=0, last=0, playing=false;
  let cache={};
  try {cache=JSON.parse(localStorage.getItem('arena.ghost.v2'))||{};} catch {}
  const stored=key=>cache[key]||null;

  function reset(active, key, compare, timeBest, isPreset) {
    stopReplay();
    round=active;label=key;allowGhost=isPreset;
    events=[];comparison=null;
    ghost=allowGhost && (stored(key)||(timeBest?{wpm:timeBest}:null));
    race=compare && !!isPreset;
    $('ghostTrack').hidden=!race;
    $('ghostNote').hidden=true;
    $('pace').textContent=ghost?'Best pace · '+ghost.wpm+' WPM':'Finish to set your first ghost';
  }
  function log(key,whole,now) {
    if (round.state==='ready') return;
    const ms=Math.floor(round.elapsed(now));
    events.push([ms,key,whole]);
  }
  function pace(s) {
    if (!race) return;
    const target=ghost?.points;
    let other=0;
    if (target?.length) {
      const i=target.findIndex(p=>p[0]>s.ms);
      if (i===-1) other=target.at(-1)[1];
      else if(i>0) {
        const [t,a]=target[i-1], [end,b]=target[i];
        other=Math.round(a+(b-a)*(s.ms-t)/Math.max(1,end-t));
      }
    } else if (ghost) other=Math.round(ghost.wpm*s.ms/12000);
    const goal=round.limit?Math.max(1,(ghost?.wpm||50)*round.limit/12000,s.correct):round.words.join(round.separator).length;
    const distance=s.correct-other;
    $('yourBar').style.width=Math.min(100,100*s.correct/goal)+'%';
    $('theirBar').style.width=Math.min(100,100*other/goal)+'%';
    $('lead').textContent=!ghost?s.correct+' correct':!distance?'Level':Math.abs(distance)+' chars '+(distance>0?'ahead':'behind');
  }
  function finish(stats,record) {
    result=stats;
    clock=new Date();
    if (race&&ghost) {
      comparison=stats.wpm-ghost.wpm;
      $('ghostNote').textContent='Ghost race · '+(comparison===0?'Matched your best':Math.abs(comparison)+' WPM '+(comparison>0?'ahead':'behind'))+' · Previous best '+ghost.wpm+' WPM';
      $('ghostNote').hidden=false;
    } else if(race&&record) {
      $('ghostNote').textContent='Ghost saved. Race this pace with Retry.';
      $('ghostNote').hidden=false;
    }
    if (!allowGhost || !(record || (!stored(label) && stats.wpm===ghost?.wpm))) return;
    // Only preset targets and their net progress are persisted, never typed input.
    const points=[[0,0],...round.samples.map(p=>[Math.round(p.ms),Math.round(p.wpm*Math.max(1000,p.ms)/12000)])];
    points[points.length-1][1]=stats.correct;
    cache[label]={wpm:stats.wpm,words:round.words.slice(),points,stamp:Date.now()};
    const old=Object.keys(cache).sort((a,b)=>cache[b].stamp-cache[a].stamp);
    old.slice(100).forEach(k=>delete cache[k]);
    try {localStorage.setItem('arena.ghost.v2',JSON.stringify(cache));} catch {}
  }
  function renderAt(t) {
    if (t<position||!replay) {
      replay=new Round(round.words,round.limit/1000,round.code);
      pointer=0;
    }
    position=t;
    while (pointer<events.length && events[pointer][0]<=t) {
      const [at,key,whole]=events[pointer++];
      if (key==='Backspace') replay.backspace(whole,at);
      else replay.type(key,at);
    }
    $('seek').value=Math.round(t);
    $('position').textContent=fmt(t)+' / '+fmt(result.ms);
    const m=replay.metrics(t);
    $('replayMetrics').textContent=m.wpm+' WPM  ·  '+m.accuracy+'% accuracy  ·  '+m.errors+' errors';
    const view=$('replayWords');
    const frag=document.createDocumentFragment();
    const current=replay.cursor;
    for(let i=Math.max(0,current-(round.code?1:4));i<=Math.min(round.words.length-1,current+(round.code?3:10));i++) {
      const actual=replay.typed[i]||'', target=replay.words[i];
      const word=document.createElement('span');
      word.className='playWord';
      for(let k=0;k<Math.max(actual.length,target.length);k++) {
        const ch=document.createElement('span');
        ch.textContent=actual[k]||target[k];
        if(actual[k]) ch.className=actual[k]===target[k]?'good':'bad';
        else if(i<current) ch.className='bad';
        if(i===current&&k===actual.length&&t<result.ms) ch.classList.add('now');
        word.append(ch);
      }
      if(i===current&&actual.length>=target.length&&t<result.ms) {
        const ch=document.createElement('span');ch.className='now';word.append(ch);
      }
      frag.append(word,document.createTextNode(round.separator));
    }
    view.replaceChildren(frag);
    const marker=view.querySelector('.now');
    if(marker) view.scrollTop=Math.max(0,marker.offsetTop-view.clientHeight*.45);
  }
  function stopReplay(){
    if(frame) cancelAnimationFrame(frame);
    frame=0; playing=false;
    $('playReplay').textContent='▶';
    $('playReplay').setAttribute('aria-label','Play replay');
  }
  function advance(now) {
    if(!playing||!$('replayDialog').open) return stopReplay();
    const t=Math.min(result.ms,position+Math.max(0,now-last)*Number($('rate').value));
    if (t>=result.ms || now-last>=34) {renderAt(t);last=now;}
    if(t>=result.ms) stopReplay();
    else frame=requestAnimationFrame(advance);
  }
  function startReplay(){
    if(position>=result.ms) renderAt(0);
    last=performance.now();playing=true;
    $('playReplay').textContent='Ⅱ';
    $('playReplay').setAttribute('aria-label','Pause replay');
    frame=requestAnimationFrame(advance);
  }
  function viewReplay() {
    $('seek').max=Math.ceil(result.ms);
    window.arenaOpenDialog('replayDialog');
    replay=null;renderAt(0);startReplay();
  }
  $('playReplay').onclick=()=>playing?stopReplay():startReplay();
  $('seek').oninput=()=>{stopReplay();renderAt(Math.min(result.ms,Number($('seek').value)));};
  $('replayDialog').addEventListener('close',stopReplay);
  $('replay').onclick=viewReplay;

  function paintCard() {
    const canvas=$('scorePic');
    const ctx=canvas.getContext('2d');
    const accent=getComputedStyle(document.body).getPropertyValue('--accent').trim()||'#c3afff';
    const ink='#f1eeff';
    ctx.fillStyle='#0d0d22';ctx.fillRect(0,0,1080,1920);
    const sky=getComputedStyle($('lake')).backgroundImage;
    const bg=new Image();
    const draw=()=>{
      if(bg.naturalWidth) {
        const width=1875,h=625;
        ctx.drawImage(bg, -430,1920-h,width,h);
        const fade=ctx.createLinearGradient(0,1295,0,1560);
        fade.addColorStop(0,'#0d0d22');fade.addColorStop(1,'rgba(13,13,34,0)');
        ctx.fillStyle=fade;ctx.fillRect(0,1295,1080,265);
      }
      ctx.fillStyle='#8274c4';
      for(let i=0;i<75;i++)ctx.fillRect((i*73)%1080,(i*i*67)%1430,3+(i%4),3+(i%4));
      const text=(str,x,y,size,color=ink,font='DM',max=914)=>{
        ctx.font=(font==='Jet'?'400 ':'700 ')+size+'px '+font+',sans-serif';
        ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(str,x,y,max);
      };
      text('Typing Arena',540,185,87,ink,'Outfit');
      text(clock.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),540,259,39,'#bdb9d8');
      text(String(result.wpm),540,670,314,accent,'Outfit');
      text('WORDS PER MINUTE',540,758,48);
      text(label,540,863,45,'#bbb4dc');
      const columns=[[result.accuracy+'%','Accuracy'],[fmt(result.ms),'Time'],[result.errors+'','Errors']];
      columns.forEach(([n,k],i)=>{
        text(n,215+i*325,1060,63,ink,'Jet',305);text(k,215+i*325,1125,37,'#bdb9d8');
      });
      const vals=round.samples,top=Math.max(10,...vals.map(p=>p.wpm));
      ctx.strokeStyle=accent;ctx.lineWidth=8;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(98,1410);
      for(const p of vals) ctx.lineTo(98+884*p.ms/Math.max(1,result.ms),1410-162*p.wpm/top);
      ctx.stroke();
      canvas.setAttribute('aria-label',label+', '+result.wpm+' WPM, '+result.accuracy+' percent accuracy');
      $('savePic').disabled=false;
      canvas.toBlob(b=>{
        if(!b||!navigator.canShare||typeof File==='undefined')return;
        const file=new File([b],'Typing-Arena.png',{type:'image/png'});
        $('shareNative').hidden=!navigator.canShare?.({files:[file]});
        $('shareNative').onclick=async()=>{
          try{await navigator.share({files:[file],title:'Typing Arena'});}
          catch(e){if(e.name!=='AbortError') $('savePic').click();}
        };
      });
    };
    $('savePic').disabled=true;$('shareNative').hidden=true;
    bg.onload=draw;bg.onerror=draw;
    if(window.location.protocol==='file:'&&!sky?.includes('data:image')) {draw();return;}
    bg.src=sky?.match(/url\(["']?(.*?)["']?\)/)?.[1]||'lake.webp';
  }
  $('share').onclick=()=>{window.arenaOpenDialog('cardDialog');paintCard();};
  $('savePic').onclick=()=>{
    const a=document.createElement('a');
    a.href=$('scorePic').toDataURL('image/png');
    a.download='Typing-Arena-'+result.wpm+'-WPM.png';
    document.body.append(a);a.click();a.remove();
  };
  window.ArenaSession={reset,log,pace,finish,stored};
})();
