// Brings together what changed on this device and what changed in the Google Drive copy since they were last the same,
// so nothing logged on either side is lost. Only works things out: it saves nothing and draws nothing.
// a whole number from 0 up, whatever the saved data says
const whole=v=>{const n=Math.round(+v);return n>0&&n<1e15?n:0};
const objOf=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const keysOf=(...a)=>[...new Set(a.flatMap(x=>Object.keys(objOf(x))))];
// the same text for the same data, whatever order its fields are in
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
const alike=(a,b)=>canon(a)===canon(b);
// saved fasting data, checked; a copy saved before fasting existed has none, and then what is here stays
function fastOf(f){const n={},dates={};(Array.isArray(f.list)?f.list:[]).forEach(r=>{if(!r)return;const y=whole(r.y);if(whole(r.n))n[y]=(n[y]||0)+whole(r.n);const d=Array.isArray(r.d)?[...new Set(r.d.map(whole))].filter(x=>x>0&&x<31).sort((a,b)=>a-b):[];if(d.length)dates[y]=d});
  const days={};Object.entries(objOf(f.days)).forEach(([k,y])=>{if(/^\d{4}-\d\d-\d\d$/.test(k))days[k]=whole(y)});
  return {goal:[1,2,3,4,5,6,7].includes(+f.goal)?+f.goal:2,list:Object.entries(n).map(([y,n])=>({y:+y,n,...(dates[y]?{d:dates[y]}:{})})),days}}
// saved feeding data, checked
function feedOf(f){const nums=(x,ok)=>Object.fromEntries(Object.entries(objOf(x)).filter(([k,v])=>ok.test(k)&&whole(v)).map(([k,v])=>[k,whole(v)]));
  return {given:nums(f.given,/^\d{1,4}$/),own:f.own===null||f.own===undefined?null:whole(f.own),gifts:nums(f.gifts,/^(\d{4}-\d\d-\d\d)?$/)}}

// fields of the file that this version doesn't know. They are kept, so an older page never wipes what a newer one saved.
const KNOWN=['v','prayers','settings','fast','feed','updatedAt','owner','log'];
const extraOf=d=>Object.fromEntries(Object.entries(objOf(d)).filter(([k])=>!KNOWN.includes(k)));
// saved data in one clean form: {prayers, goal, days (today's too), fast, extra}
function docOf(d){
  d=objOf(d);const s=objOf(d.settings),pr=objOf(d.prayers),days={},ap=a=>Object.fromEntries(P.filter(p=>whole(objOf(a)[p])).map(p=>[p,whole(a[p])]));
  Object.entries(objOf(s.days)).forEach(([k,r])=>{if(!r||typeof r!=='object')return;const a=ap(r.applied),n=r.n!=null?whole(r.n):Math.max(1,...Object.values(a));if(n||anyA(a))days[k]={n,g:whole(r.g)||n,applied:a}});
  const td=objOf(s.today);if(td.date&&!days[td.date]&&anyA(ap(td.applied)))days[td.date]={n:whole(td.n),g:+s.goal===2?2:1,applied:ap(td.applied)};
  return {prayers:Object.fromEntries(P.map(p=>[p,{remaining:whole(objOf(pr[p]).remaining),done:whole(objOf(pr[p]).done)}])),goal:+s.goal===2?2:1,days,fast:d.fast?fastOf(d.fast):null,feed:d.feed?feedOf(d.feed):null,extra:extraOf(d)};
}

// One value changed on both sides: the newer side's (mine: this device is the newer one).
const pick3=(b,m,t,mine)=>alike(m,b)?t:alike(t,b)||mine?m:t;
const map3=(b,m,t,mine)=>{const o={};keysOf(b,m,t).forEach(k=>{const v=pick3(objOf(b)[k],objOf(m)[k],objOf(t)[k],mine);if(v!==undefined)o[k]=v});return o};
// An amount owed, typed or set. Small steps on both sides add up ("+1 missed" on each); if both typed a number, the newer one counts.
const owed3=(b,m,t,mine)=>{const x=m-b,y=t-b;return Math.max(0,!x||!y?b+x+y:Math.abs(x)<=10&&Math.abs(y)<=10?b+x+y:mine?m:t)};

