/* Shared behaviour for every page. Each block only runs when its section is on the page. */
document.body.classList.remove('no-js');
{
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Specialities filter ---------- */
const tabs=$('tabs'),grid=$('grid');
if(tabs)tabs.addEventListener('click',e=>{
  const b=e.target.closest('.tab');if(!b)return;
  tabs.querySelectorAll('.tab').forEach(t=>t.setAttribute('aria-pressed',t===b));
  grid.querySelectorAll('.spec').forEach(c=>c.hidden=b.dataset.c!=='All'&&c.dataset.c!==b.dataset.c);
});
/* ---------- Alternating card colours ----------
   In each .alt-tint grid the visible cards alternate white and rust like a
   checkerboard, so no two neighbouring cards share a colour, at any screen width. */
const tintGrids=[...document.querySelectorAll('.alt-tint')];
const tint=()=>tintGrids.forEach(g=>{
  const cols=getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length||1;
  [...g.querySelectorAll('.spec')].filter(c=>!c.hidden).forEach((c,i)=>c.classList.toggle('tint-b',(Math.floor(i/cols)+i%cols)%2===1));
});
if(tintGrids.length){tint();addEventListener('resize',tint);if(tabs)tabs.addEventListener('click',()=>requestAnimationFrame(tint))}
// links such as doctors.html?dept=Cardiology open with that department chosen
if(tabs){const want=new URLSearchParams(location.search).get('dept'),b=want&&[...tabs.querySelectorAll('.tab')].find(t=>t.dataset.c===want);if(b)b.click()}

/* ---------- Areas ---------- */
if($('map')){
const map=$('map'),hint=map.querySelector('.lm-hint');
const setMap=open=>{map.classList.toggle('open',open);map.setAttribute('aria-expanded',open)};
const tilt=(x,y)=>{map.style.setProperty('--ry',x*8+'deg');map.style.setProperty('--rx',-y*8+'deg')};
setMap(false);
if(matchMedia('(hover:none)').matches)hint.textContent='Tap to expand';
map.addEventListener('click',()=>setMap(!map.classList.contains('open')));
map.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const r=map.getBoundingClientRect(),c=v=>Math.max(-1,Math.min(1,v));
  tilt(c((e.clientX-r.left)/r.width*2-1),c((e.clientY-r.top)/r.height*2-1));
});
map.addEventListener('pointerleave',()=>tilt(0,0));
}

/* ---------- Mobile menu ---------- */
const toggle=document.querySelector('.toggle'),menu=$('menu');
const setMenu=open=>{
  toggle.setAttribute('aria-expanded',open);toggle.setAttribute('aria-label',open?'Close menu':'Open menu');
  menu.classList.toggle('open',open);menu.setAttribute('aria-hidden',!open);
  document.body.style.overflow=open?'hidden':'';
  document.querySelectorAll('main,body>footer').forEach(el=>el.inert=open); // keep the keyboard inside the open menu
  if(open)menu.querySelector('a').focus();
};
toggle.addEventListener('click',()=>setMenu(toggle.getAttribute('aria-expanded')!=='true'));
menu.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('open')){setMenu(false);toggle.focus()}});
addEventListener('resize',()=>{if(innerWidth>1270&&menu.classList.contains('open'))setMenu(false)});

/* ---------- Scroll reveal and counters ---------- */
const count=el=>{const n=+el.dataset.n,t0=performance.now();
  const step=t=>{const p=Math.min(1,(t-t0)/1200),e=1-(1-p)**4;el.textContent=Math.round(n*e);if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)};
const io=new IntersectionObserver(es=>es.forEach(en=>{
  if(!en.isIntersecting)return;
  en.target.classList.add('in');
  en.target.querySelectorAll('[data-n]').forEach(b=>{if(!reduce)count(b)});
  io.unobserve(en.target);
}),{threshold:.12});
document.querySelectorAll('.rv').forEach((el,i)=>{el.style.transitionDelay=(el.parentElement.querySelectorAll(':scope>.rv').length>1?([...el.parentElement.children].indexOf(el)%4)*80:0)+'ms';io.observe(el)});

