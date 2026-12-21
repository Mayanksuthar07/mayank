import {createHash} from 'node:crypto';
import {RoomHub,check,cleanName,random,GRACE} from './rules.mjs';

const origin='https://mayanksuthar07.github.io';
const ttl=60*60*1000;
const opts={type:'json',consistency:'strong'};
const playerId=t=>createHash('sha256').update(t).digest('hex').slice(0,32);
const seatKey=(m,i)=>'seats/'+m.birth+'-'+m.id+'/'+i;
const roomKey=code=>'rooms/'+code;
const openSeat=(p,now)=>!p||p.empty||now-p.seen>10*60000;
const guard=e=>e?{onlyIfMatch:e.etag}:{onlyIfNew:true};
const missing='Room expired or not found. Ask the host for the latest invite link.';
const failBusy=()=>check(false,'The room just changed. Try again.',409);
function snapshot(r,records){
  // One public game board. Each player publishes a separate progress snapshot.
  const {players,counter,...board}=r;
  return {board,records};
}
async function play(s,a,clock){
  let now=clock();
  check(a&&typeof a==='object'&&!Array.isArray(a),'Expected a room request.');
  if(a.action==='hello')return {service:'arena-room-v3'};
  check(['create','join','poll','start','reset','leave','chat'].includes(a.action),'Unknown request.');
  check(typeof a.token==='string'&&/^[a-f0-9]{32}$/.test(a.token),'Please rejoin the room.');
  const id=playerId(a.token);
  const hub=new RoomHub();
  hub.nextGC=Infinity;
  if(a.action==='create'){
    const state=hub.request({...a,token:id},now);
    const r=hub.rooms.get(state.code);
    const m={birth:now,id:random(16),expires:now+ttl,owner:id,hostName:r.players[0].name,...snapshot(r,[])};
    const save=await s.setJSON(roomKey(state.code),m,{onlyIfNew:true});
    if(!save.modified)failBusy();
    return {...state,serverTime:clock()};
  }
  const code=a.code;
  check(typeof code==='string'&&/^[A-Z2-9]{6}$/.test(code),'Enter a six-character room code.');
  const key=roomKey(code);
  const entry=await s.getWithMetadata(key,opts);
  check(entry&&entry.data.expires>now&&!entry.data.closed,missing,404);
  const m=entry.data, r=m.board;
  if(a.action==='join'&&(r.mode==='cps'||r.mode==='cup')){
    check(a.client>=4,'Refresh Typing Arena or open the latest invite link to play this mode.');
  }
  const n=r.mode==='duel'?2:8;
  const owned=m.owner===id;
  const seats=await Promise.all(Array.from({length:n},(_,i)=>s.getWithMetadata(seatKey(m,i),opts)));
  now=clock();
  const all=seats.map(e=>openSeat(e?.data,now)?null:e.data);
  all[0] ||= {token:m.owner,name:m.hostName,seen:m.birth,slot:1};
  let index=all.findIndex(p=>p?.token===id);
  if(a.action==='join'&&index<0){
    check(r.phase==='lobby','The race has started. Ask the host to reopen the lobby.');
    const name=cleanName(a.name);
    check(!all.some(p=>p?.name.toLowerCase()===name.toLowerCase()),'That nickname is in use. Choose a different nickname.');
    const candidates=all.map((p,i)=>p?-1:i).filter(i=>i>0);
    for(const i of candidates){
      const player={name,token:id,seen:now,slot:i+1};
      const res=await s.setJSON(seatKey(m,i),player,guard(seats[i]));
      if(res.modified){all[i]=player;index=i;break;}
    }
    check(index>0,'This room is full. Ask the host to create a new room.');
  }
  if(a.action==='leave'){
    if(owned)await s.setJSON(key,{closed:true,expires:m.expires,birth:m.birth,id:m.id},{onlyIfMatch:entry.etag});
    else if(index>0)await s.setJSON(seatKey(m,index),{empty:true},guard(seats[index]));
    return {left:true};
  }
  check(index>=0,'Your place expired. Join again with the room code.',404);
  if((a.action==='start'||a.action==='reset')&&!owned)check(false,'Only the host can start a match.',403);
  const prior=r.phase;
  const roundTag=[r.match,r.round].join('/');
  const oldRan=r.round;
  r.players=all.filter(p=>p&&(r.phase==='lobby'||m.roster?.includes(p.token))).map(p=>({
    name:p.name,seen:now,token:p.token,slot:p.slot,out:(m.out||[]).includes(p.token),
    correct:p.tag===roundTag?p.correct:0,errors:p.tag===roundTag?p.errors:0,stamp:p.tag===roundTag?p.stamp:r.start||now
  }));
  const mySeat=all[index];
  hub.rooms.set(code,r);hub.records=m.records;
  const view=hub.request({...a,token:id},now);
  const player=r.players.find(x=>x.token===id);
  // Rounds and rematches are whole snapshots. Competing transitions may publish
  // once per version. A stale caller refreshes on its next ordinary poll.
  if(prior!==r.phase||oldRan!==r.round||a.action==='chat'){
    const next={...m,...snapshot(r,hub.records)};
    if(prior!==r.phase||oldRan!==r.round){
      next.past=r.phase==='lobby'?m.roster:m.past;
      next.roster=r.players.map(x=>x.token);
      next.out=r.players.filter(x=>x.out).map(x=>x.token);
    }
    const updated=await s.setJSON(key,next,{onlyIfMatch:entry.etag});
    if(!updated.modified)failBusy();
  }else if(a.action==='poll'&&(
    now-mySeat.seen>=25000||
    (prior==='race'&&now>=r.start&&now<r.end+GRACE&&
      (mySeat.tag!==roundTag||mySeat.correct!==player.correct||mySeat.errors!==player.errors))
  )){
    await s.setJSON(seatKey(m,index),{...player,tag:roundTag,seen:now},guard(seats[index]));
  }
  if(!(a.action==='reset'?m.roster:m.past)?.includes(id))view.previous=[];
  return {...view,serverTime:clock()};
}

