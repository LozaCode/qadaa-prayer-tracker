// The missed-prayer calculator, its Hijri dates and its date picker.
// missed-prayer calculator: date ranges -> days (inclusive, overlaps merged)
let calcOpen=false,ranges=(()=>{try{const r=JSON.parse(localStorage.getItem('qadaa-ranges'));if(Array.isArray(r)&&r.length)return r}catch(e){}return [{f:'',t:'',now:false}]})();
const keepRanges=()=>{try{localStorage.setItem('qadaa-ranges',JSON.stringify(ranges))}catch(e){}};
const dnum=k=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(k||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3])/864e5:null};
const rEnd=r=>r.now?todayStr():r.t;
function calcDays(){const iv=ranges.map(r=>[dnum(r.f),dnum(rEnd(r))]).filter(([a,b])=>a!==null&&b!==null&&b>=a).sort((x,y)=>x[0]-y[0]);let tot=0,cs=null,ce=null;for(const[a,b]of iv){if(ce===null||a>ce+1){if(ce!==null)tot+=ce-cs+1;cs=a;ce=b}else ce=Math.max(ce,b)}if(ce!==null)tot+=ce-cs+1;return iv.length?tot:null}
function drawRanges(){const t=L(),today=todayStr();
  $('ranges').innerHTML=ranges.map((r,i)=>{const d=`<span class="rd" aria-live="polite"></span>`;
    const db=(k,v,dis)=>`<div class="dfield"><span>${k==='f'?t.fromLbl:t.toLbl}</span><button type="button" class="dbtn${v?'':' empty'}" data-k="${k}" aria-haspopup="dialog" aria-expanded="false" ${dis?'disabled':''}>${CALI}<span>${v?dFmt(v):t.pickDate}</span></button></div>`;
    return `<div class="rng" data-i="${i}">${ranges.length>1?`<span class="rnum">${t.periodN(dig(i+1))}</span>`:''}${db('f',r.f)}${db('t',rEnd(r))}<label class="tt"><input type="checkbox" id="now-${i}" name="now-${i}" data-k="now" ${r.now?'checked':''}>${t.tillToday}</label>${d}${ranges.length>1||r.f||r.t||r.now?`<button type="button" class="rm" data-rm="${i}" aria-label="${ranges.length>1?t.rmRange:t.clrRange}" title="${ranges.length>1?t.rmRange:t.clrRange}">×</button>`:''}</div>`}).join('');
  calcResult()}
