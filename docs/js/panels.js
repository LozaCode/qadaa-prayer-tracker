// Set counts, Reset, the small confirm pop-up, the phone menu, and the language button.
function counts(){
  const n=id=>{const v=parseInt(nv(id),10);return isNaN(v)||v<0?null:v};
  const o={};
  {if(P.every(p=>nv('e-'+p)===''))return null;for(const p of P){const v=nv('e-'+p)===''?0:n('e-'+p);if(v===null)return null;o[p]=v}}
  return o;
}
function spanDays(){const v=id=>{const x=nv(id);if(x==='')return 0;const n=parseFloat(x);return isNaN(n)||n<0?NaN:n};if(['yy','mm','dd'].every(id=>nv(id)===''))return null;const y=v('yy'),m=v('mm'),d=v('dd');if([y,m,d].some(isNaN))return null;const Y=cal==='h'?354.367:365.2425;return Math.round(y*Y+m*Y/12+d)}
function preview(){
  const o=counts(),t=L();
  if(loaded){const v=p=>setOpen&&o?o[p]:(+st[p].remaining||0),tot=P.reduce((a,p)=>a+v(p),0);
    $('total').textContent=fmt(tot);totName(tot);
    $('strip').innerHTML=P.map(p=>`<i style="width:${tot?v(p)/tot*100:0}%;background:linear-gradient(90deg,${SKY[p][0]},${SKY[p][1]})"></i>`).join('');
    $('legend').innerHTML=P.map(p=>`<span style="flex-grow:${tot?v(p):1}"><span class="li"><em style="background:linear-gradient(135deg,${SKY[p][0]},${SKY[p][1]})"></em>${t[p]} <b>${fmt(v(p))}</b></span></span>`).join('');}
  const d=spanDays();
  if(d!==null&&o&&P.every(p=>o[p]===d)){$('preview').innerHTML=t.daysSum(fmt(d),fmt(d),fmt(d*5));return}
  $('preview').innerHTML=o?t.eachSum(fmt(P.reduce((a,p)=>a+o[p],0))):'';
}
// same number on all five prayers -> show it as years / months / days too
function toYmd(D){const Y=cal==='h'?354.367:365.2425;let y=Math.floor(D/Y),m=Math.floor((D-y*Y)/(Y/12));if(m>11){m=0;y++}let d=Math.round(D-y*Y-m*Y/12);if(d<0){if(m>0){m--}else{y--;m=11}d=Math.round(D-y*Y-m*Y/12)}while(Math.round(y*Y+m*Y/12+d)>D)d--;while(Math.round(y*Y+m*Y/12+d)<D)d++;return[y,m,d]}
function syncYmd(){const v=P.map(p=>parseInt(toLat($('e-'+p).value),10)||0),same=v.every(x=>x===v[0])&&v[0]>0;const [y,m,d]=same?toYmd(v[0]):['','',''];[['yy',y],['mm',m],['dd',d]].forEach(([id,x])=>$(id).value=same&&x?dig(x):'')}
// − / + beside years, months and days (hold to repeat)
{let hold=0,rep=0;const step=b=>{const i=$(b.dataset.step),v=parseInt(toLat(i.value),10)||0,n=Math.max(0,v+ +b.dataset.d);i.value=n?dig(n):'';i.dispatchEvent(new Event('input',{bubbles:true}))};
 const stop=()=>{clearTimeout(hold);clearInterval(rep)};
 $('setForm').addEventListener('pointerdown',e=>{const b=e.target.closest('.sb');if(!b)return;e.preventDefault();step(b);hold=setTimeout(()=>{rep=setInterval(()=>step(b),80)},450)});
 ['pointerup','pointerleave','pointercancel'].forEach(t=>$('setForm').addEventListener(t,stop));
 $('setForm').addEventListener('click',e=>{if(e.target.closest('.sb'))e.preventDefault()})}
