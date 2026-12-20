'use strict';
(() => {
  // The heatmap keeps counts for each target key, never a typed passage.
  const storage = 'arena2.coachKeys';
  const byId = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const rows = [
    [...'`1234567890-=', ['Back', 2]],
    [['Tab', 1.5], ...'qwertyuiop[]', ['\\', 1.5]],
    [['Caps', 1.75], ..."asdfghjkl;'", ['Enter', 2.25]],
    [['Shift L', 2.25], ...'zxcvbnm,./', ['Shift R', 2.75]],
    [[' ', 6.5]]
  ];
  const shiftMap = {};
  [...'~!@#$%^&*()_+{}|:"<>?'].forEach((c,i) => shiftMap[c] = "`1234567890-=[]\\;',./"[i]);
  const names = { ' ': 'Space', 'Shift R':'Shift', 'Shift L':'Shift' };
  const fingerSets = [
    ['Left little finger', '`1qaz'], ['Left ring finger','2wsx'], ['Left middle finger','3edc'],
    ['Left index finger','45rtfgvb'], ['Right index finger','67yuhjnm'], ['Right middle finger','8ik,'],
    ['Right ring finger','9ol.'], ['Right little finger',"0-=p[]\\;'/"], ['Either thumb',' ']
  ];
  const palette = ['#e987ba','#ffbd88','#85e8c6','#83b3ff','#b99bff','#85e8c6','#ffbd88','#e987ba','#dfdae7'];
  const keyOf = ch => {
    if (ch === '\n' || ch === 'Enter') return 'Enter';
    if (ch === '\t' || ch === 'Tab') return 'Tab';
    if (typeof ch !== 'string' || ch.length !== 1) return '';
    return shiftMap[ch] || ch.toLowerCase();
  };
  const finger = k => k==='Tab' || k==='Shift L' ? 0 : k==='Enter'||k==='Shift R' ? 7 : fingerSets.findIndex(([,keys]) => keys.includes(k));
  const label = k => names[k] || (k.length===1 ? k.toUpperCase() : k);
  const valid = rows.flat().map(k=>typeof k==='string'?k:k[0]).filter(k=>finger(k)>=0 && !k.startsWith('Shift'));
  let counts = Object.create(null);
  let root, live, liveLabel, heat, heatBoard, focusList, legend, keyDetail, chart, history=[], dayCount=7, metric='wpm', mapMode='errors', selected=null;
  let persistTimer, lastGuide, selectedDay;
  const readStats = () => {
    try {
      const saved=JSON.parse(localStorage.getItem(storage) || '{}');
      for (const k of valid) {
        const v=saved[k];
        if(v && Number.isSafeInteger(v.n) && Number.isSafeInteger(v.bad) && v.n>=v.bad && v.bad>=0) {
          counts[k]={n:v.n,bad:v.bad,missChar:keyOf(v.missChar)===k?v.missChar:k};
        }
      }
    } catch { /* A private browser session can still use the in-memory counts. */ }
  };
  function persist() {
    clearTimeout(persistTimer); persistTimer=undefined;
    try {localStorage.setItem(storage,JSON.stringify(counts));} catch {}
  }
  const statsFor = k => counts[k] || {n:0,bad:0};
  function record(expected,typed) {
    const key=keyOf(expected);
    if(!valid.includes(key)) return;
    const v=counts[key] ||= {n:0,bad:0};
    v.n++;
    if(typed!==expected) {v.bad++; v.missChar=expected;}
    if(!persistTimer) persistTimer=setTimeout(persist,500);
  }

  // Require more evidence before ranking a key with few attempts as a weakness.
  const weight = k => statsFor(k).bad/(statsFor(k).n+4);
  const weak = () => valid.filter(k=>statsFor(k).bad>0).sort((a,b)=>weight(b)-weight(a)||statsFor(b).bad-statsFor(a).bad);
  const any = arr => arr[Math.floor(Math.random()*arr.length)];
  function smartWords(n=25, only=null) {
    n=Math.max(0,Math.min(250,Math.floor(n)));
    const pool=[...new Set([...PRACTICE.common,...PRACTICE.advanced, 'quartz','quick','quote','zebra','prize','box','extra','exact','fix','jazz','jump','quiz','voice','wave'])];
    const keys=(only?[only]:weak()).filter(k=>k.length===1).slice(0,5);
    const groups=keys.map(k=>{
      const matches=pool.filter(word=>word.includes(k));
      return {k, matches, weight:weight(k)+0.04};
    });
    const total=groups.reduce((sum,g)=>sum+g.weight,0);
    const out=[];
    for(let i=0;i<n;i++){
      let word=any(pool);
      if (groups.length && (only || i%5!==4)) {
        let t=Math.random()*total;
        const group=groups.find(g=>(t-=g.weight)<0)||groups[0];
        const k=group.k, target=statsFor(k).missChar || k;
        if(group.matches.length) {
          const recent=out.slice(-4).map(w=>w.toLowerCase());
          const fresh=group.matches.filter(w=>!recent.includes(w));
          word=any(fresh.length?fresh:group.matches).replace(k,target);
        } else if (k===' ') {
          word=any(PRACTICE.common);
        } else if (/\d/.test(target)) {
          word=String(1+Math.floor(Math.random()*99))+target;
        } else {
          word+=target;
        }
      }
      if(word===out.at(-1) && !only && !groups.length) word=any(PRACTICE.common);
      out.push(word);
    }
    return out;
  }

  function keyboard(target, interactive) {
    const refs=new Map();
    const board=el('div','tc-board');
    board.setAttribute('aria-label',interactive?'US keyboard heatmap':'US keyboard finger guide');
    if(!interactive) board.setAttribute('aria-hidden','true');
    for (const layout of rows) {
      const row=el('div','tc-keyrow');
      for(const item of layout) {
        const [k,size]=typeof item==='string'?[item,1]:item;
        const clickable=interactive&&valid.includes(k);
        const cap=el(clickable?'button':'span','tc-cap',label(k));
        cap.style.setProperty('--tc-units',size);
        if(size>1) cap.classList.add('tc-long');
        if(k==='f'||k==='j') cap.classList.add('tc-home');
        if (clickable) {
          cap.type='button';
          cap.onclick=()=>{selected=k;showKey(k);};
        } else if (interactive) cap.classList.add('tc-disabled');
        else if(finger(k)>=0) cap.style.setProperty('--tc-finger',palette[finger(k)]);
        refs.set(k,cap);
        row.append(cap);
      }
      board.append(row);
    }
    if (interactive) {
      board.setAttribute('role','group');
      board.setAttribute('aria-label','US keyboard heatmap. Use arrow keys to choose a key.');
      board.addEventListener('keydown',e=>{
        if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
        const positions=Array.from(board.children, row=>Array.from(row.querySelectorAll('button')));
        const y=positions.findIndex(line=>line.includes(e.target));
        if(y<0)return;
        const line=positions[y],x=line.indexOf(e.target);
        let next;
        if(e.key==='ArrowUp'||e.key==='ArrowDown'){
          const dest=positions[y+(e.key==='ArrowDown'?1:-1)];
          if(!dest)return;
          const offset=btn=>btn.offsetLeft+btn.offsetWidth/2;
          const distance=btn=>Math.abs(offset(btn)-offset(e.target));
          next=dest.reduce((a,b)=>distance(a)<distance(b)?a:b);
        } else if (e.key==='Home'||e.key==='End') next=line[e.key==='Home'?0:line.length-1];
        else next=line[(x+line.length+(e.key==='ArrowLeft'?-1:1))%line.length];
        e.preventDefault();
        next.click();
        next.focus();
      });
    }
    target.append(board);
    return refs;
  }
  function guide(nextChar) {
    if (!live || nextChar===lastGuide) return;
    lastGuide=nextChar;
    const k=keyOf(nextChar), fi=finger(k);
    for(const cap of live.values()) cap.classList.remove('tc-next','tc-shift');
    if(!nextChar || !live.has(k) || fi<0) {liveLabel.textContent='Rest your index fingers on F and J';return;}
    live.get(k).classList.add('tc-next');
    const shifted=!!shiftMap[nextChar] || /^[A-Z]$/.test(nextChar);
    const opposite=fi<4?'Right':'Left';
    if(shifted) live.get('Shift '+opposite[0]).classList.add('tc-shift');
    const symbol=nextChar===' '||k.length>1?label(k):nextChar;
    liveLabel.replaceChildren(el('strong','',symbol),el('span','',fingerSets[fi][0]+(shifted?' + '+opposite+' Shift':'')));
  }

  function segment(values,selectedValue,action,name) {
    const block=el('div','tc-segment');
    block.setAttribute('role','group');block.setAttribute('aria-label',name);
    for (const [value,txt] of values) {
      const b=el('button','',txt);b.type='button';
      b.setAttribute('aria-pressed',String(value===selectedValue));
      b.onclick=()=>{
        for(const btn of block.children) btn.setAttribute('aria-pressed',String(btn===b));
        action(value);
      };
      block.append(b);
    }
    return block;
  }
  const percent = (n,total) => total? Math.round(100*n/total)+'%':'—';
  function keyText(k) {
    const {n,bad}=statsFor(k);
    return n.toLocaleString()+' attempt'+(n===1?'':'s')+' · '+bad.toLocaleString()+' miss'+(bad===1?'':'es')+(n?' · '+percent(n-bad,n)+' correct':'');
  }
  function showKey(k) {
    for (const key of valid) {
      heat.get(key).setAttribute('aria-pressed',String(key===k));
      heat.get(key).tabIndex=key===(k||'a')?0:-1;
    }
    if(!k) {keyDetail.textContent='Choose a key to check accuracy and finger placement.';return;}
    const title=el('span','tc-inspect');
    title.append(el('strong','',label(k)),el('span','',fingerSets[finger(k)][0]));
    keyDetail.replaceChildren(title,el('span','',keyText(k)));
    if(k.length===1){
      const b=el('button','tc-one','Practice '+label(k));
      b.type='button';b.onclick=()=>window.arenaDrill(smartWords(20,k));
      keyDetail.append(b);
    }
  }
  function drawHeat() {
    const max=Math.max(1,...valid.map(k=>statsFor(k).n));
    const errors=mapMode==='errors';
    for (const k of valid) {
      const {n,bad}=statsFor(k), cap=heat.get(k);
      const intensity=errors?Math.min(1,bad/Math.max(1,n)*3):Math.sqrt(n/max);
      const amount=n ? Math.round(13+intensity*55) : 0;
      const color=errors?(bad?'var(--error)':'#60cdb3'):'var(--accent)';
      cap.style.setProperty('--tc-hue',color);
      cap.style.setProperty('--tc-mix',amount+'%');
      cap.classList.toggle('tc-used',n>0);
      cap.title=label(k)+' · '+keyText(k);
      cap.setAttribute('aria-label',cap.title);
    }
    legend.replaceChildren();
    for(const [c,title] of [['var(--stroke)','Unseen'],...(errors?[['#60cdb3','No misses'],['var(--error)','More errors']]:[['var(--accent)','More attempts']])]) {
      const tag=el('span','',title);
      tag.style.setProperty('--tc-tag',c);legend.append(tag);
    }
    showKey(selected);
  }

  function focusPanel() {
    focusList.replaceChildren();
    const bad=weak().filter(k=>k.length===1).slice(0,4);
    const anyData=valid.some(k=>statsFor(k).n>0);
    const head=el('h3','',bad.length?'Focus keys':'Smart practice');
    focusList.append(head);
    if(bad.length){
      for (const k of bad) {
        const row=el('button','tc-weak');
        const v=statsFor(k);
        row.append(el('strong','',label(k)),el('span','',v.bad+' miss'+(v.bad===1?'':'es')),el('b','',percent(v.n-v.bad,v.n)+' correct'));
        row.onclick=()=>{selected=k;showKey(k);};
        focusList.append(row);
      }
      focusList.append(el('p','', 'Your next drill favors keys you miss most often.'));
    } else {
      const spark=el('div','tc-sample');
      for(const c of ['A','S','D','F']) spark.append(el('span','',c));
      spark.setAttribute('aria-hidden','true');
      focusList.append(spark,el('p','',anyData?'Your word keys look good. Keep building accuracy with a mixed drill.':'Start with a mixed drill. Future drills adapt to the keys you miss.'));
    }
    const action=el('button','primary',bad.length?'Practice weak keys':'Start mixed drill');
    action.type='button';action.onclick=()=>window.arenaDrill(smartWords());
    focusList.append(action);
  }

  // Local calendar buckets keep a practice day intact across daylight-saving changes.
  function dayOf(value) {
    const d=new Date(value);
    return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();
  }
  function summary(list) {
    const n=list.length;
    const avg=field=>n?Math.round(list.reduce((a,r)=>a+r[field],0)/n):null;
    return {n, wpm:avg('wpm'),acc:avg('acc'),ms:list.reduce((a,r)=>a+(Number.isFinite(r.ms)?r.ms:0),0),best:list.reduce((v,r)=>Math.max(v,r.wpm),0)};
  }
  const fmt=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  function chartData() {
    const today=new Date();
    const days=Array.from({length:dayCount*2},(_,i)=>new Date(today.getFullYear(),today.getMonth(),today.getDate()+i-dayCount*2+1));
    const buckets=new Map(days.map(d=>[d.getTime(),[]]));
    for(const r of history) buckets.get(dayOf(r.date))?.push(r);
    const byDay=days.map(date=>({date,...summary(buckets.get(date.getTime()))}));
    return {
      current:summary(days.slice(dayCount).flatMap(d=>buckets.get(d.getTime()))),
      prev:summary(days.slice(0,dayCount).flatMap(d=>buckets.get(d.getTime()))),
      visible:byDay.slice(dayCount)
    };
  }
  function drawChart() {
    const {current,prev,visible}=chartData();
    chart.replaceChildren();
    const data=el('div','tc-figures');
    const blocks=[['Avg. WPM',current.wpm],['Accuracy',current.n?current.acc+'%':null],['Best WPM',current.n?current.best:null],['Tests',current.n],['Active days',visible.filter(day=>day.n).length+'/'+dayCount]];
    if (current.ms>0 && !history.some(r=>r.date>=visible[0].date.getTime()&&!Number.isFinite(r.ms))) {
      const secs=Math.round(current.ms/1000);
      blocks.push(['Practice',secs>=60?Math.floor(secs/60)+'m '+(secs%60)+'s':secs+'s']);
    }
    for(const [name,value] of blocks) {
      const fig=el('div','');
      fig.append(el('span','',name), el('strong','',value??'—'));data.append(fig);
    }
    chart.append(data);
    const cap=el('div','tc-head tc-metric');
    const delta=current[metric]-prev[metric];
    const change=(delta>0?'+':'')+delta+(metric==='acc'?' percentage points':' WPM');
    const comparison=current.n&&prev.n?change+' vs. previous '+dayCount+' days':fmt(visible[0].date)+' – '+fmt(visible.at(-1).date);
    cap.append(el('span','',comparison),segment([['wpm','WPM'],['acc','Accuracy']],metric,x=>{metric=x;drawChart();},'Chart value'));
    chart.append(cap);
    if(!current.n) {
      chart.append(el('p','tc-empty','Complete a test to see your daily speed and accuracy here.'));
      return;
    }
    const bars=el('div','tc-bars'), output=el('p','tc-day');
    output.setAttribute('role','status');
    const max=metric==='acc'?100:Math.max(1,...visible.map(d=>d.wpm));
    const activeDay=visible.findLastIndex(day=>day.n);
    if(selectedDay==null || !visible[selectedDay]) selectedDay=activeDay;
    function selectDay(i) {
      selectedDay=i;
      output.textContent=bars.children[i].title;
      Array.from(bars.children).forEach((b,j)=>{
        b.setAttribute('aria-pressed',String(i===j));
        b.tabIndex=i===j?0:-1;
      });
    }
    bars.setAttribute('role','group');bars.setAttribute('aria-label','Daily averages. Use left and right to select a day.');
    bars.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const next=e.key==='Home'?0:e.key==='End'?visible.length-1:selectedDay+(e.key==='ArrowLeft'?-1:1);
      if(!visible[next])return;
      selectDay(next);
      bars.children[next].focus();
    });
    const tickLabels=el('div','tc-axis');
    for (const [i,day] of visible.entries()) {
      const b=el('button','tc-bar'+(day.n?'':' tc-zero'));
      b.title=fmt(day.date)+' · '+(day.n?day.n+' test'+(day.n===1?'':'s')+' · '+day.wpm+' WPM · '+day.acc+'% accuracy':'No tests');
      b.setAttribute('aria-label',b.title);b.type='button';
      b.onclick=()=>selectDay(i);
      const bar=el('span','');
      bar.style.height=day.n?Math.max(4,day[metric]/max*100)+'%':'2px';
      b.append(bar);bars.append(b);
      if(dayCount===7 || i===0 || i===dayCount-1 || i%6===0) tickLabels.append(el('span','',dayCount===7?day.date.toLocaleDateString('en-GB',{weekday:'short'}):fmt(day.date)));
    }
    selectDay(selectedDay);
    chart.append(bars,tickLabels,output);
  }

  function open(entries=[]) {
    if(!root) init();
    if(!root) return;
    if(persistTimer) persist();
    history=entries.filter(r=>Number.isFinite(r.date)&&Number.isFinite(r.wpm)&&Number.isFinite(r.acc));
    selected=weak()[0]||null;
    selectedDay=null;
    drawHeat();focusPanel();drawChart();
  }
  function init() {
    if(root) return;
    root=byId('coach');
    if(!root) return;
    readStats();
    window.addEventListener('pagehide',()=>{if(persistTimer)persist();});
    const virtual=byId('liveKeys');
    if(virtual) {
      virtual.replaceChildren();
      live=keyboard(virtual,false);
      liveLabel=el('div','tc-finger-label','Rest your index fingers on F and J');
      virtual.append(liveLabel);
    }
    const layout=el('div','tc-layout');
    heatBoard=el('div','tc-panel tc-matrix');
    const hh=el('div','tc-head');
    hh.append(el('h3','','Key heatmap'),segment([['errors','Errors'],['n','Frequency']],mapMode,x=>{mapMode=x;drawHeat();},'Heatmap value'));
    heatBoard.append(hh);
    heat=keyboard(heatBoard,true);
    legend=el('div','tc-legend');keyDetail=el('div','tc-detail');
    keyDetail.setAttribute('role','status');
    heatBoard.append(legend,keyDetail);
    focusList=el('div','tc-panel tc-focus');
    layout.append(heatBoard,focusList);
    const charts=el('div','tc-panel tc-progress'), ch=el('div','tc-head');
    ch.append(el('h3','','Your progress'),segment([[7,'7 days'],[30,'30 days']],dayCount,x=>{dayCount=x;selectedDay=null;drawChart();},'Progress period'));
    chart=el('div','tc-body');
    charts.append(ch,chart);
    root.replaceChildren(el('h2','tc-title','Typing coach'),layout,charts);
  }
  window.ArenaCoach={init,open,record,guide,smartWords};
})();
