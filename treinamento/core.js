/* core.js — helpers, icons, runner, presenter engine */
(function(){
"use strict";
var C = window.C = {};

C.$ = function(s,r){return (r||document).querySelector(s);};
C.$$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
C.esc = function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');};
C.brl = function(n){return 'R$ '+Number(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});};
C.int = function(n){return Math.round(n).toLocaleString('pt-BR');};
C.SCALE = 1;

/* ---------- icons (line, 24 grid) ---------- */
var P = {
  db:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  sheet:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>',
  bot:'<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 17h6"/><circle cx="12" cy="3" r="1"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.2.6 3.5 2.8 3.5 6"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  alert:'<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5h.01"/>',
  bank:'<path d="M3 9l9-5 9 5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  filter:'<path d="M4 5h16l-6 7.5V19l-4 2v-8.5z"/>',
  cal:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  build:'<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01M10 21v-3h4v3"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  qr:'<rect x="3.5" y="3.5" width="6" height="6" rx="1"/><rect x="14.5" y="3.5" width="6" height="6" rx="1"/><rect x="3.5" y="14.5" width="6" height="6" rx="1"/><path d="M14.5 14.5h2.5v2.5M20.5 14.5v6h-3M14.5 20.5h.01"/>',
  barcode:'<path d="M4 5v14M7 5v14M10 5v14M12.5 5v14M15.5 5v14M18 5v14M20 5v14"/>',
  card:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10.5h18M7 15h3"/>',
  refresh:'<path d="M20 11a8 8 0 0 0-14.6-4.5L3.5 9M4 13a8 8 0 0 0 14.6 4.5l1.9-2.5"/><path d="M3.5 4v5h5M20.5 20v-5h-5"/>',
  shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  eye:'<path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/>',
  branch:'<circle cx="6" cy="5" r="2.2"/><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="9" r="2.2"/><path d="M6 7.2v9.6M18 11.2c0 3-3 3.8-6 4.3-2.6.4-4.6 1.2-5.4 2"/>',
  zap:'<path d="M13 2.5L4.5 13.5H12L11 21.5l8.5-11H12z"/>',
  plug:'<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
  msg:'<path d="M4 5h16v11H9l-5 4z"/>',
  brain:'<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3 3 3 0 0 0 3-3V7a3 3 0 0 0-3-3z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3 3 3 0 0 1-3-3"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  list:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  play:'<path d="M7 4.5v15l12-7.5z"/>',
  ff:'<path d="M4 5v14l8-7zM12 5v14l8-7z"/>',
  reset:'<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5"/><path d="M4 3.5v5h5"/>',
  arrow:'<path d="M4 12h15M13 6l6 6-6 6"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  wallet:'<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1z"/><path d="M4 7l11-3v3M16 13.5h.01"/>',
  receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  mouse:'<path d="M5 3l14 7.5-6 1.5-2.5 6z"/>',
  key:'<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 11h.01M11 11h.01M15 11h.01M8 14.5h8"/>',
  cpu:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
  cash:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9v.01M18 15v.01"/>',
  handshake:'<path d="M3 11l4-4 5 3 5-3 4 4-9 8z"/><path d="M8 13l3 3M11 11l3 3"/>',
  pen:'<path d="M15 4l5 5L9 20H4v-5z"/>',
  file:'<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6l8.5 7 8.5-7"/>',
  rocket:'<path d="M5 15c-1.5 1-2 4-2 6 2 0 5-.5 6-2"/><path d="M9 15l-3-3c2-6 7-9 14-9 0 7-3 12-9 14z"/><circle cx="15" cy="9" r="1.6"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 21h8M9.5 17h5v4h-5z"/>',
  phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'
};
C.ic = function(n,sz,sw){sz=sz||24;sw=sw||1.7;
  return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+sw+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[n]||'')+'</svg>';};

