// The feeding page: meals owed for missed fasts, and meals given for Allah.
/* feed.mode = what each Ramadan's days need: 1 fast and feed, 2 feed only (missing: fast only).
   feed.given = meals given for missed fasts, by Ramadan; 0 holds the ones given against a number typed by hand.
   feed.own = meals left when the number was typed by hand; null when it follows the Ramadans.
   feed.gifts = meals given for Allah, by day; '' holds the ones typed as a total, without a day. */
const M_MAX=99999;
let mSet=null,mEdit='',mAmt={owed:1,gift:1}; // the Set meals panel, the big number being typed, and how many meals the next press adds
const mSumOf=o=>Object.values(o).reduce((a,n)=>a+n,0);
const mMade=()=>{const m={};Object.values(fast.days).forEach(y=>m[y]=(m[y]||0)+1);return m};
const mDays=(y,made=mMade())=>(fast.list.find(r=>r.y===y)||{n:0}).n+(made[y]||0);
// one poor person for each day. With "feed only", the days already made up by fasting need none
const mNeed=(y,mode,made=mMade())=>mode===1?mDays(y,made):mode===2?(fast.list.find(r=>r.y===y)||{n:0}).n:0;
const mYears=()=>[...new Set([...fast.list.filter(r=>r.n).map(r=>r.y),...Object.values(fast.days)])].filter(y=>y).sort((a,b)=>b-a);
const mRows=()=>{const made=mMade();return mYears().filter(y=>feed.mode[y]).map(y=>{const need=mNeed(y,feed.mode[y],made);return {y,left:Math.max(0,need-(feed.given[y]||0))}})};
const mLeft=()=>feed.own!==null?feed.own:mRows().reduce((a,r)=>a+r.left,0);
const mGiven=()=>mSumOf(feed.given),mGifts=()=>mSumOf(feed.gifts);

function mDo(next,msg,big){
  const was=feed;feed=next;persist(true);render();
  toast(msg||'',()=>{feed=was;mSet=null;mEdit='';persist(true);render()},!!big,mHist);
  const u=document.querySelector('#feed [data-m=undo]');if(u)u.disabled=false;
}
function mUndo(){const f=mHist.pop();if(!f)return;hit('undo');undoFn=null;$('toast').classList.remove('on');f()}
// meals given: for missed fasts the oldest Ramadan is counted first
function mGive(k){
  let n=mAmt[k];
  if(k==='gift'){const d=todayStr();mAmt.gift=1;mDo({...feed,gifts:{...feed.gifts,[d]:(feed.gifts[d]||0)+n}});hit('meal_gift');return}
  n=Math.min(n,mLeft());if(!n)return;const given={...feed.given};let own=feed.own;
  if(own!==null){own-=n;given[0]=(given[0]||0)+n}
  else mRows().sort((a,b)=>a.y-b.y).forEach(r=>{const x=Math.min(n,r.left);if(x){given[r.y]=(given[r.y]||0)+x;n-=x}});
  mAmt.owed=1;mDo({...feed,given,own});hit('meal_owed');
}
// a number typed by hand: the meals still left, or all the meals given for Allah
function mType(k,v){
  v=Math.min(M_MAX,v);
  if(k==='owed'){if(v!==mLeft())mDo({...feed,own:v});return}
  if(v!==mGifts())mDo({...feed,gifts:mGiftTo(v)});
}
// the meals for Allah changed so that they add up to v
function mGiftTo(v){
  let d=v-mGifts();const gifts={...feed.gifts};
  if(d>0)gifts['']=(gifts['']||0)+d;
  else for(const day of Object.keys(gifts).sort((a,b)=>a===''?-1:b===''?1:b<a?-1:1)){const x=Math.min(gifts[day],-d);gifts[day]-=x;d+=x;if(!gifts[day])delete gifts[day];if(!d)break}
  return gifts;
}
// Set meals, two ways: tab 0 takes the days from qadaa fasting, tab 1 is typed by hand
function mOpen(){mEdit='';mSet={tab:feed.own===null&&mYears().length?0:1,mode:{...feed.mode},owed:mLeft(),gift:mGifts(),dirty:false};render();scrollTo(0,0)}
function mSave(){
  hit('meal_set');
  if(mSet.tab){const {owed,gift}=mSet,next={...feed,own:owed===mLeft()?feed.own:owed,gifts:mGiftTo(gift)};mSet=null;mDo(next,L().mSetDone,true);scrollTo(0,0);return}
  const mode=Object.fromEntries(Object.entries(mSet.mode).filter(([,v])=>v));
  mSet=null;mDo({...feed,mode,own:null},L().mSetDone,true);scrollTo(0,0);
}
function mReset(back){ask('mResetQ','mResetP','resetYes',()=>{mSet=null;mEdit='';mAmt={owed:1,gift:1};mDo({mode:{},given:{},own:null,gifts:{}},L().mResetDone,true)},back)}

