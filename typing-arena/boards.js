'use strict';
(()=>{
  const service='https://typing-arena-rooms-mayank.netlify.app/arena-boards';
  const key='arena.board.profile.v1';
  const avatars=['Buffalo','Sloth','Cat','Frog','Duck','Panda','Fox','Penguin','Rabbit','Capybara','Monkey','Shiba','Gorilla','Tiger','Turtle','Dragon'];
  const escape=value=>String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
  const validId=id=>typeof id==='string'&&/^[a-f0-9]{24}$/.test(id);
  const validToken=token=>typeof token==='string'&&/^[a-f0-9]{64}$/.test(token);
  const avatar=id=>Number.isInteger(id)&&id>=0&&id<16?id:2;
  const skill={typing:'Typing',cps:'CPS · 5s'};
  const periods={day:'Daily',week:'Weekly',all:'All time'};
  const scopes={all:'Global',school:'College'};
  let host,view=0,refreshTimer,school='',game='typing',period='all',scope='all',problem='',writing=false;
  const $=id=>host?.querySelector('#lb-'+id);
  function read(){
    try{
      const row=JSON.parse(window.localStorage.getItem(key)||'{}');
      if(row&&typeof row==='object')return row;
    }catch{}
    return {};
  }
  function write(row){
    try{window.localStorage.setItem(key,JSON.stringify(row));}
    catch{throw new Error('Allow browser storage to save or publish your profile.');}
  }
  function profile(){
    const row=read();
    return {name:typeof row.name==='string'?row.name:'',avatar:avatar(row.avatar),
      college:typeof row.college==='string'?row.college:'',public:validId(row.id)&&validToken(row.token)};
  }
  function picture(index){
    const i=avatar(index);
    return `<i class="lb-face" aria-hidden="true" style="background-position:${(i%4)*100/3}% ${Math.floor(i/4)*100/3}%"></i>`;
  }
  function secret(){
    const bytes=window.crypto.getRandomValues(new Uint8Array(32));
    return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
  }
  async function call(body){
    const error='Can’t reach the leaderboard. Check your connection and retry.';
    if(typeof window.fetch!=='function'||window.location?.protocol!=='https:')throw new Error('Open the live website to connect to the leaderboard.');
    const ctrl=new window.AbortController();
    const timer=window.setTimeout(()=>ctrl.abort(),13000);
    try{
      const res=await window.fetch(service,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
        credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:ctrl.signal,body:JSON.stringify(body)});
      const data=await res.json().catch(()=>null);
      if(!res.ok)throw Object.assign(new Error(data?.error||(res.status===429?'Too many requests. Try again in a minute.':error)),{status:res.status});
      if(!data)throw new Error(error);
      return data;
    }catch(e){
      if(e.status)throw e;
      throw new Error(error);
    }finally{window.clearTimeout(timer);}
  }
  async function record({game,score,seconds,accuracy}={}){
    const owner=read();
    if(!validToken(owner.token)||!validId(owner.id)||!Number.isFinite(score)||score<=0||!Number.isFinite(seconds))return false;
    if(game==='cps'?seconds!==5:game!=='typing'||seconds<15||!Number.isFinite(accuracy))return false;
    // Only send a finished score after publishing. No typing text or key history.
    try{
      await call({action:'score',token:owner.token,game,seconds,score:game==='cps'?Number(score.toFixed(2)):Math.round(score),
        accuracy:game==='typing'?Math.round(accuracy):undefined});
      problem='';
      return true;
    }catch(e){
      problem='A score could not be posted. '+e.message;
      if(e.status===404&&owner.token===read().token){
        try{write({...profile(),public:false});}catch{}
      }
      return false;
    }
  }
  function route(fragment){
    const loc=window.location;
    if(loc?.protocol==='https:'&&fragment!==loc.hash)window.history.replaceState(null,'',loc.pathname+loc.search+fragment);
  }
  const profileURL=id=>window.location.origin+window.location.pathname+'?v=4.0#player='+id;
  function start(page,id=''){
    window.clearTimeout(refreshTimer);
    const token=++view;
    route(page==='player'?'#player='+id:page==='edit'?'#profile':'#boards');
    host.innerHTML=`<div class="lb-shell">
      <div class="lb-top"><h2>${page==='list'?'Leaderboards':page==='edit'?'My profile':'Player profile'}</h2>
        <div class="lb-flex">
          ${page==='list'?'':'<button data-lb="list">← Boards</button>'}
          ${page==='edit'?'':'<button data-lb="edit">'+picture(profile().avatar)+' My profile</button>'}
        </div>
      </div>
      <div id="lb-main"></div><div id="lb-note" role="status"></div>
    </div>`;
    host.querySelectorAll('[data-lb]').forEach(b=>b.onclick=()=>b.dataset.lb==='edit'?editor():list());
    return token;
  }
  function choices(name,options,active){
    return '<div class="lb-choice" role="group" aria-label="'+name+'">'+Object.entries(options).map(([v,title])=>
      `<button data-filter="${name}" value="${v}" aria-pressed="${active===v}">${title}</button>`).join('')+'</div>';
  }
  function list(){
    const version=start('list');
    const mine=read();
    $('main').innerHTML=`<div class="lb-filters">
      ${choices('Game',skill,game)}${choices('Period',periods,period)}${choices('Scope',scopes,scope)}
    </div>
    ${scope==='school'?`<form id="lb-colleges"><input id="lb-college" placeholder="Enter a college name" list="lb-options" aria-label="College name" maxlength="50" required autocomplete="off" value="${escape(school)}"><datalist id="lb-options"></datalist><button class="lb-primary">Show board</button></form>`:''}
    <div class="lb-panel">
      <div class="lb-sub"><b id="lb-count"></b><button id="lb-refresh" aria-label="Refresh leaderboard">↻ Refresh</button></div>
      <div id="lb-rows" aria-live="polite"></div>
    </div>
    <p class="lb-rules">${game==='typing'?'Typing tests of at least 15 seconds. Ties favor higher accuracy.':'Only 5-second click tests count.'} Daily scores reset at midnight IST. Weekly scores reset on Monday. Scores are player-reported.</p>`;
    host.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{
      if(b.dataset.filter==='Game')game=b.value;
      if(b.dataset.filter==='Period')period=b.value;
      if(b.dataset.filter==='Scope'){
        scope=b.value;
        if(scope==='school'&&!school&&profile().public)school=profile().college;
      }
      list();
    });
    if($('colleges'))$('colleges').onsubmit=e=>{
      e.preventDefault();
      school=$('college').value.trim();
      list();
    };
    let reading=false;
    const browse=async(quiet=false)=>{
      if(version!==view||reading)return;
      window.clearTimeout(refreshTimer);
      if(quiet&&(document.hidden||host.contains(document.activeElement))){
        refreshTimer=window.setTimeout(()=>browse(true),30000);return;
      }
      reading=true;
      $('refresh').disabled=true;
      if(!quiet){
        $('count').textContent='Updating scores…';
        $('rows').innerHTML='';
      }
      try{
        const data=await call({action:'list',game,period,college:scope==='school'?school:'',mine:validId(mine.id)?mine.id:undefined});
        if(version!==view)return;
        if($('options'))$('options').innerHTML=(data.colleges||[]).map(v=>'<option value="'+escape(v)+'"></option>').join('');
        if(scope==='school'&&!school){
          $('count').textContent='College board';
          $('rows').innerHTML='<div class="lb-empty"><h3>Find your college</h3><p>Choose a name above or enter it exactly as it appears on a player profile.</p></div>';
          return;
        }
        $('count').textContent=(scope==='school'?school+' · ':'')+(data.total>50?'Top 50 of ':'')+data.total+(data.total===1?' player':' players')+(data.mine?' · You’re #'+data.mine:'');
        const results=$('rows');
        if(!data.rows.length){
          results.innerHTML=`<div class="lb-empty">${picture(game==='cps'?2:8)}<h3>First place is open</h3>
            <p>${profile().public?(scope==='school'?'Use this college on your profile and play a round.':'Play a qualifying round to get on this board.'):'Publish a nickname and play a qualifying round to enter.'}</p>
            <button id="lb-join" class="lb-primary">My profile</button></div>`;
          $('join').onclick=()=>editor();
        }else{
          results.innerHTML='<div class="lb-row lb-label"><span>#</span><span>Player</span><span>College</span><span>'+(game==='typing'?'WPM':'CPS')+'</span></div>'+
          data.rows.filter(p=>validId(p.id)).map(p=>`<button class="lb-row${mine.id===p.id?' lb-you':''}" data-player="${p.id}">
            <b>${escape(p.rank)}</b><span class="lb-name">${picture(p.avatar)}<span>${escape(p.name)}${p.id===mine.id?' · You':''}<small>${escape(p.college)}</small></span></span>
            <span>${escape(p.college||'—')}</span><strong>${Number(p.score).toFixed(game==='typing'?0:2)}${game==='typing'?'<small>'+escape(p.accuracy)+'% acc.</small>':''}</strong>
          </button>`).join('');
          results.querySelectorAll('[data-player]').forEach(b=>b.onclick=()=>player(b.dataset.player));
        }
        $('note').textContent=problem;
        refreshTimer=window.setTimeout(()=>browse(true),60000);
      }catch(e){
        if(version!==view)return;
        if(!quiet)$('count').textContent='Scores unavailable';
        $('note').textContent=e.message;
      }finally{
        reading=false;
        if(version===view)$('refresh').disabled=false;
      }
    };
    $('refresh').onclick=()=>browse();
    return browse();
  }
  function bindCopy(id){
    if(!$('copy')||!validId(id))return;
    const note=$('note');
    $('copy').onclick=async()=>{
      try{
        await window.navigator.clipboard.writeText(profileURL(id));
        note.textContent='Public profile link copied.';
      }catch{
        note.innerHTML='<input aria-label="Public profile link" readonly>';
        const input=note.firstElementChild;input.value=profileURL(id);input.select();
      }
    };
  }
  async function player(id){
    if(!validId(id))return list();
    const version=start('player',id);
    $('note').textContent='Loading player…';
    try{
      const p=await call({action:'player',id});
      if(version!==view)return;
      $('note').textContent='';
      $('main').innerHTML=`<div class="lb-panel lb-card">
        ${picture(p.avatar)}<h3>${escape(p.name)}</h3>
        ${p.college?'<p>'+escape(p.college)+'</p>':''}
        <div class="lb-high">${Object.keys(skill).map(k=>{
          const r=p.stats[k];
          return '<div>'+skill[k]+'<b>'+(r?Number(r.score).toFixed(k==='typing'?0:2)+(k==='typing'?' WPM':' CPS'):'—')+'</b>'+
            (r?'Global #'+escape(r.rank)+(k==='typing'?' · '+escape(r.accuracy)+'%':''):'No score yet')+'</div>';
        }).join('')}</div>
        <p>All-time public bests · Player-reported</p>
        <button id="lb-copy" class="lb-primary">Copy profile link</button></div>`;
      bindCopy(id);
    }catch(e){
      if(version!==view)return;
      $('note').textContent=e.message;
      $('main').innerHTML='<button id="lb-retry">Try again</button>';
      $('retry').onclick=()=>player(id);
    }
  }
  function editor(message=''){
    const version=start('edit');
    const owner=read(),p=profile();
    const pending=validToken(owner.token)&&!p.public;
    let face=p.avatar;
    $('main').innerHTML=`<form class="lb-panel lb-edit" id="lb-form">
      <div class="lb-sub"><b>${p.public?'Public profile':pending?'Publication unconfirmed':'Private profile'}</b>
        ${p.public?'<button type="button" id="lb-view">View profile ↗</button>':''}</div>
      <div class="lb-contents">
        <div>
          <h3>Choose your avatar</h3>
          <div class="lb-avatars">${avatars.map((name,i)=>`<button type="button" data-face="${i}" aria-label="${name}" aria-pressed="${i===face}">${picture(i)}</button>`).join('')}</div>
        </div>
        <div class="lb-fields">
          <label>Nickname<input id="lb-name" autocomplete="off" placeholder="Choose a nickname" value="${escape(p.name)}" maxlength="22" minlength="2" required></label>
          <label>College <span>(optional)</span><input id="lb-institute" autocomplete="off" placeholder="Use the same name as friends" value="${escape(p.college)}" maxlength="50"></label>
          <p>Use a nickname and leave out personal details.</p>
        </div>
      </div>
      <div class="lb-consent">
        ${p.public?'<p>Your nickname, avatar, optional college and best scores are public.</p>':
          '<label><input type="checkbox" id="lb-consent"><span>Publish my nickname, avatar, optional college and future qualifying scores on the public leaderboards.</span></label>'}
        <p>${pending?'Your last request may have succeeded. Publish again or remove the public copy. ':''}Manage your public profile here before clearing browser data. Profiles expire after 90 days of inactivity.</p>
      </div>
      <div class="lb-actions"><button class="lb-primary" id="lb-save">${p.public?'Save changes':'Save privately'}</button>
        ${p.public?'<button type="button" id="lb-copy">Copy profile link</button>':''}
        ${p.public||pending?'<button type="button" id="lb-remove">Unpublish</button>':''}
      </div>
      <div id="lb-confirm" hidden><p>Remove your public profile and all its leaderboard scores? Your private practice history stays here.</p>
        <div class="lb-flex"><button type="button" id="lb-yes">Remove public data</button><button type="button" id="lb-no">Cancel</button></div></div>
    </form>`;
    $('note').textContent=message||problem;
    if($('view'))$('view').onclick=()=>player(owner.id);
    bindCopy(owner.id);
    const faces=host.querySelectorAll('[data-face]');
    faces.forEach(b=>b.onclick=()=>{
      face=Number(b.dataset.face);
      faces.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    });
    if($('consent')){
      const update=()=>{
        $('save').textContent=$('consent').checked?'Publish profile':'Save privately';
        $('save').disabled=pending&&!$('consent').checked;
      };
      $('consent').onchange=update;update();
    }
    const setBusy=busy=>{
      $('form').querySelectorAll('input,button').forEach(el=>el.disabled=busy);
      if(!busy&&pending&&!$('consent').checked)$('save').disabled=true;
    };
    const apply=async(remove=false)=>{
      if(writing)return;
      const recent=read();
      if(owner.id!==recent.id||owner.token!==recent.token){editor('Profile changed in another tab. Check your details.');return;}
      const data={name:$('name').value.trim().replace(/ +/g,' '),college:$('institute').value.trim().replace(/ +/g,' '),avatar:face};
      if(!remove&&(data.name.length<2||data.college.length===1)){
        $('note').textContent='Use a nickname of at least two characters and leave college blank or enter its name.';return;
      }
      const publish=p.public||$('consent')?.checked;
      if(pending&&!publish&&!remove)return;
      writing=true;
      const pendingToken=validToken(recent.token);
      try{
        setBusy(true);
        $('note').textContent='Saving…';
        if(remove){
          await call({action:'remove',token:owner.token});
          write({name:p.name,avatar:p.avatar,college:p.college});
        }else if(publish){
          const token=pendingToken?owner.token:secret();
          // Persist the control key before publishing so even a lost response is reversible.
          if(!pendingToken)write({...data,token});
          const result=await call({action:'save',token,...data});
          if(!validId(result.id))throw new Error('Could not verify your profile.');
          write({...data,token,id:result.id});
        }else write(data);
        problem='';
        if(version===view)editor(remove?'Public profile and scores removed.':publish?'Profile published. Play a new test to post a score.':'Saved in this browser only.');
      }catch(e){
        if(!pendingToken&&e.status===400){
          try{write(data);}catch{}
        }
        if(version===view){
          if(!pendingToken&&publish&&validToken(read().token))editor(e.message);
          else $('note').textContent=e.message;
        }
      }finally{
        writing=false;
        if(version===view)setBusy(false);
      }
    };
    $('form').onsubmit=e=>{e.preventDefault();apply();};
    if($('remove')){
      $('remove').onclick=()=>{$('confirm').hidden=false;$('yes').focus();};
      $('yes').onclick=()=>apply(true);
      $('no').onclick=()=>{$('confirm').hidden=true;$('remove').focus();};
    }
  }
  function close(){
    view++;
    window.clearTimeout(refreshTimer);
    if(host){
      if(/^#(?:boards|profile|player=[a-f0-9]{24})$/.test(window.location?.hash||''))route('');
      host.replaceChildren();
      host=null;
    }
  }
  function open(root,id=''){
    if(host&&host!==root)close();
    host=root;
    if(id==='me')return editor();
    if(validId(id))return player(id);
    return list();
  }
  window.ArenaBoards={open,close,profile,record};
})();
