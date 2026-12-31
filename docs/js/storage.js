// Saving in this browser, Google sign-in and syncing with the person's own Google Drive.
/* ---------- storage: this browser always; Google Drive app folder when signed in ---------- */
let extra={}; // what a newer version saved and this one doesn't know
function snapshot(){const pr={};P.forEach(p=>pr[p]={remaining:Math.max(0,Math.round(+st[p].remaining||0)),done:Math.max(0,Math.round(+st[p].done||0))});return {...extra,v:1,prayers:pr,settings:{goal:settings.goal===2?2:1,today:settings.today||null,days:settings.days||{}},fast,feed,updatedAt:meta.updatedAt}}
function apply(d){if(!d||!d.prayers)return;hist.length=0;extra=extraOf(d);if(d.fast){fast=fastOf(d.fast);fHist.length=0}if(d.feed){feed=feedOf(d.feed);mHist.length=0}P.forEach(p=>{const v=d.prayers[p]||{};st[p]={remaining:whole(v.remaining),done:whole(v.done)}});const s=d.settings||{};settings={goal:+s.goal===2?2:1,days:(s.days&&typeof s.days==='object'&&!Array.isArray(s.days))?s.days:{},today:s.today||(s.goalDate?{date:s.goalDate,n:+s.goal===2?2:1,applied:s.goalApplied||{}}:null)};meta.updatedAt=+d.updatedAt||0}
function persist(changed){
  if(changed)meta.updatedAt=Math.max(Date.now(),meta.updatedAt+1);
  try{localStorage.setItem(KEY,JSON.stringify({...snapshot(),owner:meta.owner||''}))}catch(e){console.warn(e)}
  if(changed)queueSync();
}
try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d){apply(d);meta.owner=d.owner||''}}catch(e){}
loaded=true;col=true;

