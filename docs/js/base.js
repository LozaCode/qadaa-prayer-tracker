// The update check, the usage counter, what is saved in memory, and small helpers every other file uses.
/* auto-update: if this copy came from a cache, move to the newest one. Raise the "build" meta tag in index.html with every release. */
const BUILD=document.querySelector('meta[name=build]').content;
(()=>{fetch(location.pathname+'?_='+Date.now(),{cache:'no-store'}).then(r=>r.text()).then(t=>{const m=t.match(/<meta name="build" content="([^"]+)"/);if(!m||m[1]===BUILD)return;const q=new URLSearchParams(location.search);if(q.get('v')===m[1])return;location.replace(location.pathname+'?v='+encodeURIComponent(m[1])+location.hash)}).catch(()=>{})})();
// A copy of the site's files for opening without a connection (sw.js). It is made once everything has loaded.
if('serviceWorker' in navigator&&location.protocol!=='file:')addEventListener('load',()=>setTimeout(()=>{
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(r=>r.active.postMessage([location.origin+location.pathname,...performance.getEntriesByType('resource').map(x=>x.name).filter(u=>u.startsWith(location.origin+'/'))])).catch(()=>{})},1500));
// Anonymous usage counter (docs/_worker.js): adds 1 to a daily total for this action. Sends only the action's name, "web" and the language.
const hit=event=>{try{navigator.sendBeacon('/count',JSON.stringify({event,source:'web',lang}))}catch(e){}};
// text that a person typed, or that came from outside, before it goes into HTML
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const P=['fajr','dhuhr','asr','maghrib','isha'];
const SKY={fajr:['#4b4fb8','#f3a6b5',.82],dhuhr:['#2f8fdc','#9fd6f7',.18],asr:['#d98a2b','#f5cf86',.42],maghrib:['#a8323a','#f2884a',.9],isha:['#151843','#3a3e8c',1.2]};
let lang='en';
try{lang=localStorage.getItem('qada-lang')||(navigator.language||'').startsWith('ar')&&'ar'||'en'}catch(e){}
const st={};P.forEach(p=>st[p]={remaining:0,done:0});
let settings={goal:1,today:null,days:{}};
let fast={goal:2,list:[],days:{}},feed={given:{},own:null,gifts:{}},view='pray'; // fasting and feeding have their own counters; view is the page that is open: pray, fast or feed
const todayStr=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const KEY='qadaa-data',meta={updatedAt:0,owner:''};
let cal='g';try{cal=localStorage.getItem('qadaa-cal')==='h'?'h':'g'}catch(e){}
let loaded=false,col=null,editing=null,undoFn=null,toastT=0,setOpen=null,mode='days',eachVals={};
const q=new Map();
const $=id=>document.getElementById(id);
const mqP=matchMedia('(max-width:620px)');
// Arabic digits in Arabic, with a low comma (,) as the thousands separator instead of the raised Arabic one (٬)
const fmt=n=>Number(n||0).toLocaleString(lang==='ar'?'ar-EG':'en-US').replace(/٬/g,',');
const dig=v=>lang==='ar'?String(v).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]):String(v).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632);
const toLat=v=>String(v??'').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/٫/g,'.').replace(/[٬,\s]/g,'');
const nv=id=>toLat($(id).value);
const L=()=>T[lang];

// what screen readers say for the big total: the number first, then what pressing it does
const totName=n=>{$('totalU').textContent=L().totalU(n);$('total').setAttribute('aria-label',`${fmt(n)} ${lang==='ar'?arLeft(n):L().phLeft}. ${L().setBtn}`)};