export async function handle(req,store,clock=Date.now){
  const allowed=req.headers.get('origin')===origin;
  const headers={'cache-control':'no-store','x-content-type-options':'nosniff','vary':'Origin',
    ...(allowed?{'access-control-allow-origin':origin,'access-control-allow-headers':'content-type','access-control-allow-methods':'POST, OPTIONS','access-control-max-age':'86400'}:{})};
  const send=(status,b)=>Response.json(b,{status,headers});
  if(req.method==='GET')return send(200,{service:'arena-room-v3'});
  if(!allowed)return send(403,{error:'Open Typing Arena to play.'});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return send(405,{error:'Use POST.'});
  if(Number(req.headers.get('content-length'))>2048)return send(413,{error:'Request too large.'});
  try{
    const raw=await req.text();
    check(raw.length<=2048,'Request too large.',413);
    let body;try{body=JSON.parse(raw);}catch{return send(400,{error:'Invalid room request.'});}
    return send(200,await play(store,body,clock));
  }catch(e){
    if([400,403,404,409,413].includes(e.status))return send(e.status,{error:e.message});
    console.warn('Match storage unavailable',e.name,e.statusCode||e.status||0);
    return send(503,{error:'Room service is busy. Try again in a moment.'});
  }
}
export async function clean(s,now=Date.now()){
  const {blobs}=await s.list({prefix:'rooms/'});
  for(const {key} of blobs){
    const m=await s.get(key,opts);
    if(m&&(m.closed||m.expires<=now)){
      const rows=await s.list({prefix:'seats/'+m.birth+'-'+m.id+'/'});
      await Promise.all(rows.blobs.map(x=>s.delete(x.key)));
      await s.delete(key);
    }
  }
}