const CID='619285846838-proa5n1k63f6h5frjr181tr2u85gkqq6.apps.googleusercontent.com';
const SCOPE='https://www.googleapis.com/auth/drive.appdata email';
const GK='qadaa-google',FILE='qadaa.json';
const REDIR=location.origin+location.pathname.replace(/index\.html$/,'');
let G=null,syncT=0,syncing=false,again=false,needReconnect=false;
try{G=JSON.parse(localStorage.getItem(GK)||'null')}catch(e){}
const saveG=()=>{try{G?localStorage.setItem(GK,JSON.stringify(G)):localStorage.removeItem(GK)}catch(e){}};
const tokenOk=()=>!!(G&&G.token&&G.exp>Date.now());
function authUrl(prompt,hint){
  const s=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
  try{sessionStorage.setItem('qadaa-state',s)}catch(e){}
  const u=new URLSearchParams({client_id:CID,redirect_uri:REDIR,response_type:'token',scope:SCOPE,include_granted_scopes:'true',state:s,prompt});
  if(hint)u.set('login_hint',hint);
  return 'https://accounts.google.com/o/oauth2/v2/auth?'+u;
}
function signIn(){if(!(G&&G.email))hit('signin_start');persist(false);location.assign(authUrl('select_account'))}
// Renewing the sign-in leaves the page for a moment, so it only happens when the page opens, or on coming back to it with nothing to lose.
// In the middle of using it, "Reconnect" shows instead and the counts stay saved here.
async function silent(){
  let tried='';try{tried=sessionStorage.getItem('qadaa-silent')}catch(e){}
  if(tried)return reconnect();
  try{await fetch('https://www.googleapis.com/generate_204',{mode:'no-cors',cache:'no-store'})}catch(e){setSync('syncErr');addEventListener('online',()=>sync(true),{once:true});return} // no connection: stay on the page
  if(!idle())return reconnect();
  try{sessionStorage.setItem('qadaa-silent','1')}catch(e){}
  persist(false);location.replace(authUrl('none',G&&G.email));
}
function reconnect(){needReconnect=true;ui()}
const idle=()=>!hist.length&&!fHist.length&&!mHist.length&&!mEdit&&!setOpen&&!editing&&!PH.edit&&!gateOpen&&!fSet&&!document.querySelector('.modal:not([hidden])');
function setSync(k){const el=$('sync');if(!k){el.hidden=true;return}el.hidden=false;el.className='sync'+(k==='synced'?' ok':k==='syncErr'?' bad':'');el.textContent=L()[k];el.dataset.k=k}
// The sign-in panel only opens from the header's Sign in button.
var gateOpen=false;
function openGate(){gateOpen=true;ui();$('signin').focus({preventScroll:true})}
function closeGate(){gateOpen=false;ui();$('hdrIn').focus({preventScroll:true})}
function ui(){
  const t=L(),on=!!(G&&G.email);
  $('who').textContent=on?G.email:'';
  $('signout').hidden=!on;$('hdrIn').hidden=on&&!needReconnect;
  $('gate').hidden=!gateOpen;
  $('gateH').textContent=needReconnect?t.reH:t.gateH;$('gateP').textContent=needReconnect?t.reP:t.gateP;
  $('hdrInT').textContent=needReconnect?t.reBtn:t.signInShort;$('hdrIn').setAttribute('aria-label',needReconnect?t.reH:t.signInShort);
  if(!on||needReconnect)setSync(null);else if($('sync').hidden)setSync('synced');
}
async function api(method,url,body,type){
  const r=await fetch(url,{method,headers:{Authorization:'Bearer '+G.token,...(type?{'Content-Type':type}:{})},body});
  if(r.status===401){G.token='';saveG();throw Object.assign(new Error('auth'),{auth:true})}
  if(!r.ok)throw Object.assign(new Error(method+' '+r.status),{status:r.status});
  return r;
}
async function findFile(){
  if(G.fileId)return G.fileId;
  const r=await api('GET','https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id,modifiedTime)&pageSize=10&q='+encodeURIComponent(`name='${FILE}' and trashed=false`));
  const f=(await r.json()).files||[];G.fileId=f.length?f[0].id:'';saveG();return G.fileId;
}
async function readRemote(id){const r=await api('GET',`https://www.googleapis.com/drive/v3/files/${id}?alt=media`);return r.json()}
async function writeRemote(doc){
  const body=JSON.stringify(doc);
  const id=await findFile();
  if(id){await api('PATCH',`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`,body,'application/json');return}
  const b='qadaa'+Date.now();
  const multi=`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name:FILE,parents:['appDataFolder']})}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`;
  const r=await api('POST','https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',multi,'multipart/related; boundary='+b);
  G.fileId=(await r.json()).id;saveG();
}
const sumOf=d=>P.reduce((a,p)=>a+(+((d.prayers||{})[p]||{}).remaining||0),0);
const fSumOf=d=>((d.fast||{}).list||[]).reduce((a,r)=>a+(+r.n||0),0),fHas=d=>!!d.fast&&(fSumOf(d)>0||Object.keys(d.fast.days||{}).length>0);
const mHas=d=>{if(!d.feed)return false;const f=feedOf(d.feed);return f.own!==null||[f.given,f.gifts].some(x=>Object.keys(x).length>0)};
const hasData=d=>!!d&&(fHas(d)||mHas(d)||P.some(p=>{const v=(d.prayers||{})[p]||{};return +v.remaining||+v.done}));
const same=(a,b)=>{const x=docOf(a),y=docOf(b);return alike(x.prayers,y.prayers)&&['fast','feed',...keysOf(x.extra,y.extra)].every(k=>{const v=x[k]||x.extra[k],w=y[k]||y.extra[k];return !v||!w||alike(v,w)})};
function choose(remote){
  return new Promise(res=>{
    const t=L(),m=$('cModal'),tot=d=>t.totalOf(fmt(sumOf(d)))+(fSumOf(d)?' · '+t.fTotOf(fmt(fSumOf(d))):'')+(d.feed&&(g=>g?' · '+t.mTotOf(fmt(g)):'')(((f)=>[f.given,f.gifts].reduce((a,x)=>a+Object.values(x).reduce((p,n)=>p+n,0),0))(feedOf(d.feed)))||'');
    $('cDrive').innerHTML=`${t.useDrive()}<small>${tot(remote)}</small>`;
    $('cLocal').innerHTML=`${t.useLocal()}<small>${tot(snapshot())}</small>`;
    m.hidden=false;$('cDrive').focus();
    $('cDrive').onclick=()=>{m.hidden=true;res('drive')};$('cLocal').onclick=()=>{m.hidden=true;res('local')};
  });
}
// The last copy that this device and Drive had in common: {email, doc, prev}. prev is what Drive held just before doc was sent.
const BK='qadaa-base';
const readBase=()=>{try{const b=JSON.parse(localStorage.getItem(BK)||'null');return b&&G&&b.email===G.email&&b.doc?b:null}catch(e){return null}};
const saveBase=(doc,prev)=>{try{localStorage.setItem(BK,JSON.stringify({email:G.email,doc,prev:prev||null}))}catch(e){try{localStorage.removeItem(BK)}catch(x){}}};
// Every save adds its time to the file's log. If ours isn't in it, another device saved over it, and ours is added again.
function baseFor(R){
  const b=readBase();if(!b)return null;const u=+b.doc.updatedAt||0,ru=+R.updatedAt||0,log=Array.isArray(R.log)?R.log.map(Number):null;
  return u===ru||(u<ru&&(!log||!log.length||log[0]>u||log.includes(u)))?b.doc:b.prev||b.doc;
}
async function send(R){
  meta.updatedAt=Math.max(Date.now(),meta.updatedAt+1,(+(R||{}).updatedAt||0)+1);persist(false);
  const doc={...snapshot(),log:[...new Set([...(R&&Array.isArray(R.log)?R.log:[]),...(R&&+R.updatedAt?[+R.updatedAt]:[]),meta.updatedAt])].slice(-30)};
  saveBase(doc,R);await writeRemote(doc);
}
function take(d){apply(d);mirrorToday();render()}
async function exchange(first){
  const id=await findFile();
  let R=null;if(id){R=await readRemote(id);if(!R||!R.prayers)R=null}
  const me=snapshot(),joined=meta.owner===G.email;
  if(!R)await send(null);
  else if(!joined&&first){
    let pick='drive';
    if(!hasData(R))pick='local';
    else if(hasData(me)&&!same(R,me))pick=await choose(R);
    if(pick==='drive'){take(R);saveBase(R)}else await send(R);
  }else{
    const base=baseFor(R),ru=+R.updatedAt||0,mineNewer=me.updatedAt>ru;
    const M=base?{...merge3(base,me,R,mineNewer,todayStr()),updatedAt:Math.max(ru,me.updatedAt)}:mineNewer?me:R; // no common copy yet: the newest one
    if(!alike(docOf(M),docOf(me)))take(M);
    if(alike(docOf(M),docOf(R))){meta.updatedAt=ru;saveBase(R)}else await send(R);
  }
  meta.owner=G.email;persist(false);
}
async function sync(first){
  if(!G||!G.email)return;
  if(!tokenOk())return first?silent():reconnect();
  if(syncing){again=true;return}
  syncing=true;setSync('syncing');
  const run=async()=>{try{await exchange(first)}catch(e){if(e.status!==404||!G)throw e;G.fileId='';saveG();await exchange(first)}}; // the Drive copy was deleted: look again, then make a new one
  try{
    await (navigator.locks?navigator.locks.request('qadaa-sync',run):run()); // one tab at a time
    if(G)setSync('synced');
  }catch(e){
    console.warn(e);
    if(!G)setSync(null);
    else if(e.auth){if(first)silent();else reconnect()}else{setSync('syncErr');clearTimeout(syncT);syncT=setTimeout(()=>sync(first),30000)}
  }finally{syncing=false;if(again){again=false;queueSync()}}
}
function queueSync(){if(!(G&&G.email))return;clearTimeout(syncT);if(tokenOk())setSync('syncing');syncT=setTimeout(()=>sync(false),1200)}

