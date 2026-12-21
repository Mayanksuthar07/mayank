'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const key = 'arena2.pets';
  const pets = [
    { name:'Cat', rank:'Bronze', xp:0, color:'#cfbaff', medal:'#ebb184', face:
      '<path fill="#9574d4" d="M3 4h3v1h2v2h2v1h5V7h2V5h2V4h3v7h2v8h-2v2h-3v1H6v-1H3v-2H1v-8h2z"/>'+
      '<path fill="#c9b1ff" d="M3 4h3v1h2v2h2v1h5V7h2V5h2V4h3v7h2v6h-2v2h-3v1H6v-1H3v-2H1v-6h2z"/>'+
      '<path fill="#fe9dca" d="M4 6h1v1h1v1h1v1H4zm17 0h-1v1h-1v1h-1v1h3z"/>'+
      '<path fill="#ede2ff" d="M4 4h2v1H4zM11 8h3v1h-3zM19 4h2v1h-2z"/>'+
      '<path fill="#ab8de6" d="M11 8h1v3h-1zm2 0h1v2h-1z"/>' },
    { name:'Fox', rank:'Silver', xp:80, color:'#ffa267', medal:'#d6dcec', face:
      '<path fill="#5b4164" d="M2 3h3v2h3v2h2v2h5V7h2V5h3V3h3v9h1v6h-3v2h-4v2H8v-2H4v-2H1v-6h1z"/>'+
      '<path fill="#ff975b" d="M3 6h3v1h2v1h2v1h5V8h2V7h2V6h3v6h2v6h-3v2h-4v2H8v-2H4v-2H1v-6h2z"/>'+
      '<path fill="#ffe3bd" d="M4 8h1v1h2v2H4zm17 0h-1v1h-2v2h3z"/>'+
      '<path fill="#fff4e2" d="M1 15h4v1h4v1h2v-2h3v2h2v-1h4v-1h4v3h-3v2h-4v2H8v-2H4v-2H1z"/>'+
      '<path fill="#e7b493" d="M8 21h9v1H8z"/>' },
    { name:'Frog', rank:'Gold', xp:300, color:'#94df99', medal:'#ffd676', face:
      '<path fill="#5c997c" d="M4 7h6v2h5V7h6v2h2v4h1v6h-2v2h-3v1H6v-1H3v-2H1v-6h1V9h2z"/>'+
      '<path fill="#92e39f" d="M4 7h6v2h5V7h6v2h2v4h1v4h-2v2h-3v1H6v-1H3v-2H1v-4h1V9h2z"/>'+
      '<path fill="#ecffd8" d="M5 10h5v6H4v-5h1zm15 0h-5v6h6v-5h-1zM6 19h13v2H6z"/>'+
      '<path fill="#ffd67e" d="M9 5h1v1h2V4h1v2h2V5h1v4H9z"/>' },
    { name:'Bunny', rank:'Diamond', xp:800, color:'#90e8ff', medal:'#80e0ff', face:
      '<path fill="#74b6d1" d="M5 1h3v1h2v6h5V2h2V1h3v2h1v7h2v2h1v7h-2v2h-3v1H6v-1H3v-2H1v-7h1v-2h2V3h1z"/>'+
      '<path fill="#c9f1ff" d="M5 1h3v1h2v6h5V2h2V1h3v2h1v7h2v2h1v5h-2v2h-3v1H6v-1H3v-2H1v-5h1v-2h2V3h1z"/>'+
      '<path fill="#ffacd3" d="M6 3h2v6H6zm11 0h2v6h-2z"/>'+
      '<path fill="#f4fcff" d="M10 18h5v3h-5z"/>' },
    { name:'Axolotl', rank:'Master', xp:2000, color:'#ffa3ce', medal:'#fa95e1', face:
      '<path fill="#e962a3" d="M0 6h2v2h2v2h2v9H3v2H0v-3h2v-2H0v-3h3v-2H1V9H0zm25 0h-2v2h-2v2h-2v9h3v2h3v-3h-2v-2h2v-3h-3v-2h2V9h1z"/>'+
      '<path fill="#d673af" d="M8 8h9v1h3v2h2v8h-2v2h-3v1H8v-1H5v-2H3v-8h2V9h3z"/>'+
      '<path fill="#ffbad9" d="M8 8h9v1h3v2h2v6h-2v2h-3v1H8v-1H5v-2H3v-6h2V9h3z"/>'+
      '<path fill="#ffe8bd" d="M8 5h2v1h2V3h1v3h2V5h2v4H8z"/>'+
      '<path fill="#fff3f9" d="M7 10h3v1H7z"/>' }
  ];
  const flame = '<svg viewBox="0 0 16 20" width="16" height="20" aria-hidden="true"><path fill="currentColor" d="M8.3 0c.8 5.2-5.8 7.3-4.6 11C2.1 10 2 8.6 1.9 7.9-2 14.5 2 20 8 20c6.7 0 9.2-6.7 6.1-12.6-.2 1.5-.6 2.3-1.7 3.2C13.8 6.7 11.7 2.5 8.3 0Z"/><path fill="#ffe5ae" d="M8 18.2c-3.1 0-4.4-3.3-1.7-6.7.2.7.4 1.1.9 1.3.8-1.1 1.2-2.3 1.1-3.7 4.2 5.3 3.2 9.1-.3 9.1Z"/></svg>';
  const shield = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path fill="currentColor" opacity=".14" d="M3 5 12 2l9 3v7c0 6-9 10-9 10s-9-4-9-10z"/><path fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.8" d="M3 5 12 2l9 3v7c0 6-9 10-9 10s-9-4-9-10z"/><path fill="currentColor" d="m12 6 1.6 3.2 3.4.5-2.5 2.5.6 3.4-3.1-1.7-3.1 1.7.6-3.4L7 9.7l3.4-.5Z"/></svg>';
  const lock = '<svg viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="8" width="12" height="8" rx="2"/><path d="M5 8V6a4 4 0 1 1 8 0v2"/></svg>';

  function sprite(index,face=pets[index].face) {
    return '<svg viewBox="0 0 27 24" class="ap-sprite" aria-hidden="true" shape-rendering="crispEdges">'+
      '<g class="ap-face">'+face+
      '<path fill="#ff80a7" d="M4 16h3v1H4zm14 0h3v1h-3z"/>'+
      '<g fill="#241632"><g class="ap-eyes"><path class="ap-neutral" d="M6 12h2v3H6zm11 0h2v3h-2z"/>'+
      '<path class="ap-smile" d="M5 13h1v-1h2v1h1v2H8v-1H6v1H5zm11 0h1v-1h2v1h1v2h-1v-1h-2v1h-1z"/>'+
      '<path class="ap-worry" d="M5 11h3v-1h1v2H5zm15 0h-3v-1h-1v2h4zM6 13h2v2H6zm11 0h2v2h-2z"/>'+
      '<path class="ap-fast" d="M6 11h2v2h2v1H8v2H6v-2H4v-1h2zm11 0h2v2h2v1h-2v2h-2v-2h-2v-1h2z"/></g>'+
      '<path class="ap-mouth" d="M10 16h1v1h1v-1h1v1h1v-1h1v2h-5z"/>'+
      '<path class="ap-happy" d="M10 16h5v2h-1v1h-3v-1h-1z"/>'+
      '<path class="ap-worry" d="M11 16h3v2h-3z"/></g>'+
      '<path class="ap-worry" fill="#81e5ff" d="M20 11h1v2h1v2h-3v-2h1z"/>'+
      '<path class="ap-happy" fill="#ff6e92" d="M11 18h3v1h-3z"/></g>'+
      '<path class="ap-twinkle" fill="#fff1c8" d="M24 1h1v2h2v1h-2v2h-1V4h-2V3h2z"/>'+
      '<path class="ap-fast" fill="#ffcf6a" d="M1 1h1v1h1v1H2v1H1V3H0V2h1zm23 17h1v2h2v1h-2v2h-1v-2h-2v-1h2z"/></svg>';
  }

  const positive = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
  const rankOf = xp => pets.filter(p => p.xp <= xp).length - 1;
  function dayNumber() {
    const d = new Date();
    // Convert local calendar days to ordinals without counting daylight saving changes.
    return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()) / 86400000;
  }

  let state = {xp:0,active:0,streak:0,lastDay:0,longest:0,daily:0};
  let persistent = true, petNode, initialized = false;
  function load() {
    if (!persistent) return;
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '{}');
      for (const field of Object.keys(state)) state[field] = positive(stored?.[field]);
      if (state.active > rankOf(state.xp)) state.active = 0;
    } catch { persistent = false; }
  }
  function store() {
    try { localStorage.setItem(key,JSON.stringify(state)); }
    catch { persistent = false; }
  }
  function status() {
    const rank = rankOf(state.xp), current = pets[rank], next = pets[rank+1];
    const progress = next ? 100 * (state.xp-current.xp)/(next.xp-current.xp) : 100;
    const streak = dayNumber()-state.lastDay <= 1 ? state.streak : 0;
    return {current, next, progress, streak};
  }
  function header() {
    const profile=$('profile'), {current,progress,streak} = status();
    profile.setAttribute('aria-label','Rank and pets, '+current.rank+', '+state.xp+' XP, '+streak+' day streak');
    profile.style.setProperty('--ap-medal',current.medal);
    profile.innerHTML='<i class="ap-shield">'+shield+'</i><span class="ap-label">'+current.rank+
      '<span class="ap-track"><span style="width:'+progress+'%"></span></span></span>'+
      '<span class="ap-flame" data-lit="'+(streak>0)+'">'+flame+streak+'</span>';
    const bonus=window.ArenaClub?.pet?.();
    const animal=bonus?.id||String(state.active);
    if (petNode && petNode.dataset.animal!==animal) {
      petNode.dataset.animal=animal;
      petNode.innerHTML=sprite(state.active,bonus?.face);
    }
  }

  function draw() {
    const dlg=$('petDialog'), {current,next,progress,streak}=status();
    const special=window.ArenaClub?.pet?.();
    const selected=special||pets[state.active], logged=state.lastDay===dayNumber();
    const dayLabel=streak===1?' day':' days';
    const scoreText=next?(next.xp-state.xp).toLocaleString()+' XP to '+next.rank:'Highest rank reached';
    const bonus=logged?'Streak secured today':streak?'Practice today to keep your streak':'Finish a round to start a streak';
    dlg.innerHTML='<div class="dialog-title"><h2 id="ap-title">Rank &amp; pets</h2>'+
      '<button type="button" class="close" aria-label="Close rank and pets"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div>'+
      '<div class="ap-summary" style="--ap-medal:'+current.medal+';--ap-pet:'+selected.color+'">'+
      '<div class="ap-portrait" data-mood="smile">'+sprite(state.active,selected.face)+'</div>'+
      '<div class="ap-detail"><div class="ap-rank">'+shield+'<b>'+current.rank+'</b><span>'+state.xp.toLocaleString()+' XP</span></div>'+
      '<div class="ap-track"><span style="width:'+progress+'%"></span></div><div>'+scoreText+'</div></div></div>'+
      '<div class="ap-days"><span class="ap-flame" data-lit="'+(streak>0)+'">'+flame+'<b>'+streak+dayLabel+'</b></span>'+
      '<span>'+bonus+'</span><span>Best '+state.longest+'</span></div>'+
      '<div class="ap-title"><h3>Choose your pet</h3><span>'+(rankOf(state.xp)+1)+' / '+pets.length+' unlocked</span></div>'+
      '<div class="ap-pets">'+pets.map((p,i)=>{
        const unavailable=p.xp>state.xp, active=!special&&state.active===i;
        return '<button type="button" class="ap-pick" data-pet="'+i+'" aria-pressed="'+active+'"'+
          (unavailable?' disabled':'')+' aria-label="'+p.name+', '+p.rank+(unavailable?', unlocks at '+p.xp+' XP':'')+'">'+
          '<span class="ap-picture">'+sprite(i)+'</span><b>'+p.name+'</b><span>'+p.rank+'</span>'+
          '<span class="ap-state">'+(unavailable?lock+p.xp.toLocaleString():active?'Active':'Select')+'</span></button>';
      }).join('')+'</div>'+
      (special?'<p class="ap-next">'+special.name+' is active. Select an unlocked pet above to switch back.</p>':'')+
      '<p class="ap-next">'+(next?next.name+' unlocks at '+next.xp.toLocaleString()+' XP.':'All rank pets unlocked. You can still earn XP and extend your streak.')+'</p>'+
      '<details><summary>How to earn XP</summary><p>Every 5 correct characters in a round earn 1 XP. Type at least 15 correct characters with 95% accuracy for 5 extra XP.</p>'+
      '<p>For streaks and daily rewards, finish with at least 15 correct characters and 70% accuracy. Your first qualifying round each day earns 10 bonus XP, plus 2 XP per consecutive day up to 22 XP.</p>'+
      '<p>Earn 15 extra XP for your first qualifying Daily Challenge each day. Rewards reset at local midnight.</p></details>'+
      (!persistent?'<p class="ap-next">Storage unavailable. Progress lasts for this session.</p>':'');
    dlg.querySelector('.close').onclick=()=>dlg.close();
    dlg.querySelectorAll('[data-pet]').forEach(btn=>btn.onclick=()=>{
      load();
      const chosen=Number(btn.dataset.pet);
      if (!pets[chosen] || state.xp<pets[chosen].xp) return;
      if(special)window.ArenaClub.usePet('');
      state.active=chosen;
      store();
      header();
      draw();
      dlg.querySelector('[data-pet="'+chosen+'"]').focus({preventScroll:true});
    });
  }

  function init() {
    if(initialized) return;
    initialized=true;
    load();
    petNode=document.createElement('span');
    petNode.id='arenaPet';
    petNode.setAttribute('aria-hidden','true');
    const logo=document.querySelector('h1 img');
    if(logo) logo.replaceWith(petNode);
    else document.querySelector('h1')?.prepend(petNode);
    const button=$('profile');
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls','petDialog');
    button.dataset.tip='Rank & pets';
    $('petDialog').setAttribute('aria-labelledby','ap-title');
    button.onclick=()=>{
      load();
      header();
      draw();
      window.arenaOpenDialog('petDialog');
    };
    header();
    window.addEventListener('storage', event=>{
      if (event.key!==key && event.key!==null) return;
      load();
      header();
      if ($('petDialog').open) draw();
    });
    window.addEventListener('focus',()=>header());
  }
  function react(wpm,accuracy) {
    if (!petNode) return;
    const mood=accuracy<85?'worry':wpm>=75?'fast':wpm>=40?'smile':wpm>0?'typing':'idle';
    if (petNode.dataset.mood!==mood) petNode.dataset.mood=mood;
  }
  function reset() {
    react(0,100);
    $('xpReward')?.replaceChildren();
  }
  function award(result) {
    load();
    const prev=rankOf(state.xp), today=dayNumber(), correct=positive(Math.floor(result.correct));
    const eligible=correct>=15 && result.accuracy>=70;
    let xp=Math.floor(correct/5);
    if(eligible && result.accuracy>=95) xp+=5;
    const reasons=[];
    if (eligible && state.lastDay!==today) {
      state.streak=state.lastDay===today-1?state.streak+1:1;
      state.lastDay=today;
      state.longest=Math.max(state.longest,state.streak);
      xp+=10+Math.min(6,state.streak-1)*2;
      reasons.push(state.streak+'-day streak');
    }
    if (result.daily && eligible && state.daily!==today) {
      state.daily=today;
      xp+=15;
      reasons.push('Daily bonus');
    }
    state.xp+=xp;
    const level=rankOf(state.xp);
    if(level>prev) reasons.push(pets[level].rank+' reached',pets.slice(prev+1,level+1).map(p=>p.name).join(' & ')+' unlocked');
    store();
    header();
    react(result.wpm,result.accuracy);
    const reward=$('xpReward');
    if (reward) {
      reward.replaceChildren();
      if(xp) {
        const tag=document.createElement('b');
        tag.textContent='+'+xp+' XP';
        reward.append(tag);
        if (reasons.length) reward.append(document.createTextNode(reasons.join(' · ')));
      }
    }
    return {xp,total:state.xp,rank:pets[level].rank,streak:status().streak,pet:window.ArenaClub?.pet?.()?.name||pets[state.active].name};
  }
  function refresh(){if(initialized){header();if($('petDialog').open)draw();}}
  window.ArenaPets={init,react,reset,award,refresh,preview:face=>sprite(0,face)};
})();
