'use strict';
// The same room rules run on the Node host and in a local host tab.
// Races carry counts, not keystrokes. Room chat is temporary.
(() => {
const DURATION=20000, COUNTDOWN=4000, GRACE=900, NEXT=4800;
const TAP_DURATION=10000, CUP_ROUNDS=3;
const roundLength=mode=>mode==='cps'?TAP_DURATION:DURATION;
const roomModes=['duel','royale','cps','cup'];
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const pool=('sunrise music apple quiet spring wave drive tap open rain through leaf garden play water mirror arrow west sky weather gold cat lake stars island boat night bright tree table color maple town line smile track clock far time quick run fox red small road path moon calm glass beam evening cloud wind morning forest tower coffee learn train paint move river blue bird black light shine petal garden enjoy look cool school team clap story dream grass game food shape always glow share repeat new write speed type build word read fire soft easy world piano city notes silver mountain beach train ticket home friend paper sound').split(' ');
function random(n,chars=alphabet) {
  const bytes=new Uint8Array(n);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes,v=>chars[v%chars.length]).join('');
}
function makeText() {
  const result=[];
  while(result.length<105){
    const next=pool[Math.floor(Math.random()*pool.length)];
    if(!result.slice(-8).includes(next)) result.push(next);
  }
  return result.join(' ');
}
function check(ok,message,status=400) {
  if(!ok) throw Object.assign(new Error(message),{status});
}
function cleanName(value){
  check(typeof value==='string','Enter your nickname.');
  const name=value.trim().replace(/\s+/g,' ');
  check(/^[\p{L}\p{M}\p{N}_ .-]{1,16}$/u.test(name) && /[\p{L}\p{N}]/u.test(name),'Use 1–16 letters or digits, spaces, dots, dashes or underscores.');
  return name;
}
const rank=(a,b)=>b.correct-a.correct || a.errors-b.errors || a.stamp-b.stamp || a.slot-b.slot;
function score(p,elapsed=DURATION,mode){
  if(mode==='cps')return {slot:p.slot,name:p.name,correct:p.correct,errors:0,
    cps:Number((p.correct*1000/Math.max(1000,elapsed)).toFixed(2))};
  return {slot:p.slot,name:p.name,correct:p.correct,errors:p.errors,
    wpm:Math.round(p.correct*12000/Math.max(1000,elapsed)),
    accuracy:Math.round(100*p.correct/Math.max(1,p.correct+p.errors))};
}
function totals(r){
  return r.players.map(p=>{
    const row={slot:p.slot,name:p.name,correct:0,errors:0};
    for(const round of r.history){
      const result=round.rows.find(x=>x.slot===p.slot);
      if(result){row.correct+=result.correct;row.errors+=result.errors;}
    }
    return row;
  }).sort((a,b)=>b.correct-a.correct||a.errors-b.errors||a.slot-b.slot);
}
function chat(r,p,message,now){
  check(typeof message==='string','Write a message.');
  const text=message.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/gu,' ').trim();
  check(text.length>0&&text.length<=160,'Use 1–160 characters.');
  const feed=r.messages||=[];
  const last=feed.findLast(m=>m.slot===p.slot);
  check(!last||now-last.time>=800,'Give others a moment to reply.');
  feed.push({id:(feed.at(-1)?.id||0)+1,time:now,name:p.name,slot:p.slot,text});
  if(feed.length>20)feed.shift();
}
function begin(r,now){
  r.phase='race';
  r.round++;
  r.start=now+COUNTDOWN;
  r.end=r.start+roundLength(r.mode);
  r.text=r.mode==='cps'?'':makeText();
  for(const p of r.players){
    p.correct=0;p.errors=0;p.stamp=r.start;
  }
}
class RoomHub {
  constructor(){
    this.rooms=new Map();
    this.records=[];
    this.nextGC=0;
  }
  sweep(now=Date.now()){
    for(const [code,r] of this.rooms){
      if(now-r.updated>12*60000) {this.rooms.delete(code);continue;}
      this.advance(r,now);
      if(!r.players.length) this.rooms.delete(code);
    }
    this.nextGC=now+5000;
  }
  advance(r,now) {
    r.players=r.players.filter(p=>now-p.seen<10*60*1000);
    if(!r.players.length) return;
    const racers=r.players.filter(p=>!p.out);
    if(r.phase==='race' && now>=r.end+GRACE) {
      const ordered=racers.sort(rank);
      const cps=r.mode==='cps',cup=r.mode==='cup';
      const rows=ordered.map(p=>score(p,roundLength(r.mode),r.mode));
      const top=ordered[0];
      const dropped=!cps&&!cup&&ordered.length>1?ordered.at(-1):null;
      const draw=!top?.correct || (cps ? top.correct===ordered[1]?.correct :
        ordered.length===2 && top.correct===ordered[1].correct && top.errors===ordered[1].errors && top.stamp===ordered[1].stamp);
      if(dropped && !draw) dropped.out=true;
      r.history.push({round:r.round,rows,dropped:draw?null:dropped?.slot});
      for(const s of rows) {
        if(!s.correct) continue;
        this.records.push(cps?{name:s.name,cps:s.cps,correct:s.correct,mode:r.mode}:
          {name:s.name,wpm:s.wpm,accuracy:s.accuracy,mode:r.mode});
      }
      const sameBoard=x=>(x.mode==='cps')===cps;
      const board=this.records.filter(sameBoard).sort((a,b)=>cps?b.cps-a.cps:b.wpm-a.wpm||b.accuracy-a.accuracy);
      this.records=this.records.filter(x=>!sameBoard(x)).concat(board.filter((s,i,arr)=>arr.findIndex(x=>x.name.toLowerCase()===s.name.toLowerCase())===i).slice(0,10));
      r.text='';
      if(cup && r.round===CUP_ROUNDS){
        const [one,two]=totals(r);
        r.phase='finished';
        r.winner=!one?.correct||(one.correct===two?.correct&&one.errors===two.errors)?null:one.slot;
      }else if(!cup&&(cps||draw||ordered.length<=2)){
        r.phase='finished';r.winner=draw?null:top.slot;
      }else{
        r.phase='break';r.next=now+NEXT;
      }
    }
    if((r.phase==='race'||r.phase==='break') && racers.length<2){
      r.phase='finished';r.winner=racers[0]?.slot||null;r.forfeit=true;r.text='';
    }
    if(r.phase==='break' && now>=r.next) begin(r,now);
  }
  request(a,now=Date.now()) {
    check(a && typeof a==='object' && !Array.isArray(a),'Missing room request.');
    if(now>=this.nextGC) this.sweep(now);
    if(a.action==='hello') return {service:'typing-arena-2',records:this.records};
    check(['create','join','poll','start','leave','reset','chat'].includes(a.action),'Unknown request.');
    check(typeof a.token==='string' && /^[a-f0-9]{32}$/.test(a.token),'Open a new room.');
    let code=String(a.code||'').toUpperCase();
    if(a.action==='create'){
      check(this.rooms.size<250,'The server is full. Try again later.',503);
      check(roomModes.includes(a.mode),'Choose a race mode.');
      cleanName(a.name);
      do {code=random(6);} while(this.rooms.has(code));
      this.rooms.set(code,{code,mode:a.mode,phase:'lobby',round:0,players:[],counter:0,history:[],match:1,updated:now});
    }
    const r=this.rooms.get(code);
    check(r,'Room not found. Check the code and server.',404);
    this.advance(r,now);
    let p=r.players.find(x=>x.token===a.token);
    if(!p && ['join','create'].includes(a.action)) {
      check(r.phase==='lobby','Wait for the host to reopen the lobby.');
      check(r.players.length<(r.mode==='duel'?2:8),'This room is full.');
      const name=cleanName(a.name);
      check(!r.players.some(x=>x.name.toLowerCase()===name.toLowerCase()),'Choose a different nickname.');
      p={name,token:a.token,seen:now,slot:++r.counter,correct:0,errors:0,out:false};
      r.players.push(p);
    }
    check(p,'You left the room or your connection expired.',404);
    p.seen=r.updated=now;
    if(a.action==='leave'){
      r.players=r.players.filter(x=>x!==p);
      if(!r.players.length) this.rooms.delete(code);
      else this.advance(r,now);
      return {left:true};
    }
    const host=r.players[0];
    if(a.action==='chat')chat(r,p,a.message,now);
    if(a.action==='start'){
      check(p===host,'Only the host can start the race.',403);
      check(r.phase==='lobby','The match has started.');
      check(r.players.length>=(r.mode==='royale'?3:2),'Waiting for more players.');
      begin(r,now);
    }
    if(a.action==='reset'){
      check(p===host && r.phase==='finished','Only the host can reopen a finished room.',403);
      // A fast rematch must not erase a slower client's last result.
      r.previous=r.history.map(result=>({...result,match:r.match}));
      Object.assign(r,{phase:'lobby',round:0,winner:null,forfeit:false,history:[],match:r.match+1});
      for(const x of r.players) Object.assign(x,{out:false,correct:0,errors:0});
    }
    if(a.action==='poll' && !p.out && r.phase==='race' && now>=r.start && a.match===r.match && a.round===r.round){
      const {correct,errors}=a;
      const taps=r.mode==='cps';
      const maxCount=Math.ceil(Math.min(roundLength(r.mode),now-r.start)*(taps?0.045:0.032))+8;
      check(Number.isSafeInteger(correct) && correct>=0 && correct<=(taps?maxCount:Math.min(maxCount,r.text.length)) &&
        Number.isSafeInteger(errors) && errors>=0 && errors<=(taps?0:2000),'Invalid progress.');
      if(correct>p.correct) {p.correct=correct;p.stamp=now;}
      p.errors=Math.max(p.errors,errors);
    }
    const duration=roundLength(r.mode);
    const ms=r.phase==='race'?Math.min(duration,now-r.start):duration;
    return {code,serverTime:now,mode:r.mode,phase:r.phase,host:host.slot,you:p.slot,match:r.match,round:r.round,
      text:r.text||'',start:r.start,end:r.end,next:r.next,history:r.history,winner:r.winner,forfeit:r.forfeit,
      players:r.players.map(x=>({...score(x,ms,r.mode),out:x.out})),records:this.records.filter(x=>(x.mode==='cps')===(r.mode==='cps')),
      messages:r.messages||[],totals:r.mode==='cup'?totals(r):[],
      previous:(r.previous||[]).filter(result=>result.rows.some(row=>row.slot===p.slot))};
  }
}

