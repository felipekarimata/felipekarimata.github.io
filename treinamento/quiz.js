/* quiz.js — live quiz (host on screen, players on phones) + solo fallback */
(function(){
"use strict";
var C=window.C, esc=C.esc, ic=C.ic;
var Quiz = window.Quiz = {};
var JOIN = 'https://claude.ai/artifact/VMSRWK2h6xfzSpAguySUtV#jogar';
var LIMIT = 20000;
var L = ['A','B','C','D'];

var Q = Quiz.QUESTIONS = [
 {q:'Qual é a pergunta-chave para saber se uma integração vai ser simples?',
  o:['Quantos funcionários a empresa tem?','O sistema tem API?','Qual é o faturamento do cliente?','O sistema é bonito?'],a:1,
  why:'Com API, os sistemas conversam direto. Sem API, dá pra fazer com RPA — mas dá mais trabalho.'},
 {q:'O que torna um processo "automatizável"?',
  o:['Ser feito só pelo diretor','Seguir uma lógica e se repetir','Ser muito criativo','Acontecer uma vez por ano'],a:1,
  why:'Regra clara + repetição + dado digital = dá pra automatizar.'},
 {q:'No vai-e-volta do sistema para o Excel, o que o RPA faz?',
  o:['Inventa os dados que faltam','Os mesmos cliques da pessoa, só que rápido e sem erro de digitação','Apaga o sistema antigo','Liga para o cliente'],a:1,
  why:'RPA opera a tela como uma pessoa: copia, cola, clica — sem cansar e sem errar a digitação.'},
 {q:'Por que, num ERP antigo (tipo TOTVS legado), normalmente usamos RPA e não IA dentro do sistema?',
  o:['Porque IA não funciona em português','Porque o sistema bloqueia acesso e integração por segurança — o robô opera a tela por fora','Porque RPA é sempre mais barato','Porque o cliente não gosta de IA'],a:1,
  why:'Sistemas legados costumam não ter API e bloquear acesso. O robô entra com usuário próprio e opera a tela.'},
 {q:'Qual é a ordem certa no começo do robô pagador?',
  o:['Pagar → validar → filtrar','Filtrar o dia → filtrar a empresa → ver pendentes → validar o boleto','Validar → pagar → filtrar a empresa','Escolher o banco → pagar → filtrar'],a:1,
  why:'Primeiro filtra (dia, empresa, pendentes), depois valida cada boleto — só então paga.'},
 {q:'O robô encontrou um boleto com valor diferente do título. O que ele faz?',
  o:['Paga o valor do boleto','Paga o valor do título','Não paga e separa como exceção para o financeiro','Cancela o fornecedor'],a:2,
  why:'Tudo que não bate vira exceção. O robô não "decide" pagar algo errado.'},
 {q:'Quem faz a validação final antes do dinheiro sair?',
  o:['O próprio robô','O banco, automaticamente','Uma pessoa do financeiro aprova o lote','O fornecedor'],a:2,
  why:'O robô prepara e inclui; um humano aprova. É isso que dá segurança para o cliente comprar.'},
 {q:'Como o robô escolhe a conta pagadora (Itaú, BB, Santander)?',
  o:['Sorteia','Pelas regras combinadas com o cliente (forma de pagamento e saldo)','Sempre a conta com mais saldo','Pergunta para o fornecedor'],a:1,
  why:'É regra programada, definida no desenho do processo — não é IA.'},
 {q:'O cliente pede um estorno acima da alçada do agente de IA. O que o agente faz?',
  o:['Estorna na hora','Ignora o pedido','Levanta os dados, abre chamado e passa para um humano decidir','Bloqueia o cliente'],a:2,
  why:'O agente decide dentro dos limites. Fora da alçada, escala — com tudo já levantado.'},
 {q:'Qual é o primeiro passo de um projeto de automação com a gente?',
  o:['Programar direto','Desenhar o processo','Comprar servidor','Fazer o quiz'],a:1,
  why:'Desenho do processo → desenvolvimento → validação com o cliente → produção.'}
];
function pts(correct,ms){ if(!correct) return 0; return 500+Math.round(500*Math.max(0,1-ms/LIMIT)); }

var roomP=null;
function getRoom(){
  if(roomP) return roomP;
  roomP=new Promise(function(res){
    try{
      if(!(window.claude && typeof window.claude.use==='function')) return res(null);
      var done=false, t=setTimeout(function(){ if(!done){done=true;res(null);} },10000);
      window.claude.use('room').then(function(r){ if(!done){done=true;clearTimeout(t);res(r||null);} },function(){ if(!done){done=true;clearTimeout(t);res(null);} });
    }catch(e){ res(null); }
  });
  return roomP;
}
function rid(){ return Math.random().toString(36).slice(2,8); }

/* =========================== HOST =========================== */
Quiz.host = function(el){
  var room=null, unsubs=[], G=null, timer=null, emitT=null, raf=null, dead=false, canEmit=true;
  el.innerHTML='<div id="qz" style="height:100%"></div>';
  var root=el.querySelector('#qz');

  function newGame(){
    G={id:rid(), ph:'lobby', qi:-1, names:{}, score:{}, last:{}, ans:{}, t0:0};
  }
  newGame();

  function players(){ return Object.keys(G.names); }
  function ranking(){
    return players().map(function(p){ return {p:p, n:G.names[p], s:G.score[p]||0}; })
      .sort(function(a,b){ return b.s-a.s; });
  }
  function payload(){
    var rk=ranking(), me={};
    rk.slice(0,90).forEach(function(x,i){ me[x.p]=[x.s, G.last[x.p]||0, i+1]; });
    var d={g:G.id, ph:G.ph, qi:G.qi, n:rk.length, lb:rk.slice(0,8).map(function(x){return [x.n,x.s];}), me:me};
    if(G.ph==='reveal') d.ca=Q[G.qi].a;
    return d;
  }
  function emit(){
    if(!room||!canEmit||dead) return;
    room.emit('state',payload()).catch(function(e){
      if(e && e.code==='not_permitted'){ canEmit=false; render(); }
    });
  }
  function onPeers(ch){
    var changed=false;
    (ch.peers||[]).forEach(function(p){
      if(!p || p.isMe || p.kind!=='viewer') return;
      var pr=p.presence||{};
      if(typeof pr.nm==='string' && pr.nm.trim()){
        var nm=pr.nm.trim().slice(0,18);
        if(G.names[p.peer]!==nm){ G.names[p.peer]=nm; if(G.score[p.peer]==null) G.score[p.peer]=0; changed=true; }
      }
      if(G.ph==='question' && pr.g===G.id && pr.a && pr.a.qi===G.qi && G.names[p.peer]){
        var A=G.ans[G.qi]||(G.ans[G.qi]={});
        if(!A[p.peer]){
          var c=parseInt(pr.a.c,10), ms=Math.max(0,Math.min(LIMIT,Number(pr.a.ms)||LIMIT));
          if(c>=0&&c<4){ var got=pts(c===Q[G.qi].a,ms); A[p.peer]={c:c,ms:ms,p:got}; G.score[p.peer]=(G.score[p.peer]||0)+got; G.last[p.peer]=got; changed=true; }
        }
      }
    });
    (ch.left||[]).forEach(function(p){ /* keep their score; they may come back as a new peer */ });
    if(changed){ updateLive(); }
    if(ch.joined && ch.joined.length) emit();
  }
  function updateLive(){
    if(G.ph==='lobby'){ renderLobbyPlayers(); }
    if(G.ph==='question'){
      var A=G.ans[G.qi]||{}, n=Object.keys(A).length, tot=players().length;
      var e=root.querySelector('#qz-ansc'); if(e) e.textContent=n+' de '+tot+' responderam';
      if(tot>0 && n>=tot){ reveal(); }
    }
  }

  /* ---------- views ---------- */
  function head(sub){
    return '<div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="kick">07 · Quiz ao vivo</div>'+
      '<div class="h1 mt16">'+sub+'</div></div>'+
      '<div class="row" style="gap:10px;align-items:center">'+((window.claude&&window.claude.use)?'<span class="tag '+(room?'teal':'amb')+'">'+(room?'sala ao vivo conectada':'sem sala ao vivo')+'</span>':'')+'</div></div>';
  }
  function render(){
    if(G.ph==='lobby') return renderLobby();
    if(G.ph==='question') return renderQuestion();
    if(G.ph==='reveal') return renderReveal();
    if(G.ph==='podium') return renderPodium();
  }
  function renderLobby(){
    if(!(window.claude && typeof window.claude.use==='function')){
      root.innerHTML=head('Quiz na tela')+
       '<div style="max-width:1300px;margin-top:44px"><div class="h3">Vou mostrar '+Q.length+' perguntas aqui na tela.</div>'+
       '<div class="h3 mt16">Vocês respondem em voz alta (ou levantando a mão) — <span class="t-teal">quem acertar primeiro leva o ponto</span>.</div>'+
       '<p class="p mt24">Cada pergunta tem 20 segundos. Depois eu revelo a resposta certa e explico o porquê.</p>'+
       '<div class="row mt48" style="gap:14px"><button class="cbtn pri" id="qz-start" style="font-size:22px;padding:16px 26px">'+ic('play',20)+' Começar o quiz</button></div></div>';
      root.querySelector('#qz-start').onclick=function(){ G.qi=-1; nextQ(); };
      return;
    }
    var note = !room
      ? '<div class="card ahl mt24"><div class="h4 t-amb">Sala ao vivo indisponível neste acesso</div><p class="sm mt8">Para jogar pelo celular, o app precisa estar compartilhado com a sua organização e cada pessoa logada no Claude com a conta da empresa. Sem isso, dá para rodar o quiz só na tela — o time responde em voz alta.</p></div>'
      : (!canEmit ? '<div class="card ahl mt24"><div class="h4 t-amb">Só quem pode editar o app conduz o quiz</div><p class="sm mt8">Abra pela conta do dono do app para comandar a sala.</p></div>' : '');
    root.innerHTML=head('Peguem o celular <span class="t-teal">📱</span>')+
     '<div style="display:grid;grid-template-columns:auto 1fr;gap:56px;margin-top:44px;align-items:start">'+
       '<div class="col" style="align-items:center;gap:18px"><div class="qr" id="qz-qr"></div>'+
         '<div class="mono t-mut" style="font-size:16px;text-align:center;max-width:332px;word-break:break-all">'+esc(JOIN)+'</div></div>'+
       '<div><div class="h3">1. Abra o link ou aponte a câmera pro QR code</div><div class="h3 mt16">2. Coloque seu nome e entre</div><div class="h3 mt16">3. Responda rápido: <span class="t-teal">quanto mais rápido, mais pontos</span></div>'+
         '<p class="p mt16">Acerto vale de 500 a 1.000 pontos, dependendo da velocidade. Erro vale zero. São '+Q.length+' perguntas de 20 segundos.</p>'+
         note+
         '<div class="row mt32" style="align-items:center;gap:16px"><div class="h3" id="qz-count">0 jogadores</div></div>'+
         '<div id="qz-players" class="row mt16" style="flex-wrap:wrap;gap:10px;max-height:240px;overflow:hidden"></div>'+
         '<div class="row mt32" style="gap:14px"><button class="cbtn pri" id="qz-start" style="font-size:22px;padding:16px 26px">'+ic('play',20)+' Começar o quiz</button></div>'+
       '</div></div>';
    try{ if(window.QRCode){ new QRCode(root.querySelector('#qz-qr'),{text:JOIN,width:300,height:300,colorDark:'#05080D',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M}); }
         else root.querySelector('#qz-qr').innerHTML='<div style="width:300px;height:300px;display:grid;place-items:center;color:#05080D;font-family:var(--m);text-align:center;font-size:15px">QR indisponível<br>use o link abaixo</div>'; }catch(e){}
    renderLobbyPlayers();
    root.querySelector('#qz-start').onclick=function(){ G.qi=-1; nextQ(); };
  }
  function renderLobbyPlayers(){
    var box=root.querySelector('#qz-players'), cnt=root.querySelector('#qz-count'); if(!box) return;
    var ps=players(); cnt.textContent=ps.length+(ps.length===1?' jogador':' jogadores');
    box.innerHTML=''; ps.forEach(function(p){ var s=document.createElement('span'); s.className='pchip'; s.textContent=G.names[p]; box.appendChild(s); });
  }
  function nextQ(){
    G.qi++; if(G.qi>=Q.length){ G.ph='podium'; render(); emit(); return; }
    G.ph='question'; G.t0=performance.now(); G.ans[G.qi]={}; players().forEach(function(p){ G.last[p]=0; });
    render(); emit();
  }
  function renderQuestion(){
    var q=Q[G.qi];
    var h=head('<span class="mono t-mut" style="font-size:30px;letter-spacing:.06em">PERGUNTA '+(G.qi+1)+' / '+Q.length+'</span>');
    h+='<div class="h2 mt32" style="font-size:52px;max-width:1600px">'+esc(q.q)+'</div>'+
      '<div class="timer mt32"><i id="qz-tm"></i></div>'+
      '<div class="grid2 mt32" style="gap:18px">';
    q.o.forEach(function(o,i){ h+='<div class="q-opt o'+i+'"><span class="lt">'+L[i]+'</span><span>'+esc(o)+'</span></div>'; });
    h+='</div><div class="row mt32" style="justify-content:space-between;align-items:center"><div class="h3 t-mut" id="qz-ansc">0 de '+players().length+' responderam</div>'+
      '<div class="row" style="gap:12px"><span class="h3 mono t-teal" id="qz-sec">20</span><button class="cbtn" id="qz-rev">Revelar resposta</button></div></div>';
    root.innerHTML=h;
    root.querySelector('#qz-rev').onclick=reveal;
    var tm=root.querySelector('#qz-tm'), sec=root.querySelector('#qz-sec');
    cancelAnimationFrame(raf);
    (function loop(){
      if(G.ph!=='question'||dead) return;
      var el=performance.now()-G.t0, f=Math.max(0,1-el/LIMIT);
      tm.style.width=(f*100)+'%'; sec.textContent=String(Math.ceil(f*LIMIT/1000));
      if(f<=0){ reveal(); return; }
      raf=requestAnimationFrame(loop);
    })();
  }
  function reveal(){
    if(G.ph!=='question') return;
    cancelAnimationFrame(raf); G.ph='reveal'; render(); emit();
  }
  function renderReveal(){
    var q=Q[G.qi], A=G.ans[G.qi]||{}, dist=[0,0,0,0], tot=0, fast=null;
    Object.keys(A).forEach(function(p){ dist[A[p].c]++; tot++; if(A[p].c===q.a && (!fast||A[p].ms<fast.ms)) fast={p:p,ms:A[p].ms}; });
    var h=head('<span class="mono t-mut" style="font-size:30px;letter-spacing:.06em">RESPOSTA '+(G.qi+1)+' / '+Q.length+'</span>');
    h+='<div style="display:grid;grid-template-columns:1.25fr 1fr;gap:48px;margin-top:32px"><div>'+
      '<div class="h3" style="font-size:36px;line-height:1.25">'+esc(q.q)+'</div><div class="col mt24" style="gap:14px">';
    q.o.forEach(function(o,i){ var pct=tot?Math.round(dist[i]/tot*100):0;
      h+='<div class="q-opt o'+i+' '+(i===q.a?'right':'wrong')+'" style="font-size:23px;padding:16px 20px"><div class="fill" data-w="'+pct+'"></div><span class="lt" style="position:relative;z-index:1">'+L[i]+'</span><span style="position:relative;z-index:1">'+esc(o)+'</span><span class="cnt">'+dist[i]+'</span></div>'; });
    h+='</div><div class="card hl mt24" style="padding:20px 24px"><p class="p t-tx">'+esc(q.why)+'</p></div></div>'+
      '<div><div class="mono t-mut" style="font-size:15px;letter-spacing:.14em">PLACAR</div><div class="col mt16" style="gap:10px" id="qz-lb"></div>'+
      (fast?'<p class="p mt24">⚡ Mais rápido: <b class="t-teal" id="qz-fast"></b> ('+(fast.ms/1000).toFixed(1).replace('.',',')+' s)</p>':'')+
      '<div class="row mt32" style="gap:14px"><button class="cbtn pri" id="qz-next" style="font-size:22px;padding:16px 26px">'+(G.qi===Q.length-1?'Ver o pódio 🏆':'Próxima pergunta '+ic('arrow',20))+'</button></div></div></div>';
    root.innerHTML=h;
    if(fast){ root.querySelector('#qz-fast').textContent=G.names[fast.p]||'—'; }
    var lb=root.querySelector('#qz-lb'); ranking().slice(0,6).forEach(function(x,i){
      var d=document.createElement('div'); d.className='lb-row'+(i===0?' top':'');
      d.innerHTML='<span class="pos">'+(i+1)+'º</span><span class="nm"></span><span class="pts">'+C.int(x.s)+'</span>';
      d.querySelector('.nm').textContent=x.n; lb.appendChild(d); });
    if(!players().length){ lb.innerHTML='<p class="sm">Placar na voz: quem acertou primeiro leva o ponto. 😉</p>'; }
    requestAnimationFrame(function(){ root.querySelectorAll('.fill').forEach(function(f){ f.style.width=f.getAttribute('data-w')+'%'; }); });
    root.querySelector('#qz-next').onclick=nextQ;
  }
  function renderPodium(){
    var rk=ranking();
    var h=head('Pódio <span class="t-teal">🏆</span>');
    h+='<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px;margin-top:48px;align-items:end">';
    var order=[1,0,2], hts=[300,380,250], lab=['2º','1º','3º'];
    order.forEach(function(ix,k){ var x=rk[ix];
      h+='<div class="card '+(ix===0?'hl':'')+'" style="height:'+hts[k]+'px;display:flex;flex-direction:column;justify-content:flex-end;text-align:center">'+
        '<div class="mono t-mut" style="font-size:22px">'+lab[k]+'</div><div class="h2 pod-n" style="font-size:44px" data-i="'+ix+'"></div>'+
        '<div class="h3 t-teal mono mt8">'+(x?C.int(x.s)+' pts':'—')+'</div></div>'; });
    h+='</div><div class="col mt32" style="gap:10px" id="qz-rest"></div>'+
      '<div class="row mt32" style="gap:14px"><button class="cbtn" id="qz-again">'+ic('reset',18)+' Jogar de novo</button></div>';
    root.innerHTML=h;
    root.querySelectorAll('.pod-n').forEach(function(e){ var x=rk[parseInt(e.getAttribute('data-i'),10)]; e.textContent=x?x.n:'—'; });
    var rest=root.querySelector('#qz-rest'); rk.slice(3,8).forEach(function(x,i){
      var d=document.createElement('div'); d.className='lb-row'; d.style.fontSize='20px';
      d.innerHTML='<span class="pos">'+(i+4)+'º</span><span class="nm"></span><span class="pts">'+C.int(x.s)+'</span>'; d.querySelector('.nm').textContent=x.n; rest.appendChild(d); });
    root.querySelector('#qz-again').onclick=function(){ var names=G.names; newGame(); G.names=names; Object.keys(names).forEach(function(p){G.score[p]=0;}); render(); emit(); };
  }

  render();
  getRoom().then(function(r){
    if(dead) return; room=r;
    if(room){
      try{ unsubs.push(room.onPeers(onPeers,function(){})); }catch(e){}
      emitT=setInterval(emit,1500);
    }
    if(G.ph==='lobby') render();
    emit();
  });
  return function(){ dead=true; cancelAnimationFrame(raf); clearInterval(emitT); unsubs.forEach(function(u){ try{u();}catch(e){} }); };
};

/* =========================== PLAYER =========================== */
Quiz.player = function(){
  var P=C.$('#player'); P.classList.remove('hidden');
  var room=null, me=null, name='', last={g:null,ph:null,qi:null}, qStart=0, myAns=null, raf=null, myScore=0;
  try{ name=localStorage.getItem('qz-name')||''; }catch(e){}
  function top(){ return '<div class="pl-top"><span>TREINAMENTO · QUIZ AO VIVO</span><span id="pl-conn">'+(room?'● conectado':'')+'</span></div>'; }
  function screenJoin(){
    P.innerHTML=top()+'<div class="pl-card"><div class="pl-h">Bora jogar ⚡</div><p class="pl-p mt8">Quanto mais rápido você acertar, mais pontos ganha.</p>'+
      '<input class="pl-in mt16" id="pl-nm" maxlength="18" placeholder="Seu nome" autocomplete="off">'+
      '<button class="pl-btn mt16" id="pl-go">Entrar no quiz</button><p class="pl-p mt16" id="pl-msg" style="font-size:14px"></p></div>';
    var nm=C.$('#pl-nm'); nm.value=name;
    function go(){ var v=(nm.value||'').trim(); if(!v){ nm.focus(); return; } name=v.slice(0,18); try{localStorage.setItem('qz-name',name);}catch(e){} connect(); }
    C.$('#pl-go').onclick=go; nm.addEventListener('keydown',function(e){ if(e.key==='Enter') go(); });
  }
  function connect(){
    P.innerHTML=top()+'<div class="pl-card" style="display:flex;gap:14px;align-items:center"><div class="spin"></div><div class="pl-p">Conectando na sala…</div></div>';
    getRoom().then(function(r){
      room=r;
      if(!room){ return screenNoRoom(); }
      room.presence({nm:name}).catch(function(){});
      room.onPeers(function(ch){ var m=(ch.peers||[]).filter(function(p){return p.isMe&&p.sameTab;})[0]; if(m) me=m.peer; },function(){});
      room.on('state',function(msg){ if(!msg || msg.isMe) return; handle(msg.data); },function(e){ if(e&&(e.code==='not_granted'||e.code==='revoked')) screenNoRoom(); });
      screenWait('Você está dentro, '+name+'!','Aguarde o apresentador começar o quiz.');
    });
  }
  function screenNoRoom(){
    P.innerHTML=top()+'<div class="pl-card"><div class="pl-h" style="font-size:24px">Não deu para entrar na sala ao vivo</div>'+
      '<p class="pl-p mt8">Para jogar junto com o time, abra este link logado no Claude com a conta da empresa. Enquanto isso, você pode jogar sozinho e ver sua pontuação.</p>'+
      '<button class="pl-btn mt16" id="pl-solo">Jogar sozinho</button><button class="pl-btn ghost mt8" id="pl-retry">Tentar de novo</button></div>';
    C.$('#pl-solo').onclick=function(){ Quiz.solo(P,name); };
    C.$('#pl-retry').onclick=function(){ roomP=null; connect(); };
  }
  function screenWait(t,s){
    P.innerHTML=top()+'<div class="pl-card" style="text-align:center;padding:34px 22px"><div class="spin" style="margin:0 auto"></div><div class="pl-h mt16" style="font-size:24px"></div><p class="pl-p mt8"></p></div>';
    P.querySelector('.pl-h').textContent=t; P.querySelector('.pl-p.mt8').textContent=s;
  }
  function handle(d){
    if(!d || typeof d!=='object') return;
    var ph=d.ph, qi=parseInt(d.qi,10), g=String(d.g||'');
    var mine=(me && d.me && d.me[me]) ? d.me[me] : null;
    if(mine) myScore=mine[0];
    var same = last.g===g && last.ph===ph && last.qi===qi;
    if(same && ph!=='reveal' && ph!=='podium') return;
    if(same && (ph==='reveal'||ph==='podium')){ return renderRes(d,mine,qi,ph); }
    last={g:g,ph:ph,qi:qi};
    if(ph==='lobby'){ screenWait('Você está dentro, '+name+'!','Aguarde o apresentador começar o quiz.'); room.presence({g:g,a:null}).catch(function(){}); }
    else if(ph==='question' && Q[qi]){ myAns=null; showQ(g,qi); }
    else if(ph==='reveal' || ph==='podium'){ renderRes(d,mine,qi,ph); }
  }
  function showQ(g,qi){
    var q=Q[qi]; qStart=performance.now(); cancelAnimationFrame(raf);
    var h=top()+'<div class="pl-top"><span>PERGUNTA '+(qi+1)+' / '+Q.length+'</span><span>'+C.int(myScore)+' pts</span></div>'+
      '<div class="timer"><i id="pl-tm"></i></div><div class="pl-h" style="font-size:21px;line-height:1.3">'+esc(q.q)+'</div><div class="col" style="gap:10px">';
    q.o.forEach(function(o,i){ h+='<button class="pl-opt o'+i+'" data-c="'+i+'"><span class="lt">'+L[i]+'</span><span>'+esc(o)+'</span></button>'; });
    h+='</div><p class="pl-p" id="pl-st" style="text-align:center"></p>';
    P.innerHTML=h;
    P.querySelectorAll('.pl-opt').forEach(function(b){ b.onclick=function(){
      if(myAns!=null) return; var c=parseInt(b.getAttribute('data-c'),10), ms=Math.round(performance.now()-qStart);
      if(ms>LIMIT) return; myAns=c;
      room.presence({g:g,a:{qi:qi,c:c,ms:ms}}).catch(function(){});
      P.querySelectorAll('.pl-opt').forEach(function(x){ x.disabled=true; }); b.disabled=false; b.classList.add('pick');
      C.$('#pl-st').textContent='Resposta enviada em '+(ms/1000).toFixed(1).replace('.',',')+' s. Aguarde…';
    }; });
    var tm=C.$('#pl-tm');
    (function loop(){ var f=Math.max(0,1-(performance.now()-qStart)/LIMIT); if(tm) tm.style.width=(f*100)+'%';
      if(f<=0){ if(myAns==null){ P.querySelectorAll('.pl-opt').forEach(function(x){x.disabled=true;}); C.$('#pl-st').textContent='Tempo esgotado ⏰'; } return; }
      raf=requestAnimationFrame(loop); })();
  }
  function renderRes(d,mine,qi,ph){
    cancelAnimationFrame(raf);
    var total=mine?mine[0]:myScore, gained=mine?mine[1]:0, rank=mine?mine[2]:null, n=d.n||0;
    if(ph==='podium'){
      P.innerHTML=top()+'<div class="pl-res ok"><div class="pl-p">Resultado final</div><div class="pl-big mt8">'+(rank?rank+'º':'—')+'</div><div class="pl-p mt8">de '+n+' jogadores</div><div class="pl-h mt16" style="font-size:28px">'+C.int(total)+' pts</div></div>'+
        '<div class="pl-card"><div class="pl-p" style="text-align:center">Olha a tela do apresentador pro pódio 🏆</div></div>';
      return;
    }
    var q=Q[qi], right=(myAns!=null && myAns===d.ca);
    var cls=right?'ok':'no', title=myAns==null?'Sem resposta':(right?'Acertou! ✅':'Não foi dessa vez');
    P.innerHTML=top()+'<div class="pl-res '+cls+'"><div class="pl-h" style="font-size:26px">'+title+'</div>'+
      '<div class="pl-big mt16">+'+C.int(gained)+'</div><div class="pl-p mt8">Total: <b style="color:#fff">'+C.int(total)+' pts</b>'+(rank?' · '+rank+'º lugar':'')+'</div></div>'+
      '<div class="pl-card"><div class="pl-p">Resposta certa: <b style="color:#fff">'+L[q.a]+') '+esc(q.o[q.a])+'</b></div><p class="pl-p mt8">'+esc(q.why)+'</p></div>';
  }
  screenJoin();
};

/* =========================== SOLO (fallback) =========================== */
Quiz.solo = function(P,name){
  var i=0, score=0, t0=0, raf=null, done=false;
  function show(){
    if(i>=Q.length) return end();
    var q=Q[i]; done=false; t0=performance.now();
    var h='<div class="pl-top"><span>MODO SOLO · '+(i+1)+' / '+Q.length+'</span><span>'+C.int(score)+' pts</span></div><div class="timer"><i id="s-tm"></i></div>'+
      '<div class="pl-h" style="font-size:21px;line-height:1.3">'+esc(q.q)+'</div><div class="col" style="gap:10px">';
    q.o.forEach(function(o,k){ h+='<button class="pl-opt o'+k+'" data-c="'+k+'"><span class="lt">'+L[k]+'</span><span>'+esc(o)+'</span></button>'; });
    h+='</div><div id="s-fb"></div>'; P.innerHTML=h;
    P.querySelectorAll('.pl-opt').forEach(function(b){ b.onclick=function(){ answer(parseInt(b.getAttribute('data-c'),10)); }; });
    var tm=C.$('#s-tm');
    (function loop(){ if(done) return; var f=Math.max(0,1-(performance.now()-t0)/LIMIT); tm.style.width=(f*100)+'%'; if(f<=0) return answer(-1); raf=requestAnimationFrame(loop); })();
  }
  function answer(c){
    if(done) return; done=true; cancelAnimationFrame(raf);
    var q=Q[i], ms=performance.now()-t0, got=pts(c===q.a,ms); score+=got;
    P.querySelectorAll('.pl-opt').forEach(function(b,k){ b.disabled=true; if(k===q.a){ b.disabled=false; b.classList.add('pick'); } });
    C.$('#s-fb').innerHTML='<div class="pl-res '+(got?'ok':'no')+'" style="padding:18px"><div class="pl-h" style="font-size:22px">'+(got?'Acertou! +'+C.int(got):(c<0?'Tempo esgotado':'Errou'))+'</div><p class="pl-p mt8"></p></div><button class="pl-btn mt16" id="s-nx">'+(i===Q.length-1?'Ver resultado':'Próxima')+'</button>';
    P.querySelector('#s-fb .pl-p').textContent=q.why;
    C.$('#s-nx').onclick=function(){ i++; show(); };
  }
  function end(){
    var max=Q.length*1000;
    P.innerHTML='<div class="pl-res ok"><div class="pl-p">'+esc(name||'Seu')+' resultado</div><div class="pl-big mt8">'+C.int(score)+'</div><div class="pl-p mt8">de '+C.int(max)+' pontos possíveis</div></div>'+
      '<button class="pl-btn" id="s-again">Jogar de novo</button>';
    C.$('#s-again').onclick=function(){ i=0; score=0; show(); };
  }
  show();
};
})();
