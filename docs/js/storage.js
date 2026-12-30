// Saving in this browser, Google sign-in and syncing with the person's own Google Drive.
/* ---------- storage: this browser always; Google Drive app folder when signed in ---------- */
function snapshot(){const pr={};P.forEach(p=>pr[p]={remaining:Math.max(0,Math.round(+st[p].remaining||0)),done:Math.max(0,Math.round(+st[p].done||0))});return {v:1,prayers:pr,settings:{goal:settings.goal===2?2:1,today:settings.today||null,days:settings.days||{}},fast,feed,updatedAt:meta.updatedAt}}
// a whole number from 0 up, whatever the saved data says
const whole=v=>{const n=Math.round(+v);return n>0&&n<1e15?n:0};
// saved fasting data, checked; a copy saved before fasting existed has none, and then what is here stays
function fastOf(f){const n={},dates={};(Array.isArray(f.list)?f.list:[]).forEach(r=>{if(!r)return;const y=whole(r.y);if(whole(r.n))n[y]=(n[y]||0)+whole(r.n);const d=Array.isArray(r.d)?[...new Set(r.d.map(whole))].filter(x=>x>0&&x<31).sort((a,b)=>a-b):[];if(d.length)dates[y]=d});
  const days={};Object.entries(f.days&&typeof f.days==='object'?f.days:{}).forEach(([k,y])=>{if(/^\d{4}-\d\d-\d\d$/.test(k))days[k]=whole(y)});
  return {goal:[1,2,3,4,5,6,7].includes(+f.goal)?+f.goal:2,list:Object.entries(n).map(([y,n])=>({y:+y,n,...(dates[y]?{d:dates[y]}:{})})),days}}
// saved feeding data, checked
function feedOf(f){const o=x=>x&&typeof x==='object'?Object.entries(x):[],nums=(x,ok)=>Object.fromEntries(o(x).filter(([k,v])=>ok.test(k)&&whole(v)).map(([k,v])=>[k,whole(v)]));
  return {mode:Object.fromEntries(o(f.mode).filter(([y,m])=>/^\d{4}$/.test(y)&&(m===1||m===2))),given:nums(f.given,/^\d{1,4}$/),own:f.own===null||f.own===undefined?null:whole(f.own),gifts:nums(f.gifts,/^(\d{4}-\d\d-\d\d)?$/)}}