/* ---------- Tagline reveal: one word at a time (B11) ---------- */
const tag=$('tagline');
if(tag){
tag.innerHTML=tag.innerHTML.split(/(<br>)/).map(part=>part==='<br>'?part:part.split(/(\s+)/).map(t=>t.trim()?`<span class="w">${t}</span>`:t).join('')).join('');
const words=[...tag.querySelectorAll('.w')];
if(reduce){words.forEach(w=>w.classList.add('on'))}
else{
  let lit=0,ticking=false;
  const update=()=>{
    ticking=false;
    const line=innerHeight*0.62;
    while(lit<words.length&&words[lit].getBoundingClientRect().top<line-(lit%6)*4){words[lit].classList.add('on');lit++}
    if(lit>=words.length)removeEventListener('scroll',onScroll);
  };
  const onScroll=()=>{if(!ticking){ticking=true;requestAnimationFrame(update)}};
  addEventListener('scroll',onScroll,{passive:true});update();
}

}

/* ---------- Patient stories: moves on every 10 seconds, pauses while off screen ---------- */
document.querySelectorAll('.testi').forEach(band=>{
  const DURATION=10000, box=band.querySelector('.ts-carousel'), panels=[...band.querySelectorAll('.ts-panel')], tabs=[...band.querySelectorAll('.ts-tabs button')], n=tabs.length;
  let slide=0,held=false,visible=false,elapsed=0,start=0,timer=0,bar=null;
  const pause=()=>{if(timer){clearTimeout(timer);timer=0;elapsed+=performance.now()-start}if(bar)bar.style.animationPlayState='paused'};
  const play=()=>{if(timer||reduce||held)return;start=performance.now();timer=setTimeout(()=>select((slide+1)%n),Math.max(0,DURATION-elapsed));bar.style.animationPlayState='running'};
  function select(i,focus){
    clearTimeout(timer);timer=0;elapsed=0;slide=i;
    panels.forEach((p,k)=>p.classList.toggle('is-on',k===i));
    tabs.forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1});
    if(bar)bar.remove();
    bar=document.createElement('span');bar.className='ts-progress';if(reduce||held){bar.style.animation='none';bar.style.width='100%'}
    tabs[i].appendChild(bar);
    if(focus)tabs[i].focus();
    visible&&!held?play():pause();
  }
  tabs.forEach((t,i)=>{
    t.addEventListener('click',()=>select(i));
    t.addEventListener('keydown',e=>{const to={ArrowLeft:(slide+n-1)%n,ArrowRight:(slide+1)%n,Home:0,End:n-1}[e.key];if(to!==undefined){e.preventDefault();select(to,true)}});
  });
  if(!reduce){
    const b=document.createElement('button');b.type='button';b.className='ts-pause';
    const show=()=>{b.setAttribute('aria-label',held?'Play stories':'Pause stories');b.innerHTML=`<i class="ph ph-${held?'play':'pause'}" aria-hidden="true"></i>`};
    b.addEventListener('click',()=>{held=!held;show();if(held)pause();else select(slide)});
    show();box.appendChild(b);
  }
  select(0);
  new IntersectionObserver(([en])=>{visible=en.isIntersecting;visible&&!held?play():pause()},{threshold:.5}).observe(box);
});

