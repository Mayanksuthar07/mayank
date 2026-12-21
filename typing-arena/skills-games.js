'use strict';
(() => {
  const modes = {
    reaction: {
      name:'Reaction Time', color:'#75f0b7', unit:'ms', spec:'5 signals',
      task:'Tap when the light turns green.',
      tip:'Tap or press Space when you see GO. The average of five tries is your score. Lower is better.',
      art:'<path fill="#219d95" d="M19 4h15l-8 13h9L15 33l5-11H8Z"/><path fill="#7ff0b9" d="M18 2h14l-9 13h10L13 31l5-11H6Z"/><path fill="#edffb5" d="M18 2h6L11 18H8Z"/>'
    },
    aim: {
      name:'Aim Trainer', color:'#ff91ae', unit:'hits', spec:'20 seconds',
      task:'Hit the moving targets with precision.',
      tip:'Click or tap the moving target. Each hit moves it to a new spot. Misses lower your accuracy.',
      art:'<g fill="none"><circle cx="20" cy="18" r="13" fill="#281830" stroke="#dc427d" stroke-width="4"/><circle cx="20" cy="16" r="13" stroke="#ff94ae" stroke-width="3"/><circle cx="20" cy="16" r="7" stroke="#ff94ae" stroke-width="2"/><path stroke="#fff9dc" stroke-width="2" d="M20 0v7m0 18v7M4 16h7m18 0h7"/><circle cx="20" cy="16" r="3" fill="#fff6bc"/></g>'
    },
    space: {
      name:'Spacebar Challenge', color:'#ffd183', unit:'presses', spec:'10 seconds',
      task:'Find your fastest spacebar rhythm.',
      tip:'Press and release Space as fast as you can. On mobile, tap the key below. Your first press starts the timer.',
      art:'<path fill="#874b3e" d="M1 11h38v13H1Z"/><path fill="#efa24e" d="M1 9h38v13H1Z"/><path fill="#ffe391" d="M2 8h36v10H2Z"/><path fill="#673354" d="M10 12h2v2h16v-2h2v4H10Z"/><path stroke="#fff7b9" d="M8 3v3m12-6v5m12-2v3"/>'
    },
    memory: {
      name:'Memory Game', color:'#c3a4ff', unit:'levels', spec:'Endless',
      task:'Remember a growing light sequence.',
      tip:'Watch the order, then repeat it using the pads or keys 1–4. Each level adds one flash.',
      art:['#72efbe','#ffd183','#ff91ae','#a590fa'].map((fill,i)=>{
        const x=6+i%2*15,y=2+Math.floor(i/2)*15;
        return `<rect x="${x}" y="${y+2}" width="13" height="12" fill="#1a163b"/><rect x="${x}" y="${y}" width="13" height="12" fill="${fill}"/><path fill="#ffffff90" d="M${x+1} ${y+1}h10v2H${x+1}Z"/>`;
      }).join('')
    }
  };
  const fmt=(key,n)=>n+' '+(n===1?({aim:'hit',space:'press',memory:'level'})[key]||'ms':modes[key].unit);
  const bestKey=key=>'arena.skills.v1.'+key;
  const session={};
  const isBetter=(key,n,prev)=>!prev||(key==='reaction'?n<prev:n>prev);
  function best(key){
    let value=session[key]||0;
    try{
      const saved=Number(localStorage.getItem(bestKey(key)));
      if(Number.isSafeInteger(saved)&&saved>0&&isBetter(key,saved,value))value=saved;
    }catch{}
    return value;
  }
  function save(key,score){
    const prior=best(key), improved=score>0&&isBetter(key,score,prior);
    if(improved){
      session[key]=score;
      try{localStorage.setItem(bestKey(key),String(score));}catch{}
    }
    try{
      const storageKey='arena.arcade.v1';
      const data=JSON.parse(localStorage.getItem(storageKey)||'{}');
      data.games=(Number.isSafeInteger(data.games)?data.games:0)+1;
      localStorage.setItem(storageKey,JSON.stringify(data));
    }catch{}
    return improved;
  }
  const art=mode=>`<svg class="sg-icon" viewBox="0 0 40 32" aria-hidden="true" shape-rendering="crispEdges">${mode.art}</svg>`;
  function cards(){
    return `<section class="sg-collection" aria-label="Skill games"><div class="arc-grid">${Object.entries(modes).map(([key,mode])=>{
      const value=best(key);
      return `<button class="arc-card" type="button" data-skill-game="${key}" style="--arc:${mode.color}">
        <span class="arc-art sg-art">${art(mode)}</span>
        <span class="arc-copy"><strong>${mode.name}</strong><span>${mode.task}</span><small>${value?'Best · '+fmt(key,value):mode.spec}</small></span>
      </button>`;
    }).join('')}</div></section>`;
  }

  let current;
  function close(){
    if(!current)return;
    const run=current;
    current=null;
    window.cancelAnimationFrame(run.frame);
    document.removeEventListener('keydown',run.keydown);
    document.removeEventListener('visibilitychange',run.visibility);
    run.view.remove();
  }
  function open(key,root,back){
    if(!Object.hasOwn(modes,key))return;
    close();
    const mode=modes[key], value=best(key);
    const again=()=>open(key,root,back);
    root.innerHTML=`<div class="arc-play sg-play" style="--arc:${mode.color}" data-game="${key}">
      <div class="arc-head"><button id="sg-home">All games</button><h2>${mode.name}</h2><button id="sg-reset">Reset</button></div>
      <p class="arc-tip">${mode.tip}</p>
      <div class="arc-panel">
        <div class="arc-hud"><span id="sg-live"></span><span id="sg-detail"></span><span id="sg-best">Best · ${value?fmt(key,value):'—'}</span></div>
        <div class="sg-progress" hidden><i></i></div>
        <div class="sg-field"></div>
      </div>
      <p id="sg-msg" role="status"></p>
    </div>`;
    const find=sel=>root.querySelector(sel);
    const view=find('.sg-play'),field=find('.sg-field'),live=find('#sg-live'),detail=find('#sg-detail'),msg=find('#sg-msg');
    const track=find('.sg-progress'),bar=track.firstElementChild;
    const run=current={view,frame:0};
    let phase='ready',step=null,press=null,interrupt=null;
    const available=()=>current===run&&!root.hidden&&!document.hidden&&!document.querySelector('dialog[open]');
    const stop=()=>{window.cancelAnimationFrame(run.frame);run.frame=0;};
    function animate(){
      if(current!==run||!step)return;
      run.frame=0;
      step(performance.now());
      if(current===run&&step&&!run.frame)run.frame=window.requestAnimationFrame(animate);
    }
    function loop(fn){
      stop();
      step=fn;
      if(fn)run.frame=window.requestAnimationFrame(animate);
    }
    function finish(score,accuracy,description){
      if(current!==run||phase==='done')return;
      phase='done';
      loop(null);
      const improved=save(key,score);
      track.hidden=true;
      find('#sg-best').textContent='Best · '+(best(key)?fmt(key,best(key)):'—');
      field.innerHTML=`<div class="sg-finish">
        <span>${improved?'New personal best':'Round complete'}</span>
        <strong>${fmt(key,score)}</strong>
        <p>${description}</p>
        <button class="arc-primary" id="sg-retry">Try again</button>
      </div>`;
      msg.textContent=(improved?'New personal best · ':'')+fmt(key,score)+' · '+description;
      msg.className='sr-only';
      find('#sg-retry').onclick=again;
      if(available())find('#sg-retry').focus({preventScroll:true});
      const earned=window.ArenaClub?.record({game:key,score,accuracy});
      window.ArenaEffects?.reward(find('.sg-finish'),earned);
      if(improved)window.ArenaEffects?.celebrate();
    }
    // Count on contact. Ignore the compatibility click, including after a long hold.
    function tap(el,fn){
      const trigger=e=>{
        if(available()&&phase!=='done'&&!e.ctrlKey&&!e.metaKey&&e.button===0)fn(e);
      };
      const pointer=typeof window.PointerEvent==='function';
      if(pointer)el.addEventListener('pointerdown',e=>{if(e.isPrimary)trigger(e);});
      el.onclick=e=>{if(!pointer||(e.detail===0&&!e.pointerType))trigger(e);};
      el.oncontextmenu=e=>e.preventDefault();
    }
    find('#sg-home').onclick=()=>{close();back();};
    find('#sg-reset').onclick=again;
    run.keydown=e=>{
      if(!available()||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
      const isSpace=e.key===' '||e.code==='Space';
      const target=e.target;
      if(!field.contains(target)&&target!==document.body&&target!==document)return;
      if(e.repeat&&(isSpace||e.key==='Enter')){e.preventDefault();return;}
      if(!press||e.repeat||phase==='done')return;
      if((key==='space'||key==='reaction')&&isSpace){e.preventDefault();press();}
      if(key==='memory'&&/^[1-4]$/.test(e.key)){e.preventDefault();press(Number(e.key)-1);}
    };
    run.visibility=()=>{if(document.hidden)interrupt?.();};
    document.addEventListener('keydown',run.keydown);
    document.addEventListener('visibilitychange',run.visibility);
    view.scrollIntoView?.({block:'nearest'});
    const focus=el=>el.focus({preventScroll:true});
    function pad(){
      field.innerHTML=`<button id="sg-pad">${art(mode)}<strong></strong><span></span></button>`;
      const button=find('#sg-pad');
      focus(button);
      tap(button,()=>press());
      return (heading,caption,state)=>{
        button.dataset.state=state;
        button.querySelector('strong').textContent=heading;
        button.querySelector('span').textContent=caption;
      };
    }
    function reaction(){
      const show=pad(), times=[];
      let from=0,early=0;
      live.textContent='Signal 1 / 5';
      detail.textContent='Average · —';
      show('Tap to start','Wait for green','idle');
      const wait=()=>{
        phase='wait';
        live.textContent='Signal '+(times.length+1)+' / 5';
        show('Wait…','Watch for green','wait');
        const start=performance.now()+1300+Math.random()*2700;
        loop(now=>{
          if(!available()){interrupt();return;}
          if(now<start)return;
          phase='go';
          show('GO!','Tap now','go');
          from=now;
          loop(null);
        });
      };
      interrupt=()=>{
        if(phase!=='wait'&&phase!=='go')return;
        loop(null);phase='ready';show('Tap to resume','Repeat this signal','idle');
      };
      press=()=>{
        if(phase==='wait'){
          loop(null);early++;phase='ready';
          show('Too soon!','Tap to retry this signal','early');
        }else if(phase==='go'){
          const ms=Math.max(1,Math.round(performance.now()-from));
          times.push(ms);
          const avg=Math.round(times.reduce((x,y)=>x+y,0)/times.length);
          detail.textContent='Average · '+avg+' ms';
          msg.textContent=times.map(t=>t+' ms').join(' · ');
          if(times.length===5){
            finish(avg,Math.round(500/(5+early)),`Five-signal average · Fastest ${Math.min(...times)} ms · ${early} early`);
          }else{
            phase='ready';show(ms+' ms','Tap for the next signal','idle');
          }
        }else wait();
      };
    }
    function timed(duration,onFrame,done){
      const end=performance.now()+duration;
      phase='play';
      track.hidden=false;
      const tick=now=>{
        const left=Math.max(0,end-now);
        live.textContent=(Math.ceil(left/100)/10).toFixed(1)+'s';
        bar.style.transform='scaleX('+left/duration+')';
        if(left===0){done();return false;}
        onFrame?.(now);
        return true;
      };
      tick(end-duration);
      loop(tick);
      return ()=>phase==='play'&&(performance.now()<end||tick(performance.now()));
    }
    function space(){
      let count=0,within;
      const show=pad();
      live.textContent='10.0s';
      detail.textContent='0 presses';
      show('Space','Press or tap to start','idle');
      press=()=>{
        if(phase==='ready')within=timed(10000,null,()=>finish(count,100,(count/10).toFixed(1)+' presses per second'));
        if(!within())return;
        count++;
        detail.textContent=fmt(key,count);
        show(String(count),'Keep pressing','play');
      };
    }
    function aim(){
      let count=0,shots=0,angleX=0,angleY=0;
      const accuracy=()=>shots?Math.round(count/shots*100):0;
      const update=()=>detail.textContent=fmt(key,count)+' · '+(shots?accuracy()+'%':'—');
      live.textContent='20.0s';update();
      field.innerHTML=`<button class="sg-start" id="sg-start">${art(mode)}<strong>Start training</strong><span>20 seconds</span></button>`;
      const start=find('#sg-start');
      focus(start);
      start.onclick=e=>{
        // The start click bubbles through the same field that records misses.
        e.stopPropagation();
        if(!available()||phase!=='ready')return;
        field.innerHTML='<div class="sg-range"><button id="sg-target" aria-label="Target"></button></div>';
        field.classList.add('sg-shooting');
        const target=find('#sg-target');
        const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        function move(now){
          const t=reduced?0:now/1000;
          target.style.left=(50+48*Math.sin(angleX+t*1.1))+'%';
          target.style.top=(50+48*Math.sin(angleY+t*1.7))+'%';
        }
        function shift(){
          angleX=Math.random()*Math.PI*2;
          angleY=Math.random()*Math.PI*2;
          move(performance.now());
        }
        shift();
        const within=timed(20000,move,()=>{
          field.classList.remove('sg-shooting');
          finish(count,accuracy(),accuracy()+'% accuracy · '+(shots-count)+' misses');
        });
        tap(field,e=>{
          if(!within())return;
          shots++;
          const hit=e.target===target;
          if(hit){count++;shift();}
          field.dataset.last=hit?'hit':'miss';
          update();
        });
      };
    }
    function memory(){
      const sequence=[];
      let position=0,hits=0;
      live.textContent='Level 1';
      detail.textContent='0 cleared';
      field.innerHTML=`<div class="sg-matrix">${['#72efbe','#ffd183','#ff91ae','#a590fa'].map((color,i)=>`<button data-tile="${i}" style="--tile:${color}" disabled>${i+1}</button>`).join('')}</div>
        <button id="sg-start" class="arc-primary">Start sequence</button>`;
      const start=find('#sg-start'),tiles=Array.from(field.querySelectorAll('[data-tile]'));
      const show=i=>tiles.forEach((t,index)=>t.classList.toggle('sg-lit',index===i));
      const lock=value=>tiles.forEach(t=>t.disabled=value);
      const playback=()=>{
        start.hidden=true;phase='watch';position=0;
        live.textContent='Level '+sequence.length;
        lock(true);show(-1);
        msg.textContent='Watch the sequence';
        let at=performance.now()+550,index=0,lit=false;
        loop(now=>{
          if(!available()){interrupt();return;}
          if(now<at)return;
          if(lit){
            show(-1);lit=false;at=now+175;
          }else if(index<sequence.length){
            show(sequence[index]);index++;lit=true;
            msg.textContent='Watch · '+index+' / '+sequence.length;
            at=now+Math.max(255,460-sequence.length*12);
          }else{
            loop(null);phase='copy';lock(false);
            msg.textContent='Your turn · 0 / '+sequence.length;
          }
        });
      };
      const next=()=>{
        sequence.push(Math.floor(Math.random()*4));playback();
      };
      interrupt=()=>{
        if(phase!=='watch')return;
        loop(null);show(-1);phase='replay';
        start.textContent='Replay sequence';start.hidden=false;
        msg.textContent='Watch the current level again';
      };
      start.onclick=()=>{
        if(available()&&phase==='ready')next();
        else if(available()&&phase==='replay')playback();
      };
      focus(start);
      press=index=>{
        if(phase!=='copy')return;
        if(sequence[position]!==index){
          finish(sequence.length-1,Math.round(hits*100/(hits+1)),'Sequence · '+sequence.map(i=>i+1).join('  '));
          return;
        }
        hits++;position++;
        show(index);
        msg.textContent='Your turn · '+position+' / '+sequence.length;
        if(position===sequence.length){
          detail.textContent=position+' cleared';
          lock(true);phase='clear';
          msg.textContent='Level '+sequence.length+' complete!';
        }
        const at=performance.now()+145;
        loop(now=>{
          if(now<at)return;
          loop(null);show(-1);
          if(phase==='clear')next();
        });
      };
      tiles.forEach((tile,i)=>tap(tile,()=>press(i)));
    }
    ({reaction,space,aim,memory})[key]();
  }
  window.ArenaGames={cards,open,close};
})();
