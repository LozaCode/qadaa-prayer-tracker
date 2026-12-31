// The feeding page: meals owed for missed fasts, and meals given for Allah.
/* feed.mode = what each Ramadan's days need: 1 fast and feed, 2 feed only (missing: fast only).
   feed.given = meals given for missed fasts, by Ramadan; 0 holds the ones given against a number typed by hand.
   feed.own = meals left when the number was typed by hand; null when it follows the Ramadans.
   feed.gifts = meals given for Allah, by day; '' holds the ones typed as a total, without a day. */
const M_MAX=99999;
let mSet=null,mEdit='',mKind='owed'; // the Set meals panel, the big number being typed, and which counter the meals are added to
let mPick={owed:'1',gift:'1'},mOther={owed:0,gift:0}; // the amount picked for each counter: a ready number, 'all' (all that is left) or 'other' (typed, in mOther)
const mPick0=()=>{mPick={owed:'1',gift:'1'};mOther={owed:0,gift:0}};
const mAmt=k=>{const v=mPick[k],n=v==='all'?mLeft():v==='other'?mOther[k]:+v;return k==='owed'?Math.min(n,mLeft()):n};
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
  toast(msg||'',()=>{document.querySelectorAll('.ffly').forEach(x=>x.remove());feed=was;mSet=null;mEdit='';persist(true);render()},!!big,mHist);
  const u=document.querySelector('#feed [data-m=undo]');if(u)u.disabled=false;
}
function mUndo(){const f=mHist.pop();if(!f)return;hit('undo');undoFn=null;$('toast').classList.remove('on');f()}
// meals given: for missed fasts the oldest Ramadan is counted first
function mGive(k){
  const n=mAmt(k);if(!n)return;
  if(fCalm()){mCount(k,n);return}
  mFly(k,n);
}
function mCount(k,n){
  if(k==='gift'){const d=todayStr();mPick0();mDo({...feed,gifts:{...feed.gifts,[d]:(feed.gifts[d]||0)+n}});hit('meal_gift');return}
  const given={...feed.given};let own=feed.own;
  if(own!==null){own-=n;given[0]=(given[0]||0)+n}
  else mRows().sort((a,b)=>a.y-b.y).forEach(r=>{const x=Math.min(n,r.left);if(x){given[r.y]=(given[r.y]||0)+x;n-=x}});
  mPick0();mDo({...feed,given,own});hit('meal_owed');
  // nothing left to give: the celebration, once the last bowl has landed
  if(!mLeft())setTimeout(()=>{if(!mLeft()&&view==='feed'&&!mSet)cheer(L().mAll)},mLate+500);
}
// "I gave a meal": bowls rise from the button and land on the counter, one for each meal and five at most.
// The meals are saved at once; the counter shows them when the first bowl lands
let mLate=0;
const M_FLY=850;
function mFly(k,n){
  const Q=x=>document.querySelector(x),gn=()=>Q(`[data-card=${k}] .gn`),plain=()=>gn()&&gn().querySelector('.gbig'),b0=Q('.gadd .pray').getBoundingClientRect();
  if(plain()){plain().classList.remove('down','up');gn().querySelector('.hit')?.remove()}const old=plain()?gn().innerHTML:null;
  mLate=M_FLY;try{mCount(k,n)}finally{mLate=0}
  const el=gn(),num=plain();if(!el||!num)return;
  const b1=num.getBoundingClientRect(),html=el.innerHTML;if(old!==null)el.innerHTML=old;
  const x0=b0.left+b0.width/2,y0=b0.top+b0.height/2,x1=b1.left+b1.width/2,y1=b1.top+b1.height/2,cx=(x0+x1)/2,cy=Math.max(10,Math.min(y0,y1)-90),at=p=>[(1-p)**2*x0+2*(1-p)*p*cx+p*p*x1,(1-p)**2*y0+2*(1-p)*p*cy+p*p*y1];
  const box=document.createElement('div');box.className='ffly';box.setAttribute('aria-hidden','true');
  const add=(html,css)=>{const d=document.createElement('i');d.innerHTML=html;d.style.cssText=css;box.append(d);return d},many=Math.min(5,n);
  for(let i=0;i<many;i++)add(M_BOWL,'left:-22px;top:-22px').animate(Array.from({length:25},(_,j)=>{const p=j/24,[x,y]=at(p);return {transform:`translate(${x}px,${y}px) rotate(${Math.sin(p*9)*7}deg) scale(${p<.35?.4+p*2:1.1-(p-.35)*.8})`,opacity:Math.min(1,p*6,(1-p)*12)}}),{duration:M_FLY,delay:i*110,easing:'cubic-bezier(.45,.05,.55,1)',fill:'both'});
  document.body.append(box);
  setTimeout(()=>{if(!el.isConnected||!box.isConnected)return;el.innerHTML=html;
    // small stars where the bowl lands
    for(let i=0;i<8;i++){const a=i*Math.PI/4,z=i%2?9:13;add(`<svg viewBox="0 0 24 24" width="${z}" height="${z}"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="#f0a818"/></svg>`,`left:${x1-z/2}px;top:${y1-z/2}px`).animate([{opacity:0,transform:'scale(0)'},{opacity:1,transform:`translate(${Math.cos(a)*34}px,${Math.sin(a)*26}px)`,offset:.45},{opacity:0,transform:`translate(${Math.cos(a)*52}px,${Math.sin(a)*40}px) scale(.3)`}],{duration:750,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'})}
  },M_FLY);
  setTimeout(()=>box.remove(),M_FLY+many*110+800);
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
function mReset(back){ask('mResetQ','mResetP','resetYes',()=>{mSet=null;mEdit='';mPick0();mDo({mode:{},given:{},own:null,gifts:{}},L().mResetDone,true)},back)}

/* drawing */
const M_BOWL='<svg viewBox="0 0 24 24" width="44" height="44"><path d="M9 8.5c-1-1.5 1-2.5 0-4.5M14.5 8.5c-1-1.5 1-2.5 0-4.5" fill="none" stroke="#c98d1c" stroke-width="1.5" stroke-linecap="round"/><path d="M2.5 11.5h19a9.5 9.5 0 0 1-5.700 8.700H8.200a9.5 9.5 0 0 1-5.700-8.700z" fill="#f6d98a" stroke="#c98d1c" stroke-width=".9" stroke-linejoin="round"/></svg>';
const M_PEN='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13.6 3.2a2 2 0 0 1 2.8 2.8l-9.2 9.2-3.7.9.9-3.7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
// one counter: its number, with a pencil to type it by hand
function mCard(k){
  const t=L(),owed=k==='owed',n=owed?mLeft():mGifts(),given=mGiven(),ed=mEdit===k,name=owed?t.mOwed:t.mGift,ph=mqP.matches,word=owed?t.mLeftW:t.mGivenW;
  const d=todayStr().slice(0,7),month=Object.entries(feed.gifts).reduce((a,[x,v])=>a+(x.startsWith(d)?v:0),0);
  const sub=owed?(ph?t.mGivenN(fmt(given)):t.mGivenOf(fmt(given),fmt(given+n))):ph?'':t.mMonthN(fmt(month));
  const num=ed?`<form class="gedit" data-k="${k}" novalidate><input id="mNum" type="text" inputmode="numeric" maxlength="5" autocomplete="off" value="${n?dig(n):''}" placeholder="${dig(0)}" aria-label="${name}: ${word}"><button type="submit" class="savebtn" aria-label="${t.save}">${CK}</button></form>`
    :`<b class="gbig${n>999?' long':''}">${fmt(n)}</b><span><b>${word}</b>${sub}</span>`;
  return `<section class="gcard" data-card="${k}" aria-label="${name}"><div class="gh"><h2>${name}</h2><button type="button" class="iconbtn" data-m="edit" data-k="${k}" aria-label="${t.edit}: ${name}" title="${t.edit}" ${ed?'disabled':''}>${M_PEN}</button></div><div class="gn">${num}</div>${owed?`<div class="phbar"><i style="width:${n+given?given/(n+given)*100:0}%"></i></div>`:''}</section>`;
}
// adding meals: pick the counter, press an amount, see the sum, then confirm
const mSum=k=>{const t=L(),n=mAmt(k);return `<span>${k==='owed'?`${t.dayN(fmt(n))} × ${t.mPoor}`:t.mGiftP}</span><b>${t.mMeals(fmt(n))}</b>`};
function mAddHtml(){
  const t=L(),k=mKind,owed=k==='owed',left=mLeft(),none=owed&&!left,fresh=none&&!mGiven()&&feed.own===null&&!mRows().length;
  if(owed&&/\d/.test(mPick.owed)&&+mPick.owed>left)mPick.owed='1';
  const chip=(v,n,w)=>`<button type="button" role="radio" aria-checked="${!none&&mPick[k]===v}" data-m="pick" data-n="${v}" ${none||owed&&n>left?'disabled':''}><b>${fmt(n)}</b>${w}</button>`;
  const other=`<label class="${!none&&mPick[k]==='other'?'on':''}"><input id="mOther" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="…" value="${mOther[k]?dig(mOther[k]):''}" ${none?'disabled':''}>${t.mOtherN}</label>`;
  return `<section class="gcard gadd" aria-label="${t.mHow}"><span class="seg" role="radiogroup" aria-label="${t.mFor}">${['owed','gift'].map(x=>`<button type="button" role="radio" aria-checked="${x===k}" data-m="kind" data-k="${x}">${x==='owed'?t.mOwed:t.mGift}</button>`).join('')}</span><h2>${t.mHow}</h2>`+
   `<div class="chips" role="radiogroup" aria-label="${t.mHow}">${chip('1',1,t.mC1)}${chip('3',3,t.mC3)}${chip('7',7,t.mC7)}${owed?chip('all',left,t.mCAll):chip('30',30,t.mC30)}${other}</div>`+
   `<div class="gsum">${fresh?`<span>${t.mNone}</span>`:none?`<span>${t.mGivenOf(fmt(mGiven()),fmt(mGiven()))}</span>`:mSum(k)}</div>`+
   (fresh?`<button type="button" class="pray" data-m="set">${t.mSetB}</button>`:none?`<button type="button" class="pray done" disabled>${CK}${t.mAll}</button>`:`<button type="button" class="pray" data-m="give" ${mAmt(k)?'':'disabled'}>${t.mAdd(fmt(mAmt(k)))}</button>`)+`</section>`;
}
// another amount was picked: only the marks, the sum and the button change
function mPicked(){
  const k=mKind,n=mAmt(k),box=document.querySelector('.gadd');
  box.querySelectorAll('[data-m=pick]').forEach(b=>b.setAttribute('aria-checked',b.dataset.n===mPick[k]));
  box.querySelector('.chips label').classList.toggle('on',mPick[k]==='other');
  if(mPick[k]!=='other'){mOther[k]=0;$('mOther').value=''}
  box.querySelector('.gsum').innerHTML=mSum(k);const g=box.querySelector('[data-m=give]');g.textContent=L().mAdd(fmt(n));g.disabled=!n;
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
  box.innerHTML=mSet?mSetHtml():`<div class="fgrid"><div class="stats">${mCard('owed')}${mCard('gift')}</div>${mAddHtml()}</div>${mqP.matches?`<div class="fbtns">${btns}</div>`:`<div class="actrow"><div class="actbtns">${btns}</div><p class="nowline">${$('nowLine').innerHTML}</p></div>`}`;
  // the numbers that changed move, as on the other pages
  const now={owed:mLeft(),gift:mGifts(),given:mGiven(),set:!!mSet,lang},was=mWas;mWas=now;
  if(was&&was.lang===lang){
    if(was.set!==now.set)box.querySelectorAll('.gcard,.mset').forEach((e,i)=>fAn(e,[{opacity:0,transform:'translateY(14px) scale(.98)'},{opacity:1,transform:'none'}],320,i*50));
    else if(!now.set){['owed','gift'].forEach(k=>{const d=now[k]-was[k],b=box.querySelector(`[data-card=${k}] .gbig`);if(d&&b){b.classList.add((k==='owed')===(d<0)?'down':'up');b.parentNode.insertAdjacentHTML('beforeend',`<i class="hit" aria-hidden="true">${(d>0?'+':'−')+fmt(Math.abs(d))}</i>`)}});
      const pc=x=>x.owed+x.given?x.given/(x.owed+x.given)*100:0;if(pc(was)!==pc(now))fAn(box.querySelector('.phbar i'),[{width:pc(was)+'%'},{width:pc(now)+'%'}],700,mLate)}
  }
  if(key){const e=box.querySelector(key+':not(:disabled)')||(had.dataset.m==='give'&&box.querySelector('.gadd .pray:not(:disabled)'));if(e)e.focus({preventScroll:true})}
}
function mEditOpen(k){mEdit=k;mRender(true);const i=$('mNum');i.focus({preventScroll:true});i.select()}
function mEditEnd(save){
  const k=mEdit,i=$('mNum');if(!k||!i)return;const v=parseInt(toLat(i.value).replace(/\D/g,''),10);mEdit='';i.blur();
  const was=feed;if(save&&!isNaN(v))mType(k,v);if(feed===was)mRender(true);
}
$('feed').addEventListener('click',e=>{
  const b=e.target.closest('[data-m]');if(!b||b.disabled)return;const m=b.dataset.m,k=b.dataset.k;
  if(m==='give')mGive(mKind);
  else if(m==='pick'){if(mPick[mKind]!==b.dataset.n){mPick[mKind]=b.dataset.n;mPicked()}}
  else if(m==='kind'){if(k!==mKind){mKind=k;mRender(true)}}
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
$('feed').addEventListener('input',e=>{const i=e.target,v=parseInt(toLat(i.value).replace(/\D/g,''),10);
  if(i.id==='mNum'){i.value=isNaN(v)?'':dig(v);return}
  if(i.dataset.set){const n=mSet[i.dataset.set]=v||0;mSet.dirty=true;i.value=n?dig(n):'';document.querySelector('.mset .clr').disabled=!mSet.owed&&!mSet.gift;return}
  if(i.id==='mOther'){const n=mOther[mKind]=Math.min(v||0,mKind==='owed'?mLeft():9999);mPick[mKind]='other';i.value=n?dig(n):'';mPicked()}});
$('feed').addEventListener('focusin',e=>{if(e.target.id==='mOther'&&mPick[mKind]!=='other'){mPick[mKind]='other';mPicked()}
  if(e.target.dataset.set)setTimeout(()=>{try{e.target.select()}catch(x){}},0)});
$('feed').addEventListener('focusout',e=>{if(e.target.id==='mNum')setTimeout(()=>{if(mEdit&&document.activeElement!==$('mNum')&&!document.activeElement.closest('.gedit'))mEditEnd(true)},120)});
$('feed').addEventListener('keydown',e=>{if(e.key==='Escape'&&mEdit)mEditEnd(false);else if(e.key==='Enter'&&e.target.dataset.set){e.preventDefault();e.target.blur();mSave()}
  else if(e.key==='Enter'&&e.target.id==='mOther'){e.preventDefault();e.target.blur();mGive(mKind)}});
$('feed').addEventListener('submit',e=>{e.preventDefault();mEditEnd(true)});
// phones: Fasting and Feeding share the Fasting tab, with this switch in the header in place of the page's name
$('fdSw').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b&&b.dataset.view!==view)fLeave(()=>setView(b.dataset.view),b)});
{const _m=render;render=function(){_m();mRender()}}