// small confirm pop-up
let qFn=null,qBack=null;
function ask(h,p,yes,fn,back,no='cancel'){const t=L();$('qNo').textContent=t[no];$('qH').textContent=t[h];$('qP').textContent=t[p];$('qYes').textContent=t[yes];qFn=fn;qBack=back;$('qModal').hidden=false;$('qNo').focus()}
const qClose=()=>{$('qModal').hidden=true;qFn=null;if(qBack)qBack.focus({preventScroll:true})};
$('qNo').addEventListener('click',qClose);
$('qModal').addEventListener('click',e=>{if(e.target.id==='qModal')qClose()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('qModal').hidden)qClose()});
$('qYes').addEventListener('click',()=>{const f=qFn;qClose();if(f)f()});
$('setClr').addEventListener('click',e=>ask('clrSetQ','clrSetP','clrYes',()=>{if(!col)return;const sy=scrollY,before={};P.forEach(p=>{before[p]={...st[p]};st[p]={remaining:0,done:st[p].done};save(p)});['yy','mm','dd'].forEach(id=>$(id).value='');eachVals={};P.forEach(p=>eachVals[p]='');render();toTop(sy);toast(L().clrSetDone,()=>{P.forEach(p=>{st[p]=before[p];save(p)});eachVals={};render();syncYmd();preview()},true)},e.currentTarget));
$('calcClr').addEventListener('click',e=>ask('clrCalcQ','clrCalcP','clrYes',()=>{dpClose();ranges=[{f:'',t:'',now:false}];keepRanges();drawRanges()},e.currentTarget));
// no scrolling the page behind any pop-up or the menu
function syncLock(){document.documentElement.classList.toggle('lock',[...document.querySelectorAll('.modal')].some(m=>!m.hidden)||document.documentElement.classList.contains('menu-open'))}
new MutationObserver(syncLock).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
// Tab stays inside an open pop-up or the phone menu instead of moving to the page behind it
document.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const open=[...document.querySelectorAll('.modal')].filter(m=>!m.hidden),box=open.at(-1)||(document.documentElement.classList.contains('menu-open')&&$('acct'));if(!box)return;
  const f=[...box.querySelectorAll('a[href],button,input,select,summary')].filter(x=>!x.disabled&&x.tabIndex>=0&&x.checkVisibility({visibilityProperty:true}));if(!f.length)return;
  const a=document.activeElement,to=!box.contains(a)?f[0]:e.shiftKey&&a===f[0]?f.at(-1):!e.shiftKey&&a===f.at(-1)?f[0]:null;
  if(to){e.preventDefault();to.focus()}
});
// phone menu drawer
function menu(v){const h=document.documentElement;if(v===h.classList.contains('menu-open'))return;h.classList.toggle('menu-open',v);$('menuBack').hidden=!v;$('menuBtn').setAttribute('aria-expanded',v);syncLock();if(v)$('menuClose').focus({preventScroll:true});else $('menuBtn').focus({preventScroll:true})}
$('menuBtn').addEventListener('click',()=>menu(true));
$('menuClose').addEventListener('click',()=>menu(false));
$('menuBack').addEventListener('click',()=>menu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.documentElement.classList.contains('menu-open'))menu(false)});
['locBtn','hdrIn','signout'].forEach(id=>$(id).addEventListener('click',()=>{if(document.documentElement.classList.contains('menu-open')){document.documentElement.classList.remove('menu-open');$('menuBack').hidden=true;$('menuBtn').setAttribute('aria-expanded',false)}},true));
addEventListener('resize',()=>{if(innerWidth>620)menu(false)});
// gentle scroll back to the top after saving or resetting
function toTop(from){const y0=Math.min(from??scrollY,document.documentElement.scrollHeight-innerHeight);if(y0<=0)return;scrollTo(0,y0);if(matchMedia('(prefers-reduced-motion: reduce)').matches){scrollTo(0,0);return}const t0=performance.now(),D=Math.min(1100,500+y0*.4),ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;const f=n=>{const p=Math.min(1,(n-t0)/D);scrollTo(0,y0*(1-ease(p)));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function fillFromTime(){const d=spanDays();if(d===null)return;P.forEach(p=>{eachVals[p]=d;$('e-'+p).value=d?dig(d):''})}
$('cal').addEventListener('click',e=>{const b=e.target.closest('button[data-cal]');if(!b)return;cal=b.dataset.cal;try{localStorage.setItem('qadaa-cal',cal)}catch(x){}render();fillFromTime();preview()});
$('setForm').addEventListener('focusin',e=>{if(e.target.tagName==='INPUT')setTimeout(()=>{try{e.target.select()}catch(x){}},0)});
$('setForm').addEventListener('input',e=>{
  if(['yy','mm','dd'].includes(e.target.id))fillFromTime();
  else if(e.target.id.startsWith('e-')){eachVals[e.target.id.slice(2)]=toLat(e.target.value);syncYmd()}
  preview();
});
$('setForm').addEventListener('submit',e=>{
  e.preventDefault();const o=counts();if(!o||!col)return;hit('counts_set');
  const before={};P.forEach(p=>{before[p]={...st[p]};st[p]={remaining:o[p],done:st[p].done};save(p)});
  const sy=scrollY;setOpen=false;eachVals={};render();toTop(sy);
  toast(L().setAllDone,()=>{P.forEach(p=>{st[p]=before[p];save(p)});render()},true);
});
const toPanel=id=>{const el=$(id),r=el.getBoundingClientRect();if(r.top<0||r.top>innerHeight*.55)el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})};
const openSet=()=>{setOpen=!setOpen;eachVals={};render();if(setOpen){syncYmd();preview();toPanel('setup')}}; // Set counts and the total both open and close the panel
// typed counts that aren't saved yet: ask before closing the panel
const setDirty=()=>setOpen&&P.some(p=>eachVals[p]!==undefined&&(+eachVals[p]||0)!==st[p].remaining);
const leaveSet=(fn,back)=>setDirty()?ask('leaveQ','leaveP','leaveYes',fn,back,'leaveNo'):fn();
$('openSet').addEventListener('click',()=>leaveSet(openSet,$('openSet')));
const closeModal=()=>{$('modal').hidden=true;$('resetBtn').focus()};
$('resetBtn').addEventListener('click',()=>{$('modal').hidden=false;$('mNo').focus()});
$('mNo').addEventListener('click',closeModal);
$('modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').hidden)closeModal()});
$('mYes').addEventListener('click',()=>{
  $('modal').hidden=true;if(!col)return;
  const before={},sb={...settings};P.forEach(p=>{before[p]={...st[p]};st[p]={remaining:0,done:0}});
  settings={...settings,days:{},today:{date:todayStr(),n:0,applied:{}}};save();
  const sy=scrollY;setOpen=false;render();$('openSet').focus({preventScroll:true});toTop(sy);
  toast(L().resetDone,()=>{P.forEach(p=>{st[p]=before[p]});settings=sb;save();render()},true);
});
$('total').addEventListener('click',()=>leaveSet(openSet,$('total')));
$('closeSet').addEventListener('click',()=>leaveSet(()=>{setOpen=false;eachVals={};render();$('openSet').focus({preventScroll:true})},$('closeSet')));

// typed digits follow the page language (Arabic-Indic in Arabic)
document.addEventListener('input',e=>{const i=e.target;if(!i.matches||!i.matches('input[inputmode=numeric]'))return;const v=dig(i.value.replace(/[^0-9٠-٩۰-۹]/g,''));if(v!==i.value){const c=i.selectionStart;i.value=v;try{i.setSelectionRange(c,c)}catch(x){}}},true);
$('undo').addEventListener('click',()=>{const f=undoFn;undoFn=null;if(f)hit('undo');[hist,fHist,mHist].forEach(h=>{if(f&&h.at(-1)===f)h.pop()});histUi();$('toast').classList.remove('on');if(f)f()});
$('lang').addEventListener('click',()=>{lang=lang==='ar'?'en':'ar';hit('language');try{localStorage.setItem('qada-lang',lang)}catch(e){}render()});
