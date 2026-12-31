// The phone Home screen, the bottom tabs and their animations.
/* ---------- phones: Home screen and bottom tabs ---------- */
const PH={edit:null,back:'home',lift:0};
// iPhone keyboard: Safari pushes the whole page up when a number box low on the screen gets focus, and on a page too short
// to scroll it can stay pushed up (an empty gap at the bottom) after the keyboard closes. So before a count opens for typing,
// slide its row into the top part of the screen, where the keyboard never covers it, and slide it back afterwards.
function phLift(el){
  const R=document.documentElement,b=el.getBoundingClientRect().bottom+PH.lift;
  PH.lift=Math.max(0,Math.round(b-innerHeight*.4));R.style.setProperty('--lift',PH.lift+'px');R.classList.remove('settle');R.classList.toggle('lift',PH.lift>0);
}
function phSettle(){
  const R=document.documentElement;
  if(PH.lift){PH.lift=0;R.classList.add('settle');R.classList.remove('lift');setTimeout(()=>{if(!PH.lift)R.classList.remove('settle')},320)}
  [60,400].forEach(ms=>setTimeout(phUnstick,ms));
}
const typing=()=>{const a=document.activeElement;return !!a&&a.matches('input:not([type=checkbox]),select,textarea')};
// A tiny scroll there and back makes Safari put the page and the pinned bars where they belong.
function phUnstick(){
  if(!mqP.matches||typing())return;
  const B=document.body,h=document.documentElement,y=Math.max(0,Math.min(scrollY,h.scrollHeight-innerHeight));
  B.style.minHeight=h.scrollHeight+2+'px';scrollTo(0,y+1);void B.offsetHeight;B.style.minHeight='';scrollTo(0,y);
}
document.addEventListener('click',e=>{if(!mqP.matches)return;const b=e.target.closest('#ph [data-ph-act=edit],#grid [data-act=edit]');if(b&&!b.disabled)phLift(b.closest('.phrow,.card'))},true);
document.addEventListener('focusout',e=>{if(mqP.matches&&e.target.matches('input:not([type=checkbox])'))setTimeout(()=>{if(!typing())phSettle()},180)});
const RING='<svg class="ring" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>'; // not done yet
// under the start card, in Arabic in both languages: Sahih al-Bukhari 597
const HADITH='<div class="phhad" lang="ar" dir="rtl"><p>«مَن نَسِيَ صلاةً فليُصَلِّ إذا ذكرها، لا كفّارةَ لها إلا ذلك»</p><small>رواه البخاري</small></div>';
const tabNow=()=>document.documentElement.dataset.tab;
const CK='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// sun height (or the moon) for each prayer, drawn small behind the next prayer panel
const ORB={fajr:78,dhuhr:26,asr:46,maghrib:80};
const phOrb=p=>p==='isha'?'<svg class="phorb" viewBox="0 0 60 60" style="top:46%" aria-hidden="true"><path d="M37 14a17 17 0 1 0 10 25A14 14 0 0 1 37 14z" fill="#f4f1dc"/></svg>':`<svg class="phorb" viewBox="0 0 60 60" style="top:${ORB[p]}%" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="#fff6d6" opacity=".16"/><circle cx="30" cy="30" r="21" fill="#fff6d6" opacity=".2"/><circle cx="30" cy="30" r="14" fill="#fff6d6" opacity=".95"/></svg>`;
function phNextHtml(){
  const t=L(),w=where();
  if(!w)return `<button type="button" class="phnext" data-ph-act="loc"><span class="phn1"><b>${loc?(locBusy?t.locating:t.timesErr):t.phPick}</b></span></button>`;
  const m=nowIn().m,at=(m+w.left)%1440,gone=(m-w.td[w.cur]+1440)%1440,pc=Math.min(100,gone/(gone+w.left)*100); // how far we are from the current prayer to the next
  return `<button type="button" class="phnext${w.next==='isha'||w.next==='fajr'?' stars':''}" style="--s1:${SKY[w.next][0]};--s2:${SKY[w.next][1]}" data-ph-act="loc">${phOrb(w.next)}<span class="phn1"><small>${t.phNext}</small><b>${t[w.next]} <i lang="${lang==='ar'?'en':'ar'}">${t.alt[w.next]}</i></b></span><span class="phn1 phn2"><b>${hhmm(Math.round(at)).replace(/\s*([^\d٠-٩:\s]+)$/,'<u>$1</u>')}</b><small>${t.phIn(t.hm(Math.floor(w.left/60),Math.floor(w.left%60))).replace(/[\d٠-٩]+/g,'<em>$&</em>')}</small></span><i class="phprog"><i style="width:${pc.toFixed(1)}%"></i></i></button>`;
}
function phRow(p,td,g){
  const t=L(),s=st[p],a=+(td||{})[p]||0,on=a>=g||(a>0&&s.remaining<=0),w=where(),tm=w&&w.td[p]!=null?hhmm(w.td[p]):'',ed=PH.edit===p;
  const num=ed?`<input id="ph-in" name="ph-in" type="text" maxlength="7" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="${dig(s.remaining)}" aria-label="${t.editLbl(t[p])}">`
    :`<button type="button" class="phnum" data-ph-act="edit" data-p="${p}" aria-label="${t.edit} ${t[p]}: ${fmt(s.remaining)}">${fmt(s.remaining)}</button>`;
  const btn=ed?`<button type="submit" class="phck save" aria-label="${t.save}">${CK}</button>`
    :`<button type="button" class="phck${on?' on':''}" data-ph-act="tick" data-p="${p}" aria-pressed="${on}" ${!on&&s.remaining<=0?'disabled':''} aria-label="${on?t.phUntick(t[p]):t.phTick(t[p])}">${on?CK:a>0?`<i>${fmt(a)}/${fmt(g)}</i>`:RING}</button>`;
  return `<form class="phrow" data-p="${p}"><span class="phsky${p==='isha'?' stars':''}" style="background:linear-gradient(180deg,${SKY[p][0]},${SKY[p][1]})" aria-hidden="true">${phOrb(p)}</span><span class="phname"><b>${t[p]}</b><small>${tm}</small></span>${num}${btn}</form>`;
}
function phRender(force){
  if(PH.lift&&!PH.edit&&!editing)phSettle();
  if(!force&&PH.edit&&$('ph-in'))return; // don't lose a number being typed
  const t=L(),td=tdy().applied,g=goalN(),gp=goalProg(),tot=P.reduce((a,p)=>a+st[p].remaining,0),dn=P.reduce((a,p)=>a+st[p].done,0),raw=tot+dn?dn/(tot+dn)*100:0,pct=Math.floor(raw),was=PH.a,fresh=was&&was.day===todayStr();
  $('ph').innerHTML=`<div id="phNext">${phNextHtml()}</div>
   <div class="phtot"><button type="button" data-ph-act="set" aria-label="${fmt(tot)} ${lang==='ar'?arLeft(tot):t.phLeft}. ${t.setBtn}"><b>${fmt(tot)}</b><span class="u"><b>${t.totalU(tot)}</b><span>${t.totalLbl}</span></span></button><small>${t.phPct(fmt(pct))}</small><div class="phbar"><i style="width:${PH.w??raw}%"></i></div></div>
   ${isFresh()?`<div class="phcard phstart"><h2>${t.startH}</h2><p>${t.startP}</p><button type="button" class="go" data-ph-act="set">${t.setBtn}</button><button type="button" data-ph-act="calc">${t.startCalc}</button></div>${HADITH}`:`<div class="phcard"><div class="phhead"><div><h2>${t.phToday}</h2><small>${t.phOf(fmt(gp.x),fmt(gp.y))}</small></div><div class="phgoal"><span>${t.phGoalLbl}</span><span class="seg" role="radiogroup" aria-label="${t.goalLbl}">${[1,2].map(n=>`<button type="button" role="radio" aria-checked="${n===g}" data-ph-act="goal" data-n="${n}">${fmt(n)}</button>`).join('')}</span></div></div>${P.map(p=>phRow(p,td,g)).join('')}</div>`}`;
  const rest=P.filter(p=>(+td[p]||0)<g&&st[p].remaining>0).length,b=$('phGoal');
  b.className=gp.done?'done':'';b.disabled=gp.done||!rest; // once done it's a status; the Undo button beside it takes it back
  b.innerHTML=`${CK}<span><b>${gp.done?t.phDone:gp.any&&rest<5?t.phRest(rest):t.phMark}</b></span>`;
  histUi();
  // animate only what just changed: ticks (one after another), counts and the progress bar
  let k=0;P.forEach(p=>{const row=document.querySelector(`.phrow[data-p=${p}]`),n=+td[p]||0;if(!row)return;if(fresh&&n>was[p]){row.style.setProperty('--i',k++);row.classList.add('just')}else if(fresh&&n<was[p])row.classList.add('back')});
  if(fresh&&gp.done&&!was.done)b.classList.add('just');
  PH.a={day:todayStr(),done:gp.done};P.forEach(p=>PH.a[p]=+td[p]||0);
  if(PH.w!=null&&PH.w!==raw){const i=document.querySelector('.phbar i');i.getBoundingClientRect();i.style.width=raw+'%'}PH.w=raw;
}
const PHO={home:0,prayers:2,fast:3.5,calc:4};let phAt=null;
function phSlide(){ // phones: a newly opened screen fades in and glides into place, from the side its tab is on
  const at=PHO[tabNow()]+(setOpen?1:0),was=phAt;phAt=at;
  if(was===null||was===at||!mqP.matches||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const x=(at>was?1:-1)*(document.documentElement.dir==='rtl'?-1:1)*36,o={duration:260,easing:'cubic-bezier(.2,.8,.2,1)'};
  ['#ph','#fast','.total','#today','#grid','#setup','#calc'].forEach(q=>{const e=document.querySelector(q);if(e&&e.offsetWidth)e.animate([{opacity:0,transform:`translateX(${x}px)`},{opacity:1,transform:'none'}],o)});
  [document.querySelector('.phact'),$('fBar')].forEach(g=>{if(g.offsetWidth)g.animate([{opacity:0},{opacity:1}],o)});
}
function phTab(){ // keep the open tab in step with the calculator and Set counts panels
  const R=document.documentElement;
  if(mqP.matches){if(calcOpen)R.dataset.tab='calc';else if(setOpen)R.dataset.tab='prayers';else if(tabNow()==='calc')R.dataset.tab='home'}
  document.querySelectorAll('#phBar [data-go]').forEach(b=>{if(b.dataset.go===tabNow())b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
}
function phGo(k){
  if(k==='past'){openCal();return}
  if(k==='fast'&&k===tabNow())return;
  if(k!=='calc'&&k!==tabNow())hit('screen_'+k);
  view=k==='fast'?'fast':'pray';document.documentElement.dataset.view=view;
  if(editing)editing=null;PH.edit=null;
  document.documentElement.dataset.tab=k;
  if(k!=='prayers')setOpen=false;
  if((k==='calc')!==calcOpen)toggleCalc(k==='calc');else render();
  scrollTo(0,0);
}
$('phBar').addEventListener('click',e=>{
  const n=e.target.closest('[data-go]');if(n){const k=n.dataset.go;return k==='past'?phGo(k):tabNow()==='fast'?k!=='fast'&&fLeave(()=>phGo(k),n):k==='prayers'?phGo(k):leaveSet(()=>phGo(k),n)}
  if(e.target.closest('#phGoal'))$('goalBtn').click();
  else if(e.target.closest('#phUndo'))undoLast()
});
$('ph').addEventListener('click',e=>{
  const b=e.target.closest('[data-ph-act]');if(!b||b.disabled)return;const p=b.dataset.p,k=b.dataset.phAct,t=L();
  if(k==='loc')openLoc();
  else if(k==='set')openSet();
  else if(k==='calc')phGo('calc');
  else if(k==='goal')document.querySelector(`#today [data-goal="${b.dataset.n}"]`).click();
  else if(k==='edit'){PH.edit=p;phRender(true);const i=$('ph-in');i.focus({preventScroll:true});i.select()}
  else if(k==='tick'){
    if(!b.classList.contains('on')){hit('pray_one');change(p,-1,1,t.prayed(t[p]),1);return}
    const before={...st[p]},sb={...settings},td=tdy(),d=Math.min(+td.applied[p]||0,before.done);
    st[p]={remaining:before.remaining+d,done:before.done-d};delete td.applied[p];settings={...settings,today:td};save();render();
    toast(t.phBack(t[p]),()=>{st[p]=before;settings=sb;save();render()});
  }
});
// Prayers tab: show which counts just changed
document.addEventListener('click',e=>{
  const b=e.target.closest('#allBtn,#allUndo,#goalBtn,#grid [data-act=pray],#grid [data-act=miss]');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;
  const was=P.map(p=>st[p].remaining);
  setTimeout(()=>{let k=0;
    const all=(b.closest('.allgrp')||b.id==='goalBtn')&&b;if(all){all.classList.remove('go');void all.offsetWidth;all.classList.add('go');setTimeout(()=>all.classList.remove('go'),1100)}
    P.forEach((p,i)=>{const d=st[p].remaining-was[i],c=document.querySelector('.card.c-'+p);if(!c)return;c.classList.remove('hit','up');if(!d)return;
      const nr=c.querySelector('.numrow');nr.dataset.hit=(d>0?'+':'−')+fmt(Math.abs(d));c.style.setProperty('--i',k++);void c.offsetWidth;c.classList.add('hit');if(d>0)c.classList.add('up');
      clearTimeout(c._hit);c._hit=setTimeout(()=>c.classList.remove('hit','up'),1500)})},0);
},true);
function phSave(){
  const p=PH.edit,i=$('ph-in');if(!p||!i)return;const v=parseInt(toLat(i.value),10);PH.edit=null;
  if(!isNaN(v)&&v>=0&&v!==st[p].remaining){const before={...st[p]};st[p]={...before,remaining:v};save();render();toast(L().set(L()[p]),()=>{st[p]=before;save();render()})}
  else phRender(true);
}
$('ph').addEventListener('submit',e=>{e.preventDefault();phSave()});
$('ph').addEventListener('focusout',e=>{if(e.target.id==='ph-in')setTimeout(()=>{if(PH.edit&&document.activeElement!==$('ph-in'))phSave()},150)});
$('ph').addEventListener('keydown',e=>{if(e.key==='Escape'&&PH.edit){PH.edit=null;phRender(true)}});
mqP.addEventListener('change',()=>{if(mqP.matches)document.documentElement.dataset.tab=view!=='pray'?'fast':calcOpen?'calc':setOpen?'prayers':'home';render()});
{const _d=drawTimes;drawTimes=function(){_d();if($('phNext'))$('phNext').innerHTML=phNextHtml();P.forEach(p=>{const w=where(),el=document.querySelector(`.phrow[data-p=${p}] .phname small`);if(el)el.textContent=w&&w.td[p]!=null?hhmm(w.td[p]):''});
  let o={timeZone:tz()};try{new Intl.DateTimeFormat('en',o)}catch(e){o={}}const d=simNow(),ar=lang==='ar';let hj='';try{hj=new Intl.DateTimeFormat(ar?'ar-SA-u-ca-islamic-umalqura-nu-arab':'en-u-ca-islamic-umalqura',{...o,day:'numeric',month:'long'}).format(d)}catch(e){}
  $('phDate').textContent=[new Intl.DateTimeFormat(ar?'ar-EG':'en-US',{...o,weekday:'long'}).format(d),hj].filter(Boolean).join(' · ')}}
{const _p=render;render=function(){_p();phTab();phRender();phSlide()}}

/* phones: keep room for the pinned header and the bottom bar */
{const hdr=document.querySelector('header.wrap'),bar=$('phBar'),R=document.documentElement;
 const ro=new ResizeObserver(()=>{R.style.setProperty('--hdrH',hdr.offsetHeight+'px');R.style.setProperty('--botH',bar.offsetHeight+'px')});ro.observe(hdr);ro.observe(bar);}
