'use strict';
(() => {
  const page='https://mayanksuthar07.github.io/mayank/typing-arena/?v=4.0';
  const preference='arena.ghost.cps.on';
  const replayKey=seconds=>'arena.ghost.cps.'+seconds;
  const cache=new Map();
  let round;
  const svg=path=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  const icons={
    battle:svg('M3 3h4l13 13-4 4L3 7V3zm11 17 6-6m-2 4 4 4M3 21l6-6m-6-1 7 7m4-13 4-4h3v3l-4 4'),
    ghost:svg('M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3-4 3ZM9 10v2m6-2v2'),
    link:svg('M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l1.8-1.8'),
    save:svg('M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5')
  };
  function read(key) {
    try {return JSON.parse(localStorage.getItem(key))??cache.get(key);}catch{return cache.get(key);}
  }
  function write(key,value) {
    cache.set(key,value);
    try {localStorage.setItem(key,JSON.stringify(value));}catch{}
  }
  function challenge() {
    const match=/^#challenge=(1|5|10|15|30)-([1-9]\d{0,5})$/.exec(window.location?.hash||'');
    return match?{seconds:Number(match[1]),count:Number(match[2])}:null;
  }
  function clearChallenge(){
    try {window.history.replaceState(null,'','#cps');}catch{}
  }
  function close(){
    round?.race.remove();
    round?.actions?.remove();
    round?.feedback?.remove();
    round?.summary?.remove();
    round=null;
  }
  function validBins(bins,seconds,count){
    return Array.isArray(bins)&&bins.length===seconds&&bins.every(n=>Number.isSafeInteger(n)&&n>=0)&&bins.reduce((a,b)=>a+b,0)===count;
  }
  function ready({root,seconds,best=0}={}){
    close();
    const panel=root?.querySelector('.cps-panel');
    if(!panel)return;
    const invite=challenge();
    if(invite&&invite.seconds!==seconds)clearChallenge();
    const goal=invite?.seconds===seconds?invite.count:0;
    const old=read(replayKey(seconds));
    const bins=validBins(old,seconds,best)?old:null;
    const race=document.createElement('div');
    race.className='cs-race';
    race.innerHTML=`<div class="cs-controls"><button type="button" class="cs-toggle"></button>
      <button type="button" class="cs-battle">${icons.battle}Battle friends</button><span class="cs-label"></span></div>
      <div class="cs-duel" hidden>
        <div><span>You</span><i><b></b></i><strong>0</strong></div>
        <div><span></span><i><b></b></i><strong>0</strong></div>
      </div>`;
    panel.before(race);
    const toggle=race.querySelector('.cs-toggle'),label=race.querySelector('.cs-label'),duel=race.querySelector('.cs-duel');
    const battle=race.querySelector('.cs-battle');
    battle.hidden=typeof window.arenaCpsBattle!=='function';
    battle.onclick=()=>window.arenaCpsBattle?.();
    const r=round={root,seconds,best,bins,goal,race,toggle,battle,label,duel,enabled:read(preference)===true,
      bars:duel.querySelectorAll('b'),totals:duel.querySelectorAll('strong'),last:'',started:false};
    function render(){
      const limit=r.goal||(r.enabled?r.best:0);
      r.limit=limit;
      duel.hidden=!limit;
      duel.lastElementChild.firstElementChild.textContent=r.goal?'Target':'Ghost';
      if(r.goal){
        toggle.textContent='Leave challenge';
        toggle.removeAttribute('aria-pressed');
        label.textContent='Beat '+r.goal+' '+(r.goal===1?'click':'clicks')+' in '+seconds+'s · '+(r.goal/seconds).toFixed(2)+' CPS';
      }else{
        toggle.innerHTML=icons.ghost+'Ghost race';
        toggle.setAttribute('aria-pressed',String(r.enabled));
        label.textContent=!r.enabled?'Race your personal best':!best?'Finish a round to set your ghost':
          (bins?'Your best round':'Your best average')+' · '+(best/seconds).toFixed(2)+' CPS';
      }
    }
    toggle.onclick=()=>{
      if(round!==r||r.started)return;
      if(r.goal){clearChallenge();r.goal=0;}
      else {r.enabled=!r.enabled;write(preference,r.enabled);}
      render();
    };
    render();
  }

  // Interpolate recorded per-second totals. Old bests and challenge links only
  // contain a final count, so those races use the target's average pace.
  function tick({elapsed,count,seconds}={}){
    const r=round;
    if(!r||r.finished||r.seconds!==seconds||!Number.isFinite(elapsed))return;
    if(!r.started){r.started=true;r.toggle.disabled=true;r.battle.disabled=true;}
    if(!r.limit)return;
    const time=Math.min(seconds,Math.max(0,elapsed/1000));
    let rival;
    if(r.goal||!r.bins)rival=Math.floor(r.limit*time/seconds);
    else{
      const whole=Math.floor(time);
      rival=Math.floor((r.bins[whole]||0)*(time-whole));
      for(let i=0;i<whole;i++)rival+=r.bins[i];
    }
    const key=count+'/'+rival;
    if(key===r.last)return;
    r.last=key;
    const delta=count-rival;
    r.label.textContent=(r.goal?'Challenge':'Ghost')+' · '+(delta===0?'Tied':Math.abs(delta)+(delta>0?' ahead':' behind'));
    [count,rival].forEach((n,i)=>{
      r.totals[i].textContent=String(n);
      r.bars[i].style.transform='scaleX('+Math.min(1,n/r.limit)+')';
    });
  }

  function finish(data={}){
    const {root,seconds,count,best=0,bins}=data;
    const foot=root?.querySelector('.cps-foot');
    if(!foot||!count||!seconds)return;
    const r=round;
    if(!r||r.finished||r.root!==root||r.seconds!==seconds)return;
    r.finished=true;
    if(count>best||count===best&&!r.bins){
      if(validBins(bins,seconds,count))write(replayKey(seconds),bins.slice());
    }
    r.race.hidden=true;
    if(r.limit){
      const delta=count-r.limit;
      const context=r.goal?'Challenge':'Ghost race';
      const outcome=delta>0?'won':delta===0?'tied':'lost';
      const msg=document.createElement('p');
      msg.className='cs-summary';
      msg.setAttribute('role','status');
      msg.textContent=context+' '+outcome+' · '+count+' vs '+r.limit+' clicks';
      foot.before(msg);
      r.summary=msg;
    }
    const actions=r.actions=document.createElement('div');
    actions.className='cs-actions';
    actions.innerHTML=`<button type="button" class="cs-link">${icons.link}Copy challenge</button>
      <button type="button" class="cs-story" title="Download a 1080 × 1920 PNG for your story">${icons.save}Save story</button>`;
    const feedback=r.feedback=document.createElement('div');
    feedback.className='cs-feedback';
    feedback.innerHTML='<span role="status"></span><input type="text" aria-label="Challenge link" readonly hidden>';
    const msg=feedback.firstElementChild,field=feedback.lastElementChild;
    foot.append(actions);
    foot.after(feedback);
    const url=page+'#challenge='+seconds+'-'+count;
    actions.querySelector('.cs-link').onclick=async()=>{
      if(round!==r)return;
      field.hidden=true;
      try{
        await window.navigator.clipboard.writeText(url);
        msg.textContent='Challenge link copied. Send it to a friend to race your score.';
      }catch{
        if(round!==r)return;
        msg.textContent='Copy this link to challenge a friend.';
        field.hidden=false;
        field.value=url;
        field.focus();
        field.select();
      }
    };
    const save=actions.querySelector('.cs-story');
    save.onclick=async()=>{
      if(round!==r||save.disabled)return;
      save.disabled=true;field.hidden=true;
      msg.textContent='Making your story…';
      try {
        const png=await story(data);
        if(round!==r)return;
        const a=document.createElement('a');
        a.href=window.URL.createObjectURL(png);
        a.download='typing-arena-'+seconds+'s-'+count+'-clicks.png';
        document.body.append(a);
        a.click();a.remove();
        window.setTimeout(()=>window.URL.revokeObjectURL(a.href),30000);
        msg.textContent='Story PNG ready. Add it to your story with the challenge link.';
      }catch{msg.textContent='Couldn’t save the story. Check that the image loaded and try again.';}
      finally{save.disabled=false;}
    };
  }

  // Compose the 9:16 story locally, from the same sticker and rank as the result.
  async function story({root,count,seconds,id,stars,name,joke}){
    let sheet=root.querySelector('#arc-cps-sheet');
    if(!sheet){sheet=new window.Image();sheet.src='cps-mascots.webp';}
    if(sheet.decode)await sheet.decode();
    if(!sheet.naturalWidth||!sheet.naturalHeight)throw new Error('Image not loaded');
    await document.fonts?.ready;
    const canvas=document.createElement('canvas');
    canvas.width=1080;canvas.height=1920;
    const ctx=canvas.getContext('2d');
    const ink='#f9f6ff',mint='#7eeeda',gold='#ffb566',violet='#c1acff';
    const sky=ctx.createLinearGradient(0,0,0,1920);
    sky.addColorStop(0,'#111127');sky.addColorStop(.55,'#282141');sky.addColorStop(1,'#111129');
    ctx.fillStyle=sky;ctx.fillRect(0,0,1080,1920);
    const halo=ctx.createRadialGradient(540,650,60,540,650,570);
    halo.addColorStop(0,'#b7714d96');halo.addColorStop(.6,'#77456055');halo.addColorStop(1,'#44396500');
    ctx.fillStyle=halo;ctx.fillRect(0,0,1080,1300);
    for(let n=0;n<112;n++){
      const x=(n*97+25)%1080,y=(n*n*313+71)%1920;
      if(x>120&&x<960&&y>134&&y<1720)continue;
      const k=n%3+2;
      ctx.fillStyle=n%5?'#e7d4ff75':'#ffeecc';
      ctx.fillRect(x,y,k,k);
      if(n%5===0){ctx.fillRect(x-2*k,y,5*k,k);ctx.fillRect(x,y-2*k,k,5*k);}
    }
    ctx.textAlign='center';ctx.textBaseline='middle';
    function text(value,y,size,color,max=930,face='Outfit'){
      ctx.font='700 '+size+'px '+face+', sans-serif';
      ctx.fillStyle=color;ctx.fillText(value,540,y,max);
    }
    function line(y,w,color){ctx.fillStyle=color;ctx.fillRect((1080-w)/2,y,w,3);}
    text('Typing Arena',208,66,violet);
    text('C L I C K   S P E E D   T E S T',285,29,mint);
    ctx.beginPath();ctx.arc(540,623,270,0,2*Math.PI);ctx.fillStyle='#282248';ctx.fill();
    ctx.strokeStyle='#ffbc8070';ctx.lineWidth=5;ctx.stroke();
    const w=sheet.naturalWidth/4,h=sheet.naturalHeight/4;
    ctx.drawImage(sheet,id%4*w,Math.floor(id/4)*h,w,h,311,391,458,458);
    text(name+'!',987,96,gold);
    for(let i=0;i<5;i++){
      ctx.beginPath();
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5-Math.PI/2,r=j%2?17:37;
        const x=540+96*(i-2)+r*Math.cos(a),y=1093+r*Math.sin(a);
        if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      }
      ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=5;
      ctx.strokeStyle=i<stars?'#ffe070':'#9589aa';
      if(i<stars){ctx.fillStyle=ctx.strokeStyle;ctx.fill();}
      ctx.stroke();
    }
    text((count/seconds).toFixed(2)+' CPS',1248,154,ink);
    text(count+(count===1?' click':' clicks')+' in '+seconds+(seconds===1?' second':' seconds'),1368,53,mint,920,'DM');
    line(1441,780,'#766294');
    ctx.font='700 45px DM, sans-serif';
    const lines=[''];
    for(const word of ('“'+joke+'”').split(' ')){
      const i=lines.length-1,trial=lines[i]?lines[i]+' '+word:word;
      if(ctx.measureText(trial).width>882&&lines[i])lines.push(word);else lines[i]=trial;
    }
    lines.forEach((str,i)=>text(str,1546+(i-(lines.length-1)/2)*56,45,ink,882,'DM'));
    text('Can you beat me?',1704,54,gold);
    text('mayanksuthar07.github.io/mayank/typing-arena',1771,29,violet,930,'DM');
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG failed')),'image/png'));
  }
  window.ArenaSocial={ready,tick,finish,close,challenge};
})();
