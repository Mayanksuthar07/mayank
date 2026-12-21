'use strict';
(() => {
const $ = id => document.getElementById(id);
const all = sel => Array.from(document.querySelectorAll(sel));
const body = document.body;
const paths = {
  gift:'<rect x="2" y="8" width="20" height="4" rx="1.5"/><path d="M4 12v9h16v-9M12 8v13M12 8C12 3 5 0 5 5c0 3 4 3 7 3Zm0 0c0-5 7-8 7-3 0 3-4 3-7 3Z"/>',
  click:'<path d="M8 8 21 13l-5.2 2.1 4.1 4.1-2.7 2.7-4.1-4.1L11 22 8 8zM7 2v2M2 7h2m-1-4 1.5 1.5M12 3l-1.5 1.5M3 12l1.5-1.5"/>',
  keyboard:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.3m3.5 0h.3m3.5 0h.3m3.5 0h.3M6 12h.3m3.5 0h.3m3.5 0h.3m3.5 0h.3M9 15h6"/>',
  chart:'<path d="M4 4v16h16M7 14l4-4 3 2 6-7"/>',
  code:'<path d="m7 6-5 6 5 6M17 6l5 6-5 6M14 4l-4 16"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4"/>',
  game:'<path d="M7 5h10c2.5 0 3.5 2.2 4 5l1 6.5c.4 3.8-3 4-5 1.1L15 15H9l-2 2.6c-2 2.9-5.4 2.7-5-1.1L3 10c.5-2.8 1.5-5 4-5ZM6 10h4M8 8v4m7-1h.1m2.5-2.3h.1"/>',
  people:'<circle cx="9" cy="8" r="4"/><path d="M2 20v-1a7 5 0 0 1 14 0v1m0-16a4 4 0 0 1 0 8m2 2c3 1 4 2.8 4 6"/>',
  ghost:'<path d="M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3zM9 10v1m6-1v1"/>',
  leaf:'<path d="M3 21 15 9M5 17C-1 3 13 8 21 3c-1 9-1 19-13 16"/>',
  film:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  share:'<path d="M12 3v12M7 8l5-5 5 5M4 12v8h16v-8"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  stats:'<path d="M4 20V10M12 20V4m8 16v-7" stroke-width="2.7"/>',
  mute:'<path d="M11 4 6 9H3v6h3l5 5zM16 10l5 5m0-5-5 5"/>',
  volume:'<path d="M11 4 6 9H3v6h3l5 5zM15 8.5a5 5 0 0 1 0 7M18 5a10 10 0 0 1 0 14"/>',
  settings:'<path d="m9.4 4 .6-2h4l.6 2a8.5 8.5 0 0 1 2.2 1.4l2.1-.6 2 3.5-1.5 1.5a8.2 8.2 0 0 1 0 4.4l1.5 1.5-2 3.5-2.1-.6a8.5 8.5 0 0 1-2.2 1.4l-.6 2h-4l-.6-2a8.5 8.5 0 0 1-2.2-1.4l-2.1.6-2-3.5 1.5-1.5a8.2 8.2 0 0 1 0-4.4L3.1 8.3l2-3.5 2.1.6A8.5 8.5 0 0 1 9.4 4Z"/><circle cx="12" cy="12" r="3.4"/>',
  expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
  shrink:'<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
  timer:'<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v3m0 9 3-3m3-3 2-2"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  type:'<path d="M2 18 7.5 5 13 18M4 14h7m10 4v-5a3.4 3.4 0 0 0-5.5-2M21 15c-2.8-1.8-6-.6-5.8 1.4.3 2.3 4.1 2.7 5.8-.3"/>',
  quote:'<path fill="currentColor" stroke="none" d="M3 6h7v6c0 4.5-2.5 6.8-6 7.5v-2.8c2-.7 3-2.1 3.1-3.7H3zm11 0h7v6c0 4.5-2.5 6.8-6 7.5v-2.8c2-.7 3-2.1 3.1-3.7H14z"/>',
  at:'<circle cx="12" cy="12" r="4"/><path d="M16 8v6c0 4 5.5 3 5.5-2a9.5 9.5 0 1 0-5 8.4"/>',
  hash:'<path d="M10 4 7 20M17 4l-3 16M4 9h17M3 15h17"/>',
  speed:'<path d="M3.1 18a10 10 0 1 1 17.8 0H3.1ZM12 14l5-5"/><circle cx="12" cy="14" r="1"/>',
  target:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.1"/>',
  globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
  down:'<path d="m6 9 6 6 6-6" stroke-width="2.3"/>',
  restart:'<path d="M3.5 4.5V10H9m-5.3-.4a8.6 8.6 0 1 1 .4 6"/>',
  edit:'<path d="M14 5 4 15l-1 6 6-1L20 9a3.54 3.54 0 0 0-5-5l-1 1 5 5"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  play:'<path d="M6 4v16l13-8z" fill="currentColor"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  trophy:'<path d="M7 3h10v7a5 5 0 0 1-10 0V3ZM7 5H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4m-5 3v6m-4 0h8"/>'
};
const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+paths[name]+'</svg>';
all('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
function setIcon(el, name, label) {
  el.querySelector('i').innerHTML = icon(name);
  if (label) {
    el.dataset.tip = label;
    el.setAttribute('aria-label',label);
  }
}
function stars() {
  let seed = 506;
  const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  for (let i = 0; i < 115; i++) {
    const x = rand()*100, y = rand()*78;
    if (x>10 && x<90 && y>16 && y<62 && i%4!==0) continue;
    const spark = i%7===0 && (x<11 || x>89 || y<16 || y>63);
    const star = document.createElement('div');
    star.className = 'star'+(spark?' spark':'');
    star.style.cssText='left:'+x+'%;top:'+y+'%;--o:'+(spark ? .59 : rand()*.38+.1)+';--d:'+(spark?rand()*5+5:rand()*1.55+.6)+'px;--delay:-'+rand()*8+'s';
    $('stars').append(star);
  }
}
stars();

function read(name, fallback) {
  try { return JSON.parse(localStorage.getItem('arena1.'+name)) ?? fallback; }
  catch { return fallback; }
}
function save(name, value) {
  try { localStorage.setItem('arena1.'+name, JSON.stringify(value));return true; }
  catch { return false; }
}
let msgTimer;
function message(text) {
  clearTimeout(msgTimer);
  $('message').textContent=text;
  $('message').hidden=false;
  msgTimer=setTimeout(()=>$('message').hidden=true,2200);
}
const prefs = Object.assign({ghost:false,guide:false,size:'medium',caret:'line',smooth:true,live:true,scene:true,contrast:false,sound:false},read('preferences',{}));
const config = Object.assign({mode:'time',code:'Python',time:30,words:25,quote:'Medium',list:'common',punctuation:false,numbers:false},read('config',{}));
const lengths = {time:[15,30,60,120],words:[10,25,50,100],quote:['Short','Medium','Long'],code:Object.keys(window.ArenaSnippets),daily:[]};
const lists = {common:'English',advanced:'Advanced',hinglish:'Hinglish'};
const history = read('history',[]);
const best = read('bests',{});
const random = max => Math.floor(Math.random()*max);
const pick = a => a[random(a.length)];
let round, customText='', lastQuote='', drill=false, savedHere=true, caps=false;
let playedResult=false;
let stageRows=3, lineHeight=0;

const hasDialog = () => !!document.querySelector('dialog[open]');
const hasTouch = () => matchMedia('(pointer:coarse)').matches;
const {ArenaCoach:coach, ArenaSession:session, ArenaStudio:studio, ArenaPets:pets}=window;
let currentPage='practice', today='', lastCode='';
function dayKey() {
  const d=new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
const urls={practice:'',arcade:'#arcade',coach:'#progress',club:'#rewards',boards:'#boards',rooms:'#multiplayer',cps:'#cps'};
function go(page,fromLink=false) {
  const hash=window.location?.hash||'';
  if(currentPage===page && !(fromLink&&(page==='boards'||page==='cps'))) {
    if(page==='practice' && round.state==='done')newTest();
    else if(page==='practice')focusTyping();
    else if(page==='rooms'&&fromLink)window.ArenaRooms.loadInvite();
    return;
  }
  window.ArenaEffects?.stop();
  if(currentPage==='club')window.ArenaClub.close();
  if(currentPage==='boards')window.ArenaBoards.close();
  if (currentPage==='practice') {pause();closeLists();setZen(false);$('input').blur();}
  if (currentPage==='arcade'||currentPage==='cps') window.ArenaArcade.close();
  if (currentPage==='rooms') window.ArenaRooms.close();
  if(/^https?:$/.test(window.location?.protocol)){
    const route=fromLink?hash:urls[page];
    window.history.replaceState(null,'',route||window.location.pathname+window.location.search);
  }
  currentPage=page;
  body.dataset.page=page;
  body.classList.remove('running','paused');
  for (const button of all('.sections button[data-page]')) {
    if(button.dataset.page===page) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
  const section=page==='cps'?'arcade':page;
  for(const pane of ['practice','arcade','rooms','coach','boards','club']) $(pane).hidden=pane!==section;
  $('arcade').setAttribute('aria-label',page==='cps'?'Clicks per second':'Arcade games');
  $('result').hidden=true;
  if(page==='practice') {
    if (round.state==='done') {
      $('result').hidden=false;$('practice').hidden=true;drawGraph();
      $('resultTitle').focus({preventScroll:true});
    } else {
      refreshState();redraw();focusTyping();
    }
  }
  if(page==='coach') coach.open(savedHere?read('history',history):history);
  if(page==='club')window.ArenaClub.open($('club'));
  if(page==='boards'){
    const player=fromLink&&/^#player=[0-9a-f]{24}$/.test(hash)?hash.slice(8):fromLink&&hash==='#profile'?'me':'';
    window.ArenaBoards.open($('boards'),player);
  }
  if(page==='rooms') window.ArenaRooms.open();
  if(section==='arcade') window.ArenaArcade.open(go,page);
  window.scrollTo(0,0);
}
all('.sections button').forEach(b=>b.onclick=()=>go(b.dataset.page));
window.arenaCpsBattle=()=>{go('rooms');window.ArenaRooms.openMode?.('cps');};
function setZen(value) {
  body.classList.toggle('zen',value);
  $('leaveZen').hidden=!value;
  $('zenMode').setAttribute('aria-pressed',value);
  if(currentPage==='practice') {measure();moveCaret();}
}
$('zenMode').onclick=()=>{setZen(true);focusTyping();};
$('leaveZen').onclick=()=>{setZen(false);focusTyping();};
$('guideMode').onclick=()=>{prefs.guide=!prefs.guide;updatePrefs();guide();focusTyping();};
$('ghostMode').onclick=()=>{
  prefs.ghost=!prefs.ghost;save('preferences',prefs);
  newTest(prefs.ghost?null:round.words);
};
function guide() {
  $('liveKeys').hidden=!prefs.guide;
  $('guideMode').setAttribute('aria-pressed',prefs.guide);
  coach.guide(round.target[round.current.length]||round.separator);
}
window.arenaEnableSound=()=>{prefs.sound=true;updatePrefs();};
window.arenaOpenDialog=openDialog;
window.arenaDrill=words=>{
  if(!Array.isArray(words)||!words.length)return;
  go('practice');config.mode='words';customText='';newTest(words,'smart');
};
window.arenaKey=(expected,actual)=>{
  coach.record(expected,actual);
  if(prefs.sound) sound(actual===expected?'key':'miss');
};
function logScore(data) {
  const existing=savedHere?read('history',history):history;
  const record={date:Date.now(),name:data.name,label:data.label||data.name,wpm:data.wpm,acc:data.accuracy,ms:data.ms};
  history.splice(0,history.length,record,...existing.slice(0,999));
  savedHere=save('history',history);
  return pets.award(data);
}
window.arenaAward=data=>{
  if(!(data.correct>0&&data.ms>0&&Number.isFinite(data.wpm)))return;
  const shown=[...$('xpReward').childNodes];
  const result=logScore(data);
  window.ArenaClub?.record({game:'typing',score:data.wpm,accuracy:data.accuracy,seconds:data.ms/1000});
  $('xpReward').replaceChildren(...shown);
  return result;
};

function makeWords(n, previous=[]) {
  const list = PRACTICE[config.list], out=[];
  const numSlot=random(5)+1, markSlot=random(4);
  for (let i=0;i<n;i++) {
    let w;
    do { w=pick(list); }
    while (previous.slice(-4).includes(w)||out.slice(-9).includes(w));
    if (config.numbers && i%7===numSlot) w=String(random(990)+10);
    if (config.punctuation) {
      if ((i>0 && /[.!?]$/.test(out[i-1])) || (i===0 && !previous.length)) w=w[0].toUpperCase()+w.slice(1);
      if (i%4===markSlot || (config.mode==='words' && i===n-1)) w+=pick([',','.',',','!','?',':','.']);
    }
    out.push(w);
  }
  return out;
}
function practiceText() {
  if (config.mode==='code') {
    const pool=window.ArenaSnippets[config.code];
    lastCode=pick(pool.filter(s=>s!==lastCode));
    return lastCode.split('\n');
  }
  if (config.mode==='daily') {
    const day=Math.floor(Date.parse(today+'T00:00:00Z')/86400000);
    return PRACTICE.quotes[(day*7+5)%PRACTICE.quotes.length].split(' ');
  }
  if (config.mode==='quote') {
    if (customText) return customText.split(' ');
    const pool = PRACTICE.quotes.filter(q=>q!==lastQuote);
    const split = pool.map(q=>q.match(/[^.!?]+[.!?]+/g).map(s=>s.trim()));
    const option = config.quote;
    if (option==='Short') lastQuote=pick(split.map(s=>s[0]).filter(q=>q!==lastQuote));
    if (option==='Medium') lastQuote=pick(pool.filter(q=>q.split(' ').length<30));
    if (option==='Long') lastQuote=pick(pool.filter(q=>q.split(' ').length>=30));
    return lastQuote.split(' ');
  }
  return makeWords(config.mode==='time'?100:config.words);
}
function updateToolbar() {
  const mode = config.mode, q=mode==='quote', daily=mode==='daily', code=mode==='code', custom=q||daily||code;
  const tip=$('practiceTip');
  tip.textContent=drill?(drill==='smart'?'Smart practice · Your weak keys':'Practice your missed words'):daily?'Daily challenge · '+today+' · Same passage for everyone':code?'Enter starts a new line. Type each space, including indentation.':'';
  tip.hidden=!tip.textContent;
  const bar=document.querySelector('.toolbar');
  bar.dataset.type=mode;
  document.querySelector('.toolbar .second').hidden=code||daily;
  document.querySelector('.toolbar .first').hidden=daily;
  $('amounts').hidden=daily;
  $('typebox').classList.toggle('code',round.code);
  $('ghostMode').hidden=!!drill||!!customText;
  $('ghostMode').setAttribute('aria-pressed',prefs.ghost);
  $('ghostMode').setAttribute('title',prefs.ghost?'Turn off ghost race':'Race your best pace');
  $('directions').textContent=round.code?'Type each space. Press Enter between lines and Escape to pause.':'Type the words, separating them with spaces. Escape pauses. Tab then Enter restarts.';
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  document.querySelector('.toolbar').classList.toggle('quote',q);
  $('amounts').replaceChildren();
  $('amounts').setAttribute('aria-label',({time:'Time in seconds',words:'Word count',quote:'Passage length',code:'Code language',daily:'Daily challenge'})[mode]);
  for(const amount of lengths[mode]) {
    const b=document.createElement('button');
    b.textContent=amount;
    if (!custom) b.setAttribute('aria-label',amount+(mode==='time'?' seconds':' words'));
    b.setAttribute('aria-pressed',!(q&&customText)&&config[mode]===amount);
    b.onclick=()=>{customText='';config[mode]=amount;newTest();};
    $('amounts').append(b);
  }
  $('options').hidden=custom;
  $('custom').hidden=!q;
  $('custom').setAttribute('aria-pressed',!!customText);
  for (const option of ['punctuation','numbers']) $(option).setAttribute('aria-pressed',config[option]);
  document.querySelector('.dropdown').hidden=custom||!!drill;
  document.querySelector('#utilities .divider').hidden=custom||!!drill;
  $('language').querySelector('span').textContent=lists[config.list];
  all('[data-list]').forEach(b=>{
    b.setAttribute('aria-pressed',b.dataset.list===config.list);
    b.querySelector('i')?.remove();
    if (b.dataset.list===config.list) b.insertAdjacentHTML('beforeend','<i>'+icon('check')+'</i>');
  });
  $('timeMetric').querySelector('i').innerHTML=icon(round.limit?'timer':'type');
  $('timeMetric').title=round.limit?'Time remaining':round.code?'Line number':'Word position';
}
function focusTyping(force=false) {
  if (currentPage==='practice' && !hasDialog() && round.state!=='done' && round.state!=='paused') {
    if (force || !hasTouch()) $('input').focus({preventScroll:true});
    else if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  }
}
function newTest(copy=null, errorsOnly=false) {
  closeLists();
  drill=errorsOnly;
  playedResult=false;
  save('config',config);
  today=dayKey();
  const eligible=!drill&&!customText;
  const name=testName(true);
  const stored=eligible&&prefs.ghost&&session.stored(name);
  round=new Round(copy || stored?.words || practiceText(),!drill && config.mode==='time'?config.time:0,config.mode==='code');
  session.reset(round,name,prefs.ghost,best[name],eligible);
  pets.reset();
  $('practice').hidden=false;
  $('result').hidden=true;
  $('input').value=hasTouch()?' ':'';
  $('notice').textContent='';
  $('words').replaceChildren();
  appendWords(round.words);
  updateToolbar();
  refreshState();
  measure();
  paint();
  focusTyping();
}
function appendWords(words) {
  const frag=document.createDocumentFragment();
  for(const word of words) {
    const el=document.createElement('div');
    el.className='word';
    el.textContent=round.code?word.replaceAll(' ','·'):word;
    frag.append(el);
  }
  $('words').append(frag);
}
function measure() {
  if (!round||round.state==='done') return;
  lineHeight=parseFloat(getComputedStyle($('typebox')).lineHeight);
  stageRows=Math.round($('typebox').clientHeight/lineHeight);
}
function renderWord(i) {
  const target=round.words[i],typed=round.typed[i]||'';
  const el=$('words').children[i];
  if (i>round.cursor) {el.textContent=round.code?target.replaceAll(' ','·'):target;el.className='word';return;}
  el.classList.toggle('wrong',i<round.cursor && typed!==target);
  const frag=document.createDocumentFragment();
  for(let j=0;j<Math.max(target.length,typed.length);j++) {
    const s=document.createElement('span');
    s.textContent=target[j]||typed[j];
    if(round.code && s.textContent===' ' && j>=typed.length) s.textContent='·';
    if(j>=target.length) s.className='extra';
    else if(j<typed.length) s.className=typed[j]===target[j]?'hit':'miss';
    else if (i<round.cursor) s.className='skip';
    frag.append(s);
  }
  el.replaceChildren(frag);
}
function moveCaret() {
  if(!round || round.state==='done' || !lineHeight) return;
  const word=$('words').children[round.cursor], n=round.current.length;
  const anchor=word.children[n]||word.lastElementChild;
  if(!anchor) return;
  const wr=word.getBoundingClientRect(), ar=anchor.getBoundingClientRect();
  const x=word.offsetLeft + (word.children[n]?ar.left:ar.right)-wr.left;
  const y=word.offsetTop + Math.floor((ar.top-wr.top+ar.height*.5)/lineHeight)*lineHeight;
  const row=Math.round(y/lineHeight);
  const total=Math.round($('words').offsetHeight/lineHeight);
  const scrollLine=Math.max(0,Math.min(row-1,total-stageRows));
  const dy= (lineHeight-parseFloat(getComputedStyle($('typebox')).fontSize)*1.16)*.5;
  $('track').style.transform='translateY('+(-scrollLine*lineHeight)+'px)';
  $('caret').style.transform='translate('+x+'px,'+(y+dy)+'px)';
}
function paint(previous=round.cursor) {
  if(round.state==='done') {showResult();return;}
  if(previous!==round.cursor) renderWord(previous);
  renderWord(round.cursor);
  moveCaret();
  updateStats();
  updateNotice();
  guide();
}
function characterSpeed(stats) {
  return (stats.correct*1000/Math.max(1000,stats.ms)).toFixed(2);
}
function updateStats() {
  const s=round.metrics(performance.now());
  $('countdown').textContent=round.limit?Math.ceil((round.limit-s.ms)/1000)+'s':(round.cursor+1)+'/'+round.words.length;
  $('wpm').textContent=s.ms?s.wpm:'0';
  $('typingCps').textContent=characterSpeed(s);
  $('accuracy').textContent=s.accuracy+'%';
  session.pace(s);
  if (round.state==='running') pets.react(s.wpm,s.accuracy);
}
function updateNotice() {
  let text='';

  if(round.atEnd && round.current.length>=round.target.length && round.current!==round.target) text=round.code?'Correct the last line or press Enter to finish':'Correct the last word or press Space to finish';
  if(caps) text='Caps Lock is on';
  $('notice').textContent=text;
}
function refreshState() {
  const paused=round.state==='paused';
  body.classList.toggle('running',round.state==='running');
  body.classList.toggle('paused',paused);
  $('resume').hidden=!paused;
  const startHint=hasTouch() && round.state==='ready';
  $('pauseKeys').classList.toggle('started',!startHint);
  $('pauseKeys').lastElementChild.textContent=startHint?'Tap to type':paused?'Resume':'Pause';
  $('pauseKeys').setAttribute('aria-label',startHint?'Tap to type':paused?'Resume test':'Pause test');
}
function enterKey(key,wholeWord=false) {
  if (currentPage!=='practice'||round.state==='done'||round.state==='paused'||hasDialog()) return;
  const previous=round.cursor, state=round.state, now=performance.now();
  if(key==='Backspace') round.backspace(wholeWord,now);
  else {
    const expected=round.target[round.current.length]||round.separator;
    const hit=round.type(key,now);
    if(hit!==undefined) coach.record(expected,key);
    if(hit!==undefined && prefs.sound) sound(hit?'key':'miss');
  }
  if(round.state!=='ready' && (round.state!=='done'||!round.limit))session.log(key,wholeWord,now);
  if(round.limit && round.cursor+36>=round.words.length) {
    const more=makeWords(90,round.words);
    round.words.push(...more);appendWords(more);
  }
  if(state!==round.state) refreshState();
  paint(previous);
}
function pause() {
  if(round.state!=='running') return;
  round.pause(performance.now());
  if(round.state==='done') {showResult();return;}
  refreshState();
  if(!hasDialog()) $('resume').focus({preventScroll:true});
}
function togglePause() {
  if(round.state==='paused') {
    round.resume(performance.now());refreshState();focusTyping(true);
  } else if(round.state==='ready') {
    if(!hasTouch()) message('Start typing to begin the test');
    focusTyping(true);
  } else pause();
}
setInterval(()=>{
  if (round?.state!=='running') return;
  if(round.tick(performance.now())) showResult();
  else updateStats();
},100);
function redraw() {
  if (!round || currentPage!=='practice') return;
  if (round.state==='done') drawGraph();
  else {measure();moveCaret();}
}
window.addEventListener('resize',redraw);
document.fonts?.ready.then(redraw);

function testName(full=false) {
  if(drill) return drill==='smart'?'Smart practice':'Mistake practice';
  if(config.mode==='code') return config.code+' code';
  if(config.mode==='daily') return full?'Daily · '+today:'Daily challenge';
  if(config.mode==='quote') return customText?'Custom text':config.quote+' quote';
  const amount=config.mode==='time'?config.time+'s':config.words+' words';
  if(!full) return amount;
  const title=[amount,lists[config.list]];
  if(config.punctuation) title.push('Punctuation');
  if(config.numbers) title.push('Numbers');
  return title.join(' · ');
}
function metric(label,value) {
  const div=document.createElement('div'), b=document.createElement('b');
  b.textContent=value;
  div.append(b,document.createTextNode(label));
  return div;
}
function showResult() {
  if (playedResult) return;
  playedResult=true;
  const stats=round.metrics(performance.now());
  setZen(false);refreshState();closeLists();
  $('practice').hidden=true;
  $('result').hidden=false;
  $('input').blur();
  const key=testName(true);
  const record=!drill && !customText && stats.wpm>(best[key]||0);
  if (record) { best[key]=stats.wpm;save('bests',best); }
  session.finish(stats,record);
  $('xpReward').textContent='';
  if (!drill || drill==='smart') logScore({...stats,name:testName(),label:key,daily:config.mode==='daily'});
  $('resultTitle').textContent=drill?'Practice complete':'Test complete';
  $('summary').textContent=key;
  $('personalBest').hidden=!record;
  const seconds=stats.ms/1000;
  if(!drill&&!customText&&stats.correct>0){
    const score={game:'typing',score:stats.wpm,accuracy:stats.accuracy,seconds};
    const earned=window.ArenaClub?.record(score);
    window.ArenaEffects?.reward($('xpReward'),earned);
    if(seconds>=15)window.ArenaBoards?.record(score);
    if(record)window.ArenaEffects?.celebrate();
  }
  $('score').replaceChildren(metric('WPM',stats.wpm),metric('CPS',characterSpeed(stats)),metric('Accuracy',stats.accuracy+'%'),metric('Raw WPM',stats.raw),metric(round.code?'Lines correct':'Words correct',stats.complete),metric('Errors',stats.errors),metric('Time',(Number.isInteger(seconds)?seconds:seconds.toFixed(1))+'s'));
  $('score').children[1].title='Correct characters per second';
  $('mistakes').hidden=!round.mistakes.size;
  $('mistakes').lastChild.textContent='Practice mistakes ('+round.mistakes.size+')';
  $('resultTitle').focus({preventScroll:true});
  drawGraph();
  if (prefs.sound) sound('finish');
  if(window.scrollY>50)window.scrollTo(0,0);
}
function drawGraph() {
  const node=$('chart'), w=node.clientWidth, h=node.clientHeight;
  const samples=round.samples;
  if(!samples.length || !w) return;
  const top=Math.max(10, Math.ceil(Math.max(...samples.map(p=>p.wpm))/10)*10);
  const duration=samples.at(-1).ms||1;
  const left=38, width=w-left-7, height=h-31;
  const x=ms=>left+width*ms/duration, y=v=>7+height*(1-v/top);
  const points=samples.map(p=>x(p.ms)+','+y(p.wpm)).join(' ');
  const curve='M'+left+','+y(0)+' L'+points;
  let markup='<svg role="img" aria-label="Typing speed in words per minute over time" viewBox="0 0 '+w+' '+h+'"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#a88cff" stop-opacity=".24"/><stop offset="1" stop-color="#a88cff" stop-opacity=".02"/></linearGradient></defs>';
  const label=(x,y,t,align='end')=>'<text x="'+x+'" y="'+y+'" font-family="Jet,monospace" fill="#a7a2c1" font-size="12" text-anchor="'+align+'">'+t+'</text>';
  for(const v of [0,top/2,top]) {
    markup+='<path d="M'+left+' '+y(v)+'h'+width+'" stroke="#33314a" stroke-dasharray="4 5"/>'+label(left-9,y(v)+4,v);
  }
  const howMany=w<480?3:5;
  for(let i=0;i<=howMany;i++) {
    const t=i/howMany*duration;
    markup+=label(x(t),h-2,Number((t/1000).toFixed(duration<=5000?1:0))+'s',i===howMany?'end':i===0?'start':'middle');
  }
  markup+='<path d="'+curve+' V'+y(0)+' Z" fill="url(#wash)"/><path d="'+curve+'" fill="none" stroke="#bca6ff" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"/>';
  for (const p of samples) markup+='<circle fill="#c3afff" cx="'+x(p.ms)+'" cy="'+y(p.wpm)+'" r="'+(samples.length<50?2.7:1.5)+'"><title>'+(p.ms/1000).toFixed(1)+'s · '+p.wpm+' WPM</title></circle>';
  node.innerHTML=markup+'</svg>';
}
function showHistory() {
  const stats=$('statistics');
  const saved=read('history',null);
  if(savedHere && Array.isArray(saved))history.splice(0,history.length,...saved);
  stats.replaceChildren();
  if (!history.length) {
    stats.innerHTML='<div class="empty"><i>'+icon('stats')+'</i><h3>No tests yet</h3><p>Finish a test to see your speed, accuracy and recent results here.</p></div>';
  } else {
    const totals=document.createElement('div');
    totals.className='totals';
    const mean=k=>Math.round(history.reduce((sum,r)=>sum+r[k],0)/history.length);
    totals.append(metric('Best WPM',Math.max(...history.map(r=>r.wpm))),metric('Avg. WPM',mean('wpm')),metric('Avg. accuracy',mean('acc')+'%'));
    const wrapper=document.createElement('div');
    wrapper.className='table-wrap';
    wrapper.innerHTML='<table aria-label="Recent results"><thead><tr><th>Test</th><th>WPM</th><th>Accuracy</th><th>Date</th></tr></thead><tbody></tbody></table>';
    for (const r of history) {
      const row=document.createElement('tr');
      const stamp=new Date(r.date);
      row.title=r.label+' · '+stamp.toLocaleString();
      for (const cell of [r.name,r.wpm,r.acc+'%',stamp.toLocaleDateString('en-GB',{day:'numeric',month:'short'})]) {
        const td=document.createElement('td'); td.textContent=cell;row.append(td);
      }
      wrapper.querySelector('tbody').append(row);
    }
    const note=document.createElement('p');
    note.className='note';
    note.textContent=savedHere?'Based on your last '+history.length+(history.length===1?' test':' tests')+' in this browser. Mistake practice is excluded.':'Storage is unavailable. New results will only last for this session.';
    stats.append(totals,wrapper,note);
  }
  openDialog('statsDialog');
}
function updatePrefs() {
  body.dataset.size=prefs.size;
  body.dataset.caret=prefs.caret;
  for(const option of ['smooth','live','contrast','scene']) $(option).checked=prefs[option];
  body.classList.toggle('no-scene',!prefs.scene);
  body.classList.toggle('contrast',prefs.contrast);
  body.classList.toggle('smooth',prefs.smooth);
  body.classList.toggle('hide-live',!prefs.live);
  setIcon($('sound'),prefs.sound?'volume':'mute',prefs.sound?'Turn key sounds off':'Turn key sounds on');
  $('sound').setAttribute('aria-pressed',prefs.sound);
  for(const option of ['size','caret']) all('[data-'+option+']').forEach(b=>b.setAttribute('aria-pressed',b.dataset[option]===prefs[option]));
  save('preferences',prefs);
  redraw();
}
function sound(kind) {studio.play(kind);}
function openDialog(id) {
  closeLists();
  if(currentPage==='arcade') window.ArenaArcade.pause?.();
  if(round.state==='running') pause();
  $(id).showModal();
}
function closeLists() {
  $('lists').hidden=true;
  $('language').setAttribute('aria-expanded','false');
}
all('dialog').forEach(d=>{
  d.querySelectorAll('.close').forEach(b=>b.onclick=()=>d.close());
  d.addEventListener('click',e=>{
    if(e.target!==d) return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) d.close();
  });
  d.addEventListener('close',()=>{
    if(currentPage!=='practice')return;
    if(round.state==='paused') $('resume').focus({preventScroll:true});
    else if (round.state==='done') $('resultTitle').focus({preventScroll:true});
    else focusTyping();
  });
});
all('[data-mode]').forEach(b=>b.onclick=()=>{
  config.mode=b.dataset.mode;
  customText='';newTest();
});
all('[data-list]').forEach(b=>b.onclick=()=>{config.list=b.dataset.list;newTest();});
$('language').onclick=()=>{
  const show=$('lists').hidden;
  $('lists').hidden=!show;
  $('language').setAttribute('aria-expanded',String(show));
  if(show) $('lists').querySelector('[aria-pressed=true]').focus({preventScroll:true});
};
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.dropdown')) closeLists();
});
document.addEventListener('focusin',e=>{
  if(!e.target.closest('.dropdown')) closeLists();
});
for(const option of ['punctuation','numbers']) $(option).onclick=()=>{config[option]=!config[option];newTest();};
$('custom').onclick=()=>{
  $('feedback').textContent='Use English letters, numbers and punctuation. Up to 3,000 characters.';
  $('feedback').className='';
  if(customText) $('passage').value=customText;
  openDialog('customDialog');
  $('passage').focus();
};
$('applyText').onclick=()=>{
  const value=$('passage').value.trim().replace(/\s+/g,' ').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/…/g,'...');
  if (!value||/[^\x20-\x7e]/.test(value)) {
    $('feedback').textContent=value?'Use English letters, digits and standard keyboard symbols.':'Add some text to practice first.';
    $('feedback').className='error';return;
  }
  customText=value;
  $('customDialog').close();
  newTest();
};
for(const option of ['size','caret']) all('[data-'+option+']').forEach(b=>b.onclick=()=>{prefs[option]=b.dataset[option];updatePrefs();});
for(const option of ['smooth','live','contrast','scene']) $(option).onchange=()=>{prefs[option]=$(option).checked;updatePrefs();};
$('settings').onclick=()=>openDialog('preferences');
$('history').onclick=showHistory;
$('sound').onclick=()=>{
  prefs.sound=!prefs.sound;updatePrefs();
  if(prefs.sound) sound('on');
  focusTyping();
};
$('expand').hidden=!document.fullscreenEnabled;
$('expand').onclick=async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {message('Full screen is unavailable in this browser');}
  focusTyping();
};
document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement;
  setIcon($('expand'),full?'shrink':'expand',full?'Exit full screen':'Full screen');
  redraw();
});
$('pauseKeys').onclick=$('resume').onclick=togglePause;
$('restart').onclick=$('restartKeys').onclick=()=>newTest(drill?round.words:null,drill);
$('next').onclick=()=>newTest();
$('retry').onclick=()=>newTest(round.words,drill);
$('mistakes').onclick=()=>newTest(Array.from(round.mistakes),true);
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});