if(typeof module==='object' && module.exports){module.exports={RoomHub,DURATION,COUNTDOWN,GRACE,NEXT};return;}


// A file or static host can coordinate other tabs in the same browser.
// A Node host handles identical requests from multiple devices.
const el=id=>document.getElementById(id);
const escapeText=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyph={
  duel:'M3 3h3l13 13-3 3L3 6zm11 16 5-5m-1 4 3 3M3 21l3-3m-2-4 6 6m-5-5 4-4m5-4 4-4h3v3l-4 4',
  royale:'M3 6l5 5 4-7 4 7 5-5-2 11H5zm3 14h12',
  cps:'M8 8l13 5-5 2 4 5-2 2-5-5-2 5zM8 2v2M2 8h2m0-4 1 1m7-1 2-2M4 12l-2 2',
  cup:'M7 4h10v6a5 5 0 0 1-10 0V4ZM7 6H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 3v5M8 21h8',
  copy:'M8 8h12v13H8zM4 16V3h11',
  link:'M3 9q9-9 18 0M6 13q6-6 12 0M9 17q3-3 6 0m-3 3h.01',
  tabs:'M2 5h20v15H2zM2 10h20M9 5v5'
};
function svg(name) {
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyph[name]+'"/></svg>';
}
const modes={
  duel:['1v1 duel','2 players · 20s','Type the most correct characters in 20 seconds to win.'],
  royale:['Battle royale','3–8 players','The slowest player drops out after each 20-second round. Survivors advance automatically.'],
  cps:['CPS battle','2–8 players · 10s','Tap your trackpad, screen or mouse as fast as you can for 10 seconds. Highest click count wins.'],
  cup:['Private cup','2–8 players · 3 rounds','Private typing tournament. Everyone plays three 20-second rounds. Most correct characters overall wins.']
};
const modeName=mode=>modes[mode]?.[0]||'Match';
const apiURL='https://typing-arena-rooms-mayank.netlify.app/arena-rooms';
const netHint='Could not reach the room service. Check your internet connection and try again.';
function onlineTransport(){
  let closed=false;
  const pending=new Set();
  return {
    async call(data){
      const leaving=data.action==='leave';
      const ctrl=new AbortController();
      if(!leaving)pending.add(ctrl);
      const timer=setTimeout(()=>ctrl.abort(),data.action==='poll'?7500:14000);
      try{
        const response=await window.fetch(apiURL,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},credentials:'omit',
          referrerPolicy:'no-referrer',cache:'no-store',body:JSON.stringify(data),signal:ctrl.signal,keepalive:leaving});
        const reply=await response.json().catch(()=>({}));
        if(!response.ok)throw Object.assign(new Error(reply.error||(response.status===429?'Too many requests. Wait a minute, then retry.':netHint)),{status:response.status});
        if(closed&&!leaving)throw new Error('Room closed.');
        if(!leaving&&(!reply||!Array.isArray(reply.players)||!reply.players.some(p=>p.slot===reply.you)||!/^([A-Z2-9]{6})$/.test(reply.code)))throw new Error(netHint);
        return reply;
      }finally{pending.delete(ctrl);clearTimeout(timer);}
    },
    close(){closed=true;for(const c of pending)c.abort();pending.clear();}
  };
}
function normalizedCode(raw){
  const value=String(raw||'').trim();
  const m=value.match(/(?:#|[?&])room=([a-z2-9]{6})(?:$|[&\s])/i);
  return (m?m[1]:value).replace(/[\s-]+/g,'').toUpperCase();
}
function inviteCode(){
  const hash=window.location?.hash||'';
  return /^#room=[a-z2-9]{6}$/i.test(hash)?normalizedCode(hash):'';
}
function clearInvite(){
  if(inviteCode())window.history?.replaceState(null,'','#multiplayer');
}
function inviteUrl(){
  return window.location.origin+window.location.pathname+'?v=4.0#room='+room.code;
}
const sessionKey='typingArena.online.v3';
function forget(){try{window.sessionStorage.removeItem(sessionKey);}catch{}}
function memo(){
  if(!online||!room)return;
  try{window.sessionStorage.setItem(sessionKey,JSON.stringify({name,token,code:room.code,awards:[...awarded],time:Date.now()}));}catch{}
}
function remembered(){
  try{
    const m=JSON.parse(window.sessionStorage.getItem(sessionKey)||'null');
    if(m&&Date.now()-m.time<540000&&/^[a-f0-9]{32}$/.test(m.token)&&/^[A-Z2-9]{6}$/.test(m.code))return m;
  }catch{}
  return null;
}
function tabTransport(code,hub,disconnected){
  const bc=new BroadcastChannel('typing-arena.v2.'+code);
  let seq=0;
  const pending=new Map();
  bc.onmessage=({data:m})=>{
    if(m?.type==='call' && hub) {
      if(m.data?.code!==code || m.data?.action==='create') return;
      try {
        bc.postMessage({type:'result',id:m.id,room:hub.request(m.data)});
      }catch(e){ bc.postMessage({type:'result',id:m.id,error:e.message,status:e.status}); }
    } else if(m?.type==='result' && pending.has(m.id)) {
      const request=pending.get(m.id);
      pending.delete(m.id);clearTimeout(request.timer);
      if(m.error) request.reject(Object.assign(new Error(m.error),{status:m.status}));
      else request.resolve(m.room);
    }else if(m?.type==='gone' && !hub) disconnected();
  };
  return {
    call(data){
      if(hub) return Promise.resolve(hub.request(data));
      return new Promise((resolve,reject)=>{
        const id=random(10)+String(seq++);
        const timer=setTimeout(()=>{
          pending.delete(id);
          reject(new Error('No host replied. Check the code and open the same site in the same browser profile.'));
        },3500);
        pending.set(id,{resolve,reject,timer});
        bc.postMessage({type:'call',id,data});
      });
    },
    close(){
      if(hub) bc.postMessage({type:'gone'});
      for(const p of pending.values()){clearTimeout(p.timer);p.reject(new Error('Room closed.'));}
      pending.clear();bc.close();
    }
  };
}
let generation=0,visible=false,online=false,transport=null,room=null,token='',name='',lastMode='duel';
let syncTimer,clockTimer,clockOffset=0,version='',hostHub=null,attempt=0;
let typed=0,errors=0,lastMiss=false,awarded=new Set(),records=[];
let chatCard=null,battleCard=null;
const currentTime=()=>Date.now()+clockOffset;
const activePlayer=()=>room?.players.find(p=>p.slot===room.you);
function setNote(note){
  if(el('rmNotice')) el('rmNotice').textContent=note;
}
function disconnect(leave=true){
  generation++;
  clearTimeout(syncTimer);clearInterval(clockTimer);
  if(transport){
    if(room&&leave){
      if(online)forget();
      try{transport.call({action:'leave',code:room.code,token}).catch(()=>{});}catch{}
    }
    transport.close();
  }
  transport=room=chatCard=battleCard=null;if(online)records=[];version='';clockOffset=0;awarded.clear();attempt=0;
}
function close(keep=false){
  visible=false;
  disconnect(!keep||!online);
  if(el('rooms')) el('rooms').replaceChildren();
}
function back(note=''){
  disconnect();
  if(visible){menu(note);if(inviteCode())loadInvite();}
}
function canConnect(){
  return window.location?.protocol==='https:'&&typeof window.fetch==='function';
}
function open(){
  if(visible) return;
  visible=true;online=canConnect();
  ++generation;
  hostHub ||= new RoomHub();
  records=online?[]:hostHub.records;
  menu();
  const code=inviteCode(),saved=online?remembered():null;
  if(code){
    loadInvite();
  }
  if(saved&&(!code||saved.code===code)){
    el('rmName').value=saved.name;el('rmCode').value=saved.code;
    connect('join',saved);
  }
}
function loadInvite(){
  const code=inviteCode();
  if(!visible||!code)return;
  if(room){
    if(room.code!==code)setNote('Leave this room before joining another. Then open the invite again.');
    return;
  }
  if(!el('rmCode')||!canConnect())return;
  if(!online)el('rmOnline').click();
  if(el('rmJoin').disabled)return;
  el('rmCode').value=code;
  setNote('Invite loaded. Enter your nickname and select Join room.');
  (el('rmName').value.trim()?el('rmJoin'):el('rmName')).focus({preventScroll:true});
}
function connection(){
  return '<span class="rm-badge">'+svg(online?'link':'tabs')+(online?'Online friends':'Same browser')+'</span>';
}
function board() {
  const list=records.filter(r=>(r.mode==='cps')===((room?.mode||lastMode)==='cps'));
  return '<div class="rm-board"><h3>Room leaderboard</h3>'+
    (list.length?'<ol>'+list.slice(0,10).map((r,i)=>'<li><span>'+(i+1)+'</span><b>'+escapeText(r.name)+'</b><span>'+modeName(r.mode)+'</span>'+
      (r.mode==='cps'?'<span>'+Number(r.correct)+' taps</span><strong>'+Number(r.cps).toFixed(2)+' CPS</strong>':'<span>'+Number(r.accuracy)+'%</span><strong>'+Number(r.wpm)+' WPM</strong>')+'</li>').join('')+'</ol>':'<p>Finish a multiplayer round to place on the board.</p>')+
    '<small>'+(online?'Best round per nickname in this room. Scores clear when the host leaves.':'Scores last while the host tab stays open.')+'</small></div>';
}
function menu(note=''){
  const canHost=online||typeof BroadcastChannel==='function';
  el('rooms').innerHTML='<div class="rm-top"><h2>Multiplayer</h2>'+connection()+'</div>'+
    '<div class="rm-options rm-kind"><button id="rmOnline" aria-pressed="'+online+'" '+(canConnect()?'':'disabled')+'>'+svg('link')+'Online friends</button><button id="rmLocal" aria-pressed="'+(!online)+'">'+svg('tabs')+'Same browser</button></div>'+
    '<p class="rm-hint">'+(online?'Create a room or enter a friend’s code. You can play on different devices and networks.':'Open this page in another tab of the same browser profile to join a local match.')+'</p>'+
    '<div class="rm-fields"><label for="rmName">Your nickname</label><input id="rmName" type="text" placeholder="Player name" maxlength="16" spellcheck="false" autocomplete="off"></div>'+
    '<p id="rmNotice" role="status" aria-live="polite"></p><div class="rm-grid"><div class="rm-card"><h3>Create a room</h3><div class="rm-options rm-modes">'+
    roomModes.map(m=>'<button type="button" data-room-mode="'+m+'" aria-pressed="'+(lastMode===m)+'">'+svg(m)+'<span>'+modeName(m)+'<small>'+modes[m][1]+'</small></span></button>').join('')+
    '</div><p id="rmDescription">'+modes[lastMode][2]+'</p><button class="primary" id="rmHost">Create room</button></div>'+
    '<form id="rmJoinForm" class="rm-card"><h3>Join a room</h3><label for="rmCode">Six-character code</label>'+
    '<input id="rmCode" maxlength="256" autocomplete="off" autocorrect="off" enterkeyhint="go" placeholder="ABC234" spellcheck="false" autocapitalize="characters"><button id="rmJoin" class="secondary">Join room</button></form></div>'+
    '<div class="rm-help">'+
    (online?'Share the code only with friends. Room members can see nicknames, scores and the last 20 chat messages. Rooms expire after one hour.':
    'Keep the host tab open. For separate devices, choose Online friends on the live site.')+
    '</div>'+board();
  el('rmName').value=name;
  function selectConnection(on){
    if(online===on||(on&&!canConnect()))return;
    name=el('rmName').value;
    const code=el('rmCode').value;
    disconnect();online=on;records=on?[]:hostHub.records;menu();
    el('rmCode').value=code;
  }
  el('rmOnline').onclick=()=>selectConnection(true);
  el('rmLocal').onclick=()=>selectConnection(false);
  el('rooms').querySelectorAll('[data-room-mode]').forEach(b=>b.onclick=()=>{
    openMode(b.dataset.roomMode);
  });
  el('rmHost').onclick=()=>connect('create');
  el('rmCode').oninput=e=>{
    const v=normalizedCode(e.target.value);
    if(v!==e.target.value)e.target.value=v;
    setNote('');
  };
  el('rmCode').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();connect('join');}};
  el('rmJoinForm').onsubmit=e=>{e.preventDefault();connect('join');};
  el('rmName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();connect(el('rmCode').value.trim()?'join':'create');}};
  el('rmHost').disabled=el('rmJoin').disabled=!canHost;
  setNote(canHost?note:'This browser does not support shared tabs. Try another browser.');
}
function openMode(mode){
  if(!roomModes.includes(mode)||room||!el('rmHost')||el('rmHost').disabled)return;
  lastMode=mode;
  el('rooms').querySelectorAll('[data-room-mode]').forEach(m=>m.setAttribute('aria-pressed',String(m.dataset.roomMode===mode)));
  el('rmDescription').textContent=modes[mode][2];
  const old=el('rooms').querySelector('.rm-board');
  if(old)old.outerHTML=board();
}
async function connect(action,resume=null) {
  if(el('rmHost').disabled) return;
  try{name=cleanName(el('rmName').value);}catch(e){el('rmName').focus();setNote(e.message);return;}
  const code=normalizedCode(el('rmCode').value);
  if(action==='join' && !/^[A-Z2-9]{6}$/.test(code)){
    setNote('Enter the six-character code from your host.');el('rmCode').focus();return;
  }
  el('rmHost').disabled=el('rmJoin').disabled=true;
  el(action==='create'?'rmHost':'rmJoin').textContent=action==='create'?'Creating…':resume?'Rejoining…':'Joining…';
  setNote('Connecting…');
  const gen=++generation;
  try{
    token=resume?.token||random(32,'0123456789abcdef');
    if(resume)awarded=new Set(resume.awards||[]);
    const data={action,code,name,mode:lastMode,token,client:4};
    let reply;
    const t=Date.now();
    if(online){
      transport=onlineTransport();
      reply=await transport.call(data);
    }else if(action==='create'){
      reply=hostHub.request(data);
      transport=tabTransport(reply.code,hostHub,()=>{});
    }else{
      transport=tabTransport(code,null,()=>{if(gen===generation)back('The host closed the room.');});
      reply=await transport.call(data);
    }
    if(gen!==generation) return;
    clearInvite();accept(reply,t);
    clockTimer=setInterval(clock,90);
    schedule();
  }catch(e) {
    if(gen!==generation)return;
    disconnect();
    if(resume&&e.status===404)forget();
    menu(e.status||!online?e.message:netHint);
    el('rmCode').value=code;
    el('rmNotice')?.scrollIntoView?.({block:'nearest'});
  }
}
function schedule(){
  clearTimeout(syncTimer);
  const delay=online?(room.phase==='race'?480:room.phase==='finished'?2600:room.phase==='break'?850:1450):(room.phase==='race'?330:room.phase==='break'?550:1000);

  syncTimer=setTimeout(()=>sync(),document.hidden&&online&&room.phase==='lobby'?4000:delay);
}
let inFlight=0;
async function sync(action='poll'){
  if(!room)return;
  if(inFlight===generation && action==='poll') return;
  clearTimeout(syncTimer);
  const gen=generation,t=Date.now(),ticket=++attempt;
  const command=el(action==='start'?'rmStart':action==='reset'?'rmReset':'__none');
  if(command)command.disabled=true;
  inFlight=gen;
  try{
    const reply=await transport.call({action,code:room.code,token,match:room.match,round:room.round,correct:typed,errors});
    if(gen!==generation || ticket!==attempt) return;
    accept(reply,t);setNote('');
  }catch(e){
    if(gen!==generation || ticket!==attempt)return;
    if(e.status===404)return back(e.message);
    if(e.status===409&&action==='poll')return;
    setNote(e.status?e.message:'Connection interrupted. Reconnecting…');
  }finally{
    if(gen===generation && ticket===attempt){
      if(command)command.disabled=false;
      inFlight=0;
      if(room)schedule();
    }
  }
}
function accept(next,started) {
  const newWin=next.phase==='finished'&&next.you===next.winner&&room?.phase==='race';
  const diff=next.serverTime-(started+Date.now())/2;
  if(!room||Date.now()-started<1200) clockOffset=online?diff:0;
  room=next;
  lastMode=room.mode;
  records=room.records;
  for(const result of [...room.previous,...room.history]){
    const tag=(result.match||room.match)+'/'+result.round;
    if(awarded.has(tag))continue;
    awarded.add(tag);
    const row=result.rows.find(p=>p.slot===room.you);
    if(row?.correct && room.mode!=='cps')window.arenaAward?.({name:room.mode==='duel'?'Duel':modeName(room.mode),wpm:row.wpm,accuracy:row.accuracy,correct:row.correct,errors:row.errors,ms:DURATION});
  }
  memo();
  const key=[room.match,room.phase,room.round,room.host,JSON.stringify(room.players.map(p=>[p.slot,p.name])),
    room.phase==='finished'?JSON.stringify(room.records):''].join('-');
  if(version!==key){
    const roundTag=room.match+'/'+room.round;
    if(room.phase==='race' && el('rmRace')?.dataset.round!==roundTag) {typed=activePlayer()?.correct||0;errors=activePlayer()?.errors||0;lastMiss=false;}
    version=key;render();
  }
  updateFeed(room.messages);
  clock();
  if(newWin)window.ArenaEffects?.celebrate?.();
}
function updateFeed(messages){
  const log=el('rmLog');
  if(!log||!Array.isArray(messages)||!messages.length)return;
  const newest=messages.at(-1).id;
  if(Number(log.dataset.last||0)>=newest)return;
  const pinned=log.scrollTop+log.clientHeight>=log.scrollHeight-28;
  log.dataset.last=newest;
  log.replaceChildren(...messages.slice(-20).map(m=>{
    const line=document.createElement('p'),name=document.createElement('b');
    name.textContent=m.name;
    line.append(name,document.createTextNode(' '+m.text));
    return line;
  }));
  el('rmChatCount').textContent=messages.length;
  if(pinned)log.scrollTop=log.scrollHeight;
}
function mountChat(){
  if(!chatCard){
    chatCard=document.createElement('details');
    chatCard.id='rmChat';
    chatCard.open=room.phase==='lobby';
    chatCard.innerHTML='<summary>Room chat <span id="rmChatCount"></span></summary>'+
      '<div id="rmLog" role="log" aria-live="polite" aria-label="Room messages"><p>Say hi before the match.</p></div>'+
      '<form id="rmMessageForm"><input id="rmMessage" maxlength="160" autocomplete="off" aria-label="Room message" placeholder="Message your friends" required>'+
      '<button class="secondary" id="rmSend">Send</button></form><p id="rmChatNote" role="status"></p>'+
      '<small>Everyone with the room code can read the last 20 messages. Keep personal details private.</small>';
    chatCard.querySelector('form').onsubmit=sendChat;
    chatCard.ontoggle=()=>{const log=el('rmLog');if(log&&chatCard?.open)log.scrollTop=log.scrollHeight;};
  }
  el('rooms').append(chatCard);
}
async function sendChat(e){
  e.preventDefault();
  const gen=generation,field=el('rmMessage'),btn=el('rmSend'),note=el('rmChatNote');
  const message=field.value.trim();
  if(!message||btn.disabled||!room)return;
  btn.disabled=true;
  note.textContent='Sending…';
  const payload={action:'chat',token,code:room.code,message};
  try{
    let reply;
    for(let retry=0;;retry++){
      try{reply=await transport.call(payload);break;}
      catch(err){if(gen!==generation||err.status!==409||retry>=2)throw err;}
    }
    if(gen!==generation)return;
    updateFeed(reply.messages);
    if(field.value.trim()===message)field.value='';
    note.textContent='';
    const log=el('rmLog');
    log.scrollTop=log.scrollHeight;
  }catch(err){
    if(gen===generation)note.textContent=err.status?err.message:'Message not sent. Check your connection.';
  }finally{btn.disabled=false;}
}
function render(){
  const host=room.host===room.you, title=modeName(room.mode), lobby=room.phase==='lobby';
  const count=room.players.length, min=room.mode==='royale'?3:2;
  const cps=room.mode==='cps',cup=room.mode==='cup';
  const writing=document.activeElement===el('rmMessage');
  let html='<div class="rm-top"><h2>'+title+'</h2><button id="rmLeave" class="secondary">Leave room</button></div>';
  if(lobby){
    html+='<div class="rm-ticket"><div><p>Room code</p><button id="rmCopy" aria-label="Copy room code">'+escapeText(room.code)+' '+svg('copy')+'</button></div>'+(online?'<button id="rmLink" class="secondary">'+svg('link')+'Copy invite link</button>':connection())+'</div>'+
      '<p class="rm-hint">'+(online?'Send the invite link or six-character code to your friends. The host starts the match once everyone joins.':'Keep the host tab open. Join with this code in another tab of the same browser.')+'</p>'+
      '<div class="rm-roster">'+room.players.map(p=>'<div><span>'+escapeText(p.name)+(p.slot===room.you?' (you)':'')+'</span><small>'+(p.slot===room.host?'Host':'Ready')+'</small></div>').join('')+'</div>'+
      '<div class="rm-top rm-ready"><p>'+(count<min?'Waiting for '+(min-count)+' more player'+(min-count===1?'':'s'):host?'Everyone is ready':'Waiting for the host')+'</p>'+
      (host?'<button class="primary" id="rmStart" '+(count<min?'disabled':'')+'>Start match</button>':'')+'</div>'+
      '<p class="rm-help">'+modes[room.mode][2]+(cps?' Equal totals are a draw.':
      ' A wrong key flashes red. Type the correct character to continue. Fewer mistakes break ties'+(cup?'.':', then earlier progress.'))+'</p>';
  }else if(room.phase==='race'){
    html+='<div class="rm-top rm-status"><strong>Round '+room.round+(cup?' of '+CUP_ROUNDS:'')+'</strong><span id="rmClock" role="timer"></span></div>';
    if(cps){
      html+='<div id="rmRace" class="rm-clickzone" data-round="'+room.match+'/'+room.round+'"><button id="rmTap" type="button" aria-label="Click or tap to race"><b id="rmTapCount">0</b><span id="rmTapLabel">Get ready</span><i id="rmTapTime"></i></button></div>';
    }else if(!activePlayer()?.out){
      html+='<div id="rmRace" data-round="'+room.match+'/'+room.round+'"><div id="rmLines"></div><textarea id="rmType" rows="1" aria-label="Type the race text" autocomplete="off" autocapitalize="off" spellcheck="false" autocorrect="off"></textarea></div>'+
        '<p id="rmPrompt" class="rm-hint"></p>';
    }else html+='<p class="rm-hint">You are out. Watch the remaining racers.</p>';
    html+='<div class="rm-track">'+room.players.filter(p=>!p.out).map(p=>'<div><span>'+escapeText(p.name)+(p.slot===room.you?' (you)':'')+'</span><div class="rm-meter"><i id="rmBar'+p.slot+'"></i></div><strong id="rmSpeed'+p.slot+'"></strong></div>').join('')+'</div>';
  }else{
    const winner=room.players.find(p=>p.slot===room.winner),last=room.history.at(-1);
    const heading=room.phase==='break'?cup?'Round '+room.round+' complete':activePlayer().out?'You are out':'You advanced':room.winner===room.you?'You won!':room.winner?(winner?escapeText(winner.name)+' won':'Match complete'):'Draw';
    html+='<div class="rm-top rm-status"><strong>'+heading+'</strong><span id="rmClock" role="timer"></span></div>'+
      (room.forfeit?'<p class="rm-hint">Match ended because a player left.</p>':'')+
      (cup?'<h3>Tournament standings</h3><div class="rm-roster">'+room.totals.map((p,i)=>'<div><span>'+(i+1)+'. '+escapeText(p.name)+(p.slot===room.you?' (you)':'')+'</span><small>'+Number(p.correct)+' correct · '+Number(p.errors)+' errors</small></div>').join('')+'</div>':'')+
      (cps?'<div id="rmReaction"></div>':'')+
      (last?'<h3>Round '+last.round+'</h3><div class="rm-roster">'+last.rows.map((p,i)=>'<div><span>'+(i+1)+'. '+escapeText(p.name)+(p.slot===room.you?' (you)':'')+(p.slot===last.dropped?' · Out':'')+'</span><small>'+(cps?Number(p.correct)+' taps · '+Number(p.cps).toFixed(2)+' CPS':Number(p.accuracy)+'% · '+Number(p.wpm)+' WPM')+'</small></div>').join('')+'</div>':'');
    if(room.phase==='finished'){
      html+=host?'<button class="primary" id="rmReset">Reopen lobby</button>':'<p class="rm-hint">The host can reopen this room for a rematch.</p>';
      html+=board();
    }
  }
  el('rooms').innerHTML=html+'<p id="rmNotice" role="status"></p>';
  mountChat();
  el('rmLeave').onclick=()=>back();
  if(el('rmLink')) el('rmLink').onclick=async()=>{
    const url=inviteUrl();
    try{await navigator.clipboard.writeText(url);setNote('Invite link copied.');}
    catch{const field=document.createElement('input');field.readOnly=true;field.value=url;field.setAttribute('aria-label','Invite link');el('rmNotice')?.replaceChildren(field);field.select();}
  };
  if(el('rmCopy')) el('rmCopy').onclick=async()=>{
    const code=room.code;
    try{await navigator.clipboard.writeText(code);setNote('Code copied.');}
    catch{setNote('Share this code with your friends · '+code);}
  };
  if(el('rmStart')) el('rmStart').onclick=()=>sync('start');
  if(el('rmReset')) el('rmReset').onclick=()=>sync('reset');
  if(el('rmType')) attachTyping();
  if(el('rmTap'))attachTap();
  if(writing&&room.phase!=='race')el('rmMessage').focus({preventScroll:true});
  if(cps&&el('rmReaction')){
    const mine=room.history.at(-1)?.rows.find(p=>p.slot===room.you);
    if(mine?.correct){
      const key=room.code+'/'+room.match;
      if(!awarded.has('cps:'+key)){
        awarded.add('cps:'+key);
        memo();
        battleCard=document.createElement('div');
        battleCard.className='rm-meme';
        battleCard.dataset.match=key;
        el('rmReaction').append(battleCard);
        window.ArenaCpsExtras?.battleResult?.(battleCard,mine.correct,TAP_DURATION/1000);
      }else if(battleCard?.dataset.match===key)el('rmReaction').append(battleCard);
    }
  }
}
function attachTap(){
  const pad=el('rmTap');
  const tap=event=>{
    const now=currentTime();
    if(pad!==el('rmTap')||room?.phase!=='race'||now<room.start||now>=room.end||document.hidden||document.querySelector('dialog[open]'))return;
    typed++;
    clock();
    if(event.type==='pointerdown'||event.detail>0)window.ArenaEffects?.tap?.(pad,event,typed);
  };
  pad.oncontextmenu=e=>e.preventDefault();
  pad.onkeydown=e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();};
  if(window.PointerEvent)pad.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&e.button===0&&!e.ctrlKey)tap(e);
  });
  pad.onclick=e=>{if(!e.ctrlKey&&e.button===0&&(!window.PointerEvent||(!e.pointerType&&e.detail===0)))tap(e);};
}
function attachTyping(){
  const entry=el('rmType');
  function respond(s) {
    if(!room || room.phase!=='race' || currentTime()<room.start || currentTime()>=room.end || activePlayer()?.out || !s || s.length!==1 || typed>=room.text.length) return;
    window.arenaKey?.(room.text[typed],s);
    if(s===room.text[typed]) {typed++;lastMiss=false;}
    else {errors=Math.min(2000,errors+1);lastMiss=true;}
    paint();clock();
  }
  entry.onkeydown=e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.keyCode===229) return;
    if(e.key.length!==1)return;
    e.preventDefault();
    if(!e.repeat) respond(e.key);
  };
  let committed='';
  function commit(text){
    if(typeof text!=='string'||text.length>24)return;
    for(const letter of text)respond(letter);
  }
  entry.oncompositionend=e=>{
    committed=e.data||'';
    commit(committed);entry.value='';
    setTimeout(()=>{committed='';},0);
  };
  entry.onfocus=()=>{if(window.matchMedia?.('(pointer: coarse)').matches)setTimeout(()=>entry.scrollIntoView?.({block:'center'}),300);};
  entry.onbeforeinput=e=>{
    if(!e.cancelable||e.isComposing)return;
    e.preventDefault();
    if(e.inputType==='insertText'&&!(committed&&e.data===committed))commit(e.data);
  };
  entry.oninput=e=>{
    if(e.isComposing)return;
    if((e.inputType==='insertText'||e.inputType==='insertCompositionText')&&!(committed&&e.data===committed))commit(e.data);
    entry.value='';
  };
  entry.onpaste=entry.ondrop=e=>e.preventDefault();
  if(!document.querySelector('dialog[open]'))entry.focus({preventScroll:true});
  paint();
}
function paint(){
  const node=el('rmLines');
  if(!room||!node)return;
  const full=room.text;
  const next=full[typed]||'';
  const done=document.createElement('span'),mark=document.createElement('b');
  done.textContent=full.slice(0,typed);
  mark.textContent=next===' '?'\u00a0':next;
  mark.className=lastMiss?'rm-miss':'';
  node.replaceChildren(done,mark,document.createTextNode(full.slice(typed+1)));
  const lh=parseFloat(getComputedStyle(node).lineHeight)||1;
  const dy=Math.max(0,Math.floor(mark.offsetTop/lh)-1)*lh;
  node.style.transform='translateY(-'+dy+'px)';
}
function clock(){
  if(!room||!el('rmClock'))return;
  const now=currentTime();
  if(room.phase==='break'){
    el('rmClock').textContent='Next round in '+Math.max(0,Math.ceil((room.next-now)/1000))+'s';
    return;
  }
  if(room.phase!=='race')return;
  const ms=now-room.start,length=room.end-room.start,cps=room.mode==='cps';
  el('rmClock').textContent=ms<0?'Starts in '+Math.ceil(-ms/1000):ms<length?(cps?(Math.ceil((length-ms)/100)/10).toFixed(1):Math.ceil((length-ms)/1000))+'s':'Scoring…';
  if(el('rmTap')){
    const ready=ms>=0&&ms<length;
    el('rmTap').setAttribute('aria-disabled',String(!ready));
    el('rmTapCount').textContent=ms<0?Math.ceil(-ms/1000):typed;
    el('rmTapLabel').textContent=ms<0?'Get ready…':ready?'Tap as fast as you can!':'Time’s up!';
    el('rmTapTime').style.transform='scaleX('+Math.min(1,Math.max(0,1-ms/length))+')';
  }
  if(el('rmPrompt')){
    const focus=document.activeElement===el('rmType');
    el('rmPrompt').textContent=ms<0?'Get ready. A wrong key will flash red.':ms>=DURATION?'Round complete':!focus?'Tap the text to continue':lastMiss?'Try the highlighted character again':typed>=room.text.length?'All characters complete':typed+' correct · '+errors+' errors';
  }
  const rows=room.players.filter(p=>!p.out).map(p=>
    score(p.slot===room.you?{slot:p.slot,correct:typed,errors}:p,Math.min(ms,length),room.mode));
  const max=Math.max(cps?10:100,...rows.map(p=>p.correct));
  for(const metrics of rows){
    const bar=el('rmBar'+metrics.slot);
    if(!bar)continue;
    bar.style.width=(100*metrics.correct/max)+'%';
    el('rmSpeed'+metrics.slot).textContent=cps?metrics.cps.toFixed(2)+' CPS':metrics.wpm+' WPM';
  }
}
window.addEventListener('pagehide',()=>{if(visible)close(true);});
window.addEventListener('online',()=>{if(visible&&room&&online)sync();});
document.addEventListener('visibilitychange',()=>{if(visible&&room&&online&&!document.hidden)sync();});
window.addEventListener('pageshow',e=>{if(e.persisted&&el('rooms')&&!el('rooms').hidden&&!visible)open();});
window.addEventListener('resize',()=>{if(visible&&room?.phase==='race')paint();});
window.ArenaRooms={open,openMode,close,loadInvite,shouldOpen:()=>!!inviteCode()||window.location?.hash==='#multiplayer'||!!remembered()};
})();
