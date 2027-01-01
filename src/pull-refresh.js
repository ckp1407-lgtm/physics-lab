// Install a pull-to-refresh gesture only for home-screen (standalone) web apps.
// Regular Safari already provides its own pull-to-refresh.
const refreshParam='_refresh';
const threshold=90;
const deadZone=10;
const interactive='input,select,textarea,button,canvas,[contenteditable],.sidebar';

export function refreshURL(href,stamp=Date.now()){
 const url=new URL(href);
 url.searchParams.set(refreshParam,String(stamp));
 return url.href;
}

export function clearRefreshURL(win){
 const url=new URL(win.location.href);
 if(!url.searchParams.has(refreshParam))return;
 url.searchParams.delete(refreshParam);
 // Keep the canonical URL and the current lecture hash without navigating again.
 win.history.replaceState(win.history.state,'',url.href);
}

export function installPullRefresh(win=window,doc=document){
 const standalone=win.navigator?.standalone===true||win.matchMedia?.('(display-mode: standalone)').matches;
 if(!standalone)return;
 const indicator=doc.getElementById('pull-refresh');
 if(!indicator)return;
 clearRefreshURL(win);
 doc.documentElement.classList.add('standalone-refresh');
 let start=null,locked=false,ready=false,reloading=false;
 const atTop=()=>Math.max(0,win.scrollY||0,doc.documentElement.scrollTop||0,doc.body?.scrollTop||0)<=1;
 const paint=(message,mode='')=>{
  indicator.hidden=!message;
  indicator.className='pull-refresh'+(mode?' '+mode:'');
  indicator.textContent=message||'';
 };
 const reset=()=>{
  start=null;locked=false;ready=false;
  if(!reloading)paint('');
 };
 function begin(e){
  if(reloading)return;
  reset();
  if(e.touches.length!==1||!atTop()||e.target?.closest?.(interactive)||
   (win.visualViewport?.scale||1)>1.01)return;
  const p=e.touches[0];start={x:p.clientX,y:p.clientY,id:p.identifier};
 }
 function move(e){
  if(!start||reloading)return;
  if(e.touches.length!==1||!atTop()||(win.visualViewport?.scale||1)>1.01){reset();return}
  const p=e.touches[0];if(p.identifier!==start.id){reset();return}
  const dx=Math.abs(p.clientX-start.x),dy=p.clientY-start.y;
  if(!locked){
   if(dy< -deadZone||dx>deadZone&&dx>=dy){reset();return}
   if(dy<=deadZone||dy<dx*1.2)return;
   // If the browser has already taken over the gesture, don't trigger a competing refresh.
   if(!e.cancelable){reset();return}
   locked=true;
  }
  if(!e.cancelable){reset();return}
  e.preventDefault();
  // Cancel an established gesture if the user moves mostly sideways.
  if(dx>Math.max(45,dy*1.2)){reset();return}
  ready=dy>=threshold;
  paint(dy>deadZone?(ready?'指を離して更新':'下に引っ張って更新'):'',ready?'is-ready':'');
 }
 function end(e){
  if(!start||reloading)return;
  if(e.touches.length||!atTop()){reset();return}
  if(locked&&ready){
   reloading=true;reset();paint('更新中…','is-refreshing');
   // Distinct URL ensures an HTML request instead of merely reusing a cached document.
   // The query is removed on next initialization, while the lecture hash survives.
   win.setTimeout(()=>win.location.replace(refreshURL(win.location.href)),100);
  }else reset();
 }
 doc.addEventListener('touchstart',begin,{passive:true});
 doc.addEventListener('touchmove',move,{passive:false});
 doc.addEventListener('touchend',end,{passive:true});
 doc.addEventListener('touchcancel',reset,{passive:true});
 win.addEventListener('hashchange',reset);
 win.addEventListener('blur',reset);
 win.addEventListener('pageshow',()=>{reloading=false;reset()});
}
