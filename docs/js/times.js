// Prayer times, the city picker, the clock, the page sky, light and dark, and the test bar on dev.
/* ---------- prayer times (aladhan.com), live clock, period background, light/dark ---------- */
var PT=['fajr','sunrise','dhuhr','asr','maghrib','isha'],PK={fajr:'Fajr',sunrise:'Sunrise',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha'};
var loc=null,times=null,locBusy=false,timesTold=false,locOpen=false,locErrK='';
try{loc=JSON.parse(localStorage.getItem('qadaa-loc')||'null')}catch(e){}
if(!loc)times=null; // no city picked yet: show no times (the picker starts on Egypt)
try{times=JSON.parse(localStorage.getItem('qadaa-times')||'null')}catch(e){}
const tz=()=>times&&times.tz||undefined;
// Date and minutes-since-midnight now, in the location's time zone.
function nowIn(){const o={hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'};let f;try{f=new Intl.DateTimeFormat('en-CA',{...o,timeZone:tz()})}catch(e){f=new Intl.DateTimeFormat('en-CA',o)}
  const p={};f.formatToParts(simNow()).forEach(x=>p[x.type]=x.value);return {date:`${p.year}-${p.month}-${p.day}`,m:(+p.hour%24)*60+ +p.minute+(+p.second)/60}}
const addDay=(k,n)=>{const d=new Date(k+'T12:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dmy=k=>k.split('-').reverse().join('-');
const toM=v=>{const m=/(\d+):(\d+)/.exec(v||'');return m?+m[1]*60+ +m[2]:null};
const hhmm=m=>new Intl.DateTimeFormat(lang==='ar'?'ar-EG':'en-US',{hour:'numeric',minute:'2-digit',timeZone:'UTC'}).format(Date.UTC(2000,0,1,Math.floor(m/60),m%60));
const locKey=l=>l?(l.lat!=null?`${(+l.lat).toFixed(2)},${(+l.lng).toFixed(2)}`:l.country?`c:${l.country}/${l.city}`:'a:'+l.address):'';
async function fetchDay(k){
  const u=loc.lat!=null?`https://api.aladhan.com/v1/timings/${dmy(k)}?latitude=${loc.lat}&longitude=${loc.lng}`:loc.country?`https://api.aladhan.com/v1/timingsByCity/${dmy(k)}?city=${encodeURIComponent(loc.city)}&country=${encodeURIComponent(loc.country)}`:`https://api.aladhan.com/v1/timingsByAddress/${dmy(k)}?address=${encodeURIComponent(loc.address)}`;
  const r=await fetch(u);const j=await r.json().catch(()=>null);
  if(!r.ok||!j||j.code!==200||!j.data||!j.data.timings)throw Object.assign(new Error('times'),{bad:r.status>=400&&r.status<500});
  const T0=j.data.timings,o={};PT.forEach(p=>o[p]=toM(T0[PK[p]]));return {t:o,tz:j.data.meta&&j.data.meta.timezone,method:j.data.meta&&j.data.meta.method&&j.data.meta.method.name};
}
async function loadTimes(force){
  if(!loc||locBusy)return;
  const key=locKey(loc);if(!times||times.key!==key)times={key,days:{}};
  const today=nowIn().date,need=[today,addDay(today,1)].filter(k=>force||!times.days[k]);if(!need.length)return;
  locBusy=true;if(!timesTold)drawTimes(); // a retry changes nothing on the page until it works
  try{const got=await Promise.all(need.map(fetchDay));
    got.forEach((d,i)=>{times.days[need[i]]=d.t;if(d.tz)times.tz=d.tz;if(d.method)times.method=d.method});
    // the location's own "today" may differ from this device's: fetch again if so
    const t2=nowIn().date;if(!times.days[t2]&&!force){locBusy=false;return loadTimes(true)}
    Object.keys(times.days).forEach(k=>{if(k<addDay(t2,-1))delete times.days[k]});
    try{localStorage.setItem('qadaa-times',JSON.stringify(times))}catch(e){}
    locErrK='';timesTold=false;
  }catch(e){console.warn(e);const named=loc.address||loc.country,bad=e.bad&&named&&!Object.keys(times.days).length;locErrK=bad?'cityErr':'';if(bad){loc=null;times=null;try{localStorage.removeItem('qadaa-loc');localStorage.removeItem('qadaa-times')}catch(x){}locBusy=false;openLoc();return}if(!timesTold)toast(L().timesErr);timesTold=true}
  locBusy=false;drawTimes();
}
function setLoc(l){loc=l;times=null;timesTold=false;try{localStorage.setItem('qadaa-loc',JSON.stringify(l));localStorage.removeItem('qadaa-times')}catch(e){}loadTimes()}
var locOpener=null;
function openLoc(){locOpener=document.activeElement;locOpen=true;if(loc&&loc.country){selC=loc.country;selCity=loc.city}$('locModal').hidden=false;drawTimes();cbC.btn.focus({preventScroll:true})}
function closeLoc(){locOpen=false;locErrK='';$('locModal').hidden=true;drawTimes();const o=locOpener&&document.contains(locOpener)?locOpener:$('locBtn');o.focus({preventScroll:true})}
$('locBtn').addEventListener('click',openLoc);
$('grid').addEventListener('click',e=>{if(e.target.closest('[data-act=pickcity]'))openLoc()});
$('locClose').addEventListener('click',closeLoc);
$('locModal').addEventListener('click',e=>{if(e.target.id==='locModal')closeLoc()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('locModal').hidden)closeLoc()});

/* searchable dropdowns: country, then city (cities.json; any other city can be typed) */
var CITIES=null,selC='EG',selCity='';
const regName=c=>{if(c==='PS')return lang==='ar'?'فلسطين':'Palestine';try{return new Intl.DisplayNames([lang],{type:'region'}).of(c)}catch(e){return c}};
const cityName=c=>lang==='ar'&&c[1]?c[1]:c[0];
const norm=x=>(x||'').toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ْ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/['’`-]/g,'').replace(/\s+/g,' ').trim();
function loadCities(){if(!CITIES)CITIES=fetch('cities.json').then(r=>r.json()).catch(()=>({}));return CITIES}
function combo(id,o){
  const root=$(id),btn=root.querySelector('.cbbtn'),pop=root.querySelector('.cbpop'),inp=pop.querySelector('input'),ul=pop.querySelector('ul');let items=[],act=0;
  const c={btn,open:false};
  ul.id=id+'-list';btn.setAttribute('aria-controls',ul.id);inp.setAttribute('aria-controls',ul.id);
  function list(){const q=norm(inp.value);items=o.items().filter(i=>!q||i.s.includes(q));
    if(q&&o.free&&!items.length)items.push({v:inp.value.trim(),label:L().useTyped(inp.value.trim()),free:true});
    act=Math.max(0,Math.min(act,items.length-1));
    ul.innerHTML=items.length?items.map((i,k)=>`<li role="option" id="${id}-o${k}" data-k="${k}" aria-selected="${i.v===o.sel()}" class="${k===act?'act':''}">${esc(i.label)}${i.sub?`<small>${esc(i.sub)}</small>`:''}</li>`).join(''):`<li class="none">${L().noMatch}</li>`;
    if(items.length)inp.setAttribute('aria-activedescendant',`${id}-o${act}`);
    const a=ul.querySelector('.act');if(a)a.scrollIntoView({block:'nearest'})}
  function show(v){c.open=v;pop.hidden=!v;btn.setAttribute('aria-expanded',v);if(v){inp.value='';act=Math.max(0,o.items().findIndex(i=>i.v===o.sel()));list()}} // the search box is never selected by itself, so no keyboard opens until it's tapped
  function pick(k){const i=items[k];if(!i)return;show(false);o.pick(i.v,i.free);}
  btn.addEventListener('click',()=>show(!c.open));
  btn.addEventListener('keydown',e=>{if(e.key==='Escape'&&c.open){e.stopPropagation();show(false)}else if(e.key==='ArrowDown'){e.preventDefault();if(!c.open)show(true);inp.focus()}});
  inp.addEventListener('input',()=>{act=0;list()});
  inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){act=Math.min(items.length-1,act+1);list();e.preventDefault()}else if(e.key==='ArrowUp'){act=Math.max(0,act-1);list();e.preventDefault()}else if(e.key==='Enter'){e.preventDefault();pick(act)}else if(e.key==='Escape'){e.stopPropagation();show(false);btn.focus()}else if(e.key==='Tab')show(false)});
  ul.addEventListener('mousedown',e=>e.preventDefault());
  ul.addEventListener('click',e=>{const li=e.target.closest('li[data-k]');if(li)pick(+li.dataset.k)});
  document.addEventListener('click',e=>{if(c.open&&!root.contains(e.target))show(false)});
  c.show=show;c.label=()=>{const v=o.sel(),it=v&&o.items().find(i=>i.v===v),el=btn.querySelector('.cbv');el.textContent=it?it.label:v||o.ph();el.classList.toggle('ph',!v)};
  return c;
}
const cbC=combo('cbCountry',{
  items:()=>Object.keys(window.__cities||{}).map(k=>{const n=regName(k);return {v:k,label:n,s:norm(`${n} ${enReg(k)} ${k}`)}}).sort((a,b)=>a.label.localeCompare(b.label,lang)),
  sel:()=>selC,ph:()=>L().pickCountry,
  pick:v=>{if(v!==selC){selC=v;selCity=''}cbC.label();cbT.label();cbT.btn.disabled=false;setTimeout(()=>{cbT.btn.focus({preventScroll:true});cbT.show(true)})}});
const enReg=c=>{try{return new Intl.DisplayNames(['en'],{type:'region'}).of(c)}catch(e){return c}};
const cbT=combo('cbCity',{
  items:()=>((window.__cities||{})[selC]||[]).map(c=>({v:c[0],label:cityName(c),sub:lang==='ar'&&c[1]?c[0]:'',s:norm(c.join(' '))})),
  sel:()=>selCity,ph:()=>L().pickCity,free:true,
  pick:v=>{selCity=v;hit('city_picked');cbT.label();locErrK='';setLoc({country:selC,city:v});closeLoc()}});
loadCities().then(j=>{window.__cities=j||{};
  if(loc&&loc.country){selC=loc.country;selCity=loc.city}
  drawTimes()});
/* ---------- test mode (dev copy only): jump the clock to any prayer. Only the clock is simulated; counts are untouched. ---------- */
// on in the dev copy (dev.qadaa-prayer-tracker.pages.dev) and when testing locally; never on the live site
var TEST={on:/^dev\./.test(location.hostname)||location.hostname==='localhost'||location.protocol==='file:',off:0};
const DEMO={fajr:5*60+10,sunrise:6*60+40,dhuhr:11*60+50,asr:14*60+40,maghrib:16*60+58,isha:18*60+22}; // made-up times when no city is picked
function simNow(){return new Date(Date.now()+TEST.off*60000)}
function simTo(p){const n=nowIn(),src=loc&&times?times.days[n.date]:DEMO,t0=src&&src[p];if(t0==null)return;TEST.off+=Math.round(t0+10-n.m);simRedraw()}
function simRedraw(){lastMin=-1;lastNow='';drawTimes();$('testNow').textContent=TEST.off?`${TEST.off>0?'+':'−'}${Math.floor(Math.abs(TEST.off)/60)}h ${Math.abs(TEST.off)%60}m`:'live'}
if(TEST.on){const bar=document.createElement('div');bar.className='testbar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Test mode');
  bar.innerHTML=`<button type="button" class="tbmin" aria-label="Minimise test bar" title="Minimise">–</button><b class="tbt">Test mode</b><span class="tbh">Jump to 10 min after:</span>${P.map(p=>`<button type="button" data-sim="${p}" class="c-${p}">${PK[p]}</button>`).join('')}<button type="button" data-sim="+60">+1 h</button><button type="button" data-sim="live">Live</button><span class="tbh">Clock: <b id="testNow">live</b></span>`;
  document.body.appendChild(bar);
  const tmin=v=>{bar.classList.toggle('min',v);bar.querySelector('.tbmin').textContent=v?'Test ▸':'–';try{localStorage.setItem('qadaa-testmin',v?'1':'')}catch(x){}};tmin(localStorage.getItem('qadaa-testmin')==='1');
  // Drag it anywhere. The place is kept as a share of the free space, so it stays on screen at any size, open or minimised.
  let at=null,grab=null,dragged=false;try{at=JSON.parse(localStorage.getItem('qadaa-testpos'))}catch(x){}
  const room=()=>[Math.max(1,innerWidth-bar.offsetWidth-8),Math.max(1,innerHeight-bar.offsetHeight-8)],in01=v=>Math.min(1,Math.max(0,v));
  const place=()=>{if(!at)return;bar.classList.add('put');const [w,h]=room();bar.style.left=4+at[0]*w+'px';bar.style.top=4+at[1]*h+'px'};place();
  addEventListener('resize',place);new ResizeObserver(place).observe(bar);
  bar.addEventListener('pointerdown',e=>{if(e.button)return;const r=bar.getBoundingClientRect();dragged=false;grab={x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top}});
  addEventListener('pointermove',e=>{if(!grab)return;if(!dragged){if(Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<6)return;dragged=true;bar.setPointerCapture(e.pointerId)}
    const [w,h]=room();at=[in01((e.clientX-grab.dx-4)/w),in01((e.clientY-grab.dy-4)/h)];place()});
  const drop=()=>{if(grab&&dragged){try{localStorage.setItem('qadaa-testpos',JSON.stringify(at))}catch(x){}setTimeout(()=>{dragged=false})}grab=null};
  addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
  addEventListener('click',e=>{if(dragged){e.stopPropagation();e.preventDefault()}},true); // letting go isn't a press
  bar.querySelector('.tbmin').addEventListener('click',()=>tmin(!bar.classList.contains('min')));
  bar.addEventListener('click',e=>{const b=e.target.closest('[data-sim]');if(!b)return;const v=b.dataset.sim;if(v==='live')TEST.off=0;else if(v==='+60')TEST.off+=60;else return simTo(v);simRedraw()});}

