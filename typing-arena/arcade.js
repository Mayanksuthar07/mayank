'use strict';
(() => {
  const MODES = {
    race: ['Typing Race', 'Outrun a computer car over 20 words.', '#67e0f1'],
    survival: ['Survival', 'Three hearts. See how many words you can finish.', '#ff92ab'],
    boss: ['Boss Challenge', 'Beat six bosses by reaching their target speeds.', '#cb9afa'],
    falling: ['Falling Words', 'Clear the words before they touch the ground.', '#ffd484']
  };
  const levels = [15, 25, 35, 50, 65, 85];
  const speeds = [15, 25, 40, 60, 80, 100, 130];
  const words = () => PRACTICE.common.filter(w => /^[a-z]{2,7}$/.test(w));
  const random = choices => choices[Math.floor(Math.random()*choices.length)];
  const cap = n => Math.max(0,Math.min(1,n));
  const node = id => document.getElementById('arc-'+id);
  const modal = () => !!document.querySelector('dialog[open]');
  let root, game, frame = null, mode, pool, navigate, chosen = { speed:40, level:0 };
  let records = { unlocked:0, races:0, streak:0, drops:0, games:0 };
  const visible = () => !!root && !root.hidden;
  const save = () => {
    try {localStorage.setItem('arena.arcade.v1', JSON.stringify(records));} catch {}
  };
  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem('arena.arcade.v1')) || {};
      for (const key of Object.keys(records)) {
        if (Number.isSafeInteger(saved[key]) && saved[key] >= 0) records[key] = saved[key];
      }
    } catch {}
    chosen.level = Math.min(records.unlocked, levels.length-1);
  }
  function stop() {
    if(frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
  }

  // Pixel sprites are composed in integer view-box units.
  const sprite = (box, contents, cls='') => `<svg class="arc-${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box}" shape-rendering="crispEdges" aria-hidden="true">${contents}</svg>`;
  const car = color => sprite('52 22',`
    <path fill="#090a1b" d="M1 18h49v3H1z"/>
    <path fill="#191435" d="M0 6h11V4h3V2h4V0h14v2h3v2h3v2h3v2h7v2h3v3h1v6H0z"/>
    <path fill="${color}" d="M1 8h10V6h4V4h3V2h13v2h3v2h3v2h3v2h8v2h2v5H1z"/>
    <path fill="#2b3061" d="M16 8V6h3V4h4v4zm9 0V4h6v2h3v2z"/>
    <path fill="#fff" d="M25 4h3v2h-3zm3 2h2v2h-2zm14 4h6v2h-6zM2 8h10v1H2zM18 2h13v1H18z"/>
    <path fill="#f66" d="M1 10h5v3H1z"/>
    <path fill="#0d133d" opacity=".46" d="M1 14h49v3H1zM20 10h4v1h-4z"/>
    <path fill="#8789ca" d="M0 16h5v2H0zm46 0h5v2h-5z"/>
    ${[6,35].map(x=>`<g transform="translate(${x} 12)"><path fill="#0b0c22" d="M2 0h6v2h2v6H8v2H2V8H0V2h2z"/><path fill="#c9d2ef" d="M3 2h4v1h1v4H7v1H3V7H2V3h1z"/><path fill="#54619b" d="M4 4h2v2H4z"/></g>`).join('')}`,'car');
  const heart = (alive=true) => sprite('18 16',`
    <path fill="${alive?'#ba315c':'#443759'}" d="M2 0h5v2h4V0h5v2h2v6h-2v2h-2v2h-2v2h-2v2H8v-2H6v-2H4v-2H2V8H0V2h2z"/>
    <path fill="${alive?'#ff7996':'#655576'}" d="M2 0h5v2h4V0h5v7h-2v2h-2v2h-2v2H8v-2H6V9H4V7H2z"/>
    <path fill="#fff" opacity="${alive?'.9':'.15'}" d="M3 2h3v2H5v2H3z"/>`,'heart');
  const monster = (level=0) => sprite('46 32',`
    <path fill="#4d2c7c" d="M0 4h6v2h5v3h4v4h16V9h4V6h5V4h6v6h-3v4h-3v5h-2v3h-6V18H14v4H8v-3H6v-5H3v-4H0z"/>
    <path fill="#ab72ef" d="M0 4h6v2h5v2h3v3H9V9H5V7H0zm46 0h-6v2h-5v2h-3v3h5V9h4V7h5z"/>
    <path fill="#fbd390" d="M12 0h3v3h2v2h3v5h-6V7h-2zm22 0h-3v3h-2v2h-3v5h6V7h2z"/>
    <path fill="#663b9e" d="M18 5h10v2h4v3h3v3h2v10h-3v3h-5v4h-5v-3h-2v3h-5v-4h-5v-3H9V13h2v-3h3V7h4z"/>
    <path fill="${['#b68af2','#83e2db','#fa9caa','#fea773','#80a6ff','#f76193'][level]}" d="M17 7h12v2h3v3h2v10h-3v2H15v-2h-3V12h2V9h3z"/>
    <path fill="#281c49" d="M14 13h3v2h4v4h-7zm18 0h-3v2h-4v4h7zm-13 8h8v2h-8z"/>
    <path fill="#ffecb1" d="M15 16h3v2h-3zm13 0h3v2h-3zm-8 5h2v3h-2zm4 0h2v3h-2z"/>`,'monster');

  function picture(key) {
    const details = {
      race: `<div class="arc-buildings"></div><div class="arc-ribbon"></div>${car('#5dd8fa')}`,
      survival: `<div class="arc-trio">${heart()}${heart()}${heart()}</div>`,
      boss: monster(chosen.level),
      falling: `<div class="arc-rain">${[...'TYPE'].map(c=>'<span>'+c+'</span>').join('')}</div>`
    };
    return `<span class="arc-art arc-art-${key}" aria-hidden="true">${details[key]}</span>`;
  }

  // Click scores are independent of keyboard speed, XP and word accuracy.
  const durations=[1,5,10,15,30];
  let seconds=5, cps=null;
  const clickMark=()=>sprite('34 34',`
    <g fill="#fef1a5"><path d="M11 1h2v6h-2zM1 11h6v2H1zM3 3h3v2h2v3H5V6H3zm15 3h2V4h3v3h-2v2h-3zM5 18h3v3H6v2H3v-3h2z"/></g>
    <path fill="#10172e" d="M10 9h4v2h4v2h4v2h4v2h4v2h3v4h-9v2h2v3h2v3h-3v2h-5v-3h-2v-4h-2v2h-2v2h-4z"/>
    <path fill="#65dfd4" d="M12 11h2v2h4v2h4v2h4v2h4v2h-9v3h2v4h2v2h-2v1h-2v-3h-2v-4h-2v-2h-2v2h-2v2h-1z"/>
    <path fill="#edfff3" d="M12 11h2v2h4v2h4v2h4v2h-6v-2h-4v-2h-2v7h-2z"/>`,'clickmark');
  const recordKey=n=>'arena.clicks.v1.'+n;
  const localClicks={};
  function clickBest(n){
    let count=localClicks[n]||0;
    try{
      const saved=Number(localStorage.getItem(recordKey(n)));
      if(Number.isSafeInteger(saved)&&saved>count)count=saved;
    }catch{}
    return count;
  }
  function cpsCard(){
    const best=clickBest(seconds);
    return `<button class="arc-cps-card" data-arc-game="cps">
      <span class="cps-art">${clickMark()}</span>
      <span class="cps-copy"><strong>CPS Test</strong><span>Measure clicks per second with your trackpad or mouse.</span></span>
      <span class="cps-tag">${best?'Best · '+(best/seconds).toFixed(2)+' CPS in '+seconds+'s':'1–30 seconds'}</span>
      <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
    </button>`;
  }
  function bindTap(target,hit){
    // A physical press normally produces both pointerdown and click. Score on
    // contact, retaining click for keyboards, assistive tech and older browsers.
    const pointerEvents=typeof window.PointerEvent==='function';
    target.onkeydown=e=>{if(e.repeat&&(e.key===' '||e.key==='Enter'))e.preventDefault();};
    target.oncontextmenu=e=>e.preventDefault();
    if(pointerEvents)target.addEventListener('pointerdown',e=>{
      if(e.button===0&&e.isPrimary&&!e.ctrlKey)hit(e);
    });
    target.addEventListener('click',e=>{
      if(e.button!==0||e.ctrlKey)return;
      if(!pointerEvents||(e.detail===0&&!e.pointerType))hit(e);
    });
  }
  function startClicks(){
    stop();
    window.ArenaEffects?.stop();
    window.ArenaPets?.react(0,100);
    game=null;mode='cps';
    const run=cps={phase:'ready',count:0,start:0,seconds,bins:Array(seconds).fill(0)};
    root.innerHTML=`<div class="arc-play cps-play" style="--arc:#70e7d6">
      <div class="arc-head"><button id="arc-home">All games</button><h2>Click Speed Test</h2><button id="arc-reset">Reset</button></div>
      <div class="cps-options" role="group" aria-label="Test duration">${durations.map(n=>`<button data-cps-seconds="${n}" aria-pressed="${n===seconds}" aria-label="${n} ${n===1?'second':'seconds'}">${n}s</button>`).join('')}</div>
      <div class="cps-panel">
        <div class="cps-stats">
          <span><b id="arc-cps-time">${seconds.toFixed(1)}s</b>Time left</span>
          <span><b id="arc-cps-count">0</b>Clicks</span>
          <span><b id="arc-cps-rate">0.00</b>Clicks / sec</span>
          <span><b id="arc-cps-best">${(clickBest(seconds)/seconds).toFixed(2)}</b>Best CPS</span>
        </div>
        <div class="cps-track"><i id="arc-cps-fill"></i></div>
        <button id="arc-cps-pad" aria-label="Click or tap to start" aria-describedby="arc-cps-info">
          <span class="cps-center">${clickMark()}<strong id="arc-cps-title">Click or tap to start</strong><span id="arc-cps-sub">Tap your trackpad with one finger or click your mouse</span></span>
        </button>
      </div>
      <section id="arc-cps-result" aria-label="Click speed result" hidden>
        <img id="arc-cps-sheet" src="cps-mascots.webp" alt="" decoding="async">
      </section>
      <div class="cps-foot"><span id="arc-cps-save-note" hidden>Saved for this session only</span><span id="arc-cps-info" role="status">Your first tap starts the ${seconds}-second timer.</span>
      <button id="arc-cps-again" class="arc-primary" hidden>Try again</button></div>
      <details id="arc-cps-help">
        <summary>Check your trackpad</summary>
        <div class="cps-check">
          <p>Keep the cursor over the button and tap with one finger. This won’t start the timer.</p>
          <button id="arc-cps-probe" type="button">Test taps <span id="arc-cps-taps" aria-live="polite">0</span></button>
          <p>On Mac, turn on <b>Tap to click</b> in System Settings → Trackpad → Point &amp; Click.</p>
        </div>
      </details>
    </div>`;
    node('home').onclick=()=>navigate?navigate('arcade'):picker();
    const help=node('cps-help');
    let checks=0;
    bindTap(node('cps-probe'),()=>{
      if(run===cps&&help.open&&run.phase==='ready')node('cps-taps').textContent=String(++checks);
    });
    const reset=()=>{startClicks();node('cps-pad').focus({preventScroll:true});};
    node('reset').onclick=reset;
    node('cps-again').onclick=reset;
    for(const b of root.querySelectorAll('[data-cps-seconds]')){
      b.onclick=()=>{
        if(run.phase==='running')return;
        seconds=Number(b.dataset.cpsSeconds);
        startClicks();
        root.querySelector('[data-cps-seconds="'+seconds+'"]').focus({preventScroll:true});
      };
    }
    const pad=node('cps-pad');
    window.ArenaSocial?.ready({root,seconds,best:clickBest(seconds)});
    bindTap(pad,e=>{
      if(!visible()||document.hidden||modal()||run!==cps||run.phase==='done')return;
      const now=performance.now();
      if(run.phase==='ready'){
        run.start=now;run.phase='running';
        for(const b of root.querySelectorAll('[data-cps-seconds]'))b.disabled=true;
        pad.classList.add('cps-active');
        pad.setAttribute('aria-label','Click or tap');
        help.hidden=true;
        node('cps-info').textContent='Keep tapping until the timer runs out.';
        node('cps-sub').textContent='Clicks';
        frame=window.requestAnimationFrame(clickFrame);
      }
      const elapsed=now-run.start;
      if(elapsed>=1000*run.seconds){finishClicks();return;}
      run.bins[Math.floor(elapsed/1000)]++;
      run.count++;
      window.ArenaEffects?.tap(pad,e,run.count);
      node('cps-count').textContent=String(run.count);
      node('cps-title').textContent=String(run.count);
      showClicks(elapsed);
      if(!window.ArenaEffects&&(e.type==='pointerdown'||e.detail>0)&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
        const bounds=pad.getBoundingClientRect();
        const dot=document.createElement('i');
        dot.className='cps-ring';
        dot.style.left=(e.clientX-bounds.left)+'px';
        dot.style.top=(e.clientY-bounds.top)+'px';
        dot.onanimationend=()=>dot.remove();
        pad.append(dot);
        if(pad.children.length>14)pad.children[1].remove();
      }
    });
  }
  function showClicks(ms){
    const duration=cps.seconds*1000;
    window.ArenaSocial?.tick({elapsed:ms,count:cps.count,seconds:cps.seconds});
    window.ArenaPets?.react(Math.round(cps.count*10000/Math.max(1000,ms)),100);
    node('cps-time').textContent=(Math.ceil(Math.max(0,duration-ms)/100)/10).toFixed(1)+'s';
    node('cps-rate').textContent=(cps.count*1000/Math.max(1000,ms)).toFixed(2);
    node('cps-fill').style.transform='scaleX('+cap(1-ms/duration)+')';
  }
  function clickFrame(){
    frame=null;
    if(!cps||cps.phase!=='running'||!visible())return;
    const ms=performance.now()-cps.start;
    if(ms>=cps.seconds*1000){finishClicks();return;}
    showClicks(ms);
    frame=window.requestAnimationFrame(clickFrame);
  }
  // Rows follow the 4 × 4 sticker sheet. Each lap unlocks a different edition.
  const reactions=[
    ['Buffalo','🐃','Haath bandh rakhe hain. Warna record mera tha.','Maine bas dekha. Trackpad ne khud sorry bol diya.','Bhai, trackpad se purani dushmani hai kya?'],
    ['Sloth','🦥','Main coffee lene gaya tha. Test bhi ho gaya?','Mera pehla click abhi raste mein hai.','Pehle chai, phir world record.'],
    ['Cat','🐱','Keyboard mera hai. Trackpad tu rakh le.','Itne clicks aur ek bhi treat nahi?','Mouse kidhar hai? Main toh uske liye aayi thi.'],
    ['Frog','🐸','Padosi pooch rahe hain, baarish ho rahi hai kya?','Ek aur round? Main popcorn leke aata hoon.','Bhai, main toh bas ek machhar pakadne aaya tha.'],
    ['Duck','🦆','Maine beat maangi thi. Tune poora remix de diya.','DJ wale babu, mera trackpad baja do.','Chashma utaarun? Score dobara dekhna hai.'],
    ['Panda','🐼','Ye warm-up tha ya final? Main notes bana raha hoon.','Ek haath se click, doosre se momos. Balance.','Ab bata, iske attendance marks milenge?'],
    ['Fox','🦊','Itni practice? Group mein toh bola tha pehli baar hai.','Plan simple tha. Click karo, phir innocent bano.','Secret technique bata de. Kisi ko nahi bolunga.'],
    ['Penguin','🐧','Taaliyan meri taraf se. Ice pack bhi.','Is beat pe toh meri baraat niklegi.','Suit pehen ke aaya hoon. Trophy kahan hai?'],
    ['Rabbit','🐰','Kachhue ko mat batana, main phir race kar raha hoon.','Start bola tha. Takeoff ki permission kisne di?','Photo finish tha. Camera abhi tak focus kar raha hai.'],
    ['Capybara','🍊','Duniya click kar rahi hai. Main santara sambhal raha hoon.','Score tera, thandi lassi meri.','Tension mat le. Rematch bhi free hai.'],
    ['Monkey','🐵','Main count kar raha tha. Beech mein kela yaad aa gaya.','Mummy ko laga main assignment kar raha hoon.','Ek aur try bolke aadha ghanta ho gaya, bhai.'],
    ['Shiba','🐕','Good boy main hoon. Biscuit tujhe kyun milega?','Screenshot le le, dost proof maangenge.','Maine bhi try kiya. Paw print hi aaya.'],
    ['Gorilla','🦍','Aaj gym mein sirf finger day tha.','Protein shake ungli ko pilaya tha kya?','Ek aur set? Coach dekh raha hai.'],
    ['Tiger','🐯','Crown mera hai. Photo ke liye le sakta hai.','Jungle mein aaj se Monday ko click tournament hoga.','Royal order hai. Ab dost ka score dekhte hain.'],
    ['Turtle','🐢','Helmet pehen liya. Ab speed badha sakte hain.','Khargosh online hai? Usko link bhej.','Meri shell mein bhi turbo button hai, bhai.'],
    ['Dragon','🐉','Dhuaan main chhod raha hoon. Laptop safe hai.','Trackpad garam hai? Is baar meri galti nahi hai.','Ek click aur, phir yahin pe Maggi bana lenge.']
  ];
  const secrets=[
    'Final boss main tha. Tune toh seedha credits chala diye.',
    'Do minute ki nap li thi. Tune poori league khatam kar di?',
    'Mere nau lives hain. Tere mouse ki kitni bachi hain?',
    'Talaab mein lehrein aa rahi hain. Volume thoda kam kar.',
    'Paani ke neeche mere pair bhi itne fast nahi chalte.',
    'Mere bamboo ka budget ab tere mouse pe jaayega.',
    'Ninja training kal se. Aaj tu hi class lega.',
    'Antarctica mein pehli baar kisi ki ungli garam hui hai.',
    'Race khatam? Main toh abhi shoelace baandh raha tha.',
    'Santara balance karte karte mujhe bhi pressure aa gaya.',
    'Kela side mein rakha hai. Ab serious waala round.',
    'Ghar ki bell ek baar bajti hai. Tu kitni baar daba raha hai?',
    'Baaki body ka Sunday hai. Ungli ka hai leg day.',
    'Jungle ka Wi-Fi band tha, phir bhi teri clicks sunai di.',
    'Shell ke andar se bhi beat ekdum clear aa rahi hai.',
    'Aaj se tu aag laga. Main paani ki bottle pakadta hoon.'
  ];
  reactions.forEach((row,i)=>row.push(secrets[i]));
  const tiers=['Chill','Swift','Turbo','Blazing','Legendary'];
  const rotationKey='arena.clicks.reactions.v1';
  let rotation, storeRotation=true;
  function pickReaction(stars){
    // Reuse the order after reload, and change the joke on each lap.
    const size=reactions.length, total=size*(reactions[0].length-2);
    if(storeRotation)try {
      const data=JSON.parse(localStorage.getItem(rotationKey));
      if(Array.isArray(data?.order)&&data.order.length===size&&new Set(data.order).size===size&&
         data.order.every(n=>Number.isInteger(n)&&n>=0&&n<size)&&
         Number.isInteger(data.next)&&data.next>=0&&data.next<total)rotation=data;
    }catch{}
    if(!rotation){
      const order=reactions.map((_,i)=>i);
      const first=[1,0,6,8,15][stars-1];
      [order[0],order[first]]=[order[first],order[0]];
      for(let i=size-1;i>1;i--){
        const j=1+Math.floor(Math.random()*i);
        [order[i],order[j]]=[order[j],order[i]];
      }
      rotation={order,next:0};
    }
    const id=rotation.order[rotation.next%size];
    const [animal,emoji,...jokes]=reactions[id];
    const jokeId=Math.floor(rotation.next/size);
    const joke=jokes[jokeId];
    rotation.next=(rotation.next+1)%total;
    if(storeRotation)try{localStorage.setItem(rotationKey,JSON.stringify(rotation));}catch{storeRotation=false;}
    return {id,animal,emoji,joke,jokeId};
  }
  function reactionFor(count,seconds){
    const score=count/seconds,stars=1+[5,8,10,12].filter(min=>score>=min).length;
    const card=pickReaction(stars);
    const name=tiers[stars-1]+' '+card.animal;
    const earned=window.ArenaClub?.record({game:'cps',score,seconds,stars,animalId:card.id,jokeId:card.jokeId});
    return {...card,stars,name,earned};
  }
  function battleResult(container,count,seconds){
    const {id,animal,name,joke,stars,earned}=reactionFor(count,seconds);
    container.innerHTML=`<div class="battle-animal" style="background-position:${id%4*100/3}% ${Math.floor(id/4)*100/3}%" aria-hidden="true"></div>
      <div><b>${name} · ${(count/seconds).toFixed(2)} CPS</b>
      <div class="battle-stars" aria-label="${stars} out of 5 stars">${'★'.repeat(stars)}${'☆'.repeat(5-stars)}</div>
      <span lang="hi-Latn">“${joke}”</span></div>`;
    window.ArenaEffects?.reward(container.lastElementChild,earned);
    window.ArenaEffects?.reaction(container.lastElementChild,joke,stars,count/seconds);
  }
  function rankResult({count,seconds,bins},best,improved,saved){
    const rate=count/seconds, peak=Math.max(...bins);
    const {id,animal,emoji,joke,stars,name,earned}=reactionFor(count,seconds);
    const status=improved?'New personal best':count===best?'Matched your best':'Personal best';
    const result=node('cps-result');
    const sheet=node('cps-sheet');
    const scores=`${count} ${count===1?'click':'clicks'} in ${seconds} ${seconds===1?'second':'seconds'}`;
    const ribbon=Array.from({length:5},(_,i)=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="${i<stars?'earned':''}" style="--i:${i}"><path d="m12 2 3.05 6.46 7.05.94-5.18 4.93 1.32 7.05L12 17.93l-6.24 3.45 1.32-7.05L1.9 9.4l7.05-.94Z"/></svg>`).join('');
    result.innerHTML=`<div class="cps-poster">
      <div class="cps-portrait"><div class="cps-mascot" data-animal="${animal}" aria-hidden="true"></div></div>
      <div class="cps-award">
        <span class="cps-eyebrow">Your rank</span>
        <h3>${name}!</h3>
        <div class="cps-stars" data-stars="${stars}" role="img" aria-label="${stars} out of 5 stars">${ribbon}</div>
        <div class="cps-speed"><b>${rate.toFixed(2)}</b> CPS</div>
        <p>${scores}</p>
      </div>
      <p class="cps-joke" lang="hi-Latn">“${joke}”</p>
    </div>
    <div class="cps-recap">
      <div class="cps-personal">${status}<b>${(Math.max(count,best)/seconds).toFixed(2)} CPS</b></div>
      ${seconds===1?'':`<div class="cps-bars" aria-hidden="true">${bins.map((n,i)=>`<i title="Second ${i+1} · ${n} clicks" style="height:${Math.max(5,100*n/peak)}%"></i>`).join('')}</div>
      <div>Fastest second<b>${peak} ${peak===1?'click':'clicks'}</b></div>`}
    </div>`;
    const mascot=result.querySelector('.cps-mascot');
    sheet.style.left=-(id%4)*100+'%';
    sheet.style.top=-Math.floor(id/4)*100+'%';
    sheet.onerror=()=>{mascot.textContent=emoji;};
    mascot.append(sheet);
    if(sheet.complete&&!sheet.naturalWidth)sheet.onerror();
    root.querySelector('.cps-panel').hidden=true;
    result.hidden=false;
    const info=node('cps-info');
    info.textContent=name+', '+stars+' out of 5 stars. '+rate.toFixed(2)+' CPS. '+scores+'. '+joke;
    info.className='sr-only';
    if(!saved)node('cps-save-note').hidden=false;
    node('cps-again').hidden=false;
    window.ArenaEffects?.reaction(result.querySelector('.cps-joke'),joke,stars,rate);
    window.ArenaEffects?.reward(result,earned);
    if(improved)window.ArenaEffects?.celebrate();
    window.ArenaSocial?.finish({root,count,seconds,bins,best,stars,name,id,joke,animal});
    if(seconds===5)window.ArenaBoards?.record({game:'cps',score:rate,seconds});
  }
  function finishClicks(){
    if(cps?.phase!=='running')return;
    stop();cps.phase='done';
    const {count,seconds}=cps;
    const best=clickBest(seconds);
    const improved=count>best;
    let saved=true;
    if(improved){
      localClicks[seconds]=count;
      try{localStorage.setItem(recordKey(seconds),String(count));}catch{saved=false;}
    }
    restore();records.games++;save();
    showClicks(seconds*1000);
    node('cps-best').textContent=(Math.max(count,best)/seconds).toFixed(2);
    node('cps-pad').disabled=true;
    for(const b of root.querySelectorAll('[data-cps-seconds]'))b.disabled=false;
    rankResult(cps,best,improved,saved);
  }

  function clearCpsRoute(){
    if(window.location?.hash==='#cps'||window.ArenaSocial?.challenge())window.history.replaceState(null,'',window.location.pathname+window.location.search);
  }
  function picker() {
    window.ArenaGames?.close();
    if(cps)clearCpsRoute();
    cps=null;
    stop(); game = null; mode = null; restore();
    const labels = { race: records.races+(records.races===1?' win':' wins'), survival: 'Best · '+records.streak+(records.streak===1?' word':' words'), boss: Math.min(6,records.unlocked)+' / 6 defeated', falling:'Best · '+records.drops+' cleared' };
    root.innerHTML = `<div class="arc-head"><h2>Arcade</h2><span>${records.games} ${records.games===1?'game':'games'} played</span></div>
      ${cpsCard()}
      <div class="arc-grid">${Object.entries(MODES).map(([k,[title,desc,color]])=>`
        <button class="arc-card" style="--arc:${color}" data-arc-game="${k}">
          ${picture(k)}<span class="arc-copy"><strong>${title}</strong><span>${desc}</span><small>${labels[k]}</small></span>
        </button>`).join('')}</div>${window.ArenaGames?.cards()||''}`;
    for(const b of root.querySelectorAll('[data-skill-game]')) b.onclick=()=>window.ArenaGames.open(b.dataset.skillGame,root,picker);
    for (const b of root.querySelectorAll('[data-arc-game]')) b.onclick=()=>b.dataset.arcGame==='cps'?openClicks():setup(b.dataset.arcGame);
  }
  function choices() {
    if (mode === 'race') return `<label>Computer speed <select id="arc-select">${speeds.map(n=>`<option value="${n}" ${n===chosen.speed?'selected':''}>${n} WPM</option>`).join('')}</select></label>`;
    if (mode === 'boss') return `<label>Level <select id="arc-select">${levels.map((n,i)=>`<option value="${i}" ${i===chosen.level?'selected':''} ${i>records.unlocked?'disabled':''}>${i+1} · ${n} WPM${i>records.unlocked?' · Locked':''}</option>`).join('')}</select></label>`;
    return '<span>'+ (mode==='survival'? 'Best · '+records.streak+' words':'Best · '+records.drops+' cleared')+'</span>';
  }
  function field() {
    if (mode === 'race') return `<div class="arc-circuit">
      ${['You','CPU'].map((name,i)=>`<div class="arc-lane"><span>${name}</span><div><div class="arc-runner" id="arc-car${i}">${car(i?'#f59fbb':'#58dcf7')}</div></div><small id="arc-percent${i}">0%</small></div>`).join('')}</div>`;
    if (mode === 'boss') return `<div class="arc-boss">${monster(chosen.level)}<div class="arc-power"><div id="arc-remaining"></div><div class="arc-hp"><div id="arc-hp"></div></div></div></div>`;
    if (mode === 'survival') return `<div class="arc-life"><div id="arc-hearts"></div><span id="arc-remaining"></span></div>`;
    return `<div class="arc-falltop"><div id="arc-hearts"></div><span id="arc-remaining"></span></div><div id="arc-field"></div>`;
  }

  function setup(key) {
    if(key==='cps'){
      const challenge=window.ArenaSocial?.challenge();
      if(challenge)seconds=challenge.seconds;
      else if(/^https?:$/.test(window.location?.protocol))window.history.replaceState(null,'','#cps');
      startClicks();
      return;
    }
    stop(); mode = key;
    const bossGoal = Math.ceil(30 * levels[chosen.level] / 12);
    game = {
      phase:'ready', start:0, elapsed:0, hits:0, misses:0, lives:3, completed:0,
      queue:[], at:0, goal:bossGoal, drops:[], lock:null, spawnAt:0, lane:0
    };
    const tips = {
      race: 'Type 20 words before the other car finishes. Use Space between words.',
      survival: 'Use Space between words. Each wrong key costs one heart.',
      boss: 'Land '+bossGoal+' correct keys in 30 seconds. Use Space between words.',
      falling: 'Type any falling word. Skip spaces. Three dropped words end the game.'
    };
    if(mode!=='falling') fillQueue();
    if(mode==='race') game.length=game.queue.join(' ').length;
    root.innerHTML = `<div class="arc-play" style="--arc:${MODES[key][2]}">
      <div class="arc-head"><button id="arc-home">All games</button><h2>${MODES[key][0]}</h2><div>${choices()}</div></div>
      <p class="arc-tip">${tips[key]}</p>
      <div class="arc-panel">
        <div class="arc-hud"><span id="arc-progress"></span><span id="arc-wpm"></span><span id="arc-acc"></span></div>
        <div class="arc-zone">${field()}
          <div class="arc-prompt" id="arc-prompt"></div>
          <input id="arc-input" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Type the highlighted letters" enterkeyhint="next">
        </div>
        <div id="arc-msg" role="status">Type the first letter to start</div>
        <div class="arc-cover" hidden id="arc-cover" role="status"></div>
      </div>
      <div class="arc-buttons"><button id="arc-pause">Start</button><button id="arc-reset">Restart</button></div></div>`;
    if (node('select')) node('select').value=String(mode==='race'?chosen.speed:chosen.level);
    if (node('select')) node('select').onchange=e=>{
      chosen[mode==='race'?'speed':'level']=Number(e.target.value);
      setup(mode);
    };
    node('reset').onclick=()=>setup(mode);
    node('home').onclick=picker;
    node('pause').onclick=toggle;
    const input=node('input');
    input.onpaste=input.ondrop=e=>e.preventDefault();
    input.onbeforeinput=e=>{
      if (e.isComposing || !e.cancelable) return;
      e.preventDefault();
      if (e.inputType==='insertText' && e.data?.length===1) press(e.data);
    };
    input.oninput=e=>{
      const str=e.data || input.value;
      if (e.isComposing) return;
      input.value='';
      if (str.length===1 && !/paste|drop|replacement/i.test(e.inputType||'')) press(str);
    };
    input.onfocus=()=>{
      if (game?.phase==='ready') node('msg').textContent='Type the first letter to start';
      if (window.matchMedia?.('(pointer:coarse)').matches) {
        window.setTimeout(()=>{
          if (document.activeElement===input) input.parentElement.scrollIntoView?.({block:'center'});
        },280);
      }
    };
    if(mode==='falling') spawn(0);
    paint();
    if(!window.matchMedia?.('(pointer:coarse)').matches) input.focus({preventScroll:true});
    else node('msg').textContent='Tap the words to type';
  }

  function fillQueue() {
    const limit=mode==='race'?20:7;
    while(game.queue.length<limit){
      const w = random(pool);
      if (!game.queue.slice(-5).includes(w)) game.queue.push(w);
    }
  }
  function paint() {
    const g=game;
    if(mode==='falling') {
      node('prompt').textContent = g.lock ? g.lock.word.slice(0,g.at) : 'Type a falling word';
    } else {
      const w=g.queue[0];
      node('prompt').innerHTML=`<span class="arc-now"><b>${w.slice(0,g.at)}</b>${w.slice(g.at)}</span>
        <span class="arc-space ${g.at===w.length?'arc-awaited':''}">Space</span>
        <span class="arc-soon">${g.queue.slice(1,6).join(' ')}</span>`;
    }
    if (node('hearts')) {
      node('hearts').innerHTML=[0,1,2].map(i=>heart(i<g.lives)).join('');
      node('hearts').setAttribute('aria-label',g.lives+' lives remaining');
    }
    if (mode==='boss') {
      const remaining=Math.max(0,g.goal-g.hits);
      node('remaining').textContent=remaining+(remaining===1?' key left':' keys left');
      node('hp').style.width=100*cap(1-g.hits/g.goal)+'%';
    }
    if (mode==='survival') node('remaining').textContent=g.lives===1?'Last heart':g.lives+' hearts left';
    if (mode==='falling') node('remaining').textContent=(30-g.completed)+' to go';
    hud(g.elapsed);
  }
  function stats(ms) {
    return {name:MODES[mode][0], wpm:Math.round(game.hits*12000/Math.max(1000,ms)),
      accuracy:game.hits+game.misses?Math.round(100*game.hits/(game.hits+game.misses)):(game.phase==='done'?0:100), ms,
      correct:game.hits, errors:game.misses};
  }
  function hud(ms) {
    const score=stats(ms),g=game;
    node('wpm').textContent=score.wpm+' WPM';
    node('acc').textContent=score.accuracy+'% accuracy';
    node('progress').textContent=mode==='boss'?Math.max(0,Math.ceil(30-ms/1000))+'s left':g.completed+(mode==='race'?' / 20 words':mode==='falling'?' cleared':g.completed===1?' word':' words');
    if (mode==='race') {
      [g.hits/g.length,ms*chosen.speed/(12000*g.length)].forEach((ratio,i)=>{
        node('car'+i).style.left=cap(ratio)*100+'%';
        node('percent'+i).textContent=Math.floor(cap(ratio)*100)+'%';
      });
    }
  }
  function spawn(ms) {
    const g=game, slots=[0,1,2].filter(i=>!g.drops.some(d=>d.lane===i));
    if(!slots.length||g.completed+g.drops.length>=30) return;
    const word=random(pool.filter(w=>w.length<=5 && w.length>=3 && !g.drops.some(d=>d.word[0]===w[0])));
    const el=document.createElement('span');
    const lane=slots.includes(g.lane)?g.lane:random(slots);
    g.lane=(lane+1)%3;
    el.textContent=word;
    el.style.left=(lane+.5)*100/3+'%';
    node('field').append(el);
    g.drops.push({el,word,lane,born:ms,life:Math.max(3400,8500-180*g.completed)});
    g.spawnAt=ms+Math.max(650,2100-g.completed*52);
  }

  function fall(ms) {
    const g=game;
    for (const d of [...g.drops]) {
      const ratio=cap((ms-d.born)/d.life);
      d.el.style.top='calc('+100*ratio+'% - '+(40*ratio)+'px)';
      if(ratio<1) continue;
      if(g.lock===d) { g.lock=null;g.at=0; }
      d.el.remove(); g.drops.splice(g.drops.indexOf(d),1);
      g.lives--; paint();
      node('msg').textContent=d.word+' dropped';
      if(!g.lives) {finish('Out of hearts');return;}
    }
    if(ms>=g.spawnAt) spawn(ms);
  }

  function advance() {
    if(game?.phase!=='running') return false;
    const g=game;
    g.elapsed=performance.now()-g.start;
    if(mode==='race' && g.elapsed>=12000*g.length/chosen.speed){
      g.elapsed=12000*g.length/chosen.speed;
      finish('Computer wins');
    } else if(mode==='boss' && g.elapsed>=30000){
      g.elapsed=30000;finish('Time’s up');
    } else if (mode==='falling') fall(g.elapsed);
    return g.phase==='running';
  }
  function tick() {
    frame=null;
    if (!visible() || modal() || document.hidden) {pause();return;}
    if (!advance()) return;
    const now=game.elapsed;
    if(game.hudAt===undefined||now>=game.hudAt+75){hud(now);game.hudAt=now;}
    frame=window.requestAnimationFrame(tick);
  }
  function start() {
    if(!game || !['paused','ready'].includes(game.phase) || !visible() || modal())return;
    game.start=performance.now()-game.elapsed;
    game.phase='running';
    node('cover').hidden=true;
    node('input').disabled=false;
    node('msg').classList.remove('arc-err');
    if(node('select')) node('select').disabled=true;
    node('pause').textContent='Pause';
    node('msg').textContent=mode==='falling'?'Clear 30 words to win':'Wrong keys do not move you forward';
    node('input').focus({preventScroll:true});
    frame=window.requestAnimationFrame(tick);
  }
  function pause() {
    if(game?.phase!=='running') return;
    stop();
    if (!advance()) return;
    game.phase='paused';
    node('pause').textContent='Resume';
    node('cover').hidden=false;
    node('cover').innerHTML='<h3>Paused</h3><button class="arc-primary" id="arc-continue">Resume</button>';
    node('continue').onclick=start;
    node('input').blur();
    node('input').disabled=true;
  }
  function toggle(){ if(game?.phase==='running') pause(); else start(); }
  function press(c) {
    if (!visible() || !game || modal() || document.hidden || !/^[\x20-\x7E]$/.test(c)) return;
    const g=game;
    if (g.phase==='ready') { if(c===' ')return; start(); }
    if (!advance()) return;
    let expected;
    if(mode==='falling') {
      if(c===' ') return;
      if(!g.lock) g.lock=g.drops.find(d=>d.word[0]===c);
      if(!g.drops.length) return;
      expected=(g.lock||g.drops[0]).word[g.at];
    } else expected=g.queue[0][g.at]||' ';
    window.arenaKey?.(expected,c);
    if(c!==expected) {
      g.misses++;
      const clue=mode==='falling'&&!g.lock?'Start with a visible word':'Try '+(expected===' '?'Space':expected);
      node('msg').textContent=clue;
      node('msg').classList.add('arc-err');
      if(mode==='survival') g.lives--;
      if(!g.lives) {paint();finish('Out of hearts');return;}
      paint();return;
    }
    g.hits++;
    node('msg').classList.remove('arc-err');
    node('msg').textContent=mode==='falling'?'Clear 30 words to win':'Press Esc to pause';
    if(mode==='falling') {
      const d=g.lock;
      g.at++;
      d.el.className='arc-locked';
      d.el.innerHTML='<b>'+d.word.slice(0,g.at)+'</b>'+d.word.slice(g.at);
      if(g.at===d.word.length){
        d.el.remove(); g.drops.splice(g.drops.indexOf(d),1);
        g.lock=null;g.at=0;g.completed++;
        if(g.completed===30){finish('Sky cleared!');return;}
        if(!g.drops.length) spawn(g.elapsed);
      }
    } else if(c===' ') {
      g.queue.shift(); g.at=0;
      if(mode!=='race') fillQueue();
    } else {
      g.at++;
      if(g.at===g.queue[0].length){
        g.completed++;
        if(mode==='race' && g.completed===20){finish('You won the race!');return;}
      }
    }
    if(mode==='boss' && g.hits>=g.goal) {finish('Boss defeated!');return;}
    paint();
  }
  function finish(title) {
    if(game.phase==='done')return;
    stop();
    game.phase='done';
    const s=stats(game.elapsed);
    hud(game.elapsed);
    let detail='', next=false;
    if(mode==='race'){
      if(game.completed===20) records.races++;
      detail=game.completed+' of 20 words against '+chosen.speed+' WPM';
    } else if(mode==='survival'){
      records.streak=Math.max(records.streak,game.completed);
      detail=game.completed+(game.completed===1?' word':' words')+' · Best '+records.streak;
    } else if(mode==='falling'){
      records.drops=Math.max(records.drops,game.completed);
      detail=game.completed+' of 30 words cleared';
    } else if(mode==='boss'){
      if(game.hits>=game.goal) {
        records.unlocked=Math.max(records.unlocked,chosen.level+1);
        next=chosen.level<levels.length-1;
        detail=next?'Level '+(chosen.level+2)+' unlocked · '+levels[chosen.level+1]+' WPM':'All six bosses defeated';
      } else detail=game.hits+' of '+game.goal+' correct keys';
    }
    records.games++;save();
    node('input').blur();
    node('input').disabled=true;
    node('pause').hidden=true;
    node('reset').textContent='Play again';
    if(node('select')) node('select').disabled=false;
    node('cover').hidden=false;
    node('cover').innerHTML=`<h3>${title}</h3><p>${detail}</p>
      <strong>${s.wpm} WPM · ${s.accuracy}% accuracy</strong>
      <small>${(s.ms/1000).toFixed(1)}s · ${s.errors} ${s.errors===1?'error':'errors'}</small>
      ${next?'<button id="arc-next" class="arc-primary">Next level</button>':''}`;
    if (next) node('next').onclick=()=>{chosen.level++;setup('boss');};
    if(!modal()) (node('next')||node('reset')).focus({preventScroll:true});
    const reward=window.arenaAward?.(s);
    if (reward?.xp>0 && node('cover')) node('cover').querySelector('small').textContent+=' · +'+reward.xp+' XP';
  }
  function keydown(e) {
    if(!visible() || !game || modal() || e.defaultPrevented || e.isComposing || e.keyCode===229 || e.ctrlKey || e.metaKey || e.altKey)return;
    const input=node('input');
    if(e.key==='Escape'&&['paused','running'].includes(game.phase)){
      e.preventDefault();if(!e.repeat)toggle();return;
    }
    if (game.phase==='done'||game.phase==='paused') return;
    if (e.target!==input && e.target!==document.body) {
      if (!e.target.closest?.('button') || e.key.length!==1 || e.key===' ')return;
      input.focus({preventScroll:true});
    }
    if(e.key==='Enter' && game.phase==='ready') {e.preventDefault();start();return;}
    if(e.key.length!==1)return;
    e.preventDefault();
    if(!e.repeat)press(e.key);
  }
  function visibility(){ if(document.hidden) pause(); }
  function close() {
    window.ArenaGames?.close();
    window.ArenaSocial?.close();
    if(cps)window.ArenaPets?.react(0,100);
    if(cps)clearCpsRoute();
    cps=null;
    stop();
    document.removeEventListener('keydown',keydown);
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('blur',pause);
    if(root)root.replaceChildren();
    root=null;game=null;mode=null;navigate=null;
  }
  function open(onNavigate,page='arcade') {
    close();
    navigate=onNavigate;
    root=document.getElementById('arcade');
    if(page==='cps'){setup('cps');return;}
    pool=words();
    picker();
    document.addEventListener('keydown',keydown);
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('blur',pause);
  }
  function openClicks(){
    if(navigate)return navigate('cps');
    if(!visible())open();
    if(!cps)setup('cps');
  }
  window.ArenaArcade={open,close,pause,openClicks,reactions};
  window.ArenaCpsExtras={battleResult};
})();
