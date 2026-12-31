// The calendar for marking the days the goal was done.
let calM=null,calSel=null;
const ds=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dayRec=k=>{if(k===todayStr()){const td=tdy();return {n:td.n,g:goalN(),applied:td.applied}}const r=(settings.days||{})[k];if(!r)return {n:0,g:goalN(),applied:{}};const a={...(r.applied||{})},n=r.n!=null?+r.n||0:Math.max(1,...Object.values(a).map(Number).filter(x=>!isNaN(x)));return {n,g:+r.g||n,applied:a}};
const dLabel=(k,o)=>new Intl.DateTimeFormat(lang==='ar'?'ar-EG':'en-US',o).format(new Date(k+'T12:00'));
function drawCal(){
  const t=L(),loc=lang==='ar'?'ar-EG':'en-US',y=calM.getFullYear(),m=calM.getMonth(),today=todayStr();
  $('calH').textContent=new Intl.DateTimeFormat(loc,{month:'long',year:'numeric'}).format(calM);
  const start=6,first=(new Date(y,m,1).getDay()-start+7)%7,n=new Date(y,m+1,0).getDate();
  const wd=[...Array(7)].map((_,i)=>new Intl.DateTimeFormat(loc,{weekday:'narrow'}).format(new Date(2024,0,7+start+i)));
  let h=wd.map(w=>`<span class="wd" aria-hidden="true">${w}</span>`).join('')+'<span></span>'.repeat(first),cnt=0;
  for(let d=1;d<=n;d++){const k=ds(new Date(y,m,d)),rc=dayRec(k),full=rc.n>0&&rc.n>=rc.g,part=!full&&(rc.n>0||anyA(rc.applied)),fut=k>today;if(full)cnt++;
    h+=`<button type="button" data-day="${k}" class="${full?'on':''}${part?' part':''}${k===today?' now':''}" aria-pressed="${rc.n>0||anyA(rc.applied)}" ${fut||!col?'disabled':''} aria-label="${dLabel(k,{dateStyle:'full'})}">${fmt(d)}${rc.n>1||(part&&rc.n>0)?`<span class="nb">${fmt(rc.n)}</span>`:''}</button>`}
  $('calGrid').innerHTML=h;
  $('calSum').innerHTML=t.calSum(fmt(cnt));
  const now=new Date();$('calNext').disabled=y>now.getFullYear()||(y===now.getFullYear()&&m>=now.getMonth());
  $('calReset').disabled=!col||!Object.keys(settings.days||{}).length;
}
// Set day k to x of each prayer. o.up: only add (never take back extra prayed that day). o.msg: toast text.
function setDay(k,x,o){
  if(!col)return;o=o||{};const t=L(),rc=dayRec(k),before={},sb={...settings},a={...rc.applied};let moved=false;
  P.forEach(p=>{before[p]={...st[p]};const cur=+a[p]||0;
    if(x>cur){const d=Math.min(x-cur,st[p].remaining);if(d>0){st[p]={remaining:st[p].remaining-d,done:st[p].done+d};a[p]=cur+d;moved=true}}
    else if(x<cur&&!o.up){const d=Math.min(cur-x,st[p].done);if(d>0){st[p]={remaining:st[p].remaining+d,done:st[p].done-d};a[p]=cur-d;moved=true}}});
  if(!moved&&x>rc.n){toast(t.noneLeft);return} // nothing left to make up, so there is nothing to mark
  if(!moved&&(x===rc.n||k===todayStr()))return;
  if(k===todayStr())settings={...settings,today:{date:k,n:0,applied:anyA(a)?a:{}}};
  else{const days={...(settings.days||{})};if(x>0)days[k]={n:x,g:Math.max(goalN(),rc.n>0?rc.g:0)||goalN(),applied:a};else delete days[k];settings={...settings,days}}
  save();render();
  toast(o.msg||(x>0?t.daySet(dLabel(k,{day:'numeric',month:'long'}),fmt(x)):t.dayUnmarked(dLabel(k,{day:'numeric',month:'long'}))),()=>{P.forEach(p=>st[p]=before[p]);settings=sb;save();render()});
}
function clearDays(){
  const before={},sb={...settings},days=settings.days||{},td=tdy(),tot={};
  Object.keys(days).forEach(k=>{const a=k===td.date?td.applied:(days[k].applied||{});P.forEach(p=>tot[p]=(tot[p]||0)+(+a[p]||0))});
  P.forEach(p=>{before[p]={...st[p]};const d=Math.min(tot[p]||0,st[p].done);if(d>0)st[p]={remaining:st[p].remaining+d,done:st[p].done-d}});
  settings={...settings,days:{},today:{date:todayStr(),n:0,applied:{}}};save();render();
  toast(L().calCleared,()=>{P.forEach(p=>st[p]=before[p]);settings=sb;save();render()},true);
}
function openCal(){hit('screen_past');const n=new Date();calM=new Date(n.getFullYear(),n.getMonth(),1);calSel=todayStr();$('calModal').hidden=false;drawCal();$('calClose').focus()}
const closeCal=()=>{$('calModal').hidden=true;$('calBtn').focus()};
$('calBtn').addEventListener('click',openCal);
$('calClose').addEventListener('click',closeCal);
$('calModal').addEventListener('click',e=>{if(e.target.id==='calModal')closeCal()});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('crModal').hidden){$('crModal').hidden=true;$('calReset').focus()}else if(!$('calModal').hidden)closeCal()});
$('calPrev').addEventListener('click',()=>{calM=new Date(calM.getFullYear(),calM.getMonth()-1,1);drawCal()});
$('calNext').addEventListener('click',()=>{calM=new Date(calM.getFullYear(),calM.getMonth()+1,1);drawCal()});
$('calGrid').addEventListener('click',e=>{const b=e.target.closest('button[data-day]');if(!b||b.disabled)return;const k=b.dataset.day;{const r=dayRec(k),off=r.n>0||anyA(r.applied);if(!off&&P.some(p=>st[p].remaining>0))hit('day_marked');setDay(k,off?0:goalN())};const nb=$('calGrid').querySelector(`[data-day="${k}"]`);if(nb)nb.focus()});
$('calReset').addEventListener('click',()=>{$('crModal').hidden=false;$('crNo').focus()});
$('crNo').addEventListener('click',()=>{$('crModal').hidden=true;$('calReset').focus()});
$('crModal').addEventListener('click',e=>{if(e.target.id==='crModal')$('crModal').hidden=true});
$('crYes').addEventListener('click',()=>{$('crModal').hidden=true;clearDays();$('calClose').focus()});
