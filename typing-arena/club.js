'use strict';
(() => {
  const key='arena.club.v1';
  const names={daily:'Daily spin',memes:'Memes',badges:'Badges',shop:'Shop'};
  const editions=['Classic','Rare','Legendary','Secret'];
  const items=[
    {id:'pip',name:'Pip',type:'pet',cost:30,color:'#79deff',face:
      '<path fill="#456499" d="M9 3h7v1h4v3h2v3h2v9h-3v2h-3v1H7v-1H4v-2H1v-9h2V7h2V4h4z"/>'+
      '<path fill="#98dbfa" d="M9 4h7v1h4v3h2v3h1v6h-2v2h-3v2H7v-2H4v-2H2v-6h1V8h2V5h4z"/>'+
      '<path fill="#f0fbff" d="M6 9h4v2h5V9h4v1h2v8h-2v2h-3v1H9v-1H6v-2H4v-8h2z"/>'+
      '<path fill="#ffb86a" d="M10 14h5v2h-5zM5 20h4v2H5zm11 0h4v2h-4z"/>'+
      '<path fill="#6278c8" d="M6 3h3v1h2v2H8V5H6zM19 3h-3v1h-2v2h3V5h2z"/>'},
    {id:'aurora',name:'Emerald Aurora',type:'theme',cost:45,color:'#78edc3'},
    {id:'maple',name:'Maple',type:'pet',cost:60,color:'#ff965f',face:
      '<path fill="#883744" d="M2 3h5v2h2v2h7V5h2V3h5v9h1v6h-2v2h-4v2H7v-2H3v-2H1v-6h1z"/>'+
      '<path fill="#ee7944" d="M3 5h4v1h2v1h7V6h2V5h4v7h1v5h-2v2h-4v2H8v-2H4v-2H2v-5h1z"/>'+
      '<path fill="#ffddb3" d="M4 6h2v1h1v1H4zm17 0h-2v1h-1v1h3zM4 11V9h5v2zm12-2h5v2h-5zM2 15h3v1h3v2h2v-3h5v3h2v-2h3v-1h3v2h-2v2h-4v2H8v-2H4v-2H2z"/>'+
      '<path fill="#b74c35" d="M5 12h5v2H9v2H6v-1H5zm10 0h5v3h-1v1h-3v-2h-1z"/>'},
    {id:'honey',name:'Honey dusk',type:'theme',cost:80,color:'#ffcb67'}
  ];
  const getItem=id=>items.find(item=>item.id===id);
  const games=['typing','cps','aim','space','memory','reaction'];
  // Achievement checks use finished rounds only. Each badge pays out once.
  const badges=[
    ['first','First steps','Finish a round in any mode',5,'flag',()=>true],
    ['perfect','Flawless','Type with 100% accuracy',10,'target',x=>x.game==='typing'&&x.accuracy===100],
    ['hundred','Triple digits','Reach 100 WPM',25,'bolt',x=>x.game==='typing'&&x.score>=100],
    ['click','Tap dancer','Reach 10 CPS',15,'bolt',x=>x.game==='cps'&&x.score>=10],
    ['fifth','All stars','Earn five stars in a CPS test',20,'star',x=>x.game==='cps'&&x.stars===5],
    ['reaction','Quick draw','React in 300 ms or less',10,'timer',x=>x.game==='reaction'&&x.score<=300],
    ['aim','Sharpshooter','Hit 12 targets in one round',10,'target',x=>x.game==='aim'&&x.score>=12],
    ['space','Liftoff','Press Space 50 times in a round',10,'bolt',x=>x.game==='space'&&x.score>=50],
    ['memory','Pattern pro','Complete memory level 6',10,'grid',x=>x.game==='memory'&&x.score>=6],
    ['six','All-rounder','Play all six reward modes',15,'flag',()=>state.played.length===games.length],
    ['collect','Curator','Collect 16 different memes',20,'grid',()=>state.cards.length>=16],
    ['sixtyfour','Full house','Collect all 64 memes',50,'star',()=>state.cards.length===64]
  ];
  const paths={
    flag:'M5 21V4c6-4 8 4 15 0v10c-7 4-9-4-15 0',
    target:'M20 12a8 8 0 1 1-8-8m4 8a4 4 0 1 1-4-4m0 4 9-9m-4 4V3m0 4h4',
    bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
    star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    timer:'M9 2h6m-3 0v3m6 2 2-2m0 9a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-8-5v5l3 2',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
    check:'m4 12 5 5 11-11'
  };
  const icon=k=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
  const coin='<svg class="club-coin" aria-hidden="true" viewBox="0 0 28 28"><circle cx="14" cy="15" r="12" fill="#ba661c"/><circle cx="14" cy="13" r="12" fill="#ffdc72"/><circle cx="14" cy="13" r="9" fill="#f6a632" stroke="#fff1a6"/><path d="m14 5 2.6 5.4 5.4 2.6-5.4 2.6-2.6 5.4-2.6-5.4L6 13l5.4-2.6Z" fill="#fff3ad"/></svg>';
  const slices=[15,30,'pet',20,75,25,'theme',40];
  const dateKey=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();};
  const whole=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const unique=(a,valid)=>Array.isArray(a)?[...new Set(a.filter(valid))]:[];
  let state={coins:0,day:0,slice:0,prize:0,owned:[],pet:'',theme:'',played:[],badges:[],cards:[]};
  let root,midnight,settle,tab='daily',page=0,persistent=true,initialized=false;

  function load(){
    if(!persistent)return;
    let data;
    try{data=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{return;}
    const owned=unique(data.owned,getItem);
    state={
      coins:whole(data.coins),day:whole(data.day),slice:whole(data.slice)%slices.length,
      prize:getItem(data.prize)?data.prize:whole(data.prize),owned,
      pet:owned.includes(data.pet)&&getItem(data.pet).type==='pet'?data.pet:'',
      theme:owned.includes(data.theme)&&getItem(data.theme).type==='theme'?data.theme:'',
      played:unique(data.played,g=>games.includes(g)),
      badges:unique(data.badges,id=>badges.some(a=>a[0]===id)),
      cards:unique(data.cards,n=>Number.isInteger(n)&&n>=0&&n<64)
    };
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(state));}catch{persistent=false;}
  }
  function apply(){
    const before=document.body.dataset.bonusTheme||'';
    if(state.theme)document.body.dataset.bonusTheme=state.theme;
    else delete document.body.dataset.bonusTheme;
    if(state.theme!==before)window.dispatchEvent(new window.CustomEvent('arena:bonus-theme',{detail:state.theme}));
    window.ArenaPets?.refresh?.();
  }
  function init(){
    if(initialized)return;
    initialized=true;load();apply();
    window.addEventListener('storage',event=>{
      if(event.key!==key&&event.key!==null)return;
      load();apply();
      if(root&&!settle)draw();
    });
  }
  function record(info){
    if(!info||!games.includes(info.game)||!Number.isFinite(info.score)||info.score<0)return;
    load();
    const {game,animalId,jokeId}=info;
    if(!state.played.includes(game))state.played.push(game);
    let collected=false;
    if(game==='cps'&&Number.isInteger(animalId)&&animalId>=0&&animalId<16&&Number.isInteger(jokeId)&&jokeId>=0&&jokeId<4){
      const id=animalId+16*jokeId;
      collected=!state.cards.includes(id);
      state.cards=[id,...state.cards.filter(n=>n!==id)];
    }
    const wins=badges.filter(b=>!state.badges.includes(b[0])&&b[5](info));
    state.badges.push(...wins.map(b=>b[0]));
    const coins=1+wins.reduce((sum,b)=>sum+b[3],0);
    state.coins+=coins;
    save();
    if(root&&!settle)draw();
    return {coins,badges:wins.map(b=>b[1]),collected};
  }
  function use(type,id){
    load();
    if(id&&(!state.owned.includes(id)||getItem(id)?.type!==type))return false;
    if(type==='theme'&&id)window.arenaTheme?.('default');
    state[type]=id;
    save();apply();
    if(root&&!settle&&tab==='shop')draw();
    return true;
  }
  function purchase(id){
    load();
    const item=getItem(id);
    if(!item||state.owned.includes(id)||state.coins<item.cost){draw();return;}
    state.coins-=item.cost;
    state.owned.push(item.id);
    save();draw(item.name+' unlocked. Choose Use to equip it.');
    root.querySelector('[data-use="'+id+'"]')?.focus({preventScroll:true});
  }
  function prizeLabel(prize){
    const item=getItem(prize);
    return item?item.name+' '+item.type:prize+' coins';
  }
  function spin(){
    load();
    if(settle||state.day>=dateKey()){if(!settle)draw();return;}
    state.day=dateKey();
    const index=state.slice=Math.floor(Math.random()*slices.length);
    const choice=slices[index];
    if(typeof choice==='number')state.prize=choice;
    else{
      const pool=items.filter(i=>i.type===choice&&!state.owned.includes(i.id));
      if(pool.length){
        state.prize=pool[Math.floor(Math.random()*pool.length)].id;
        state.owned.push(state.prize);
      }else state.prize=50;
    }
    if(typeof state.prize==='number')state.coins+=state.prize;
    // Commit the award before animating, even if the page closes mid-spin.
    save();
    const button=root.querySelector('[data-spin]');
    button.disabled=true;
    button.textContent='Spinning…';
    const wheel=root.querySelector('.club-dial');
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    wheel.style.transform='rotate('+(1800-index*45)+'deg)';
    settle=window.setTimeout(()=>{
      settle=null;
      if(root&&tab==='daily')draw('You won '+prizeLabel(state.prize)+'!');
    },reduced?0:2350);
  }
  function daily(){
    const taken=state.day>=dateKey();
    const prizes=slices.map((value,i)=>{
      const label=typeof value==='number'?value:value==='theme'?'Theme':'Pet';
      return '<span style="--turn:'+i*45+'deg">'+label+'</span>';
    }).join('');
    const claim=taken?'You won '+prizeLabel(state.prize)+'!':'Take a free spin';
    return `<div class="club-daily">
      <div class="club-wheel" aria-hidden="true">
        <div class="club-dial" style="transform:rotate(${taken?-state.slice*45:0}deg)">${prizes}</div>${coin}
      </div>
      <div class="club-invite">
        <div class="club-kicker">Daily reward</div>
        <h3>${claim}</h3>
        <p>${taken?'Come back after local midnight for your next spin.':'Win coins, a pet or a theme. If you own both prizes in a category, you get 50 coins instead.'}</p>
        ${taken?'<button class="club-primary" data-tab="shop">Visit shop</button>':'<button class="club-primary" data-spin>Spin for free</button>'}
      </div>
    </div>
    <div class="club-links">
      <button data-tab="memes">${icon('grid')} Memes <b>${state.cards.length} / 64</b></button>
      <button data-tab="badges">${icon('star')} Badges <b>${state.badges.length} / ${badges.length}</b></button>
    </div>`;
  }
  function pager(label,total,per){
    const pages=Math.ceil(total/per);
    return `<div class="club-pager"><b>${label}</b><div>
      <button data-step="-1" aria-label="Previous page" ${page===0?'disabled':''}>‹</button>
      <span>${page+1} / ${pages}</span>
      <button data-step="1" aria-label="Next page" ${page+1>=pages?'disabled':''}>›</button>
    </div></div>`;
  }
  function memes(){
    const rows=window.ArenaArcade?.reactions;
    const all=Array.from({length:64},(_,i)=>i);
    const ordered=state.cards.concat(all.filter(id=>!state.cards.includes(id)));
    const cards=ordered.slice(page*8,page*8+8).map(id=>{
      const a=id%16,edition=Math.floor(id/16),entry=rows?.[a];
      const known=state.cards.includes(id);
      const name=edition===3&&!known?'Mystery':entry?.[0]||'Animal';
      const art=known?`<div class="club-photo" style="background-position:${(a%4)*100/3}% ${Math.floor(a/4)*100/3}%" aria-hidden="true"></div>`:icon('lock');
      return `<article data-edition="${edition}" class="club-card${known?' found':''}">
        <span>${editions[edition]} · ${String(id+1).padStart(2,'0')}</span>${art}
        <h3>${name}</h3>
        ${known?`<p lang="hi-Latn">“${entry?.[2+edition]||''}”</p>`:'<p>Locked</p>'}
      </article>`;
    }).join('');
    return pager(state.cards.length+' / 64 collected',64,8)+
      '<p class="club-note">Finish CPS tests to collect characters and discover four different punchlines for each one.</p>'+
      '<div class="club-cards">'+cards+'</div>';
  }
  function achievements(){
    return pager(state.badges.length+' / '+badges.length+' earned',badges.length,6)+
      '<p class="club-note">Each new badge adds bonus coins automatically.</p><div class="club-badges">'+
      badges.slice(page*6,page*6+6).map(([id,name,hint,reward,shape])=>{
        const earned=state.badges.includes(id);
        return `<article class="club-badge${earned?' won':''}"><i>${icon(shape)}</i>
          <div><h3>${name}</h3><p>${hint}</p></div>
          <span>${earned?icon('check')+' Earned':coin+' +'+reward}</span>
        </article>`;
      }).join('')+'</div>';
  }
  function shop(){
    return '<div class="club-pager"><b>Pets &amp; themes</b><button data-pets>Rank &amp; pets ↗</button></div>'+
    '<p class="club-note">Earn a coin per round in typing, CPS, aim, reaction, spacebar and memory. Daily spins and badges add more.</p>'+
    '<div class="club-shop">'+items.map(item=>{
      const {type,id,name,cost,color}=item;
      const active=state[type]===id, owned=state.owned.includes(id);
      const art=type==='pet'?window.ArenaPets?.preview?.(item.face)||'':'<span class="club-moon"></span>';
      const control=owned?`<button data-use="${id}" aria-pressed="${active}">${active?'Remove':'Use'}</button>`:
        `<button data-buy="${id}" ${state.coins<cost?'disabled':''}>Unlock ${coin} ${cost}</button>`;
      return `<article style="--tone:${color}" data-shop="${id}">
        <div class="club-art" aria-hidden="true">${art}</div>
        <div class="club-type">${type}${active?' · Active':''}</div><h3>${name}</h3>${control}</article>`;
    }).join('')+'</div>';
  }
  function draw(message=''){
    if(!root)return;
    const markup={daily,shop,memes,badges:achievements}[tab]();
    root.innerHTML=`<div class="club-wrap">
      <div class="club-title"><h2>Rewards</h2><b>${coin} ${state.coins} coins</b></div>
      <div class="club-nav" role="group" aria-label="Rewards sections">
        ${Object.entries(names).map(([id,label])=>`<button data-tab="${id}" aria-pressed="${tab===id}">${label}</button>`).join('')}
      </div>${markup}
      <p role="status" class="club-notice"></p>
      <p class="club-storage">${persistent?'Rewards are saved in this browser.':'Storage unavailable. Rewards last for this session.'}</p>
    </div>`;
    root.querySelector('.club-notice').textContent=message;
  }
  function select(event){
    const button=event.target.closest('button');
    if(!button||button.disabled||!root.contains(button))return;
    const {tab:next,step,buy,use:id,spin:play,pets}=button.dataset;
    if(play!==undefined)return spin();
    if(pets!==undefined)return document.getElementById('profile')?.click();
    if(buy)return purchase(buy);
    if(id){
      const type=getItem(id).type;
      use(type,state[type]===id?'':id);
      root.querySelector('[data-use="'+id+'"]')?.focus({preventScroll:true});
      return;
    }
    if(step){
      page+=Number(step);
      draw();
      root.querySelector('[data-step="'+step+'"]:not(:disabled)')?.focus({preventScroll:true});
    }else if(next){
      if(next===tab&&settle)return;
      window.clearTimeout(settle);settle=null;
      tab=next;page=0;draw();
      root.querySelector('.club-nav [aria-pressed="true"]').focus({preventScroll:true});
    }
  }
  function resetAtMidnight(){
    const now=new Date(),next=new Date(now);
    next.setHours(24,0,0,0);
    midnight=window.setTimeout(()=>{
      if(!root)return;
      load();if(tab==='daily'&&!settle)draw();
      resetAtMidnight();
    },next-now+100);
  }
  function close(){
    window.clearTimeout(midnight);window.clearTimeout(settle);settle=null;
    if(root){root.removeEventListener('click',select);root.replaceChildren();}
    root=null;
  }
  function open(container){
    close();init();load();apply();
    root=container;tab='daily';page=0;
    root.addEventListener('click',select);
    draw();resetAtMidnight();
  }
  window.ArenaClub={init,open,close,record,pet:()=>getItem(state.pet),
    useTheme:id=>use('theme',id),usePet:id=>use('pet',id)};
})();