/* ---------- Palette chooser ---------- */
document.body.insertAdjacentHTML('beforeend',`<button class="btn btn-primary button-sm pal-fab" type="button" aria-expanded="false" aria-controls="pal" aria-label="Palette"><i class="ph ph-palette" aria-hidden="true"></i><span class="pal-word">Palette</span></button>
<aside class="pal card" id="pal" aria-label="Colour palette">
  <div class="pal-head">
    <h2 class="title-2">Colour palette</h2>
    <button class="btn btn-quiet pal-x" type="button" aria-label="Close palette"><i class="ph ph-x" aria-hidden="true"></i></button>
  </div>
  <div id="pal-fields"></div>
  <h3 class="title-4">Presets</h3>
  <div class="presets" id="presets"></div>
  <h3 class="title-4">Font</h3>
  <div class="fonts" id="fonts" role="group" aria-label="Font"></div>
  <h3 class="title-4">Regions</h3>
  <p class="caption-5 mute" style="margin-bottom:8px">Switch on, then click anything on the page. Click a selected region again to cycle its colour.</p>
  <button class="btn btn-quiet button-sm rg-toggle" type="button" id="rg-toggle" aria-pressed="false"><i class="ph ph-cursor-click" aria-hidden="true"></i>Select on page</button>
  <label class="title-5" for="rg-select" style="display:block;margin-top:12px">Or choose from the list</label>
  <select id="rg-select" class="body-6"></select>
  <div id="rg-editor"></div>
  <h3 class="title-4">Readability</h3>
  <ul class="checks caption-2" id="checks"></ul>
  <div class="pal-actions">
    <button class="btn btn-quiet button-sm" type="button" id="pal-copy"><i class="ph ph-copy" aria-hidden="true"></i>Copy CSS</button>
    <button class="btn btn-quiet button-sm" type="button" id="pal-reset"><i class="ph ph-arrow-counter-clockwise" aria-hidden="true"></i>Reset</button>
  </div>
  <p class="caption-5 mute" id="pal-msg" role="status" style="margin-top:8px;min-height:16px"></p>
</aside>`);
{
const KEY='thira-palette', root=document.documentElement;
const DEF={c1:'#8A2E0F',c2:'#E8956B',c3:'#F6EADF'}; // Ember. Keep the same as --c1, --c2, --c3 in site.css
const PRESETS=[
  ['Forest','#173F35','#8BA888','#E9E5D6'],['Harbour','#0F3B5F','#6FA3C7','#E6EEF3'],['Ember','#8A2E0F','#E8956B','#F6EADF'],
  ['Plum','#4A1D3F','#C08BB0','#F3E9EF'],['Clay','#5B3A29','#C9A27E','#F2EBE1'],['Lagoon','#0E4D4A','#5FB3A8','#E4F1EE']
];
const NAMES={c1:'Main colour',c2:'Second colour',c3:'Third colour'};
let pal={...DEF};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.c1)pal={...DEF,...s}}catch(e){}

const fields=$('pal-fields');
fields.innerHTML=Object.keys(NAMES).map(k=>`<div class="pal-row">
  <label class="title-5" for="hex-${k}">${NAMES[k]}</label>
  <input type="color" id="pick-${k}" aria-label="${NAMES[k]} picker">
  <input type="text" id="hex-${k}" maxlength="7" spellcheck="false" autocomplete="off" aria-describedby="err-${k}">
  <span class="err caption-5" id="err-${k}"></span></div>`).join('');
$('presets').innerHTML=PRESETS.map(p=>`<button class="preset caption-4" type="button" data-p="${p.slice(1).join(',')}" aria-pressed="false"><span class="sw" aria-hidden="true"><i style="background:${p[1]}"></i><i style="background:${p[2]}"></i><i style="background:${p[3]}"></i></span>${p[0]}</button>`).join('');

const hex2rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,p)=>a.map((v,i)=>v*p+b[i]*(1-p));
const lum=c=>{const l=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*l[0]+.7152*l[1]+.0722*l[2]};
const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const W=[255,255,255],K=[0,0,0],G=[119,119,119];

