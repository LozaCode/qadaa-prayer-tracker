// The fasting page and its counter, and the switch between Prayers and Fasting.
/* ---------- fasting: its own page and counter, apart from the prayers ---------- */
// fast.list = days still owed from each Ramadan (y is the Hijri year, 0 when only a total was typed).
// fast.days = the days fasted as qadaa, each with the Ramadan it was taken from, so unmarking gives it back to the same one.
const HJ=(()=>{try{const f=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'});return f.resolvedOptions().calendar.startsWith('islamic')?f:null}catch(e){return null}})();
const hijC=new Map();
// the Hijri date of a day, or null in a browser that doesn't know the calendar
function hij(k){if(!HJ)return null;if(!hijC.has(k)){const o={};HJ.formatToParts(new Date(k+'T12:00Z')).forEach(p=>o[p.type]=parseInt(p.value,10));hijC.set(k,{y:o.year,m:o.month,d:o.day})}return hijC.get(k)}
// days a make-up fast can't be on: Ramadan itself, both Eids and the three days after Eid al-Adha
function noFast(k){const h=hij(k);return !h?'':h.m===9?'fRam':h.m===10&&h.d===1?'fFitr':h.m===12&&h.d===10?'fAdha':h.m===12&&h.d>10&&h.d<14?'fTash':''}
let ramC=null;
// the coming Ramadan: its Hijri year, its first day and how many days are left until it (0 while it is Ramadan)
function nextRam(){
  const k=todayStr(),h=hij(k);if(!h)return null;if(ramC&&ramC.day===k)return ramC;
  if(h.m===9)return ramC={day:k,y:h.y,k:addDay(k,1-h.d),n:0,d:h.d};
  for(let i=1;i<360;i++){const x=addDay(k,i),a=hij(x);if(a.m===9)return ramC={day:k,y:a.y,k:x,n:i}}
  return null;
}
const ramG=y=>Math.floor((y-1/3)*.970224+622.54); // the Gregorian year a Ramadan starts in
const lastRam=()=>{const h=hij(todayStr());return h?(h.m>=9?h.y:h.y-1):Math.floor((new Date().getFullYear()-622.54)/.970224+1/3)};
// a Ramadan set to "feed only" on the feeding page isn't made up by fasting, so its days stay in the list but out of this counter
const feedOnly=y=>feed.mode[y]===2,toFast=list=>list.reduce((a,r)=>a+(feedOnly(r.y)?0:r.n),0);
const fLeftN=()=>toFast(fast.list),fAny=()=>fast.list.some(r=>r.n),fDoneN=()=>Object.keys(fast.days).length;
const fFresh=()=>!fAny()&&!fDoneN();
const fWeek=()=>{const k=todayStr(),b=(new Date(k+'T12:00Z').getUTCDay()+1)%7;let n=0;for(let i=0;i<7;i++)if(fast.days[addDay(k,i-b)]!==undefined)n++;return n}; // Saturday to Friday
const ramName=y=>L().fRamN(dig(ramG(y))); // people know a Ramadan by its Gregorian year; the Hijri one goes under it
// a list of Ramadans changed so that it adds up to v days: the change goes to the latest Ramadan, then to the one before it, 30 days at most in each
const F_MAX=3000;
function fSpread(list,v){
  const fed=list.filter(r=>feedOnly(r.y)),rows=list.filter(r=>!feedOnly(r.y)).map(r=>({...r})),made={};Object.values(fast.days).forEach(y=>made[y]=(made[y]||0)+1);
  let d=v-rows.reduce((a,r)=>a+r.n,0);
  for(let y=lastRam();d>0;y--){if(feedOnly(y))continue;let r=rows.find(r=>r.y===y);const k=Math.min(d,Math.max(0,30-(made[y]||0)-(r?r.n:0)));if(!k)continue;if(!r)rows.push(r={y,n:0});r.n+=k;d-=k}
  rows.sort((a,b)=>b.y-a.y);
  for(const r of rows){if(d>=0)break;const k=Math.min(r.n,-d);r.n-=k;d+=k}
  return [...rows,...fed].sort((a,b)=>b.y-a.y);
}
// totals saved before 26 December had no Ramadan (y 0): they move to the latest one
function fNoYear(){
  if(!fast.list.some(r=>!r.y)&&!Object.values(fast.days).includes(0))return;
  const n=fLeftN(),top=lastRam();fast={...fast,days:Object.fromEntries(Object.entries(fast.days).map(([k,y])=>[k,y||top]))};
  fast.list=fSpread(fast.list.filter(r=>r.y),n);
}
let fM=null,fSet=null; // the month shown; the Set days panel while it is open

function fDo(next,msg,big){
  const was=fast;fast=next;persist(true);render();
  toast(msg||'',()=>{fast=was;fSet=null;persist(true);render()},!!big,fHist);
}
function fUndo(){const f=fHist.pop();if(!f)return;document.querySelectorAll('.ffly').forEach(x=>x.remove());hit('undo');undoFn=null;$('toast').classList.remove('on');f()}
function fMark(k,late=0){
  const days={...fast.days},on=days[k]!==undefined,list=fast.list.map(r=>({...r}));
  if(on){const y=days[k];delete days[k];const r=list.find(r=>r.y===y);if(r)r.n++;else list.push({y,n:1})}
  else{if(k>todayStr()||noFast(k))return;const r=list.filter(r=>r.n>0&&!feedOnly(r.y)).sort((a,b)=>a.y-b.y)[0];if(!r)return;r.n--;days[k]=r.y;hit('fast_day')} // the oldest Ramadan first
  const w=fWeek(),y=days[k];fDo({...fast,list,days});if(on)return;
  // a Ramadan finished, all of them finished, or the week's goal reached
  const t=L(),fin=!fLeftN()?t.fFinAll:!list.find(r=>r.y===y).n?t.fFin(ramName(y)):'';
  if(fin||(w<fast.goal&&fWeek()>=fast.goal))setTimeout(()=>{if(fast.days[k]!==undefined)cheer(fin)},late)
}
function fMiss(){fDo({...fast,list:fSpread(fast.list,Math.min(F_MAX,fLeftN()+1))})}

/* Set days */
const fRows=()=>[{y:lastRam(),n:0}];
function fOpen(){
  fDrag.at=null;
  // the last Ramadan is always in the list
  const own=fast.list.filter(r=>r.n>0).map(r=>({...r})).sort((a,b)=>b.y-a.y);if(own.length&&!own.some(r=>r.y===lastRam()))own.unshift(...fRows());
  fSet={mode:0,y:lastRam(),rows:own.length?own:fRows(),dirty:false};
}
// the days of a Ramadan, from its first to its last
const ramKC=new Map();
function ramKeys(y){
  if(!HJ)return [];if(ramKC.has(y))return ramKC.get(y);
  const about=new Date(Math.round(1948439.5+(y-1)*354.36707+236-2440587.5)*864e5+432e5).toISOString().slice(0,10),is=k=>{const h=hij(k);return h.y===y&&h.m===9},out=[];
  for(let i=-12;i<45;i++){const k=addDay(about,i);if(is(k))out.push(k);else if(out.length)break}
  ramKC.set(y,out);return out;
}
// the days picked on the calendar that are still owed. The first ones are made up first; a count entered by hand can have more days than dates
const fPicks=r=>r&&r.n&&r.d?r.d.slice(-r.n):[];
const fRow=y=>fSet.rows.find(r=>r.y===y);
const fSum=()=>fSet.rows.reduce((a,r)=>a+r.n,0);
const fClose=()=>{fSet=null;render()};
const fLeave=(fn,back)=>{const go=()=>{fSet=mSet=null;mEdit='';fn()};(fSet&&fSet.dirty)||(mSet&&mSet.dirty)?ask('leaveQ','leaveP','leaveYes',go,back,'leaveNo'):go()};
function fSave(){
  const n=fSum();if(!n&&fFresh())return;hit('fast_set');
  const list=fSet.rows.filter(r=>r.n>0).map(r=>({...r}));
  fSet=null;fDo({...fast,list},L().fSetDone,true);scrollTo(0,0);
}
// Clear empties the boxes, and the saved days left with them. The days already made up stay
function fClear(back){
  const empty=()=>{const rows=fRows();fDrag.at=null;fSet={mode:fSet.mode,y:fSet.y,rows,dirty:false}};
  if(!fAny()){empty();render();return}
  ask('fClrQ','fClrP','clrYes',()=>{empty();fDo({...fast,list:[]},L().fClrDone,true)},back);
}
function fReset(back){ask('fResetQ','fResetP','resetYes',()=>{fSet=null;fM=null;fDo({...fast,list:[],days:{}},L().fResetDone,true)},back)}

/* drawing */
const FMOON='<svg class="fmoon" viewBox="0 0 60 60" aria-hidden="true"><path d="M37 14a17 17 0 1 0 10 25A14 14 0 0 1 37 14z" fill="#f4f1dc"/></svg>',CHEV='<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const UNDO='<svg class="ua" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M7 5L3 9l4 4M3.5 9H12a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function fRamHtml(){
  const t=L(),r=nextRam();if(!r)return '';
  return `<div class="fram">${FMOON}<span><b>${ramName(r.y)}</b><small>${r.n?t.fNext:t.fNow} · ${t.fAH(dig(r.y))}</small></span><span class="e"><b>${r.n?dLabel(r.k,{day:'numeric',month:'short'}):t.fDayN(fmt(r.d))}</b>${r.n?`<small>${t.fIn(fmt(r.n))}</small>`:''}</span></div>`;
}
function fPace(){
  const t=L(),r=nextRam(),left=fLeftN(),g=fast.goal;if(!left)return fAny()?t.mFedNote:t.fAll;if(!r||!r.n)return '';
  let n=0;for(let i=fast.days[todayStr()]!==undefined?1:0;i<r.n;i++)if(!noFast(addDay(todayStr(),i)))n++; // days that can still be fasted before Ramadan
  const can=Math.min(n,Math.floor(n/7)*g+Math.min(g,n%7));return can>=left?t.fPaceOk(fmt(g)):t.fPaceNo(fmt(g),fmt(left-can));
}
// phones show only the chosen goal; Edit opens the seven choices in the same place
let fGOpen=false;
const fGoalCtl=()=>fGOpen?fGoalHtml():`<span class="fg1"><b>${fmt(fast.goal)}</b><button type="button" class="iconbtn" data-f="gedit" aria-label="${L().edit}: ${L().fGoal}" title="${L().edit}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13.6 3.2a2 2 0 0 1 2.8 2.8l-9.2 9.2-3.7.9.9-3.7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button></span>`;
function fGoalOpen(on){
  if(fGOpen===on)return;fGOpen=on;const c=document.querySelector('.fgctl');if(!c)return;
  c.innerHTML=fGoalCtl();fAn(c,[{opacity:0},{opacity:1}],180);
}
document.addEventListener('pointerdown',e=>{if(fGOpen&&!e.target.closest('.fgctl'))fGoalOpen(false)});
document.addEventListener('keydown',e=>{if(fGOpen&&e.key==='Escape'){fGoalOpen(false);const b=document.querySelector('[data-f=gedit]');if(b)b.focus()}});
const fGoalHtml=()=>`<span class="seg" role="radiogroup" aria-label="${L().fGoal}">${[1,2,3,4,5,6,7].map(n=>`<button type="button" role="radio" aria-checked="${n===fast.goal}" data-f="goal" data-n="${n}">${fmt(n)}</button>`).join('')}</span>`;
function fCalHtml(){
  const t=L(),loc=lang==='ar'?'ar-EG':'en-US',y=fM.getFullYear(),m=fM.getMonth(),today=todayStr(),first=(new Date(y,m,1).getDay()+1)%7,n=new Date(y,m+1,0).getDate(),left=fLeftN(),now=new Date();
  let h='',c=0;
  for(let i=0;i<7;i++)h+=`<span class="wd" aria-hidden="true">${new Intl.DateTimeFormat(loc,{weekday:lang==='ar'?'narrow':'short'}).format(new Date(2024,0,6+i))}</span>`;
  h+='<i></i>'.repeat(first);
  for(let d=1;d<=n;d++){const k=ds(new Date(y,m,d)),on=fast.days[k]!==undefined,no=noFast(k);if(on)c++;
    h+=`<button type="button" data-f="day" data-k="${k}" class="${on?'on':''}${k===today?' now':''}${no?' no':''}" aria-pressed="${on}" ${!on&&(k>today||no||!left)?'disabled':''} ${no?`title="${t[no]}"`:''} aria-label="${dLabel(k,{dateStyle:'full'})}${no?'. '+t[no]:''}">${fmt(d)}</button>`}
  return `<div class="fchead"><div><h2>${new Intl.DateTimeFormat(loc,{month:'long',year:'numeric'}).format(fM)}</h2><small>${t.fMonth(fmt(c))}</small></div><b class="fcl">${t.fLeftIn(fmt(left))}</b><span class="fnav"><button type="button" data-f="prev" aria-label="${t.calPrev}">${CHEV}</button><button type="button" data-f="next" aria-label="${t.calNext}" ${y>now.getFullYear()||(y===now.getFullYear()&&m>=now.getMonth())?'disabled':''}>${CHEV}</button></span></div><div class="fcal">${h}</div>`;
}
const fOwe=y=>feedOnly(y)?0:(fast.list.find(r=>r.y===y)||{n:0}).n; // days of a Ramadan still to fast
function fListHtml(){
  const t=L(),made={};Object.values(fast.days).forEach(y=>made[y]=(made[y]||0)+1);
  const ys=[...new Set([...fast.list.filter(r=>r.n&&!feedOnly(r.y)).map(r=>r.y),...Object.keys(made).map(Number)])].sort((a,b)=>b-a);
  return !ys.length&&mqP.matches?'':`<div class="flist${ys.length>3?' many':ys.length>2?' n3':''}" role="group" aria-label="${t.fEach}"><h2>${t.fEach}</h2>${ys.map(y=>{const n=fOwe(y),d=made[y]||0;return `<div class="fl${n?'':' fin'}" data-y="${y}"><span>${ramName(y)}${y?`<small>${dig(y)}</small>`:''}</span><span class="phbar"><i style="width:${d/(n+d)*100}%"></i></span><b>${n?t.fLeftIn(fmt(n)):CK+t.fDoneIn}</b></div>`}).join('')}</div>`;
}
// the day or days last pressed on the calendar, in both calendars
function fHij(over){
  const t=L(),keys=ramKeys(fSet.y),at=over?[over,over]:fDrag.at||[1,1],[a,b]=at.map(x=>Math.min(x,keys.length)),k1=keys[a-1],k2=keys[b-1],join=(x,y)=>x===y?x:x+' – '+y;
  const g=k=>dLabel(k,{day:'numeric',month:'short'}),yr=k=>dig(+k.slice(0,4)),line=(d,y)=>`<span>${d}</span><i>${lang==='ar'?' ':', '}</i><span>${y}</span>`;
  return [line(join(g(k1),g(k2)),join(yr(k1),yr(k2))),line(F_MOON+t.fRamS(join(fmt(a),fmt(b))),dig(fSet.y))];
}
// every Ramadan that has days, with the open one in bold, then the total
function fSumsHtml(){
  const t=L(),y=fSet.y,list=fSet.rows.filter(r=>r.n&&r.y!==y).concat({y,n:(fRow(y)||{n:0}).n}).sort((a,b)=>b.y-a.y);
  return `<div class="rlist">${list.map(r=>`<div class="${r.y===y?'cur':''}"><span>${ramName(r.y)}:</span> <span>${t.dayN(fmt(r.n))}</span></div>`).join('')}</div><div class="rtot"><span>${t.fSum}</span> <b id="rAll">${t.dayN(fmt(fSum()))}</b></div>`;
}
const fHint=()=>{const t=L(),r=fRow(fSet.y),n=r?r.n-fPicks(r).length:0;return n>0?t.fNoDate(t.dayN(fmt(n))):t.fSetC};
// one Ramadan as a calendar: the date, and under it a crescent with the day of Ramadan
const F_MOON='<svg class="mn" viewBox="0 0 24 24" width="10" height="10" aria-hidden="true"><path d="M15.5 3a9.3 9.3 0 1 0 6 14.2A7.8 7.8 0 0 1 15.5 3z" fill="currentColor"/></svg>';
function fPickHtml(){
  const t=L(),loc=lang==='ar'?'ar-EG':'en-US',y=fSet.y,keys=ramKeys(y),on=fPicks(fRow(y)),today=todayStr(),first=(new Date(keys[0]+'T12:00Z').getUTCDay()+1)%7,md={day:'numeric',month:'short'};
  let h='';
  for(let i=0;i<7;i++)h+=`<span class="wd" aria-hidden="true">${new Intl.DateTimeFormat(loc,{weekday:lang==='ar'?'narrow':'short'}).format(new Date(2024,0,6+i))}</span>`;
  h+='<i></i>'.repeat(first)+keys.map((k,i)=>`<button type="button" data-f="pick" data-r="${i+1}" class="${on.includes(i+1)?'on':''}" aria-pressed="${on.includes(i+1)}" ${k>today?'disabled':''} aria-label="${dLabel(k,{dateStyle:'full'})}, ${t.fRamDay(fmt(i+1))}"><b>${fmt(+k.slice(8))}</b><small>${F_MOON}${fmt(i+1)}</small></button>`).join('');
  return `<div class="rcal"><div class="fchead"><div><h4 aria-level="3">${ramName(y)}</h4><small>${dLabel(keys[0],md)} – ${dLabel(keys[keys.length-1],md)}</small></div><span class="fnav"><button type="button" data-f="rprev" aria-label="${t.fRamPrev}" ${y<=lastRam()-80?'disabled':''}>${CHEV}</button><button type="button" data-f="rnext" aria-label="${t.fRamNext}" ${y>=lastRam()?'disabled':''}>${CHEV}</button></span></div><div class="fcal rgrid">${h}</div><p class="rkey">${F_MOON}${t.fNumR}</p></div>
   <div class="rside"><p id="fHint" class="${fHint()===t.fSetC?'std':''}">${fHint()}</p><div class="rhij"><span id="rG">${fHij()[0]}</span><span id="rH">${fHij()[1]}</span></div><div class="rsum" id="rSum">${fSumsHtml()}</div></div>`;
}
function fSetHtml(){
  const t=L(),fresh=fFresh();
  const box=(id,n,lbl)=>`<span class="stp"><button type="button" class="sb" data-f="step" data-i="${id}" data-d="-1" tabindex="-1" aria-hidden="true" ${n?'':'disabled'}>−</button><input id="f-${id}" name="f-${id}" data-i="${id}" type="text" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="${dig(0)}" value="${n?dig(n):''}" aria-label="${lbl}"><button type="button" class="sb" data-f="step" data-i="${id}" data-d="1" tabindex="-1" aria-hidden="true">+</button></span>`;
  return `<form class="setup fset" id="fForm" data-mode="${fSet.mode}" novalidate><div class="sethead"><h3 aria-level="2">${t.fSetH}</h3>${fresh?'':`<button type="button" data-f="close">${t.close}</button>`}</div><span class="seg fmode" role="radiogroup" aria-label="${t.fModeL}">${[[0,t.fByRam],...(HJ?[[1,t.fByCal]]:[])].map(([n,x])=>`<button type="button" role="radio" aria-checked="${n===fSet.mode}" data-f="mode" data-n="${n}">${x}</button>`).join('')}</span>${fSet.mode?fPickHtml():`<p>${t.fSetP}</p>`}
   ${fSet.mode?'':`<div class="frows">${fSet.rows.map((r,i)=>`<div class="frow"><span>${ramName(r.y)}${r.y?`<small>${dig(r.y)}${feedOnly(r.y)?' · '+t.mFeed:''}</small>`:''}</span>${box(i,r.n,ramName(r.y))}${r.y===lastRam()?'<i class="norm"></i>':`<button type="button" class="rm" data-f="rm" data-i="${i}" aria-label="${t.fRm(ramName(r.y))}" title="${t.fRm(ramName(r.y))}"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></button>`}</div>`).join('')}</div><button type="button" class="addrng" data-f="more">${t.fMore}</button><div class="frow fsum"><span class="fx"><span>${t.fSum}</span><b id="fSum">${fmt(fSum())}</b><span id="fSumW">${t.fDayW(fSum())}</span></span><i></i></div>`}
   <div class="acts"><button type="submit" class="go" id="fSaveB" ${fresh&&!fSum()?'disabled':''}>${t.fSaveB}</button><button type="button" class="clr" data-f="clear" ${fSum()||fAny()?'':'disabled'}>${t.clearBtn}</button></div></form>`;
}
function fRender(force){
  const R=document.documentElement,on=view==='fast',t=L();
  document.querySelectorAll('#viewSw button,#fdSw button').forEach(b=>b.setAttribute('aria-checked',b.dataset.view===view));
  if(!on){fWas=null;return}fNoYear();
  document.querySelector('header h1').textContent=t.fTitle;document.querySelector('header .sub[data-t=tag]').textContent=t.fTag;
  const fresh=fFresh();if(fresh&&!fSet)fOpen();
  if(!fM){const n=new Date();fM=new Date(n.getFullYear(),n.getMonth(),1)}
  const a=document.activeElement,box=$('fast'),had=a&&(box.contains(a)||$('fBar').contains(a))?a:null,typing=had&&had.tagName==='INPUT';
  if(typing&&!force)return; // don't lose a number being typed
  const key=had&&(had.id?'#'+had.id:['f','k','n','i','d'].filter(x=>had.dataset[x]!==undefined).map(x=>`[data-${x}="${had.dataset[x]}"]`).join(''));
  const left=fSet?toFast(fSet.rows):fLeftN(),done=fDoneN(),pc=left+done?done/(left+done)*100:0,k=todayStr(),tOn=fast.days[k]!==undefined,no=noFast(k),phone=mqP.matches;
  const go=tOn?['done',t.fTodayDone]:no?['off',t.fNoToday]:!left?['off',fAny()?t.mNoFast:t.fAllShort]:['',t.fBtn],note=no?t[no]:fPace();
  R.classList.toggle('ffresh',!!fSet);
  const undo=!fHist.length;
  if(phone){
    box.innerHTML=fSet?fRamHtml()+fSetHtml():`${fRamHtml()}
     <div class="fhero"><div><b>${fmt(left)}</b><span class="u"><b>${t.fUnit(left)}</b>${t.fToMake(left)}</span></div><div class="m"><b>${fmt(done)}</b><span>${t.fMade}</span></div><div class="phbar"><i style="width:${pc}%"></i></div></div>
     <div class="fgbox"><div class="fgoal"><div><b>${t.fGoal}</b><small>${t.phOf(fmt(fWeek()),fmt(fast.goal))}</small></div><span class="fgctl">${fGoalCtl()}</span></div><p class="fpace${no?' why':''}">${note}</p></div>
     <div class="fcard">${fCalHtml()}</div>${fListHtml()}
     <div class="fbtns"><button type="button" class="setbtn" data-f="set">${t.fSetB}</button><button type="button" class="resetbtn" data-f="reset">${t.fResetB}</button><button type="button" class="miss" data-f="miss">${t.fMiss}</button></div>`;
    $('fBar').innerHTML=`<button type="button" id="fGo" class="${go[0]}" data-f="today" ${go[0]?'disabled':''}>${go[0]==='off'?'':CK}<b>${go[1]}</b></button><button type="button" id="fBack" data-f="undo" aria-label="${t.undo}" ${undo?'disabled':''}>${$('phUndo').innerHTML}</button>`;
  }else{
    box.innerHTML=`<div class="total ftotal"><div><div class="fcnt"><div class="big">${fmt(left)}</div><b>${t.fUnit(left)}</b></div><div class="lbl">${t.fToMake(left)}</div></div><div><div class="strip"><i style="width:${pc}%;background:var(--green)"></i></div><div class="legend"><span>${t.fOf(fmt(done),fmt(left+done))}</span></div><div class="actrow"><div class="actbtns"><button type="button" class="setbtn" data-f="set" aria-expanded="${!!fSet}">${t.fSetB}</button><button type="button" class="resetbtn" data-f="reset" ${fresh?'disabled':''}>${t.fResetB}</button></div><p class="nowline">${$('nowLine').innerHTML}</p></div></div></div>
     ${fSet?fSetHtml():`<div class="fpanel"><b>${t.fGoal}</b>${fGoalHtml()}<span class="ftxt"><span>${t.fWeekU} <b>${t.phOf(fmt(fWeek()),fmt(fast.goal))}</b></span><span>${note}</span></span><span class="fact2"><button type="button" class="pray ${go[0]}" id="fGo" data-f="today" ${go[0]?'disabled':''}>${go[0]==='done'?CK:''}${go[1]}</button><button type="button" class="fmiss" data-f="miss">${t.fMiss}</button><button type="button" class="allundo" data-f="undo" ${undo?'disabled':''}>${UNDO}${t.undo}</button></span></div>
     <div class="fgrid"><div class="fcard">${fCalHtml()}</div><div class="fside">${fRamHtml()}${fListHtml()}</div></div>`}`;
    $('fBar').innerHTML='';
  }
  fMove();
  if(key){const e=document.querySelector(`#fast ${key}:not(:disabled),#fBar ${key}:not(:disabled)`)||(had.dataset.f&&document.querySelector('#fast [data-f=set],#fast h3'));if(e){e.focus({preventScroll:true});if(typing&&e.setSelectionRange)e.setSelectionRange(9,9)}}
}
// Same moves as on the prayers side: only what just changed is animated
let fWas=null;
const fCalm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const fAn=(el,frames,ms=300,delay=0)=>el&&!fCalm()?el.animate(frames,{duration:ms,delay,easing:'cubic-bezier(.2,.8,.2,1)',fill:delay?'backwards':'none'}):null;
function fMove(){
  const made={};Object.values(fast.days).forEach(y=>made[y]=(made[y]||0)+1);const part={};[...fast.list.map(r=>r.y),...Object.keys(made).map(Number)].forEach(y=>{const n=fOwe(y),d=made[y]||0;part[y]=[n,n+d?d/(n+d)*100:0]});
  const left=fSet?toFast(fSet.rows):fLeftN(),done=fDoneN(),now={left,done,pc:left+done?done/(left+done)*100:0,days:fast.days,part,goal:fast.goal,m:+fM,set:!!fSet,mode:fSet?fSet.mode:0,ry:fSet?fSet.y:0,rows:fSet?fSet.rows.map(r=>r.y):[],lang,phone:mqP.matches},was=fWas;fWas=now;
  if(!was||was.lang!==lang||was.phone!==now.phone||fCalm())return;
  const Q=x=>document.querySelector(x),x=document.documentElement.dir==='rtl'?-1:1,rise=[{opacity:0,transform:'translateY(14px) scale(.98)'},{opacity:1,transform:'none'}];
  if(was.set!==now.set){fAn(Q('.setup.fset'),rise,340);['.fhero','.fgbox','.fcard','.fside','.flist','.fbtns','.fpanel'].forEach((q,i)=>fAn(Q('#fast '+q),rise,320,i*35));
    // the calendar fills in day by day, from the first corner to the last
    if(!now.set)document.querySelectorAll('.fcal [data-k]').forEach(b=>{const i=[...b.parentNode.children].indexOf(b)-7,on=b.classList.contains('on');fAn(b,[{opacity:0,transform:`scale(${on?.3:.6})`},...(on?[{transform:'scale(1.12)',offset:.7}]:[]),{}],on?460:340,140+(i%7+Math.floor(i/7))*45)});
    fAn($('fBar'),[{opacity:0},{opacity:1}],260)}
  if(was.set&&now.set){
    if(was.mode!==now.mode){fAn(Q(now.mode?'.rcal':'.frows'),[{opacity:0,transform:`translateX(${(now.mode>was.mode?28:-28)*x}px)`},{opacity:1,transform:'none'}],260);fAn(Q('.fmode [aria-checked=true]'),[{backgroundColor:'transparent'},{}],200)}
    else if(now.mode){if(was.ry!==now.ry)fAn(Q('.rgrid'),[{opacity:0,transform:`translateX(${(now.ry>was.ry?30:-30)*x}px)`},{opacity:1,transform:'none'}],280)}
    else now.rows.forEach((y,i)=>{if(!was.rows.includes(y)){const el=document.querySelectorAll('.frows .frow')[i];fAn(el,[{opacity:0,transform:'translateY(-10px) scale(.97)'},{opacity:1,transform:'none'}],300)}});
  }
  if(now.set)return;
  if(was.m!==now.m)fAn(Q('.fcal'),[{opacity:0,transform:`translateX(${(now.m>was.m?30:-30)*x}px)`},{opacity:1,transform:'none'}],280);
  if(was.set)return;
  if(was.goal!==now.goal)fAn(Q('#fast [data-f=goal][aria-checked=true],.fg1 b'),[{backgroundColor:'transparent',transform:'scale(.9)'},{}],220);
  document.querySelectorAll('.fcal [data-k]').forEach(b=>{const k=b.dataset.k,a=was.days[k]!==undefined,c=now.days[k]!==undefined;if(a!==c)b.classList.add(c?'just':'back')});
  if(was.left!==now.left){const b=Q('.fhero>div>b,.ftotal .big');b.classList.add(now.left<was.left?'down':'up');b.dataset.hit=(now.left>was.left?'+':'−')+fmt(Math.abs(now.left-was.left))}
  if(was.done!==now.done){const m=Q('.fhero .m b');if(m)m.classList.add('bump')}
  if(was.pc!==now.pc)fAn(Q('.fhero .phbar i,.ftotal .strip i'),[{width:was.pc+'%'},{width:now.pc+'%'}],700,fLate);
  Object.keys(part).forEach(y=>{const a=was.part[y],c=part[y],row=Q(`.fl[data-y="${y}"]`);if(!a||!row)return;if(a[1]!==c[1])fAn(row.querySelector('.phbar i'),[{width:a[1]+'%'},{width:c[1]+'%'}],700,fLate);if(a[0]&&!c[0])row.classList.add('just')});
  const k=todayStr(),t0=was.days[k]!==undefined,t1=now.days[k]!==undefined;if(!t0&&t1)$('fGo').classList.add('just');
  if(now.left>was.left&&now.done===was.done){const b=Q('#fast [data-f=miss]');if(b)b.classList.add('go')}
}
// "I fasted a qadaa today": a crescent rises from the button and lands on today in the calendar.
// The day is saved at once; the calendar and the numbers show it when the crescent lands
let fLate=0;
const F_FLY=930;
function fFly(k){
  if(fCalm()){fMark(k);return}
  fM=null;const Q=x=>document.querySelector(x),texts=['.fhero>div>b','.ftotal .big','.fhero .m b','.fcl','.fchead small','.fgoal small','.ftxt b','.ftotal .legend'],old=texts.map(x=>Q(x)&&Q(x).innerHTML);
  const a=$('fGo').getBoundingClientRect();
  fLate=F_FLY;try{fMark(k,F_FLY+350)}finally{fLate=0}
  const day=Q(`.fcal [data-k="${k}"]`);if(!day||fast.days[k]===undefined)return;
  const held=texts.map((x,i)=>{const el=Q(x);if(!el||old[i]===null||el.innerHTML===old[i])return null;const html=el.innerHTML,cls=['down','bump'].filter(c=>el.classList.contains(c));el.classList.remove(...cls);el.innerHTML=old[i];return ()=>{el.innerHTML=html;el.classList.add(...cls)}}).filter(Boolean);
  day.classList.remove('on','just');
  const b=day.getBoundingClientRect(),x0=a.left+a.width/2,y0=a.top+a.height/2,x1=b.left+b.width/2,y1=b.top+b.height/2,cx=(x0+x1)/2,cy=Math.max(10,Math.min(y0,y1)-110),at=p=>[(1-p)**2*x0+2*(1-p)*p*cx+p*p*x1,(1-p)**2*y0+2*(1-p)*p*cy+p*p*y1];
  const box=document.createElement('div');box.className='ffly';box.setAttribute('aria-hidden','true');
  const add=(html,css)=>{const d=document.createElement('i');d.innerHTML=html;d.style.cssText=css;box.append(d);return d};
  for(let i=1;i<9;i++){const [x,y]=at(i/9),z=8+i%3*3;add(`<svg viewBox="0 0 24 24" width="${z}" height="${z}"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="#f0a818"/></svg>`,`left:${x-z/2}px;top:${y-z/2}px`).animate([{opacity:0,transform:'scale(0)'},{opacity:1,transform:'none',offset:.35},{opacity:0,transform:'translateY(12px) scale(.3)'}],{duration:750,delay:i*100,fill:'both'})}
  const moon=add('<svg viewBox="0 0 24 24" width="44" height="44"><path d="M15.5 3a9.3 9.3 0 1 0 6 14.2A7.8 7.8 0 0 1 15.5 3z" fill="#f6d98a" stroke="#c98d1c" stroke-width=".8"/></svg>','left:-22px;top:-22px');
  moon.animate(Array.from({length:25},(_,i)=>{const p=i/24,[x,y]=at(p);return {transform:`translate(${x}px,${y}px) rotate(${-50+p*50}deg) scale(${p<.35?.3+p*2.3:1.1-(p-.35)*.7})`,opacity:Math.min(1,p*6)}}),{duration:F_FLY,easing:'cubic-bezier(.45,.05,.55,1)',fill:'both'});
  document.body.append(box);
  setTimeout(()=>{moon.animate([{opacity:1},{opacity:0}],{duration:120,fill:'forwards'});if(day.isConnected){day.classList.add('on','just');held.forEach(f=>f())}},F_FLY);
  setTimeout(()=>box.remove(),F_FLY+800);
}
// removing a Ramadan closes its own row and leaves the rest of the panel as it is, so quick presses don't make it jump
function fCut(el){
  if(el.classList.contains('gone'))return;const r=fSet.rows[+el.querySelector('.rm').dataset.i],box=el.parentNode;
  fSet.rows=fSet.rows.filter(x=>x!==r);if(r.n)fSet.dirty=true;el.classList.add('gone');el.inert=true;
  // the next × slides under the pointer: it stays grey until the pointer moves
  box.classList.add('cut');setTimeout(()=>window.addEventListener('pointermove',()=>box.classList.remove('cut'),{once:true}),260);
  const left=[...box.querySelectorAll('.frow:not(.gone)')];
  left.forEach((x,i)=>{x.querySelectorAll('[data-i]').forEach(e=>e.dataset.i=i);const n=x.querySelector('input');n.id=n.name='f-'+i});
  if(fWas)fWas.rows=fSet.rows.map(x=>x.y);fShow();(box.querySelector('.frow:not(.gone) .rm')||document.querySelector('.fset .addrng')).focus({preventScroll:true});
  const row=el.offsetHeight,gap=left.length?parseFloat(getComputedStyle(box).rowGap)||0:0,a=fAn(el,[{height:row+'px'},{height:0,marginBottom:-gap+'px'}],220);
  // no scroll bar while the row closes, if the rows that stay all fit
  if(left.reduce((h,x)=>h+x.offsetHeight+gap,-gap)<=box.clientHeight+1)box.classList.add('fits');
  const end=()=>{el.remove();if(!box.querySelector('.gone'))box.classList.remove('fits')};
  // the row itself is hidden at once, so the ones below never slide over it, and it stays closed until it is removed
  if(a){Object.assign(el.style,{height:0,marginBottom:-gap+'px'});a.finished.then(end,()=>{})}else end();
}
function fClick(e){
  const b=e.target.closest('[data-f]');if(!b||b.disabled)return;const f=b.dataset.f,k=todayStr();
  if(f==='today'){if(fast.days[k]===undefined)fFly(k)}
  else if(f==='day')fMark(b.dataset.k);
  else if(f==='undo')fUndo();
  else if(f==='miss')fMiss();
  else if(f==='goal'){const g=+b.dataset.n;const was=fGOpen;if(g!==fast.goal){fGOpen=false;fDo({...fast,goal:g})}else fGoalOpen(false);const e=was&&document.querySelector('[data-f=gedit]');if(e)e.focus({preventScroll:true})}
  else if(f==='gedit'){fGoalOpen(true);document.querySelector('.fgctl [aria-checked=true]').focus({preventScroll:true})}
  else if(f==='prev'||f==='next'){fM=new Date(fM.getFullYear(),fM.getMonth()+(f==='next'?1:-1),1);fRender()}
  else if(f==='set'){if(fSet){if(!fFresh())fLeave(fClose,b)}else{fOpen();render();scrollTo(0,0)}}
  else if(f==='close')fLeave(fClose,b);
  else if(f==='reset')fReset(b);
  else if(f==='more'){const has=y=>fSet.rows.some(r=>r.y===y);let y=lastRam();while(has(y))y--; // the newest one that isn't in the list
    fSet.rows=[...fSet.rows,{y,n:0}].sort((a,b)=>b.y-a.y);fRender()}
  else if(f==='rm')fCut(b.closest('.frow'));
  else if(f==='clear')fClear(b);
  else if(f==='rprev'||f==='rnext'){fSet.y+=f==='rnext'?1:-1;fDrag.at=null;fRender()}
  else if(f==='pick'){if(!fDrag.done){const d=+b.dataset.r,on=fPicks(fRow(fSet.y));fDrag.at=[d,d];fPick(on.includes(d)?on.filter(x=>x!==d):[...on,d])}} // keyboard and screen readers; a pointer is handled below
  else if(f==='mode'){const v=+b.dataset.n;if(v===fSet.mode)return;fSet.mode=v;fRender()}
}
const fVal=i=>fSet.rows[i].n;
// a Ramadan has 30 days at most
function fType(i,v){v=Math.min(v,30);fSet.rows[i].n=v;fSet.dirty=true;document.querySelector(`.fset [data-i="${i}"][data-d="-1"]`).disabled=!v;fShow()}
// the totals and buttons that follow any change in the panel
function fHijShow(over){if(!$('rH'))return;const [g,h]=fHij(over);$('rG').innerHTML=g;$('rH').innerHTML=h}
function fShow(){
  const t=L(),n=fSum(),put=(id,x)=>{const e=$(id);if(e)e.textContent=x};
  put('fSum',fmt(n));put('fSumW',t.fDayW(n));if($('rSum'))$('rSum').innerHTML=fSumsHtml();put('fHint',fHint());fHijShow();
  $('fSaveB').disabled=!n&&fFresh();document.querySelector('.fset .clr').disabled=!n&&!fAny();const g=document.querySelector('.ftotal .big');if(g)g.textContent=fmt(toFast(fSet.rows));
}
// the days picked on the open Ramadan become its count
function fPick(d){
  let r=fRow(fSet.y);if(!r){r={y:fSet.y,n:0};fSet.rows=[...fSet.rows,r].sort((a,b)=>b.y-a.y)}
  r.d=[...new Set(d)].sort((a,b)=>a-b);r.n=r.d.length;fSet.dirty=true;
  document.querySelectorAll('.rgrid [data-r]').forEach(b=>{const on=r.d.includes(+b.dataset.r);if(on===b.classList.contains('on'))return;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);fAn(b,[{transform:'scale(.86)'},{transform:'scale(1.06)',offset:.6},{}],200)});
  fShow();
}
// Drag across the calendar: every day from the first to the one under the pointer does what the first one did.
// Going back undoes the days left behind
const fDrag={done:false,at:null};
{let from=0,to=0,add=true,was=[];
 const day=e=>{const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('.rgrid [data-r]:not(:disabled)');return b?+b.dataset.r:0};
 const paint=d=>{if(!d||d===to)return;to=d;const a=Math.min(from,d),b=Math.max(from,d),span=Array.from({length:b-a+1},(_,i)=>a+i);fDrag.at=[a,b];fPick(add?[...was,...span]:was.filter(x=>x<a||x>b))};
 const end=()=>{if(!from)return;from=0;setTimeout(()=>fDrag.done=false)};
 $('fast').addEventListener('pointerdown',e=>{const b=e.target.closest('.rgrid [data-r]');if(!b||b.disabled||e.button||from)return;from=+b.dataset.r;to=0;was=fPicks(fRow(fSet.y));add=!was.includes(from);fDrag.done=true;if(b.hasPointerCapture(e.pointerId))b.releasePointerCapture(e.pointerId);paint(from)});
 window.addEventListener('pointermove',e=>{if(from&&fSet&&fSet.mode)paint(day(e))});
 ['pointerup','pointercancel','blur'].forEach(k=>window.addEventListener(k,end));
 $('fast').addEventListener('focusin',e=>{const b=e.target.closest('.rgrid [data-r]');if(b&&!from)fHijShow(+b.dataset.r)})}
// − and + count as soon as they are pressed, and repeat while held, like the ones on the prayers side.
// They are found again by their row each time, so a redraw in the middle of a press loses nothing
function fStep(id,by){
  const i=$('f-'+id);if(!fSet||!i)return false;const old=fVal(id),v=Math.max(0,old+by);fType(id,v);const x=fVal(id);if(x===old)return false;
  i.value=x?dig(x):'';return true; // the number changes in place: any movement here looks like a flicker on quick presses
}
{let hold=0,rep=0;const stop=()=>{clearTimeout(hold);clearInterval(rep)};
 $('fast').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-f=step]');if(!b||b.disabled||e.button)return;e.preventDefault();stop();const id=b.dataset.i,by=+b.dataset.d;
  if(fStep(id,by))hold=setTimeout(()=>{rep=setInterval(()=>{if(!fStep(id,by))stop()},80)},450)});
 $('fast').addEventListener('mousedown',e=>{if(e.target.closest('.stp .sb'))e.preventDefault()}); // the outline doesn't jump to the button and away
 ['pointerup','pointercancel','blur'].forEach(k=>window.addEventListener(k,stop))}
