// The five prayer cards, today's goal, Undo and the message with it.
function skySvg(p){
  const [a,b,h]=SKY[p];const night=h>1;const cy=night?28:20+h*70;
  const stars=night?Array.from({length:14},(_,i)=>{let s=(i+3)*7919%997;return `<circle cx="${(s*37)%300}" cy="${(s*13)%80}" r="${i%3?0.8:1.3}" fill="#fff" opacity=".8"/>`}).join(''):'';
  const body=night?`<circle cx="235" cy="${cy}" r="13" fill="#f4f1dc"/><circle cx="241" cy="${cy-4}" r="12" fill="${a}"/>`:`<circle cx="235" cy="${cy}" r="${h>.7?20:15}" fill="#fff6d6" opacity=".95"/><circle cx="235" cy="${cy}" r="${h>.7?30:24}" fill="#fff6d6" opacity=".25"/>`;
  return `<svg viewBox="0 0 300 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="g-${p}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="300" height="110" fill="url(#g-${p})"/>${stars}${body}<path d="M0 98 Q75 88 150 96 T300 92 V110 H0Z" fill="#000" opacity=".18"/></svg>`;
}

function cardHtml(p){
  const t=L(),s=st[p],dis=!col||!loaded;
  const ed=editing===p;
  const main=ed
   ?`<form class="edit" data-p="${p}"><div class="estg"><button type="button" class="est" data-es="-1" tabindex="-1" aria-hidden="true">−</button><input id="in-${p}" name="in-${p}" type="text" maxlength="7" inputmode="numeric" autocomplete="off" value="${dig(s.remaining)}" aria-label="${t.editLbl(t[p])}"><button type="button" class="est" data-es="1" tabindex="-1" aria-hidden="true">+</button></div><button type="submit" class="savebtn" aria-label="${t.save}" title="${t.save}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>ICON</form>`
   :`<button class="num" id="n-${p}" data-act="edit" data-p="${p}" ${dis?'disabled':''} aria-label="${t[p]} ${fmt(s.remaining)} ${t.left}">${loaded?fmt(s.remaining):'–'}</button>`;
  const icon=`<button type="button" class="iconbtn" data-act="${ed?'cancel':'edit'}" data-p="${p}" ${dis?'disabled':''} aria-label="${ed?t.cancel:t.edit+' '+t[p]}" title="${ed?t.cancel:t.edit}">${ed?'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>':'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13.6 3.2a2 2 0 0 1 2.8 2.8l-9.2 9.2-3.7.9.9-3.7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'}</button>`;
  const main2=ed?main.replace('ICON',icon):main;
  return `<article class="card c-${p}"><div class="sky">${skySvg(p)}<h2>${t[p]}</h2><small>${t.alt[p]}</small><span class="skt"></span></div><div class="body"><div class="numrow">${ed?main2:main+icon}</div><div class="done"><span>${t.madeUp(fmt(s.done))}</span><span class="adj"><button type="button" class="mini" data-act="dminus" data-p="${p}" ${dis||s.done<=0?'disabled':''} aria-label="${t.dMinus(t[p])}">−</button><button type="button" class="mini" data-act="dplus" data-p="${p}" ${dis||isFresh()?'disabled':''} aria-label="${t.dPlus(t[p])}">+</button></span></div><button class="pray" data-act="pray" data-p="${p}" ${dis||s.remaining<=0?'disabled':''}>${t.pray}</button><button type="button" class="missbtn" data-act="miss" data-p="${p}" ${dis?'disabled':''}>${t.miss}</button></div></article>`;
}