function checks(){
  const c1=hex2rgb(pal.c1),c3=hex2rgb(pal.c3),bg=W,ink=mix(c1,K,.55),mute=mix(c1,G,.55);
  const rows=[['Button text',ratio(c3,c1)],['Body text on page',ratio(ink,bg)],['Secondary text',ratio(mute,bg)],['Main colour on cards',ratio(c1,W)]];
  $('checks').innerHTML=rows.map(([n,r])=>`<li><span>${n}</span><b class="${r<4.5?'bad':''}">${r.toFixed(1)}:1 ${r<4.5?'· too low':'· passes'}</b></li>`).join('');
}
function apply(save=true){
  Object.entries(pal).forEach(([k,v])=>{root.style.setProperty('--'+k,v);$('pick-'+k).value=v.toLowerCase();
    const h=$('hex-'+k);if(document.activeElement!==h)h.value=v.toUpperCase();h.removeAttribute('aria-invalid');$('err-'+k).textContent=''});
  document.querySelector('meta[name="theme-color"]').content=pal.c1;
  const cur=[pal.c1,pal.c2,pal.c3].join(',').toUpperCase();
  document.querySelectorAll('.preset').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p.toUpperCase()===cur));
  checks();
  if(typeof renderRegions==='function')renderRegions(save);
  if(save)try{localStorage.setItem(KEY,JSON.stringify(pal))}catch(e){}
}
Object.keys(NAMES).forEach(k=>{
  $('pick-'+k).addEventListener('input',e=>{pal[k]=e.target.value.toUpperCase();apply()});
  $('hex-'+k).addEventListener('input',e=>{
    let v=e.target.value.trim();if(v&&v[0]!=='#')v='#'+v;
    if(/^#[0-9a-f]{6}$/i.test(v)){pal[k]=v.toUpperCase();apply()}
    else{e.target.setAttribute('aria-invalid','true');$('err-'+k).textContent=v.length>=7?'Use a 6 digit hex code, like #8A2E0F.':''}
  });
  $('hex-'+k).addEventListener('blur',e=>{e.target.value=pal[k];e.target.removeAttribute('aria-invalid');$('err-'+k).textContent=''});
});
$('presets').addEventListener('click',e=>{const b=e.target.closest('.preset');if(!b)return;const [c1,c2,c3]=b.dataset.p.split(',');pal={c1,c2,c3};apply();$('pal-msg').textContent=b.textContent.trim()+' palette applied.'});
$('pal-reset').addEventListener('click',()=>{pal={...DEF};regions={};setFont('Geist');apply();$('pal-msg').textContent='Palette, font and regions reset.'});

/* ---------- Font toggle (B1 approved typefaces, one per site) ---------- */
const FONTS=['Geist','Manrope','Poppins'];
let font='Geist';try{font=localStorage.getItem('thira-font')||'Geist'}catch(e){}
if(!FONTS.includes(font))font='Geist';
$('fonts').innerHTML=FONTS.map(n=>`<button class="font-btn title-4" type="button" data-f="${n}" style="font-family:'${n}',system-ui,sans-serif">${n}</button>`).join('');
const loaded=new Set(['Geist']);
function loadFont(n){if(loaded.has(n))return;loaded.add(n);const l=document.createElement('link');l.rel='stylesheet';l.href=`https://fonts.googleapis.com/css2?family=${n}:wght@300;400;500;600;700&display=swap`;document.head.appendChild(l)}
FONTS.forEach(loadFont);
function setFont(n){font=n;root.style.setProperty('--font',n);
  document.querySelectorAll('.font-btn').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===n));
  try{localStorage.setItem('thira-font',n)}catch(e){}}
$('fonts').addEventListener('click',e=>{const b=e.target.closest('.font-btn');if(!b)return;setFont(b.dataset.f);$('pal-msg').textContent=b.dataset.f+' applied to the whole site.'});
setFont(font);

/* ---------- Region picker ---------- */
const RKEY='thira-regions';
// [id, name, selector, kind]. Kinds: surface (section), card, button, text, fill, stroke, var (site wide text)
const REGIONS=[
  ['bodyText','All body text (site wide)','','var-ink'],
  ['mutedText','All secondary text (site wide)','','var-mute'],
  ['nav','Navigation bar','.nav-pill','surface'],
  ['hero','Hero section','.hero','surface'],
  ['pageHero','Page heading section','.page-hero','surface'],
  ['pageTitle','Page heading','.page-hero h1','text'],
  ['heroTitle','Hero heading','.hero h1','text'],
  ['heroSub','Hero subheading','.hero .sub','text'],
  ['buttons','Primary buttons','.btn-primary:not(.pal-fab)','button'],
  ['tabs','Active filter tab','.tab[aria-pressed="true"]','button'],
  ['why','Problem section','#why','surface'],
  ['care','Benefits section','#care','surface'],
  ['tagline','Tagline section','.tagline','surface'],
  ['taglineText','Tagline text','#tagline','text'],
  ['spec','Specialities section','#specialities','surface'],
  ['packages','Health packages section','#packages','surface'],
  ['compare','Package comparison section','#compare','surface'],
  ['ctaBand','Closing call to action','.cta-band','card'],
  ['events','Events section','#events','surface'],
  ['storyBand','Patient story band','.testi','surface'],
  ['stories','Patient stories section','#stories','surface'],
  ['doctors','Doctors timeline','.dt-stage','surface'],
  ['gallery','Gallery section','#gallery','surface'],
  ['areas','Areas section','#areas','surface'],
  ['insurance','Insurance section','#insurance','surface'],
  ['faq','FAQ section','#faq','surface'],
  ['book','Booking section','#book','surface'],
  ['footer','Footer','footer','surface'],
  ['social','Social icons','.social a','button'],
  ['cards','Content cards','main .card:not(.stat):not(.sosbox):not(#form):not(#home-form):not(.cta-band)','card'],
  ['stats','Stat cards','.stat','card'],
  ['statNums','Stat numbers','.stat b','text'],
  ['form','Booking form','#form, #home-form','card'],
  ['sos','Emergency box','.sosbox','card'],
  ['icons','Icon tiles','.icon-tile','button'],
  ['headings','Section headings','main h2.heading-2:not(#tagline)','text'],
  ['cardTitles','Card titles','main h3','text'],
  ['paras','Paragraph text','main p.body-3:not(.sub), main p.body-6, main li.body-6, main ul.body-6 li, main blockquote','text'],
  ['labels','Section labels','.eyebrow','text'],
  ['heroCard','Hero details card','.ap-card','card'],
  ['mapCard','Map card','.lm-card','card'],
  ['mapPin','Map pin','.lm-pin path','fill']
];
const RG=Object.fromEntries(REGIONS.map(r=>[r[0],{id:r[0],name:r[1],sel:r[2],kind:r[3]}]));
const PROPS={surface:['bg','text'],card:['bg','text'],button:['bg','text'],text:['text'],fill:['fill'],stroke:['stroke'],'var-ink':['text'],'var-mute':['text']};
const PNAME={bg:'Background',text:'Text colour',fill:'Fill',stroke:'Line colour'};
const OPTS=['c1','c2','c3','white','dark'];
const ONAME={c1:'Main',c2:'Second',c3:'Third',white:'White',dark:'Dark'};
const ocss=k=>({c1:'var(--c1)',c2:'var(--c2)',c3:'var(--c3)',white:'#FFFFFF',dark:'var(--ink-0)'})[k];
const ohex=k=>k==='white'?'#FFFFFF':k==='dark'?'#'+mix(hex2rgb(pal.c1),K,.55).map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''):pal[k];
let regions={};try{regions=JSON.parse(localStorage.getItem(RKEY))||{}}catch(e){}
const style=document.createElement('style');style.id='region-styles';document.head.appendChild(style);