/* ---------- cancellable runner ---------- */
var STOP = C.STOP = {stop:true};
C.Runner = function(){
  var alive=true, timers=[];
  return {
    sleep:function(ms){return new Promise(function(res,rej){
      if(!alive) return rej(STOP);
      var t=setTimeout(function(){alive?res():rej(STOP);},ms); timers.push(t);});},
    stop:function(){alive=false; timers.forEach(clearTimeout); timers=[];},
    alive:function(){return alive;}
  };
};
C.swallow = function(e){ if(e!==STOP) console.error(e); };

/* ---------- position of an element inside a root (unscaled) ---------- */
C.pos = function(el, root, ax, ay){
  var r=el.getBoundingClientRect(), b=root.getBoundingClientRect(), s=C.SCALE||1;
  ax = ax==null?.5:ax; ay = ay==null?.5:ay;
  return {x:(r.left-b.left + r.width*ax)/s, y:(r.top-b.top + r.height*ay)/s, w:r.width/s, h:r.height/s};
};

/* ---------- simulated cursor ---------- */
C.Cursor = function(root, label, kind){
  var el=document.createElement('div'); el.className='cursor '+(kind||'bot');
  el.innerHTML='<svg width="30" height="34" viewBox="0 0 30 34"><path d="M3 2l22 13-10 2.5L10 31z" fill="#fff" stroke="#0A0F17" stroke-width="2" stroke-linejoin="round"/></svg><div class="clk"></div><div class="lab"></div>';
  el.querySelector('.lab').textContent=label;
  root.appendChild(el);
  var kc=document.createElement('div'); kc.className='keycap'; root.appendChild(kc);
  var x=40,y=40; el.style.transform='translate('+x+'px,'+y+'px)';
  var api={
    el:el,
    setLabel:function(t){el.querySelector('.lab').textContent=t;},
    jump:function(px,py){x=px;y=py;el.style.transition='none';el.style.transform='translate('+x+'px,'+y+'px)';void el.offsetWidth;el.style.transition='';},
    moveTo:function(R,target,dur,ax,ay){
      var p=C.pos(target,root,ax,ay); x=p.x-3; y=p.y-2; dur=dur||600;
      el.style.transitionDuration=dur+'ms'; el.style.transform='translate('+x+'px,'+y+'px)';
      return R.sleep(dur);
    },
    click:function(R,ms){var c=el.querySelector('.clk');c.classList.remove('go');void c.offsetWidth;c.classList.add('go');return R.sleep(ms==null?160:ms);},
    keys:function(R,keys,ms){
      kc.innerHTML=keys.map(function(k){return '<kbd>'+C.esc(k)+'</kbd>';}).join('<span style="opacity:.5">+</span>');
      kc.style.left=(x+30)+'px'; kc.style.top=(y-46)+'px'; kc.classList.add('on');
      return R.sleep(ms||420).then(function(){kc.classList.remove('on');});
    },
    remove:function(){el.remove();kc.remove();}
  };
  return api;
};
C.typeInto = function(R, el, text, speed){
  el.textContent=''; var i=0;
  function step(){ if(i>=text.length) return Promise.resolve();
    el.textContent+=text[i++]; return R.sleep(speed||55).then(step); }
  return step();
};

/* ================= PRESENTER ENGINE ================= */
var Deck = window.Deck = {slides:[], chapters:[], idx:0, cleanup:null};
Deck.chapter = function(id,title,desc){ Deck.chapters.push({id:id,title:title,desc:desc}); };
Deck.add = function(s){ Deck.slides.push(s); };

function fit(){
  var vw=window.innerWidth, vh=window.innerHeight, s=Math.min(vw/1920, vh/1080);
  C.SCALE=s; var cv=C.$('#canvas');
  cv.style.transform='scale('+s+')';
  cv.style.left=((vw-1920*s)/2)+'px'; cv.style.top=((vh-1080*s)/2)+'px';
}