const CALI='<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 8.5h14M7 2.8v3.4M13 2.8v3.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const dLoc=()=>lang==='ar'?'ar-EG':'en-GB';
const kMs=k=>{const[y,m,d]=k.split('-').map(Number);return Date.UTC(y,m-1,d)};
const msK=ms=>new Date(ms).toISOString().slice(0,10);
const isH=()=>cal==='h';
const HL=()=>(lang==='ar'?'ar-EG':'en-GB')+'-u-ca-islamic-umalqura';
const dFmt=k=>new Intl.DateTimeFormat(isH()?HL():dLoc(),{day:'numeric',month:isH()?'long':'short',year:'numeric',timeZone:'UTC'}).formatToParts(kMs(k)).filter(p=>p.type!=='era').map(p=>p.value).join('').trim();
// Hijri (Umm al-Qura) helpers built on Intl: Gregorian key -> [year, month 0-11, day], and the Gregorian days of a Hijri month
const hPF=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'});
const hOf=k=>{const o={};hPF.formatToParts(kMs(k)).forEach(p=>o[p.type]=p.value);return[parseInt(o.year,10),+o.month-1,+o.day]};
const hMc={};
function hMonth(y,m){const id=y+'-'+m;if(hMc[id])return hMc[id];const est=Date.UTC(622,6,16)+((y-1)*354.36667+m*29.5306)*864e5,out=[];for(let i=-25;i<60;i++){const k=msK(est+i*864e5),[a,b]=hOf(k);if(a===y&&b===m)out.push(k);else if(out.length)break}return hMc[id]=out}
const ymOf=k=>{if(isH()){const[y,m]=hOf(k);return[y,m]}const[y,m]=k.split('-').map(Number);return[y,m-1]};
const monthDays=(y,m)=>isH()?hMonth(y,m):[...Array(new Date(y,m+1,0).getDate())].map((_,i)=>kOf(y,m,i+1));
const kOf=(y,m,d)=>`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
// date picker popover: month and year dropdowns for jumping years back, then a day grid
let dp=null;
function dpClose(back){const el=$('dpop');if(el){if(matchMedia('(prefers-reduced-motion:no-preference)').matches){el.id='';el.classList.add('out');setTimeout(()=>el.remove(),200)}else el.remove()}if(dp&&dp.btn){dp.btn.setAttribute('aria-expanded','false');if(back)dp.btn.focus({preventScroll:true})}dp=null;removeEventListener('scroll',dpPlace,true);removeEventListener('resize',dpPlace)}
function dpPlace(){if(!dp)return;const el=$('dpop'),z=+getComputedStyle(el).zoom||1,r=dp.btn.getBoundingClientRect(),b={top:r.top/z,bottom:r.bottom/z,left:r.left/z,right:r.right/z},w=el.offsetWidth,h=el.offsetHeight,vw=innerWidth/z,vh=innerHeight/z;let top=b.bottom+6;if(top+h>vh-8&&b.top-h-6>8)top=b.top-h-6;let left=lang==='ar'?b.right-w:b.left;left=Math.max(12,Math.min(left,vw-w-12));el.style.top=top+'px';el.style.left=left+'px'}
function dpOpen(btn){const row=btn.closest('.rng'),i=+row.dataset.i,k=btn.dataset.k,r=ranges[i];if(dp&&dp.btn===btn){dpClose(true);return}dpClose();
  const cur=k==='f'?r.f:rEnd(r),other=k==='f'?rEnd(r):r.f,base=cur||other||todayStr(),[y,m]=ymOf(base);
  dp={btn,i,k,y,m,min:k==='t'&&r.f?r.f:'',max:k==='f'&&rEnd(r)&&rEnd(r)<todayStr()?rEnd(r):todayStr()};
  const el=document.createElement('div');el.id='dpop';el.className='dpop';el.setAttribute('role','dialog');el.setAttribute('aria-label',k==='f'?L().fromLbl:L().toLbl);document.body.appendChild(el);
  btn.setAttribute('aria-expanded','true');dpDraw();dpPlace();addEventListener('scroll',dpPlace,true);addEventListener('resize',dpPlace);
  (el.querySelector('.dg [aria-pressed=true]')||el.querySelector('.dg .td')||el.querySelector('select')).focus({preventScroll:true})}
function dpDraw(){const t=L(),el=$('dpop'),r=ranges[dp.i],sel=dp.k==='f'?r.f:rEnd(r),oth=dp.k==='f'?rEnd(r):r.f,today=todayStr(),loc=dLoc();
  const days=monthDays(dp.y,dp.m),n=days.length,ty=ymOf(today)[0],y0=Math.min(isH()?1370:1950,dp.y),start=lang==='ar'?6:0,first=(new Date(kMs(days[0])).getUTCDay()-start+7)%7;
  const mn=isH()?[...Array(12)].map((_,i)=>new Intl.DateTimeFormat(HL(),{month:'long',timeZone:'UTC'}).format(kMs(hMonth(1445,i)[14]))):[...Array(12)].map((_,i)=>new Intl.DateTimeFormat(loc,{month:'long',timeZone:'UTC'}).format(Date.UTC(2020,i,15)));
  const wd=[...Array(7)].map((_,i)=>new Intl.DateTimeFormat(loc,{weekday:'narrow'}).format(new Date(2024,0,7+start+i)));
  const lo=[sel,oth].filter(Boolean).sort()[0],hi=[sel,oth].filter(Boolean).sort()[1];
  const pm=days[0]<=(dp.min||'0000')||(dp.y<=y0&&dp.m===0),nm=days[n-1]>=dp.max;
  let g='';for(let i=0;i<first;i++)g+='<span></span>';
  for(let d=1;d<=n;d++){const k=days[d-1],off=k>dp.max||(dp.min&&k<dp.min),inr=lo&&hi&&k>lo&&k<hi;g+=`<button type="button" data-d="${k}" class="${k===today?'td':''}${inr?' in':''}" aria-pressed="${k===sel}" ${off?'disabled':''} aria-label="${dFmt(k)}">${dig(d)}</button>`}
  const nav=(d,lbl,dis)=>`<button type="button" class="nav" data-nav="${d}" aria-label="${lbl}" ${dis?'disabled':''}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d<0?'M10 3L5 8l5 5':'M6 3l5 5-5 5'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  el.innerHTML=`<div class="dh">${nav(-1,t.prevM,pm)}<select id="dp-month" name="dp-month" data-sel="m" aria-label="${t.monthLbl}">${mn.map((x,i)=>`<option value="${i}" ${i===dp.m?'selected':''}>${x}</option>`).join('')}</select><select id="dp-year" name="dp-year" data-sel="y" aria-label="${t.yearLbl}">${[...Array(ty-y0+1)].map((_,i)=>ty-i).map(y=>`<option value="${y}" ${y===dp.y?'selected':''}>${dig(y)}</option>`).join('')}</select>${nav(1,t.nextM,nm)}</div><div class="dw">${wd.map(x=>`<span>${x}</span>`).join('')}</div><div class="dg">${g}</div><div class="df"><small>${sel?dFmt(sel):''}</small>${today<=dp.max&&!(dp.min&&today<dp.min)?`<button type="button" data-d="${today}">${t.todayWord}</button>`:''}</div>`}