const autoText=bg=>['dark','white','c3'].map(k=>[k,ratio(hex2rgb(ohex(k)),hex2rgb(ohex(bg)))]).sort((a,b)=>b[1]-a[1])[0][0];
function regionCSS(){
  let css='';
  for(const r of REGIONS.map(x=>RG[x[0]])){
    const o=regions[r.id];if(!o)continue;
    if(r.kind==='var-ink'&&o.text){css+=`:root{--ink-0:${ocss(o.text)}}\n`;continue}
    if(r.kind==='var-mute'&&o.text){css+=`:root{--mute-0:${ocss(o.text)}}\n`;continue}
    if(r.kind==='fill'&&o.fill){css+=`${r.sel}{fill:${ocss(o.fill)}!important}\n`;continue}
    if(r.kind==='stroke'&&o.stroke){css+=`${r.sel}{stroke:${ocss(o.stroke)}!important}\n`;continue}
    if(r.kind==='text'&&o.text){const c=ocss(o.text);css+=`${r.sel}{color:${c}!important;-webkit-text-fill-color:${c}!important;background:none!important}\n`;continue}
    if(['surface','card','button'].includes(r.kind)){
      const tk=o.text||(o.bg?autoText(o.bg):null);if(!o.bg&&!tk)continue;
      const bg=o.bg?ocss(o.bg):null,tc=tk?ocss(tk):null;
      let d='';
      if(bg)d+=r.kind==='surface'&&r.id==='nav'?`background:color-mix(in srgb,${bg} 90%,transparent)!important;`:`background:${bg}!important;`;
      if(bg&&r.kind!=='surface')d+=`border-color:${bg}!important;`;
      if(tc)d+=`--ink:${tc}!important;--mute:color-mix(in srgb,${tc} 78%,${bg||'var(--bg)'})!important;--accent:${tc}!important;color:${tc}!important;`;
      css+=`${r.sel}{${d}}\n`;
      if(r.kind==='button'&&bg)css+=`${r.sel}:hover{filter:brightness(1.1)}\n`;
      if(r.kind==='surface'&&tc)css+=`${r.sel} .card{--ink:var(--ink-0);--mute:var(--mute-0);--accent:var(--c1);color:var(--ink-0)}\n`;
    }
  }
  return css;
}
function renderRegions(save=true){
  style.textContent=regionCSS();
  if(save)try{localStorage.setItem(RKEY,JSON.stringify(regions))}catch(e){}
  renderEditor();
}

