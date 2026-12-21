import {createHash} from 'node:crypto';

const ORIGIN='https://mayanksuthar07.github.io';
const KEY='scores/v1';
const DAY=86400000, CAP=2048;
const GAMES=['typing','cps'];
const PERIODS=['day','week','all'];
const idPattern=/^[0-9a-f]{24}$/;
function check(ok,message,status=400){
  if(!ok)throw Object.assign(new Error(message),{status});
}
function field(input,max,label,optional=false){
  check(typeof input==='string','Invalid '+label+'.');
  const value=input.normalize('NFC').trim().replace(/ +/g,' ');
  if(optional&&!value)return '';
  check(value.length>=2&&value.length<=max&&/^[\p{L}\p{N}][\p{L}\p{N}\p{M} ._&'’()+-]*$/u.test(value),
    'Use 2–'+max+' characters for '+label+'. Start with a letter or number.');
  return value;
}
function profileFields(data){
  check(Number.isInteger(data.avatar)&&data.avatar>=0&&data.avatar<16,'Choose an avatar.');
  return {name:field(data.name,22,'nickname'),college:field(data.college??'',50,'college',true),avatar:data.avatar};
}
function weekDay(now){
  // India, midnight daily and Monday midnight weekly.
  const day=Math.floor((now+330*60000)/DAY);
  return {day,week:Math.floor((day+3)/7),all:0};
}
function best(player,game,period,now){
  const entry=player[game]?.[period];
  if(entry&&weekDay(entry.at)[period]===weekDay(now)[period])return entry;
}
function compare(a,b){
  return b.score-a.score||(b.accuracy||0)-(a.accuracy||0)||a.at-b.at;
}
function ranked(players,game,period,now,college=''){
  const rows=[];
  for(const p of players){
    if(college&&p.college.toLowerCase()!==college.toLowerCase())continue;
    const entry=best(p,game,period,now);
    if(entry)rows.push({id:p.id,name:p.name,avatar:p.avatar,college:p.college,...entry});
  }
  return rows.sort((a,b)=>compare(a,b)||a.id.localeCompare(b.id)).map((r,i)=>({...r,rank:i+1}));
}
function view(players,p,now){
  check(p,'No public profile found. It may have been removed or expired.',404);
  const stats={};
  for(const game of GAMES){
    const entry=best(p,game,'all',now);
    if(entry)stats[game]={...entry,rank:ranked(players,game,'all',now).find(r=>r.id===p.id).rank};
  }
  return {id:p.id,name:p.name,avatar:p.avatar,college:p.college,stats};
}
function scoreUpdate(p,a,now){
  check(p,'Publish your profile before posting scores.',404);
  const {game,score,seconds,accuracy}=a;
  check(GAMES.includes(game)&&Number.isFinite(score)&&score>0&&Number.isFinite(seconds),'Invalid score.');
  const entry={score,at:now};
  if(game==='typing'){
    check(seconds>=15&&Number.isInteger(score)&&score<=350&&Number.isInteger(accuracy)&&accuracy>=0&&accuracy<=100,'Use a typing test of at least 15 seconds.');
    entry.accuracy=accuracy;
  }else{
    check(seconds===5&&score<=50&&Number.isInteger(score*5),'Use a five-second click speed test.');
  }
  p[game]??={};
  for(const period of PERIODS){
    const prev=best(p,game,period,now);
    if(!prev||compare(entry,prev)<0)p[game][period]=entry;
  }
  p.active=now;
}
async function action(a,store,clock){
  check(a&&typeof a==='object'&&!Array.isArray(a),'Invalid request.');
  const {action,game,period}=a;
  check(['list','player','save','score','remove'].includes(action),'Unknown action.');
  const editing=['save','score','remove'].includes(action);
  let id;
  if(editing){
    check(typeof a.token==='string'&&/^[a-f0-9]{64}$/.test(a.token),'Open your profile on the original browser.',403);
    id=createHash('sha256').update('arena-board-v1/'+a.token).digest('hex').slice(0,24);
  }
  // A bounded snapshot keeps public profile edits/removal atomic across all six rankings.
  // Conditional writes prevent simultaneous scores from overwriting one another.
  for(let attempt=0;attempt<6;attempt++){
    const prev=await store.getWithMetadata(KEY,{type:'json',consistency:'strong'});
    const now=clock();
    const players=(prev?.data||[]).filter(p=>now-p.active<90*DAY);
    if(action==='list'){
      check(GAMES.includes(game)&&PERIODS.includes(period),'Choose a game and time period.');
      const college=field(a.college??'',50,'college',true);
      const rows=ranked(players,game,period,now,college);
      const colleges=[...new Set(players.map(p=>p.college).filter(Boolean))].sort().slice(0,100);
      return {rows:rows.slice(0,50),total:rows.length,mine:rows.find(r=>r.id===a.mine)?.rank||null,colleges};
    }
    if(action==='player'){
      check(typeof a.id==='string'&&idPattern.test(a.id),'Invalid player link.');
      return view(players,players.find(p=>p.id===a.id),now);
    }
    const index=players.findIndex(p=>p.id===id);
    const p=players[index];
    if(action==='remove'){
      if(!p)return {removed:true};
      players.splice(index,1);
    }else if(action==='save'){
      const fields=profileFields(a);
      if(p)Object.assign(p,fields,{active:now});
      else{
        check(players.length<CAP,'The player board is full. You can keep playing privately.',409);
        players.push({id,...fields,active:now});
      }
    }else scoreUpdate(p,a,now);
    const saved=await store.setJSON(KEY,players,prev?{onlyIfMatch:prev.etag}:{onlyIfNew:true});
    if(saved.modified)return action==='remove'?{removed:true}:{id};
  }
  check(false,'The board is busy. Please retry.',409);
}
export async function handle(req,store,clock=Date.now){
  const allowed=req.headers.get('origin')===ORIGIN;
  const headers={'cache-control':'no-store','vary':'Origin','x-content-type-options':'nosniff',
    ...(allowed?{'access-control-allow-origin':ORIGIN,'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'Content-Type','access-control-max-age':'86400'}:{})};
  const respond=(status,body)=>Response.json(body,{status,headers});
  if(req.method==='GET')return respond(200,{service:'arena-boards-v1'});
  if(!allowed)return respond(403,{error:'Open Typing Arena to view the leaderboard.'});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return respond(405,{error:'Use POST.'});
  try{
    check(!(Number(req.headers.get('content-length'))>2048),'Request too large.',413);
    const raw=await req.text();
    check(raw.length<=2048,'Request too large.',413);
    let body;
    try{body=JSON.parse(raw);}catch{return respond(400,{error:'Invalid request.'});}
    return respond(200,await action(body,store,clock));
  }catch(e){
    if([400,403,404,409,413].includes(e.status))return respond(e.status,{error:e.message});
    return respond(503,{error:'Leaderboard unavailable. Please try again soon.'});
  }
}
