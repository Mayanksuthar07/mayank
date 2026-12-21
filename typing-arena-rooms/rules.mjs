const DURATION=20000, COUNTDOWN=5200, GRACE=2300, NEXT=4800;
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
    r.players=r.players.filter(p=>now-p.seen<10*60*1000);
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

export {RoomHub,cleanName,random,check,GRACE,NEXT,COUNTDOWN,DURATION};