function fast3(b,m,t,mine){
  if(!m||!t)return m||t;b=b||fastOf({});
  const days=map3(b.days,m.days,t.days,mine),row=(f,y)=>f.list.find(r=>r.y===y)||{n:0},cnt=(d,y)=>Object.values(d).filter(v=>v===y).length,all=(f,y)=>row(f,y).n+cnt(f.days,y);
  const ys=[...new Set([b,m,t].flatMap(f=>[...f.list.map(r=>r.y),...Object.values(f.days)]))].sort((a,c)=>a-c);
  const list=ys.map(y=>{const n=Math.max(0,pick3(all(b,y),all(m,y),all(t,y),mine)-cnt(days,y)); // a date is made up once, even if both sides marked it
    const [B,M,T]=[b,m,t].map(f=>row(f,y).d||[]),d=[...new Set([...M,...T])].filter(x=>M.includes(x)&&T.includes(x)||!B.includes(x)).sort((a,c)=>a-c).slice(-n);
    return {y,n,...(n&&d.length?{d}:{})}}).filter(r=>r.n);
  return {goal:pick3(b.goal,m.goal,t.goal,mine),list,days};
}

// meals given on both sides add up; a number typed for the meals owed goes down by the ones given against it (given[0])
function feed3(b,m,t,mine){
  if(!m||!t)return m||t;b=b||feedOf({});
  const sum=k=>{const o={};keysOf(m[k],t[k]).forEach(x=>{const n=(m[k][x]||0)+(t[k][x]||0)-(b[k][x]||0);if(n>0)o[x]=n});return o},all=f=>f.own===null?null:f.own+(f.given[0]||0);
  const given=sum('given'),own=pick3(all(b),all(m),all(t),mine);
  return {given,own:own===null?null:Math.max(0,own-(given[0]||0)),gifts:sum('gifts')};
}

function days3(b,m,t,mine,today){
  const out={},twice={};
  keysOf(b,m,t).forEach(k=>{const [B,M,T]=[b[k],m[k],t[k]];
    if(alike(M,B)||alike(T,B)){const r=alike(M,B)?T:M;if(r)out[k]=r;return}
    const a=r=>objOf(r&&r.applied),full=r=>P.every(p=>a(r)[p]>0);
    if(!B&&k!==today&&full(M)&&alike(a(M),a(T))){P.forEach(p=>twice[p]=(twice[p]||0)+a(M)[p]);out[k]=mine?M:T;return} // the same past day marked on both: once
    const s={};P.forEach(p=>{const v=(a(M)[p]||0)+(a(T)[p]||0)-(a(B)[p]||0);if(v>0)s[p]=v});
    if(!anyA(s))return;const g=r=>r?r.g:0,n=r=>r?r.n:0;
    out[k]={n:Math.max(n(M),n(T),Math.min(...P.map(p=>s[p]||0))),g:Math.max(g(M),g(T)),applied:s}});
  return {days:out,twice};
}

// base: the last copy both sides had. mine and theirs: this device and Drive now. mineNewer decides only what can't be added up.
function merge3(base,mine,theirs,mineNewer,today){
  const [b,m,t]=[base,mine,theirs].map(docOf),{days,twice}=days3(b.days,m.days,t.days,mineNewer,today),prayers={};
  P.forEach(p=>{const [B,M,T]=[b,m,t].map(d=>d.prayers[p]),done=Math.max(0,M.done+T.done-B.done-(twice[p]||0));
    prayers[p]={remaining:Math.max(0,owed3(B.remaining+B.done,M.remaining+M.done,T.remaining+T.done,mineNewer)-done),done}});
  const td=days[today],fast=fast3(b.fast,m.fast,t.fast,mineNewer),feed=feed3(b.feed,m.feed,t.feed,mineNewer);
  return {...map3(b.extra,m.extra,t.extra,mineNewer),v:1,prayers,settings:{goal:pick3(b.goal,m.goal,t.goal,mineNewer),today:{date:today,n:td?td.n:0,applied:td?td.applied:{}},days},...(fast?{fast}:{}),...(feed?{feed}:{})};
}