function textInput(str) {
  if(!str) return;
  for(const key of str){
    if(round.state==='done') break;
    if(/\s/.test(key)) enterKey(' ');
    else if(key.length===1 && key.charCodeAt(0)>32) enterKey(key);
  }
}
document.addEventListener('keydown',e=>{
  if(currentPage!=='practice'||hasDialog()||e.isComposing||e.keyCode===229) return;
  const key=e.key;
  const button=e.target.closest('button');
  if(e.getModifierState) caps=e.getModifierState('CapsLock');
  if(!$('lists').hidden) {
    if(key==='Escape') {e.preventDefault();closeLists();focusTyping();return;}
    if(key==='ArrowDown'||key==='ArrowUp') {
      e.preventDefault();
      const choices=all('[data-list]');
      choices[(choices.indexOf(button)+(key==='ArrowDown'?1:choices.length-1))%choices.length].focus();
      return;
    }
    if(key==='Tab'||key==='Enter'||key===' ') return;
    closeLists();
  }
  if(e.metaKey||e.ctrlKey||e.altKey) {
    if(key==='Backspace'&&round.state==='running') {e.preventDefault();enterKey('Backspace',true);}
    return;
  }
  if(key==='Tab'&&!e.shiftKey&&(e.target===$('input')||e.target===body||e.target===$('resume')||e.target===$('resultTitle'))) {
    e.preventDefault();
    $(round.state==='done'?'next':'restartKeys').focus({preventScroll:true});
    return;
  }
  if(key==='Escape'&&round.state!=='done') {
    e.preventDefault();
    if(body.classList.contains('zen')) {setZen(false);focusTyping();return;}
    if(!e.repeat) togglePause();
    return;
  }
  if(button&&(key==='Enter'||key===' ')) return;
  if(round.state==='done') {
    if(key==='Enter'&&!e.repeat){e.preventDefault();newTest();}
    return;
  }
  if(round.state==='paused') return;
  if(key==='CapsLock'){updateNotice();return;}
  if(key==='Enter'&&round.code) {e.preventDefault();enterKey(round.separator);return;}
  if(key==='Enter'&&(round.atEnd||hasTouch())&&round.current){e.preventDefault();enterKey(' ');return;}
  if(key.length!==1&&key!=='Backspace') return;
  e.preventDefault();
  if(document.activeElement!==$('input')) focusTyping(true);
  enterKey(key);
});
const input=$('input');
input.addEventListener('beforeinput',e=>{
  if(e.isComposing||!e.cancelable) return;
  e.preventDefault();
  if (e.inputType.startsWith('delete')) enterKey('Backspace',e.inputType.includes('Word'));
  else if (e.inputType==='insertText') textInput(e.data);
  else if (e.inputType==='insertLineBreak' || e.inputType==='insertParagraph') enterKey(round.separator);
});
input.addEventListener('input',e=>{
  if (e.isComposing) return;
  if (e.inputType.startsWith('delete')) enterKey('Backspace');
  else if(e.inputType==='insertLineBreak'||e.inputType==='insertParagraph') enterKey(round.separator);
  else if(e.inputType==='insertText'||e.inputType==='insertCompositionText') textInput(e.data);
  input.value=hasTouch()?' ':'';
});
input.addEventListener('paste',e=>e.preventDefault());
input.addEventListener('drop',e=>e.preventDefault());
// An invisible trailing space keeps Backspace available on virtual keyboards.
function primeKeyboard() {
  if(!hasTouch()) return;
  input.value=' ';
  input.setSelectionRange(1,1);
}
input.addEventListener('click',primeKeyboard);
input.addEventListener('focus',()=>{primeKeyboard();if(hasTouch()) setTimeout(()=>{if(document.activeElement===input) $('typebox').scrollIntoView({block:'center'});},280);});
body.dataset.page='practice';
studio.init();window.ArenaThemes?.init();window.ArenaClub?.init();pets.init();coach.init();window.ArenaEffects?.init();
updatePrefs();
newTest();
function followLink(initial=false){
  const hash=window.location?.hash||'';
  if(window.ArenaSocial?.challenge())return go('cps',true);
  if(/^#player=[0-9a-f]{24}$/.test(hash)||hash==='#profile')return go('boards',true);
  const page=Object.keys(urls).find(k=>urls[k]===hash);
  if(page&&page!=='practice')return go(page,true);
  if(window.ArenaRooms.shouldOpen())return go('rooms',true);
  if(!initial)go('practice');
}
followLink(true);
window.addEventListener('hashchange',()=>followLink());
})();