// Which prayer time we're in now, and the next one to come.
function where(){
  if(!loc&&!TEST.on)return null;const n=nowIn(),src=loc?times:{days:{[n.date]:DEMO,[addDay(n.date,1)]:DEMO}},td=src&&src.days[n.date];if(!td)return null;
  let cur='isha';P.forEach(p=>{if(td[p]!=null&&td[p]<=n.m)cur=p}); // current prayer: the last one whose time has come (Isha until Fajr)
  let next=null,left=0;for(const p of PT){if(p!=='sunrise'&&td[p]!=null&&td[p]>n.m){next=p;left=td[p]-n.m;break}}
  if(!next){const tm=src.days[addDay(n.date,1)]||td;next='fajr';left=24*60-n.m+tm.fajr}
  return {td,cur,next,left};
}
// Without a city (no prayer times), follow the time of day.
function heurPeriod(){const h=nowIn().m/60;return h<4.5||h>=19?'isha':h<12?'fajr':h<15.3?'dhuhr':h<17.5?'asr':'maghrib'}
var lastPeriod='';
function locName(){const t=L();if(loc.country){const c=((window.__cities||{})[loc.country]||[]).find(c=>c[0]===loc.city)||[loc.city];return `${cityName(c)}${lang==='ar'?'، ':', '}${regName(loc.country)}`}return loc.address||(times&&times.tz?times.tz.split('/').pop().replace(/_/g,' '):t.myLoc)}
function drawTimes(){
  const t=L(),w=where();
  const per=w?w.cur:heurPeriod();if(per!==lastPeriod){lastPeriod=per;document.documentElement.dataset.period=per}
  $('locTxt').textContent=locBusy?t.locating:loc?locName():t.pickCity2;$('locBtn').title=t.locH;
  P.forEach(p=>{const card=document.querySelector('.card.c-'+p);if(!card)return;const nx=!!w&&w.cur===p; // highlight the current prayer; its banner counts down to the next
    const sk=card.querySelector('.skt'),tv=w&&w.td[p]!=null?hhmm(w.td[p]):!loc&&!locBusy?'\u0000':'';if(sk&&sk.dataset.v!==tv+lang){sk.dataset.v=tv+lang;if(tv==='\u0000')sk.innerHTML=`<button type="button" class="pickcity" data-act="pickcity">${t.pickCity2}</button>`;else sk.textContent=tv}
    card.classList.toggle('isnext',nx);if(nx)card.setAttribute('aria-current','time');else card.removeAttribute('aria-current');
    let nb=card.querySelector('.nextban');if(nx){if(!nb){nb=document.createElement('div');nb.className='nextban';card.prepend(nb)}nb.innerHTML=`<span>${t.nextIn(t[w.next],t.hm(Math.floor(w.left/60),Math.floor(w.left%60)))}</span>`}else if(nb)nb.remove()});
  $('locMsg').hidden=!locErrK;if(locErrK)$('locMsg').textContent=t[locErrK];
  cbC.btn.disabled=locBusy;cbT.btn.disabled=locBusy||!selC;cbC.label();cbT.label();
  tick();
}
var lastNow='';
function tick(){
  const loc0=lang==='ar'?'ar-EG':'en-US',d=simNow(),z=tz();let o={timeZone:z};try{new Intl.DateTimeFormat('en',o)}catch(e){o={}}
  let hj='';try{hj=new Intl.DateTimeFormat(lang==='ar'?'ar-SA-u-ca-islamic-umalqura-nu-arab':'en-u-ca-islamic-umalqura',{...o,day:'numeric',month:'long',year:'numeric'}).format(d)}catch(e){}
  const h=`<span class="nowtw"><span class="nowt">${new Intl.DateTimeFormat(loc0,{...o,hour:'numeric',minute:'2-digit'}).format(d)}</span><span class="nowday">${new Intl.DateTimeFormat(loc0,{...o,weekday:'long'}).format(d)}</span></span><span class="nowsep" aria-hidden="true"></span><span class="nowd"><span>${new Intl.DateTimeFormat(loc0,{...o,day:'numeric',month:'long',year:'numeric'}).format(d)}</span>${hj?`<span>${hj}</span>`:''}</span>`;
  if(h!==lastNow){lastNow=h;document.querySelectorAll('.nowline').forEach(e=>e.innerHTML=h)}
}
var lastMin=-1;
setInterval(()=>{tick();const n=nowIn(),m=Math.floor(n.m);if(m!==lastMin){lastMin=m;if(loc&&times&&!times.days[addDay(n.date,1)])loadTimes();else drawTimes()}},1000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){lastMin=-1;if(loc)loadTimes()}});
addEventListener('online',()=>loadTimes());