document.addEventListener('click',e=>{if(!dp)return;const el=$('dpop');if(el.contains(e.target)){const nb=e.target.closest('[data-nav]'),db=e.target.closest('[data-d]');
    if(nb&&!nb.disabled){dp.m+=+nb.dataset.nav;if(dp.m<0){dp.m=11;dp.y--}if(dp.m>11){dp.m=0;dp.y++}dpDraw();el.querySelector(`[data-nav="${nb.dataset.nav}"]`)?.focus()}
    else if(db&&!db.disabled){const r=ranges[dp.i],i=dp.i,k=dp.k;r[k]=db.dataset.d;if(k==='t')r.now=db.dataset.d===todayStr();keepRanges();dpClose();drawRanges();$('ranges').querySelector(`.rng[data-i="${i}"] .dbtn[data-k="${k}"]`)?.focus({preventScroll:true})}
    return}
  if(!e.target.closest('.dbtn'))dpClose()},true);
document.addEventListener('change',e=>{if(!dp||!e.target.closest('#dpop'))return;const s=e.target.dataset.sel;if(s==='m')dp.m=+e.target.value;else dp.y=+e.target.value;if(monthDays(dp.y,dp.m)[0]>dp.max){[dp.y,dp.m]=ymOf(dp.max)}dpDraw();$('dpop').querySelector(`[data-sel="${s}"]`).focus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dp){e.stopPropagation();dpClose(true)}},true);
const rIv=r=>{const a=dnum(r.f),b=dnum(rEnd(r));return a!==null&&b!==null&&b>=a?[a,b]:null};
function rInfo(r,i){const t=L(),v=rIv(r);if(!r.f&&!rEnd(r))return '';if(!v)return `<em class="bad">${dnum(r.f)===null||dnum(rEnd(r))===null?t.calcBad:t.calcBack}</em>`;
  // days this period shares with the other periods
  const hit=[],ov=[];ranges.forEach((o,j)=>{if(j>=i)return;const w=rIv(o);if(!w)return;const a=Math.max(v[0],w[0]),b=Math.min(v[1],w[1]);if(b>=a){hit.push(dig(j+1));ov.push([a,b])}});
  let od=0;if(ov.length){ov.sort((x,y)=>x[0]-y[0]);let cs=ov[0][0],ce=ov[0][1];for(const[a,b]of ov.slice(1)){if(a>ce+1){od+=ce-cs+1;cs=a;ce=b}else ce=Math.max(ce,b)}od+=ce-cs+1}
  return `<b>${t.dayN(fmt(v[1]-v[0]+1))}</b>${od?`<small class="ovn">${t.ovRow(fmt(od),hit)}</small>`:''}`}