// panel editor
const rgSel=$('rg-select');
rgSel.innerHTML='<option value="">Choose a region</option>'+REGIONS.filter(r=>!r[2]||document.querySelector(r[2])).map(r=>`<option value="${r[0]}">${r[1]}</option>`).join('');
let current=null;
function renderEditor(){
  const ed=$('rg-editor');
  if(!current){ed.innerHTML=Object.keys(regions).length?`<div class="rg-actions"><button class="btn btn-quiet button-sm" type="button" data-act="clearall">Clear all regions</button></div>`:'';return}
  const r=RG[current],o=regions[current]||{},count=r.sel?document.querySelectorAll(r.sel).length:0;
  ed.innerHTML=`<p class="rg-name body-4">${r.name}${count>1?` <span class="caption-5 mute">· ${count} items</span>`:''}</p>`+
    PROPS[r.kind].map(p=>{
      const auto=p==='text'&&['surface','card','button'].includes(r.kind)&&o.bg&&!o.text;
      return `<div class="rg-prop"><span class="caption-4 mute">${PNAME[p]}${auto?' · auto':''}</span><div class="chips-row">
      <button class="cchip def caption-4" type="button" data-p="${p}" data-v="" aria-pressed="${!o[p]}">${p==='text'&&r.kind!=='text'&&!r.kind.startsWith('var')?'Auto':'Default'}</button>
      ${OPTS.map(k=>`<button class="cchip" type="button" data-p="${p}" data-v="${k}" style="background:${ocss(k)}" aria-label="${PNAME[p]}: ${ONAME[k]}" title="${ONAME[k]}" aria-pressed="${o[p]===k}"></button>`).join('')}
      </div></div>`}).join('')+
    `<div class="rg-actions"><button class="btn btn-quiet button-sm" type="button" data-act="clear">Clear region</button><button class="btn btn-quiet button-sm" type="button" data-act="clearall">Clear all</button></div>`;
}
$('rg-editor').addEventListener('click',e=>{
  const c=e.target.closest('.cchip'),a=e.target.closest('[data-act]');
  if(c&&current){const o=regions[current]||(regions[current]={});if(c.dataset.v)o[c.dataset.p]=c.dataset.v;else delete o[c.dataset.p];if(!Object.keys(o).length)delete regions[current];renderRegions();drawSel()}
  if(a&&a.dataset.act==='clear'){delete regions[current];renderRegions();$('pal-msg').textContent=RG[current].name+' cleared.'}
  if(a&&a.dataset.act==='clearall'){regions={};renderRegions();$('pal-msg').textContent='All region colours cleared.'}
});
function select(id){current=id||null;rgSel.value=current||'';renderEditor();drawSel()}
rgSel.addEventListener('change',()=>select(rgSel.value));

// highlight boxes
const boxPool=[];
const box=i=>boxPool[i]||(boxPool[i]=Object.assign(document.createElement('div'),{className:'rg-box',innerHTML:'<b class="caption-4"></b>'}),document.body.appendChild(boxPool[i]),boxPool[i]);
const hoverBox=Object.assign(document.createElement('div'),{className:'rg-box',innerHTML:'<b class="caption-4"></b>'});document.body.appendChild(hoverBox);
const place=(b,el,label)=>{const r=el.getBoundingClientRect();Object.assign(b.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});b.firstChild.textContent=label;b.firstChild.style.display=label?'':'none';b.classList.add('show')};
function drawSel(){
  boxPool.forEach(b=>b.classList.remove('show'));
  if(!current||!picking)return;
  const r=RG[current];if(!r.sel)return;
  [...document.querySelectorAll(r.sel)].slice(0,40).forEach((el,i)=>{const b=box(i);b.classList.add('sel');place(b,el,i===0?r.name:'')});
}
let picking=false,hoverEl=null,raf=0;
const findRegion=el=>{
  for(let n=el;n&&n!==document.body;n=n.parentElement||n.parentNode){
    if(n.closest&&n.closest('.pal,.pal-fab,.rg-box'))return null;
    for(const r of REGIONS){const g=RG[r[0]];if(g.sel&&n.matches&&n.matches(g.sel))return [g,n]}
  }return null};