$('fast').addEventListener('click',fClick);$('fBar').addEventListener('click',fClick);
$('fast').addEventListener('input',e=>{const i=e.target.dataset.i;if(i===undefined)return;const v=Math.max(0,parseInt(toLat(e.target.value).replace(/\D/g,''),10)||0);fType(i,v);const x=fVal(i);e.target.value=x?dig(x):''});
$('fast').addEventListener('focusin',e=>{if(e.target.tagName==='INPUT')setTimeout(()=>{try{e.target.select()}catch(x){}},0)});
$('fast').addEventListener('submit',e=>{e.preventDefault();if(document.activeElement)document.activeElement.blur();fSave()});
// the Prayers / Fasting / Feeding switch: in the header on computers, and Fasting / Feeding on phones (feeding.js)
function setView(v){
  if(v===view)return;const at={pray:0,fast:1,feed:2},from=at[view];view=v;const R=document.documentElement;R.dataset.view=v;R.dataset.tab=v==='pray'?'home':'fast';
  hit(v==='pray'?'screen_prayers':'screen_'+v);editing=null;setOpen=false;eachVals={};if(calcOpen)toggleCalc(false);else render();scrollTo(0,0);
  const x=(at[v]>from?1:-1)*(R.dir==='rtl'?-1:1)*36;['#fast','#feed','.total:not(.ftotal)','#today','#grid'].forEach(q=>{const el=document.querySelector(q);if(el.offsetWidth)fAn(el,[{opacity:0,transform:`translateX(${x}px)`},{opacity:1,transform:'none'}],260)});
}
$('viewSw').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b&&b.dataset.view!==view)(view==='pray'?leaveSet:fLeave)(()=>setView(b.dataset.view),b)});
{const _f=render;render=function(){_f();fRender()}}