/* drawing */
const M_BOWL='<svg class="bowl" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h18a9 9 0 0 1-5.5 8h-7A9 9 0 0 1 3 12zM9 8.5c-1-1.500 1-2.500 0-4.500M14 8.500c-1-1.500 1-2.500 0-4.500"/></svg>';
const M_PEN='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13.6 3.2a2 2 0 0 1 2.8 2.8l-9.2 9.2-3.7.9.9-3.7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
function mCard(k){
  const t=L(),owed=k==='owed',n=owed?mLeft():mGifts(),given=mGiven(),ed=mEdit===k,name=owed?t.mOwed:t.mGift,none=owed&&!n,amt=mAmt[k]=owed?Math.max(1,Math.min(mAmt[k],n||1)):mAmt[k];
  const line=(a,b)=>`<div class="gl"><span>${a}</span><b>${b}</b></div>`;
  let mid;
  if(owed){
    const rows=feed.own===null?mRows():[];
    mid=`<div class="phbar"><i style="width:${n+given?given/(n+given)*100:0}%"></i></div>`+(feed.own!==null?`<p>${t.mOwn}</p>`:rows.length?`<div class="gls">${rows.map(r=>line(ramName(r.y),r.left?t.fLeftIn(fmt(r.left)):t.fDoneIn)).join('')}</div>`:`<p>${t.mNone}</p>`);
  }else{
    const d=todayStr(),sum=p=>Object.entries(feed.gifts).reduce((a,[x,v])=>a+(x&&x.startsWith(p)?v:0),0);
    mid=`<p>${t.mGiftP}</p><div class="gls wide">${line(t.mMonth,t.mMeals(fmt(sum(d.slice(0,7)))))}${line(t.mYear,t.mMeals(fmt(sum(d.slice(0,4)))))}</div>`;
  }
  const num=ed?`<form class="gedit" data-k="${k}" novalidate><input id="mNum" type="text" inputmode="numeric" maxlength="5" autocomplete="off" value="${n?dig(n):''}" placeholder="${dig(0)}" aria-label="${name}: ${t.mUnit(n)} ${owed?t.mToGive(n):t.mCharity(n)}"><button type="submit" class="savebtn" aria-label="${t.save}">${CK}</button></form>`:`<b class="gbig">${fmt(n)}</b>`;
  const foot=none&&!given&&feed.own===null&&!mRows().length?`<button type="button" class="pray" data-m="set">${t.mSetB}</button>`
    :none?`<button type="button" class="pray done" disabled>${CK}${t.mAll}</button>`
    :`<span class="stp"><button type="button" class="sb" data-m="step" data-k="${k}" data-d="-1" aria-label="−1" ${amt>1?'':'disabled'}>−</button><input id="mAmt-${k}" data-amt="${k}" type="text" inputmode="numeric" maxlength="4" autocomplete="off" value="${dig(amt)}" aria-label="${t.mHow}"><button type="button" class="sb" data-m="step" data-k="${k}" data-d="1" aria-label="+1" ${owed&&amt>=n?'disabled':''}>+</button></span><button type="button" class="pray" data-m="give" data-k="${k}">${t.mAdd(fmt(amt))}</button>`;
  return `<section class="gcard" data-card="${k}" aria-label="${name}"><h2>${M_BOWL}${name}</h2><div class="gn">${num}<span><b>${t.mUnit(n)}</b>${owed?t.mToGive(n):t.mCharity(n)}</span>${ed?'':`<button type="button" class="iconbtn" data-m="edit" data-k="${k}" aria-label="${t.edit}: ${name}" title="${t.edit}">${M_PEN}</button>`}${owed?`<span class="e"><b>${fmt(given)}</b>${t.mGivenW}</span>`:''}</div>${mid}<div class="gact">${foot}</div></section>`;
}
function mSetHtml(){
  const t=L(),made=mMade(),ys=mYears(),tot=ys.reduce((a,y)=>a+mNeed(y,mSet.mode[y],made),0);
  const tabs=`<span class="seg fmode" role="radiogroup" aria-label="${t.fModeL}">${[t.mFrom,t.mHand].map((x,i)=>`<button type="button" role="radio" aria-checked="${i===mSet.tab}" data-m="tab" data-n="${i}">${x}</button>`).join('')}</span>`;
  const field=(k,name,what)=>`<div class="mrow"><label for="mSet-${k}">${name}<small>${what}</small></label><input id="mSet-${k}" data-set="${k}" type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="${dig(0)}" value="${mSet[k]?dig(mSet[k]):''}"></div>`;
  const all=ys.every(y=>mSet.mode[y]===1);
  const body=mSet.tab?`<p>${t.mHandP}</p>${field('owed',t.mOwed,t.mHandO)}${field('gift',t.mGift,t.mHandG)}`
    :!ys.length?`<p>${t.mNoDays}</p>`
    :`<p>${t.mSetP}</p><button type="button" class="addrng" data-m="all" ${all?'disabled':''}>${t.mUseAll(fmt(ys.reduce((a,y)=>a+mDays(y,made),0)))}</button><div class="srs">${ys.map(y=>{const m=mSet.mode[y]||0,n=mNeed(y,m,made);return `<div class="sr"><div class="h"><span>${ramName(y)} <small>${dig(y)} · ${t.dayN(fmt(mDays(y,made)))}</small></span><b>${m?t.mMeals(fmt(n)):''}</b></div><span class="seg" role="radiogroup" aria-label="${ramName(y)}">${[t.mFast,t.mBoth,t.mFeed].map((x,i)=>`<button type="button" role="radio" aria-checked="${i===m}" data-m="mode" data-y="${y}" data-n="${i}">${x}</button>`).join('')}</span></div>`}).join('')}</div><div class="gl tot"><span>${t.fSum}</span><b>${t.mMeals(fmt(tot))}</b></div>`;
  const acts=!mSet.tab&&!ys.length?`<button type="button" class="go" data-m="days">${t.fSetB}</button>`:`<button type="button" class="go" data-m="save">${t.mSaveB}</button><button type="button" class="clr" data-m="clear" ${(mSet.tab?mSet.owed||mSet.gift:ys.some(y=>mSet.mode[y]))?'':'disabled'}>${t.clearBtn}</button>`;
  return `<div class="setup mset"><div class="sethead"><h3 aria-level="2">${t.mSetH}</h3><button type="button" data-m="close">${t.close}</button></div>${tabs}${body}<div class="acts">${acts}${!mSet.tab&&ys.length?`<p class="mnote">${t.mNote}</p>`:''}</div></div>`;
}
let mWas=null;
function mRender(force){
  if(view!=='feed'){mWas=null;return}
  const t=L(),box=$('feed'),a=document.activeElement,had=a&&box.contains(a)?a:null;
  document.querySelector('header h1').textContent=t.mTitle;document.querySelector('header .sub[data-t=tag]').textContent=t.mTag;
  if(had&&had.tagName==='INPUT'&&!force)return; // don't lose a number being typed
  const key=had&&(had.id?'#'+had.id:['m','k','d','y','n','view'].filter(x=>had.dataset[x]!==undefined).map(x=>`[data-${x}="${had.dataset[x]}"]`).join(''));
  const some=feed.own!==null||Object.keys(feed.mode).length||mGiven()||mGifts();
  const btns=`<button type="button" class="setbtn" data-m="set">${t.mSetB}</button><button type="button" class="resetbtn" data-m="reset" ${some?'':'disabled'}>${t.mResetB}</button><button type="button" class="allundo" data-m="undo" ${mHist.length?'':'disabled'}>${UNDO}${t.undo}</button>`;
  box.innerHTML=mSet?mSetHtml():`<div class="two">${mCard('owed')}${mCard('gift')}</div>${mqP.matches?`<div class="fbtns">${btns}</div>`:`<div class="actrow"><div class="actbtns">${btns}</div><p class="nowline">${$('nowLine').innerHTML}</p></div>`}`;
  // the numbers that changed move, as on the other pages
  const now={owed:mLeft(),gift:mGifts(),given:mGiven(),set:!!mSet,lang},was=mWas;mWas=now;
  if(was&&was.lang===lang){
    if(was.set!==now.set)box.querySelectorAll('.gcard,.mset').forEach((e,i)=>fAn(e,[{opacity:0,transform:'translateY(14px) scale(.98)'},{opacity:1,transform:'none'}],320,i*50));
    else if(!now.set){['owed','gift'].forEach(k=>{const d=now[k]-was[k],b=box.querySelector(`[data-card=${k}] .gbig`);if(d&&b){b.classList.add((k==='owed')===(d<0)?'down':'up');b.dataset.hit=(d>0?'+':'−')+fmt(Math.abs(d))}});
      const pc=x=>x.owed+x.given?x.given/(x.owed+x.given)*100:0;if(pc(was)!==pc(now))fAn(box.querySelector('.phbar i'),[{width:pc(was)+'%'},{width:pc(now)+'%'}],700)}
  }
  if(key){const e=box.querySelector(key+':not(:disabled)')||(had.dataset.k&&box.querySelector(`[data-card=${had.dataset.k}] .pray:not(:disabled)`));if(e)e.focus({preventScroll:true})}
}
function mEditOpen(k){mEdit=k;mRender(true);const i=$('mNum');i.focus({preventScroll:true});i.select()}
function mEditEnd(save){
  const k=mEdit,i=$('mNum');if(!k||!i)return;const v=parseInt(toLat(i.value).replace(/\D/g,''),10);mEdit='';i.blur();
  const was=feed;if(save&&!isNaN(v))mType(k,v);if(feed===was)mRender(true);
}
// how many meals the next press adds
function mAmtSet(k,v){
  v=Math.max(1,Math.min(k==='owed'?mLeft():9999,v||1));if(v===mAmt[k])return false;mAmt[k]=v;mAmtShow(k);return true;
}
function mAmtShow(k){
  const c=document.querySelector(`[data-card=${k}]`),i=$('mAmt-'+k);if(!c||!i)return;const v=mAmt[k];if(document.activeElement!==i)i.value=dig(v);
  c.querySelector('[data-m=give]').textContent=L().mAdd(fmt(v));c.querySelector('[data-m=step][data-d="-1"]').disabled=v<=1;c.querySelector('[data-m=step][data-d="1"]').disabled=k==='owed'&&v>=mLeft();
}
$('feed').addEventListener('click',e=>{
  const b=e.target.closest('[data-m]');if(!b||b.disabled)return;const m=b.dataset.m,k=b.dataset.k;
  if(m==='give')mGive(k);
  else if(m==='step'){if(!e.detail)mAmtSet(k,mAmt[k]+ +b.dataset.d)} // keyboard and screen readers; a pointer is handled below
  else if(m==='edit')mEditOpen(k);
  else if(m==='set')mOpen();
  else if(m==='days'){mSet=null;setView('fast');if(!fSet){fOpen();render()}}
  else if(m==='close')fLeave(()=>render(),b);
  else if(m==='save')mSave();
  else if(m==='undo')mUndo();
  else if(m==='reset')mReset(b);
  else if(m==='clear'){mSet={...mSet,...(mSet.tab?{owed:0,gift:0}:{mode:{}}),dirty:true};mRender()}
  else if(m==='tab'){const n=+b.dataset.n;if(n!==mSet.tab){mSet.tab=n;mRender()}}
  else if(m==='all'){mSet.mode=Object.fromEntries(mYears().map(y=>[y,1]));mSet.dirty=true;mRender()}
  else if(m==='mode'){const y=b.dataset.y,n=+b.dataset.n;if((mSet.mode[y]||0)===n)return;mSet.mode={...mSet.mode,[y]:n};mSet.dirty=true;mRender()}
});
{let hold=0,rep=0;const stop=()=>{clearTimeout(hold);clearInterval(rep)};
 $('feed').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-m=step]');if(!b||b.disabled||e.button)return;e.preventDefault();stop();const k=b.dataset.k,by=+b.dataset.d,go=()=>mAmtSet(k,mAmt[k]+by);
  if(go())hold=setTimeout(()=>{rep=setInterval(()=>{if(!go())stop()},80)},450)});
 ['pointerup','pointercancel','blur'].forEach(x=>window.addEventListener(x,stop))}
