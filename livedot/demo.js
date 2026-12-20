'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const island = $('#island'), tip = $('#tip'), reduced = matchMedia('(prefers-reduced-motion:reduce)');
const icon = name => '<svg class="icon '+name+'" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const times = n => Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
// Native details stay readable even when scripts or animations are unavailable.
const questions = $$('#faq-list details'), faqToggle = $('#faq-toggle');
function syncFAQ(){
  const all = questions.every(row=>row.open);
  faqToggle.textContent=all?'Hide all answers':'Show all answers';
  faqToggle.setAttribute('aria-expanded',String(all));
}
faqToggle.addEventListener('click',()=>{
  const open = !questions.every(row=>row.open);
  questions.forEach(row=>row.open=open);
  syncFAQ();
});
questions.forEach(row=>row.addEventListener('toggle',syncFAQ));
$$('a[href="#faq"]').forEach(link=>link.addEventListener('click',()=>{
  if(!questions.some(row=>row.open)) questions[0].open=true;
}));
syncFAQ();
faqToggle.hidden=false;
const tunes = [
  ['Afterglow','Luna Vale',217,'afterglow.webp','none'],
  ['Polar Lights','Atlas North',194,'aurora.webp','none'],
  ['Blue Hour','Sol Rivers',241,'afterglow.webp','hue-rotate(197deg)']
];
const tips = {
  music:'Try the controls or collapse the notch. Playback is simulated.',
  shelf:'Drop a file here, then click its name to save it back. Nothing is uploaded.',
  adjust:'Adjust the width or motion, then collapse the notch to see the change.',
  mini:'Click the notch to open it again. Drop files on it to try the Shelf.'
};
let view='music', track=0, pos=81, playing=true, active=true, favorites=new Set();
let width=100, motion='smooth';
for (let n=0;n<135;n++){
  const dot=document.createElement('i'), s=Math.random()*1.6+.6;
  dot.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*79+'%;height:'+s+'px;width:'+s+'px;animation-delay:-'+Math.random()*9+'s;animation-duration:'+(2+Math.random()*5)+'s';
  $('#stars').append(dot);
}
for (const wave of $$('.wave')){
  [5,11,17,9,20,15,8,14,6].forEach((h,i)=>{
    const bar=document.createElement('i');
    bar.style.cssText='height:'+h+'px;animation-duration:'+(360+i*51)+'ms;animation-delay:-'+(77+i*213)+'ms';
    wave.append(bar);
  });
}
function sync(){
  const t=tunes[track], p=$('#progress');
  $('#past').textContent=times(pos);
  p.max=t[2]; p.value=pos;
  p.setAttribute('aria-valuetext',times(pos)+' of '+times(t[2]));
  p.style.setProperty('--ratio',pos/t[2]*100+'%');
}
function favorite(){
  $('#heart').setAttribute('aria-pressed',String(favorites.has(track)));
  $('#heart').setAttribute('aria-label',favorites.has(track)?'Unlike this sample song':'Like this sample song');
}
function change(step){
  track=(track+step+tunes.length)%tunes.length;
  const [song,artist,duration,src,filter]=tunes[track];
  $('#song').textContent=song; $('#artist').textContent=artist;
  $('#total').textContent=times(duration); pos=0;
  for(const img of $$('#art,.mini img')){img.src=src; img.style.filter=filter}
  $('#art').alt=song+' cover';
  if(!reduced.matches && motion!=='off'){
    const duration=motion==='quick'?130:340;
    $('#art').animate?.([
      {opacity:.35,transform:'translateX('+step*15+'px) rotate('+step*5+'deg) scale(.86)'},
      {opacity:1,transform:'none'}
    ],{duration,easing:'cubic-bezier(.2,.88,.22,1.18)'});
    for(const el of $$('#song,#artist')) el.animate?.([
      {opacity:.4,transform:'translateX('+step*14+'px)'},{opacity:1,transform:'none'}
    ],{duration,easing:'ease-out'});
  }
  favorite();sync();
}
function expand(isOpen){
  island.classList.toggle('compact',!isOpen);
  $('.full').hidden=!isOpen;
  $('.mini').hidden=isOpen;
  $('.mini').setAttribute('aria-expanded',String(isOpen));
  tip.textContent=tips[isOpen?view:'mini'];
}
function displayPanel(name,open=true){
  view=name;
  $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===name)));
  $$('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==name);
  expand(open);
}
function collapse(e){
  expand(false);
  if(e.detail===0) $('.mini').focus({preventScroll:true});
}
$('.close').onclick=$('.appmark').onclick=collapse;
$('.mini').onclick=e=>{expand(true);if(e.detail===0) $('.close').focus({preventScroll:true})};
$$('[data-view]').forEach(b=>b.onclick=()=>displayPanel(b.closest('.bar')&&view===b.dataset.view?'music':b.dataset.view));
$('.wall').addEventListener('click',e=>{if(!e.target.closest('#island,.dock'))expand(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('#demo').contains(document.activeElement))collapse({detail:0})});
$('#prev').onclick=()=>change(-1); $('#next').onclick=()=>change(1);
function celebrate(){
  const heart=$('#heart');
  if(reduced.matches || motion==='off' || !heart.animate)return;
  heart.querySelectorAll('.spark').forEach(dot=>dot.remove());
  for(let i=0;i<8;i++){
    const spark=document.createElement('i'),angle=i*Math.PI/4,radius=i%2===0?28:23;
    spark.className='spark';
    spark.setAttribute('aria-hidden','true');
    heart.append(spark);
    const flight=spark.animate([
      {opacity:1,transform:'translate(-50%,-50%) scale(.8)'},
      {opacity:0,transform:'translate(calc(-50% + '+Math.cos(angle)*radius+'px),calc(-50% + '+Math.sin(angle)*radius+'px)) scale(.2)'}
    ],{duration:motion==='quick'?230:470,easing:'ease-out'});
    flight.onfinish=flight.oncancel=()=>spark.remove();
  }
}
$('#heart').onclick=()=>{
  if(favorites.has(track))favorites.delete(track);
  else {favorites.add(track);celebrate()}
  favorite();
};
$('#progress').oninput=e=>{pos=+e.target.value;sync()};
$('#play').onclick=()=>{
  playing=!playing;
  island.classList.toggle('paused',!playing);
  $('#play').innerHTML=icon(playing?'pause':'play');
  $('#play').setAttribute('aria-label',playing?'Pause':'Play');
};
sync();
if(typeof IntersectionObserver==='function'){
  const visibility=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.target===island.closest('#demo')){
        active=entry.isIntersecting;
        document.body.classList.toggle('sleep',!active);
      }else if(entry.target===$('.sky')){
        document.body.classList.toggle('sky-away',!entry.isIntersecting);
      }else if(entry.isIntersecting){
        entry.target.classList.add('in-frame');
        visibility.unobserve(entry.target);
      }
    }
  });
  [$('#demo'),$('.sky'),$('#install')].forEach(el=>visibility.observe(el));
}
// Move one translucent layer at most once per frame, with no idle render loop.
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
  const sky=$('.sky'),halo=$('#starlight');
  let frame=0, x=0, y=0;
  document.addEventListener('pointermove',event=>{
    if(reduced.matches || event.pointerType==='touch' || event.pageY>900){
      sky.classList.remove('lit');return;
    }
    x=event.pageX;y=event.pageY;
    sky.classList.add('lit');
    if(!frame)frame=requestAnimationFrame(()=>{
      halo.style.transform='translate3d('+x+'px,'+y+'px,0)';
      frame=0;
    });
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>sky.classList.remove('lit'));
  reduced.addEventListener?.('change',()=>sky.classList.remove('lit'));
}
setInterval(()=>{
  if(!playing||document.hidden||!active||view!=='music'||$('.full').hidden)return;
  if(++pos>=tunes[track][2]) change(1);else sync();
},1000);
function resizeDemo(){
  const small=matchMedia('(max-width:520px)').matches;
  island.style.setProperty('--width',small?width*.88+'%':width*4.55+'px');
  island.style.setProperty('--mini',width*2.4+'px');
  $('#size').style.setProperty('--ratio',(width-80)/35*100+'%');
}
$('#size').oninput=e=>{width=+e.target.value;resizeDemo()};
$('#swap').onchange=e=>{$('.mini').style.flexDirection=e.target.checked?'row-reverse':'row'};
function setMotion(value){
  motion=value;island.dataset.motion=motion;
  $$('#motion button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent.toLowerCase()===motion)));
}
$$('#motion button').forEach(b=>b.onclick=()=>setMotion(b.textContent.toLowerCase()));
$('#reset').onclick=()=>{
  $('#size').value=width=100;resizeDemo();
  $('#swap').checked=false;$('.mini').style.flexDirection='';
  setMotion('smooth');
};
addEventListener('resize',resizeDemo);resizeDemo();
const files=[
  {name:'Sunset.webp',url:'afterglow.webp',image:true},
  {name:'Aurora.webp',url:'aurora.webp',image:true}
];
function renderShelf(){
  const strip=$('#files');strip.replaceChildren();
  if(!files.length)strip.textContent='Add a file or drop it on the notch.';
  for(const f of files){
    const card=document.createElement('div'), a=document.createElement('a'),label=document.createElement('span'),remove=document.createElement('button');
    card.className='tile';a.href=f.url;a.download=f.name;a.title='Save '+f.name;
    if(f.image){let img=new Image();img.alt='';img.src=f.url;a.append(img)}else a.innerHTML=icon('file');
    label.textContent=f.name;a.append(label);remove.innerHTML=icon('cross');
    remove.setAttribute('aria-label','Remove '+f.name);
    remove.onclick=()=>{files.splice(files.indexOf(f),1);if(f.local)URL.revokeObjectURL(f.url);renderShelf()};
    card.append(a,remove);strip.append(card);
  }
  strip.scrollLeft=0;
}
function addFiles(list){
  if(!list.length)return;
  for(const file of list){
    files.unshift({name:file.name,url:URL.createObjectURL(file),local:true});
  }
  renderShelf();displayPanel('shelf',!$('.full').hidden);
  tip.textContent='Added to this tab only. '+($('.full').hidden?'Click the notch to see the Shelf.':'Click a file to download it again.');
}
$('#add').onclick=()=>$('#pick').click();
$('#pick').onchange=e=>{addFiles(e.target.files);e.target.value=''};
for(const name of ['dragover','drop'])window.addEventListener(name,e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
$('.wall').ondragover=e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();island.classList.add('drag')}};
$('.wall').ondragleave=e=>{if(!$('.wall').contains(e.relatedTarget))island.classList.remove('drag')};
$('.wall').ondrop=e=>{e.preventDefault();island.classList.remove('drag');addFiles(e.dataTransfer.files)};
renderShelf();
function selectOS(os){
  $$('[data-os]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.os===os)));
  $$('[data-guide]').forEach(guide=>guide.hidden=guide.dataset.guide!==os);
}
selectOS(/Windows/i.test(navigator.userAgent)?'win':'mac');
$$('[data-os]').forEach(btn=>btn.onclick=()=>selectOS(btn.dataset.os));
$$('[data-platform]').forEach(link=>link.addEventListener('click',()=>{
  const os=link.dataset.platform;
  selectOS(os);
  $('#next-step span').textContent=os==='win'
    ?'Choose Extract All, then open LiveDot.cmd to build the preview.'
    :'Unzip the app, then drag LiveDot into Applications.';
  $('#next-step').hidden=false;
}));

