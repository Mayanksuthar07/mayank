import test from 'node:test';
import assert from 'node:assert/strict';
import {handle,clean} from './handler.mjs';
class Store {
  items=new Map();seq=0;
  async getWithMetadata(key){return structuredClone(this.items.get(key)||null)}
  async get(key){return (await this.getWithMetadata(key))?.data||null;}
  async setJSON(key,data,{onlyIfNew,onlyIfMatch}={}){
    const prior=this.items.get(key);
    if((onlyIfNew&&prior)||(onlyIfMatch&&prior?.etag!==onlyIfMatch))return {modified:false};
    const etag='v'+(++this.seq);this.items.set(key,{etag,data:structuredClone(data)});
    return {modified:true,etag};
  }
  async list({prefix}){return {blobs:[...this.items.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))};}
  async delete(key){this.items.delete(key)}
}
function setup(){
  const store=new Store();let code,now=110000;
  const service=async(i,action,extra={},status=200,origin='https://mayanksuthar07.github.io')=>{
    const token=i.toString(16).repeat(32);
    const req=new Request('https://test.invalid/arena-rooms',{method:'POST',headers:{origin,'content-type':'text/plain'},body:JSON.stringify({name:'Player '+i,token,action,mode:'duel',code,round:1,match:1,correct:0,errors:0,...extra})});
    const res=await handle(req,store,()=>now);
    const text=await res.text();
    assert.equal(res.status,status,text);
    assert.ok(!text.includes(token));
    const b=JSON.parse(text);
    if(action==='create'&&b.code)code=b.code;
    return b;
  };
  return {store,service,advance:dt=>now+=dt,now:()=>now};
}
test('Create and join from different browsers after an extended pause',async()=>{
  const f=setup(),go=f.service;
  await go(0,'create',{},403,'https://other.invalid');
  const room=await go(0,'create');
  f.advance(95000);
  assert.equal((await go(1,'join')).players.length,2);
  await go(2,'join',{},400);
  assert.equal((await go(0,'poll')).players.length,2);
  assert.equal((await go(1,'join')).you,2);
  await go(1,'start',{},403);
  const first=await go(0,'start'),second=await go(1,'poll');
  assert.equal(first.text,second.text);assert.equal(first.start,second.start);
  f.advance(18200);await Promise.all([go(0,'poll',{correct:27}),go(1,'poll',{correct:54})]);
  assert.equal((await go(0,'poll')).players[1].correct,54);
  f.advance(11000);
  const end=await go(1,'poll');
  assert.equal(end.winner,2);assert.equal((await go(0,'poll')).winner,2);
  assert.equal((await go(0,'reset')).match,2);
  assert.equal((await go(1,'poll')).phase,'lobby');
  await go(1,'leave');assert.equal((await go(0,'poll')).players.length,1);
  assert.equal((await go(3,'join')).code,room.code);
  await go(0,'leave');await go(3,'poll',{},404);await clean(f.store,f.now());
  assert.equal(f.store.items.size,0);
});
test('Concurrent joiners, elimination, rematch and expiration',async()=>{
  const f=setup(),go=f.service;
  await go(0,'create',{mode:'royale'});
  await Promise.all([go(1,'join'),go(2,'join')]);
  assert.equal((await go(0,'poll')).players.length,3);
  await go(0,'start');f.advance(14000);
  for(let i=0;i<3;i++)await go(i,'poll',{correct:100-i*9});
  f.advance(16000);assert.equal((await go(0,'poll')).phase,'break');
  f.advance(5500);assert.equal((await go(1,'poll')).round,2);
  f.advance(15000);await go(1,'poll',{round:2,correct:36});
  f.advance(13000);assert.equal((await go(0,'poll')).winner,2);
  assert.equal((await go(2,'poll')).records.length,3);
  await go(0,'reset');await go(0,'start');f.advance(60*60*1000);
  await go(1,'poll',{},404);await clean(f.store,f.now());assert.equal(f.store.items.size,0);
});

test('Private clicks, lobby chat and three-round cup',async()=>{
  for(const mode of ['cps','cup']){
    const f=setup(),go=f.service;
    await go(0,'create',{mode,client:4});
    await go(1,'join',{client:4});
    await go(1,'chat',{message:'Good luck!'});
    assert.equal((await go(0,'poll')).messages[0].text,'Good luck!');
    await go(0,'start');
    const rounds=mode==='cps'?1:3;
    for(let round=1;round<=rounds;round++){
      f.advance(11000);
      await go(0,'poll',{round,correct:36});
      await go(1,'poll',{round,correct:40});
      f.advance(mode==='cps'?8000:18000);
      const result=await go(0,'poll');
      if(round<rounds){
        assert.equal(result.phase,'break');f.advance(5100);await go(0,'poll');
      }else{
        assert.equal(result.phase,'finished');assert.equal(result.winner,2);
        if(mode==='cps')assert.equal(result.history[0].rows[0].cps,4);
        else assert.equal(result.totals[0].correct,120);
      }
    }
  }
});