Deck.go = function(i, noAnim){
  var n=Deck.slides.length; if(i<0) i=0; if(i>n-1) i=n-1;
  if(Deck.cleanup){ try{Deck.cleanup();}catch(e){console.error(e);} Deck.cleanup=null; }
  var els=C.$$('.slide', C.$('#canvas'));
  els.forEach(function(e){e.classList.remove('active');});
  Deck.idx=i; var s=Deck.slides[i], el=els[i];
  if(s.render){ el.innerHTML = s.render() + footHTML(i); }
  el.classList.add('active');
  if(s.init){ try{ var c=s.init(el); if(typeof c==='function') Deck.cleanup=c; }catch(e){console.error(e);} }
  var ch=Deck.chapters[s.ch]||{};
  C.$('#hud-ch').textContent=(ch.id||'')+' · '+(ch.title||'');
  C.$('#hud-count').textContent=(i+1)+' / '+n;
  try{ sessionStorage.setItem('deck-idx', String(i)); }catch(e){}
};
function footHTML(i){
  var s=Deck.slides[i], ch=Deck.chapters[s.ch]||{};
  if(s.nofoot) return '';
  return '<div class="foot"><span><b>'+C.esc(ch.id)+'</b> · '+C.esc(ch.title)+'</span><span>Treinamento comercial · Automação &amp; IA</span><span>'+String(i+1).padStart(2,'0')+'</span></div>';
}
Deck.next=function(){Deck.go(Deck.idx+1);};
Deck.prev=function(){Deck.go(Deck.idx-1);};

function buildMenu(){
  var m=C.$('#menu'), h='<div class="menu-in">';
  Deck.chapters.forEach(function(ch,ci){
    var first=-1, cnt=0; Deck.slides.forEach(function(s,i){ if(s.ch===ci){ cnt++; if(first<0) first=i; } });
    h+='<button class="mc" data-go="'+first+'"><div class="n">'+C.esc(ch.id)+'</div><div class="t">'+C.esc(ch.title)+'</div><div class="s">'+cnt+' slides</div></button>';
  });
  h+='</div>'; m.innerHTML=h;
  m.addEventListener('click',function(e){
    var b=e.target.closest('[data-go]'); if(b){ Deck.go(parseInt(b.getAttribute('data-go'),10)); }
    m.classList.add('hidden');
  });
}

Deck.start = function(){
  if(location.hash==='#jogar'){ document.body.classList.add('is-player'); window.Quiz && Quiz.player(); return; }
  var cv=C.$('#canvas');
  cv.innerHTML = Deck.slides.map(function(){return '<section class="slide"></section>';}).join('');
  fit(); window.addEventListener('resize',fit);
  buildMenu();
  C.$('#hud-prev').onclick=Deck.prev; C.$('#hud-next').onclick=Deck.next;
  C.$('#hud-menu').onclick=function(){C.$('#menu').classList.toggle('hidden');};
  C.$('#hud-fs').onclick=function(){
    try{ if(!document.fullscreenElement){ document.documentElement.requestFullscreen().catch(function(){}); } else { document.exitFullscreen().catch(function(){}); } }catch(e){}
  };
  document.addEventListener('keydown',function(e){
    var t=e.target; if(t && (t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable)) return;
    if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' '){ e.preventDefault(); Deck.next(); }
    else if(e.key==='ArrowLeft'||e.key==='PageUp'){ e.preventDefault(); Deck.prev(); }
    else if(e.key==='Home'){ Deck.go(0); } else if(e.key==='End'){ Deck.go(Deck.slides.length-1); }
    else if(e.key==='m'||e.key==='M'){ C.$('#menu').classList.toggle('hidden'); }
    else if(e.key==='f'||e.key==='F'){ C.$('#hud-fs').click(); }
    else if(e.key==='Escape'){ C.$('#menu').classList.add('hidden'); }
  });
  /* auto-hide HUD */
  var hud=C.$('#hud'), ht;
  function wake(){ hud.classList.remove('idle'); clearTimeout(ht); ht=setTimeout(function(){hud.classList.add('idle');},2600); }
  document.addEventListener('mousemove',wake); document.addEventListener('keydown',wake); wake();
  window.addEventListener('hashchange',function(){ if(location.hash==='#jogar') location.reload(); });
  var start=0; try{ start=parseInt(sessionStorage.getItem('deck-idx')||'0',10)||0; }catch(e){}
  Deck.go(start);
};
})();