// Light/dark: follows the browser's setting until the visitor picks one with the button.
const darkMQ=matchMedia('(prefers-color-scheme: dark)');
var theme=null;try{theme=localStorage.getItem('qadaa-theme')}catch(e){}if(theme!=='light'&&theme!=='dark')theme=null;
const curTheme=()=>theme||(darkMQ.matches?'dark':'light');
const TICON={light:'<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 1.8v2.2M10 16v2.2M1.8 10h2.2M16 10h2.2M4.2 4.2l1.6 1.6M14.2 14.2l1.6 1.6M4.2 15.8l1.6-1.6M14.2 5.8l1.6-1.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',dark:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 12.3A7 7 0 0 1 7.7 3.5a7 7 0 1 0 8.8 8.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'};
function drawTheme(){const t=L(),c=curTheme(),n=c==='dark'?t.thDark:t.thLight;document.documentElement.dataset.theme=c;const b=$('themeBtn');b.innerHTML=TICON[c]+`<span>${n}</span>`;b.setAttribute('aria-label',t.thAria(n));b.title=t.thAria(n)}
$('themeBtn').addEventListener('click',()=>{theme=curTheme()==='dark'?'light':'dark';hit('theme');try{localStorage.setItem('qadaa-theme',theme)}catch(e){}drawTheme()});
darkMQ.addEventListener('change',()=>{if(!theme)drawTheme()});
{const _r0=render;render=function(){_r0();drawTimes();drawTheme();$('openSet').setAttribute('aria-expanded',!!setOpen);$('total').setAttribute('aria-expanded',!!setOpen)}}
loadTimes();