function apply(d){if(!d||!d.prayers)return;hist.length=0;if(d.fast){fast=fastOf(d.fast);fHist.length=0}if(d.feed){feed=feedOf(d.feed);mHist.length=0}P.forEach(p=>{const v=d.prayers[p]||{};st[p]={remaining:whole(v.remaining),done:whole(v.done)}});const s=d.settings||{};settings={goal:+s.goal===2?2:1,days:(s.days&&typeof s.days==='object'&&!Array.isArray(s.days))?s.days:{},today:s.today||(s.goalDate?{date:s.goalDate,n:+s.goal===2?2:1,applied:s.goalApplied||{}}:null)};meta.updatedAt=+d.updatedAt||0}
function persist(changed){
  if(changed)meta.updatedAt=Date.now();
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
function silent(){
  let tried='';try{tried=sessionStorage.getItem('qadaa-silent')}catch(e){}
  if(tried){needReconnect=true;ui();return false}
  try{sessionStorage.setItem('qadaa-silent','1')}catch(e){}
  persist(false);location.replace(authUrl('none',G&&G.email));return true;
}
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
  if(!on)setSync(null);else if(needReconnect)setSync(null);else if($('sync').hidden)setSync('synced');
}
async function api(method,url,body,type){
  const r=await fetch(url,{method,headers:{Authorization:'Bearer '+G.token,...(type?{'Content-Type':type}:{})},body});
  if(r.status===401){G.token='';saveG();throw Object.assign(new Error('auth'),{auth:true})}
  if(!r.ok)throw new Error(method+' '+r.status);
  return r;
}
async function findFile(){
  if(G.fileId)return G.fileId;
  const r=await api('GET','https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id,modifiedTime)&pageSize=10&q='+encodeURIComponent(`name='${FILE}' and trashed=false`));
  const f=(await r.json()).files||[];G.fileId=f.length?f[0].id:'';saveG();return G.fileId;
}
async function readRemote(id){const r=await api('GET',`https://www.googleapis.com/drive/v3/files/${id}?alt=media`);return r.json()}
async function writeRemote(){
  const body=JSON.stringify(snapshot());
  const id=await findFile();
  if(id){await api('PATCH',`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`,body,'application/json');return}
  const b='qadaa'+Date.now();
  const multi=`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name:FILE,parents:['appDataFolder']})}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`;
  const r=await api('POST','https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',multi,'multipart/related; boundary='+b);
  G.fileId=(await r.json()).id;saveG();
}
const sumOf=d=>P.reduce((a,p)=>a+(+((d.prayers||{})[p]||{}).remaining||0),0);
const fSumOf=d=>((d.fast||{}).list||[]).reduce((a,r)=>a+(+r.n||0),0),fHas=d=>!!d.fast&&(fSumOf(d)>0||Object.keys(d.fast.days||{}).length>0);
const mHas=d=>{if(!d.feed)return false;const f=feedOf(d.feed);return f.own!==null||[f.mode,f.given,f.gifts].some(x=>Object.keys(x).length>0)};
const hasData=d=>!!d&&(fHas(d)||mHas(d)||P.some(p=>{const v=(d.prayers||{})[p]||{};return +v.remaining||+v.done}));
const fKey=d=>JSON.stringify(fastOf(d.fast||{}),(k,v)=>k==='list'?[...v].sort((a,b)=>a.y-b.y):v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort()):v);
const mKey=d=>JSON.stringify(feedOf(d.feed||{}),(k,v)=>v&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort()):v);
const same=(a,b)=>(!a.feed||!b.feed||mKey(a)===mKey(b))&&(!a.fast||!b.fast||fKey(a)===fKey(b))&&P.every(p=>{const x=(a.prayers||{})[p]||{},y=(b.prayers||{})[p]||{};return (+x.remaining||0)===(+y.remaining||0)&&(+x.done||0)===(+y.done||0)});
function choose(remote){
  return new Promise(res=>{
    const t=L(),m=$('cModal'),tot=d=>t.totalOf(fmt(sumOf(d)))+(fSumOf(d)?' · '+t.fTotOf(fmt(fSumOf(d))):'')+(d.feed&&(g=>g?' · '+t.mTotOf(fmt(g)):'')(((f)=>[f.given,f.gifts].reduce((a,x)=>a+Object.values(x).reduce((p,n)=>p+n,0),0))(feedOf(d.feed)))||'');
    $('cDrive').innerHTML=`${t.useDrive()}<small>${tot(remote)}</small>`;
    $('cLocal').innerHTML=`${t.useLocal()}<small>${tot(snapshot())}</small>`;
    m.hidden=false;$('cDrive').focus();
    $('cDrive').onclick=()=>{m.hidden=true;res('drive')};$('cLocal').onclick=()=>{m.hidden=true;res('local')};
  });
}
async function sync(first){
  if(!tokenOk()){if(G&&G.email&&!needReconnect)silent();return}
  if(syncing){again=true;return}
  syncing=true;setSync('syncing');
  try{
    const id=await findFile();
    if(!id){await writeRemote()}
    else{
      const R=await readRemote(id),L0=snapshot();
      if(first&&meta.owner!==G.email){
        let pick='drive';
        if(!hasData(R))pick='local';
        else if(hasData(L0)&&!same(R,L0))pick=await choose(R);
        if(pick==='drive'){apply(R);render()}else{meta.updatedAt=Date.now();await writeRemote()}
      }else if((+R.updatedAt||0)>meta.updatedAt){apply(R);render()}
      else if(meta.updatedAt>(+R.updatedAt||0)){await writeRemote()}
    }
    meta.owner=G.email;persist(false);setSync('synced');
  }catch(e){
    console.warn(e);
    if(e.auth){if(!silent())setSync(null)}else{setSync('syncErr');clearTimeout(syncT);syncT=setTimeout(()=>sync(false),30000)}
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
    if(G&&G.email){needReconnect=true;ui()}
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
  G=null;saveG();needReconnect=false;meta.owner='';persist(false);setSync(null);ui();toast(L().signedOutMsg);
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&tokenOk())sync(false)});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{apply(JSON.parse(e.newValue));render()}catch(x){}}});