var render=function(){
  const t=L();
  document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  document.querySelectorAll('[data-t]').forEach(el=>{const v=t[el.dataset.t];if(typeof v==='string')el.textContent=v});
  document.querySelectorAll('[data-ph]').forEach(el=>el.placeholder=t[el.dataset.ph]);
  $('langTxt').textContent=t.lang;$('lang').setAttribute('aria-label',t.lang);$('hdrIn').setAttribute('aria-label',t.signInShort);
  const tot=P.reduce((a,p)=>a+(+st[p].remaining||0),0),done=P.reduce((a,p)=>a+(+st[p].done||0),0);
  $('total').textContent=loaded?fmt(tot):'–';totName(tot);
  $('strip').innerHTML=P.map(p=>`<i style="width:${tot?st[p].remaining/tot*100:0}%;background:linear-gradient(90deg,${SKY[p][0]},${SKY[p][1]})"></i>`).join('');
  $('legend').innerHTML=P.map(p=>`<span style="flex-grow:${tot?(+st[p].remaining||0):1}"><span class="li"><em style="background:linear-gradient(135deg,${SKY[p][0]},${SKY[p][1]})"></em>${t[p]} <b>${loaded?fmt(st[p].remaining):'–'}</b></span></span>`).join('');
  {const ok=loaded&&!!col,g=goalN(),gp=goalProg(),doneToday=gp.done;
   document.querySelectorAll('.seg button[data-goal]').forEach(b=>{b.setAttribute('aria-checked',+b.dataset.goal===g);b.textContent=fmt(+b.dataset.goal);b.disabled=!ok});
   {const gb=$('goalBtn'),[a,b]=doneToday?[t.goalDone,'']:[t.goalBtn(fmt(g)),gp.any?t.goalProgress(fmt(gp.x),fmt(gp.y)):t.goalHint(fmt(g))];gb.innerHTML=`<span class="gi" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="gt"><b>${a}</b><small>${b}</small></span>`;gb.classList.toggle('done',doneToday);gb.setAttribute('aria-disabled',doneToday);gb.disabled=!ok||(!doneToday&&tot===0);
    $('goalProg').textContent=isFresh()?'':' · '+t.phOf(fmt(gp.x),fmt(gp.y))} // once done, the button is a status; Undo takes it back
   $('allBtn').disabled=!ok||tot===0;$('calBtn').disabled=!ok||(tot===0&&done===0);histUi();}
  $('openSet').disabled=$('total').disabled=!(loaded&&col);$('resetBtn').disabled=!(loaded&&col)||(tot===0&&done===0);
  document.querySelectorAll('[data-t-aria]').forEach(el=>el.setAttribute('aria-label',t[el.dataset.tAria]));
  document.querySelectorAll('#cal button,#calcCal button').forEach(b=>b.setAttribute('aria-checked',b.dataset.cal===cal));
  $('calNote').textContent=cal==='h'?t.calNoteH:t.calNoteG;
  {const nz=v=>(v===''||+v===0)?'':dig(v);const ev=P.map(p=>+(eachVals[p]??st[p].remaining)||0);$('eachPane').innerHTML=P.map(p=>`<label><span>${t[p]}</span><input id="e-${p}" name="e-${p}" type="text" maxlength="7" inputmode="numeric" autocomplete="off" placeholder="${dig(0)}" value="${nz(eachVals[p]??st[p].remaining)}"></label>`).join('')}
  ['yy','mm','dd'].forEach(id=>{const i=$(id);i.placeholder=dig(0);if(i.value)i.value=dig(toLat(i.value))});
  preview();
  {const g=$('grid'),tp=document.createElement('template'); // patch cards in place so prayer times and the highlight never flicker
   P.forEach((p,i)=>{tp.innerHTML=cardHtml(p);const nw=tp.content.firstElementChild,old=g.querySelector(':scope>.card.c-'+p);
     if(!old){g.insertBefore(nw,g.children[i]||null);return}
     const ob=old.querySelector('.body'),nb=nw.querySelector('.body');if(ob.innerHTML!==nb.innerHTML)ob.replaceWith(nb);
     ['h2','small'].forEach(q=>{const a=old.querySelector('.sky>'+q),b=nw.querySelector('.sky>'+q);if(a&&b&&a.textContent!==b.textContent)a.textContent=b.textContent})})}
  $('setup').hidden=!setOpen;
  if(calM&&!$('calModal').hidden)drawCal();
  if(editing){const i=$('in-'+editing);if(i){i.focus();i.select()}}
}

