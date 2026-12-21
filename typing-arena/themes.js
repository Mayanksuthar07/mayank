'use strict';
(() => {
  // The studio owns selection, accent overrides and persistence. Scenery stays
  // inside its decorative layer so hiding backgrounds or entering Zen still works.
  const palettes={
    cyber:['Cyberpunk','#0b0e23','#46277a','#61ece5'],
    galaxy:['Galaxy','#0c1027','#333675','#a9c4ff'],
    samurai:['Samurai','#1b1119','#78362f','#ffb493'],
    'rainy-night':['Rainy Night','#061724','#145064','#83e2f6'],
    retro:['Retro','#160d2a','#722572','#ff99d0']
  };
  const extra=Object.keys(palettes).filter(t=>t!=='cyber');
  const $=id=>document.getElementById(id);
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const path=(d,fill)=>`<path d="${d}" fill="${fill}"/>`;
  const line=(d,color,w=1)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
  const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

  // All five landscapes share one coordinate system. Keep the subject in
  // the middle third so a portrait viewport still shows it at full height.
  function scenery(theme,preview=false){
    if(!Object.hasOwn(palettes,theme))return '';
    const prefix='ath-'+theme+(preview?'-tile-':'-sky-');
    const paint=id=>`url(#${prefix+id})`;
    let defs='',art='';
    function gradient(id,...colors){
      defs+=`<linearGradient id="${prefix+id}" x1="0" y1="0" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
      return paint(id);
    }
    function glow(x,y,w,h,c,alpha,id){
      defs+=`<radialGradient id="${prefix+id}"><stop stop-color="${c}" stop-opacity="${alpha}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
      return `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${paint(id)}"/>`;
    }
    function pattern(id,w,h,shapes){
      defs+=`<pattern id="${prefix+id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${shapes}</pattern>`;
      return paint(id);
    }
    function ridge(y,spread,stride,c){
      return path('M0 255'+repeat(1200/stride+1,i=>`L${i*stride} ${y-(i*73+i*i*11)%spread}`)+'V255Z',c);
    }
    if(theme==='cyber'){
      const panes=pattern('panes',35,27,'<path fill="#83faff" d="M2 3h9v2H2zM18 12h3v2h-3zM23 12h3v2h-3z"/><path fill="#ff69cf" d="M5 18h12v1H5zM15 22h6v1h-6z"/>');
      const buildings=repeat(28,i=>{
        const x=43*i,h=33+(i*i*23+41)%94;
        return `M${x} 204v-${h}h6v-7h20v7h11v${h}Z`;
      });
      const spire='M-27 0v-103h6v-33l6-9v-14h8v-26h3v26h7v24h14v22h9V0z';
      art=glow(600,145,440,130,'#ec4ada',.63,'city')+
        dot(612,135,56,gradient('disc','#57f4f5','#197cde'))+
        path(buildings,'#211945')+`<g opacity=".57">${path(buildings,panes)}</g>`+
        [107,300,424,767,879,1033].map((x,i)=>`<g transform="translate(${x} 202) scale(${[.75,.55,.9,.7,.97,.72][i]})">
          ${path(spire,'#100e28')+path(spire,panes)}
          ${line('M-21 -101v-34l7-9M18 -112v92M-9 -147h10',i%2?'#f958cf':'#5ff8ff',2)}
          <circle class="ath-signal" cx="-5" cy="-187" r="3" fill="#ffa6ed"/>
        </g>`).join('')+
        path('M0 197H1200V250H0Z',gradient('river','#4b287d','#131433'))+
        `<g opacity=".55">${repeat(70,i=>path(`M${i*437%1195} ${200+(i*13)%50}h${8+i*17%50}v1h-${8+i*17%50}Z`,i%3?'#75e8ed':'#fb65cc'))}</g>`+
        `<g class="ath-train">${line('M200 179H372','#62faff',2)+line('M250 183H389','#ff69d5',2)+path('M371 174h25l13 9h-38z','#ffd2f8')}</g>`+
        path('M0 182H1200V188H0ZM153 188l20 62h-14l-6-23-6 23h-14zm386 0 20 62h-14l-6-23-6 23h-14zm390 0 20 62h-14l-6-23-6 23h-14z','#0d0c20');
    }
    if(theme==='galaxy'){
      const planet=gradient('planet','#fff1d8','#dc9cdd','#7767c9','#281b5a');
      const rim=gradient('rim','#95cdff','#302b70','#181536');
      art=glow(615,114,550,136,'#8e6dfc',.46,'nebula')+
        `<g transform="rotate(-14 581 122)">${glow(581,122,470,46,'#ffaff7',.43,'cloud')}</g>`+
        repeat(preview?22:94,i=>dot((i*i*71+17*i)%1193,(i*67+19)%228,i%8===0?1.55:.82,i%2?'#ecdbff':'#9cbbff'))+
        `<g class="ath-drift"><g transform="rotate(-16 440 133)">
          <ellipse cx="440" cy="133" rx="141" ry="22" fill="none" stroke="#c5b1ef" stroke-width="9"/>
          ${dot(440,133,71,planet)}
          ${line('M299 133a141 22 0 0 0 282 0','#ffe1fa',9)}
          ${line('M284 133a156 28 0 0 0 312 0','#c8e5ff',2)}
        </g></g>`+
        dot(757,79,24,rim)+dot(804,95,6,'#abbfff')+
        glow(645,245,510,86,'#9bdfff',.6,'sunrise')+
        path('M-10 257 Q640 99 1210 257Z',rim)+
        line('M-10 257 Q640 99 1210 257','#bae5ff',2)+
        ridge(253,26,48,'#100e2d');
    }
    if(theme==='samurai'){
      const shadow='#1e1020';
      const reeds='M0 0Q-3-27-24-38Q-8-33-3-18Q-7-42 7-56Q0-37 2-15Q10-34 26-33Q14-28 4 0Z';
      art=glow(570,135,480,134,'#ff743b',.54,'dawn')+
        dot(582,126,71,gradient('sun','#ffe3a4','#ff9e5d','#db4d42'))+
        path('M0 165 132 79 230 174 371 129 435 156 515 138 607 177 753 94 821 155 946 117 1027 167 1128 72 1200 150V250H0Z','#7c383d')+
        ridge(203,52,60,'#502337')+
        path('M0 112Q113 136 251 202L460 212 786 215 977 203Q1111 150 1200 142V250H0Z','#31192b')+
        path('M344 64Q439 85 534 64L525 79H354ZM360 83H518V89H360ZM383 87H395L390 216H374ZM483 87H495L504 216H488ZM357 108H521V116H357ZM431 88H447V109H431Z',shadow)+
        line('M390 115Q441 152 490 115',shadow,3)+
        path('M405 126l-4 13 8 2zm32 9-4 14h9zm32-10-3 15h9z',shadow)+
        path('M594 119l27-13 24 12-17 3v8l12 6 9 29-12-8-4-9 1 23 17 38-26-2-5-23-9 25-25 1 18-43-3-13-17 14 13-29 16-9v-8z',shadow)+
        line('M577 174 666 139',shadow,3)+line('M624 132q19-11 42-4t28-1','#fa624f',5)+
        path('M0 252V190Q112 163 241 211T531 208Q623 188 716 211T966 209Q1081 174 1200 178V252Z',shadow)+
        repeat(20,i=>`<g transform="translate(${i<10?i*53:745+(i-10)*52} ${215+i*11%38}) scale(${.4+(i*23%59)/100})">${path(reeds,shadow)}</g>`)+
        `<g class="ath-petals">${repeat(18,i=>`<ellipse cx="${(i*71)%1187}" cy="${(i*43)%199+31}" rx="4" ry="1.8" fill="#ffac89" transform="rotate(-25 ${(i*71)%1187} ${(i*43)%199+31})"/>`)}</g>`;
    }
    if(theme==='rainy-night'){
      const drops=pattern('rain',106,83,line('M18 2 12 18M37 42 30 62M70 14 66 25M90 59 85 72M52 1 50 7M11 50 8 59','#a3f4ff',1.1));
      const apartments=repeat(23,i=>`M${i*53} 197v-${30+i*29%99}h49V197Z`);
      const windows=pattern('windows',52,39,'<path fill="#4b93ae" d="M8 2h5v7H8zM19 13h4v6h-4zM29 13h5v6h-5zM29 26h5v6h-5z"/><path fill="#eeb878" d="M36 2h5v7h-5zM18 24h5v6h-5z"/>');
      art=glow(706,143,464,138,'#3bb5c7',.58,'haze')+
        path(apartments,'#102c40')+`<g opacity=".54">${path(apartments,windows)}</g>`+
        path('M0 167H1200V250H0Z',gradient('street','#0a223d','#174661','#0c2536'))+
        line('M0 174h1200M0 215h1200','#52829d',1)+
        repeat(4,i=>{
          const x=180+i*320;
          return `<g transform="translate(${x} 0)">`+path('M0 211V81q0-18 17-18h32v4H18q-13 0-13 14v130H0zM-3 211l3-61h5l3 61Z','#061526')+
            glow(43,73,61,55,'#ffa94c',.8,'lamp'+i)+
            path('M28 66H57L82 208H-4Z','#ffcf872b')+path('M28 65H57V70H28Z','#fff1b5')+
            glow(38,225,62,22,'#ffca84',.68,'reflection'+i)+'</g>';
        })+
        path('M646 214l3-25-5-15 6-25 8-8-3-8 4-6h7l4 9-4 6 7 8 5 26-6 8 9 31h-7l-14-30-8 29Z','#091620')+
        line('M662 158v-50','#081527',2)+
        path('M614 130q44-66 95-1-15-8-27 2-19-8-38 0-17-7-30-1Z','#ffc653')+
        path('M614 130q14-23 47-28-19 9-17 29-18-7-30-1Z','#ff8842')+
        repeat(47,i=>`<ellipse cx="${i*131%1193}" cy="${178+i*61%72}" rx="${3+i*11%21}" ry="1.5" fill="none" stroke="#81d4e2" opacity=".33"/>`)+
        `<g class="ath-shower">${path('M0 -83H1200V250H0Z',drops)}</g>`;
    }
    if(theme==='retro'){
      const sun=gradient('sun','#ffe991','#ff914c','#f5268d');
      const mask=repeat(8,i=>`M0 ${112+i*9}h1200v${i*.8+1}H0Z`);
      defs+=`<clipPath id="${prefix}disc"><circle cx="600" cy="124" r="85"/></clipPath>`;
      art=glow(600,130,375,137,'#ff497b',.67,'glow')+dot(600,124,85,sun)+
        `<g clip-path="${paint('disc')}">${path(mask,'#8c2969')}</g>`+
        path('M0 91 124 117 214 80 306 141 387 114 515 181 710 180 787 130 862 162 939 106 1092 135 1200 66V250H0Z','#3e216b')+
        line('M0 91 124 117 214 80 306 141 387 114 515 181 710 180 787 130 862 162 939 106 1092 135 1200 66','#ff83cd',2)+
        path('M0 131 122 158 262 119 437 174 543 192 671 192 869 149 908 161 1060 84 1200 149V250H0Z','#22113f')+
        line('M0 131 122 158 262 119 437 174 543 192 671 192 869 149 908 161 1060 84 1200 149M122 158 262 174 262 119 311 174M908 161 1060 121 1060 84 1106 173','#a06dff',2)+
        path('M0 177H1200V250H0Z',gradient('grid','#61215e','#1b1038'))+
        line(repeat(29,i=>`M${(i-14)*16+600} 177L${(i-14)*83+600} 250`),'#bf5ceb',1.5)+
        line([177,181,188,199,215,237].map(y=>`M0 ${y}h1200`).join(''),'#ed71c8',1.5)+
        `<g class="ath-road">${line('M0 183h1200','#69fefe',2)}</g>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${preview?'218 0 764 250':'0 0 1200 250'}" preserveAspectRatio="xMidYMax slice" focusable="false" aria-hidden="true"><defs>${defs}</defs>${art}</svg>`;
  }

  function sync(key){
    document.body.dataset.theme=key==='lake'?'default':key==='cyber'?'cyberpunk':key;
    const picker=$('arena-themes');
    if(!picker)return;
    const select=$('studio-theme'),accent=$('studio-accent');
    const bonus=document.body.dataset.bonusTheme;
    const name=bonus==='honey'?'Honey dusk':bonus==='aurora'?'Emerald Aurora':'';
    let option=$('ath-club-option');
    if(name&&!option){
      option=document.createElement('option');
      option.id='ath-club-option';
      option.value='club';
      option.disabled=true;
      select.append(option);
    }
    if(name){
      option.textContent=name;
      select.value='club';
      accent.value=bonus==='honey'?'#ffd071':'#7debc8';
    }else if(option){
      option.remove();
      select.value=key;
      accent.value=document.body.style.getPropertyValue('--accent');
    }
    accent.disabled=Boolean(name);
    for(const button of document.querySelectorAll('#arena-themes button, #studio .studio-swatches button')){
      const theme=button.dataset.sceneKey||button.dataset.studioPick;
      button.setAttribute('aria-pressed',String(!name&&theme===key));
    }
  }
  function init(){
    const swatches=document.querySelector('#studio .studio-swatches');
    if(!swatches||$('arena-themes'))return;
    const picker=document.createElement('div');
    picker.id='arena-themes';
    picker.setAttribute('role','group');
    picker.setAttribute('aria-label','Illustrated themes');
    swatches.before(picker);
    for(const key of ['lake',...Object.keys(palettes)]){
      const button=swatches.querySelector(`[data-studio-pick="${key}"]`)||document.createElement('button');
      const [name,deep,hue,accent]=palettes[key]||['Moon lake','#0e0e20','#4e4888','#bca6ff'];
      button.type='button';
      button.dataset.sceneKey=key;
      button.setAttribute('aria-label',name);
      button.title=name;
      button.style.cssText=`--sw-deep:${deep};--sw-hue:${hue};--sw-accent:${accent}`;
      button.innerHTML=`<span class="ath-preview" aria-hidden="true">${scenery(key,true)}</span><span>${name}</span>`;
      button.onclick=()=>window.ArenaStudio.choose(key);
      picker.append(button);
    }
    const refresh=()=>sync(document.body.dataset.studio||'lake');
    window.addEventListener('arena:bonus-theme',refresh);
    refresh();
  }
  window.arenaTheme=name=>{
    const key=name==='default'?'lake':name==='cyberpunk'?'cyber':name;
    window.ArenaStudio?.choose(key,false);
  };
  window.ArenaThemes={init,sync,palettes,extra,scenery};
})();