document.addEventListener('pointermove',e=>{if(!picking)return;hoverEl=e.target;if(!raf)raf=requestAnimationFrame(()=>{raf=0;const f=hoverEl&&findRegion(hoverEl);
  if(f&&f[0].id!==current)place(hoverBox,f[1],f[0].name);else hoverBox.classList.remove('show')})},{passive:true});
document.addEventListener('click',e=>{
  if(!picking)return;const f=findRegion(e.target);if(!f)return;
  e.preventDefault();e.stopPropagation();
  const [r]=f;
  if(current===r.id){ // cycle the main property through the palette
    const p=PROPS[r.kind][0],o=regions[r.id]||(regions[r.id]={}),seq=['',...OPTS],nx=seq[(seq.indexOf(o[p]||'')+1)%seq.length];
    if(nx)o[p]=nx;else delete o[p];if(!Object.keys(o).length)delete regions[r.id];
    renderRegions();$('pal-msg').textContent=`${r.name}: ${PNAME[p].toLowerCase()} set to ${nx?ONAME[nx]:'default'}.`;
  }else{select(r.id);$('pal-msg').textContent=r.name+' selected. Click it again to cycle colours.'}
  hoverBox.classList.remove('show');drawSel();
},true);
const redraw=()=>{if(picking&&!raf)raf=requestAnimationFrame(()=>{raf=0;drawSel();hoverBox.classList.remove('show')})};
addEventListener('scroll',redraw,{passive:true});addEventListener('resize',redraw);
function setPicking(on){picking=on;$('rg-toggle').setAttribute('aria-pressed',on);document.body.classList.toggle('rg-on',on);
  $('rg-toggle').lastChild.textContent=on?'Selecting · click to stop':'Select on page';if(!on)hoverBox.classList.remove('show');drawSel()}
$('rg-toggle').addEventListener('click',()=>setPicking(!picking));

$('pal-copy').addEventListener('click',async()=>{
  const css=`:root{--c1:${pal.c1}; --c2:${pal.c2}; --c3:${pal.c3}; --font:${font};}\n`+regionCSS();
  try{await navigator.clipboard.writeText(css);$('pal-msg').textContent='Copied the palette, font and region CSS to the clipboard.'}
  catch(e){$('pal-msg').textContent='Copy failed. Select this and copy it: '+css}
});
const fab=document.querySelector('.pal-fab'),panel=$('pal');
// design tool: shown on this computer only, or on any address ending in ?palette
if(!/^(localhost|127\.0\.0\.1|)$/.test(location.hostname)&&!new URLSearchParams(location.search).has('palette'))fab.style.display='none';
const setPal=open=>{panel.classList.toggle('open',open);fab.setAttribute('aria-expanded',open);if(open)$('pick-c1').focus()};
fab.addEventListener('click',()=>{const o=!panel.classList.contains('open');setPal(o);if(!o)setPicking(false)});
panel.querySelector('.pal-x').addEventListener('click',()=>{setPal(false);setPicking(false);fab.focus()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('open')){if(picking){setPicking(false);return}setPal(false);fab.focus()}});
apply(false);
}