$('feed').addEventListener('input',e=>{const i=e.target,v=parseInt(toLat(i.value).replace(/\D/g,''),10);
  if(i.id==='mNum'){i.value=isNaN(v)?'':dig(v);return}
  if(i.dataset.set){const n=mSet[i.dataset.set]=v||0;mSet.dirty=true;i.value=n?dig(n):'';document.querySelector('.mset .clr').disabled=!mSet.owed&&!mSet.gift;return}
  if(i.dataset.amt){const k=i.dataset.amt;mAmtSet(k,v);i.value=isNaN(v)?'':dig(mAmt[k])}});
$('feed').addEventListener('focusin',e=>{if(e.target.dataset.amt||e.target.dataset.set)setTimeout(()=>{try{e.target.select()}catch(x){}},0)});
$('feed').addEventListener('focusout',e=>{const k=e.target.dataset.amt;if(k)setTimeout(()=>mAmtShow(k),0);
  if(e.target.id==='mNum')setTimeout(()=>{if(mEdit&&document.activeElement!==$('mNum')&&!document.activeElement.closest('.gedit'))mEditEnd(true)},120)});
$('feed').addEventListener('keydown',e=>{if(e.key==='Escape'&&mEdit)mEditEnd(false);else if(e.key==='Enter'&&e.target.dataset.set){e.preventDefault();e.target.blur();mSave()}
  else if(e.key==='Enter'&&e.target.dataset.amt){e.preventDefault();const k=e.target.dataset.amt;e.target.blur();mGive(k)}});
$('feed').addEventListener('submit',e=>{e.preventDefault();mEditEnd(true)});
// phones: Fasting and Feeding share the Fasting tab, with this switch in the header in place of the page's name
$('fdSw').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b&&b.dataset.view!==view)fLeave(()=>setView(b.dataset.view),b)});
{const _m=render;render=function(){_m();mRender()}}
