'use strict';
// The same room rules run on the Node host and in a local host tab.
// Rooms carry counts, not keystrokes. Every match is temporary.
(() => {
const DURATION=20000, COUNTDOWN=4000, GRACE=900, NEXT=4800;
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
function score(p,elapsed=DURATION){
  return {slot:p.slot,name:p.name,correct:p.correct,errors:p.errors,
    wpm:Math.round(p.correct*12000/Math.max(1000,elapsed)),
    accuracy:Math.round(100*p.correct/Math.max(1,p.correct+p.errors))};
}
function begin(r,now){
  r.phase='race';
  r.round++;
  r.start=now+COUNTDOWN;
  r.end=r.start+DURATION;
  r.text=makeText();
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
    r.players=r.players.filter(p=>now-p.seen<35000);
    if(!r.players.length) return;
    const racers=r.players.filter(p=>!p.out);
    if(r.phase==='race' && now>=r.end+GRACE) {
      const ordered=racers.sort(rank);
      const rows=ordered.map(p=>score(p));
      const top=ordered[0];
      const dropped=ordered.length>1?ordered.at(-1):null;
      const draw=!top?.correct || (ordered.length===2 && top.correct===dropped.correct && top.errors===dropped.errors && top.stamp===dropped.stamp);
      if(dropped && !draw) dropped.out=true;
      r.history.push({round:r.round,rows,dropped:draw?null:dropped?.slot});
      for(const s of rows) {
        if(!s.correct) continue;
        this.records.push({name:s.name,wpm:s.wpm,accuracy:s.accuracy,mode:r.mode});
      }
      this.records.sort((a,b)=>b.wpm-a.wpm||b.accuracy-a.accuracy);
      this.records=this.records.filter((s,i,arr)=>arr.findIndex(x=>x.name.toLowerCase()===s.name.toLowerCase())===i).slice(0,10);
      r.text='';
      if(draw || ordered.length<=2){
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
    check(['create','join','poll','start','leave','reset'].includes(a.action),'Unknown request.');
    check(typeof a.token==='string' && /^[a-f0-9]{32}$/.test(a.token),'Open a new room.');
    let code=String(a.code||'').toUpperCase();
    if(a.action==='create'){
      check(this.rooms.size<250,'The server is full. Try again later.',503);
      check(['duel','royale'].includes(a.mode),'Choose a race mode.');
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
    if(a.action==='start'){
      check(p===host,'Only the host can start the race.',403);
      check(r.phase==='lobby','The match has started.');
      check(r.players.length>=(r.mode==='duel'?2:3),'Waiting for more players.');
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
      const maxChars=Math.ceil(Math.min(DURATION,now-r.start)*0.032)+8;
      check(Number.isSafeInteger(correct) && correct>=0 && correct<=Math.min(maxChars,r.text.length) &&
        Number.isSafeInteger(errors) && errors>=0 && errors<=2000,'Invalid progress.');
      if(correct>p.correct) {p.correct=correct;p.stamp=now;}
      p.errors=Math.max(p.errors,errors);
    }
    const ms=r.phase==='race'?now-r.start:DURATION;
    return {code,serverTime:now,mode:r.mode,phase:r.phase,host:host.slot,you:p.slot,match:r.match,round:r.round,
      text:r.text||'',start:r.start,end:r.end,next:r.next,history:r.history,winner:r.winner,forfeit:r.forfeit,
      players:r.players.map(x=>({...score(x,ms),out:x.out})),records:this.records,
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
  copy:'M8 8h12v13H8zM4 16V3h11',
  link:'M3 9q9-9 18 0M6 13q6-6 12 0M9 17q3-3 6 0m-3 3h.01',
  tabs:'M2 5h20v15H2zM2 10h20M9 5v5'
};
function svg(name) {
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyph[name]+'"/></svg>';
}
const modeName=mode=>mode==='duel'?'1v1 duel':'Battle royale';
// GitHub Pages has no application server. The creating tab runs the room.
// Signaling starts only when a player deliberately creates or joins an online match.
const peerPrefix='ta-mayank-v2-';
const netHint='Connection failed. Check the room code and your network, or try Same browser.';
function validateRoom(data,code) {
  // A remote host controls the reply. Validate fields before the UI formats any of them.
  const num=n=>Number.isSafeInteger(n)&&n>=0;
  const slot=n=>num(n)&&n<=1000000;
  const list=(a,test,max=8)=>Array.isArray(a)&&a.length<=max&&a.every(test);
  const nameOk=n=>typeof n==='string'&&n.length<=16&&cleanName(n)===n;
  const row=p=>p&&nameOk(p.name)&&slot(p.slot)&&[p.correct,p.errors,p.wpm,p.accuracy].every(num);
  const mode=m=>['duel','royale'].includes(m);
  const result=s=>s&&num(s.round)&&(s.match==null||num(s.match))&&list(s.rows,row);
  check(data&&data.code===code&&mode(data.mode)&&['lobby','race','break','finished'].includes(data.phase)&&
    [data.round,data.match,data.serverTime].every(num)&&slot(data.host)&&slot(data.you)&&
    [data.next,data.start,data.end].every(v=>v===undefined||num(v))&&
    (data.winner==null||slot(data.winner))&&typeof data.text==='string'&&data.text.length<=1400&&
    list(data.players,row)&&data.players.some(p=>p.slot===data.you)&&list(data.history,result)&&list(data.previous,result)&&
    list(data.records,p=>p&&nameOk(p.name)&&num(p.wpm)&&num(p.accuracy)&&mode(p.mode),10),
    'This room returned an invalid score. Try another room.',404);
  return data;
}
function peerTransport(data,lost){
  const hosting=data.action==='create';
  const hub=hosting?new RoomHub():null;
  const initial=hosting?hub.request(data):null;
  const code=initial?.code||data.code;
  const peer=new window.Peer(hosting?peerPrefix+code:peerPrefix+'p-'+random(16),{secure:true,debug:0});
  const clients=new Set(),pending=new Map();
  let seq=0,link,closed=false,connected=false,resolveReady,rejectReady;
  const ready=new Promise((ok,fail)=>{resolveReady=ok;rejectReady=fail;});
  const timeout=setTimeout(()=>stop(netHint),14500);
  function stop(reason) {
    if(closed)return;
    closed=true;
    clearTimeout(timeout);
    const error=Object.assign(new Error(reason),{status:404});
    rejectReady(error);
    for(const r of pending.values()){clearTimeout(r.timer);r.reject(error);}
    pending.clear();
    peer.destroy();
    if(connected&&reason)lost(reason);
  }
  function finish(){
    if(closed)return;
    clearTimeout(timeout);connected=true;resolveReady();
  }
  peer.on('error',e=>{
    if(closed)return;
    if(connected&&hosting&&['peer-unavailable','webrtc'].includes(e.type))return;
    stop(e.type==='peer-unavailable'?'Host not found. Check the code and ask the host to keep this room open.':netHint);
  });
  peer.on('disconnected',()=>{if(!closed&&!peer.destroyed)stop('Lost the online connection. Open another room to play again.');});
  peer.on('connection',c=>{
    if(!hosting||closed||clients.size>=12){c.close();return;}
    clients.add(c);
    const visitor=random(32,'0123456789abcdef');
    let since=0,hits=0;
    const joinLimit=setTimeout(()=>c.close(),18000);
    function detach(){
      clearTimeout(joinLimit);
      if(!clients.delete(c)||closed)return;
      try{hub.request({action:'leave',token:visitor,code});}catch{}
    }
    c.on('close',detach);
    c.on('error',()=>{detach();c.close();});
    c.on('data',msg=>{
      if(closed||!clients.has(c))return;
      const now=Date.now();
      if(now-since>1000){hits=0;since=now;}
      if(++hits>16||!Number.isSafeInteger(msg?.id)||!['join','poll','leave'].includes(msg?.action)){
        detach();c.close();return;
      }
      const {id,action,match,round,correct,errors,name}=msg;
      let response;
      try{
        check(action!=='join'||(typeof name==='string'&&name.length<=16),'Choose a shorter nickname.');
        response={id,room:hub.request({action,match,round,correct,errors,name,code,token:visitor})};
        clearTimeout(joinLimit);
      }catch(e){response={id,error:e.message,status:e.status||400};}
      if(c.open)c.send(response);
    });
  });
  peer.on('open',()=>{
    if(closed||connected)return;
    if(hosting){finish();return;}
    link=peer.connect(peerPrefix+code,{serialization:'json',reliable:true});
    if(!link)return stop(netHint);
    link.on('open',finish);
    link.on('error',()=>stop(netHint));
    link.on('close',()=>stop('The host disconnected. Ask them to create a new room.'));
    link.on('data',reply=>{
      const r=pending.get(reply?.id);
      if(!r)return;
      clearTimeout(r.timer);pending.delete(reply.id);
      if(reply.error){r.reject(Object.assign(new Error(String(reply.error).slice(0,140)),{status:Number(reply.status)||400}));return;}
      try{r.resolve(validateRoom(reply.room,code));}catch{r.reject(Object.assign(new Error('Invalid room data. Please join another room.'),{status:404}));}
    });
  });
  return {
    async call(packet){
      if(closed)throw Object.assign(new Error('Room closed.'),{status:404});
      if(!connected)await ready;
      if(hosting)return packet.action==='create'?{...initial,serverTime:Date.now()}:hub.request(packet);
      if(!link?.open)throw Object.assign(new Error('Connection closed.'),{status:404});
      const {action,match,round,correct,errors,name}=packet;
      const id=++seq;
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{pending.delete(id);reject(Object.assign(new Error(netHint),{status:404}));},6500);
        pending.set(id,{timer,resolve,reject});
        link.send({id,action,match,round,correct,errors,name});
      });
    },
    close(){stop('');}
  };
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
const currentTime=()=>Date.now()+clockOffset;
const activePlayer=()=>room?.players.find(p=>p.slot===room.you);
function setNote(note){
  if(el('rmNotice')) el('rmNotice').textContent=note;
}
function disconnect(){
  generation++;
  clearTimeout(syncTimer);clearInterval(clockTimer);
  if(transport){
    if(room){
      try{transport.call({action:'leave',code:room.code,token}).catch(()=>{});}catch{}
    }
    transport.close();
  }
  transport=room=null;if(online)records=[];version='';clockOffset=0;awarded.clear();attempt=0;
}
function close(){
  visible=false;
  disconnect();
  if(el('rooms')) el('rooms').replaceChildren();
}
function back(note=''){
  disconnect();
  if(visible) menu(note);
}
function canConnect(){
  return window.location?.protocol==='https:'&&typeof window.Peer==='function'&&typeof window.RTCPeerConnection==='function';
}
function open(){
  if(visible) return;
  visible=true;online=canConnect();
  ++generation;
  hostHub ||= new RoomHub();
  records=online?[]:hostHub.records;
  menu();
}
function connection(){
  return '<span class="rm-badge">'+svg(online?'link':'tabs')+(online?'Online friends':'Same browser')+'</span>';
}
function board() {
  return '<div class="rm-board"><h3>'+'Room leaderboard'+'</h3>'+
    (records.length?'<ol>'+records.slice(0,10).map((r,i)=>'<li><span>'+(i+1)+'</span><b>'+escapeText(r.name)+'</b><span>'+modeName(r.mode)+'</span><span>'+Number(r.accuracy)+'%</span><strong>'+Number(r.wpm)+' WPM</strong></li>').join('')+'</ol>':'<p>Finish a multiplayer round to place on the board.</p>')+
    '<small>'+(online?'Best round per nickname in this room. Scores clear when the host leaves.':'Scores last while the host tab stays open.')+'</small></div>';
}
function menu(note=''){
  const canHost=online||typeof BroadcastChannel==='function';
  el('rooms').innerHTML='<div class="rm-top"><h2>Multiplayer</h2>'+connection()+'</div>'+
    '<div class="rm-options rm-kind"><button id="rmOnline" aria-pressed="'+online+'" '+(canConnect()?'':'disabled')+'>'+svg('link')+'Online friends</button><button id="rmLocal" aria-pressed="'+(!online)+'">'+svg('tabs')+'Same browser</button></div>'+
    '<p class="rm-hint">'+(online?'Play with trusted friends. PeerJS connects you directly over WebRTC, which can reveal your IP address to other players. Only nicknames and game progress are shared by the app.':'Open this page in another tab of the same browser profile to join a local match.')+'</p>'+
    '<div class="rm-fields"><label for="rmName">Your nickname</label><input id="rmName" type="text" placeholder="Player name" maxlength="16" spellcheck="false" autocomplete="off"></div>'+
    '<div class="rm-grid"><div class="rm-card"><h3>Create a room</h3><div class="rm-options">'+
    ['duel','royale'].map(m=>'<button type="button" data-room-mode="'+m+'" aria-pressed="'+(lastMode===m)+'">'+svg(m)+'<span>'+modeName(m)+'<small>'+(m==='duel'?'2 players':'3–8 players')+'</small></span></button>').join('')+
    '</div><button class="primary" id="rmHost">Create room</button></div>'+
    '<form id="rmJoinForm" class="rm-card"><h3>Join a room</h3><label for="rmCode">Six-character code</label>'+
    '<input id="rmCode" maxlength="6" placeholder="ABC234" spellcheck="false" autocomplete="off" autocapitalize="characters"><button id="rmJoin" class="secondary">Join room</button></form></div>'+
    '<p id="rmNotice" role="status"></p><div class="rm-help">'+
    (online?'Choose a nickname, then create a room and share its code. The host must keep the tab open. Some networks block direct connections.':
    'Keep the host tab open. For separate devices, choose Online friends in a browser that supports WebRTC.')+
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
    lastMode=b.dataset.roomMode;
    el('rooms').querySelectorAll('[data-room-mode]').forEach(m=>m.setAttribute('aria-pressed',String(m===b)));
  });
  el('rmHost').onclick=()=>connect('create');
  el('rmJoinForm').onsubmit=e=>{e.preventDefault();connect('join');};
  el('rmName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();el('rmHost').click();}};
  el('rmHost').disabled=el('rmJoin').disabled=!canHost;
  setNote(canHost?note:'This browser does not support shared tabs. Try another browser.');
}
async function connect(action) {
  if(el('rmHost').disabled) return;
  try{name=cleanName(el('rmName').value);}catch(e){el('rmName').focus();setNote(e.message);return;}
  const code=el('rmCode').value.trim().toUpperCase();
  if(action==='join' && !/^[A-Z2-9]{6}$/.test(code)){
    setNote('Enter the six-character code from your host.');el('rmCode').focus();return;
  }
  el('rmHost').disabled=el('rmJoin').disabled=true;setNote('Connecting…');
  const gen=++generation;
  try{
    token=random(32,'0123456789abcdef');
    const data={action,code,name,mode:lastMode,token};
    let reply;
    const t=Date.now();
    if(online){
      transport=peerTransport(data,msg=>{if(gen===generation)back(msg);});
      reply=await transport.call(data);
    }else if(action==='create'){
      reply=hostHub.request(data);
      transport=tabTransport(reply.code,hostHub,()=>{});
    }else{
      transport=tabTransport(code,null,()=>{if(gen===generation)back('The host closed the room.');});
      reply=await transport.call(data);
    }
    if(gen!==generation) return;
    accept(reply,t);
    clockTimer=setInterval(clock,90);
    schedule();
  }catch(e) {
    if(gen!==generation)return;
    disconnect();
    menu(e.status||!online?e.message:netHint);
    el('rmCode').value=code;
  }
}
function schedule(){
  clearTimeout(syncTimer);
  syncTimer=setTimeout(()=>sync(),room.phase==='race'?330:room.phase==='break'?550:1000);
}
let inFlight=0;
async function sync(action='poll'){
  if(!room)return;
  if(inFlight===generation && action==='poll') return;
  clearTimeout(syncTimer);
  const gen=generation,t=Date.now(),ticket=++attempt;
  inFlight=gen;
  try{
    const reply=await transport.call({action,code:room.code,token,match:room.match,round:room.round,correct:typed,errors});
    if(gen!==generation || ticket!==attempt) return;
    accept(reply,t);setNote('');
  }catch(e){
    if(gen!==generation || ticket!==attempt)return;
    if(e.status===404)return back(e.message);
    setNote(e.status?e.message:'Connection interrupted. Reconnecting…');
  }finally{
    if(gen===generation && ticket===attempt){
      inFlight=0;
      if(room)schedule();
    }
  }
}
function accept(next,started) {
  const diff=next.serverTime-(started+Date.now())/2;
  if(!room||Date.now()-started<1200) clockOffset=online&&next.host!==next.you?diff:0;
  room=next;
  records=room.records;
  for(const result of [...room.previous,...room.history]){
    const tag=(result.match||room.match)+'/'+result.round;
    if(awarded.has(tag))continue;
    awarded.add(tag);
    const row=result.rows.find(p=>p.slot===room.you);
    if(row?.correct) window.arenaAward?.({name:room.mode==='duel'?'Duel':'Battle royale',wpm:row.wpm,accuracy:row.accuracy,correct:row.correct,errors:row.errors,ms:DURATION});
  }
  const key=[room.match,room.phase,room.round,room.host,room.players.map(p=>p.slot).join('.'),
    room.phase==='finished'?JSON.stringify(room.records):''].join('-');
  if(version!==key){
    const roundTag=room.match+'/'+room.round;
    if(room.phase==='race' && el('rmRace')?.dataset.round!==roundTag) {typed=0;errors=0;lastMiss=false;}
    version=key;render();
  }
  clock();
}
function render(){
  const host=room.host===room.you, title=modeName(room.mode), lobby=room.phase==='lobby';
  const count=room.players.length, min=room.mode==='duel'?2:3;
  let html='<div class="rm-top"><h2>'+title+'</h2><button id="rmLeave" class="secondary">Leave room</button></div>';
  if(lobby){
    html+='<div class="rm-ticket"><div><p>Room code</p><button id="rmCopy" aria-label="Copy room code">'+escapeText(room.code)+' '+svg('copy')+'</button></div>'+connection()+'</div>'+
      '<p class="rm-hint">'+(online?'Share this site and code with trusted friends. Keep the host tab open until the match ends.':'Keep the host tab open. Join with this code in another tab of the same browser.')+'</p>'+
      '<div class="rm-roster">'+room.players.map(p=>'<div><span>'+escapeText(p.name)+(p.slot===room.you?' (you)':'')+'</span><small>'+(p.slot===room.host?'Host':'Ready')+'</small></div>').join('')+'</div>'+
      '<div class="rm-top rm-ready"><p>'+(count<min?'Waiting for '+(min-count)+' more player'+(min-count===1?'':'s'):host?'Everyone is ready':'Waiting for the host')+'</p>'+
      (host?'<button class="primary" id="rmStart" '+(count<min?'disabled':'')+'>Start match</button>':'')+'</div>'+
      '<p class="rm-help">'+(room.mode==='duel'?'Type the most correct characters in 20 seconds to win.':'In each 20-second round, the slowest player drops out. The next round starts automatically.')+
      ' A wrong key flashes red. Type the correct character to continue. Fewer mistakes break ties, then earlier progress.</p>';
  }else if(room.phase==='race'){
    html+='<div class="rm-top rm-status"><strong>Round '+room.round+'</strong><span id="rmClock" role="timer"></span></div>';
    if(!activePlayer()?.out){
      html+='<div id="rmRace" data-round="'+room.match+'/'+room.round+'"><div id="rmLines"></div><textarea id="rmType" rows="1" aria-label="Type the race text" autocomplete="off" autocapitalize="off" spellcheck="false" autocorrect="off"></textarea></div>'+
        '<p id="rmPrompt" class="rm-hint"></p>';
    }else html+='<p class="rm-hint">You are out. Watch the remaining racers.</p>';
    html+='<div class="rm-track">'+room.players.filter(p=>!p.out).map(p=>'<div><span>'+escapeText(p.name)+(p.slot===room.you?' (you)':'')+'</span><div class="rm-meter"><i id="rmBar'+p.slot+'"></i></div><strong id="rmSpeed'+p.slot+'"></strong></div>').join('')+'</div>';
  }else{
    const winner=room.players.find(p=>p.slot===room.winner),last=room.history.at(-1);
    const heading=room.phase==='break'?activePlayer().out?'You are out':'You advanced':room.winner===room.you?'You won!':room.winner?(winner?escapeText(winner.name)+' won':'Match complete'):'Draw';
    html+='<div class="rm-top rm-status"><strong>'+heading+'</strong><span id="rmClock" role="timer"></span></div>'+
      (room.forfeit?'<p class="rm-hint">Match ended because a player left.</p>':'')+
      (last?'<h3>Round '+last.round+'</h3><div class="rm-roster">'+last.rows.map((p,i)=>'<div><span>'+(i+1)+'. '+escapeText(p.name)+(p.slot===room.you?' (you)':'')+(p.slot===last.dropped?' · Out':'')+'</span><small>'+Number(p.accuracy)+'% · '+Number(p.wpm)+' WPM</small></div>').join('')+'</div>':'');
    if(room.phase==='finished'){
      html+=host?'<button class="primary" id="rmReset">Reopen lobby</button>':'<p class="rm-hint">The host can reopen this room for a rematch.</p>';
      html+=board();
    }
  }
  el('rooms').innerHTML=html+'<p id="rmNotice" role="status"></p>';
  el('rmLeave').onclick=()=>back();
  if(el('rmCopy')) el('rmCopy').onclick=async()=>{
    const code=room.code;
    try{await navigator.clipboard.writeText(code);setNote('Code copied.');}
    catch{setNote('Share this code with your friends · '+code);}
  };
  if(el('rmStart')) el('rmStart').onclick=()=>sync('start');
  if(el('rmReset')) el('rmReset').onclick=()=>sync('reset');
  if(el('rmType')) attachTyping();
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
  entry.onbeforeinput=e=>{
    if(!e.cancelable||e.isComposing)return;
    e.preventDefault();
    if(e.inputType==='insertText')respond(e.data);
  };
  entry.oninput=e=>{
    if(e.isComposing)return;
    if(e.inputType==='insertText'||e.inputType==='insertCompositionText')respond(e.data);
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
  const ms=now-room.start;
  el('rmClock').textContent=ms<0?'Starts in '+Math.ceil(-ms/1000):ms<DURATION?Math.ceil((DURATION-ms)/1000)+'s':'Scoring…';
  if(el('rmPrompt')){
    const focus=document.activeElement===el('rmType');
    el('rmPrompt').textContent=ms<0?'Get ready. A wrong key will flash red.':ms>=DURATION?'Round complete':!focus?'Tap the text to continue':lastMiss?'Try the highlighted character again':typed>=room.text.length?'All characters complete':typed+' correct · '+errors+' errors';
  }
  const rows=room.players.filter(p=>!p.out).map(p=>
    score(p.slot===room.you?{slot:p.slot,correct:typed,errors}:p,Math.min(ms,DURATION)));
  const max=Math.max(100,...rows.map(p=>p.correct));
  for(const metrics of rows){
    const bar=el('rmBar'+metrics.slot);
    if(!bar)continue;
    bar.style.width=(100*metrics.correct/max)+'%';
    el('rmSpeed'+metrics.slot).textContent=metrics.wpm+' WPM';
  }
}
window.addEventListener('pagehide',()=>{if(visible)close();});
window.addEventListener('pageshow',e=>{if(e.persisted&&el('rooms')&&!el('rooms').hidden&&!visible)open();});
window.addEventListener('resize',()=>{if(visible&&room?.phase==='race')paint();});
window.ArenaRooms={open,close};
})();
