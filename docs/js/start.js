// Loaded last: a new day at midnight, keeping the focus while drawing, then the first drawing.
// a page left open past midnight starts the new day by itself: the goal goes back to not done
let dayShown=todayStr();
function newDay(){if(!loaded||editing||PH.edit||todayStr()===dayShown)return;if(fM&&ds(fM).slice(0,7)===dayShown.slice(0,7))fM=null;dayShown=todayStr();render()} // a number being typed is kept; the day changes right after
setInterval(newDay,1000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')newDay()});

// Drawing replaces the buttons, so give the focus back to the same one (or to its count when it can't be pressed any more)
function keepFocus(draw){
  const a=document.activeElement,box=a&&a.closest('#grid,#ph'),d=box&&{...a.dataset},ed=box&&a.closest('.edit');
  draw();
  if(!box||document.contains(a)||(document.activeElement&&document.activeElement!==document.body))return;
  const p=d.p||(ed&&ed.dataset.p),q=[];
  if(box.id==='grid'){if(!ed&&d.act)q.push(`[data-act="${d.act}"][data-p="${p}"]:not(.num)`);if(!ed||!mqP.matches)q.push('#n-'+p)}
  else if(d.phAct){q.push(`[data-ph-act="${d.phAct}"]${p?`[data-p="${p}"]`:''}${d.n?`[data-n="${d.n}"]`:''}`);if(p)q.push(`[data-ph-act=edit][data-p="${p}"]`)}
  for(const x of q){const e=box.querySelector(x);if(e&&!e.disabled){e.focus({preventScroll:true});return}}
}
{const _d=drawTimes;drawTimes=()=>keepFocus(_d)}
const _render=render;render=function(){keepFocus(_render);ui();cheerCheck();const k=$('sync').dataset.k;if(k&&!$('sync').hidden)$('sync').textContent=L()[k]};
render();document.documentElement.classList.remove('booting');
if(performance.getEntriesByType('navigation')[0]?.type!=='reload'&&!/access_token|error/.test(location.hash))hit('open'); // a new visit, not a reload or the way back from Google
afterRedirect().then(done=>{if(!done)sync(true)});
