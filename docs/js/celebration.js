// The crescent, stars and doaa when today's goal is reached.
// a crescent, stars and a doaa when today's goal is reached, by the goal button or prayer by prayer
let cheerWas=null,cheerTap=-1e9;
['click','submit'].forEach(k=>document.addEventListener(k,()=>cheerTap=performance.now(),true));
function cheerCheck(){
  const n=P.reduce((a,p)=>a+(+tdy().applied[p]||0),0),now={day:todayStr(),done:loaded&&goalProg().done,n},was=cheerWas;cheerWas=now;
  if(was&&was.day===now.day&&!was.done&&now.done&&now.n>was.n&&performance.now()-cheerTap<800){hit('goal_done');requestAnimationFrame(()=>cheer())} // not on load, on sync or when only the goal changes
  if(was&&was.done&&!now.done)document.querySelector('.cheer')?.remove(); // undone while it plays
}
// no buttons by keyboard either while it plays
['keydown','keyup'].forEach(k=>document.addEventListener(k,e=>{if(['Enter',' ','Tab'].includes(e.key)&&document.querySelector('.cheer')){e.preventDefault();e.stopPropagation()}},true));
function cheer(line=''){ // line: what was finished, under the doaa // the whole screen dims, and the scene plays in the middle of it
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  if($('goalBtn').offsetWidth){$('goalBtn').classList.add('go');setTimeout(()=>$('goalBtn').classList.remove('go'),1100)}
  document.querySelector('.cheer')?.remove();
  const W=innerWidth,H=innerHeight,box=document.createElement('div');
  box.className='cheer';box.setAttribute('aria-hidden','true');
  const x=W/2,y=H/2-56, // y is the moon's middle; the words are below it
    ease='cubic-bezier(.2,.8,.2,1)',add=(c,html,css)=>{const d=document.createElement('div');d.className=c;d.innerHTML=html;d.style.cssText=css;box.append(d);return d},
    go=(d,frames,duration,delay)=>d.animate(frames.map(f=>({easing:ease,...f})),{duration,delay,fill:'both'});
  document.body.append(box);
  go(add('sky','',''),[{opacity:0},{opacity:1,offset:.14},{opacity:1,offset:.86},{opacity:0}],3500,100);
  go(add('moon','<svg viewBox="0 0 60 60"><path d="M37 8a22 22 0 1 0 14 31A18.5 18.5 0 0 1 37 8z" fill="#fff0bd"/></svg>',`left:${x-65}px;top:${y-65}px`),
    [{opacity:0,transform:`translateY(${Math.min(260,H-y)}px) rotate(-30deg)`},{opacity:1,offset:.12},{opacity:1,transform:'none',offset:.36},{opacity:1,transform:'none',offset:.87},{opacity:0,transform:'translateY(-14px)'}],3400,150);
  const wide=Math.min(1.6,Math.max(1,W/620));
  [[-130,-70,20],[-85,-115,13],[-20,-98,16],[70,-110,22],[128,-50,14],[-140,20,13],[140,38,20],[-104,62,14],[104,82,13],[96,-8,12],[-78,-22,11],[-152,104,14],[150,130,16]].forEach(([a,b,s],i)=>{
    const d=add('','<svg viewBox="-10 -10 20 20"><path d="M0-10Q1.4-1.4 10 0Q1.4 1.4 0 10Q-1.4 1.4-10 0Q-1.4-1.4 0-10Z" fill="currentColor"/></svg>',`left:${x+a*wide-s/2}px;top:${y+b-s/2}px;width:${s}px;height:${s}px;color:${i%3?'#fff3cf':'#ffc94d'}`);
    d.animate([{opacity:0,transform:'scale(0) rotate(-40deg)'},{opacity:1,transform:'none',offset:.4},{opacity:0,transform:'scale(0) rotate(40deg)'}],{duration:1250,delay:800+i*110,easing:'ease-in-out',fill:'both'})});
  const say=add('doaa','تقبّل الله',`top:${y+66}px`);say.lang='ar';
  say.animate([{clipPath:'inset(0 0 0 100%)'},{clipPath:'inset(0)'}],{duration:900,delay:950,easing:'ease-in-out',fill:'both'});
  say.animate([{backgroundPosition:'100% 0'},{backgroundPosition:'0 0'}],{duration:1100,delay:1650,easing:'ease-in-out',fill:'both'});
  const means=add('means','May Allah accept',`top:${y+152}px`);means.lang='en';go(means,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],450,1550);
  const did=line&&add('did',esc(line),`top:${y+188}px`);if(did)go(did,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],450,1750);
  [say,means,did].forEach(d=>d&&d.animate([{opacity:1},{opacity:0}],{duration:400,delay:3150,fill:'forwards'}));
  setTimeout(()=>box.remove(),3700);
}