function calcResult(){const t=L(),d=calcDays();$('ranges').querySelectorAll('.rng').forEach(row=>{const i=+row.dataset.i;row.querySelector('.rd').innerHTML=rInfo(ranges[i],i)});
  const vs=ranges.map(rIv).filter(Boolean),sum=vs.reduce((a,v)=>a+v[1]-v[0]+1,0);
  let h=d===null?`<span class="cnone">${t.calcNone}</span>`:'';
  if(d!==null&&vs.length>1){h+=`<span class="cbrk">${t.calcBrk(vs.map(v=>fmt(v[1]-v[0]+1)).join(' + '),fmt(sum))}</span>`;if(sum>d)h+=`<span class="cov">${t.calcOv(fmt(sum-d))}</span>`}
  if(d!==null)h+=`<span class="ctot">${t.calcSum(fmt(d),fmt(d*5))}</span>`;
  $('calcRes').innerHTML=h;$('calcUse').disabled=!d||!(loaded&&col)}
$('ranges').addEventListener('change',e=>{const el=e.target,row=el.closest('.rng');if(!row)return;const r=ranges[+row.dataset.i];if(el.dataset.k==='now'){r.now=el.checked;if(!r.now&&!r.t)r.t=todayStr();keepRanges();drawRanges();$('ranges').querySelector(`.rng[data-i="${row.dataset.i}"] [data-k=now]`)?.focus();return}r[el.dataset.k]=el.value;keepRanges();calcResult()});
$('ranges').addEventListener('click',e=>{const d=e.target.closest('.dbtn');if(d){dpOpen(d);return}const b=e.target.closest('[data-rm]');if(!b)return;dpClose();if(ranges.length>1)ranges.splice(+b.dataset.rm,1);else ranges=[{f:'',t:'',now:false}];keepRanges();drawRanges()});
$('addRng').addEventListener('click',()=>{ranges.push({f:'',t:'',now:false});keepRanges();drawRanges();$('ranges').querySelector('.rng:last-child .dbtn')?.focus()});
const toggleCalc=v=>{calcOpen=v===undefined?!calcOpen:v;dpClose();if(calcOpen){setOpen=false;hit('screen_calc')}render();if(calcOpen)toPanel('calc')};
$('openCalc').addEventListener('click',()=>leaveSet(()=>toggleCalc(),$('openCalc')));
$('calcCal').addEventListener('click',e=>{const b=e.target.closest('button[data-cal]');if(!b||b.dataset.cal===cal)return;dpClose();cal=b.dataset.cal;try{localStorage.setItem('qadaa-cal',cal)}catch(x){}render()});
$('closeCalc').addEventListener('click',()=>{toggleCalc(false);$('openCalc').focus({preventScroll:true})});
$('calcUse').addEventListener('click',()=>{const d=calcDays();if(!d||!col)return;hit('calc_use');dpClose();const before={};P.forEach(p=>{before[p]={...st[p]};st[p]={remaining:d,done:st[p].done};save(p)});const sy=scrollY;calcOpen=false;render();$('openCalc').focus({preventScroll:true});toTop(sy);toast(L().calcSaved(fmt(d)),()=>{P.forEach(p=>{st[p]=before[p];save(p)});render()},true)});
{const _r1=render;render=function(){_r1();$('calc').hidden=!calcOpen;$('openCalc').setAttribute('aria-expanded',calcOpen);if(setOpen)calcOpen=false,$('calc').hidden=true;if(calcOpen)drawRanges()}}