// Undo steps of this visit, newest last. Every Undo button takes back the last action, then the one before it.
// They live in memory only, so a reload starts with nothing to undo.
const hist=[],fHist=[],mHist=[]; // fasting and feeding have their own steps
const histUi=()=>{document.documentElement.classList.toggle('fresh',isFresh()&&!hist.length);$('phUndo').disabled=$('allUndo').disabled=!(loaded&&col)||!hist.length};
function undoLast(){const f=hist.pop();if(f)hit('undo');editing=null;undoFn=null;$('toast').classList.remove('on');if(f)f();histUi()}
// big: true for changes to all counts at once, false for small confirmations, left out for notices such as a failed sync.
// Only the big ones and the notices show; every change still goes into hist, for the Undo buttons.
function toast(msg,undo,big,steps=hist){
  if(undo){steps.push(undo);if(steps.length>200)steps.shift();if(steps===fHist)document.querySelectorAll('[data-f=undo]').forEach(b=>b.disabled=false)}histUi();
  if(!big&&(undo||big===false)){undoFn=null;$('toast').classList.remove('on');return}
  $('toastMsg').textContent=msg;undoFn=undo||null;$('undo').hidden=!undo;
  {$('toast').classList.remove('on');void $('toast').offsetWidth} // phones: replay the entrance for a new message
  $('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),2000);
}

// A day's record: applied[p] = qadaa of prayer p made up that day; n = full rounds (one of each of the 5).
// A prayer with nothing left to make up doesn't hold a round back.
const anyA=a=>P.some(p=>(+(a||{})[p]||0)>0);
const roundsOf=a=>{const v=P.filter(p=>(+a[p]||0)>0||st[p].remaining>0).map(p=>+a[p]||0);return v.length?Math.min(...v):0};
function mirrorToday(){const td=tdy();td.n=roundsOf(td.applied);const days={...(settings.days||{})};if(anyA(td.applied))days[td.date]={n:td.n,g:goalN(),applied:{...td.applied}};else delete days[td.date];settings={...settings,today:td,days}}
function save(){mirrorToday();persist(true);if(!$('calModal').hidden)drawCal()}

// tdD: +1 when a single "Prayed a qadaa" should count toward today's goal, -1 to take one back.
function change(p,dRem,dDone,msg,tdD){
  const before={...st[p]},sb={...settings};
  st[p]={remaining:Math.max(0,before.remaining+dRem),done:Math.max(0,before.done+dDone)};
  if(tdD){const td=tdy();td.applied[p]=Math.max(0,(+td.applied[p]||0)+tdD);settings={...settings,today:td}}
  save();render();const n=$('n-'+p);if(n)n.classList.add('pop');
  toast(msg,()=>{st[p]=before;settings=sb;save();render();toast(L().saved,null,false)});
}

function saveSettings(){save()}
const tdy=()=>{const t=settings.today;return t&&t.date===todayStr()?{date:t.date,n:+t.n||0,applied:{...(t.applied||{})}}:{date:todayStr(),n:0,applied:{}}};
// nothing to make up and nothing made up yet: a first visit, or right after a reset
const isFresh=()=>P.every(p=>!st[p].remaining&&!st[p].done);
const goalN=()=>settings.goal===2?2:1;
// Today's progress toward the goal, counted per prayer: x of y qadaa prayed (y = 5 × goal).
function goalProg(){const g=goalN(),a=tdy().applied;let x=0;P.forEach(p=>{const v=+a[p]||0;x+=(v===0&&st[p].remaining<=0)?g:Math.min(g,v)});return {x,y:g*5,done:anyA(a)&&roundsOf(a)>=g,any:anyA(a)}}
function rounds(k,msg){
  if(!col||k<=0)return;
  const before={},sb={...settings},td=tdy();
  P.forEach(p=>{before[p]={...st[p]};const d=Math.min(k,st[p].remaining);if(d>0){st[p]={remaining:st[p].remaining-d,done:st[p].done+d};td.applied[p]=(+td.applied[p]||0)+d}});
  settings={...settings,today:td};save();render();
  toast(msg,()=>{P.forEach(p=>st[p]=before[p]);settings=sb;save();render()});
}
$('allBtn').addEventListener('click',()=>{hit('pray_all');rounds(1,L().allDone)});
$('allUndo').addEventListener('click',undoLast);
// arrow keys move between the choices of a switch (1 / 2, Gregorian / Hijri), as keyboard users expect
document.addEventListener('keydown',e=>{const b=e.target.closest&&e.target.closest('.seg [role=radio]');if(!b||!/^Arrow/.test(e.key))return;e.preventDefault();
  const seg=b.closest('.seg'),all=[...seg.querySelectorAll('[role=radio]')],fwd=e.key==='ArrowDown'||e.key===(document.documentElement.dir==='rtl'?'ArrowLeft':'ArrowRight'),n=all[(all.indexOf(b)+(fwd?1:all.length-1))%all.length];n.focus();n.click()});
$('goalBtn').addEventListener('click',()=>{const g=goalN();if(!goalProg().done)setDay(todayStr(),g,{up:true,msg:L().goalMarked(fmt(g))})});
document.querySelectorAll('.seg[data-t-aria=goalLbl]').forEach(sg=>sg.addEventListener('click',e=>{const b=e.target.closest('button[data-goal]');if(!b||!col)return;const g=+b.dataset.goal,g0=goalN();if(g===g0)return;hist.push(()=>{settings={...settings,goal:g0};saveSettings();render()});settings={...settings,goal:g};saveSettings();render();toast(L().goalSet(fmt(g)),null,false)}));

$('grid').addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;
  const p=b.dataset.p,t=L(),act=b.dataset.act;
  if(act==='pray'&&st[p].remaining>0){hit('pray_one');change(p,-1,1,t.prayed(t[p]),1)}
  else if(act==='miss')change(p,1,0,t.missed(t[p]));
  else if(act==='dplus')change(p,0,1,t.dAdded(t[p]));
  else if(act==='dminus'&&st[p].done>0)change(p,0,-1,t.dRemoved(t[p]),+tdy().applied[p]>0?-1:0);
  else if(act==='edit'){editing=p;render()}
  else if(act==='cancel'){editing=null;render()}
});
$('grid').addEventListener('pointerdown',e=>{const b=e.target.closest('.est');if(!b)return;e.preventDefault();const i=b.parentNode.querySelector('input'),v=parseInt(toLat(i.value),10)||0;i.value=dig(Math.max(0,v+ +b.dataset.es))});
$('grid').addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,p=f.dataset.p,v=parseInt(nv('in-'+p),10);
  editing=null;
  if(!isNaN(v)&&v>=0&&v!==st[p].remaining){const before={...st[p]};st[p]={...before,remaining:v};save(p);render();toast(L().set(L()[p]),()=>{st[p]=before;render();save(p)})}
  else render();
});
$('grid').addEventListener('keydown',e=>{if(e.key==='Escape'&&editing){editing=null;render()}});
/* phones: the keyboard's Done key (it closes the keyboard) saves the typed count */
{let skip=0;
 $('grid').addEventListener('pointerdown',e=>{if(e.target.closest('.edit button,.edit~*,[data-act=cancel]')){skip=Date.now()}},true);
 $('grid').addEventListener('focusout',e=>{const i=e.target;if(!mqP.matches||!i.matches||!i.matches('.edit input'))return;const f=i.form;
  setTimeout(()=>{if(Date.now()-skip<600)return;if(f&&f.isConnected&&editing===f.dataset.p&&!f.contains(document.activeElement))f.requestSubmit()},120)});}