async function afterRedirect(){
  const h=new URLSearchParams(location.hash.slice(1));
  if(!h.has('access_token')&&!h.has('error'))return false;
  let st0='';try{st0=sessionStorage.getItem('qadaa-state')||''}catch(e){}
  history.replaceState(null,'',location.pathname+location.search);
  if(!st0||h.get('state')!==st0){return false}
  try{sessionStorage.removeItem('qadaa-state')}catch(e){}
  if(h.has('error')){
    if(G&&G.email)reconnect()
    else if(h.get('error')!=='access_denied')toast(L().signErr);
    return true;
  }
  if(!(h.get('scope')||'').includes('drive.appdata')){toast(L().signErr);return true}
  const tok=h.get('access_token'),exp=Date.now()+(+h.get('expires_in')||3600)*1000-60000;
  let email=G&&G.email||'';
  try{const r=await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+tok}});if(r.ok)email=(await r.json()).email||email}catch(e){}
  if(!email)email='Google';
  if(!(G&&G.email))hit('signin_done');
  const sameAcct=G&&G.email===email;
  G={email,token:tok,exp,fileId:sameAcct?G.fileId:''};saveG();
  try{sessionStorage.removeItem('qadaa-silent')}catch(e){}
  needReconnect=false;ui();await sync(true);return true;
}

$('signin').addEventListener('click',signIn);
$('hdrIn').addEventListener('click',openGate);
$('gate').addEventListener('click',e=>{if(e.target.id==='gate')closeGate()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&gateOpen)closeGate()});
$('gateHide').addEventListener('click',closeGate);
$('signout').addEventListener('click',()=>{
  if(G&&G.token)fetch('https://oauth2.googleapis.com/revoke',{method:'POST',body:new URLSearchParams({token:G.token})}).catch(()=>{});
  G=null;saveG();needReconnect=false;meta.owner='';try{localStorage.removeItem(BK)}catch(e){}persist(false);setSync(null);ui();toast(L().signedOutMsg);
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||!(G&&G.email)||needReconnect)return;if(tokenOk())sync(false);else if(idle())silent()});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{apply(JSON.parse(e.newValue));render()}catch(x){}}});