/* ---------- Request forms: Book an appointment and Home consultation ---------- */
// where requests go; WHATSAPP is the country code and number, digits only
const WHATSAPP='919633923302',REQUEST_EMAIL='pro@bbmhospital.com';
// the button pressed decides: WhatsApp or the visitor's email app opens with the request written out
const sendRequest=(e,topic,lines,status)=>{
  const body=lines.filter(Boolean).join('\n'),say=status.querySelector('span'),call='call the front desk on <a href="tel:+919072647609">90726 47609</a>.';
  if(e.submitter&&e.submitter.value==='email'){
    location.href='mailto:'+REQUEST_EMAIL+'?subject='+encodeURIComponent(topic)+'&body='+encodeURIComponent(body);
    say.innerHTML='Your email app should open with your request ready. Press send there to reach us. If nothing opened, email <a href="mailto:'+REQUEST_EMAIL+'">'+REQUEST_EMAIL+'</a> or '+call;
  }else{
    const link='https://wa.me/'+WHATSAPP+'?text='+encodeURIComponent('*'+topic+'*\n'+body);
    window.open(link,'_blank','noopener');
    say.innerHTML='WhatsApp should open with your request ready. Press send there to reach us. If nothing opened, <a target="_blank" rel="noopener">open WhatsApp</a> or '+call;
    say.querySelector('a').href=link;
  }
  status.classList.add('show');
};
// checks each field when you leave it; the returned function checks them all and goes to the first problem
const fieldRules=rules=>{
  const check=id=>{const el=$(id),msg=rules[id](el.value),err=el.parentElement.querySelector('.err');
    err.textContent=msg;el.setAttribute('aria-invalid',!!msg);return !msg};
  Object.keys(rules).forEach(id=>$(id).addEventListener('blur',()=>{if($(id).value||$(id).getAttribute('aria-invalid')==='true')check(id)}));
  return()=>{const bad=Object.keys(rules).filter(id=>!check(id));if(bad.length)$(bad[0]).focus();return !bad.length};
};
const fromToday=el=>{const t=new Date(),pad=n=>String(n).padStart(2,'0');el.min=`${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`};
const longDate=v=>new Date(v+'T00:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const phoneRule=v=>v.replace(/\D/g,'').length<10?'Enter a phone number with at least 10 digits.':'';
const dateRule=el=>v=>!v?'Choose a preferred date.':(v<el.min?'Choose today or a later date.':'');
const val=id=>$(id).value.trim();

if($('form')){
const form=$('form'),status=$('status');
fromToday($('f-date'));
// arriving from a speciality card, such as book.html?dept=Cardiology
const dept=new URLSearchParams(location.search).get('dept');
if(dept&&[...$('f-dept').options].some(o=>o.value===dept))$('f-dept').value=dept;
// choosing a health package also picks its department; links such as book.html?package=Heart%20check preselect one
const pack=$('f-pack'),packName=new URLSearchParams(location.search).get('package');
const syncDept=()=>{const d=pack.selectedOptions[0].dataset.dept;if(d)$('f-dept').value=d};
if(packName&&[...pack.options].some(o=>o.value===packName)){pack.value=packName;syncDept()}
pack.addEventListener('change',syncDept);
// from a doctor's card, such as book.html?dept=ENT&doctor=Dr.%20Laura%20Edison
const doc=new URLSearchParams(location.search).get('doctor');
if(doc)$('f-note').value='Preferred doctor: '+doc;
const ready=fieldRules({
  'f-name':v=>v.trim().length<2?'Enter your full name so the front desk knows who to ask for.':'',
  'f-phone':phoneRule,
  'f-email':v=>v&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)?'This email looks incomplete. Check it or leave the field empty.':'',
  'f-date':dateRule($('f-date'))
});
form.addEventListener('submit',e=>{
  e.preventDefault();status.classList.remove('show');
  if(!ready())return;
  sendRequest(e,'Appointment request: '+(pack.value||$('f-dept').value),['Name: '+val('f-name'),'Phone: '+val('f-phone'),val('f-email')&&'Email: '+val('f-email'),
    pack.value&&'Health package: '+pack.value,'Department: '+$('f-dept').value,'Preferred date: '+longDate(val('f-date')),val('f-note')&&'Reason for visit: '+val('f-note')],status);
});
}

if($('home-form')){
const form=$('home-form'),status=$('status');
fromToday($('h-date'));
const ready=fieldRules({
  'h-name':v=>v.trim().length<2?'Enter the patient’s full name.':'',
  'h-age':v=>/^\d{1,3}$/.test(v.trim())&&+v<=120?'':'Enter the patient’s age in years. For a baby under one, enter 0.',
  'h-phone':phoneRule,
  'h-address':v=>v.trim().length<5?'Enter the house name or number and the street.':'',
  'h-area':v=>v.trim().length<2?'Enter your area, such as Kakkanad.':'',
  'h-date':dateRule($('h-date')),
  'h-need':v=>v.trim().length<3?'Tell us briefly what the patient needs, so the doctor can prepare.':''
});
form.addEventListener('submit',e=>{
  e.preventDefault();status.classList.remove('show');
  if(!ready())return;
  sendRequest(e,'Home consultation request',['Patient: '+val('h-name'),'Age: '+val('h-age'),'Phone: '+val('h-phone'),'Address: '+val('h-address'),'Area: '+val('h-area'),
    val('h-landmark')&&'Landmark: '+val('h-landmark'),'Preferred date: '+longDate(val('h-date')),'Preferred time: '+$('h-time').value,'What the patient needs: '+val('h-need')],status);
});
}
}
