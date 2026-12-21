import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from './leaderboard.mjs';
class Store {
  n=0;
  async getWithMetadata(){return structuredClone(this.value||null);}
  async setJSON(key,data,{onlyIfNew,onlyIfMatch}={}){
    if(onlyIfNew?this.value:onlyIfMatch!==this.value?.etag)return {modified:false};
    this.value={etag:'v'+ ++this.n,data:structuredClone(data)};
    return {modified:true};
  }
}
function setup(){
  const store=new Store();
  let now=Date.parse('2026-12-19T18:29:00Z');
  const call=async (action,data={},status=200,origin='https://mayanksuthar07.github.io')=>{
    const req=new Request('https://test.invalid/arena-boards',{method:'POST',headers:{origin},body:JSON.stringify({action,...data})});
    const res=await handle(req,store,()=>now);
    const text=await res.text();
    assert.equal(res.status,status,text);
    if(data.token?.length===64)assert.ok(!text.includes(data.token));
    return JSON.parse(text);
  };
  return {store,call,advance:delta=>now+=delta};
}
const alice={token:'a'.repeat(64),name:'Alice',avatar:0,college:'South Campus'};
const bob={token:'b'.repeat(64),name:'Bob',avatar:13,college:'North Campus'};
const typing={game:'typing',seconds:30,score:55,accuracy:98};
const cps={game:'cps',score:7.2,seconds:5};
test('Opt-in only, sanitized profile, deletion and owner credentials',async()=>{
  const {store,call}=setup();
  await call('save',alice,403,'https://unrelated.invalid');
  await call('score',{...typing,token:alice.token},404);
  await call('save',{...alice,name:'<svg>'},400);
  await call('save',{...alice,college:'<script>'},400);
  await call('save',{...alice,avatar:16},400);
  const {id}=await call('save',alice);
  assert.match(id,/^[a-f0-9]{24}$/);
  assert.ok(!JSON.stringify(store.value).includes(alice.token));
  await call('remove',{token:id},403);
  await call('score',{token:alice.token,...cps});
  await call('remove',{token:bob.token});
  assert.equal((await call('player',{id})).stats.cps.score,7.2);
  await call('remove',{token:alice.token});
  await call('player',{id},404);
  assert.equal((await call('list',{game:'cps',period:'all'})).total,0);
  await call('score',{...cps,token:alice.token},404);
});
test('Concurrent profiles, games, score validation, daily reset IST, Monday weekly, profile update and expiry',async()=>{
  const {call,advance}=setup();
  const [{id},other]=await Promise.all([call('save',alice),call('save',bob)]);
  assert.notEqual(id,other.id);
  for(const data of [{...cps,score:10.1},{...cps,seconds:15},{...typing,seconds:3},{...typing,accuracy:500},{...typing,score:0},{...typing,score:'50'}]){
    await call('score',{...data,token:alice.token},400);
  }
  await Promise.all([call('score',{...typing,token:alice.token}),call('score',{...typing,token:bob.token,score:62}),call('score',{...cps,token:alice.token})]);
  const read=(period,overrides={})=>call('list',{game:'typing',period,mine:id,...overrides});
  const result=await read('day');
  assert.equal(result.total,2);assert.equal(result.mine,2);
  assert.equal(result.rows[0].id,other.id);
  assert.equal((await read('all',{college:'south    campus'})).mine,1);
  assert.equal((await read('all',{game:'cps'})).mine,1);
  assert.equal((await call('player',{id})).stats.typing.rank,2);
  advance(60000);
  assert.equal((await read('day')).total,0);
  assert.equal((await read('week')).total,2);
  await call('score',{...typing,score:31,token:alice.token});
  assert.equal((await read('day')).rows[0].score,31);
  advance(86400000);
  assert.equal((await read('week')).total,0);
  assert.equal((await read('all')).rows[1].score,55);
  await call('save',{...alice,college:'North Campus',name:'Alicia'});
  assert.equal((await read('all',{college:'North Campus'})).total,2);
  assert.equal((await call('player',{id})).name,'Alicia');
  advance(90*86400000);
  assert.equal((await read('all')).total,0);
  await call('player',{id},404);
});
