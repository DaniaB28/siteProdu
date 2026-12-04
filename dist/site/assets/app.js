/* ============================================================
   Motor del sitio: dibuja páginas, quizzes y actividades interactivas.
   Funciona igual como sitio completo (mode:'site') o como
   fragmento para incrustar en Google Sites (mode:'embed').
   ============================================================ */
(function(){
'use strict';
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
const shuffle = a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const store = {
  get(k){try{return localStorage.getItem('rst:'+k)}catch(e){return null}},
  set(k,v){try{localStorage.setItem('rst:'+k,v)}catch(e){}}
};
const NOTE = {tip:['','Dato útil'],warn:['warn','Cuidado'],safe:['safe','Seguridad'],bad:['bad','Error común']};

/* ---------------- QUIZ ---------------- */
function quiz(el, items, opt={}){
  let i=0, score=0;
  const order = shuffle(items.map((_,k)=>k));
  function show(){
    if(i>=items.length) return end();
    const it = items[order[i]];
    const opts = shuffle(it.o.map((t,k)=>({t,k})));
    el.innerHTML = `<div class="quiz-box">
      <div class="q-top"><span>${opt.label||'Pregunta'} ${i+1} de ${items.length}</span><span>${score} acierto${score===1?'':'s'}</span></div>
      <div class="progress"><i style="width:${i/items.length*100}%"></i></div>
      ${it.ctx?`<div class="q-ctx">${it.ctx}</div>`:''}
      <div class="q-text">${it.q}</div>
      <div class="opts">${opts.map(o=>`<button class="opt" data-k="${o.k}">${o.t}</button>`).join('')}</div>
      <div class="why"></div>
      <div style="margin-top:12px;text-align:right"><button class="btn dark sm next" style="display:none">${i+1<items.length?'Siguiente →':'Ver resultado'}</button></div>
    </div>`;
    $$('.opt',el).forEach(b=>b.addEventListener('click',()=>{
      const k = +b.dataset.k, good = k===it.a;
      $$('.opt',el).forEach(x=>{x.disabled=true; if(+x.dataset.k===it.a) x.classList.add('right')});
      if(good) score++; else b.classList.add('wrong');
      const w = $('.why',el);
      w.innerHTML = (good?'<b>¡Correcto!</b> ':'<b>No exactamente.</b> ')+(it.why||'');
      w.classList.add('on');
      $('.next',el).style.display='inline-flex';
    }));
    $('.next',el).addEventListener('click',()=>{i++;show()});
  }
  function end(){
    const pct = Math.round(score/items.length*100);
    const [medal,msg] = pct===100?['','¡Perfecto! Dominas el tema.']:pct>=70?['','¡Muy bien! Estás listo para la práctica.']:pct>=50?['','Vas bien, repasa los puntos que fallaste.']:['','Repasa el contenido y vuelve a intentarlo.'];
    if(opt.key){const prev=+store.get('q:'+opt.key)||0; if(pct>prev) store.set('q:'+opt.key,pct)}
    el.innerHTML = `<div class="quiz-box result"><div class="score">${score}/${items.length}</div><p><b>${pct}%</b> · ${msg}</p><button class="btn dark">Intentar de nuevo</button></div>`;
    $('.btn',el).addEventListener('click',()=>{i=0;score=0;show()});
  }
  show();
}

/* ---------------- EMPAREJAR ---------------- */
function match(el,g){
  const L = g.pairs.map((p,i)=>({t:p[0],i}));
  const R = shuffle(g.pairs.map((p,i)=>({t:p[1],i})));
  let sel=null, ok=0, tries=0;
  el.innerHTML = `<div class="match"><div class="col" data-s="l">${L.map(x=>`<button class="mchip" data-i="${x.i}">${x.t}</button>`).join('')}</div><div class="col" data-s="r">${R.map(x=>`<button class="mchip" data-i="${x.i}">${x.t}</button>`).join('')}</div></div>
  <div class="stat-row"><span>Parejas: <b class="ok">0</b>/${g.pairs.length}</span><span>Intentos: <b class="tr">0</b></span><span class="fin"></span></div>`;
  $$('.mchip',el).forEach(b=>b.addEventListener('click',()=>{
    if(b.classList.contains('ok')) return;
    const side = b.parentElement.dataset.s;
    if(!sel || sel.side===side){
      $$('.mchip.sel',el).forEach(x=>x.classList.remove('sel'));
      b.classList.add('sel'); sel={side,i:+b.dataset.i,b}; return;
    }
    tries++; $('.tr',el).textContent=tries;
    if(sel.i===+b.dataset.i){
      sel.b.classList.remove('sel'); sel.b.classList.add('ok'); b.classList.add('ok'); ok++;
      $('.ok',el).textContent=ok;
      if(ok===g.pairs.length) $('.fin',el).innerHTML='<b>¡Completado!</b> '+(tries===ok?'Sin errores ':'Con '+(tries-ok)+' error(es).');
    }else{
      [sel.b,b].forEach(x=>{x.classList.add('shake');setTimeout(()=>x.classList.remove('shake'),400)});
      sel.b.classList.remove('sel');
    }
    sel=null;
  }));
}

/* ---------------- ORDENAR ---------------- */
function order(el,g){
  let arr;
  const mix = ()=>{do{arr=shuffle(g.items.map((t,i)=>({t,i})))}while(arr.every((x,k)=>x.i===k)&&arr.length>1)};
  mix();
  function draw(res){
    el.innerHTML = `<ol class="order">${arr.map((x,k)=>`<li class="${res?(x.i===k?'ok':'bad'):''}"><span class="num">${k+1}</span><span class="tx">${x.t}</span><span class="mv"><button data-k="${k}" data-d="-1" aria-label="Subir">▲</button><button data-k="${k}" data-d="1" aria-label="Bajar">▼</button></span></li>`).join('')}</ol>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px"><button class="btn dark sm chk">Comprobar orden</button><button class="btn line sm mx">Mezclar</button></div><div class="stat-row"><span class="fin"></span></div>`;
    $$('.mv button',el).forEach(b=>b.addEventListener('click',()=>{
      const k=+b.dataset.k, d=+b.dataset.d, j=k+d; if(j<0||j>=arr.length) return;
      [arr[k],arr[j]]=[arr[j],arr[k]]; draw();
    }));
    $('.chk',el).addEventListener('click',()=>{
      draw(true);
      const good = arr.filter((x,k)=>x.i===k).length;
      $('.fin',el).innerHTML = good===arr.length?'<b>¡Orden correcto!</b>':`Vas ${good} de ${arr.length} en su lugar. Los rojos están mal ubicados.`;
    });
    $('.mx',el).addEventListener('click',()=>{mix();draw()});
  }
  draw();
}

/* ---------------- CLASIFICAR ---------------- */
function classify(el,g){
  let q, i, score, busy;
  function start(){q=shuffle(g.items);i=0;score=0;busy=false;show()}
  function show(){
    if(i>=q.length){
      el.innerHTML=`<div class="result"><div class="score">${score}/${q.length}</div><p>${score===q.length?'¡Clasificación perfecta!':'Repasa las categorías y vuelve a intentarlo.'}</p><button class="btn dark">Intentar de nuevo</button></div>`;
      $('.btn',el).addEventListener('click',start); return;
    }
    el.innerHTML=`<div class="stat-row" style="margin:0 0 6px"><span>Elemento <b>${i+1}</b>/${q.length}</span><span>Aciertos: <b>${score}</b></span></div>
      <div class="cls-card">${q[i][0]}</div><div class="cls-opts">${g.cats.map((c,k)=>`<button class="btn dark" data-k="${k}">${c}</button>`).join('')}</div><div class="stat-row"><span class="fb"></span></div>`;
    $$('.cls-opts button',el).forEach(b=>b.addEventListener('click',()=>{
      if(busy) return; busy=true;
      const good=+b.dataset.k===q[i][1], card=$('.cls-card',el);
      card.classList.add(good?'flash-ok':'flash-bad');
      if(good) score++;
      $('.fb',el).innerHTML = good?'¡Correcto!':`Era: <b>${g.cats[q[i][1]]}</b>${q[i][2]?' — '+q[i][2]:''}`;
      setTimeout(()=>{i++;busy=false;show()}, good?650:1900);
    }));
  }
  start();
}

/* ---------------- MEMORIA ---------------- */
function flip(el,g){
  const cards = shuffle(g.pairs.flatMap((p,i)=>[{t:p[0],i,id:i+'a'},{t:p[1],i,id:i+'b'}]));
  let open=[], done=0, moves=0, lock=false;
  el.innerHTML = `<div class="memory">${cards.map((c,k)=>`<button class="mem" data-k="${k}"><div class="in"><div class="f">?</div><div class="b">${c.t}</div></div></button>`).join('')}</div><div class="stat-row"><span>Parejas: <b class="dn">0</b>/${g.pairs.length}</span><span>Movimientos: <b class="mv">0</b></span><span class="fin"></span></div>`;
  $$('.mem',el).forEach(b=>b.addEventListener('click',()=>{
    if(lock||b.classList.contains('flip')||b.classList.contains('done')) return;
    b.classList.add('flip'); open.push(b);
    if(open.length===2){
      moves++; $('.mv',el).textContent=moves; lock=true;
      const [a,c]=open.map(x=>cards[+x.dataset.k]);
      setTimeout(()=>{
        if(a.i===c.i){open.forEach(x=>{x.classList.remove('flip');x.classList.add('done')});done++;$('.dn',el).textContent=done;
          if(done===g.pairs.length) $('.fin',el).innerHTML='<b>¡Lo lograste!</b> en '+moves+' movimientos.'}
        else open.forEach(x=>x.classList.remove('flip'));
        open=[];lock=false;
      },a.i===c.i?350:900);
    }
  }));
}

/* ---------------- TERMINAL SIMULADA ---------------- */
function terminal(el,g){
  const keys = Object.keys(g.cmds);
  el.innerHTML = `${g.task?`<div class="note"><b class="t">Reto</b>${g.task}</div>`:''}
    <div class="cmd"><div class="bar"><i></i><i></i><i></i>&nbsp; ${g.shell||'Símbolo del sistema (simulado)'}</div><div class="out"></div><div class="in-row"><span>${g.prompt||'C:\\&gt;'}</span><input type="text" autocomplete="off" spellcheck="false" aria-label="Comando" placeholder="escribe un comando y presiona Enter"></div></div>
    <div class="chips">${keys.map(k=>`<button data-c="${k.replace(/"/g,'&quot;')}">${k.replace(/</g,'&lt;')}</button>`).join('')}<button data-c="help">help</button></div>`;
  const out=$('.out',el), inp=$('input',el);
  const print = t=>{out.textContent += t+'\n'; out.scrollTop=out.scrollHeight};
  print(g.intro||'Simulador educativo. Escribe "help" para ver los comandos disponibles.');
  function run(line){
    const t=line.trim(); if(!t) return;
    print((g.prompt||'C:\\>').replace('&gt;','>')+' '+t);
    const low=t.toLowerCase(), first=low.split(/\s+/)[0];
    if(first==='help'||first==='ayuda') print('Comandos disponibles:\n  '+keys.join('\n  ')+'\n  cls  (limpia la pantalla)');
    else if(first==='cls'||first==='clear') out.textContent='';
    else if(g.cmds[low]) print(g.cmds[low]);
    else if(g.cmds[first]) print(g.cmds[first]);
    else print(`'${first}' no se reconoce o no está en este simulador. Escribe help.`);
    print('');
  }
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){run(inp.value);inp.value=''}});
  $$('.chips button',el).forEach(b=>b.addEventListener('click',()=>{run(b.dataset.c);inp.focus()}));
}

/* ---------------- HOTSPOTS ---------------- */
function hotspot(el,g){
  const spots = ART.spots[g.art], svg = ART.map[g.art]();
  el.innerHTML = `<div class="hot"><div>${svg}</div><div class="info"><h4>Toca una pieza</h4><p>Selecciona cualquier componente del diagrama para ver qué hace y cómo reconocerlo.</p></div></div>
  <div class="stat-row"><span>Explorados: <b class="n">0</b>/${Object.keys(spots).length}</span></div>`;
  const seen=new Set();
  $$('[data-id]',el).forEach(n=>n.addEventListener('click',()=>{
    $$('[data-id]',el).forEach(x=>x.classList.remove('sel')); n.classList.add('sel');
    const s=spots[n.dataset.id]; if(!s) return;
    $('.info',el).innerHTML=`<h4>${s[0]}</h4><p>${s[1]}</p>`;
    seen.add(n.dataset.id); $('.n',el).textContent=seen.size;
  }));
}

/* ---------------- Juego genérico ---------------- */
/* ============================================================
   Juegos de mecánica distinta al quiz (se insertan dentro de app.js):
   semáforo, caza de errores, pizarrón (cuadrícula), ruleta,
   escenario (decisiones), armar (constructor) y caída (clasificar al vuelo).
   Comparten marcador (puntos, vidas, racha), sonido opcional y confeti.
   Respetan prefers-reduced-motion.
   ============================================================ */
const SND = {on:true};
let ACX = null;
const RM = ()=>!!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function tone(f,d,type,v,when){
  if(!SND.on) return;
  try{
    ACX = ACX || new (window.AudioContext||window.webkitAudioContext)();
    const t=ACX.currentTime+(when||0), o=ACX.createOscillator(), g=ACX.createGain();
    o.type=type||'triangle'; o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(v||.07,t); g.gain.exponentialRampToValueAtTime(.001,t+d);
    o.connect(g); g.connect(ACX.destination); o.start(t); o.stop(t+d+.02);
  }catch(e){}
}
const sfx = {
  ok:()=>{tone(659,.12);tone(988,.2,'triangle',.07,.1)},
  bad:()=>{tone(220,.16,'sawtooth',.035);tone(160,.22,'sawtooth',.035,.1)},
  tap:()=>tone(740,.06),
  win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.22,'triangle',.07,i*.12))
};
const STAR = on=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" fill="${on?'#e07a2c':'#e6e8ee'}" stroke="#2e3340" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
function confetti(host){
  if(RM()) return;
  const cv=document.createElement('canvas'); cv.className='ar-cf'; host.appendChild(cv);
  const w=cv.width=host.clientWidth||600, h=cv.height=host.clientHeight||400, cx=cv.getContext('2d');
  const cols=['#e07a2c','#f2a65a','#2e3340','#1e9e5a','#8a93a8'];
  let bits=Array.from({length:90},()=>({x:w/2,y:h/3,vx:(Math.random()-.5)*12,vy:-Math.random()*10-3,s:5+Math.random()*6,c:cols[Math.floor(Math.random()*cols.length)],r:Math.random()*6,l:80+Math.floor(Math.random()*40)}));
  (function loop(){
    cx.clearRect(0,0,w,h); bits=bits.filter(b=>b.l-->0);
    bits.forEach(b=>{b.vy+=.32;b.x+=b.vx;b.y+=b.vy;b.r+=.2;cx.save();cx.translate(b.x,b.y);cx.rotate(b.r);cx.fillStyle=b.c;cx.fillRect(-b.s/2,-b.s/4,b.s,b.s/2);cx.restore()});
    if(bits.length) requestAnimationFrame(loop); else cv.remove();
  })();
}
/* Marco común: marcador + escenario */
function arFrame(el,o){
  o=o||{};
  el.innerHTML=`<div class="ar ${o.cls||''}"><div class="ar-hud"><span class="ar-pill">Puntos <b class="pt">0</b></span>${o.lives?`<span class="ar-pill">Vidas <span class="lv">${'<i class="on"></i>'.repeat(o.lives)}</span></span>`:''}${o.streak?`<span class="ar-pill">Racha <b class="st">0</b></span>`:''}<button type="button" class="ar-snd">Sonido: ${SND.on?'sí':'no'}</button></div><div class="ar-stage"></div></div>`;
  const box=$('.ar',el), st=$('.ar-stage',el);
  $('.ar-snd',el).addEventListener('click',e=>{SND.on=!SND.on;e.target.textContent='Sonido: '+(SND.on?'sí':'no')});
  const F={box,st,pts:0,lives:o.lives||0,streak:0,
    add(n){F.pts+=n;$('.pt',el).textContent=F.pts},
    hit(){F.streak++;const s=$('.st',el);if(s)s.textContent=F.streak},
    miss(){F.streak=0;const s=$('.st',el);if(s)s.textContent=0;if(o.lives){F.lives--;$$('.lv i',el).forEach((d,k)=>d.classList.toggle('on',k<F.lives))}},
    dead(){return !!o.lives&&F.lives<=0}
  };
  return F;
}
function arEnd(F,o){
  const pct=o.total?Math.round(o.score/o.total*100):0, n=pct>=90?3:pct>=60?2:pct>0?1:0;
  const msg=o.msg||(pct>=90?'¡Excelente! Dominas este tema.':pct>=60?'¡Muy bien! Repasa lo que falló para llegar a la perfección.':'Vuelve al contenido de la semana y vuelve a intentarlo.');
  F.st.innerHTML=`<div class="ar-end"><div class="ar-stars">${[0,1,2].map(k=>STAR(k<n)).join('')}</div><div class="ar-big">${o.score}/${o.total}</div><p>${msg}</p>${o.review||''}<button class="btn dark" type="button">Intentar de nuevo</button></div>`;
  if(n>=2){sfx.win();confetti(F.box)}
  $('.btn',F.st).addEventListener('click',o.retry);
}
const fbHTML=(ok,t)=>`<div class="ar-banner ${ok?'ok':'bad'}"><b>${ok?'Correcto.':'No exactamente.'}</b> ${t||''}</div>`;

/* ---------------- SEMÁFORO: verde o rojo ---------------- */
function semaforo(el,g){
  const yes=g.yes||'Verdadero', no=g.no||'Falso';
  function start(){
    const F=arFrame(el,{lives:3,streak:1}), q=shuffle(g.items); let i=0, good=0;
    function show(){
      if(i>=q.length||F.dead()) return arEnd(F,{score:good,total:q.length,retry:start,msg:F.dead()?'Se acabaron las vidas. Repasa el contenido y vuelve a intentarlo.':null});
      const it=q[i];
      F.st.innerHTML=`<p class="ar-count">Tarjeta ${i+1} de ${q.length}</p><div class="ar-card">${it[3]?`<span class="ar-tag">${it[3]}</span>`:''}<p class="ar-say">${it[0]}</p></div><div class="ar-lights"><button class="ar-light g" data-v="1" type="button">${yes}</button><button class="ar-light r" data-v="0" type="button">${no}</button></div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.ar-light',F.st).forEach(b=>b.addEventListener('click',()=>{
        const ok=(+b.dataset.v===1)===!!it[1];
        $$('.ar-light',F.st).forEach(x=>x.disabled=true); b.classList.add('on');
        if(ok){good++;F.hit();F.add(10+Math.min(F.streak-1,5)*2);sfx.ok()}else{F.miss();sfx.bad()}
        $('.ar-fb',F.st).innerHTML=fbHTML(ok,it[2])+`<button class="btn dark sm nx" type="button">${i+1<q.length&&!F.dead()?'Siguiente':'Ver resultado'}</button>`;
        $('.nx',F.st).addEventListener('click',()=>{i++;show()}); $('.nx',F.st).focus({preventScroll:true});
      }));
    }
    show();
  }
  start();
}

/* ---------------- CAZA DE ERRORES: toca lo que está mal ---------------- */
function caza(el,g){
  const rounds=g.rounds||[{ask:g.ask,parts:g.parts}];
  function start(){
    const F=arFrame(el,{}); let r=0, found=0, total=0, wrong=0;
    function show(){
      if(r>=rounds.length) return arEnd(F,{score:Math.max(0,found-wrong),total,retry:start});
      const R=rounds[r];
      F.st.innerHTML=`<p class="ar-count">Texto ${r+1} de ${rounds.length}</p><p class="ar-ask">${R.ask||g.ask||'Toca las partes que tienen un problema.'}</p><div class="ar-text">${R.parts.map((p,k)=>`<span class="tk" role="button" tabindex="0" data-k="${k}">${p[0]}</span>`).join(' ')}</div><div class="ar-row"><button class="btn dark sm chk" type="button">Revisar</button></div><div class="ar-fb" aria-live="polite"></div>`;
      const tk=$$('.tk',F.st), flip=t=>t.classList.toggle('pick');
      tk.forEach(t=>{t.addEventListener('click',()=>{if(!t.dataset.done){flip(t);sfx.tap()}});t.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!t.dataset.done){e.preventDefault();flip(t)}})});
      $('.chk',F.st).addEventListener('click',function(){
        let f=0,w=0,n=0,notes=[];
        tk.forEach((t,k)=>{const p=R.parts[k],bad=!!p[1],pick=t.classList.contains('pick');t.dataset.done=1;
          if(bad){n++;notes.push(`<li><b>${p[0]}</b> — ${p[2]||''}</li>`)}
          if(bad&&pick){f++;t.classList.add('hit')}else if(bad){t.classList.add('miss')}else if(pick){w++;t.classList.add('fa')}});
        found+=f;wrong+=w;total+=n;F.add(Math.max(0,f*10-w*5));
        (f===n&&w===0)?sfx.ok():sfx.bad();
        $('.ar-fb',F.st).innerHTML=`<div class="ar-banner ${f===n&&w===0?'ok':'bad'}"><b>Encontraste ${f} de ${n}${w?` y marcaste ${w} parte${w>1?'s':''} que no ten${w>1?'ían':'ía'} error`:''}.</b></div><ul class="ar-notes">${notes.join('')}</ul><button class="btn dark sm nx" type="button">${r+1<rounds.length?'Siguiente texto':'Ver resultado'}</button>`;
        this.style.display='none';
        $('.nx',F.st).addEventListener('click',()=>{r++;show()});
      });
    }
    show();
  }
  start();
}

/* ---------------- PIZARRÓN: selecciona en la cuadrícula ---------------- */
function cuadricula(el,g){
  function start(){
    const F=arFrame(el,{cls:'board'}), q=shuffle(g.rounds); let r=0, perfect=0;
    function show(){
      if(r>=q.length) return arEnd(F,{score:perfect,total:q.length,retry:start});
      const R=q[r], cells=shuffle(R.cells);
      F.st.innerHTML=`<p class="ar-count">Ronda ${r+1} de ${q.length}</p><p class="ar-ask">${R.ask}</p><div class="grid9">${cells.map((c,k)=>`<button type="button" class="cell" data-k="${k}">${c[0]}</button>`).join('')}</div><div class="ar-row"><button class="btn sm chk" type="button">Comprobar</button></div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.cell',F.st).forEach(b=>b.addEventListener('click',()=>{if(!b.dataset.done){b.classList.toggle('pick');sfx.tap()}}));
      $('.chk',F.st).addEventListener('click',function(){
        let right=0,bad=0,miss=0;
        $$('.cell',F.st).forEach((b,k)=>{const want=!!cells[k][1],pick=b.classList.contains('pick');b.dataset.done=1;
          if(want&&pick){right++;b.classList.add('ok')}else if(want){miss++;b.classList.add('miss')}else if(pick){bad++;b.classList.add('bad')}});
        const ok=!miss&&!bad; if(ok) perfect++;
        F.add(Math.max(0,right*10-bad*5)); ok?sfx.ok():sfx.bad();
        $('.ar-fb',F.st).innerHTML=fbHTML(ok,ok?(R.why||''):`Acertaste ${right}, te faltaron ${miss} y marcaste ${bad} de más. ${R.why||''}`)+`<button class="btn sm nx" type="button">${r+1<q.length?'Siguiente ronda':'Ver resultado'}</button>`;
        this.style.display='none';
        $('.nx',F.st).addEventListener('click',()=>{r++;show()});
      });
    }
    show();
  }
  start();
}

/* ---------------- RULETA: sortea un reto ---------------- */
function ruleta(el,g){
  const S=g.sectors, n=S.length, seg=360/n, cols=['#2e3340','#e07a2c','#59607a','#f2a65a'];
  const pt=(a,r)=>[(Math.sin(a)*r).toFixed(2),(-Math.cos(a)*r).toFixed(2)];
  const slices=S.map((s,i)=>{
    const a0=i*seg*Math.PI/180, a1=(i+1)*seg*Math.PI/180, am=(a0+a1)/2, p0=pt(a0,150), p1=pt(a1,150), tp=pt(am,96);
    return `<g data-i="${i}"><path d="M0 0L${p0[0]} ${p0[1]}A150 150 0 ${seg>180?1:0} 1 ${p1[0]} ${p1[1]}Z" fill="${cols[i%cols.length]}" stroke="#fff" stroke-width="3"/><text x="${tp[0]}" y="${tp[1]}" transform="rotate(${(am*180/Math.PI).toFixed(1)} ${tp[0]} ${tp[1]})" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-size="${n>8?10:12}" font-weight="700" font-family="Roboto,sans-serif">${s[0]}</text></g>`;
  }).join('');
  let cur=0, used=new Set(), busy=false;
  el.innerHTML=`<div class="ar ruleta"><div class="ar-stage"><div class="wheelbox"><div class="pointer"></div><svg class="wheel" viewBox="-160 -160 320 320" aria-hidden="true">${slices}<circle r="26" fill="#fff" stroke="#2e3340" stroke-width="4"/></svg></div><div class="ar-row"><button class="btn spin" type="button">Girar la ruleta</button><button class="btn line sm rst" type="button" style="display:none">Reiniciar</button></div><div class="wres" aria-live="polite"><p class="ar-ask">Gira la ruleta y cumple el reto que te toque.</p></div><p class="ar-count" style="text-align:center">Retos realizados: <b class="rn">0</b> de ${n}</p></div></div>`;
  const w=$('.wheel',el), res=$('.wres',el), btn=$('.spin',el);
  function done(i){
    used.add(i); busy=false; btn.disabled=false; sfx.ok();
    $$('g[data-i]',w).forEach(x=>x.style.opacity=used.has(+x.dataset.i)?.45:1);
    $('.rn',el).textContent=used.size;
    const s=S[i];
    res.innerHTML=`<div class="ar-card"><span class="ar-tag">${s[0]}</span><p class="ar-say">${s[1]}</p>${s[2]?`<details><summary>Ver respuesta</summary><p>${s[2]}</p></details>`:''}</div>`;
    if(used.size===n){btn.style.display='none';$('.rst',el).style.display='';res.insertAdjacentHTML('beforeend','<div class="ar-banner ok"><b>¡Completaste toda la ruleta!</b></div>');sfx.win();confetti($('.ar',el))}
  }
  btn.addEventListener('click',()=>{
    if(busy) return; busy=true; btn.disabled=true; sfx.tap();
    const pool=S.map((_,i)=>i).filter(i=>!used.has(i)), i=pool[Math.floor(Math.random()*pool.length)];
    const target=i*seg+seg*(.15+.7*Math.random());
    cur+=360*4+((360-target)-(cur%360)+360)%360;
    res.innerHTML='<p class="ar-ask">Girando…</p>';
    if(RM()){w.style.transition='none'}else{w.style.transition=''}
    w.style.transform=`rotate(${cur}deg)`;
    setTimeout(()=>done(i),RM()?50:4100);
  });
  $('.rst',el).addEventListener('click',()=>{used.clear();$$('g[data-i]',w).forEach(x=>x.style.opacity=1);$('.rn',el).textContent=0;btn.style.display='';$('.rst',el).style.display='none';res.innerHTML='<p class="ar-ask">Gira la ruleta y cumple el reto que te toque.</p>'});
}

/* ---------------- ESCENARIO: toma decisiones ---------------- */
function escenario(el,g){
  function start(){
    const F=arFrame(el,{streak:1}); let i=0, good=0, log=[];
    function show(){
      if(i>=g.steps.length) return arEnd(F,{score:good,total:g.steps.length,retry:start,review:log.length?`<div class="ar-notes"><b>Para mejorar:</b><ul>${log.join('')}</ul></div>`:''});
      const s=g.steps[i], opts=shuffle(s.opts.map((o,k)=>({t:o[0],ok:o[1],fb:o[2],k})));
      F.st.innerHTML=`${i===0&&g.intro?`<div class="ar-intro">${g.intro}</div>`:''}<p class="ar-count">Decisión ${i+1} de ${g.steps.length}</p><div class="ar-chat"><span class="av">${(s.who||'?').trim().charAt(0).toUpperCase()}</span><div class="bub"><b>${s.who||''}</b><p>${s.say}</p></div></div>${s.ask?`<p class="ar-ask">${s.ask}</p>`:''}<div class="ar-tiles">${opts.map((o,k)=>`<button type="button" class="tile" data-k="${k}"><span class="l">${'ABCD'[k]}</span><span>${o.t}</span></button>`).join('')}</div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.tile',F.st).forEach(b=>b.addEventListener('click',()=>{
        const o=opts[+b.dataset.k];
        $$('.tile',F.st).forEach((x,k)=>{x.disabled=true;if(opts[k].ok)x.classList.add('ok')});
        if(o.ok){good++;F.hit();F.add(10);sfx.ok()}else{b.classList.add('bad');F.miss();sfx.bad();log.push(`<li><b>${s.who||'Decisión '+(i+1)}:</b> ${(s.opts.find(x=>x[1])||[,,''])[0]}</li>`)}
        $('.ar-fb',F.st).innerHTML=fbHTML(o.ok,o.fb)+`<button class="btn dark sm nx" type="button">${i+1<g.steps.length?'Continuar':'Ver resultado'}</button>`;
        $('.nx',F.st).addEventListener('click',()=>{i++;show()}); $('.nx',F.st).focus({preventScroll:true});
      }));
    }
    show();
  }
  start();
}

/* ---------------- ARMAR: construye la pieza con vista previa ---------------- */
function armar(el,g){
  function start(){
    const F=arFrame(el,{}); const sel=g.slots.map(()=>-1);
    const prev=()=>g.preview.map(l=>`<div class="pv-${l[0]}">${l[1].replace(/\{(\d+)\}/g,(m,k)=>sel[+k]>=0?g.slots[+k].o[sel[+k]]:'<i class="blank">______</i>')}</div>`).join('');
    F.st.innerHTML=`${g.task?`<p class="ar-ask">${g.task}</p>`:''}<div class="armar"><div class="slots">${g.slots.map((s,k)=>`<div class="slot" data-k="${k}"><b>${s.l}</b><div class="opts2">${s.o.map((t,j)=>`<button type="button" class="ch" data-j="${j}">${t}</button>`).join('')}</div><small class="sw"></small></div>`).join('')}</div><div class="pv ${g.skin||''}"><span class="ar-tag">${g.pvTitle||'Vista previa'}</span><div class="pvb">${prev()}</div></div></div><div class="ar-row"><button class="btn dark sm chk" type="button">Comprobar</button></div><div class="ar-fb" aria-live="polite"></div>`;
    $$('.slot',F.st).forEach(sl=>$$('.ch',sl).forEach(b=>b.addEventListener('click',()=>{
      if(F.locked) return; const k=+sl.dataset.k; sel[k]=+b.dataset.j;
      $$('.ch',sl).forEach(x=>x.classList.toggle('sel',x===b)); $('.pvb',F.st).innerHTML=prev(); sfx.tap();
    })));
    $('.chk',F.st).addEventListener('click',function(){
      if(sel.includes(-1)){$('.ar-fb',F.st).innerHTML='<div class="ar-banner bad"><b>Elige una opción en cada fila antes de comprobar.</b></div>';return}
      F.locked=true; let ok=0;
      g.slots.forEach((s,k)=>{const sl=$$('.slot',F.st)[k],good=sel[k]===s.a; if(good)ok++;
        $$('.ch',sl).forEach((x,j)=>{x.disabled=true;if(j===s.a)x.classList.add('ok');else if(j===sel[k])x.classList.add('bad')});
        $('.sw',sl).innerHTML=good?'':s.why||''; });
      F.add(ok*10); ok===g.slots.length?sfx.ok():sfx.bad(); this.style.display='none';
      $('.ar-fb',F.st).innerHTML=fbHTML(ok===g.slots.length,`${ok} de ${g.slots.length} piezas correctas.`)+`<button class="btn dark sm nx" type="button">Armar otra vez</button>`;
      if(ok===g.slots.length) confetti(F.box);
      $('.nx',F.st).addEventListener('click',start);
    });
  }
  start();
}

/* ---------------- CAÍDA: clasifica al vuelo ---------------- */
function caida(el,g){
  function start(){
    const F=arFrame(el,{lives:3,streak:1}), q=shuffle(g.items); let i=0, good=0, y=0, paused=false, over=false, last=0, lock=false, raf=0;
    const H=250, speed=(g.speed||34);
    F.st.innerHTML=`<p class="ar-count">Elemento <b class="ar-i">1</b> de ${q.length}</p><div class="arena" style="height:${H}px"><div class="drop"></div></div><div class="bins"><button type="button" class="bin" data-k="0"><span>${g.cats[0]}</span><small>tecla ←</small></button><button type="button" class="bin" data-k="1"><span>${g.cats[1]}</span><small>tecla →</small></button></div><div class="ar-row"><button class="btn line sm pz" type="button">Pausa</button></div><div class="ar-fb" aria-live="polite"></div>`;
    const drop=$('.drop',F.st), arena=$('.arena',F.st), fb=$('.ar-fb',F.st);
    function put(){ if(i>=q.length||F.dead()){over=true;cancelAnimationFrame(raf);return arEnd(F,{score:good,total:q.length,retry:start,msg:F.dead()?'Se acabaron las vidas. Repasa las categorías y vuelve a intentarlo.':null})}
      drop.innerHTML=q[i][0]; y=0; drop.style.transform='translate(-50%,0)'; $('.ar-i',F.st).textContent=i+1; lock=false; }
    function answer(k){
      if(lock||over||paused) return; lock=true;
      const it=q[i], ok=k===it[1];
      if(ok){good++;F.hit();F.add(10+Math.min(F.streak-1,5)*2);sfx.ok()}else{F.miss();sfx.bad()}
      fb.innerHTML=fbHTML(ok,ok?'':`Iba en <b>${g.cats[it[1]]}</b>. ${it[2]||''}`);
      setTimeout(()=>{fb.innerHTML='';i++;put()},ok?350:1700);
    }
    function tick(t){
      if(over||!document.body.contains(el)) return;
      const dt=Math.min(.25,(t-last)/1000||0); last=t;
      if(!paused&&!lock&&!RM()){ y+=speed*dt; drop.style.transform=`translate(-50%,${Math.min(y,H-46)}px)`;
        if(y>=H-46){ lock=true; F.miss(); sfx.bad(); const it=q[i]; fb.innerHTML=fbHTML(false,`Se cayó. Iba en <b>${g.cats[it[1]]}</b>. ${it[2]||''}`); setTimeout(()=>{fb.innerHTML='';i++;put()},1700); } }
      raf=requestAnimationFrame(tick);
    }
    $$('.bin',F.st).forEach(b=>b.addEventListener('click',()=>answer(+b.dataset.k)));
    $('.pz',F.st).addEventListener('click',function(){paused=!paused;this.textContent=paused?'Seguir':'Pausa';arena.classList.toggle('paused',paused)});
    el.tabIndex=0; el.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();answer(0)}else if(e.key==='ArrowRight'){e.preventDefault();answer(1)}};
    put(); raf=requestAnimationFrame(t=>{last=t;tick(t)});
  }
  start();
}

/* ============================================================
   Actividades interactivas adicionales (se insertan dentro de app.js):
   - lab: editor de código (HTML, CSS y JavaScript) con vista previa y
     retos que se comprueban solos.
   - crucigrama: se arma automáticamente a partir de palabras y pistas.
   - reloj: reto contrarreloj de preguntas.
   - escape: escape room por salas con acertijos.
   Usan el mismo marcador, sonido y confeti que los demás juegos.
   ============================================================ */

/* ---------------- LABORATORIO DE CÓDIGO ---------------- */
function labDoc(code,mode,id){
  if(mode==='js'){
    return '<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>body{font:15px/1.5 system-ui,Arial,sans-serif;margin:10px;color:#222}</style></head><body><div id="salida"></div><script>'
    +'(function(){var id='+JSON.stringify(id)+',L=[];function s(k){parent.postMessage({lab:id,k:k,v:L.slice()},"*")}'
    +'function f(a){return Array.prototype.map.call(a,function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" ")}'
    +'console.log=function(){L.push(f(arguments));s("out")};console.error=function(){L.push("Error: "+f(arguments));s("out")};'
    +'window.onerror=function(m){L.push("Error: "+m);s("out");return true};'
    +'window.addEventListener("load",function(){setTimeout(function(){s("done")},60)});})();'
    +'<\/script><script>try{\n'+code+'\n}catch(e){console.error(e.message)}<\/script></body></html>';
  }
  const base='<base target="_blank">';
  if(/<html[\s>]/i.test(code)){
    return /<head[^>]*>/i.test(code)?code.replace(/<head[^>]*>/i,m=>m+'<meta charset="utf-8">'+base):'<meta charset="utf-8">'+base+code;
  }
  return '<!doctype html><html><head><meta charset="utf-8">'+base+'<style>body{font:16px/1.5 system-ui,Arial,sans-serif;margin:12px;color:#222}</style></head><body>'+code+'</body></html>';
}
function labChecks(rules,doc,code,out){
  const norm = v=>String(v).replace(/\s/g,'').toLowerCase();
  return rules.map(r=>{
    let ok=false;
    try{
      if(r.has){ ok = doc.querySelectorAll(r.has).length >= (r.min||1); }
      else if(r.text){ const re=new RegExp(r.re||'\\S','i'); ok = Array.from(doc.querySelectorAll(r.text)).some(e=>re.test(e.textContent)); }
      else if(r.attr){ const re=new RegExp(r.re||'.','i'); ok = Array.from(doc.querySelectorAll(r.attr)).some(e=>e.hasAttribute(r.name)&&re.test(e.getAttribute(r.name))); }
      else if(r.css){ const w=doc.defaultView, els=Array.from(doc.querySelectorAll(r.css));
        ok = els.some(e=>{const v=w.getComputedStyle(e)[r.prop]; return r.eq!==undefined?norm(v)===norm(r.eq):r.not!==undefined?norm(v)!==norm(r.not):!!v}); }
      else if(r.code){ ok = new RegExp(r.code,'i').test(code); }
      else if(r.out!==undefined){ ok = out!==null && new RegExp(r.out,'i').test(out.join('\n')); }
    }catch(e){ ok=false; }
    return {d:r.d,ok};
  });
}
function lab(el,g){
  const steps=g.steps, id=g.id||('lab'+Math.random().toString(36).slice(2,7));
  let cur=0, passed=new Set(), timer=null, onMsg=null;
  try{ passed=new Set(JSON.parse(store.get('lab:'+id)||'[]')) }catch(e){}
  function draw(){
    if(onMsg){ window.removeEventListener('message',onMsg); onMsg=null }
    clearTimeout(timer);
    const s=steps[cur], mode=s.mode||g.mode||'web', hasChecks=!!(s.checks&&s.checks.length);
    const saved=store.get('labc:'+id+':'+cur);
    el.innerHTML=`<div class="lab">
      <div class="lab-nav" role="tablist">${steps.map((x,k)=>`<button type="button" class="${k===cur?'on':''}${passed.has(k)?' ok':''}" data-k="${k}" aria-label="Paso ${k+1}${passed.has(k)?' (superado)':''}">${k+1}</button>`).join('')}<span class="lab-prog">${hasChecks?`<b class="lp">${passed.size}</b> de ${steps.filter(x=>x.checks&&x.checks.length).length} retos superados`:''}</span></div>
      <h4 class="lab-h">${s.h}</h4>
      ${(Array.isArray(s.p)?s.p:s.p?[s.p]:[]).map(t=>`<p>${t}</p>`).join('')}
      ${s.task?`<div class="note"><b class="t">Tu reto</b>${s.task}</div>`:''}
      <div class="lab-ed">
        <div class="lab-pane"><div class="lab-bar"><b>${mode==='js'?'JavaScript':'HTML y CSS'}</b><span><button class="btn dark sm run" type="button">Ejecutar</button> <button class="btn line sm rst" type="button">Restablecer</button></span></div>
          <div class="lab-code"><pre class="lab-ln" aria-hidden="true"></pre><textarea class="lab-ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Editor de código del paso ${cur+1}"></textarea></div></div>
        <div class="lab-pane"><div class="lab-bar"><b>Resultado</b><span class="lab-st"></span></div>
          <iframe class="lab-out" title="Resultado del código" sandbox="${mode==='js'?'allow-scripts':'allow-same-origin allow-popups allow-popups-to-escape-sandbox'}"></iframe>
          ${mode==='js'?'<pre class="lab-console" aria-live="polite">La consola aparecerá aquí al ejecutar.</pre>':''}</div>
      </div>
      ${hasChecks?'<ul class="lab-checks"></ul>':''}
      <div class="lab-fb" aria-live="polite"></div>
      <div class="lab-foot">${cur>0?'<button class="btn line sm prev" type="button">Anterior</button>':''}${s.hint?'<button class="btn line sm hint" type="button">Ver pista</button>':''}${s.sol?'<button class="btn line sm sol" type="button">Ver una solución posible</button>':''}${cur<steps.length-1?'<button class="btn dark sm next" type="button">Siguiente paso</button>':''}</div>
    </div>`;
    const ta=$('.lab-ta',el), ln=$('.lab-ln',el), ifr=$('.lab-out',el), fb=$('.lab-fb',el), ul=$('.lab-checks',el);
    ta.value = saved!==null&&saved!==undefined ? saved : s.code||'';
    const gut=()=>{ln.textContent=Array.from({length:ta.value.split('\n').length},(_,k)=>k+1).join('\n')};
    const showChecks=res=>{
      if(!ul) return;
      ul.innerHTML=res.map(r=>`<li class="${r.ok?'ok':'no'}"><span aria-hidden="true">${r.ok?'&#10003;':'&#9675;'}</span> ${String(r.d).replace(/&/g,'&amp;').replace(/</g,'&lt;')}<span class="sr"> ${r.ok?'(cumple)':'(aún no cumple)'}</span></li>`).join('');
      const all=res.every(r=>r.ok);
      if(all){
        fb.innerHTML=fbHTML(true,'¡Reto superado! '+(s.why||'Tu código cumple todo lo pedido.'));
        if(!passed.has(cur)){ passed.add(cur); store.set('lab:'+id,JSON.stringify(Array.from(passed))); sfx.ok();
          const b=$$('.lab-nav button',el)[cur]; if(b) b.classList.add('ok'); const lp=$('.lp',el); if(lp) lp.textContent=passed.size; }
      }else fb.innerHTML=`<div class="ar-banner bad"><b>Todavía no.</b> Revisa los puntos marcados con círculo y vuelve a ejecutar. Si te atascas, usa «Ver pista».</div>`;
    };
    const initial=()=>{ ul&&(ul.innerHTML=s.checks.map(r=>`<li><span aria-hidden="true">&#9675;</span> ${r.d}</li>`).join('')) };
    function run(){
      store.set('labc:'+id+':'+cur,ta.value);
      if(mode==='js'){
        $('.lab-console',el).textContent='Ejecutando…';
        ifr.srcdoc=labDoc(ta.value,'js',id+cur);
        clearTimeout(timer);
        timer=setTimeout(()=>{ const c=$('.lab-console',el); if(c&&c.textContent==='Ejecutando…') c.textContent='(El programa no mostró nada con console.log.)' },1500);
      }else{
        ifr.onload=()=>{ if(hasChecks){ try{ showChecks(labChecks(s.checks,ifr.contentDocument,ta.value,null)) }catch(e){} } };
        ifr.srcdoc=labDoc(ta.value,'web',id);
      }
    }
    if(mode==='js'){
      onMsg=e=>{
        const d=e.data; if(!d||d.lab!==id+cur||e.source!==ifr.contentWindow) return;
        const c=$('.lab-console',el); if(c) c.textContent=d.v.length?d.v.join('\n'):'(El programa no mostró nada con console.log.)';
        if(d.k==='done'&&hasChecks) showChecks(labChecks(s.checks,null,ta.value,d.v));
      };
      window.addEventListener('message',onMsg);
    }
    gut(); if(hasChecks) initial();
    ta.addEventListener('input',()=>{ gut(); if(mode==='web'){ clearTimeout(timer); timer=setTimeout(run,650) } });
    ta.addEventListener('scroll',()=>{ln.scrollTop=ta.scrollTop});
    ta.addEventListener('keydown',e=>{
      if(e.key==='Tab'&&!e.shiftKey){ e.preventDefault(); const a=ta.selectionStart,b=ta.selectionEnd; ta.value=ta.value.slice(0,a)+'  '+ta.value.slice(b); ta.selectionStart=ta.selectionEnd=a+2; gut(); }
      if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); run(); }
    });
    $('.run',el).addEventListener('click',()=>{ clearTimeout(timer); run() });
    $('.rst',el).addEventListener('click',()=>{ ta.value=s.code||''; store.set('labc:'+id+':'+cur,ta.value); gut(); fb.innerHTML=''; if(hasChecks) initial(); run() });
    const hb=$('.hint',el); if(hb) hb.addEventListener('click',()=>{ fb.innerHTML=`<div class="ar-banner"><b>Pista.</b> ${String(s.hint).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</div>` });
    const sb=$('.sol',el); if(sb) sb.addEventListener('click',()=>{ ta.value=s.sol; gut(); fb.innerHTML=`<div class="ar-banner"><b>Una solución posible.</b> Compárala con la tuya: puede haber más de una forma correcta. Usa «Restablecer» para volver al código inicial.</div>`; run() });
    $$('.lab-nav button',el).forEach(b=>b.addEventListener('click',()=>{cur=+b.dataset.k;draw()}));
    const nx=$('.next',el); if(nx) nx.addEventListener('click',()=>{cur++;draw()});
    const pv=$('.prev',el); if(pv) pv.addEventListener('click',()=>{cur--;draw()});
    run();
  }
  draw();
}

/* ---------------- CRUCIGRAMA ---------------- */
function xwLayout(list){
  const ws=list.map(x=>({w:String(x[0]).toUpperCase().replace(/[^A-ZÑ]/g,''),clue:x[1],why:x[2]||''})).filter(x=>x.w.length>1).sort((a,b)=>b.w.length-a.w.length);
  const G=new Map(), D=new Map(), P=[], k=(r,c)=>r+','+c;
  const can=(w,r,c,d)=>{
    const dr=d?1:0, dc=d?0:1;
    if(G.has(k(r-dr,c-dc))||G.has(k(r+dr*w.length,c+dc*w.length))) return -1;
    let n=0;
    for(let i=0;i<w.length;i++){
      const rr=r+dr*i, cc=c+dc*i, ex=G.get(k(rr,cc));
      if(ex!==undefined){ if(ex!==w[i]||D.get(k(rr,cc)).has(d)) return -1; n++; }
      else if(G.has(k(rr+dc,cc+dr))||G.has(k(rr-dc,cc-dr))) return -1;
    }
    return n;
  };
  const put=(x,r,c,d)=>{ const dr=d?1:0, dc=d?0:1;
    for(let i=0;i<x.w.length;i++){ const kk=k(r+dr*i,c+dc*i); G.set(kk,x.w[i]); if(!D.has(kk)) D.set(kk,new Set()); D.get(kk).add(d); }
    P.push(Object.assign({},x,{r,c,d})); };
  if(!ws.length) return {cells:[],words:[],rows:0,cols:0,skipped:[]};
  put(ws[0],0,0,0);
  let rest=ws.slice(1);
  for(let pass=0;pass<3&&rest.length;pass++){
    const again=[];
    rest.forEach(x=>{
      let best=null;
      P.forEach(p=>{
        for(let i=0;i<x.w.length;i++) for(let j=0;j<p.w.length;j++){
          if(x.w[i]!==p.w[j]) continue;
          const d=p.d?0:1, r=p.d?p.r+j:p.r-i, c=p.d?p.c-i:p.c+j, n=can(x.w,r,c,d);
          if(n<1) continue;
          const rs=P.map(q=>q.r).concat([r]), cs=P.map(q=>q.c).concat([c]);
          const r2=P.map(q=>q.r+(q.d?q.w.length:1)).concat([r+(d?x.w.length:1)]), c2=P.map(q=>q.c+(q.d?1:q.w.length)).concat([c+(d?1:x.w.length)]);
          const area=(Math.max.apply(0,r2)-Math.min.apply(0,rs))*(Math.max.apply(0,c2)-Math.min.apply(0,cs));
          const sc=n*1000-area; if(!best||sc>best.sc) best={r,c,d,sc};
        }
      });
      if(best) put(x,best.r,best.c,best.d); else again.push(x);
    });
    rest=again;
  }
  const mr=Math.min.apply(0,P.map(p=>p.r)), mc=Math.min.apply(0,P.map(p=>p.c));
  P.forEach(p=>{p.r-=mr;p.c-=mc});
  const cells=new Map();
  P.forEach(p=>{ for(let i=0;i<p.w.length;i++){ const r=p.r+(p.d?i:0), c=p.c+(p.d?0:i), kk=k(r,c); if(!cells.has(kk)) cells.set(kk,{r,c,ch:p.w[i],w:{}}); cells.get(kk).w[p.d]=p; } });
  const starts=P.map(p=>[p.r,p.c]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]); const num={}; let n=0;
  starts.forEach(s=>{ const kk=k(s[0],s[1]); if(!num[kk]) num[kk]=++n; });
  P.forEach(p=>{p.n=num[k(p.r,p.c)]});
  return {cells:Array.from(cells.values()),words:P,rows:Math.max.apply(0,P.map(p=>p.r+(p.d?p.w.length:1))),cols:Math.max.apply(0,P.map(p=>p.c+(p.d?1:p.w.length))),skipped:rest,num};
}
function crucigrama(el,g){
  const L=xwLayout(g.words);
  if(L.skipped.length) console.warn('crucigrama sin cruce:',L.skipped.map(x=>x.w).join(', '));
  const cellAt={}; L.cells.forEach(c=>{cellAt[c.r+','+c.c]=c});
  let dir=0, hints=0, checks=0, won=false, curCell=null;
  const across=L.words.filter(p=>!p.d).sort((a,b)=>a.n-b.n), down=L.words.filter(p=>p.d).sort((a,b)=>a.n-b.n);
  let rowsHTML='';
  for(let r=0;r<L.rows;r++){
    rowsHTML+='<tr>';
    for(let c=0;c<L.cols;c++){
      const cl=cellAt[r+','+c];
      rowsHTML+=cl?`<td class="xc"><span class="xn">${L.num[r+','+c]||''}</span><input maxlength="1" data-r="${r}" data-c="${c}" autocomplete="off" autocapitalize="characters" aria-label="Fila ${r+1}, columna ${c+1}${L.num[r+','+c]?', pista '+L.num[r+','+c]:''}"></td>`:'<td class="x0"></td>';
    }
    rowsHTML+='</tr>';
  }
  const clue=(p)=>`<li><button type="button" class="xclue" data-n="${p.n}" data-d="${p.d}"><b>${p.n}.</b> ${p.clue} <small>(${p.w.length} letras)</small></button></li>`;
  el.innerHTML=`<div class="xw"><div class="xw-main"><div class="xw-gridwrap"><table class="xw-grid" role="grid">${rowsHTML}</table></div>
    <div class="xw-clues"><h4>Horizontales</h4><ul>${across.map(clue).join('')}</ul><h4>Verticales</h4><ul>${down.map(clue).join('')}</ul></div></div>
    <div class="xw-bar"><button class="btn dark sm chk" type="button">Comprobar</button><button class="btn line sm hint" type="button">Revelar una letra</button><button class="btn line sm clr" type="button">Reintentar</button><button class="btn line sm ans" type="button">Ver respuestas</button><span class="xw-stat" aria-live="polite"></span></div>
    <div class="xw-fb" aria-live="polite"></div></div>`;
  const inputs=$$('.xw-grid input',el), byPos={}; inputs.forEach(i=>{byPos[i.dataset.r+','+i.dataset.c]=i});
  const wordOf=(r,c,d)=>cellAt[r+','+c]&&cellAt[r+','+c].w[d];
  const mark=()=>{ $$('.xc',el).forEach(t=>t.classList.remove('cur'));
    if(!curCell) return; const w=wordOf(curCell.r,curCell.c,dir); if(!w) return;
    for(let i=0;i<w.w.length;i++){ const inp=byPos[(w.r+(w.d?i:0))+','+(w.c+(w.d?0:i))]; if(inp) inp.parentElement.classList.add('cur'); } };
  const focusAt=(r,c)=>{ const i=byPos[r+','+c]; if(i){ i.focus(); i.select&&i.select(); } };
  inputs.forEach(inp=>{
    const r=+inp.dataset.r, c=+inp.dataset.c;
    inp.addEventListener('focus',()=>{ curCell={r,c}; const cl=cellAt[r+','+c]; if(!cl.w[dir]) dir=dir?0:1; mark(); });
    inp.addEventListener('click',()=>{ const cl=cellAt[r+','+c]; if(curCell&&curCell.r===r&&curCell.c===c&&cl.w[0]&&cl.w[1]) dir=dir?0:1; curCell={r,c}; mark(); });
    inp.addEventListener('input',()=>{
      inp.value=inp.value.toUpperCase().replace(/[^A-ZÑ]/g,'').slice(-1); inp.parentElement.classList.remove('ok','bad');
      if(inp.value){ const nr=r+(dir?1:0), nc=c+(dir?0:1); if(byPos[nr+','+nc]) focusAt(nr,nc); }
    });
    inp.addEventListener('keydown',e=>{
      const mv={ArrowRight:[0,1],ArrowLeft:[0,-1],ArrowDown:[1,0],ArrowUp:[-1,0]}[e.key];
      if(mv){ e.preventDefault(); let nr=r+mv[0], nc=c+mv[1]; while(nr>=0&&nc>=0&&nr<L.rows&&nc<L.cols&&!byPos[nr+','+nc]){nr+=mv[0];nc+=mv[1]} if(byPos[nr+','+nc]){ dir=mv[0]?1:0; focusAt(nr,nc); } }
      else if(e.key==='Backspace'&&!inp.value){ const pr=r-(dir?1:0), pc=c-(dir?0:1); if(byPos[pr+','+pc]){ e.preventDefault(); byPos[pr+','+pc].value=''; focusAt(pr,pc); } }
      else if(e.key==='Enter'){ e.preventDefault(); const cl=cellAt[r+','+c]; if(cl.w[0]&&cl.w[1]){ dir=dir?0:1; mark(); } }
    });
  });
  $$('.xclue',el).forEach(b=>b.addEventListener('click',()=>{ const p=L.words.find(x=>x.n===+b.dataset.n&&x.d===+b.dataset.d); dir=p.d; focusAt(p.r,p.c); mark(); }));
  const stat=()=>{ let done=0; L.words.forEach(p=>{ let ok=true; for(let i=0;i<p.w.length;i++){ const inp=byPos[(p.r+(p.d?i:0))+','+(p.c+(p.d?0:i))]; if(inp.value!==p.w[i]) ok=false; } if(ok) done++; });
    $('.xw-stat',el).innerHTML=`Palabras completas y correctas: <b>${done}</b> de ${L.words.length}`; return done; };
  $('.chk',el).addEventListener('click',()=>{
    checks++; let wrong=0, empty=0;
    inputs.forEach(inp=>{ const t=inp.parentElement, ch=cellAt[inp.dataset.r+','+inp.dataset.c].ch; t.classList.remove('ok','bad'); if(!inp.value) empty++; else if(inp.value===ch) t.classList.add('ok'); else{ t.classList.add('bad'); wrong++; } });
    const done=stat(), fb=$('.xw-fb',el);
    if(done===L.words.length){ won=true; sfx.win(); confetti(el);
      const n=hints===0&&checks<=2?3:hints<=2?2:1;
      fb.innerHTML=`<div class="ar-banner ok"><b>¡Crucigrama completo!</b> ${[0,1,2].map(i=>'<span class="xs">'+STAR(i<n)+'</span>').join('')} Usaste ${hints} pista${hints===1?'':'s'} y ${checks} comprobación${checks===1?'':'es'}.</div>`; }
    else{ sfx.bad(); fb.innerHTML=`<div class="ar-banner bad"><b>Todavía no está completo.</b> ${wrong?`Hay ${wrong} letra${wrong===1?'':'s'} incorrecta${wrong===1?'':'s'} (en rojo). `:''}${empty?`Faltan ${empty} casilla${empty===1?'':'s'} por llenar. `:''}Relee las pistas, corrige y vuelve a comprobar.</div>`; }
  });
  $('.hint',el).addEventListener('click',()=>{
    const wrongCell=i=>i.value!==cellAt[i.dataset.r+','+i.dataset.c].ch;
    const here=curCell&&byPos[curCell.r+','+curCell.c];
    const pick=(here&&wrongCell(here))?here:inputs.find(wrongCell);
    if(!pick) return; const target={r:+pick.dataset.r,c:+pick.dataset.c}; const inp=pick; inp.value=cellAt[target.r+','+target.c].ch; inp.parentElement.classList.add('ok'); hints++; sfx.tap(); stat();
    $('.xw-fb',el).innerHTML=`<div class="ar-banner"><b>Letra revelada.</b> Pistas usadas: ${hints}.</div>`;
  });
  $('.clr',el).addEventListener('click',()=>{ inputs.forEach(i=>{i.value='';i.parentElement.classList.remove('ok','bad')}); hints=0; checks=0; won=false; $('.xw-fb',el).innerHTML=''; stat(); if(inputs[0]) inputs[0].focus(); });
  $('.ans',el).addEventListener('click',()=>{
    inputs.forEach(i=>{i.value=cellAt[i.dataset.r+','+i.dataset.c].ch; i.parentElement.classList.add('ok')}); stat();
    const list=L.words.filter(p=>p.why).sort((a,b)=>a.d-b.d||a.n-b.n);
    $('.xw-fb',el).innerHTML=`<div class="ar-banner"><b>Respuestas.</b> Usa «Reintentar» para volver a jugar.</div>`+(list.length?`<ul class="xw-why">${list.map(p=>`<li><b>${p.w}</b> (${p.d?'vertical':'horizontal'} ${p.n}): ${p.why}</li>`).join('')}</ul>`:'');
  });
  stat();
}

/* ---------------- RETO CONTRARRELOJ ---------------- */
function reloj(el,g){
  const total=g.seconds||90, bonus=g.bonus===undefined?3:g.bonus, penalty=g.penalty===undefined?4:g.penalty;
  function intro(){
    el.innerHTML=`<div class="rl-intro"><h4>Reto contrarreloj</h4><p>Tienes <b>${total} segundos</b>. Cada acierto suma puntos y <b>+${bonus} s</b>; cada error resta <b>${penalty} s</b>. Responde todas las preguntas que puedas antes de que se acabe el tiempo.</p><button class="btn dark" type="button">Comenzar</button></div>`;
    $('.btn',el).addEventListener('click',start);
  }
  function start(){
    const F=arFrame(el,{streak:1}), q=shuffle(g.items); let i=0, good=0, left=total, missed=[], busy=false;
    F.st.innerHTML=`<div class="rl-time"><span class="rl-n">${left}</span> s<div class="rl-bar"><i></i></div></div><div class="rl-q"></div>`;
    const tick=setInterval(()=>{
      if(!el.isConnected){ clearInterval(tick); return; }
      if(busy) return;
      left--; paint(); if(left<=0){ clearInterval(tick); finish(); }
    },1000);
    function paint(){ const n=$('.rl-n',F.st); if(!n) return; n.textContent=Math.max(0,left); $('.rl-bar i',F.st).style.width=Math.max(0,Math.min(100,left/total*100))+'%'; $('.rl-time',F.st).classList.toggle('low',left<=10); }
    function finish(){ clearInterval(tick); arEnd(F,{score:good,total:q.length,retry:intro,msg:`Respondiste bien ${good} de ${Math.min(i,q.length)} preguntas intentadas${left>0&&i>=q.length?' y terminaste con '+left+' s de sobra':''}.`,review:missed.length?`<div class="rl-rev"><b>Para repasar:</b><ul>${missed.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''}); }
    function show(){
      if(i>=q.length||left<=0) return finish();
      const it=q[i], opts=shuffle(it.o.map((t,k)=>({t,k})));
      $('.rl-q',F.st).innerHTML=`<p class="ar-count">Pregunta ${i+1} de ${q.length}</p><div class="ar-card"><p class="ar-say">${it.q}</p></div><div class="opts">${opts.map(o=>`<button class="opt" data-k="${o.k}" type="button">${o.t}</button>`).join('')}</div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.opt',F.st).forEach(b=>b.addEventListener('click',()=>{
        if(busy) return; busy=true;
        const ok=+b.dataset.k===it.a;
        $$('.opt',F.st).forEach(x=>{x.disabled=true; if(+x.dataset.k===it.a) x.classList.add('right')});
        if(ok){ good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); left+=bonus; sfx.ok(); paint(); setTimeout(()=>{busy=false;i++;show()},650); }
        else{ b.classList.add('wrong'); F.miss(); left-=penalty; sfx.bad(); paint(); missed.push(`${it.q} <b>${it.o[it.a]}</b>. ${it.why||''}`);
          $('.ar-fb',F.st).innerHTML=fbHTML(false,it.why||'')+'<button class="btn dark sm nx" type="button">Continuar</button>';
          $('.nx',F.st).addEventListener('click',()=>{busy=false;i++;show()}); $('.nx',F.st).focus({preventScroll:true}); }
      }));
    }
    paint(); show();
  }
  intro();
}

/* ---------------- ESCAPE ROOM ---------------- */
const DOOR = open=>`<svg viewBox="0 0 90 120" role="img" aria-label="${open?'Puerta abierta':'Puerta cerrada'}"><rect x="6" y="6" width="78" height="112" rx="6" fill="#d9dde5" stroke="#2e3340" stroke-width="4"/>${open?'<path d="M14 14 L58 22 V108 L14 112 Z" fill="#2e3340"/><circle cx="52" cy="66" r="3" fill="#e07a2c"/><path d="M60 24 H78 V106 H60 Z" fill="#fff6ec"/>':'<rect x="16" y="16" width="58" height="92" rx="4" fill="#2e3340"/><rect x="34" y="58" width="22" height="22" rx="4" fill="#e07a2c"/><path d="M38 58 v-7 a7 7 0 0 1 14 0 v7" fill="none" stroke="#e07a2c" stroke-width="4"/><circle cx="45" cy="69" r="3" fill="#2e3340"/>'}</svg>`;
const normTxt = s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ]+/g,' ').trim();
function escapeRoom(el,g){
  function intro(){
    el.innerHTML=`<div class="esc-intro"><div class="esc-door">${DOOR(false)}</div><div><h4>${g.title}</h4><p>${g.story}</p><p><b>Cómo se juega:</b> hay ${g.rooms.length} salas. Resuelve el acertijo de cada una para abrir la puerta. Puedes pedir una pista, pero te cuesta puntos.</p><button class="btn dark" type="button">Entrar a la primera sala</button></div></div>`;
    $('.btn',el).addEventListener('click',start);
  }
  function start(){
    const F=arFrame(el,{}), R=g.rooms; let i=0, tries=0, hints=0, pts=0, sec=0;
    const tm=setInterval(()=>{ if(!el.isConnected){clearInterval(tm);return} sec++; const t=$('.esc-time',F.st); if(t) t.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); },1000);
    function room(){
      if(i>=R.length){ clearInterval(tm); return end(); }
      const r=R[i]; let fails=0, usedHint=false;
      F.st.innerHTML=`<p class="ar-count">Sala ${i+1} de ${R.length} · <span class="esc-time">${Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}</span></p>
        <div class="esc-room"><div class="esc-door" id="ed">${DOOR(false)}</div><div class="esc-scene"><h4>${r.name}</h4><p>${r.scene}</p>${r.clue?`<p class="esc-clue"><b>Objeto en la sala:</b> ${r.clue}</p>`:''}</div></div>
        <div class="ar-card"><p class="ar-say">${r.q}</p>${r.o?`<div class="opts">${shuffle(r.o.map((t,k)=>({t,k}))).map(o=>`<button class="opt" data-k="${o.k}" type="button">${o.t}</button>`).join('')}</div>`:`<form class="esc-form"><input type="text" autocomplete="off" aria-label="Tu respuesta" placeholder="Escribe tu respuesta"><button class="btn dark sm" type="submit">Probar</button></form>`}</div>
        <div class="ar-fb" aria-live="polite"></div><div class="esc-foot">${r.hint?'<button class="btn line sm hb" type="button">Pedir pista (-15 puntos)</button>':''}</div>`;
      const open=why=>{ $('#ed',F.st).innerHTML=DOOR(true); sfx.ok(); const got=Math.max(20,100-fails*20-(usedHint?15:0)); pts+=got; F.add(got);
        $('.ar-fb',F.st).innerHTML=fbHTML(true,(why||r.why||'')+' <b>La puerta se abre.</b>')+`<button class="btn dark sm nx" type="button">${i+1<R.length?'Pasar a la siguiente sala':'Salir'}</button>`;
        $$('.opt,.esc-form input,.esc-form button',F.st).forEach(x=>x.disabled=true); $('.nx',F.st).addEventListener('click',()=>{i++;room()}); $('.nx',F.st).focus({preventScroll:true}); };
      const wrong=()=>{ fails++; tries++; sfx.bad(); $('.ar-fb',F.st).innerHTML=`<div class="ar-banner bad"><b>La cerradura no cede.</b> Esa no es la respuesta. ${fails>=2&&r.hint&&!usedHint?'Quizá te convenga pedir una pista.':'Relee la escena y el objeto de la sala.'}</div>`; };
      $$('.opt',F.st).forEach(b=>b.addEventListener('click',()=>{ if(+b.dataset.k===r.a) open(); else{ b.classList.add('wrong'); b.disabled=true; wrong(); } }));
      const fm=$('.esc-form',F.st); if(fm) fm.addEventListener('submit',e=>{ e.preventDefault(); const v=normTxt($('input',fm).value); if(!v) return; const ok=(r.answers||[]).some(a=>normTxt(a)===v); if(ok) open(); else wrong(); });
      const hb=$('.hb',F.st); if(hb) hb.addEventListener('click',()=>{ if(!usedHint){ usedHint=true; hints++; } $('.ar-fb',F.st).innerHTML=`<div class="ar-banner"><b>Pista.</b> ${r.hint}</div>`; });
    }
    function end(){
      const total=R.length*100, pct=Math.round(pts/total*100);
      arEnd(F,{score:pts,total,retry:intro,msg:`¡Escapaste! Tiempo: ${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')} · intentos fallidos: ${tries} · pistas: ${hints}. ${g.finale||''}`});
    }
    room();
  }
  intro();
}

/* ============================================================
   EXPLORA: un simulador distinto para cada semana, dentro del
   CONTENIDO (se inserta dentro de app.js). La clave es el id de
   la semana, por ejemplo 'u1-semana-7'.
   Cada uno: { t:'título', i:'instrucción', m:function(el){...} }
   ============================================================ */
const wEsc = s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const wIcon = n=>`<svg class="wic" viewBox="0 0 100 100" aria-hidden="true">${ART.ICON[n]||''}</svg>`;
const wChips = (g,items,on)=>`<div class="wchips" data-g="${g}">${items.map((t,i)=>`<button type="button" class="wchip${i===on?' on':''}" data-v="${i}">${t}</button>`).join('')}</div>`;
function wOn(el,g,fn){
  const bs=$$(`[data-g="${g}"] .wchip`,el);
  bs.forEach(b=>b.addEventListener('click',()=>{bs.forEach(x=>x.classList.remove('on'));b.classList.add('on');fn(+b.dataset.v)}));
}
const wBar = (l,v,max,txt)=>`<div class="wbar"><span>${l}</span><i><b style="width:${Math.max(0,Math.min(100,v/max*100))}%"></b></i><em>${txt===undefined?v+'/'+max:txt}</em></div>`;
const wSel = (k,l,opts,def)=>`<label class="wl">${l}<select data-k="${k}">${opts.map((o,i)=>`<option value="${i}"${i===(def||0)?' selected':''}>${o}</option>`).join('')}</select></label>`;
const wRange = (k,l,min,max,val,step)=>`<label class="wl">${l}: <output data-o="${k}">${val}</output><input type="range" data-k="${k}" min="${min}" max="${max}" value="${val}" step="${step||1}"></label>`;
const wText = (k,l,val,ph)=>`<label class="wl">${l}<input type="text" data-k="${k}" value="${wEsc(val||'')}" placeholder="${wEsc(ph||'')}"></label>`;
const wGet = (el,k)=>$(`[data-k="${k}"]`,el);
function wInput(el,fn){
  $$('input,select,textarea',el).forEach(x=>x.addEventListener('input',()=>{const o=$(`[data-o="${x.dataset.k}"]`,el); if(o) o.textContent=x.value; fn()}));
  fn();
}
/* Escena reutilizable para planos, proporciones y guion gráfico */
const wScene = vb=>`<svg viewBox="${vb||'0 0 800 600'}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Estudiante junto a su robot en el patio del liceo">
<rect x="-200" y="-100" width="1200" height="800" fill="#fff3e8"/><rect x="-200" y="470" width="1200" height="260" fill="#d9dce3"/>
<rect x="60" y="150" width="190" height="320" fill="#565d6e"/><g fill="#fff">${[0,1,2].map(r=>[0,1,2].map(c=>`<rect x="${82+c*55}" y="${175+r*80}" width="32" height="44" rx="3"/>`).join('')).join('')}</g>
<circle cx="680" cy="110" r="46" fill="#f2a65a"/><rect x="640" y="340" width="14" height="140" fill="#2e3340"/><circle cx="647" cy="320" r="56" fill="#8a93a8"/>
<g stroke="#2e3340" stroke-width="3">
<path d="M382 372h36l10 148h-22l-6-100-6 100h-22z" fill="#2e3340"/>
<path d="M368 262q32-22 64 0l8 112h-80z" fill="#e07a2c"/>
<path d="M370 268l-26 86M430 268l30 72" fill="none" stroke="#e07a2c" stroke-width="15" stroke-linecap="round"/>
<circle cx="400" cy="215" r="31" fill="#f6c9a0"/></g>
<path d="M369 213q2-36 33-34t29 34q-12-20-30-18t-32 18z" fill="#2e3340"/>
<g fill="#2e3340"><circle cx="390" cy="212" r="3.4"/><circle cx="411" cy="212" r="3.4"/></g><path d="M389 228q11 9 22 0" fill="none" stroke="#2e3340" stroke-width="2.5"/>
<g stroke="#2e3340" stroke-width="4"><rect x="470" y="400" width="86" height="74" rx="14" fill="#fff"/><rect x="486" y="368" width="54" height="34" rx="10" fill="#e07a2c"/><circle cx="492" cy="486" r="16" fill="#2e3340"/><circle cx="536" cy="486" r="16" fill="#2e3340"/></g>
<g fill="#2e3340"><circle cx="502" cy="385" r="5"/><circle cx="524" cy="385" r="5"/></g></svg>`;
const wShots = [
 ['Plano general','0 0 800 600','Muestra el lugar completo y ubica a la persona dentro de él.','Para abrir un video y responder «¿dónde estamos?».'],
 ['Plano entero','187 163 426 380','La persona se ve de la cabeza a los pies.','Para mostrar acciones con todo el cuerpo.'],
 ['Plano americano','214 170 373 280','Corta aproximadamente a la altura de las rodillas.','Para mostrar lo que las manos hacen sin perder la postura.'],
 ['Plano medio','260 168 280 210','Corta a la cintura.','Es el plano típico de una entrevista o un presentador.'],
 ['Primer plano','336 172 128 96','Cabeza y hombros.','Para transmitir emoción.'],
 ['Plano detalle','379 195 43 32','Un fragmento: ojos, manos, un cable.','Para dirigir la atención a algo pequeño pero importante.']
];

const WIDGETS = {

/* ===== UNIDAD 1 ===== */
'u1-semana-1':{t:'Elige el equipo para cada tarea',i:'Escoge una tarea del medio escolar y compara cómo responde cada equipo.',m(el){
  const tasks=[['Escribir un reportaje largo',[5,1,1,3],'La computadora: el teclado físico y la pantalla grande permiten escribir y corregir con comodidad.'],
   ['Grabar una entrevista en el patio',[1,4,5,2],'El celular o la tableta: tienen cámara y micrófono y se llevan a cualquier lugar.'],
   ['Editar un video de 5 minutos',[3,1,1,5],'La computadora: la edición pide procesador, memoria, almacenamiento y precisión con el ratón.'],
   ['Publicar un aviso urgente',[2,2,5,1],'El celular: es lo que siempre llevas y publica en segundos.']];
  const dev=[['Computadora','laptop',[5,2,2,5]],['Tableta','tablet',[3,4,4,3]],['Celular','phone',[2,5,5,2]]];
  const names=['Escritura','Cámara a la mano','Portabilidad','Potencia para editar'];
  let t=0;
  el.innerHTML=wChips('t',tasks.map(x=>x[0]),0)+'<div class="wcols3"></div><p class="wres" aria-live="polite"></p>';
  function draw(){
    const need=tasks[t][1], score=dev.map(d=>d[2].reduce((a,v,k)=>a+v*need[k],0)), best=score.indexOf(Math.max(...score));
    $('.wcols3',el).innerHTML=dev.map((d,i)=>`<div class="wbox${i===best?' best':''}">${wIcon(d[1])}<b>${d[0]}</b>${names.map((n,k)=>wBar(n,d[2][k],5)).join('')}</div>`).join('');
    $('.wres',el).innerHTML='<b>Recomendación:</b> '+tasks[t][2];
  }
  wOn(el,'t',v=>{t=v;draw()}); draw();
}},

'u1-semana-2':{t:'Buscador de herramientas',i:'Filtra por tipo de contenido y licencia. Toca el nombre para visitar el sitio oficial.',m(el){
  const S=[['GIMP','Imagen','Libre','Gratis','Instalado','https://www.gimp.org/'],['Inkscape','Imagen','Libre','Gratis','Instalado','https://inkscape.org/es/'],['Canva','Imagen','Propietario','Gratis con opciones de pago','En la nube','https://www.canva.com/'],['Adobe Photoshop','Imagen','Propietario','De pago','Instalado','https://www.adobe.com/products/photoshop.html'],
   ['Audacity','Audio','Libre','Gratis','Instalado','https://www.audacityteam.org/'],['BandLab','Audio','Propietario','Gratis','En la nube','https://www.bandlab.com/'],
   ['Shotcut','Video','Libre','Gratis','Instalado','https://shotcut.org/'],['Kdenlive','Video','Libre','Gratis','Instalado','https://kdenlive.org/es/'],['CapCut','Video','Propietario','Gratis con opciones de pago','Instalado o en la nube','https://www.capcut.com/'],
   ['LibreOffice Writer','Texto','Libre','Gratis','Instalado','https://es.libreoffice.org/'],['Google Docs','Texto','Propietario','Gratis','En la nube','https://workspace.google.com/products/docs/'],
   ['WordPress (wordpress.org)','Web','Libre','Gratis','Instalado en un servidor','https://es.wordpress.org/'],['Google Sites','Web','Propietario','Gratis','En la nube','https://workspace.google.com/products/sites/'],
   ['Blender','3D','Libre','Gratis','Instalado','https://www.blender.org/'],['Tinkercad','3D','Propietario','Gratis','En la nube','https://www.tinkercad.com/']];
  const types=['Todos','Texto','Imagen','Audio','Video','Web','3D'], lic=['Cualquier licencia','Libre','Propietario'];
  let a=0,b=0;
  el.innerHTML=wChips('a',types,0)+wChips('b',lic,0)+'<p class="wres" aria-live="polite"></p><div class="wtable"></div>';
  function draw(){
    const r=S.filter(x=>(!a||x[1]===types[a])&&(!b||x[2]===lic[b]));
    $('.wres',el).innerHTML=`<b>${r.length}</b> herramienta${r.length===1?'':'s'}`;
    /* ordenada por tipo (mismo orden que los botones); dentro de cada tipo, primero las libres y luego alfabético */
    const fila=x=>`<tr><td><a href="${x[5]}" target="_blank" rel="noopener">${x[0]}</a></td><td data-h="Licencia"><span class="wtag${x[2]==='Libre'?' on':''}">${x[2]}</span></td><td data-h="Costo">${x[3]}</td><td data-h="Dónde funciona">${x[4]}</td></tr>`;
    const grupos=types.slice(1).map(t=>{
      const g=r.filter(x=>x[1]===t).sort((p,q)=>(p[2]!=='Libre')-(q[2]!=='Libre')||p[0].localeCompare(q[0],'es'));
      return g.length?`<tbody><tr class="wt-grp"><th colspan="4" scope="rowgroup">${t}</th></tr>${g.map(fila).join('')}</tbody>`:'';
    }).join('');
    $('.wtable',el).innerHTML=`<table class="wt"><colgroup><col style="width:31%"><col style="width:21%"><col style="width:24%"><col style="width:24%"></colgroup><thead><tr><th scope="col">Herramienta</th><th scope="col">Licencia</th><th scope="col">Costo</th><th scope="col">Dónde funciona</th></tr></thead>${grupos}</table>`;
  }
  wOn(el,'a',v=>{a=v;draw()}); wOn(el,'b',v=>{b=v;draw()}); draw();
}},

'u1-semana-3':{t:'Medidor de contraste (accesibilidad)',i:'Cambia los colores del texto y del fondo. La norma WCAG pide al menos 4.5:1 en texto normal.',m(el){
  const pre=[['Gris oscuro sobre blanco','#2e3340','#ffffff'],['Blanco sobre naranja','#ffffff','#e07a2c'],['Gris claro sobre blanco','#b5b9c4','#ffffff'],['Negro sobre naranja','#111111','#e07a2c']];
  el.innerHTML=wChips('p',pre.map(x=>x[0]),0)+`<div class="wcols"><div><label class="wl">Color del texto<input type="color" data-k="fg" value="#2e3340"></label><label class="wl">Color del fondo<input type="color" data-k="bg" value="#ffffff"></label><div class="wbig"></div><ul class="wchk"></ul></div><div class="wsample"><b>Feria de robótica 2027</b><p>Este párrafo representa el texto normal de tu publicación. ¿Se lee sin esfuerzo?</p></div></div>`;
  const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]};
  function draw(){
    const f=wGet(el,'fg').value,g=wGet(el,'bg').value,a=lum(f),b=lum(g),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const s=$('.wsample',el); s.style.color=f; s.style.background=g;
    $('.wbig',el).textContent=r.toFixed(2)+' : 1';
    $('.wchk',el).innerHTML=[['Texto normal (AA, 4.5:1)',4.5],['Texto grande (AA, 3:1)',3],['Nivel alto (AAA, 7:1)',7]].map(x=>`<li class="${r>=x[1]?'ok':'no'}">${r>=x[1]?'Cumple':'No cumple'} · ${x[0]}</li>`).join('');
  }
  wOn(el,'p',v=>{wGet(el,'fg').value=pre[v][1];wGet(el,'bg').value=pre[v][2];draw()});
  wInput(el,draw);
}},

'u1-semana-4':{t:'Analizador de escritura para la Web',i:'Edita el titular y el texto. Los indicadores cambian mientras escribes.',m(el){
  el.innerHTML=`${wText('h','Titular','Estudiantes del liceo presentan robots que clasifican basura')}<label class="wl">Texto<textarea data-k="t" rows="7">El jueves por la tarde, después de varias semanas de preparación en las que participaron muchos estudiantes de quinto bachillerato junto con sus catedráticos, se presentaron en el salón de actos los proyectos de robótica desarrollados durante el año y un jurado anunció los tres equipos ganadores.

Los robots clasifican basura.</textarea></label><div class="wstats"></div><ul class="wchk"></ul>`;
  function draw(){
    const t=wGet(el,'t').value.trim(), h=wGet(el,'h').value.trim();
    const words=t?t.split(/\s+/).length:0, sent=t.split(/[.!?]+(\s|$)/).filter(x=>x&&x.trim()).length, par=t.split(/\n\s*\n/).filter(x=>x.trim());
    const avg=sent?Math.round(words/sent):0, long=Math.max(0,...par.map(p=>p.split(/\s+/).length));
    const stat=(n,l)=>`<div><b>${n}</b>${l}</div>`;
    $('.wstats',el).innerHTML=stat(words,'palabras')+stat(avg,'palabras por oración')+stat(par.length,'párrafos')+stat(h.length,'caracteres en el titular');
    const c=[[h.length>0&&h.length<=70,'El titular tiene 70 caracteres o menos'],[avg>0&&avg<=20,'Las oraciones promedian 20 palabras o menos'],[long>0&&long<=40,'Ningún párrafo pasa de 40 palabras'],[/(^|\n)\s*[-•*]/.test(t),'Usa al menos una lista (empieza la línea con un guion)']];
    $('.wchk',el).innerHTML=c.map(x=>`<li class="${x[0]?'ok':'no'}">${x[0]?'Listo':'Pendiente'} · ${x[1]}</li>`).join('');
  }
  wInput(el,draw);
}},

'u1-semana-5':{t:'Un mismo hecho, cinco géneros',i:'Toca cada género y observa cómo cambia el texto sobre la misma feria de robótica (ejemplo inventado).',m(el){
  const G=[['Noticia','Equipo Cóndor gana la feria de robótica','El equipo Cóndor, de 5to Bachillerato, ganó este jueves la feria de robótica del liceo con un robot que clasifica residuos. Participaron doce equipos.',['Responde qué, quién y cuándo en la primera oración','No incluye opinión'],'Informar'],
   ['Crónica','La tarde en que el robot dudó','A las dos, el salón olía a cinta aislante. El robot del equipo Cóndor se detuvo frente a una botella; nadie respiró. Cinco segundos después la empujó al contenedor correcto y estalló el aplauso.',['Orden en el tiempo','Ambiente y detalles que se pueden ver y oír'],'Narrar'],
   ['Entrevista','«Falló veinte veces antes de funcionar»','—¿Qué fue lo más difícil?\n—Que el sensor confundía el plástico claro con la luz del salón.\n—¿Cómo lo resolvieron?\n—Le pusimos una cubierta y volvimos a calibrar.',['Preguntas abiertas y respuestas textuales','La voz principal es la persona entrevistada'],'Dar voz'],
   ['Editorial','La robótica merece un horario propio','La feria demostró que el talento existe. Lo que falta es tiempo: proponemos dos horas semanales de taller, porque un proyecto serio no cabe en los recreos.',['Opinión del medio con argumentos','Cierra con una propuesta'],'Opinar'],
   ['Reportaje','¿A dónde va la basura del liceo?','Cada día los salones llenan bolsas que casi nadie separa. Para entender por qué, este reportaje entrevistó a personal de limpieza, revisó cuántas bolsas salen por semana y siguió a un equipo que intenta resolverlo con un robot.',['Investiga causas y contexto','Combina datos, testimonios y observación'],'Explicar a fondo']];
  el.innerHTML=wChips('g',G.map(x=>x[0]),0)+'<div class="wcols"><article class="warticle"></article><div class="wside"></div></div>';
  function draw(i){const x=G[i];$('.warticle',el).innerHTML=`<span class="wtag on">${x[0]}</span><h5>${x[1]}</h5><p>${x[2].replace(/\n/g,'<br>')}</p>`;$('.wside',el).innerHTML=`<p class="wbig sm">${x[4]}</p><p><b>Cómo lo reconoces:</b></p><ul>${x[3].map(y=>`<li>${y}</li>`).join('')}</ul>`}
  wOn(el,'g',draw); draw(0);
}},

'u1-semana-6':{t:'Elige tu licencia Creative Commons',i:'Responde dos preguntas y completa los datos para obtener la atribución lista para copiar.',m(el){
  el.innerHTML=`<div class="wcols"><div><p class="wq">¿Permites que usen tu obra con fines comerciales?</p>${wChips('c',['Sí','No'],0)}<p class="wq">¿Permites que la adapten o modifiquen?</p>${wChips('m',['Sí','Sí, si comparten igual','No'],0)}${wText('ti','Título de la obra','Robot clasificador')}${wText('au','Autoría','Equipo Cóndor')}${wText('ur','Dónde está publicada','sites.google.com/vocestec')}</div><div class="wbox center"><div class="wbadge"></div><p class="wres"></p><pre class="wcode"></pre></div></div>`;
  let c=0,m=0;
  function draw(){
    const code='CC BY'+(c?'-NC':'')+(m===1?'-SA':m===2?'-ND':'');
    const path='by'+(c?'-nc':'')+(m===1?'-sa':m===2?'-nd':'');
    $('.wbadge',el).textContent=code+' 4.0';
    $('.wres',el).innerHTML=`Otras personas pueden compartirla dando crédito; ${c?'<b>no</b> pueden usarla para vender':'<b>sí</b> pueden usarla comercialmente'}; ${m===2?'<b>no</b> pueden publicar versiones modificadas':m===1?'pueden adaptarla si publican el resultado <b>con la misma licencia</b>':'pueden adaptarla'}.`;
    $('.wcode',el).textContent=`«${wGet(el,'ti').value}» de ${wGet(el,'au').value}, disponible en ${wGet(el,'ur').value}, con licencia ${code} 4.0 (creativecommons.org/licenses/${path}/4.0/).`;
  }
  wOn(el,'c',v=>{c=v;draw()}); wOn(el,'m',v=>{m=v;draw()}); wInput(el,draw);
}},

'u1-semana-7':{t:'Así se verá tu página en el buscador',i:'Escribe el título y la descripción. Google puede recortarlos o cambiarlos; por eso conviene que sean claros y breves.',m(el){
  el.innerHTML=`${wText('t','Título de la página','Feria de robótica 2027 | Voces TEC')}<label class="wl">Descripción<textarea data-k="d" rows="3">Conoce los robots que clasifican residuos, creados por estudiantes de 5to Bachillerato: fotos, video y entrevistas de la feria.</textarea></label>${wText('s','Dirección (slug)','feria-de-robotica-2027')}<div class="wserp"><div class="u"></div><div class="t"></div><div class="d"></div></div><ul class="wchk"></ul>`;
  const cut=(s,n)=>s.length>n?s.slice(0,n).trim()+'…':s;
  function draw(){
    const t=wGet(el,'t').value,d=wGet(el,'d').value,s=wGet(el,'s').value;
    $('.wserp .u',el).textContent='vocestec.edu.gt › '+s; $('.wserp .t',el).textContent=cut(t,60)||'(sin título)'; $('.wserp .d',el).textContent=cut(d,155)||'(sin descripción)';
    const c=[[t.length>=20&&t.length<=60,`Título entre 20 y 60 caracteres (tienes ${t.length})`],[d.length>=70&&d.length<=155,`Descripción entre 70 y 155 caracteres (tienes ${d.length})`],[/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s),'Dirección en minúsculas, sin tildes ni espacios, separada con guiones']];
    $('.wchk',el).innerHTML=c.map(x=>`<li class="${x[0]?'ok':'no'}">${x[0]?'Listo':'Revisa'} · ${x[1]}</li>`).join('');
  }
  wInput(el,draw);
}},

'u1-semana-8':{t:'El viaje de una consulta DNS',i:'Escribe un dominio y avanza paso a paso. La dirección IP que verás es de ejemplo.',m(el){
  el.innerHTML=`<div class="wrow">${wText('d','Dominio','www.vocestec.edu.gt')}<button type="button" class="btn dark go">Siguiente paso</button></div><div class="wurl"></div><ol class="wsteps"></ol>`;
  let step=0;
  function parts(){return (wGet(el,'d').value.trim().replace(/^https?:\/\//,'').split('/')[0]||'www.ejemplo.gt').toLowerCase()}
  function draw(){
    const d=parts(), p=d.split('.'), tld='.'+p[p.length-1];
    $('.wurl',el).innerHTML=p.map((x,i)=>`<span class="${i===p.length-1?'tld':''}"><b>${wEsc(x)}</b><small>${i===p.length-1?'extensión (TLD)':i===0&&x==='www'?'subdominio':'nombre'}</small></span>`).join('<em>.</em>');
    const S=[['Tu navegador',`Revisa si ya recuerda la dirección de ${wEsc(d)}.`],['Resolutor DNS',`Normalmente es del proveedor de internet. Se encarga de averiguarla.`],['Servidor raíz',`Indica quién administra la extensión ${wEsc(tld)}.`],['Servidor de la extensión',`Indica cuál es el servidor autoritativo del dominio.`],['Servidor autoritativo',`Responde con la dirección IP: 203.0.113.10`],['Servidor web',`El navegador se conecta a esa IP por HTTPS y recibe la página.`]];
    $('.wsteps',el).innerHTML=S.map((s,i)=>`<li class="${i<step?'done':''}${i===step-1?' now':''}"><b>${s[0]}</b><span>${i<step?s[1]:''}</span></li>`).join('');
    $('.go',el).textContent=step>=S.length?'Reiniciar':'Siguiente paso';
  }
  $('.go',el).addEventListener('click',()=>{step=step>=6?0:step+1;sfx.tap();draw()});
  wGet(el,'d').addEventListener('input',()=>{step=0;draw()}); draw();
}},

'u1-semana-9':{t:'Constructor de instrucciones para IA',i:'Activa las partes de una buena instrucción (prompt) y mira cómo mejora. Después declara el uso que hiciste.',m(el){
  const P=[['Rol','Actúa como editora de un medio escolar.'],['Tarea','Propón tres titulares para una noticia sobre la feria de robótica.'],['Contexto','La ganó el equipo Cóndor con un robot que clasifica residuos.'],['Público','Los lectores son estudiantes y familias.'],['Formato','Entrega una lista, cada titular con 70 caracteres como máximo.'],['Límites','No inventes cifras ni citas; si falta un dato, pregúntalo.']];
  const on=[false,true,false,false,false,false];
  el.innerHTML=`<div class="wchips">${P.map((p,i)=>`<button type="button" class="wchip${on[i]?' on':''}" data-i="${i}">${p[0]}</button>`).join('')}</div><pre class="wcode p"></pre><div class="wmeter"></div><p class="wq">Declaración de uso</p><div class="wrow">${wSel('u','Para qué la usaste',['proponer ideas de titulares','corregir ortografía','explicar un concepto','crear una imagen'])}${wSel('v','Qué revisaste',['los datos contra fuentes del liceo','cada cambio antes de aceptarlo','la explicación en un sitio oficial','que no imite a una persona real'])}</div><pre class="wcode s"></pre>`;
  function draw(){
    const t=P.filter((p,i)=>on[i]).map(p=>p[1]);
    $('.wcode.p',el).textContent=t.join(' ')||'(instrucción vacía)';
    $('.wmeter',el).innerHTML=wBar('Claridad de la instrucción',t.length,6);
    const u=wGet(el,'u'),v=wGet(el,'v');
    $('.wcode.s',el).textContent=`Declaración: usé una herramienta de IA para ${u.options[u.selectedIndex].text}. Revisé ${v.options[v.selectedIndex].text}. El contenido final es responsabilidad del equipo.`;
  }
  $$('.wchip',el).forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.i;on[i]=!on[i];b.classList.toggle('on',on[i]);draw()}));
  wInput(el,draw);
}},

'u1-semana-10':{t:'Antesala de publicación',i:'Marca lo que ya revisaste, elige quién puede ver la página y presiona Publicar.',m(el){
  const C=['Ortografía y datos verificados','Imágenes con texto alternativo','Créditos y licencias visibles','Enlaces probados','Permisos de las personas que aparecen','Revisado en celular y computadora'];
  const A=[['Restringido','Solo las personas que agregues pueden abrirla. Útil mientras se corrige.'],['Cualquiera del centro','Solo cuentas de tu institución, si el dominio lo permite.'],['Público','Cualquier persona en internet puede verla: revisa datos personales.']];
  let a=0;
  el.innerHTML=`<div class="wcols"><div class="wchecks">${C.map(c=>`<label><input type="checkbox"> ${c}</label>`).join('')}</div><div><p class="wq">¿Quién podrá verla?</p>${wChips('a',A.map(x=>x[0]),0)}<p class="wa"></p><div class="wmeter"></div><button type="button" class="btn pub">Publicar</button><p class="wres" aria-live="polite"></p></div></div>`;
  const n=()=>$$('.wchecks input',el).filter(x=>x.checked).length;
  function draw(){$('.wa',el).textContent=A[a][1];$('.wmeter',el).innerHTML=wBar('Revisión',n(),C.length);$('.wres',el).textContent=''}
  $$('.wchecks input',el).forEach(x=>x.addEventListener('change',draw)); wOn(el,'a',v=>{a=v;draw()});
  $('.pub',el).addEventListener('click',()=>{
    const f=C.length-n();
    if(f){sfx.bad();$('.wres',el).innerHTML=`<b>Todavía no.</b> Te faltan ${f} revisiones.`}
    else{sfx.win();confetti(el);$('.wres',el).innerHTML=`<b>Publicado (simulación).</b> Visibilidad: ${A[a][0].toLowerCase()}.`}
  });
  draw();
}},

/* ===== UNIDAD 2 ===== */
'u2-semana-1':{t:'Cámara virtual: planos y regla de tercios',i:'Cambia de plano y activa la cuadrícula para ver dónde colocar lo importante.',m(el){
  el.innerHTML=wChips('s',wShots.map(x=>x[0]),0)+`<div class="wstage">${wScene()}<div class="wthirds" hidden></div></div><div class="wrow"><label class="wsw"><input type="checkbox" class="th"> Regla de tercios</label></div><p class="wres" aria-live="polite"></p>`;
  function draw(i){const s=wShots[i];$('.wstage svg',el).setAttribute('viewBox',s[1]);$('.wres',el).innerHTML=`<b>${s[0]}.</b> ${s[2]} <br><b>Úsalo:</b> ${s[3]}`}
  wOn(el,'s',draw); $('.th',el).addEventListener('change',e=>$('.wthirds',el).hidden=!e.target.checked); draw(0);
}},

'u2-semana-2':{t:'Arma tu guion gráfico (storyboard)',i:'Agrega escenas con su plano, acción y duración. Meta: un video de 60 segundos.',m(el){
  let list=[[0,'Se ve el patio y llega el equipo',6],[3,'La capitana presenta el robot',12]];
  el.innerHTML=`<div class="wrow">${wSel('p','Plano',wShots.map(x=>x[0]))}${wText('a','Acción','','Ej.: manos conectando un sensor')}${wRange('s','Segundos',2,20,8)}<button type="button" class="btn dark add">Agregar escena</button></div><div class="wboard"></div><div class="wmeter"></div>`;
  function draw(){
    $('.wboard',el).innerHTML=list.map((x,i)=>`<figure>${wScene(wShots[x[0]][1])}<figcaption><b>${i+1}. ${wShots[x[0]][0]} · ${x[2]} s</b><br>${wEsc(x[1])}</figcaption><button type="button" data-i="${i}">Quitar</button></figure>`).join('');
    $$('.wboard button',el).forEach(b=>b.addEventListener('click',()=>{list.splice(+b.dataset.i,1);draw()}));
    const t=list.reduce((a,x)=>a+x[2],0);
    $('.wmeter',el).innerHTML=wBar(t>60?'Te pasaste del tiempo':'Duración total',t,60,t+' de 60 s');
  }
  $('.add',el).addEventListener('click',()=>{list.push([+wGet(el,'p').value,wGet(el,'a').value||'(sin descripción)',+wGet(el,'s').value]);wGet(el,'a').value='';sfx.tap();draw()});
  wInput(el,()=>{}); draw();
}},

'u2-semana-3':{t:'Mesa de edición',i:'Recorta cada clip y ajusta la música. La voz siempre debe entenderse.',m(el){
  const C=[['Apertura',12,'#e07a2c'],['Entrevista',45,'#2e3340'],['Tomas de apoyo',20,'#8a93a8'],['Cierre',10,'#f2a65a']];
  el.innerHTML=`<div class="wtl"></div><div class="wgrid2">${C.map((c,i)=>wRange('c'+i,c[0]+' (s)',0,c[1],c[1])).join('')}${wRange('m','Volumen de la música (%)',0,100,70,5)}<label class="wsw"><input type="checkbox" data-k="sub"> Agregar subtítulos</label></div><ul class="wchk"></ul>`;
  function draw(){
    const v=C.map((c,i)=>+wGet(el,'c'+i).value), t=v.reduce((a,b)=>a+b,0), m=+wGet(el,'m').value, sub=wGet(el,'sub').checked;
    $('.wtl',el).innerHTML=`<div class="v">${C.map((c,i)=>v[i]?`<span style="flex:${v[i]};background:${c[2]}">${c[0]}<small>${v[i]} s</small></span>`:'').join('')}</div><div class="a" style="height:${6+m/4}px">Música ${m}%</div>${sub?'<div class="s">Subtítulos activados</div>':''}<p>Duración total: <b>${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}</b></p>`;
    const k=[[t<=60&&t>0,'El video dura un minuto o menos'],[m<=30,'La música queda por debajo de la voz (30% o menos)'],[v[0]<=5,'La apertura engancha en 5 segundos o menos'],[sub,'Tiene subtítulos']];
    $('.wchk',el).innerHTML=k.map(x=>`<li class="${x[0]?'ok':'no'}">${x[0]?'Logrado':'Pendiente'} · ${x[1]}</li>`).join('');
  }
  wInput(el,draw); $('[data-k="sub"]',el).addEventListener('change',draw);
}},

'u2-semana-4':{t:'Estudio de stop motion',i:'Avanza foto por foto o reproduce. Cambia los fotogramas por segundo (fps) y activa el papel cebolla.',m(el){
  const P=[[40,50],[75,72],[110,118],[145,170],[180,128],[215,92],[250,78],[285,96],[320,132],[355,170],[390,140],[425,122]];
  el.innerHTML=`<div class="wstage flat"><svg viewBox="0 0 470 210" role="img" aria-label="Pelota que rebota cuadro por cuadro"></svg></div><div class="wrow"><button type="button" class="btn line prev">Foto anterior</button><button type="button" class="btn dark play">Reproducir</button><button type="button" class="btn line next">Foto siguiente</button><label class="wsw"><input type="checkbox" class="on"> Papel cebolla</label></div><div class="wgrid2">${wRange('f','Fotogramas por segundo',2,24,8)}${wRange('s','Duración deseada (s)',1,60,10)}</div><p class="wres"></p>`;
  let i=0,timer=null;
  const ball=(p,o)=>`<ellipse cx="${p[0]}" cy="${p[1]}" rx="${p[1]>160?24:20}" ry="${p[1]>160?15:20}" fill="#e07a2c" stroke="#2e3340" stroke-width="3" opacity="${o}"/>`;
  function frame(){const on=$('.on',el).checked;$('svg',el).innerHTML=`<rect x="0" y="188" width="470" height="22" fill="#565d6e"/>${on&&i>1?ball(P[i-2],.15):''}${on&&i>0?ball(P[i-1],.35):''}${ball(P[i],1)}<text x="12" y="24" font-size="15" font-weight="700" fill="#2e3340">Foto ${i+1} de ${P.length}</text>`}
  const stop=()=>{clearInterval(timer);timer=null;$('.play',el).textContent='Reproducir'};
  const start=()=>{timer=setInterval(()=>{if(!el.isConnected)return stop();i=(i+1)%P.length;frame()},1000/+wGet(el,'f').value);$('.play',el).textContent='Pausar'};
  $('.play',el).addEventListener('click',()=>timer?stop():start());
  $('.next',el).addEventListener('click',()=>{stop();i=(i+1)%P.length;frame()});
  $('.prev',el).addEventListener('click',()=>{stop();i=(i+P.length-1)%P.length;frame()});
  $('.on',el).addEventListener('change',frame);
  wInput(el,()=>{const f=+wGet(el,'f').value,s=+wGet(el,'s').value;$('.wres',el).innerHTML=`A <b>${f} fps</b>, para ${s} segundos necesitas <b>${f*s} fotos</b>.`;if(timer){stop();start()}frame()});
}},

'u2-semana-5':{t:'Proporciones y peso del video',i:'Mira qué se recorta en cada formato y calcula cuánto pesará el archivo.',m(el){
  const R=[['16:9 horizontal',16,9,'YouTube y pantallas'],['9:16 vertical',9,16,'Reels, Shorts y TikTok'],['1:1 cuadrado',1,1,'Publicaciones de redes'],['4:5 retrato',4,5,'Muro de Instagram']];
  const Q=[['720p (≈5 Mbps)',5],['1080p (≈8 Mbps)',8],['4K (≈35 Mbps)',35]];
  el.innerHTML=wChips('r',R.map(x=>x[0]),0)+`<div class="wcols"><div class="wframe">${wScene('0 0 800 600')}</div><div><p class="wa"></p>${wSel('q','Calidad',Q.map(x=>x[0]),1)}${wRange('s','Duración (segundos)',10,600,60,10)}<div class="wbig"></div><p class="wnote">Peso aproximado = Mbps × segundos ÷ 8. Las cifras de bits por segundo son las que YouTube recomienda para subir video a 24–30 fps.</p></div></div>`;
  function ratio(i){const r=R[i],f=$('.wframe',el),w=r[1]/r[2];f.style.aspectRatio=r[1]+'/'+r[2];f.style.maxWidth=w>=1?'100%':(340*w)+'px';const h=500,wd=h*w;$('svg',f).setAttribute('viewBox',w>=1.5?'0 0 800 600':`${425-wd/2} 80 ${wd} ${h}`);$('.wa',el).innerHTML=`<b>${r[0]}:</b> ${r[3]}.`}
  wOn(el,'r',ratio); wInput(el,()=>{const mb=Q[+wGet(el,'q').value][1]*+wGet(el,'s').value/8;$('.wbig',el).textContent=mb>=1000?(mb/1000).toFixed(2)+' GB':Math.round(mb)+' MB'}); ratio(0);
}},

'u2-semana-6':{t:'Prueba un video con rutas',i:'Toma decisiones como espectador. El mapa muestra por dónde has pasado.',m(el){
  const N={a:['Inicio','El robot no avanza el día de la feria. ¿Qué revisas primero?',[['La batería','b'],['El código','c']]],b:['Batería','La batería está al 8 %. ¿Qué haces?',[['Cargarla y volver a probar','f'],['Seguir así','d']]],c:['Código','El programa tiene la velocidad en 0.',[['Corregir y probar','f'],['Borrar todo','d']]],d:['Final: sin robot','No hubo demostración. Moraleja: cambia una cosa y vuelve a probar.',[['Volver al inicio','a']]],f:['Final: ¡avanza!','El robot cruza la pista. Diagnosticar con orden funcionó.',[['Volver al inicio','a']]]};
  let cur='a'; const seen=new Set(['a']);
  el.innerHTML='<div class="wcols"><div class="wplayer"></div><div class="wmap"></div></div>';
  function draw(){
    const n=N[cur];
    $('.wplayer',el).innerHTML=`<div class="scr">${wScene(cur==='a'?'0 0 800 600':cur==='f'?'430 340 200 160':'214 170 373 280')}</div><p><b>${n[0]}.</b> ${n[1]}</p><div class="wrow">${n[2].map(o=>`<button type="button" class="btn dark sm" data-n="${o[1]}">${o[0]}</button>`).join('')}</div>`;
    $('.wmap',el).innerHTML=`<p class="wq">Mapa de rutas</p>${Object.keys(N).map(k=>`<div class="node n-${k}${seen.has(k)?' seen':''}${k===cur?' now':''}">${N[k][0]}</div>`).join('')}<p class="wnote">Has visto ${seen.size} de 5 escenas.</p>`;
    $$('[data-n]',el).forEach(b=>b.addEventListener('click',()=>{cur=b.dataset.n;seen.add(cur);sfx.tap();draw()}));
  }
  draw();
}},

'u2-semana-7':{t:'Editor 3D',i:'Clic derecho y arrastra para girar la vista. Clic izquierdo sobre un punto naranja y arrastra para cambiar el tamaño. En pantalla táctil: un dedo sobre un punto cambia el tamaño; fuera de él, gira.',m(el){
  el.innerHTML=`<div class="ed3d"><canvas class="ed-main" aria-label="Pieza en 3D sobre el plano de trabajo"></canvas>
    <div class="ed-nav"><canvas class="ed-vc" width="104" height="104" aria-label="Cubo de vistas: toca una cara"></canvas></div><div class="ed-zoom"><button type="button" data-z="home" title="Vista inicial">Inicio</button><button type="button" data-z="in" title="Acercar">+</button><button type="button" data-z="out" title="Alejar">−</button></div>
    <div class="ed-msg" hidden></div></div>
    <div class="ed-views">${['Frente','Atrás','Derecha','Izquierda','Arriba','Abajo'].map((n,i)=>`<button type="button" class="wchip" data-view="${i}">${n}</button>`).join('')}</div>
    <div class="ed-dims">${[['w','Ancho X'],['d','Fondo Y'],['h','Alto Z']].map(a=>`<label class="wl">${a[1]} (mm)<input type="number" min="5" max="40" value="20" data-dim="${a[0]}"></label>`).join('')}</div>
    <p class="wres"></p>`;
  const cv=$('.ed-main',el), vc=$('.ed-vc',el), msg=$('.ed-msg',el);
  const g=cv.getContext('2d'), gv=vc.getContext('2d');
  const MIN=5, MAX=40, HOME=[30,26];
  const S={w:20,d:20,h:20};                       // medidas en mm
  let box={x0:-10,x1:10,y0:-10,y1:10,z0:0,z1:20};
  let az=HOME[0], elv=HOME[1], zoom=1, W=0, H=0, k=1, hover=null, drag=null, anim=0;
  const rad=a=>a*Math.PI/180, dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function basis(){                                 // derecha, arriba y dirección de la mirada
    const c=Math.cos(rad(az)), s=Math.sin(rad(az)), ce=Math.cos(rad(elv)), se=Math.sin(rad(elv));
    return {r:[c,s,0], u:[-s*se,c*se,ce], f:[-s*ce,c*ce,-se]};
  }
  const proj=(p,B)=>{const q=[p[0],p[1],p[2]-10]; return [W/2+k*dot(q,B.r), H/2-k*dot(q,B.u)]};
  /* caras: normal, esquinas (índices), derecha y arriba del rótulo */
  const FACES=[
    {n:'Frente',   v:[0,-1,0], c:[0,1,5,4], tr:[1,0,0],  tu:[0,0,1]},
    {n:'Atrás',    v:[0,1,0],  c:[2,3,7,6], tr:[-1,0,0], tu:[0,0,1]},
    {n:'Derecha',  v:[1,0,0],  c:[1,2,6,5], tr:[0,1,0],  tu:[0,0,1]},
    {n:'Izquierda',v:[-1,0,0], c:[3,0,4,7], tr:[0,-1,0], tu:[0,0,1]},
    {n:'Arriba',   v:[0,0,1],  c:[4,5,6,7], tr:[1,0,0],  tu:[0,1,0]},
    {n:'Abajo',    v:[0,0,-1], c:[3,2,1,0], tr:[1,0,0],  tu:[0,-1,0]}];
  const VIEWS=[[0,0],[180,0],[90,0],[-90,0],[0,90],[0,-90]];
  const EDGES=[[0,1,0,5],[1,2,2,5],[2,3,1,5],[3,0,3,5],[4,5,0,4],[5,6,2,4],[6,7,1,4],[7,4,3,4],[0,4,0,3],[1,5,0,2],[2,6,1,2],[3,7,1,3]];
  const corners=b=>[[b.x0,b.y0,b.z0],[b.x1,b.y0,b.z0],[b.x1,b.y1,b.z0],[b.x0,b.y1,b.z0],[b.x0,b.y0,b.z1],[b.x1,b.y0,b.z1],[b.x1,b.y1,b.z1],[b.x0,b.y1,b.z1]];
  const poly=(ctx,pts)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath()};
  const line=(a,b,col,w,dash)=>{g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash||[]);g.stroke();g.setLineDash([])};
  const shade=n=>n[2]===1?'#f2a65a':n[2]===-1?'#b8651f':(Math.abs(n[0])?'#c96d22':'#e07a2c');

  /* un punto de tamaño por cara (menos la de abajo, que apoya en el plano) */
  function handles(B){
    const b=box, mx=(b.x0+b.x1)/2, my=(b.y0+b.y1)/2, mz=(b.z0+b.z1)/2;
    return [['x1',[b.x1,my,mz],[1,0,0],'w'],['x0',[b.x0,my,mz],[-1,0,0],'w'],['y0',[mx,b.y0,mz],[0,-1,0],'d'],['y1',[mx,b.y1,mz],[0,1,0],'d'],['z1',[mx,my,b.z1],[0,0,1],'h']]
      .map(h=>{const axis=[dot(h[2],B.r)*k, -dot(h[2],B.u)*k];
        return {id:h[0],dim:h[3],p:proj(h[1],B),axis,ok:Math.hypot(axis[0],axis[1])>k*.28 && dot(h[2],B.f)<.2}})
      .filter(h=>h.ok);
  }
  function label(p,text,on){
    g.font='700 13px Roboto,Arial,sans-serif';
    const tw=g.measureText(text).width+16;
    const x=Math.max(tw/2+4,Math.min(W-tw/2-4,p[0])), y=Math.max(14,Math.min(H-14,p[1]));
    g.fillStyle=on?'#e07a2c':'#2e3340'; g.beginPath(); g.rect(x-tw/2,y-11,tw,22); g.fill();
    g.fillStyle='#fff'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(text,x,y+1);
  }
  function draw(){
    if(!W) return;
    const B=basis(), P=corners(box).map(c=>proj(c,B));
    g.clearRect(0,0,W,H);
    /* plano de trabajo y ejes */
    for(let i=-40;i<=40;i+=5){const c=i%10?'#e6e8ee':'#c6cad6';
      line(proj([i,-40,0],B),proj([i,40,0],B),c,1); line(proj([-40,i,0],B),proj([40,i,0],B),c,1);}
    [['X',[40,-40,0]],['Y',[-40,40,0]],['Z',[-40,-40,16]]].forEach(a=>{const o=proj([-40,-40,0],B), e=proj(a[1],B); if(Math.hypot(e[0]-o[0],e[1]-o[1])<20) return;   // eje visto de punta: no se rotula
      line(o,e,'#566074',2); g.fillStyle='#566074'; g.font='700 14px Roboto,Arial,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(a[0],e[0],e[1]-9)});
    const vis=FACES.map(f=>dot(f.v,B.f)<-.001);
    /* caras visibles con su nombre */
    FACES.forEach((f,i)=>{ if(!vis[i]) return;
      const pts=f.c.map(n=>P[n]); poly(g,pts); g.fillStyle=shade(f.v); g.globalAlpha=.93; g.fill(); g.globalAlpha=1;
      const c=pts.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]);
      const a=[dot(f.tr,B.r), -dot(f.tr,B.u)], d=[-dot(f.tu,B.r), dot(f.tu,B.u)];
      const faceW=Math.abs(dot(f.tr,[S.w,S.d,S.h]))*k, faceH=Math.abs(dot(f.tu,[S.w,S.d,S.h]))*k;
      const fs=Math.min(15,faceW/(f.n.length*.62),faceH*.35);
      if(fs>=7 && Math.abs(a[0]*d[1]-a[1]*d[0])>.3){
        g.save(); g.transform(a[0],a[1],d[0],d[1],c[0],c[1]); g.font=`700 ${fs}px Roboto,Arial,sans-serif`; g.fillStyle='#fff'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(f.n,0,-(fs*.5+11)); g.restore();
      }
    });
    /* aristas: continuas las visibles, punteadas las ocultas */
    EDGES.forEach(e=>{const seen=vis[e[2]]||vis[e[3]]; line(P[e[0]],P[e[1]],seen?'#2e3340':'rgba(46,51,64,.55)',seen?2.2:1.2,seen?null:[5,5])});
    /* cotas */
    const front=dot([0,-1,0],B.f)<=0, right=dot([1,0,0],B.f)<0, cen=proj([(box.x0+box.x1)/2,(box.y0+box.y1)/2,(box.z0+box.z1)/2],B);
    const out=(p,n)=>{const dx=p[0]-cen[0], dy=p[1]-cen[1], L=Math.hypot(dx,dy)||1; return [p[0]+dx/L*n,p[1]+dy/L*n]};
    const mid=(a,b)=>proj([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],B);
    const yy=front?box.y0:box.y1, xx=right?box.x1:box.x0, act=drag&&drag.h?drag.h.dim:null;
    const topView=elv>80||elv<-80;
    if(Math.abs(B.r[0])>.25||topView) label(out(mid([box.x0,yy,0],[box.x1,yy,0]),24),`X ${S.w} mm`,act==='w');
    if(Math.abs(B.r[1])>.25||topView) label(out(mid([xx,box.y0,0],[xx,box.y1,0]),34),`Y ${S.d} mm`,act==='d');
    if(!topView){
      const cs=[[box.x0,box.y0],[box.x1,box.y0],[box.x1,box.y1],[box.x0,box.y1]].map(c=>({c,x:proj([c[0],c[1],0],B)[0]})).sort((a,b)=>a.x-b.x)[0].c;
      const m=mid([cs[0],cs[1],box.z0],[cs[0],cs[1],box.z1]); label([m[0]-42,m[1]],`Z ${S.h} mm`,act==='h');
    }
    /* puntos para cambiar el tamaño */
    handles(B).forEach(h=>{const on=hover===h.id||(drag&&drag.h&&drag.h.id===h.id);
      g.beginPath(); g.rect(h.p[0]-(on?8:6),h.p[1]-(on?8:6),on?16:12,on?16:12); g.fillStyle=on?'#2e3340':'#fff'; g.fill(); g.lineWidth=2.5; g.strokeStyle=on?'#fff':'#e07a2c'; g.stroke();
      g.beginPath(); g.rect(h.p[0]-2,h.p[1]-2,4,4); g.fillStyle=on?'#fff':'#2e3340'; g.fill();});
    drawCube(B);
    $('.wres',el).innerHTML=`Vista: giro <b>${Math.round(((az%360)+540)%360-180)}°</b> · inclinación <b>${Math.round(elv)}°</b><br>La pieza tiene 6 caras, 12 aristas, 8 vértices y ángulos de 90°. Volumen: <b>${(S.w*S.d*S.h/1000).toFixed(1)} cm³</b>`;
  }
  /* cubo de vistas (como en Tinkercad) */
  function cubeFaces(B){
    const s=27, c=52;
    return FACES.map((f,i)=>({f,i,pts:f.c.map(n=>{const q=corners({x0:-s,x1:s,y0:-s,y1:s,z0:-s,z1:s})[n]; return [c+dot(q,B.r), c-dot(q,B.u)]})})).filter(o=>dot(o.f.v,B.f)<-.001);
  }
  function drawCube(B){
    const dpr=window.devicePixelRatio||1;
    gv.setTransform(dpr,0,0,dpr,0,0); gv.clearRect(0,0,104,104);
    cubeFaces(B).forEach(o=>{
      poly(gv,o.pts); gv.fillStyle=o.f.v[2]?'#fff':Math.abs(o.f.v[0])?'#e6e8ee':'#f6f7f9'; gv.fill(); gv.strokeStyle='#2e3340'; gv.lineWidth=1.5; gv.stroke();
      const a=[dot(o.f.tr,B.r), -dot(o.f.tr,B.u)], d=[-dot(o.f.tu,B.r), dot(o.f.tu,B.u)];
      const m=o.pts.reduce((x,p)=>[x[0]+p[0]/4,x[1]+p[1]/4],[0,0]);
      if(Math.abs(a[0]*d[1]-a[1]*d[0])>.2){
        gv.save(); gv.transform(a[0],a[1],d[0],d[1],m[0],m[1]); gv.font=`700 ${o.f.n.length>7?10:11.5}px Roboto,Arial,sans-serif`; gv.fillStyle='#2e3340'; gv.textAlign='center'; gv.textBaseline='middle'; gv.fillText(o.f.n,0,0,50); gv.restore();
      }
    });
  }
  function resize(){
    const r=cv.getBoundingClientRect(); if(!r.width) return;
    const dpr=window.devicePixelRatio||1;
    W=r.width; H=r.height; cv.width=W*dpr; cv.height=H*dpr; g.setTransform(dpr,0,0,dpr,0,0);
    vc.width=104*dpr; vc.height=104*dpr;
    k=Math.min(W,H*1.25)/90*zoom; draw();
  }
  function goView(a,e){                             // giro suave hasta la vista pedida
    cancelAnimationFrame(anim);
    const a0=az, e0=elv, da=((a-a0)%360+540)%360-180, t0=Date.now();
    const done=()=>{az=a0+da; elv=e; draw()};
    const step=()=>{const t=Math.min(1,(Date.now()-t0)/300); az=a0+da*t; elv=e0+(e-e0)*t; draw(); if(t<1) anim=requestAnimationFrame(step)};
    if(document.hidden) done(); else anim=requestAnimationFrame(step);
  }
  const sync=()=>$$('[data-dim]',el).forEach(i=>{if(document.activeElement!==i) i.value=S[i.dataset.dim]});
  function setSize(){                               // centra la pieza en el plano
    box={x0:-S.w/2,x1:S.w/2,y0:-S.d/2,y1:S.d/2,z0:0,z1:S.h};
  }
  const pos=(e,c)=>{const r=c.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]};
  const hit=(p,touch)=>{const R=touch?24:13; let best=null, bd=R;
    handles(basis()).forEach(h=>{const d=Math.hypot(h.p[0]-p[0],h.p[1]-p[1]); if(d<=bd){bd=d;best=h}}); return best};
  let timer=0;
  const say=t=>{msg.textContent=t; msg.hidden=false; clearTimeout(timer); timer=setTimeout(()=>msg.hidden=true,2200)};

  cv.addEventListener('contextmenu',e=>e.preventDefault());
  vc.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointerdown',e=>{
    const p=pos(e,cv), touch=e.pointerType!=='mouse', h=e.button===0?hit(p,touch):null;
    if(h) drag={h,start:p,size:S[h.dim],box:{...box}};
    else if(e.button===2||touch) drag={orbit:true,last:p};
    else { if(e.button===0) say('Para girar usa el clic derecho. El izquierdo cambia el tamaño en los puntos naranja.'); return; }
    e.preventDefault(); cancelAnimationFrame(anim);
    try{cv.setPointerCapture(e.pointerId)}catch(_){}
    draw();
  });
  cv.addEventListener('pointermove',e=>{
    const p=pos(e,cv);
    if(!drag){ const h=hit(p,false), id=h?h.id:null; cv.style.cursor=h?'pointer':'default'; if(id!==hover){hover=id;draw()} return; }
    if(drag.orbit){ az-=(p[0]-drag.last[0])*.5; elv=Math.max(-90,Math.min(90,elv+(p[1]-drag.last[1])*.5)); drag.last=p; cv.style.cursor='grabbing'; }
    else{
      const a=drag.h.axis, d=((p[0]-drag.start[0])*a[0]+(p[1]-drag.start[1])*a[1])/(a[0]*a[0]+a[1]*a[1]);
      const v=Math.max(MIN,Math.min(MAX,Math.round(drag.size+d))), b={...drag.box}, id=drag.h.id;
      S[drag.h.dim]=v;
      if(id==='x1') b.x1=b.x0+v; else if(id==='x0') b.x0=b.x1-v; else if(id==='y1') b.y1=b.y0+v; else if(id==='y0') b.y0=b.y1-v; else b.z1=v;
      box=b; sync();
    }
    draw();
  });
  const end=()=>{ if(!drag) return; const resized=!drag.orbit; drag=null; cv.style.cursor='default'; if(resized) setSize(); draw(); };
  cv.addEventListener('pointerup',end); cv.addEventListener('pointercancel',end);

  let vd=null;                                      // cubo de vistas: clic en una cara o arrastrar
  vc.addEventListener('pointerdown',e=>{vd={last:pos(e,vc),moved:0}; e.preventDefault(); cancelAnimationFrame(anim); try{vc.setPointerCapture(e.pointerId)}catch(_){}});
  vc.addEventListener('pointermove',e=>{ if(!vd) return; const p=pos(e,vc), dx=p[0]-vd.last[0], dy=p[1]-vd.last[1]; vd.moved+=Math.abs(dx)+Math.abs(dy); vd.last=p;
    if(vd.moved>4){ az-=dx*1.2; elv=Math.max(-90,Math.min(90,elv+dy*1.2)); draw(); }});
  vc.addEventListener('pointerup',e=>{ if(!vd) return; const click=vd.moved<=4; vd=null; if(!click) return;
    const p=pos(e,vc), r=vc.getBoundingClientRect(), q=[p[0]*104/r.width,p[1]*104/r.height];
    cubeFaces(basis()).forEach(o=>{ poly(gv,o.pts); const dpr=window.devicePixelRatio||1; if(gv.isPointInPath(q[0]*dpr,q[1]*dpr)) goView(...VIEWS[o.i]); });
  });
  $$('[data-view]',el).forEach(b=>b.addEventListener('click',()=>goView(...VIEWS[+b.dataset.view])));
  $$('[data-z]',el).forEach(b=>b.addEventListener('click',()=>{const z=b.dataset.z;
    if(z==='home'){zoom=1; resize(); goView(...HOME);} else{zoom=Math.max(.6,Math.min(1.8,zoom*(z==='in'?1.2:1/1.2))); resize();}}));
  $$('[data-dim]',el).forEach(i=>{
    i.addEventListener('input',()=>{const v=Math.round(+i.value); if(v>=MIN&&v<=MAX){S[i.dataset.dim]=v; setSize(); draw();}});
    i.addEventListener('change',()=>{const v=Math.max(MIN,Math.min(MAX,Math.round(+i.value)||20)); S[i.dataset.dim]=v; i.value=v; setSize(); draw();});
  });
  if(window.ResizeObserver) new ResizeObserver(resize).observe(cv); else window.addEventListener('resize',resize);
  resize();
}},

'u2-semana-8':{t:'Prueba el diseño adaptable',i:'Desliza para cambiar el ancho de la pantalla y observa cómo se reacomoda la página.',m(el){
  el.innerHTML=`${wChips('d',['Celular (360 px)','Tableta (768 px)','Computadora (1200 px)'],2)}${wRange('w','Ancho simulado (px)',320,1200,1200,10)}<div class="wdev"><div class="wpage"><header>Voces TEC<span>Inicio · Noticias · Video</span></header><div class="hero2">Feria de robótica 2027</div><div class="cards"><div>Noticia</div><div>Entrevista</div><div>Galería</div></div><footer>Créditos y licencia</footer></div></div><p class="wres"></p>`;
  function draw(){
    const w=+wGet(el,'w').value, p=$('.wpage',el), max=$('.wdev',el).clientWidth||700;
    p.style.width=Math.max(220,Math.round(w/1200*max))+'px';
    p.className='wpage '+(w<600?'s':w<1000?'m':'l');
    $('.wres',el).innerHTML=w<600?'<b>Celular:</b> una columna y menú compacto.':w<1000?'<b>Tableta:</b> dos columnas.':'<b>Computadora:</b> tres columnas y menú completo.';
  }
  wOn(el,'d',i=>{const v=[360,770,1200][i];wGet(el,'w').value=v;$('[data-o="w"]',el).textContent=v;draw()});
  wInput(el,draw);
}},

'u2-semana-9':{t:'¿Puedo publicarlo?',i:'Describe tu video y revisa qué permisos necesitas antes de subirlo. Es una guía escolar, no asesoría legal.',m(el){
  const Q=[['Aparecen personas que se pueden reconocer','Pide consentimiento a cada persona, por escrito e indicando dónde se publicará.'],['Hay menores de edad','Se necesita además la autorización de su madre, padre o encargado.'],['Usa música que no es tuya','Comprueba la licencia: libre de derechos, Creative Commons o permiso escrito. Guarda la evidencia y da crédito.'],['Se grabó dentro del centro educativo','Pide autorización a la dirección y respeta las normas del liceo.'],['Muestra datos personales (nombres, carné, placas, direcciones)','Recorta, desenfoca o vuelve a grabar para ocultarlos.']];
  el.innerHTML=`<div class="wcols"><div class="wchecks">${Q.map(q=>`<label><input type="checkbox"> ${q[0]}</label>`).join('')}</div><div class="wbox"><p class="wq">Antes de publicar</p><ul class="wl2"></ul></div></div>`;
  function draw(){const r=$$('input',el).map((x,i)=>x.checked?Q[i][1]:null).filter(Boolean);$('.wl2',el).innerHTML=r.length?r.map(x=>`<li>${x}</li>`).join(''):'<li>Marca lo que ocurre en tu video. Aunque no marques nada, cita tus fuentes.</li>'}
  $$('input',el).forEach(x=>x.addEventListener('change',draw)); draw();
}},

'u2-semana-10':{t:'Lupa de detective: señales en una imagen',i:'Esta ilustración imita errores que a veces tienen las imágenes generadas. Toca las 5 zonas sospechosas.',m(el){
  const H=[['h','Una mano con seis dedos.'],['t','El rótulo tiene letras sin sentido.'],['e','Los aretes no coinciden.'],['s','La sombra va hacia el sol, no al lado contrario.'],['w','El marco de la ventana se dobla.']];
  el.innerHTML=`<div class="wstage flat"><svg viewBox="0 0 520 340" role="img" aria-label="Retrato ilustrado con cinco anomalías">
  <rect width="520" height="340" fill="#fff3e8"/><circle cx="470" cy="50" r="28" fill="#f2a65a"/><rect y="280" width="520" height="60" fill="#d9dce3"/>
  <g class="hs" data-h="w" tabindex="0" role="button" aria-label="Ventana"><rect x="30" y="50" width="120" height="100" fill="#fff"/><path d="M30 50h120v100H30zM90 50q-4 40 14 52t-14 48M30 100h56q10 14 24 4h40" fill="none" stroke="#565d6e" stroke-width="5"/></g>
  <g class="hs" data-h="s" tabindex="0" role="button" aria-label="Sombra"><ellipse cx="335" cy="304" rx="86" ry="14" fill="#8a93a8"/></g>
  <path d="M190 305q0-110 70-110t70 110z" fill="#e07a2c"/><circle cx="260" cy="140" r="62" fill="#f6c9a0"/><path d="M196 140q0-76 66-74t62 74q-20-44-62-40t-66 40z" fill="#2e3340"/><circle cx="238" cy="138" r="5" fill="#2e3340"/><circle cx="282" cy="138" r="5" fill="#2e3340"/><path d="M238 168q22 16 44 0" fill="none" stroke="#2e3340" stroke-width="4"/>
  <g class="hs" data-h="e" tabindex="0" role="button" aria-label="Aretes"><circle cx="196" cy="168" r="8" fill="#2e3340"/><rect x="318" y="158" width="9" height="30" fill="#e07a2c"/><rect x="186" y="150" width="150" height="45" fill="transparent"/></g>
  <g class="hs" data-h="h" tabindex="0" role="button" aria-label="Mano"><path d="M150 262q-6-14 6-14l3 4v-34q8-9 10 0v24h3v-34q8-9 10 0v34h3v-30q8-9 10 0v30h3v-24q8-9 10 0v28h3v-18q8-8 10 1v36q-2 32-34 32t-34-35z" fill="#f6c9a0" stroke="#2e3340" stroke-width="2"/></g>
  <g class="hs" data-h="t" tabindex="0" role="button" aria-label="Rótulo"><rect x="356" y="110" width="140" height="62" rx="6" fill="#2e3340"/><text x="426" y="148" text-anchor="middle" font-size="22" font-weight="700" fill="#fff" font-family="Roboto,Arial">FERLA R0BTÓC</text></g></svg></div><p class="wres" aria-live="polite">Encontradas: 0 de 5.</p><p class="wnote">Las herramientas mejoran y estas señales pueden no aparecer. Verifica siempre la fuente: quién publicó, cuándo y si medios confiables lo confirman.</p>`;
  const found=new Set();
  $$('.hs',el).forEach(g=>{const go=()=>{found.add(g.dataset.h);g.classList.add('hit');sfx.ok();$('.wres',el).innerHTML=`<b>${H.find(x=>x[0]===g.dataset.h)[1]}</b> Encontradas: ${found.size} de 5.`;if(found.size===5){sfx.win();confetti(el)}};g.addEventListener('click',go);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}})});
}},

/* ===== UNIDAD 3 ===== */
'u3-semana-1':{t:'¿A qué medio acudo?',i:'Elige lo que necesitas averiguar y revisa la ruta recomendada.',m(el){
  const N=[['Definir un concepto para el marco teórico',['Biblioteca virtual','Libros y enciclopedias con autoría y editorial.'],['Google Académico','Artículos que usan el concepto.'],'No cites foros ni respuestas sin autor.'],
   ['Encontrar un estudio científico reciente',['Base de datos académica','SciELO, Redalyc o Google Académico.'],['Repositorio universitario','Tesis y artículos de universidades.'],'Revisa el año y si el texto completo es accesible.'],
   ['Saber qué opina la comunidad escolar',['Encuesta propia','Formulario con preguntas claras.'],['Redes sociales','Sirven para observar, no para generalizar.'],'Las respuestas de redes no representan a toda la población.'],
   ['Obtener una cifra oficial de Guatemala',['Instituto Nacional de Estadística (INE)','Censos y estadísticas oficiales.'],['Portal de la institución responsable','Ministerios y entidades públicas.'],'Anota la fecha de la cifra.']];
  el.innerHTML=wChips('n',N.map(x=>x[0]),0)+'<div class="wroute"></div><p class="wres"></p>';
  function draw(i){const x=N[i];$('.wroute',el).innerHTML=`<div class="wbox">${wIcon('magnifier')}<small>Primero</small><b>${x[1][0]}</b><p>${x[1][1]}</p></div><div class="wbox">${wIcon('book')}<small>Después</small><b>${x[2][0]}</b><p>${x[2][1]}</p></div>`;$('.wres',el).innerHTML='<b>Cuidado:</b> '+x[3]}
  wOn(el,'n',draw); draw(0);
}},

'u3-semana-2':{t:'Constructor de búsquedas',i:'Completa los campos: se arma la consulta con operadores y puedes probarla en el buscador.',m(el){
  el.innerHTML=`<div class="wgrid2">${wText('w','Palabras','robótica educativa')}${wText('e','Frase exacta','pensamiento computacional')}${wText('s','Solo en el sitio o dominio','edu.gt')}${wSel('f','Tipo de archivo',['cualquiera','pdf','pptx','docx'],1)}${wText('x','Excluir la palabra','juguete')}${wText('o','Cualquiera de dos (OR)','','secundaria OR bachillerato')}</div><pre class="wcode"></pre><ul class="wl2"></ul><a class="btn dark go" target="_blank" rel="noopener">Probar en Google</a>`;
  function draw(){
    const v=k=>wGet(el,k).value.trim(), f=wGet(el,'f'), ft=f.value==='0'?'':f.options[f.selectedIndex].text;
    const q=[v('w'),v('e')&&`"${v('e')}"`,v('o'),v('s')&&'site:'+v('s'),ft&&'filetype:'+ft,v('x')&&'-'+v('x')].filter(Boolean).join(' ');
    $('.wcode',el).textContent=q||'(consulta vacía)';
    $('.wl2',el).innerHTML=[v('e')&&'<b>" "</b> busca la frase en ese orden.',v('o')&&'<b>OR</b> (en mayúsculas) acepta cualquiera de las dos.',v('s')&&'<b>site:</b> limita a ese sitio o dominio.',ft&&'<b>filetype:</b> pide solo ese tipo de archivo.',v('x')&&'<b>-</b> quita resultados con esa palabra.'].filter(Boolean).map(x=>`<li>${x}</li>`).join('');
    $('.go',el).href='https://www.google.com/search?q='+encodeURIComponent(q);
  }
  wInput(el,draw);
}},

'u3-semana-3':{t:'Generador de referencias APA 7',i:'Elige el tipo de fuente y llena los datos que tengas. Revisa siempre el resultado con tu catedrático.',m(el){
  el.innerHTML=`${wChips('t',['Página web','Libro','Video de YouTube'],0)}<div class="wgrid2">${wText('a','Autor (Apellido, N.) o canal','López, A.')}${wText('f','Fecha (año, día de mes)','2026, 14 de marzo')}${wText('ti','Título','Robótica educativa en el aula')}${wText('s','Sitio web o editorial','Portal Educativo')}${wText('u','Dirección (URL)','https://ejemplo.edu.gt/robotica')}</div><p class="wq">Lista de referencias</p><p class="wref"></p><p class="wq">Cita dentro del texto</p><p class="wcite"></p>`;
  let t=0;
  function draw(){
    const v=k=>wEsc(wGet(el,k).value.trim()), a=v('a'), f=v('f')||'s. f.', ti=v('ti')||'Sin título', s=v('s'), u=v('u'), y=(f.match(/\d{4}/)||['s. f.'])[0];
    const dot=x=>/\.$/.test(x)?x:x+'.';
    const title=`<i>${ti}</i>${t===2?' [Video]':''}.`;
    const head=a?`${dot(a)} (${t===1?y:f}). ${title}`:`${title} (${t===1?y:f}).`;
    $('.wref',el).innerHTML=head+' '+(t===0?`${s?dot(s)+' ':''}${u}`:t===1?`${s?dot(s):''}`:`YouTube. ${u}`);
    const who=a?a.split(',')[0]:`<i>${ti}</i>`;
    $('.wcite',el).innerHTML=`(${who}, ${y})`;
  }
  wOn(el,'t',v=>{t=v;draw()}); wInput(el,draw);
}},

'u3-semana-4':{t:'Del clic a la página: cliente y servidor',i:'Elige qué página pides y observa el recorrido de la petición y la respuesta.',m(el){
  const P=[['/inicio',200,'200 OK: el servidor entrega HTML, CSS y JavaScript.'],['/noticias',200,'200 OK: el servidor consulta la base de datos y arma la lista de noticias.'],['/pagina-borrada',404,'404 No encontrado: esa dirección no existe en el servidor.']];
  let p=0,timer=null;
  el.innerHTML=`${wChips('p',P.map(x=>x[0]),0)}<div class="wnet"><div class="n">${wIcon('laptop')}<b>Cliente</b><small>tu navegador</small></div><div class="line"><span class="pk"></span></div><div class="n">${wIcon('server')}<b>Servidor</b><small>guarda y responde</small></div></div><button type="button" class="btn dark go">Enviar petición</button><ol class="wlog"></ol>`;
  $('.go',el).addEventListener('click',()=>{
    clearInterval(timer);
    const log=$('.wlog',el), pk=$('.pk',el), x=P[p]; log.innerHTML=''; let i=0;
    const S=[[`El navegador envía: GET ${x[0]}`,'to','GET'],['El servidor recibe la petición y busca el recurso.','to','…'],[x[2],'back',String(x[1])],[x[1]===200?'El navegador interpreta los archivos y dibuja la página.':'El navegador muestra la página de error.','back','listo']];
    const step=()=>{if(i>=S.length||!el.isConnected){clearInterval(timer);return}const s=S[i++];log.insertAdjacentHTML('beforeend',`<li>${s[0]}</li>`);pk.className='pk '+s[1];pk.textContent=s[2];sfx.tap()};
    step(); timer=setInterval(step,1100);
  });
  wOn(el,'p',v=>{p=v;clearInterval(timer);$('.wlog',el).innerHTML=''});
}},

'u3-semana-5':{t:'Laboratorio de estilos CSS',i:'Mueve los controles: la tarjeta cambia y debajo aparece el código CSS que escribirías.',m(el){
  const C=[['Naranja','#e07a2c','#111111'],['Gris pizarra','#2e3340','#ffffff'],['Blanco','#ffffff','#2e3340']];
  el.innerHTML=`<div class="wcols"><div>${wChips('c',C.map(x=>x[0]),0)}${wRange('r','Esquinas redondeadas (px)',0,40,14)}${wRange('p','Espacio interior (px)',6,48,22)}${wRange('f','Tamaño del título (px)',16,40,24)}${wRange('b','Grosor del borde (px)',0,10,2)}${wSel('a','Alineación',['left','center','right'])}</div><div><div class="wcard"><h5>Mi proyecto</h5><p>Robot que clasifica residuos.</p></div><pre class="wcode"></pre></div></div>`;
  let c=0;
  function draw(){
    const g=k=>wGet(el,k).value, al=['left','center','right'][+g('a')], card=$('.wcard',el);
    Object.assign(card.style,{background:C[c][1],color:C[c][2],borderRadius:g('r')+'px',padding:g('p')+'px',border:g('b')+'px solid #e07a2c',textAlign:al});
    $('h5',card).style.fontSize=g('f')+'px';
    $('.wcode',el).textContent=`.tarjeta {\n  background: ${C[c][1]};\n  color: ${C[c][2]};\n  border-radius: ${g('r')}px;\n  padding: ${g('p')}px;\n  border: ${g('b')}px solid #e07a2c;\n  text-align: ${al};\n}\n.tarjeta h2 {\n  font-size: ${g('f')}px;\n}`;
  }
  wOn(el,'c',v=>{c=v;draw()}); wInput(el,draw);
}},

'u3-semana-6':{t:'Ventanilla virtual',i:'Recorre cómo se hace una gestión en línea. Los requisitos pueden cambiar: confirma en el portal oficial.',m(el){
  const T=[['Pedir información pública','Cualquier entidad obligada, ante su Unidad de Información Pública','https://www.guatemala.gob.gt/',['Identifica qué institución tiene el dato.','Presenta la solicitud: puede ser escrita, verbal o electrónica.','Describe con claridad la información que pides.','La unidad debe resolver en 10 días (Decreto 57-2008), prorrogables en los casos que fija la ley.']],
   ['Consultar compras del Estado','Guatecompras, Ministerio de Finanzas Públicas','https://www.guatecompras.gt/',['Entra al portal oficial.','Busca por entidad, proveedor o número de concurso.','Revisa montos, fechas y documentos.','Anota la fuente y la fecha de consulta.']],
   ['Gestiones tributarias en línea','Superintendencia de Administración Tributaria (SAT)','https://portal.sat.gob.gt/portal/',['Entra solo desde la dirección oficial (revisa que termine en .gob.gt).','Inicia sesión con tu usuario; nunca compartas la contraseña.','Elige la gestión y completa los datos.','Descarga y guarda la constancia.']]];
  let t=0,s=0;
  el.innerHTML=wChips('t',T.map(x=>x[0]),0)+'<div class="wbox"><p class="wa"></p><ol class="wsteps"></ol><div class="wrow"><button type="button" class="btn dark nx">Siguiente paso</button><a class="btn line go" target="_blank" rel="noopener">Abrir portal oficial</a></div></div>';
  function draw(){const x=T[t];$('.wa',el).innerHTML='<b>Responsable:</b> '+x[1];$('.wsteps',el).innerHTML=x[3].map((p,i)=>`<li class="${i<=s?'done':''}${i===s?' now':''}"><span>${p}</span></li>`).join('');$('.go',el).href=x[2];$('.nx',el).textContent=s>=x[3].length-1?'Empezar de nuevo':'Siguiente paso'}
  $('.nx',el).addEventListener('click',()=>{s=s>=T[t][3].length-1?0:s+1;sfx.tap();draw()});
  wOn(el,'t',v=>{t=v;s=0;draw()}); draw();
}},

'u3-semana-7':{t:'PDF frente a EPUB',i:'Cambia el ancho del dispositivo y el tamaño de letra. Observa cuál de los dos se reacomoda.',m(el){
  const txt='<h5>Capítulo 1</h5><p>El robot del equipo Cóndor usa un sensor para distinguir materiales. Cuando reconoce una botella, un brazo la empuja hacia el contenedor correcto.</p><p>El equipo probó veinte veces antes de lograrlo.</p>';
  el.innerHTML=`<div class="wgrid2">${wRange('w','Ancho de la pantalla (px)',140,320,320,10)}${wRange('f','Tamaño de letra (px)',10,22,13)}</div><div class="wcols"><figure class="wbook"><div class="dev pdf"><div class="in">${txt}</div></div><figcaption><b>PDF</b> (diseño fijo): se ve igual, pero en pantallas pequeñas hay que acercar y desplazar.</figcaption></figure><figure class="wbook"><div class="dev epub"><div class="in">${txt}</div></div><figcaption><b>EPUB</b> (adaptable): el texto fluye y respeta tu tamaño de letra.</figcaption></figure></div>`;
  wInput(el,()=>{const w=+wGet(el,'w').value,f=+wGet(el,'f').value;$$('.wbook .dev',el).forEach(d=>d.style.width=w+'px');const e=$('.epub .in',el);e.style.fontSize=f+'px';$('.pdf .in',el).style.transform=`scale(${Math.min(1,w/320)})`});
}},

'u3-semana-8':{t:'Programa el robot virtual',i:'Arma la secuencia de instrucciones para llevar el robot a la meta sin chocar. Hay tres niveles.',m(el){
  const L=[{o:[[2,4],[2,3]],g:[4,2],tip:'Rodea los bloques.'},{o:[[1,4],[1,3],[1,2],[3,1],[3,2]],g:[4,0],tip:'Busca el pasillo libre.'},{o:[[0,3],[1,3],[2,3],[3,1],[4,1],[2,1]],g:[0,0],tip:'La salida está a la derecha.'}];
  const D=[[0,-1],[1,0],[0,1],[-1,0]], NM={F:'Avanzar',L:'Girar izquierda',R:'Girar derecha'};
  let lv=0,prog=[],pos,dir,timer=null;
  el.innerHTML=`${wChips('l',['Nivel 1','Nivel 2','Nivel 3'],0)}<div class="wcols"><div class="wgridr"></div><div><div class="wrow">${Object.keys(NM).map(k=>`<button type="button" class="btn line sm cmd" data-c="${k}">${NM[k]}</button>`).join('')}</div><ol class="wprog"></ol><div class="wrow"><button type="button" class="btn dark run">Ejecutar</button><button type="button" class="btn line undo">Borrar último</button><button type="button" class="btn line clr">Limpiar</button></div><p class="wres" aria-live="polite"></p></div></div>`;
  const halt=()=>{clearInterval(timer);timer=null};
  function reset(){halt();pos=[0,4];dir=1;grid()}
  function grid(){
    let h='';
    for(let y=0;y<5;y++)for(let x=0;x<5;x++){
      const wall=L[lv].o.some(o=>o[0]===x&&o[1]===y), goal=L[lv].g[0]===x&&L[lv].g[1]===y, me=pos[0]===x&&pos[1]===y;
      h+=`<div class="${wall?'wall':''}${goal?' goal':''}">${me?`<svg viewBox="0 0 40 40" style="transform:rotate(${dir*90}deg)"><rect x="8" y="9" width="24" height="26" rx="6" fill="#2e3340"/><path d="M20 1l9 12H11z" fill="#e07a2c"/><circle cx="15" cy="22" r="3" fill="#fff"/><circle cx="25" cy="22" r="3" fill="#fff"/></svg>`:goal?'Meta':''}</div>`;
    }
    $('.wgridr',el).innerHTML=h;
  }
  function list(i){$('.wprog',el).innerHTML=prog.map((c,k)=>`<li class="${k===i?'now':''}">${NM[c]}</li>`).join('')||'<li class="empty">Agrega instrucciones</li>'}
  const say=t=>$('.wres',el).innerHTML=t;
  $$('.cmd',el).forEach(b=>b.addEventListener('click',()=>{if(prog.length<30){prog.push(b.dataset.c);reset();list(-1);sfx.tap()}}));
  $('.undo',el).addEventListener('click',()=>{prog.pop();reset();list(-1)});
  $('.clr',el).addEventListener('click',()=>{prog=[];reset();list(-1);say(L[lv].tip)});
  $('.run',el).addEventListener('click',()=>{
    reset(); let i=0; say('Ejecutando…');
    timer=setInterval(()=>{
      if(!el.isConnected)return halt();
      if(i>=prog.length){halt();say('<b>Faltó llegar.</b> Revisa dónde quedó el robot y corrige la secuencia.');return}
      const c=prog[i]; list(i); i++;
      if(c==='L')dir=(dir+3)%4; else if(c==='R')dir=(dir+1)%4;
      else{const n=[pos[0]+D[dir][0],pos[1]+D[dir][1]];
        if(n[0]<0||n[0]>4||n[1]<0||n[1]>4||L[lv].o.some(o=>o[0]===n[0]&&o[1]===n[1])){halt();sfx.bad();say(`<b>Choque en la instrucción ${i}.</b> Depura: cambia solo esa parte y vuelve a probar.`);return}
        pos=n}
      grid();
      if(pos[0]===L[lv].g[0]&&pos[1]===L[lv].g[1]){halt();sfx.win();confetti(el);say(`<b>¡Meta!</b> Usaste ${i} instrucciones.`)}
    },420);
  });
  wOn(el,'l',v=>{lv=v;prog=[];reset();list(-1);say(L[lv].tip)});
  reset(); list(-1); say(L[0].tip);
}},

'u3-semana-9':{t:'Simulador de algoritmo',i:'Da «Me gusta» a lo que te llame la atención y actualiza el muro. Mira cómo cambia lo que te muestran.',m(el){
  const T=[['Robótica','robot'],['Música','music'],['Noticias','document'],['Videos graciosos','play'],['Deporte','flag']];
  let w=[1,1,1,1,1], feed=[0,1,2,3,4,0], liked=new Set(), rounds=0;
  el.innerHTML=`<div class="wcols"><div><div class="wfeed"></div><div class="wrow"><button type="button" class="btn dark nx">Actualizar el muro</button><button type="button" class="btn line rs">Reiniciar</button></div></div><div><p class="wq">Lo que el sistema cree que te gusta</p><div class="wmeter"></div><p class="wres"></p>${wRange('m','Minutos diarios en redes',15,360,120,15)}<p class="wt"></p></div></div>`;
  function draw(){
    $('.wfeed',el).innerHTML=feed.map((c,i)=>`<button type="button" class="post${liked.has(i)?' on':''}" data-i="${i}">${wIcon(T[c][1])}<b>${T[c][0]}</b><span>${liked.has(i)?'Te gusta':'Me gusta'}</span></button>`).join('');
    $$('.post',el).forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.i;if(!liked.has(i)){liked.add(i);w[feed[i]]+=3;sfx.tap();draw()}}));
    const s=w.reduce((a,b)=>a+b,0), p=w.map(x=>Math.round(x/s*100)), m=Math.max(...p);
    $('.wmeter',el).innerHTML=T.map((t,i)=>wBar(t[0],p[i],100,p[i]+'%')).join('');
    $('.wres',el).innerHTML=rounds&&m>=50?`<b>Burbuja:</b> ${m}% de tu perfil es un solo tema. Busca a propósito fuentes distintas.`:'Por ahora ves temas variados.';
  }
  $('.nx',el).addEventListener('click',()=>{rounds++;const s=w.reduce((a,b)=>a+b,0);feed=Array.from({length:6},()=>{let r=Math.random()*s,i=0;while(r>w[i]){r-=w[i];i++}return i});liked=new Set();draw()});
  $('.rs',el).addEventListener('click',()=>{w=[1,1,1,1,1];feed=[0,1,2,3,4,0];liked=new Set();rounds=0;draw()});
  wInput(el,()=>{const m=+wGet(el,'m').value;$('.wt',el).innerHTML=`Al año son <b>${Math.round(m*365/60)} horas</b>, unos <b>${Math.round(m*365/1440)} días completos</b>.`});
  draw();
}},

'u3-semana-10':{t:'Planificador de impacto',i:'Define tu producción. Se arma la ficha del plan, lista para copiar en tu documento.',m(el){
  el.innerHTML=`<div class="wgrid2">${wText('p','Problema de la comunidad','La basura del liceo no se separa')}${wSel('a','Público principal',['estudiantes','familias','personal del liceo','vecinos de la comunidad'])}${wSel('f','Formato',['video corto','infografía','podcast','micrositio'])}${wSel('c','Canal',['sitio web del liceo','pantallas y carteles','redes del centro','presentación en salones'])}${wText('x','Acción que pides','Separar plástico y papel en cada salón')}${wSel('m','Cómo medirás el cambio',['encuesta antes y después','conteo de bolsas separadas por semana','visitas a la página','participantes en una actividad'])}</div><pre class="wcode"></pre><div class="wrow"><button type="button" class="btn dark cp">Copiar la ficha</button><span class="wres"></span></div>`;
  const opt=k=>{const s=wGet(el,k);return s.options[s.selectedIndex].text};
  function draw(){$('.wcode',el).textContent=`PROBLEMA: ${wGet(el,'p').value}\nPÚBLICO: ${opt('a')}\nFORMATO: ${opt('f')}\nCANAL: ${opt('c')}\nACCIÓN: ${wGet(el,'x').value}\nMEDICIÓN: ${opt('m')}\nACCESIBILIDAD: subtítulos, texto alternativo y buen contraste.`}
  $('.cp',el).addEventListener('click',()=>{const t=$('.wcode',el).textContent;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>$('.wres',el).textContent='Copiada.').catch(()=>$('.wres',el).textContent='Selecciona el texto y cópialo con Ctrl+C.')});
  wInput(el,draw);
}}
};
function widgetHTML(id){
  const w=WIDGETS[id]; if(!w) return '';
  return `<div class="wg"><div class="wg-h"><span>Explora</span><h4>${w.t}</h4><p>${w.i}</p></div><div class="wg-b" data-w="${id}"></div></div>`;
}
function mountWidgets(root){ $$('.wg-b',root).forEach(el=>{const w=WIDGETS[el.dataset.w]; if(w) w.m(el)}); }

/* ============================================================
   Actividades interactivas con otras mecánicas (dentro de app.js):
   arrastrar y soltar, sopa de letras, unir con líneas,
   completar el texto, atrapar las correctas y armar palabras.
   ============================================================ */

/* ---------------- ARRASTRAR Y SOLTAR ----------------
   zones:[[nombre, icono?]]  items:[[texto, zona, icono? | número de plano]] */
function arrastrar(el,g){
  const pic=v=>typeof v==='number'?`<span class="dd-shot">${wScene(wShots[v][1])}</span>`:v?wIcon(v):'';
  function start(){
    const F=arFrame(el,{}); let picked=null, tries=0, first=null;
    F.st.innerHTML=`<p class="ar-ask">${g.ask||'Arrastra cada tarjeta a su caja (en celular: toca la tarjeta y luego la caja).'}</p><div class="dd-pool">${shuffle(g.items.map((x,i)=>i)).map(i=>`<button type="button" class="dd-item" draggable="true" data-i="${i}">${pic(g.items[i][2])}<span>${g.items[i][0]}</span></button>`).join('')}</div><div class="dd-zones">${g.zones.map((z,i)=>`<div class="dd-zone" data-z="${i}" tabindex="0" role="button" aria-label="Colocar en ${z[0]}"><h5>${z[1]?wIcon(z[1]):''}${z[0]}</h5></div>`).join('')}</div><div class="ar-row"><button type="button" class="btn dark chk">Revisar</button></div><div class="ar-fb" aria-live="polite"></div>`;
    const clear=()=>{$$('.dd-item.pick',F.st).forEach(x=>x.classList.remove('pick'));picked=null};
    const put=(c,z)=>{if(!c)return;c.classList.remove('ok','bad');z.appendChild(c);clear();sfx.tap()};
    $$('.dd-item',F.st).forEach(c=>{
      c.addEventListener('click',e=>{e.stopPropagation();const was=picked===c;clear();if(!was){picked=c;c.classList.add('pick')}});
      c.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',c.dataset.i);picked=c});
    });
    $$('.dd-zone,.dd-pool',F.st).forEach(z=>{
      z.addEventListener('click',()=>put(picked,z));
      z.addEventListener('keydown',e=>{if(e.target===z&&picked&&(e.key==='Enter'||e.key===' ')){e.preventDefault();put(picked,z)}});
      z.addEventListener('dragover',e=>{e.preventDefault();z.classList.add('over')});
      z.addEventListener('dragleave',()=>z.classList.remove('over'));
      z.addEventListener('drop',e=>{e.preventDefault();z.classList.remove('over');put($(`.dd-item[data-i="${e.dataTransfer.getData('text/plain')}"]`,F.st),z)});
    });
    $('.chk',F.st).addEventListener('click',()=>{
      if($('.dd-pool .dd-item',F.st)){$('.ar-fb',F.st).innerHTML=fbHTML(false,'Todavía hay tarjetas sin colocar.');return}
      tries++; let good=0;
      $$('.dd-zone .dd-item',F.st).forEach(c=>{const ok=g.items[+c.dataset.i][1]===+c.parentElement.dataset.z;c.classList.toggle('ok',ok);c.classList.toggle('bad',!ok);if(ok)good++});
      if(first===null){first=good;F.add(good*10)}
      if(good===g.items.length){setTimeout(()=>arEnd(F,{score:first,total:g.items.length,retry:start,msg:tries===1?'¡Todo correcto al primer intento!':'Completado. El puntaje muestra tus aciertos del primer intento.'}),700);sfx.ok()}
      else{sfx.bad();$('.ar-fb',F.st).innerHTML=fbHTML(false,`Tienes ${good} de ${g.items.length}. Mueve las tarjetas marcadas y vuelve a revisar.`)}
    });
  }
  start();
}

/* ---------------- SOPA DE LETRAS ----------------  words:[[PALABRA, pista]] */
function sopa(el,g){
  const words=g.words.map(w=>[w[0].toUpperCase(),w[1]]);
  const N=Math.max(11,...words.map(w=>w[0].length));
  function build(){
    for(let t=0;t<60;t++){
      const G=Array.from({length:N},()=>Array(N).fill('')); let ok=true;
      for(const [w] of words.slice().sort((a,b)=>b[0].length-a[0].length)){
        let done=false;
        for(let k=0;k<200&&!done;k++){
          const [dx,dy]=[[1,0],[0,1],[1,1]][Math.floor(Math.random()*3)];
          const x=Math.floor(Math.random()*(N-(w.length-1)*dx)), y=Math.floor(Math.random()*(N-(w.length-1)*dy));
          if([...w].every((c,i)=>!G[y+dy*i][x+dx*i]||G[y+dy*i][x+dx*i]===c)){[...w].forEach((c,i)=>G[y+dy*i][x+dx*i]=c);done=true}
        }
        if(!done){ok=false;break}
      }
      if(ok) return G.map(r=>r.map(c=>c||'ABCDEFGHIJLMNOPRSTUV'[Math.floor(Math.random()*20)]));
    }
    return null;
  }
  function start(){
    const F=arFrame(el,{}), G=build(), found=new Set(); let a=null;
    F.st.innerHTML=`<p class="ar-ask">Toca la primera y la última letra de cada palabra. Las palabras van en horizontal, vertical o diagonal.</p><div class="so"><div class="so-grid" style="grid-template-columns:repeat(${N},1fr)">${G.map((r,y)=>r.map((c,x)=>`<button type="button" data-x="${x}" data-y="${y}">${c}</button>`).join('')).join('')}</div><ol class="so-list">${words.map((w,i)=>`<li data-i="${i}"><span>${w[1]}</span><b>${w[0].length} letras</b></li>`).join('')}</ol></div><div class="ar-fb" aria-live="polite"></div>`;
    const cell=(x,y)=>$(`.so-grid [data-x="${x}"][data-y="${y}"]`,F.st);
    $$('.so-grid button',F.st).forEach(b=>b.addEventListener('click',()=>{
      const p=[+b.dataset.x,+b.dataset.y];
      if(!a){a=p;b.classList.add('sel');sfx.tap();return}
      const dx=p[0]-a[0], dy=p[1]-a[1], n=Math.max(Math.abs(dx),Math.abs(dy));
      cell(a[0],a[1]).classList.remove('sel');
      const cells=[]; if(n&&(!dx||!dy||Math.abs(dx)===Math.abs(dy))) for(let i=0;i<=n;i++) cells.push(cell(a[0]+Math.sign(dx)*i,a[1]+Math.sign(dy)*i));
      a=null;
      const s=cells.map(c=>c.textContent).join(''), r=[...s].reverse().join('');
      const k=words.findIndex((w,i)=>!found.has(i)&&(w[0]===s||w[0]===r));
      if(k<0){sfx.bad();return}
      found.add(k); F.add(10); sfx.ok(); cells.forEach(c=>c.classList.add('hit'));
      const li=$(`.so-list [data-i="${k}"]`,F.st); li.classList.add('done'); $('b',li).textContent=words[k][0];
      if(found.size===words.length) setTimeout(()=>arEnd(F,{score:found.size,total:words.length,retry:start,msg:'¡Encontraste todas las palabras!'}),900);
    }));
  }
  start();
}

/* ---------------- UNIR CON LÍNEAS ----------------  pairs:[[izquierda, derecha, icono?]] */
function conectar(el,g){
  function start(){
    const F=arFrame(el,{lives:4,streak:1}), n=g.pairs.length; let sel=null, done=0, good=0;
    const missed=new Set();
    const L=shuffle(g.pairs.map((p,i)=>i)), R=shuffle(g.pairs.map((p,i)=>i));
    F.st.innerHTML=`<p class="ar-ask">${g.ask||'Toca un elemento de la izquierda y después su pareja de la derecha para trazar la línea.'}</p><div class="cn"><svg class="cn-lines" aria-hidden="true"></svg><div class="cn-col l">${L.map(i=>`<button type="button" data-i="${i}">${g.pairs[i][2]?wIcon(g.pairs[i][2]):''}<span>${g.pairs[i][0]}</span></button>`).join('')}</div><div class="cn-col r">${R.map(i=>`<button type="button" data-i="${i}"><span>${g.pairs[i][1]}</span></button>`).join('')}</div></div>`;
    const box=$('.cn',F.st), svg=$('.cn-lines',F.st), links=[];
    function paint(){const b=box.getBoundingClientRect();svg.innerHTML=links.map(([a,c])=>{const p=a.getBoundingClientRect(),q=c.getBoundingClientRect();return `<line x1="${p.right-b.left}" y1="${p.top+p.height/2-b.top}" x2="${q.left-b.left}" y2="${q.top+q.height/2-b.top}"/>`}).join('')}
    if(window.ResizeObserver) new ResizeObserver(paint).observe(box);
    $$('.cn-col.l button',F.st).forEach(b=>b.addEventListener('click',()=>{if(b.classList.contains('ok'))return;$$('.cn-col button.sel',F.st).forEach(x=>x.classList.remove('sel'));b.classList.add('sel');sel=b;sfx.tap()}));
    $$('.cn-col.r button',F.st).forEach(b=>b.addEventListener('click',()=>{
      if(!sel||b.classList.contains('ok'))return;
      if(sel.dataset.i===b.dataset.i){
        sel.classList.remove('sel'); sel.classList.add('ok'); b.classList.add('ok'); links.push([sel,b]); paint();
        if(!missed.has(sel.dataset.i)) good++;
        done++; F.hit(); F.add(10); sfx.ok(); sel=null;
      }else{ missed.add(sel.dataset.i); F.miss(); sfx.bad(); const s=sel; [s,b].forEach(x=>{x.classList.add('shake');setTimeout(()=>x.classList.remove('shake'),400)}); }
      if(done===n||F.dead()) setTimeout(()=>arEnd(F,{score:good,total:n,retry:start,msg:F.dead()?'Se acabaron las vidas. Repasa el contenido e inténtalo otra vez.':null}),900);
    }));
  }
  start();
}

/* ---------------- COMPLETAR EL TEXTO ----------------  text:['... [palabra] ...'], extra:[distractores] */
function completar(el,g){
  function start(){
    const F=arFrame(el,{}), ans=[]; let picked=null, active=null, first=null, tries=0;
    const lines=g.text.map(t=>t.replace(/\[([^\]]+)\]/g,(m,w)=>{ans.push(w);return `<button type="button" class="cp-gap" data-k="${ans.length-1}">&nbsp;</button>`}));
    const bank=shuffle(ans.concat(g.extra||[]));
    F.st.innerHTML=`<p class="ar-ask">Toca una palabra y luego el espacio donde va (toca un espacio lleno para vaciarlo).</p><div class="cp-bank">${bank.map((w,i)=>`<button type="button" class="cp-word" data-w="${i}">${w}</button>`).join('')}</div><div class="cp-text">${lines.map(l=>`<p>${l}</p>`).join('')}</div><div class="ar-row"><button type="button" class="btn dark chk">Revisar</button></div><div class="ar-fb" aria-live="polite"></div>`;
    const word=i=>$(`.cp-word[data-w="${i}"]`,F.st);
    function fill(gap,w){
      empty(gap); gap.textContent=w.textContent; gap.dataset.w=w.dataset.w; w.hidden=true;
      $$('.cp-word.pick',F.st).forEach(x=>x.classList.remove('pick')); picked=null;
      $$('.cp-gap.on',F.st).forEach(x=>x.classList.remove('on')); active=null; sfx.tap();
    }
    function empty(gap){ if(gap.dataset.w!==undefined){word(gap.dataset.w).hidden=false;delete gap.dataset.w;gap.innerHTML='&nbsp;';gap.classList.remove('ok','bad')} }
    $$('.cp-word',F.st).forEach(w=>w.addEventListener('click',()=>{
      if(active) return fill(active,w);
      $$('.cp-word.pick',F.st).forEach(x=>x.classList.remove('pick')); picked=w; w.classList.add('pick');
    }));
    $$('.cp-gap',F.st).forEach(gp=>gp.addEventListener('click',()=>{
      if(picked) return fill(gp,picked);
      if(gp.dataset.w!==undefined) return empty(gp);
      $$('.cp-gap.on',F.st).forEach(x=>x.classList.remove('on')); active=gp; gp.classList.add('on');
    }));
    $('.chk',F.st).addEventListener('click',()=>{
      const gaps=$$('.cp-gap',F.st);
      if(gaps.some(x=>x.dataset.w===undefined)){$('.ar-fb',F.st).innerHTML=fbHTML(false,'Completa todos los espacios antes de revisar.');return}
      tries++; let good=0;
      gaps.forEach(x=>{const ok=x.textContent===ans[+x.dataset.k];x.classList.toggle('ok',ok);x.classList.toggle('bad',!ok);if(ok)good++});
      if(first===null){first=good;F.add(good*10)}
      if(good===ans.length){sfx.ok();setTimeout(()=>arEnd(F,{score:first,total:ans.length,retry:start,msg:tries===1?'¡Texto perfecto al primer intento!':'Texto completo. El puntaje muestra tus aciertos del primer intento.'}),900)}
      else{sfx.bad();$('.ar-fb',F.st).innerHTML=fbHTML(false,`${good} de ${ans.length} correctas. Toca las marcadas para cambiarlas.`)}
    });
  }
  start();
}

/* ---------------- ATRAPA LAS CORRECTAS ----------------  rule, good:[], bad:[], seconds? */
function atrapa(el,g){
  const total=g.seconds||40;
  function intro(){
    el.innerHTML=`<div class="rl-intro"><h4>Atrapa solo: ${g.rule}</h4><p>Las tarjetas aparecen y cambian. Tienes <b>${total} segundos</b>. Toca únicamente las que cumplen la regla; las demás restan puntos.</p><button class="btn dark" type="button">Comenzar</button></div>`;
    $('.btn',el).addEventListener('click',start);
  }
  function start(){
    const F=arFrame(el,{streak:1}); let left=total, good=0, seen=0;
    const pool=shuffle(g.good.map(t=>[t,1]).concat(g.bad.map(t=>[t,0]))); let k=0;
    const next=()=>{const x=pool[k++%pool.length];if(x[1])seen++;return x};
    F.st.innerHTML=`<div class="rl-time"><span class="rl-n">${left}</span> s<div class="rl-bar"><i></i></div></div><p class="ar-ask">Toca solo: ${g.rule}</p><div class="at">${Array.from({length:6},()=>'<button type="button"></button>').join('')}</div>`;
    const cells=$$('.at button',F.st), data=[];
    const load=i=>{const b=cells[i];data[i]=next();b.textContent=data[i][0];b.className='in';b.disabled=false;b.dataset.t=3+Math.floor(Math.random()*3)};
    cells.forEach((b,i)=>{load(i);b.addEventListener('click',()=>{
      if(b.disabled)return; b.disabled=true;
      if(data[i][1]){good++;F.hit();F.add(10);b.className='ok';sfx.ok()}else{F.miss();F.add(-5);b.className='bad';sfx.bad()}
      b.dataset.t=1;
    })});
    const tick=setInterval(()=>{
      if(!el.isConnected){clearInterval(tick);return}
      left--; $('.rl-n',F.st).textContent=left; $('.rl-bar i',F.st).style.width=(left/total*100)+'%';
      if(left<=0){clearInterval(tick);arEnd(F,{score:good,total:Math.max(seen,good),retry:intro,msg:`Atrapaste ${good} de las ${seen} tarjetas correctas que aparecieron.`,review:`<div class="rl-rev"><b>Cumplían la regla:</b> ${g.good.join(' · ')}</div>`});return}
      cells.forEach((b,i)=>{b.dataset.t=b.dataset.t-1;if(+b.dataset.t<=0)load(i)});
    },1000);
  }
  intro();
}

/* ---------------- ARMAR PALABRAS ----------------  words:[[PALABRA, pista]] */
function anagrama(el,g){
  function start(){
    const F=arFrame(el,{streak:1}), q=shuffle(g.words); let i=0, good=0;
    function show(){
      if(i>=q.length) return arEnd(F,{score:good,total:q.length,retry:start});
      const w=q[i][0].toUpperCase(); let mix; do{mix=shuffle([...w]).join('')}while(mix===w&&new Set(w).size>1);
      let typed=[], helped=false, over=false;
      F.st.innerHTML=`<p class="ar-count">Palabra ${i+1} de ${q.length}</p><div class="ar-card"><p class="ar-say">${q[i][1]}</p></div><div class="an-out">${[...w].map(()=>'<span></span>').join('')}</div><div class="an-keys">${[...mix].map((c,k)=>`<button type="button" data-k="${k}">${c}</button>`).join('')}</div><div class="ar-row"><button type="button" class="btn line sm undo">Borrar</button><button type="button" class="btn line sm hint">Dar una pista</button><button type="button" class="btn line sm skip">Saltar</button></div><div class="ar-fb" aria-live="polite"></div>`;
      const keys=$$('.an-keys button',F.st), out=$$('.an-out span',F.st);
      const paint=()=>{out.forEach((s,k)=>s.textContent=typed[k]!==undefined?mix[typed[k]]:'');keys.forEach((b,k)=>b.disabled=typed.includes(k))};
      function end(ok){over=true;if(ok){if(!helped)good++;F.hit();F.add(helped?5:10);sfx.ok()}else{F.miss();sfx.bad()}
        out.forEach((s,k)=>{s.textContent=w[k];s.className=ok?'ok':'bad'});
        $('.ar-fb',F.st).innerHTML=fbHTML(ok,`La palabra es <b>${w}</b>.`)+'<button type="button" class="btn dark sm nx">Continuar</button>';
        $('.nx',F.st).addEventListener('click',()=>{i++;show()});}
      function check(){ if(typed.length!==w.length) return; if(typed.map(k=>mix[k]).join('')===w) end(true); else{sfx.bad();$('.ar-fb',F.st).innerHTML=fbHTML(false,'Todavía no. Borra y reordena.')} }
      keys.forEach((b,k)=>b.addEventListener('click',()=>{if(over)return;typed.push(k);paint();sfx.tap();check()}));
      $('.undo',F.st).addEventListener('click',()=>{if(over)return;typed.pop();paint();$('.ar-fb',F.st).innerHTML=''});
      $('.hint',F.st).addEventListener('click',()=>{if(over)return;helped=true;let n=0;while(n<typed.length&&mix[typed[n]]===w[n])n++;typed=typed.slice(0,n);const k=[...mix].findIndex((c,j)=>c===w[n]&&!typed.includes(j));typed.push(k);paint();check()});
      $('.skip',F.st).addEventListener('click',()=>{if(!over)end(false)});
    }
    show();
  }
  start();
}

/* ============================================================
   Juegos de acción (se insertan dentro de app.js)
   Usan el mismo marco que los demás: arFrame, arEnd, fbHTML, sfx.
   ============================================================ */

/* ---------------- DRON: vuela por la puerta correcta ----------------
   gates:[2 nombres de puerta]  items:[[texto, índice de puerta, explicación]]  n: cuántos por partida */
function dron(el,g){
  function start(){
    const F=arFrame(el,{lives:4,streak:1});
    const q=shuffle(g.items).slice(0,g.n||8), missed=[];
    F.st.innerHTML=`<p class="ar-count">Vuelo <b class="dr-ci">1</b> de ${q.length}</p>
      <p class="dr-name" aria-live="polite"></p>
      <div class="dr-box"><canvas class="dr-cv" tabindex="0" role="img" aria-label="Juego del dron. Barra espaciadora o flecha arriba para subir."></canvas></div>
      <div class="dr-bar"><button type="button" class="btn dark dr-up">Subir</button><button type="button" class="btn line sm dr-pa">Pausa</button><span>Toca el cielo, o usa la barra espaciadora.</span></div>
      <div class="ar-fb"></div>`;
    const cv=$('.dr-cv',F.st), cx=cv.getContext('2d'), fb=$('.ar-fb',F.st), pa=$('.dr-pa',F.st);
    const H=320, R=13, GW=96, GAP=112, TOPS=[24,184];
    let W=0, DX=90, y=H/2, vy=0, gx=0, order=[0,1], state='ready', i=0, good=0, inside=-1, spin=0, last=0, seen=true, old=null, hurt=0;

    function size(){
      const w=Math.max(200,cv.parentNode.clientWidth||600), r=window.devicePixelRatio||1;
      if(w===W&&cv.width) return;
      W=w; cv.width=Math.round(W*r); cv.height=Math.round(H*r); cv.style.height=H+'px'; cx.setTransform(r,0,0,r,0,0); DX=W<460?56:96;
    }
    function newGate(){ gx=Math.max(W+10,DX+(W<460?330:430)); order=Math.random()<.5?[0,1]:[1,0]; inside=-1; }
    function show(){ $('.dr-ci',F.st).textContent=i+1; $('.dr-name',F.st).innerHTML=`<small>${g.ask}</small><b>${q[i][0]}</b>`; newGate(); }

    function flap(){
      if(state==='end') return;
      if(state==='pause'){ state='fly'; pa.textContent='Pausa'; return; }
      state='fly'; vy=-250; sfx.tap();
    }
    function finish(){
      state='end';
      arEnd(F,{score:good,total:q.length,retry:start,
        msg:F.dead()?'Te quedaste sin vidas. Repasa y vuelve a despegar.':null,
        review:missed.length?`<div class="ar-notes"><b>Para repasar:</b><ul>${missed.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''});
    }
    /* al cruzar (o chocar) se marca abajo y llega el siguiente sin detener el vuelo */
    function answer(ok,crashed){
      const it=q[i], t=`<b>${it[0]}</b>: ${crashed?'chocaste. Va':'va'} por «${g.gates[it[1]]}». ${it[2]||''}`;
      if(ok){ good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); sfx.ok(); }
      else { F.miss(); sfx.bad(); missed.push(t); }
      fb.innerHTML=`<div class="ar-banner ${ok?'ok':'bad'}"><b>${ok?'Correcto.':'Incorrecto.'}</b> ${t}</div>`;
      old=crashed?null:{gx,order}; if(crashed) hurt=.9;
      i++;
      if(F.dead()||i>=q.length){ state='end'; setTimeout(finish,1700); return; }
      show();
    }
    function update(dt){
      if(hurt>0) hurt-=dt;
      spin+=dt*(state==='pause'?0:26);
      if(state!=='fly') return;
      vy=Math.min(vy+700*dt,330); y+=vy*dt;
      if(y<R){y=R;vy=0} if(y>H-R){y=H-R;vy=0}
      const dx=(W<460?92:118)*dt;
      gx-=dx; if(old){ old.gx-=dx; if(old.gx+GW<0) old=null; }
      if(gx<DX+R && gx+GW>DX-R){
        const k=TOPS.findIndex(t=>y-R*.6>=t && y+R*.6<=t+GAP);
        if(k<0) return answer(false,true);
        inside=k;
      } else if(gx+GW<=DX-R && inside>=0) answer(order[inside]===q[i][1],false);
    }
    function box(x,y0,w,h,c){ cx.fillStyle=c; cx.fillRect(x,y0,w,h); }
    function wall(x,ord){ /* muro con dos puertas */
      box(x,0,GW,H,'#2e3340');
      TOPS.forEach((t,k)=>{ box(x,t,GW,GAP,'#fff3e8'); box(x,t-5,GW,5,'#e07a2c'); box(x,t+GAP,GW,5,'#e07a2c');
        cx.fillStyle='#2e3340'; cx.font='700 '+(g.gates[ord[k]].length>9?13:16)+'px Roboto,Arial,sans-serif'; cx.textAlign='center'; cx.textBaseline='middle'; cx.fillText(g.gates[ord[k]],x+GW/2,t+GAP/2); });
    }
    function draw(){
      box(0,0,W,H,'#e9f1fa');
      cx.fillStyle='#fff';
      [[.12,46],[.46,92],[.8,38]].forEach(([p,cy])=>{const x=W*p; [[0,0,18],[20,-6,22],[42,0,16]].forEach(([a,b,r])=>{cx.beginPath();cx.arc(x+a,cy+b,r,0,7);cx.fill()})});
      box(0,H-8,W,8,'#c9d3e1');
      if(old) wall(old.gx,old.order);
      wall(gx,order);
      /* dron */
      cx.save(); if(hurt>0 && Math.floor(hurt*10)%2) cx.globalAlpha=.25; cx.translate(DX,y); cx.rotate(Math.max(-.25,Math.min(.35,vy/900)));
      box(-20,-9,40,3,'#2e3340'); box(-19,-9,3,8,'#2e3340'); box(16,-9,3,8,'#2e3340');
      const s=Math.abs(Math.sin(spin))*11+3; box(-17.5-s,-13,s*2,3,'#8a93a8'); box(17.5-s,-13,s*2,3,'#8a93a8');
      cx.fillStyle='#e07a2c'; cx.beginPath(); cx.ellipse(0,2,15,10,0,0,7); cx.fill();
      cx.fillStyle='#fff'; cx.beginPath(); cx.arc(6,1,4,0,7); cx.fill(); cx.fillStyle='#2e3340'; cx.beginPath(); cx.arc(7,1,2,0,7); cx.fill();
      box(-8,11,2,5,'#2e3340'); box(6,11,2,5,'#2e3340'); cx.restore();
      if(state==='ready'||state==='pause'){
        const t=state==='pause'?'En pausa. Toca para seguir.':'Toca para volar', w=Math.min(W-20,260);
        const px=Math.max(10,Math.min(W-w-10,DX-20));
        box(px,H-52,w,32,'#2e3340'); cx.fillStyle='#fff'; cx.font='700 14px Roboto,Arial,sans-serif'; cx.textAlign='center'; cx.textBaseline='middle'; cx.fillText(t,px+w/2,H-36);
      }
    }
    function frame(t){
      if(state==='end'||!cv.isConnected) return;
      const dt=Math.min(.033,(t-last)/1000||0); last=t;
      size(); if(seen) update(dt); if(cv.isConnected) draw();
      requestAnimationFrame(frame);
    }
    cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.focus({preventScroll:true});flap()});
    cv.addEventListener('keydown',e=>{ if(e.code==='Space'||e.key==='ArrowUp'||e.key==='Enter'){e.preventDefault();if(!e.repeat)flap()} });
    $('.dr-up',F.st).addEventListener('click',flap);
    pa.addEventListener('click',()=>{ if(state==='fly'){state='pause';pa.textContent='Seguir'} else if(state==='pause'){state='fly';pa.textContent='Pausa'} });
    if('IntersectionObserver' in window) new IntersectionObserver(e=>{ seen=e[0].isIntersecting; if(!seen&&state==='fly'){state='pause';pa.textContent='Seguir'} }).observe(cv);
    size(); show(); draw(); requestAnimationFrame(frame);
  }
  start();
}

/* ---------------- RANITA: salta a la hoja correcta ----------------
   stages:[{name, from, jumps:[[pregunta, correcta, falsa, falsa, explicación]]}] */
const FROG = `<svg viewBox="0 0 64 56" aria-hidden="true"><ellipse cx="13" cy="46" rx="12" ry="7" fill="#247a49"/><ellipse cx="51" cy="46" rx="12" ry="7" fill="#247a49"/><ellipse cx="32" cy="34" rx="21" ry="19" fill="#2f9e5e"/><ellipse cx="32" cy="41" rx="12" ry="10" fill="#cdeeda"/><circle cx="20" cy="16" r="11" fill="#2f9e5e"/><circle cx="44" cy="16" r="11" fill="#2f9e5e"/><circle cx="20" cy="15" r="7" fill="#fff"/><circle cx="44" cy="15" r="7" fill="#fff"/><circle cx="21" cy="16" r="3.5" fill="#2e3340"/><circle cx="43" cy="16" r="3.5" fill="#2e3340"/><path d="M23 29q9 7 18 0" fill="none" stroke="#2e3340" stroke-width="2.5" stroke-linecap="round"/></svg>`;
function ranita(el,g){
  function start(){
    const F=arFrame(el,{lives:3,streak:1});
    const all=g.stages.flatMap((s,k)=>s.jumps.map((j,n)=>({s,k,n,j}))), missed=[];
    let i=0, good=0, lock=false, tried=false, base='';
    F.st.innerHTML=`<p class="ar-count"></p><p class="rn-ask" aria-live="polite"></p><p class="rn-path"></p>
      <div class="rn-river"><div class="rn-row"></div><div class="rn-base"><span></span></div><div class="rn-frog">${FROG}</div></div>
      <div class="ar-fb"></div>`;
    const river=$('.rn-river',F.st), row=$('.rn-row',F.st), frog=$('.rn-frog',F.st), fb=$('.ar-fb',F.st);
    const home=()=>{ frog.className='rn-frog'; frog.style.left=''; frog.style.top=''; };
    function show(){
      const a=all[i], j=a.j;
      if(a.n===0){ base=a.s.from; path=[]; }
      $('.ar-count',F.st).textContent=`Tramo ${a.k+1} de ${g.stages.length}: ${a.s.name} · salto ${a.n+1} de ${a.s.jumps.length}`;
      $('.rn-ask',F.st).textContent=j[0];
      $('.rn-path',F.st).innerHTML=path.map(p=>`<i>${p}</i>`).join('');
      $('.rn-base span',F.st).textContent=base;
      row.innerHTML=shuffle([1,2,3]).map((x,k)=>`<button type="button" class="rn-pad p${k}" data-x="${x}"><span>${j[x]}</span></button>`).join('');
      home(); lock=false; tried=false;
      $$('.rn-pad',row).forEach(b=>b.addEventListener('click',()=>jump(b)));
    }
    let path=[];
    function jump(b){
      if(lock) return; lock=true;
      const a=all[i], ok=b.dataset.x==='1', r=river.getBoundingClientRect();
      $$('.rn-pad',row).forEach(p=>p.style.animationPlayState='paused');
      const p=b.getBoundingClientRect();
      frog.classList.add('go'); frog.style.left=(p.left-r.left+p.width/2)+'px'; frog.style.top=(p.top-r.top+p.height/2-14)+'px'; sfx.tap();
      setTimeout(()=>{
        if(!frog.isConnected) return;
        if(ok){
          if(!tried) good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); sfx.ok(); b.classList.add('ok'); fb.innerHTML=fbHTML(true,a.j[4]||'');
          base=a.j[1]; path.push(a.j[1]); i++;
          setTimeout(()=>{ if(!frog.isConnected) return; if(i>=all.length) end(); else show(); },900);
        } else {
          F.miss(); sfx.bad(); b.classList.add('sink'); frog.classList.add('splash'); b.disabled=true;
          if(!tried) missed.push(`${a.j[0]} Respuesta: <b>${a.j[1]}</b>.`); tried=true;
          fb.innerHTML=fbHTML(false,`¡Al agua! «${b.textContent}» no es. Salta a otra hoja.`);
          setTimeout(()=>{ if(!frog.isConnected) return; if(F.dead()) return end(); home(); $$('.rn-pad',row).forEach(x=>x.style.animationPlayState=''); lock=false; },1100);
        }
      },520);
    }
    function end(){
      arEnd(F,{score:good,total:all.length,retry:start,
        msg:F.dead()?'La ranita se cansó. Repasa el recorrido y vuelve a saltar.':null,
        review:missed.length?`<div class="ar-notes"><b>Para repasar:</b><ul>${missed.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''});
    }
    show();
  }
  start();
}

/* ============================================================
   Marco común de los juegos de acción (se inserta dentro de app.js)
   - Al resolver cada reto se marca abajo «Correcto» o «Incorrecto» y sigue el siguiente.
   - Pausa propia (también si el juego sale de la pantalla).
   ============================================================ */
function juego(el,g,o,build){
  function start(){
    const F=arFrame(el,{lives:o.lives||3,streak:1});
    F.st.innerHTML=`<p class="ar-count"></p><div class="jg-ask" aria-live="polite"></div><div class="jg-area" tabindex="0"></div><div class="jg-bar"></div><div class="ar-fb" aria-live="polite"></div>`;
    const area=$('.jg-area',F.st), bar=$('.jg-bar',F.st), fb=$('.ar-fb',F.st);
    let paused=false, seen=true, was=false, over=false, timers=[], last=0, tick=null, veil=null, pa=null;
    function setPause(v){
      if(over||v===paused) return; paused=v; pa.textContent=v?'Seguir':'Pausa';
      if(v){ veil=document.createElement('button'); veil.type='button'; veil.className='jg-veil'; veil.textContent='En pausa. Toca para seguir.'; veil.addEventListener('click',e=>{e.stopPropagation();setPause(false)}); veil.addEventListener('pointerdown',e=>e.stopPropagation()); area.appendChild(veil); }
      else if(veil){ veil.remove(); veil=null; }
    }
    function finish(){
      if(!area.isConnected) return;
      const m=[...new Set(A.missed)];
      arEnd(F,{score:A.good,total:A.total,retry:start,
        msg:F.dead()?'Se acabaron las vidas. Repasa el contenido y vuelve a intentarlo.':null,
        review:m.length?`<div class="ar-notes"><b>Para repasar:</b><ul>${m.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''});
    }
    function close(){ over=true; setTimeout(finish,1700); }
    function say(cls,head,t){ fb.innerHTML=`<div class="ar-banner ${cls}">${head?`<b>${head}</b> `:''}${t}</div>`; }
    const A={F,area,bar,total:o.total,n:0,good:0,missed:[],
      live:()=>!over&&!paused,
      count(){ $('.ar-count',F.st).textContent=`${o.unit||'Reto'} ${Math.min(A.n+1,A.total)} de ${A.total}`; },
      ask(small,big){ $('.jg-ask',F.st).innerHTML=`<small>${small}</small><b>${big}</b>`; },
      note(t){ say('jg-info','',t); },
      /* resuelve un reto; devuelve true si la partida terminó */
      mark(ok,t){
        if(over) return true;
        A.n++;
        if(ok){ A.good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); sfx.ok(); } else { F.miss(); sfx.bad(); A.missed.push(t); }
        say(ok?'ok':'bad',ok?'Correcto.':'Incorrecto.',t);
        if(F.dead()||A.n>=A.total){ close(); return true; }
        A.count(); return false;
      },
      /* fallo que resta una vida sin avanzar de reto */
      slip(t){ if(over) return true; F.miss(); sfx.bad(); A.missed.push(t); say('bad','Incorrecto.',t); if(F.dead()){ close(); return true; } return false; },
      later(s,fn){ timers.push({s,fn}); },
      loop(fn){ tick=fn; },
      btn(html,cls,fn){ const b=document.createElement('button'); b.type='button'; b.className='btn '+cls; b.innerHTML=html; b.addEventListener('click',()=>{ if(over) return; if(paused) return setPause(false); fn(b); }); bar.appendChild(b); return b; },
      keys(map){ F.box.addEventListener('keydown',e=>{ const f=map[e.key]; if(!f) return; e.preventDefault(); if(A.live()) f(e); }); }
    };
    function step(dt){
      if(over) return;
      timers.forEach(t=>t.s-=dt);
      const due=timers.filter(t=>t.s<=0); timers=timers.filter(t=>t.s>0); due.forEach(t=>t.fn());
    }
    function frame(t){
      if(over||!area.isConnected) return;
      const dt=Math.min(.033,(t-last)/1000||0); last=t;
      const run=!paused&&seen; if(run) step(dt); if(tick&&!over) tick(run?dt:0);
      requestAnimationFrame(frame);
    }
    build(A);
    pa=document.createElement('button'); pa.type='button'; pa.className='btn line sm jg-pa'; pa.textContent='Pausa'; pa.addEventListener('click',()=>setPause(!paused)); bar.appendChild(pa);
    A.count(); if(tick) tick(0);
    if('IntersectionObserver' in window) new IntersectionObserver(e=>{ seen=e[0].isIntersecting; if(seen) was=true; else if(was) setPause(true); }).observe(area);
    area.focus({preventScroll:true});
    requestAnimationFrame(frame);
  }
  start();
}

/* lienzo adaptable al ancho disponible */
function lienzo(A,H,label){
  const cv=document.createElement('canvas'); cv.className='jg-cv'; cv.setAttribute('role','img'); cv.setAttribute('aria-label',label); A.area.appendChild(cv);
  const cx=cv.getContext('2d');
  const C={cv,cx,W:0,H,
    fit(){ const w=Math.max(200,A.area.clientWidth||600), r=window.devicePixelRatio||1; if(w===C.W) return false; C.W=w; cv.width=Math.round(w*r); cv.height=Math.round(H*r); cv.style.height=H+'px'; cx.setTransform(r,0,0,r,0,0); return true; },
    at(e){ const b=cv.getBoundingClientRect(); return {x:(e.clientX-b.left)*C.W/b.width, y:(e.clientY-b.top)*H/b.height}; },
    box(x,y,w,h,c){ cx.fillStyle=c; cx.fillRect(x,y,w,h); },
    rr(x,y,w,h,r,fill,line){ cx.beginPath(); cx.moveTo(x+r,y); cx.arcTo(x+w,y,x+w,y+h,r); cx.arcTo(x+w,y+h,x,y+h,r); cx.arcTo(x,y+h,x,y,r); cx.arcTo(x,y,x+w,y,r); cx.closePath(); if(fill){cx.fillStyle=fill;cx.fill()} if(line){cx.strokeStyle=line;cx.lineWidth=2.5;cx.stroke()} },
    dot(x,y,r,c){ cx.fillStyle=c; cx.beginPath(); cx.arc(x,y,r,0,7); cx.fill(); },
    font(s){ cx.font='700 '+s+'px Roboto,Arial,sans-serif'; },
    lines(t,max,s){ C.font(s); const out=[]; let l=''; String(t).split(' ').forEach(w=>{ const n=l?l+' '+w:w; if(l&&cx.measureText(n).width>max){out.push(l);l=w}else l=n }); if(l) out.push(l); return out; },
    text(t,x,y,max,s,color){ const ls=C.lines(t,max,s); cx.fillStyle=color; cx.textAlign='center'; cx.textBaseline='middle'; ls.forEach((l,k)=>cx.fillText(l,x,y+(k-(ls.length-1)/2)*(s+3),max)); return ls.length*(s+3); }
  };
  C.fit(); return C;
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const CHEV={l:'M15 5l-7 7 7 7',r:'M9 5l7 7-7 7',u:'M5 15l7-7 7 7',d:'M5 9l7 7 7-7'};
const chev=(k,name)=>`<svg class="jg-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHEV[k]}"/></svg><span class="jg-sr">${name}</span>`;

/* ---------- Juegos de la unidad 1 ---------- */

/* ATRAPA EL ERROR: las tarjetas asoman; solo se golpean las señales de mala calidad
   items:[[texto, 1 si es error, explicación]] */
function topo(el,g){
  juego(el,g,{lives:3,total:g.n||12,unit:'Tarjeta'},A=>{
    const bad=shuffle(g.items.filter(x=>x[1])), fine=shuffle(g.items.filter(x=>!x[1]));
    const q=shuffle(bad.slice(0,Math.ceil(A.total*.6)).concat(fine.slice(0,Math.floor(A.total*.4))));
    A.area.innerHTML=`<div class="jg-holes">${[0,1,2,3,4,5].map(k=>`<button type="button" class="jg-hole" data-k="${k}" aria-label="Hueco ${k+1}"><span><b></b><i></i></span></button>`).join('')}</div>`;
    const holes=$$('.jg-hole',A.area); let cur=-1, left=0, max=1, prev=-1;
    A.ask('Golpea solo las señales de mala calidad','Deja pasar las buenas');
    function spawn(){
      let k; do{k=Math.floor(Math.random()*6)}while(k===prev); prev=cur=k;
      max=left=Math.max(3.4,5-A.n*.14);
      $('b',holes[k]).textContent=q[A.n][0]; holes[k].setAttribute('aria-label',q[A.n][0]); holes[k].classList.add('up');
    }
    function resolve(hit){
      const it=q[A.n], k=cur; cur=-1; holes[k].classList.remove('up');
      const ok=hit===!!it[1];
      const t=`«${it[0]}» ${it[1]?'es una señal de mala calidad':'es una señal de buena calidad'}. ${it[2]||''}`;
      if(!A.mark(ok,t)) A.later(.7,spawn);
    }
    holes.forEach((h,k)=>h.addEventListener('click',()=>{ if(A.live()&&k===cur) resolve(true); }));
    const map={}; [1,2,3,4,5,6].forEach(n=>map[n]=()=>{ if(n-1===cur) resolve(true); }); A.keys(map);
    A.loop(dt=>{ if(cur<0) return; left-=dt; $('i',holes[cur]).style.width=Math.max(0,left/max*100)+'%'; if(left<=0) resolve(false); });
    A.peek=()=>({cur,hit:cur>=0&&!!q[A.n][1]});
    A.later(.8,spawn);
  });
}

/* PIRÁMIDE INVERTIDA: se toca el bloque que corresponde a cada piso; sin reloj
   slots:[nombre de cada piso]  stories:[{name, parts:[textos en orden]}] */
function piramide(el,g){
  juego(el,g,{lives:4,total:g.stories.reduce((a,s)=>a+s.parts.length,0),unit:'Bloque'},A=>{
    A.area.innerHTML='<div class="jg-pyr"></div><div class="jg-pool"></div>';
    const pyr=$('.jg-pyr',A.area), pool=$('.jg-pool',A.area);
    let s=0, p=0, lock=false;
    function ask(){ A.ask(`Noticia ${s+1} de ${g.stories.length}: ${g.stories[s].name}`,`Toca el bloque para: ${g.slots[p]}`); $$('.jg-slot',pyr).forEach((x,k)=>x.classList.toggle('now',k===p)); }
    function story(){
      const st=g.stories[s]; p=0; lock=false;
      pyr.innerHTML=st.parts.map((_,k)=>`<div class="jg-slot" style="width:${100-k*9}%">${g.slots[k]}</div>`).join('');
      pool.innerHTML=shuffle(st.parts.map((t,k)=>k)).map(k=>`<button type="button" class="jg-pick" data-k="${k}">${st.parts[k]}</button>`).join('');
      $$('.jg-pick',pool).forEach(b=>b.addEventListener('click',()=>pick(b)));
      ask();
    }
    function pick(b){
      if(!A.live()||lock) return;
      const st=g.stories[s], ok=+b.dataset.k===p, slot=$$('.jg-slot',pyr)[p];
      const t=ok?`Ese bloque es ${g.roles[p]}.`:`Para ${g.roles[p]} iba: <b>${st.parts[p]}</b>.`;
      slot.textContent=st.parts[p]; slot.classList.remove('now'); slot.classList.add('full'); if(!ok) slot.classList.add('shown');
      $(`.jg-pick[data-k="${p}"]`,pool).remove(); p++;
      if(A.mark(ok,t)) return;
      if(p>=st.parts.length){ lock=true; A.later(1.6,()=>{ s++; story(); }); } else ask();
    }
    A.loop(()=>{});
    A.peek=()=>({p,lock});
    story();
  });
}

/* TIRO AL BLANCO: tres dianas que apenas se mecen; se toca la licencia correcta
   key:[[sigla, significado]]  targets:[nombres]  items:[[condiciones, nombre correcto, explicación]] */
function tiro(el,g){
  juego(el,g,{lives:4,total:g.items.length,unit:'Disparo'},A=>{
    const q=shuffle(g.items);
    A.area.insertAdjacentHTML('beforebegin',`<ul class="jg-key">${g.key.map(k=>`<li><b>${k[0]}</b> ${k[1]}</li>`).join('')}</ul>`);
    const C=lienzo(A,290,'Tres dianas. Toca la diana correcta, o usa las teclas 1, 2 y 3.');
    let t=0, names=[], dart=null, flash=null, lock=false;
    const R=()=>Math.min(50,C.W/6-3);
    const targets=()=>names.map((name,i)=>{ const m=RM()?0:1; return {name,r:R(),x:C.W*(i*2+1)/6+Math.sin(t*.9+i*2.1)*3*m,y:(i===1?170:105)+Math.cos(t*.8+i*1.6)*10*m}; });
    function ask(){ const right=q[A.n][1]; names=shuffle([right].concat(shuffle(g.targets.filter(x=>x!==right)).slice(0,2))); flash=null; lock=false; A.ask('Toca la diana con la licencia que cumple',q[A.n][0]); }
    function shoot(x,y){ if(!A.live()||dart||lock) return; dart={x,y,u:0}; sfx.tap(); }
    function land(){
      const d=dart; dart=null;
      const h=targets().map(o=>({o,d:Math.hypot(o.x-d.x,o.y-d.y)})).sort((a,b)=>a.d-b.d)[0];
      if(h.d>h.o.r+12) return A.note('Disparo al aire. Toca sobre una diana.');
      const it=q[A.n], ok=h.o.name===it[1];
      flash={name:h.o.name,ok}; lock=true;
      if(!A.mark(ok,ok?`<b>${it[1]}</b>: ${it[2]}`:`Diste en ${h.o.name}. Era <b>${it[1]}</b>: ${it[2]}`)) A.later(1,ask);
    }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); const p=C.at(e); shoot(p.x,p.y); });
    const map={}; [0,1,2].forEach(i=>map[i+1]=()=>{ const o=targets()[i]; shoot(o.x,o.y); }); A.keys(map);
    A.loop(dt=>{
      C.fit(); t+=dt;
      if(dart){ dart.u+=dt/.2; if(dart.u>=1) land(); }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#f4f5f8');
      targets().forEach(o=>{ const f=flash&&flash.name===o.name;
        C.box(o.x-1,0,2,o.y-o.r,'#c9ced9');
        C.dot(o.x,o.y,o.r,'#2e3340'); C.dot(o.x,o.y,o.r-4,'#fff'); C.dot(o.x,o.y,o.r-8,f?(flash.ok?'#1e9e5a':'#c0392b'):'#e07a2c'); C.dot(o.x,o.y,o.r-14,'#fff');
        const sp=o.name.indexOf('-'), a=sp<0?o.name:o.name.slice(0,sp), b=sp<0?'':o.name.slice(sp+1), s=C.W<420?11:15;
        C.text(a,o.x,o.y-(b?s*.65:0),o.r*1.5,s,'#2e3340'); if(b) C.text(b,o.x,o.y+s*.65,o.r*1.5,s,'#2e3340'); });
      C.rr(C.W/2-26,C.H-18,52,26,8,'#2e3340');
      if(dart){ const u=Math.min(1,dart.u), x=C.W/2+(dart.x-C.W/2)*u, y=C.H-16+(dart.y-C.H+16)*u; C.dot(x,y,8,'#e07a2c'); C.dot(x,y,3,'#2e3340'); }
    });
    A.peek=()=>({T:targets(),want:q[A.n]&&q[A.n][1],busy:!!dart||lock,W:C.W});
    ask();
  });
}

/* PAREJAS EN LAS NUBES: revienta de dos en dos las nubes que van juntas
   waves:[[[concepto, ejemplo] x3]] */
function nubes(el,g){
  juego(el,g,{lives:4,total:g.waves.reduce((a,w)=>a+w.length,0),unit:'Pareja'},A=>{
    A.area.innerHTML='<div class="jg-sky"></div>';
    const sky=$('.jg-sky',A.area); let w=0, t=0, C=[], sel=null, rest=0;
    A.ask('Toca dos nubes que vayan juntas','Un concepto y su ejemplo');
    function wave(){
      sel=null; sky.innerHTML='';
      C=shuffle(g.waves[w].flatMap((p,i)=>[{t:p[0],i,k:1},{t:p[1],i,k:0}]));
      rest=g.waves[w].length;
      C.forEach((c,n)=>{ c.n=n; c.el=document.createElement('button'); c.el.type='button'; c.el.className='jg-cloud'+(c.k?' key':''); c.el.textContent=c.t; c.el.addEventListener('click',()=>pick(c)); sky.appendChild(c.el); });
    }
    function pick(c){
      if(!A.live()||c.gone) return;
      if(sel===c){ sel=null; c.el.classList.remove('sel'); return; }
      if(!sel){ sel=c; c.el.classList.add('sel'); sfx.tap(); return; }
      const a=sel; sel=null; a.el.classList.remove('sel');
      if(a.i===c.i&&a.k!==c.k){
        a.gone=c.gone=true; a.el.classList.add('pop'); c.el.classList.add('pop'); rest--;
        const key=a.k?a:c, ex=a.k?c:a;
        if(!A.mark(true,`<b>${key.t}</b>: ${ex.t}.`) && !rest) A.later(1,()=>{ w++; wave(); });
      } else {
        [a,c].forEach(x=>{ x.el.classList.remove('no'); void x.el.offsetWidth; x.el.classList.add('no'); });
        A.slip(`«${a.t}» no va con «${c.t}».`);
      }
    }
    A.loop(dt=>{
      t+=dt*(RM()?0:1); const W=sky.clientWidth||600, cw=Math.min(220,W/2-16);
      C.forEach(c=>{ const col=c.n%2, row=Math.floor(c.n/2);
        const x=W/4+col*W/2-cw/2+Math.sin(t*.8+c.n*1.7)*7, y=24+row*122+(col?18:0)+Math.cos(t*.65+c.n*2.3)*8;
        c.el.style.width=cw+'px'; c.el.style.transform=`translate(${x}px,${y}px)`; });
    });
    A.peek=()=>({C:C.map(c=>({i:c.i,k:c.k,gone:!!c.gone,el:c.el})),w});
    wave();
  });
}

/* ---------- Juegos de la unidad 2 ---------- */

/* CORTES AL RITMO: el problema avanza por la línea de tiempo; se aplica la herramienta en la zona
   tools:[nombres]  items:[[problema, índice de herramienta, explicación]] */
function ritmo(el,g){
  juego(el,g,{lives:3,total:g.n||9,unit:'Problema'},A=>{
    const q=shuffle(g.items).slice(0,A.total);
    A.area.classList.add('jg-narrow');
    A.area.innerHTML=`<div class="jg-track"><div class="jg-hit"><span>Zona de edición</span></div><div class="jg-clip" hidden><b>Problema</b></div></div>`;
    const track=$('.jg-track',A.area), hit=$('.jg-hit',A.area), clip=$('.jg-clip',A.area);
    let x=0, on=false, W=0, cw=150;
    const zoneR=()=>cw*.65+30;
    function spawn(){ W=track.clientWidth||500; cw=Math.min(160,W*.5); x=W; on=true; clip.hidden=false; clip.className='jg-clip'; A.ask('¿Con qué herramienta se arregla?',q[A.n][0]); }
    function resolve(k){
      const it=q[A.n]; on=false; const ok=k===it[1];
      clip.classList.add(ok?'ok':'bad');
      const t=k<0?`Se pasó: «${it[0]}» se arregla con <b>${g.tools[it[1]]}</b>. ${it[2]||''}`:`«${it[0]}»: <b>${g.tools[it[1]]}</b>. ${it[2]||''}`;
      if(!A.mark(ok,t)) A.later(.9,spawn);
    }
    function press(k){ if(!A.live()||!on) return; if(x>zoneR()*.75) return A.note('Todavía no llega a la zona de edición.'); resolve(k); }
    const map={}; g.tools.forEach((n,k)=>{ A.btn(`${n}`,'dark jg-tool',()=>press(k)); map[k+1]=()=>press(k); }); A.keys(map);
    A.loop(dt=>{
      W=track.clientWidth||500; hit.style.width=(zoneR()+cw*.6)+'px';
      if(!on) return;
      x-=dt*(RM()?55:Math.min(110,W*.2)); clip.style.width=cw+'px'; clip.style.transform=`translateX(${x}px)`;
      if(x<-cw*.4) resolve(-1);
    });
    A.peek=()=>({on,ready:on&&x<=zoneR()*.75,k:q[A.n]&&q[A.n][1]});
    A.later(.8,spawn);
  });
}

/* ENCESTA EL FORMATO: se arrastra para apuntar y al soltar se lanza
   hoops:[3 proporciones]  items:[[situación, índice, explicación]] */
function cesta(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Tiro'},A=>{
    const q=shuffle(g.items).slice(0,A.total), G=900, RY=170;
    const C=lienzo(A,370,'Tres canastas. Arrastra para apuntar y suelta para lanzar; o usa flechas y barra espaciadora.');
    let order=shuffle([0,1,2]), aim=null, ball=null, drag=false, got=null;
    const X=i=>C.W*(i*2+1)/6, rw=()=>Math.min(70,C.W/3-20), home=()=>({x:C.W/2,y:C.H-30});
    function vel(){ const h0=home(), ay=clamp(aim.y,24,h0.y-60), vy=-Math.sqrt(2*G*(h0.y-ay)), T=-vy/G; return {vx:(aim.x-h0.x)/T,vy,T}; }
    function ask(){ order=shuffle([0,1,2]); got=null; A.ask('Encesta en el formato que conviene',q[A.n][0]); }
    function shoot(){ if(!A.live()||ball||got) return; const v=vel(), h=home(); ball={x:h.x,y:h.y,vx:v.vx,vy:v.vy}; sfx.tap(); }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(!A.live()||ball) return; drag=true; aim=C.at(e); try{C.cv.setPointerCapture(e.pointerId)}catch(_){} });
    C.cv.addEventListener('pointermove',e=>{ if(drag) aim=C.at(e); });
    C.cv.addEventListener('pointerup',e=>{ if(!drag) return; drag=false; aim=C.at(e); shoot(); });
    C.cv.addEventListener('pointercancel',()=>{ drag=false; });
    const mv=(dx,dy)=>()=>{ aim={x:clamp(aim.x+dx,0,C.W),y:clamp(aim.y+dy,24,C.H-90)}; };
    A.keys({ArrowLeft:mv(-10,0),ArrowRight:mv(10,0),ArrowUp:mv(0,-12),ArrowDown:mv(0,12),' ':shoot,Enter:shoot});
    A.btn('Lanzar','dark',shoot);
    function score(slot){
      const it=q[A.n], k=order[slot], ok=k===it[1]; got={slot,ok}; ball=null;
      if(!A.mark(ok,ok?`<b>${g.hoops[it[1]]}</b>: ${it[2]}`:`Entró en ${g.hoops[k]}. Convenía <b>${g.hoops[it[1]]}</b>: ${it[2]}`)) A.later(1,ask);
    }
    function update(dt){
      for(let n=0;n<3&&ball;n++){
        const d=dt/3, py=ball.y; ball.vy+=G*d; ball.x+=ball.vx*d; ball.y+=ball.vy*d;
        if(ball.vy>0&&py<RY&&ball.y>=RY){ const s=[0,1,2].find(i=>Math.abs(ball.x-X(i))<rw()/2-3); if(s!==undefined){ score(s); return; } }
        if(ball.y>C.H+20||ball.x<-20||ball.x>C.W+20){ ball=null; A.note('No entró.'); }
      }
    }
    A.loop(dt=>{
      if(C.fit()||!aim) aim={x:C.W/2,y:90};
      if(dt) update(dt);
      const cx=C.cx; C.box(0,0,C.W,C.H,'#f4f5f8'); C.box(0,C.H-14,C.W,14,'#d9a066');
      [0,1,2].forEach(i=>{ const x=X(i), w=rw(), f=got&&got.slot===i, name=g.hoops[order[i]], p=name.split(':').map(Number), s=34/Math.max(p[0],p[1]);
        cx.strokeStyle='#9aa1b4'; cx.lineWidth=1.5; cx.beginPath(); for(let k=0;k<=4;k++){ cx.moveTo(x-w/2+k*w/4,RY); cx.lineTo(x-w*.32+k*w*.16,RY+40); } cx.moveTo(x-w*.32,RY+40); cx.lineTo(x+w*.32,RY+40); cx.stroke();
        C.box(x-w/2,RY-3,w,6,f?(got.ok?'#1e9e5a':'#c0392b'):'#e07a2c'); C.dot(x-w/2,RY,4,'#2e3340'); C.dot(x+w/2,RY,4,'#2e3340');
        C.text(name,x,RY+58,w+14,16,'#2e3340');
        C.rr(x-p[0]*s/2,RY+88-p[1]*s/2,p[0]*s,p[1]*s,3,'#fff','#2e3340'); });
      const h=home();
      if(!ball&&!got){ const v=vel(); for(let k=1;k<=11;k++){ const tt=v.T*k/12; C.dot(h.x+v.vx*tt,h.y+v.vy*tt+G*tt*tt/2,3,'#8a93a8'); } cx.strokeStyle='#2e3340'; cx.lineWidth=2; cx.beginPath(); cx.arc(aim.x,clamp(aim.y,24,h.y-60),9,0,7); cx.stroke(); }
      const b=ball||(got?{x:X(got.slot),y:RY+18}:h);
      C.dot(b.x,b.y,11,'#e07a2c'); cx.strokeStyle='#2e3340'; cx.lineWidth=1.5; cx.beginPath(); cx.arc(b.x,b.y,11,0,7); cx.moveTo(b.x-11,b.y); cx.lineTo(b.x+11,b.y); cx.moveTo(b.x,b.y-11); cx.lineTo(b.x,b.y+11); cx.stroke();
    });
    A.peek=()=>({W:C.W,H:C.H,G,RY,slot:order.indexOf(q[A.n]&&q[A.n][1]),X:[0,1,2].map(X),home:home(),busy:!!ball||!!got,aim(x,y){aim={x,y}}});
    ask();
  });
}

/* CATAPULTA: la marca recorre el suelo; se lanza cuando está sobre la caja correcta
   items:[[enunciado, correcta, falsa, falsa, explicación]] */
function catapulta(el,g){
  juego(el,g,{lives:3,total:g.n||8,unit:'Lanzamiento'},A=>{
    const q=shuffle(g.items).slice(0,A.total), GY=250;
    const C=lienzo(A,300,'Catapulta. Toca o usa la barra espaciadora para lanzar cuando la marca esté sobre la caja.');
    let boxes=[], ph=0, shot=null, hit=null, lock=false;
    const X=i=>C.W*[.40,.63,.86][i], cw=()=>Math.min(60,C.W*.17), mark=()=>{ const u=ph%2; return C.W*.24+(C.W*.72)*(u<1?u:2-u); };
    function ask(){ boxes=shuffle([1,2,3]).map(k=>({k,t:q[A.n][k]})); hit=null; lock=false; A.ask('Lanza a la caja correcta',q[A.n][0]); }
    function fire(){ if(!A.live()||shot||lock) return; shot={tx:mark(),u:0}; sfx.tap(); }
    function land(){
      const s=shot; shot=null;
      const i=[0,1,2].find(i=>Math.abs(s.tx-X(i))<=cw()/2+5);
      if(i===undefined) return A.note('Cayó fuera de las cajas.');
      const it=q[A.n], ok=boxes[i].k===1; hit={i,ok,s:0}; lock=true;
      if(!A.mark(ok,ok?`<b>${it[1]}</b>. ${it[4]}`:`Diste en «${boxes[i].t}». Era <b>${it[1]}</b>. ${it[4]}`)) A.later(1.1,ask);
    }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); fire(); });
    A.keys({' ':fire,Enter:fire});
    A.btn('Lanzar','dark',fire);
    A.loop(dt=>{
      C.fit();
      if(!shot&&!lock) ph+=dt*(RM()?.4:.62);
      if(shot){ shot.u+=dt/.75; if(shot.u>=1) land(); }
      if(hit) hit.s+=dt;
      const cx=C.cx, w=cw(); C.box(0,0,C.W,C.H,'#e9f1fa'); C.box(0,GY,C.W,C.H-GY,'#c9d3e1'); C.box(0,GY,C.W,4,'#2e3340');
      boxes.forEach((b,i)=>{ const x=X(i), f=hit&&hit.i===i;
        cx.save(); cx.translate(x,GY-22); if(f){ cx.translate(Math.min(hit.s,.7)*40,Math.min(0,-90*hit.s+120*hit.s*hit.s)); cx.rotate(Math.min(hit.s,.7)*2.2); }
        C.rr(-w/2,-22,w,44,6,f?(hit.ok?'#1e9e5a':'#c0392b'):'#d98b4a','#2e3340'); cx.strokeStyle='#2e3340'; cx.lineWidth=2; cx.beginPath(); cx.moveTo(-w/2+5,-17); cx.lineTo(w/2-5,17); cx.moveTo(w/2-5,-17); cx.lineTo(-w/2+5,17); cx.stroke(); cx.restore();
        const lw=Math.min(130,C.W*.23-4), s=C.W<420?11:14, n=C.lines(b.t,lw-8,s).length, bh=n*(s+3)+12, ly=GY-62-(i===1?52:0);
        C.rr(x-lw/2,ly-bh/2,lw,bh,8,'#fff','#2e3340'); C.text(b.t,x,ly,lw-8,s,'#2e3340'); });
      const bx=Math.max(26,C.W*.08);
      C.box(bx-14,GY-12,30,12,'#2e3340'); C.dot(bx-9,GY,7,'#2e3340'); C.dot(bx+11,GY,7,'#2e3340');
      cx.strokeStyle='#8a5a2b'; cx.lineWidth=6; cx.beginPath(); cx.moveTo(bx,GY-10); cx.lineTo(shot?bx+16:bx-14,GY-40); cx.stroke();
      if(shot){ const u=Math.min(1,shot.u); C.dot(bx+(shot.tx-bx)*u,(GY-40)+18*u-4*150*u*(1-u),10,'#e07a2c'); }
      else { C.dot(bx-14,GY-46,10,'#e07a2c');
        if(!lock){ const m=mark(); cx.fillStyle='#e07a2c'; cx.beginPath(); cx.moveTo(m,GY+8); cx.lineTo(m-10,GY+26); cx.lineTo(m+10,GY+26); cx.closePath(); cx.fill(); C.box(m-1,GY-6,2,14,'#e07a2c'); } }
    });
    A.peek=()=>({mark:mark(),want:X(boxes.findIndex(b=>b.k===1)),busy:!!shot||lock,w:cw()});
    ask();
  });
}

/* FOTÓGRAFO CON PERMISO: se mueve el encuadre y la foto solo puede incluir a quienes autorizaron
   yes:[etiquetas con permiso]  no:[etiquetas sin permiso, explicación] */
function foto(el,g){
  const body=c=>`<svg viewBox="0 0 44 90" aria-hidden="true"><circle cx="22" cy="15" r="13" fill="#e9b48a"/><path d="M9 13c0-12 26-14 26 0-8-5-18-5-26 0z" fill="#2e3340"/><circle cx="17" cy="16" r="1.8" fill="#2e3340"/><circle cx="27" cy="16" r="1.8" fill="#2e3340"/><path d="M17 22q5 4 10 0" fill="none" stroke="#2e3340" stroke-width="1.6"/><rect x="7" y="30" width="30" height="34" rx="11" fill="${c}"/><rect x="12" y="60" width="8" height="28" rx="4" fill="#2e3340"/><rect x="24" y="60" width="8" height="28" rx="4" fill="#2e3340"/></svg>`;
  juego(el,g,{lives:3,total:g.n||6,unit:'Foto'},A=>{
    A.area.innerHTML='<div class="jg-scene"><div class="jg-view"></div></div>';
    const sc=$('.jg-scene',A.area), view=$('.jg-view',A.area);
    let P=[], fx=.5, lock=false, drag=false;
    A.ask('Encuadra solo a quienes puedes publicar','Mueve el marco y toma la foto');
    const fw=()=>(sc.clientWidth||600)<420?.4:.3;
    /* cada persona camina en su mitad: así las etiquetas de una misma fila nunca se enciman */
    const range=side=>{ const W=sc.clientWidth||600, lo=Math.max(.08,39/W), gap=80/W; return side?[.5+gap/2,1-lo]:[lo,.5-gap/2]; };
    function scene(){
      P.forEach(p=>p.el.remove()); lock=false; view.className='jg-view';
      const yes=shuffle(g.yes).slice(0,2).map(t=>({t,ok:true})), no=shuffle(g.no).slice(0,2).map(t=>({t,ok:false}));
      const cols=shuffle(['#e07a2c','#565d6e','#3b7dc4','#2f9e5e']);
      P=shuffle(yes.concat(no)).map((p,i)=>{ p.side=i<2?0:1; const r=range(p.side); p.x=r[0]+Math.random()*(r[1]-r[0]); p.v=(Math.random()<.5?-1:1)*(.035+Math.random()*.05); p.el=document.createElement('div'); p.el.className='jg-p'+(i%2?' back':''); p.el.innerHTML=body(cols[i])+`<small>${p.t}</small>`; sc.insertBefore(p.el,view); return p; });
    }
    const inside=()=>P.filter(p=>Math.abs(p.x-fx)<=fw()/2);
    function snap(){
      if(!A.live()||lock) return;
      const got=inside(); if(!got.length) return A.note('La foto salió vacía.');
      const bad=got.filter(p=>!p.ok), ok=!bad.length; lock=true; view.classList.add(ok?'ok':'bad');
      const list=a=>a.map(p=>`«${p.t}»`).join(' y ');
      if(!A.mark(ok,ok?`Puedes publicarla: salió ${list(got)}.`:`Salió ${list(bad)}: sin permiso esa foto no se publica.`)) A.later(1.3,scene);
    }
    function move(e){ const b=sc.getBoundingClientRect(); fx=clamp((e.clientX-b.left)/b.width,fw()/2,1-fw()/2); }
    sc.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(!A.live()) return; drag=true; move(e); try{sc.setPointerCapture(e.pointerId)}catch(_){} });
    sc.addEventListener('pointermove',e=>{ if(drag&&A.live()) move(e); });
    ['pointerup','pointercancel'].forEach(n=>sc.addEventListener(n,()=>drag=false));
    const nudge=d=>()=>{ fx=clamp(fx+d,fw()/2,1-fw()/2); };
    A.btn(chev('l','Mover marco a la izquierda'),'line sm',nudge(-.08)); A.btn('Tomar foto','dark',snap); A.btn(chev('r','Mover marco a la derecha'),'line sm',nudge(.08));
    A.keys({ArrowLeft:nudge(-.05),ArrowRight:nudge(.05),' ':snap,Enter:snap});
    A.loop(dt=>{
      if(!lock) P.forEach(p=>{ const r=range(p.side); p.x+=p.v*dt*(RM()?.5:1); if(p.x<r[0]){p.x=r[0];p.v=Math.abs(p.v)} if(p.x>r[1]){p.x=r[1];p.v=-Math.abs(p.v)} });
      const f=fw(); fx=clamp(fx,f/2,1-f/2); view.style.left=(fx-f/2)*100+'%'; view.style.width=f*100+'%';
      P.forEach(p=>p.el.style.left=p.x*100+'%');
    });
    A.peek=()=>({P:P.map(p=>({x:p.x,ok:p.ok})),fw:fw(),lock,aim(x){fx=x}});
    scene();
  });
}

/* ---------- Juegos de la unidad 3 ---------- */

/* PESCA DE OPERADORES: se mueve la lancha y baja el anzuelo
   items:[[necesidad, operador correcto, explicación]] */
function pesca(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Pesca'},A=>{
    const q=shuffle(g.items).slice(0,A.total);
    const C=lienzo(A,350,'Mar con peces. Toca el agua para lanzar el anzuelo en ese punto, o usa flechas y barra espaciadora.');
    let F=[], bx=300, tx=300, hy=0, st='idle', fish=null, t=0;
    const TOP=62, HOOK0=70;
    function school(){
      const right=q[A.n][1], others=shuffle(g.items.map(x=>x[1]).filter(x=>x!==right)).slice(0,3);
      F=shuffle([right].concat(others)).map((name,i)=>{ C.font(13); const w=Math.min(C.cx.measureText(name).width+30,C.W-30);
        return {name,w,x:w/2+Math.random()*(C.W-w),y:122+i*60,v:(i%2?-1:1)*(22+Math.random()*26)*(RM()?.5:1)}; });
      fish=null; hy=HOOK0; st='idle'; A.ask('Pesca el operador que resuelve',q[A.n][0]);
    }
    function cast(x){ if(!A.live()||st!=='idle') return; if(x!==undefined) tx=clamp(x,14,C.W-14); st='move'; sfx.tap(); }
    function land(){
      const it=q[A.n], f=fish, ok=f.name===it[1]; st='wait';
      if(!A.mark(ok,ok?`<b>${it[1]}</b>: ${it[2]}`:`Pescaste ${f.name}. Servía <b>${it[1]}</b>: ${it[2]}`)) A.later(.9,school);
    }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); cast(C.at(e).x); });
    const mv=d=>()=>{ if(st==='idle'){ bx=tx=clamp(bx+d,14,C.W-14); } };
    A.keys({ArrowLeft:mv(-22),ArrowRight:mv(22),' ':()=>cast(),ArrowDown:()=>cast(),Enter:()=>cast()});
    A.btn(chev('l','Mover lancha a la izquierda'),'line sm',mv(-30)); A.btn('Lanzar','dark',()=>cast()); A.btn(chev('r','Mover lancha a la derecha'),'line sm',mv(30));
    function update(dt){
      t+=dt;
      F.forEach(f=>{ if(f===fish) return; f.x+=f.v*dt; if(f.x<f.w/2){f.x=f.w/2;f.v=Math.abs(f.v)} if(f.x>C.W-f.w/2){f.x=C.W-f.w/2;f.v=-Math.abs(f.v)} });
      if(st==='move'){ const d=tx-bx, s=420*dt; if(Math.abs(d)<=s){bx=tx;st='drop'} else bx+=Math.sign(d)*s; }
      else if(st==='drop'){ hy+=250*dt; const f=F.find(f=>Math.abs(bx-f.x)<f.w/2-4&&Math.abs(hy-f.y)<14); if(f){fish=f;st='reel'} else if(hy>=C.H-8) st='reel'; }
      else if(st==='reel'){ hy-=330*dt; if(fish){fish.x=bx;fish.y=hy+10} if(hy<=HOOK0){ hy=HOOK0; if(fish) land(); else st='idle'; } }
    }
    A.loop(dt=>{
      if(C.fit()){ bx=tx=C.W/2; school(); }
      if(dt) update(dt);
      const cx=C.cx; C.box(0,0,C.W,C.H,'#eef4fb'); C.box(0,TOP,C.W,C.H-TOP,'#bcd9f0'); C.box(0,C.H-10,C.W,10,'#d9c08f');
      cx.strokeStyle='#fff'; cx.lineWidth=2; cx.beginPath(); for(let x=-30+(t*14)%30;x<C.W+30;x+=30){ cx.moveTo(x,TOP+4); cx.quadraticCurveTo(x+7,TOP-3,x+15,TOP+4); } cx.stroke();
      cx.strokeStyle='#2e3340'; cx.lineWidth=1.5; cx.beginPath(); cx.moveTo(bx,28); cx.lineTo(bx,hy); cx.stroke();
      cx.lineWidth=3; cx.beginPath(); cx.arc(bx-5,hy,5,0,Math.PI); cx.stroke();
      cx.fillStyle='#2e3340'; cx.beginPath(); cx.moveTo(bx-44,TOP-16); cx.lineTo(bx+44,TOP-16); cx.lineTo(bx+28,TOP+6); cx.lineTo(bx-28,TOP+6); cx.closePath(); cx.fill();
      C.dot(bx-18,TOP-32,8,'#e9b48a'); C.box(bx-26,TOP-25,16,10,'#e07a2c'); cx.strokeStyle='#8a5a2b'; cx.lineWidth=3; cx.beginPath(); cx.moveTo(bx-12,TOP-20); cx.lineTo(bx,28); cx.stroke();
      F.forEach(f=>{ const d=f.v>0?1:-1, c=f===fish?'#e07a2c':'#2e3340';
        cx.fillStyle=c; cx.beginPath(); cx.moveTo(f.x-d*(f.w/2-4),f.y); cx.lineTo(f.x-d*(f.w/2+14),f.y-13); cx.lineTo(f.x-d*(f.w/2+14),f.y+13); cx.closePath(); cx.fill();
        C.rr(f.x-f.w/2,f.y-17,f.w,34,17,'#fff',c); C.text(f.name,f.x,f.y+1,f.w-14,13,'#2e3340'); C.dot(f.x+d*(f.w/2-7),f.y-7,2.4,c); });
    });
    A.peek=()=>({F:F.map(f=>({name:f.name,x:f.x,y:f.y,v:f.v,w:f.w})),want:q[A.n]&&q[A.n][1],st,bx,cast});
    bx=tx=C.W/2; school();
  });
}

/* PORTERO DE FUENTES: se atajan las dudosas y se dejan entrar las confiables
   items:[[fuente, 1 si es dudosa, explicación]] */
function portero(el,g){
  juego(el,g,{lives:3,total:g.n||9,unit:'Fuente'},A=>{
    const bad=shuffle(g.items.filter(x=>x[1])), fine=shuffle(g.items.filter(x=>!x[1]));
    const q=shuffle(bad.slice(0,Math.ceil(A.total/2)).concat(fine.slice(0,Math.floor(A.total/2))));
    const C=lienzo(A,350,'Portería. Arrastra al portero, o usa las flechas.');
    let kx=300, ball=null, res=null, drag=false;
    const kw=()=>Math.min(100,C.W*.3), LY=292;
    function kick(){ res=null; ball={sx:C.W*(.3+Math.random()*.4),tx:26+Math.random()*(C.W-52),u:0}; A.ask('Ataja la fuente dudosa; deja entrar la confiable',q[A.n][0]); }
    function arrive(){
      const it=q[A.n], blocked=Math.abs(ball.tx-kx)<kw()/2+10, ok=blocked===!!it[1];
      res={blocked,ok,x:ball.tx}; ball=null;
      const t=`«${it[0]}» ${it[1]?'es dudosa':'es confiable'}. ${it[2]||''}`;
      if(!A.mark(ok,t)) A.later(1.1,kick);
    }
    const set=x=>{ kx=clamp(x,kw()/2,C.W-kw()/2); };
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(!A.live()) return; drag=true; set(C.at(e).x); try{C.cv.setPointerCapture(e.pointerId)}catch(_){} });
    C.cv.addEventListener('pointermove',e=>{ if(A.live()&&(drag||e.pointerType==='mouse')) set(C.at(e).x); });
    ['pointerup','pointercancel'].forEach(n=>C.cv.addEventListener(n,()=>drag=false));
    A.btn(chev('l','Mover portero a la izquierda'),'dark',()=>set(kx-Math.max(50,C.W*.16))); A.btn(chev('r','Mover portero a la derecha'),'dark',()=>set(kx+Math.max(50,C.W*.16)));
    A.keys({ArrowLeft:()=>set(kx-34),ArrowRight:()=>set(kx+34)});
    A.loop(dt=>{
      if(C.fit()) kx=C.W/2;
      if(ball){ ball.u+=dt/(RM()?6:4.4); if(ball.u>=1) arrive(); }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#4c9f63'); for(let k=0;k<7;k+=2) C.box(0,k*50,C.W,50,'#55aa6c');
      cx.strokeStyle='#fff'; cx.lineWidth=2; cx.beginPath(); cx.arc(C.W/2,20,46,0,Math.PI); cx.stroke();
      C.box(8,LY+16,C.W-16,40,'#e9f1fa'); cx.strokeStyle='#c3cddd'; cx.lineWidth=1; cx.beginPath(); for(let x=8;x<C.W-8;x+=14){cx.moveTo(x,LY+16);cx.lineTo(x,LY+56)} cx.moveTo(8,LY+36); cx.lineTo(C.W-8,LY+36); cx.stroke();
      C.box(6,LY+12,C.W-12,6,'#fff');
      const k=kw();
      C.dot(kx,LY-22,11,'#e9b48a'); C.rr(kx-17,LY-12,34,26,8,'#e07a2c','#2e3340');
      cx.strokeStyle='#e07a2c'; cx.lineWidth=9; cx.lineCap='round'; cx.beginPath(); cx.moveTo(kx-15,LY-4); cx.lineTo(kx-k/2+8,LY-12); cx.moveTo(kx+15,LY-4); cx.lineTo(kx+k/2-8,LY-12); cx.stroke(); cx.lineCap='butt';
      C.dot(kx-k/2+6,LY-12,8,'#fff'); C.dot(kx+k/2-6,LY-12,8,'#fff');
      const draw=(x,y,r)=>{ C.dot(x,y,r,'#fff'); cx.strokeStyle='#2e3340'; cx.lineWidth=2; cx.beginPath(); cx.arc(x,y,r,0,7); cx.stroke(); C.text('?',x,y+1,r*2,Math.round(r),'#2e3340'); };
      if(ball){ const u=ball.u, x=ball.sx+(ball.tx-ball.sx)*u, y=34+(LY-14-34)*u*u*.55+(LY-48)*u*.45; draw(x,Math.min(y,LY-10),10+u*11);
        C.box(ball.tx-16,LY+4,32,4,'rgba(255,255,255,.75)'); }
      if(res){ draw(res.x,res.blocked?LY-38:LY+34,20); C.rr(C.W/2-90,120,180,38,10,res.ok?'#1e9e5a':'#c0392b'); C.text(res.blocked?'Atajada':'Entró',C.W/2,139,170,17,'#fff'); }
    });
    A.peek=()=>({tx:ball&&ball.tx,bad:!!(q[A.n]&&q[A.n][1]),W:C.W,set,kw:kw()});
    kx=C.W/2; A.later(.8,kick);
  });
}

/* MENSAJERO DE TRÁMITES: la moto cambia de carril hacia la institución correcta
   places:[nombres]  items:[[pedido, índice, explicación]] */
function moto(el,g){
  juego(el,g,{lives:3,total:g.n||8,unit:'Entrega'},A=>{
    const q=shuffle(g.items).slice(0,A.total);
    const C=lienzo(A,370,'Calle de tres carriles. Toca un carril o usa las flechas.');
    let lane=1, px=0, gate=null, road=0, flash=null;
    const X=i=>C.W*(i*2+1)/6, MY=320;
    function send(){ const it=q[A.n]; const others=shuffle(g.places.map((_,k)=>k).filter(k=>k!==it[1])).slice(0,2); gate={y:-36,k:shuffle([it[1]].concat(others))}; flash=null; A.ask('Lleva el trámite a su destino',it[0]); }
    function arrive(){
      const it=q[A.n], k=gate.k[lane], ok=k===it[1]; flash={lane,ok,k:gate.k}; gate=null;
      if(!A.mark(ok,ok?`<b>${g.places[it[1]]}</b> ${it[2]}`:`Llegaste a ${g.places[k]}. Lo correcto: <b>${g.places[it[1]]}</b> ${it[2]}`)) A.later(.9,send);
    }
    const go=l=>{ lane=clamp(l,0,2); sfx.tap(); };
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(A.live()) go(Math.floor(C.at(e).x/(C.W/3))); });
    A.btn(chev('l','Carril izquierdo'),'dark',()=>go(lane-1)); A.btn(chev('r','Carril derecho'),'dark',()=>go(lane+1));
    A.keys({ArrowLeft:()=>go(lane-1),ArrowRight:()=>go(lane+1),1:()=>go(0),2:()=>go(1),3:()=>go(2)});
    function sign(i,y,name,c){ const w=C.W/3-10, s=C.W<420?11:15; C.rr(X(i)-w/2,y-27,w,54,10,c,'#2e3340'); C.text(name,X(i),y+1,w-8,s,c==='#fff'?'#2e3340':'#fff'); }
    A.loop(dt=>{
      if(C.fit()) px=X(lane);
      road=(road+dt*(gate?150:60))%48; px+=(X(lane)-px)*Math.min(1,dt*14);
      if(gate){ gate.y+=dt*(RM()?52:72); if(gate.y>=MY-46) arrive(); }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#565d6e'); C.box(0,0,4,C.H,'#fff'); C.box(C.W-4,0,4,C.H,'#fff');
      [1,2].forEach(k=>{ for(let y=-48+road;y<C.H;y+=48) C.box(C.W*k/3-2,y,4,26,'#f2c14e'); });
      if(gate) gate.k.forEach((k,i)=>sign(i,gate.y,g.places[k],'#fff'));
      if(flash) flash.k.forEach((k,i)=>sign(i,MY-52,g.places[k],i===flash.lane?(flash.ok?'#1e9e5a':'#c0392b'):'#fff'));
      C.rr(px-6,MY-16,12,18,5,'#1e2129'); C.rr(px-6,MY+24,12,18,5,'#1e2129');
      C.rr(px-13,MY-4,26,36,9,'#e07a2c','#2e3340'); C.box(px-19,MY-6,38,5,'#2e3340');
      C.rr(px-12,MY+16,24,18,4,'#fff','#2e3340'); C.dot(px,MY+6,9,'#2e3340');
    });
    A.peek=()=>({lane,want:gate?gate.k.indexOf(q[A.n][1]):-1,go});
    px=X(1); A.later(.8,send);
  });
}

/* CULEBRITA DEL BIENESTAR: come la letra del hábito saludable
   good:[hábitos]  bad:[señales de alerta] */
function culebra(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Ronda'},A=>{
    const aw=A.area.clientWidth||600, side=Math.min(30,Math.floor(Math.max(200,aw)/(aw<420?11:15)));
    const C=lienzo(A,side*11,'Tablero de la culebrita. Usa las flechas o toca hacia donde quieres girar.');
    const goods=shuffle(g.good), bads=shuffle(g.bad), ROWS=11;
    let cols=15, cell=30, ox=0, oy=0, body=[], dir=[1,0], queue=[], foods=[], acc=0, wait=3.5, grow=0;
    function layout(){ cols=C.W<420?11:15; cell=Math.min(30,Math.floor(C.W/cols)); ox=(C.W-cols*cell)/2; oy=(C.H-ROWS*cell)/2; body=[[3,5],[2,5],[1,5]]; dir=[1,0]; queue=[]; }
    const mod=(a,n)=>((a%n)+n)%n;
    function serve(){
      const h=body[0], pick=[{t:goods[A.n%goods.length],good:true},{t:bads[(A.n*2)%bads.length],good:false},{t:bads[(A.n*2+1)%bads.length],good:false}];
      foods=[];
      shuffle(pick).forEach((f,i)=>{ let p,n=0; do{ p=[Math.floor(Math.random()*cols),Math.floor(Math.random()*ROWS)]; n++; }
        while(n<400&&(body.some(b=>b[0]===p[0]&&b[1]===p[1])||foods.some(o=>Math.abs(o.p[0]-p[0])+Math.abs(o.p[1]-p[1])<4)||Math.abs(p[0]-h[0])+Math.abs(p[1]-h[1])<4||(dir[0]?p[1]===h[1]:p[0]===h[0])));
        f.p=p; f.l='ABC'[i]; foods.push(f); });
      A.ask('Come la letra del hábito saludable',`<ul class="jg-legend">${foods.map(f=>`<li><i>${f.l}</i>${f.t}</li>`).join('')}</ul>`);
    }
    function turn(d){ if(!A.live()) return; const last=queue.length?queue[queue.length-1]:dir; if((d[0]&&last[0])||(d[1]&&last[1])) { wait=0; return; } if(queue.length<2) queue.push(d); wait=0; }
    function move(){
      if(queue.length) dir=queue.shift();
      const h=[mod(body[0][0]+dir[0],cols),mod(body[0][1]+dir[1],ROWS)];
      body.unshift(h); if(grow>0) grow--; else body.pop();
      const f=foods.find(f=>f.p[0]===h[0]&&f.p[1]===h[1]);
      if(f){ const right=foods.find(x=>x.good); if(f.good) grow+=2;
        if(!A.mark(f.good,f.good?`«${f.t}» es un hábito saludable.`:`«${f.t}» es una señal de alerta. Lo saludable era «${right.t}».`)){ serve(); acc=-1.2; } }
    }
    const U=[0,-1],D=[0,1],L=[-1,0],R=[1,0];
    A.keys({ArrowUp:()=>turn(U),ArrowDown:()=>turn(D),ArrowLeft:()=>turn(L),ArrowRight:()=>turn(R)});
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); const p=C.at(e), h=body[0], dx=p.x-(ox+(h[0]+.5)*cell), dy=p.y-(oy+(h[1]+.5)*cell); if(dir[0]) turn(dy<0?U:D); else turn(dx<0?L:R); });
    A.bar.classList.add('jg-pad');
    A.btn(chev('l','Izquierda'),'dark',()=>turn(L)); A.btn(chev('u','Arriba'),'dark',()=>turn(U)); A.btn(chev('d','Abajo'),'dark',()=>turn(D)); A.btn(chev('r','Derecha'),'dark',()=>turn(R));
    A.loop(dt=>{
      if(C.fit()){ layout(); serve(); }
      if(dt){ if(wait>0) wait-=dt; else { acc+=dt; const s=RM()?.45:.3; while(acc>=s&&A.live()){ acc-=s; move(); } } }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#e6e8ee');
      for(let x=0;x<cols;x++) for(let y=0;y<ROWS;y++) C.box(ox+x*cell,oy+y*cell,cell,cell,(x+y)%2?'#f4f5f8':'#fff');
      body.forEach((b,i)=>{ C.rr(ox+b[0]*cell+1.5,oy+b[1]*cell+1.5,cell-3,cell-3,7,i?'#565d6e':'#2e3340'); });
      const h=body[0]; C.dot(ox+(h[0]+.5)*cell+dir[0]*4-dir[1]*5,oy+(h[1]+.5)*cell+dir[1]*4-dir[0]*5,3,'#fff'); C.dot(ox+(h[0]+.5)*cell+dir[0]*4+dir[1]*5,oy+(h[1]+.5)*cell+dir[1]*4+dir[0]*5,3,'#fff');
      foods.forEach(f=>{ const x=ox+(f.p[0]+.5)*cell, y=oy+(f.p[1]+.5)*cell; C.dot(x,y,cell/2,'#e07a2c'); C.text(f.l,x,y+1,cell,Math.round(cell*.6),'#fff'); });
    });
    layout(); serve();
    A.peek=()=>({head:body[0],dir,cols,ROWS,foods:foods.map(f=>({p:f.p,good:f.good})),turn,wait});
  });
}

/* ============================================================
   Una ilustración propia por semana (dentro de app.js). Se coloca
   en el desarrollo del contenido, después de la primera sección.
   Clave: id de la semana. Cada una: [pie de figura, () => dibujo].
   Lienzo 640 × 360. Colores: naranja, gris pizarra y blanco.
   ============================================================ */
const iS='#2e3340', iO='#e07a2c', iL='#fff3e8', iG='#566074', iM='#aab0be', iP='#eef0f4', iW='#fff', iSk='#f6c9a0';
const iT=(x,y,t,fs,fill,anchor,w)=>`<text x="${x}" y="${y}" font-size="${fs||18}" fill="${fill||iS}" text-anchor="${anchor||'middle'}" font-weight="${w||700}" font-family="Roboto,Segoe UI,Arial,sans-serif">${t}</text>`;
const iR=(x,y,w,h,fill,r,st,sw,extra)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r===undefined?10:r}" fill="${fill}"${st?` stroke="${st}" stroke-width="${sw||3}"`:''} ${extra||''}/>`;
const iC=(x,y,r,fill,st,sw)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${st?` stroke="${st}" stroke-width="${sw||3}"`:''}/>`;
const iP_=(d,fill,st,sw,extra)=>`<path d="${d}" fill="${fill||'none'}"${st?` stroke="${st}" stroke-width="${sw||3}" stroke-linecap="round" stroke-linejoin="round"`:''} ${extra||''}/>`;
const iA=(d,c)=>iP_(d,'none',c||iO,4,'marker-end="url(#iah)"');
const iIc=(n,x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s/100})">${ART.ICON[n]||''}</g>`;
const iLines=(x,y,w,n,gap,c)=>Array.from({length:n},(_,i)=>iR(x,y+i*(gap||12),i===n-1?w*.6:w,5,c||iM,2.5)).join('');
const iCheck=(x,y,ok)=>iC(x,y,12,ok?iO:iG)+iP_(ok?`M${x-6} ${y}l4 5 8-9`:`M${x-5} ${y-5}l10 10M${x+5} ${y-5}l-10 10`,'none',iW,3);
/* persona sencilla: (x,y) es el centro de la cabeza */
const iMan=(x,y,s,shirt)=>`<g transform="translate(${x} ${y}) scale(${s||1})">${iP_('M-34 82q0-52 34-52t34 52z',shirt||iO,iS,3)}${iC(0,0,24,iSk,iS,3)}${iP_('M-24 -2q0-30 25-28t23 28q-10-14-24-12t-24 12z',iS)}${iC(-8,1,2.6,iS)}${iC(8,1,2.6,iS)}${iP_('M-7 11q7 6 14 0','none',iS,2.4)}</g>`;
const iScreen=(x,y,w,h)=>iR(x,y,w,h,iS,10)+iR(x+8,y+8,w-16,h-16,iW,4)+iR(x+w/2-12,y+h,24,18,iG,2)+iR(x+w/2-44,y+h+16,88,8,iS,4);
const iPhone=(x,y,w,h)=>iR(x,y,w,h,iS,16)+iR(x+6,y+14,w-12,h-30,iW,5)+iC(x+w/2,y+h-8,3.5,iW);
const iTag=(x,y,w,t,fill,col,fs)=>iR(x-w/2,y-18,w,28,fill||iS,14)+iT(x,y+2,t,fs||16,col||iW);

const ILLUS = {
'u1-semana-1':['El contenido se produce en distintos equipos y llega a un mismo sitio.',()=>
  iR(225,14,190,62,iO,31)+iT(320,53,'Sitio del liceo',22,iW)+
  iA('M120 148Q130 70 215 50')+iA('M320 150V86')+iA('M522 140Q510 66 425 48')+
  iScreen(40,155,170,112)+iLines(64,180,122,4,16)+iR(70,300,110,10,iM,5)+
  iPhone(270,160,100,140)+iR(284,184,72,46,iL,6)+iIc('image',294,182,52)+iLines(284,242,72,3,12)+
  iPhone(488,150,70,140)+iC(523,205,22,iL)+iIc('camera',503,185,40)+iLines(500,240,46,3,12)+
  iT(125,340,'Escribir y editar')+iT(320,340,'Leer y mostrar')+iT(523,340,'Capturar')],
'u1-semana-2':['Cada tipo de contenido tiene herramientas propias.',()=>
  [['document','Texto','Writer · Docs'],['image','Imagen','GIMP · Canva'],['mic','Audio','Audacity'],['film','Video','Kdenlive'],['globe','Web','Google Sites']].map((x,i)=>{
    const cx=i<3?110+i*210:215+(i-3)*210, cy=i<3?20:192;
    return iR(cx-92,cy,184,150,i%2?iP:iL,16)+iIc(x[0],cx-36,cy+10,72)+iT(cx,cy+108,x[1],21)+iT(cx,cy+134,x[2],16,iG,'middle',400)}).join('')],
'u1-semana-3':['Un buen contenido se revisa desde cuatro lados.',()=>
  iScreen(215,70,210,190)+iR(235,92,170,26,iO,4)+iR(235,128,80,60,iL,4)+iIc('image',245,128,60)+iLines(325,132,80,5,12)+iLines(235,200,170,4,12)+
  [[100,72,'Exactitud','¿Es verdad?'],[540,72,'Usabilidad','¿Es fácil?'],[100,252,'Accesibilidad','¿Es para todos?'],[540,252,'Diseño','¿Se entiende?']].map(b=>
    iR(b[0]-88,b[1]-34,176,76,iW,14,iO)+iT(b[0],b[1]-4,b[2],19)+iT(b[0],b[1]+24,b[3],16,iG,'middle',400)).join('')+
  iP_('M190 76L214 100M450 76L426 100M190 250L214 232M450 250L426 232','none',iO,4)],
'u1-semana-4':['Patrón de lectura en «F»: lo naranja es lo que más se mira.',()=>
  iR(130,10,380,340,iW,14,iS)+iR(130,10,380,32,iS,14)+iR(130,30,380,12,iS,0)+[0,1,2].map(i=>iC(150+i*18,26,5,iM)).join('')+
  iR(154,62,320,24,iO,6)+iR(154,96,250,12,iO,6,null,0,'opacity=".8"')+iLines(154,122,330,4,14,iP)+
  iR(154,188,230,22,iO,6,null,0,'opacity=".85"')+iR(154,218,150,12,iO,6,null,0,'opacity=".6"')+
  iR(154,244,26,90,iO,6,null,0,'opacity=".55"')+iLines(192,248,290,7,13,iP)+
  iT(66,80,'Titular',19)+iA('M100 74H146')+iT(66,205,'Subtítulo',19)+iA('M112 199H146')+iT(66,292,'Inicio de',17)+iT(66,314,'cada línea',17)+iA('M112 298H146')+
  iC(574,110,34,iL,iS)+iP_('M550 110q24-24 48 0-24 24-48 0z',iW,iS,3)+iC(574,110,8,iS)+iT(574,172,'El ojo',17)+iT(574,194,'escanea',17)],
'u1-semana-5':['El mismo hecho se puede contar con distintos géneros.',()=>
  iR(14,16,612,328,iW,10,iS)+iT(320,52,'VOCES TEC',30,iS,'middle',900)+iR(30,66,580,4,iS,0)+
  [['Noticia','Qué pasó','document'],['Crónica','Cómo se vivió','calendar'],['Entrevista','Quién lo cuenta','mic'],['Editorial','Qué pensamos','megaphone']].map((g,i)=>{const x=28+i*147;
    return iR(x,86,138,40,i%2?iS:iO,8)+iT(x+69,113,g[0],19,iW)+iIc(g[2],x+33,136,72)+iT(x+69,236,g[1],16)+iLines(x+10,254,118,6,13,iM)+(i?iR(x-5,86,2,250,iM,0):'')}).join('')],
'u1-semana-6':['La netiqueta cambia cómo se recibe un mensaje.',()=>
  iMan(52,58,1,iG)+iR(100,24,470,86,iP,18)+iT(126,62,'¡¡MÁNDAME LA TAREA YA!!',23,iS,'start',900)+iT(126,94,'Gritos, exigencia y sin saludo',16,iG,'start',400)+iCheck(590,66,false)+
  iMan(588,176,1,iO)+iR(66,142,470,106,iL,18,iO)+iT(92,178,'Hola, Ana. ¿Me compartes la guía',20,iS,'start')+iT(92,204,'cuando puedas? ¡Gracias!',20,iS,'start')+iT(92,232,'Saludo, petición clara y respeto',16,iG,'start',400)+iCheck(44,194,true)+
  iR(66,272,508,70,iS,16)+iT(320,303,'Antes de enviar: ¿se lo diría así',19,iW)+iT(320,328,'si estuviera frente a mí?',19,iW)],
'u1-semana-7':['Cada metadato aparece en un lugar del resultado.',()=>
  iR(20,20,400,320,iW,14,iM)+iR(40,36,360,36,iP,18)+iIc('magnifier',48,40,28)+iT(86,60,'robótica liceo',17,iG,'start',400)+
  iT(42,112,'vocestec.edu.gt › feria',15,iG,'start',400)+iT(42,142,'Feria de robótica 2027',23,iO,'start')+iLines(42,160,330,3,14,iM)+
  iR(42,222,130,96,iL,8)+iIc('image',70,228,74)+iLines(188,232,200,5,16,iP)+
  [[106,'Dirección'],[138,'Título'],[176,'Descripción'],[270,'Texto alternativo']].map((a,i)=>iA(`M446 ${a[0]}H${i===3?180:i===0?232:i===1?320:392}`,iS)+iR(450,a[0]-18,178,34,i===1?iO:iS,17)+iT(539,a[0]+5,a[1],16,iW)).join('')],
'u1-semana-8':['El DNS traduce el nombre que escribes en la dirección del servidor.',()=>
  iR(60,18,520,54,iW,27,iS)+iIc('lock',74,27,36)+iT(124,53,'https://',22,iG,'start')+iT(214,53,'www.vocestec.edu.gt',22,iS,'start')+iT(450,53,'/noticias',22,iO,'start')+
  iMan(80,170,1.1,iO)+iT(80,296,'Tú escribes',17)+iT(80,318,'el nombre',17)+
  iR(250,130,140,150,iL,14,iS)+iR(250,130,26,150,iO,6)+iT(333,168,'DNS',28)+iLines(290,188,82,5,16,iG)+iT(320,318,'busca el número',17)+
  [0,1,2].map(i=>iR(500,130+i*52,100,44,iS,8)+iC(520,152+i*52,6,iO)+iR(540,148+i*52,46,7,iM,3)).join('')+iT(550,318,'203.0.113.10',18,iO)+
  iA('M140 200H240')+iA('M400 200H490')],
'u1-semana-9':['La IA ayuda, pero tú revisas, declaras y respondes por lo publicado.',()=>
  iMan(80,80,1.2,iO)+iR(500,50,90,80,iS,16)+iC(527,86,9,iO)+iC(563,86,9,iO)+iR(522,106,46,8,iW,4)+iR(541,28,8,22,iS,2)+iC(545,26,7,iO)+iR(510,134,70,46,iG,12)+
  iR(170,40,290,50,iL,14,iO)+iT(315,72,'«Propón tres titulares»',19)+iA('M170 65H132')+
  iR(180,112,290,50,iP,14)+iT(325,144,'Tres ideas (por revisar)',19,iG)+iA('M470 136H492')+
  [['Pido','chat'],['Verifico','magnifier'],['Declaro','pencil'],['Publico','globe']].map((s,i)=>{const x=86+i*156;return iC(x,260,52,i===1?iL:iP,i===1?iO:null,4)+iIc(s[1],x-32,228,64)+iT(x,340,s[0],19)+(i<3?iA(`M${x+58} 260H${x+96}`):'')}).join('')],
'u1-semana-10':['Primero la revisión, después el botón de publicar.',()=>
  iR(30,40,250,300,iW,14,iS)+iR(100,22,110,34,iS,10)+
  ['Datos verificados','Créditos','Enlaces probados','Permisos','Vista en celular'].map((t,i)=>iCheck(60,92+i*50,true)+iT(84,98+i*50,t,18,iS,'start',400)).join('')+
  iA('M296 190H352')+iScreen(370,80,240,180)+iR(390,102,200,40,iO,6)+iT(490,129,'Publicado',22,iW)+iR(390,154,94,70,iL,6)+iIc('image',406,158,62)+iLines(496,160,94,5,13)+iT(490,320,'Visible para tu público',19)],

'u2-semana-1':['Regla de los tercios: el sujeto va sobre una línea, no en el centro.',()=>
  iR(90,14,460,300,iL,8,iS,6)+iR(93,230,454,81,iP,0)+iC(480,70,28,iO)+iR(420,140,90,92,iM,4)+
  iMan(243,128,1.45,iO)+
  iP_('M243 14V314M397 14V314M90 114H550M90 214H550','none',iS,2,'stroke-dasharray="9 7"')+
  [[243,114],[397,114],[243,214],[397,214]].map(p=>iC(p[0],p[1],8,iO,iW,3)).join('')+
  iT(320,346,'Los cuatro cruces son los puntos de mayor interés',18)],
'u2-semana-2':['Un guion gráfico dibuja cada toma antes de grabar.',()=>
  [['1 · General','El equipo llega'],['2 · Medio','Presenta el robot'],['3 · Primer plano','Su reacción'],['4 · Detalle','Conecta el sensor']].map((s,i)=>{const x=20+(i%2)*312,y=10+Math.floor(i/2)*176;
    let art='';
    if(i===0)art=iR(x+20,y+30,70,80,iG,4)+iMan(x+170,y+52,.65)+iMan(x+220,y+60,.55,iG);
    if(i===1)art=iMan(x+95,y+46,1.05)+iR(x+180,y+70,60,46,iW,8,iS)+iC(x+198,y+90,5,iS)+iC(x+222,y+90,5,iS);
    if(i===2)art=iMan(x+144,y+66,2);
    if(i===3)art=iR(x+60,y+50,170,40,iG,8)+iP_(`M${x+20} ${y+100}q60-50 120-26t110-20`,'none',iO,9)+iP_(`M${x+190} ${y+40}q40 0 50 40l-26 8q-8-26-34-22z`,iSk,iS,3);
    return `<clipPath id="isb${i}"><rect x="${x}" y="${y}" width="296" height="122" rx="8"/></clipPath><g clip-path="url(#isb${i})">${iR(x,y,296,122,iL,0)}${art}</g>`+iR(x,y,296,122,'none',8,iS)+iT(x+4,y+143,s[0],17,iS,'start')+iT(x+4,y+163,s[1],15,iG,'start',400)}).join('')],
'u2-semana-3':['Una edición ordenada separa la imagen y cada sonido en pistas.',()=>
  iScreen(200,8,240,130)+iR(208,16,224,114,iL,4)+iMan(320,58,.9)+iR(262,108,116,16,iS,4)+iT(320,121,'subtítulo',12,iW)+
  ['Video','Voz','Música','Texto'].map((t,i)=>iT(60,200+i*42,t,18)+iR(104,178+i*42,520,34,iP,6)).join('')+
  [[108,150,iO],[262,190,iS],[456,160,iO]].map(c=>iR(c[0],181,c[1],28,c[2],5)).join('')+
  Array.from({length:62},(_,i)=>{const h=5+Math.abs(Math.sin(i*1.7)*18);return iR(110+i*8,237-h/2,4,h,iS,2)}).join('')+
  Array.from({length:50},(_,i)=>{const h=3+Math.abs(Math.sin(i*.9)*8);return iR(112+i*10,279-h/2,5,h,iM,2)}).join('')+
  iR(190,308,110,26,iO,5)+iR(330,308,90,26,iO,5)+iR(450,308,130,26,iO,5)+iP_('M362 170V344','none',iS,4)+iP_('M352 164h20l-10 14z',iS)],
'u2-semana-4':['Muchas fotos con pequeños cambios crean el movimiento.',()=>
  iR(10,20,620,150,iS,10)+Array.from({length:16},(_,i)=>iR(22+i*38,28,18,12,iW,3)+iR(22+i*38,150,18,12,iW,3)).join('')+
  [[0,60],[1,82],[2,114],[3,128],[4,96],[5,68]].map(f=>{const x=24+f[0]*100;return iR(x,48,92,94,iL,4)+iR(x,126,92,16,iM,0)+iC(x+22+f[0]*9,f[1]+(f[1]>120?2:0),15,iO,iS,3)+iT(x+80,139,f[0]+1,14,iS)}).join('')+
  iR(80,236,110,74,iS,14)+iC(135,273,24,iM,iW,5)+iR(100,222,36,18,iS,4)+iP_('M135 310L100 355M135 310L170 355M135 310V355','none',iS,7)+
  iP_('M205 270L420 240M205 280L420 330','none',iM,2,'stroke-dasharray="8 7"')+iR(430,320,170,14,iG,4)+iC(500,300,22,iO,iS,3)+iT(320,210,'6 de las fotos de un rebote',18)+iT(312,280,'cámara fija',17)],
'u2-semana-5':['La proporción cambia según la pantalla donde se verá.',()=>
  iScreen(20,70,280,174)+iR(28,78,264,158,iL,4)+iMan(160,130,1.2)+iT(160,300,'16 : 9',30,iO)+iT(160,328,'Horizontal',17)+
  iPhone(346,30,126,240)+iR(352,44,114,210,iL,4)+iMan(409,118,1.15)+iT(409,300,'9 : 16',30,iO)+iT(409,328,'Vertical',17)+
  iR(496,112,130,130,iL,6,iS,5)+iMan(561,150,.95)+iT(561,300,'1 : 1',30,iO)+iT(561,328,'Cuadrado',17)],
'u2-semana-6':['Ejemplo: el robot no avanza el día de la feria; cada elección abre un camino.',()=>
  iR(130,6,380,110,iS,10)+iR(138,14,364,94,iL,4)+iMan(178,52,.65)+
  /* robot detenido junto a la persona */
  iP_('M254 38V28','none',iS,3)+iC(254,25,4,iO)+iR(238,38,32,24,iS,6)+iC(247,50,3.5,iW)+iC(261,50,3.5,iW)+iR(230,64,48,28,iG,6)+iC(240,98,8,iS)+iC(268,98,8,iS)+iT(254,84,'✕',18,iW)+
  iT(394,52,'El robot no avanza.',18)+iT(394,82,'¿Qué revisas?',19,iO)+
  iP_('M320 116V140M170 164V140H470V164','none',iM,4)+iTag(170,184,150,'La batería',iO)+iTag(470,184,150,'El código',iO)+
  iP_('M170 196V224M470 196V224M170 224H90M170 224H250M470 224H390M470 224H550','none',iM,4)+
  [[90,'Cargo',true],[250,'Sigo igual',false],[390,'Corrijo',true],[550,'Borro todo',false]].map(e=>iA(`M${e[0]} 224V248`,iM)+iR(e[0]-66,258,132,62,e[2]?iL:iP,12,e[2]?iO:iM)+iT(e[0],285,e[1],17)+iT(e[0],308,e[2]?'avanza':'reintenta',15,iG,'middle',400)).join('')+
  iT(320,348,'Todo final permite volver',17)],
'u2-semana-7':['En 3D se combinan sólidos y huecos sobre tres ejes.',()=>
  iP_('M60 300L200 340L330 285L190 252z',iP,iM,2)+
  iP_('M100 140L190 170V300L100 266z',iO,iS,3)+iP_('M190 170L290 130V256L190 300z','#b8651f',iS,3)+iP_('M100 140L200 106L290 130L190 170z','#f2a65a',iS,3)+
  `<ellipse cx="195" cy="138" rx="34" ry="14" fill="${iS}"/>`+iT(195,72,'Hueco',17)+iA('M195 80V118',iS)+
  iA('M190 300L324 244')+iT(344,242,'X',22,iO)+iA('M100 266L40 244')+iT(30,236,'Y',22,iO)+iA('M100 140V48')+iT(100,36,'Z',22,iO)+
  [['Insertar forma','cube'],['Ajustar medidas','gear'],['Agrupar','check']].map((s,i)=>{const y=40+i*104;return iR(390,y,236,80,i===2?iL:iW,14,iO)+iIc(s[1],402,y+14,52)+iT(466,y+47,s[0],19,iS,'start')+(i<2?iA(`M508 ${y+82}V${y+100}`):'')}).join('')],
'u2-semana-8':['Las partes que casi toda página web comparte.',()=>
  iR(30,12,420,336,iW,12,iS)+iR(44,26,392,50,iS,8)+iT(240,59,'Encabezado',20,iW)+iR(44,86,392,34,iO,6)+iT(240,110,'Menú de navegación',18,iW)+
  iR(44,130,270,150,iL,8)+iT(179,164,'Contenido principal',18)+iLines(64,184,230,6,14)+
  iR(324,130,112,150,iP,8)+iT(380,164,'Lateral',17)+iLines(338,184,84,6,14)+
  iR(44,290,392,44,iG,8)+iT(240,318,'Pie: créditos y contacto',17,iW)+
  iPhone(480,50,136,270)+iR(490,70,116,26,iS,4)+iT(504,89,'≡',20,iW)+iR(490,104,116,70,iL,5)+iR(490,182,116,46,iP,5)+iR(490,236,116,24,iG,4)+iT(548,346,'En celular: una columna',14)],
'u2-semana-9':['Antes de publicar: permiso de las personas y licencia de las obras.',()=>
  iR(30,80,130,90,iS,16)+iC(95,125,28,iM,iW,5)+iR(52,64,40,20,iS,4)+iC(142,98,6,iO)+iP_('M95 170L66 300M95 170L124 300M95 170V300','none',iS,7)+iMan(240,120,1.35,iO)+iT(150,336,'Se graba a una persona',18)+
  iR(340,24,140,176,iW,10,iS)+iT(410,52,'Permiso',19)+iLines(358,70,104,5,16)+iP_('M362 172q14-22 22 0t26-4 28 4','none',iO,3)+iCheck(472,188,true)+
  iR(500,90,126,126,iL,20)+iIc('music',522,106,84)+iTag(563,244,96,'CC BY',iO)+
  iR(330,264,296,76,iS,14)+iT(478,296,'Sin permiso o sin licencia,',17,iW)+iT(478,322,'no se publica',17,iO)],
'u2-semana-10':['Una imagen convincente también puede ser falsa: verifica la fuente.',()=>
  [[130,'Foto A'],[340,'Foto B']].map((f,i)=>iR(f[0]-90,20,180,190,i?iP:iL,14,iS)+iMan(f[0],96,1.35,i?iG:iO)+iT(f[0],240,f[1],19)).join('')+
  iC(395,92,34,'none',iO,7)+iP_('M418 118L450 152','none',iO,11)+
  iT(235,128,'¿?',40,iO)+
  ['¿Quién la publicó?','¿Cuándo y dónde?','¿Otros la confirman?'].map((q,i)=>iR(448,24+i*64,184,50,iS,12)+iT(540,55+i*64,q,15,iW)).join('')+
  iR(40,262,560,76,iW,16,iO)+iT(320,295,'A simple vista no siempre se distingue.',19)+iT(320,322,'La respuesta está en el origen, no en los píxeles.',17,iG,'middle',400)],

'u3-semana-1':['Cuatro puertas hacia la información; cada una sirve para algo distinto.',()=>
  [['Biblioteca','Libros','book'],['Base de datos','Artículos','magnifier'],['Repositorio','Tesis e informes','folder'],['Redes','Avisos y opiniones','chat']].map((d,i)=>{const x=14+i*156;
    return iP_(`M${x} 300V86a72 72 0 0 1 144 0V300z`,i===3?iG:i%2?iS:iO)+iR(x+14,104,116,196,iL,8)+iIc(d[2],x+32,130,80)+iC(x+114,212,6,iS)+iT(x+72,262,d[0],15)+iT(x+72,330,d[1],15)}).join('')+iR(10,300,620,6,iS,3)],
'u3-semana-2':['Los operadores filtran: menos resultados, pero más útiles.',()=>
  iR(30,16,580,56,iW,28,iS)+iIc('magnifier',46,24,40)+iT(100,52,'robótica',22,iS,'start')+iT(212,52,'site:edu.gt',22,iO,'start')+iT(358,52,'filetype:pdf',22,iO,'start')+
  iP_('M80 100H420L300 232V300H200V232z',iL,iS,4)+
  Array.from({length:34},(_,i)=>iR(100+(i%9)*34+(Math.floor(i/9)*8),108+Math.floor(i/9)*24,22,16,i%7===0?iO:iM,3)).join('')+
  iA('M250 306V322')+[0,1,2].map(i=>iR(206+i*32,326,26,30,iO,4)).join('')+
  iT(520,130,'Sin filtros:',18)+iT(520,154,'de todo',18,iG,'middle',400)+iA('M520 172V286',iS)+iT(520,316,'Con operadores:',18)+iT(520,340,'lo que buscas',18,iO)],
'u3-semana-3':['CRAAP: cinco preguntas antes de confiar en una fuente.',()=>
  [['C','Actualidad','¿Cuándo?'],['R','Relevancia','¿Me sirve?'],['A','Autoridad','¿Quién?'],['A','Exactitud','¿Se prueba?'],['P','Propósito','¿Para qué?']].map((c,i)=>{const x=68+i*126;
    return iC(x,80,52,i%2?iS:iO)+iT(x,100,c[0],54,iW,'middle',900)+iT(x,164,c[1],18)+iT(x,188,c[2],16,iG,'middle',400)+iP_(`M${x} 196V222`,'none',iM,4)}).join('')+
  iP_('M68 222H572M320 222V244','none',iM,4)+iR(180,246,280,96,iL,16,iO)+iIc('document',196,258,70)+iT(364,288,'Tu fuente',22)+iT(364,316,'¿la usas o no?',17,iG,'middle',400)],
'u3-semana-4':['El navegador pide; el servidor responde y consulta sus datos.',()=>
  iScreen(20,90,180,140)+iR(36,106,148,22,iO,4)+iLines(36,140,148,5,14)+iT(110,290,'Cliente',22)+iT(110,314,'navegador',16,iG,'middle',400)+
  iA('M212 122H354')+iT(283,108,'petición',18,iO)+iA('M354 208H212',iS)+iT(283,236,'respuesta',18)+
  [0,1,2].map(i=>iR(366,90+i*48,100,40,iS,8)+iC(386,110+i*48,6,iO)+iR(404,106+i*48,48,7,iM,3)).join('')+iT(416,290,'Servidor',22)+
  iA('M478 160H514',iM)+`<ellipse cx="572" cy="120" rx="50" ry="18" fill="${iO}"/>`+iP_('M522 120V206a50 18 0 0 0 100 0V120','#f2a65a',iS,3)+`<ellipse cx="572" cy="120" rx="50" ry="18" fill="${iO}" stroke="${iS}" stroke-width="3"/>`+iP_('M522 150a50 18 0 0 0 100 0M522 178a50 18 0 0 0 100 0','none',iS,2)+iT(572,290,'Base de',20)+iT(572,314,'datos',20)],
'u3-semana-5':['HTML levanta la estructura, CSS le da estilo y JavaScript la hace responder.',()=>
  [0,1,2].map(i=>{const x=20+i*210;
    const wall=i?iO:'none', roof=i?iS:'none', st=iS;
    let h=iP_(`M${x} 140L${x+90} 66L${x+180} 140z`,roof,st,4)+iR(x+18,140,144,130,wall,0,st,4)+iR(x+72,200,40,70,i?iL:'none',3,st,3)+iR(x+32,164,32,30,i===2?'#ffe08a':i?iW:'none',3,st,3)+iR(x+118,164,32,30,i===2?'#ffe08a':i?iW:'none',3,st,3);
    if(i===2)h+=iP_(`M${x+48} 150v-6M${x+134} 150v-6M${x+22} 178h-10M${x+168} 178h-10`,'none',iO,4)+iC(x+90,112,13,'#ffe08a',iS,3);
    return h+iT(x+90,310,['HTML','CSS','JavaScript'][i],24,iO)+iT(x+90,338,['estructura','apariencia','comportamiento'][i],17)}).join('')+iA('M192 100H222')+iA('M402 100H432')],
'u3-semana-6':['Un trámite en línea: se solicita, se procesa y se responde.',()=>
  iMan(80,90,1.25,iO)+iR(34,196,96,56,iS,6)+iR(22,252,120,10,iG,4)+iT(82,296,'Ciudadanía',19)+
  iP_('M450 80L540 30L630 80z',iS)+iR(462,80,156,14,iO,0)+[0,1,2,3].map(i=>iR(476+i*36,102,18,120,iG,3)).join('')+iR(456,226,168,16,iS,3)+iR(444,244,192,16,iS,3)+iT(540,296,'Institución',19)+
  iA('M160 90H420')+iT(290,76,'1 · Solicitud',18,iO)+iR(230,112,120,86,iL,12,iO)+iIc('gear',260,118,60)+iT(290,222,'2 · Se procesa',18)+iA('M420 250H160',iS)+iT(290,278,'3 · Respuesta y constancia',18)+
  iT(320,340,'Revisa siempre que la dirección termine en .gob.gt',17,iG,'middle',400)],
'u3-semana-7':['En un celular, el PDF se encoge; el EPUB reacomoda el texto.',()=>
  iPhone(100,16,160,290)+iR(116,56,128,170,iP,3)+iR(126,68,108,12,iS,2)+iLines(126,88,50,16,8)+iLines(184,88,50,16,8)+iT(180,258,'letra diminuta',13,iG,'middle',400)+iT(180,340,'PDF: diseño fijo',20)+
  iPhone(380,16,160,290)+iR(394,42,132,22,iO,4)+iLines(396,80,128,9,22,iS)+iT(460,340,'EPUB: adaptable',20,iO)+
  iT(320,150,'vs.',28,iM)],
'u3-semana-8':['De lo real a lo totalmente digital.',()=>
  iA('M30 246H608',iS)+iT(60,282,'Real',18)+iT(570,282,'Virtual',18)+
  iR(16,80,170,140,iL,14)+iR(40,170,122,10,iS,3)+iP_('M52 180v26M150 180v26','none',iS,6)+iC(100,146,24,iO,iS,3)+iPhone(112,92,60,104)+iR(120,110,44,64,iL,4)+iC(142,148,13,iO,iS,2)+iP_('M132 124h20l-10-12z',iS)+
  iR(235,80,170,140,iP,14)+iMan(284,126,.9)+iR(262,118,44,16,iS,8)+iP_('M340 128l26-14 26 14-26 14z','#f2a65a',iS,2)+iP_('M340 128v30l26 14v-30z',iO,iS,2)+iP_('M392 128v30l-26 14v-30z','#b8651f',iS,2)+
  iR(454,80,170,140,iS,14)+iMan(539,134,1,iO)+iR(508,122,62,28,iM,9,iW,3)+iC(476,104,3,iW)+iC(600,110,4,iO)+iC(594,180,3,iW)+iC(486,170,4,iO)+
  [[101,'Aumentada','añade a lo real'],[320,'Mixta','lo digital interactúa'],[539,'Virtual','todo es digital']].map(a=>iC(a[0],246,9,iO,iW,3)+iT(a[0],46,a[1],22,iO)+iT(a[0],320,a[2],16)).join('')],
'u3-semana-9':['El ciclo del muro: lo que haces decide lo que verás.',()=>
  iPhone(260,90,120,190)+[0,1,2].map(i=>iR(272,112+i*50,96,42,i===1?iL:iP,6)+iC(288,133+i*50,9,iO)+iLines(304,126+i*50,54,2,12)).join('')+
  [[320,42,'1 · Ves algo'],[536,185,'2 · Reaccionas'],[320,326,'3 · El algoritmo aprende'],[104,185,'4 · Muestra más igual']].map((n,i)=>iR(n[0]-103,n[1]-24,206,46,i%2?iS:iO,23)+iT(n[0],n[1]+5,n[2],16,iW)).join('')+
  iA('M426 46Q530 62 536 154')+iA('M536 214Q528 316 428 326')+iA('M212 326Q112 316 104 214')+iA('M104 156Q110 54 212 44')],
'u3-semana-10':['De un problema cercano a un cambio que se puede medir.',()=>
  iP_('M30 250C130 250 130 150 240 150S360 250 450 250 560 150 620 150','none',iM,18)+iP_('M30 250C130 250 130 150 240 150S360 250 450 250 560 150 620 150','none',iW,3,'stroke-dasharray="10 12"')+
  [[78,246,'magnifier','Problema'],[236,150,'people','Público'],[410,244,'film','Producto'],[562,160,'chart','Cambio']].map((s,i)=>iC(s[0],s[1]-52,48,i===3?iO:iL,iS,4)+iIc(s[2],s[0]-32,s[1]-84,64)+iT(s[0],s[1]+40,(i+1)+' · '+s[3],19)).join('')+
  iT(320,344,'Mide antes y después para saber si funcionó',18,iG,'middle',400)]
};
function illusHTML(id){
  const x=ILLUS[id]; if(!x) return '';
  return `<figure class="art illus"><svg viewBox="0 0 640 360" role="img" aria-label="${x[0]}"><defs><marker id="iah" markerWidth="4" markerHeight="4" refX="2.6" refY="2" orient="auto"><path d="M0 0L4 2L0 4z" fill="${iO}"/></marker></defs>${x[1]()}</svg><figcaption>${x[0]}</figcaption></figure>`;
}

/* ============================================================
   Un diseño distinto para cada diagrama (dentro de app.js).
   La clave es el «figTitle» de la sección; los textos salen de
   los datos (fig.items, cols, cells o rows); los ejemplos
   ilustrativos se escriben aquí. Si un título no está aquí, se usa el
   dibujo genérico de art.js.
   ============================================================ */
const dgIco = n=>`<svg viewBox="0 0 100 100" aria-hidden="true">${ART.ICON[n]||''}</svg>`;
const dgN = i=>`<i class="dg-n">${i+1}</i>`;

/* dibujos pequeños para el instructivo de modelado 3D */
const dgCube = (x,y,s,hole)=>`<path d="M${x} ${y}l${s} ${s*.35}v${s}l${-s} ${-s*.35}z" fill="#e07a2c"/><path d="M${x+s} ${y+s*.35}l${s*.7} ${-s*.4}v${s}l${-s*.7} ${s*.4}z" fill="#b8651f"/><path d="M${x} ${y}l${s*.7} ${-s*.4}l${s} ${s*.35}l${-s*.7} ${s*.4}z" fill="#f2a65a"/>${hole?`<ellipse cx="${x+s*.85}" cy="${y-.02*s}" rx="${s*.3}" ry="${s*.13}" fill="#2e3340"/>`:''}`;
const DG_3D = [
  '<g fill="none" stroke="#2e3340" stroke-width="2.5" stroke-dasharray="6 4"><rect x="14" y="30" width="40" height="40"/><rect x="68" y="30" width="40" height="40"/><circle cx="88" cy="50" r="11"/></g><path d="M20 80h28M74 80h28" stroke="#e07a2c" stroke-width="3"/>',
  dgCube(8,36,26)+'<path d="M62 34v36a12 5 0 0 0 24 0V34" fill="#566074"/><ellipse cx="74" cy="34" rx="12" ry="5" fill="#aab0be"/><circle cx="104" cy="62" r="13" fill="#2e3340"/><circle cx="99" cy="57" r="4" fill="#aab0be"/>',
  dgCube(28,32,36,true)+'<path d="M58 2v18M52 14l6 8 6-8" fill="none" stroke="#2e3340" stroke-width="3"/>',
  dgCube(34,30,30)+'<g stroke="#2e3340" stroke-width="2" fill="none"><path d="M22 30v30M18 30h8M18 60h8M34 78l30 11M33 74l-2 8M66 84l-2 8"/></g><text x="12" y="49" font-size="11" fill="#2e3340" text-anchor="middle" font-weight="700">20</text>',
  '<path d="M30 12h40l20 20v50H30z" fill="#fff" stroke="#2e3340" stroke-width="3"/><path d="M70 12v20h20" fill="none" stroke="#2e3340" stroke-width="3"/><rect x="38" y="50" width="44" height="20" rx="4" fill="#e07a2c"/><text x="60" y="64" font-size="12" fill="#fff" text-anchor="middle" font-weight="700">.STL</text>'
];

const DIAG = {
/* U1 S1: mapa de metro */
'Recorrido de una noticia del liceo': it=>{
  const ic=['camera','laptop','globe','megaphone','chat'];
  return `<ol class="dg-metro">${it.map((x,i)=>`<li class="${i>2?'l2':'l1'}"><span class="st">${dgIco(ic[i])}</span><b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol><p class="dg-key"><i class="l1"></i>Línea del sitio <i class="l2"></i>Línea de redes</p>`;
},
/* U1 S6: escalera */
'Cinco pasos para usar un recurso con respeto': it=>
  `<ol class="dg-stairs">${it.map((x,i)=>`<li style="--i:${i}">${dgN(i)}<b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>`,
/* U1 S10: pase de abordar */
'Cinco controles antes de publicar': it=>
  `<div class="dg-pass"><div class="head"><span>Pase de publicación</span><span>Cinco controles</span></div><ol>${it.map((x,i)=>`<li><em>Control ${i+1}</em><b>${x[0]}</b><small>${x[1]}</small><span class="back">${i?'Si falla, vuelve a: '+it[i-1][0]:'Aquí empieza'}</span></li>`).join('')}</ol></div>`,
/* U2 S2: tira de película */
'De la idea a la grabación': it=>{
  const ic=['lightbulb','document','image','calendar','camera'], holes=`<div class="holes">${'<i></i>'.repeat(26)}</div>`;
  return `<div class="dg-film">${holes}<ol>${it.map((x,i)=>`<li><em>Toma ${i+1}</em>${dgIco(ic[i])}<b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>${holes}</div>`;
},
/* U2 S6: caminos que se separan y vuelven a unirse */
'Mapa de rutas de un video interactivo': it=>{
  const box=(x,c)=>`<div class="n ${c}"><b>${x[0]}</b><small>${x[1]}</small></div>`;
  return `<div class="dg-road"><p class="dg-hint">Toca una ruta para recorrerla.</p>${box(it[0],'on')}<span class="v on"></span>${box(it[1],'q on')}<div class="fork"><span class="h a"></span><span class="h b"></span></div><div class="two"><button type="button" class="n r" data-r="a"><b>${it[2][0]}</b><small>${it[2][1]}</small></button><button type="button" class="n r" data-r="b"><b>${it[3][0]}</b><small>${it[3][1]}</small></button></div><div class="fork up"><span class="h a"></span><span class="h b"></span></div>${box(it[4],'end')}</div>`;
},
/* U2 S7: instructivo de armado */
'Cómo se construye un modelo con formas básicas': it=>
  `<ol class="dg-manual">${it.map((x,i)=>`<li>${dgN(i)}<svg viewBox="0 0 120 92" aria-hidden="true">${DG_3D[i]}</svg><b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>`,
/* U2 S9: árbol de decisión con rombos */
'Ruta para decidir antes de publicar': it=>{
  const side=[['No','Pasa directo a la licencia'],['No','Pasa a la licencia'],['Sí','También autoriza el adulto responsable']];
  return `<div class="dg-tree">${it.map((x,i)=>i<3
    ?`<div class="row"><div class="ask"><span class="rombo">?</span><div><b>${x[0]}</b><small>${i===0?'Fotos, video o voz':i===1?x[1]:'Revisa las edades'}</small></div></div><div class="side"><em>${side[i][0]}</em><span>${side[i][1]}</span></div></div><span class="down">${i===2?'Sigue':'Sí'}</span>`
    :`<div class="row one"><div class="do ${i===4?'last':''}"><b>${x[0]}</b><small>${x[1]}</small></div></div>${i<4?'<span class="down">Después</span>':''}`).join('')}</div>`;
},
/* U2 S10: un mensaje viral en el celular */
'Cinco pasos antes de compartir': it=>{
  const found=['El mensaje apura: «urgente», «reenvíalo». La prisa es una señal de alerta.','Te lo reenvió un contacto. No aparece quién lo publicó primero.','Ningún medio confiable ni cuenta oficial lo menciona.','Los labios no coinciden con la voz y las sombras cambian entre cuadros.','Con lo que encontraste, ¿qué haces?'];
  return `<div class="dg-phone" data-found='${JSON.stringify(found)}' data-steps='${JSON.stringify(it)}'><div class="cel"><div class="top">Grupo del salón</div><div class="msg"><b>¡URGENTE!</b> Miren este video antes de que lo borren. Reenvíenlo.<div class="vid"><span></span></div></div><small>Ejemplo inventado</small></div><div class="inv"><div class="dots">${it.map((x,i)=>`<button type="button" data-i="${i}" aria-label="Paso ${i+1}">${i+1}</button>`).join('')}</div><h5></h5><p class="q"></p><p class="f"></p><div class="dec" hidden>${['Compartir','Corregir','Descartar'].map((t,i)=>`<button type="button" data-d="${i}">${t}</button>`).join('')}</div><p class="dg-out" aria-live="polite"></p><button type="button" class="next">Siguiente paso</button></div></div>`;
},
/* U3 S4: diagrama de secuencia */
'Qué ocurre cuando abres una página': it=>{
  const m=[['1','2',0],['2','3',0],['3','2',1],['2','2',0],['2','1',1]];
  return `<div class="dg-seq"><div class="actors"><span>Tú</span><span>Navegador</span><span>Servidor</span></div><div class="lanes">${it.map((x,i)=>{
    const [a,b,back]=m[i], self=a===b;
    return `<div class="msg ${self?'self':''} ${back?'back':''} c${Math.min(a,b)}${Math.max(a,b)}">${dgN(i)}<span class="t">${x[1]}</span>${self?'':'<span class="dg-ar"></span>'}</div>`}).join('')}</div></div>`;
},
/* U3 S6: pantallas del trámite */
'Recorrido ideal del ciudadano': it=>{
  const scr=['<span class="sbar"></span><span class="ln"></span><span class="ln s"></span><span class="ln"></span>',
    '<span class="li"></span><span class="li"></span><span class="li"></span>',
    '<span class="field"></span><span class="field"></span><span class="btnx"></span>',
    '<span class="ok">✓</span><span class="ln s mid"></span>',
    '<span class="track"><i class="d"></i><i class="d"></i><i></i></span><span class="ln"></span>'];
  return `<ol class="dg-phones">${it.map((x,i)=>`<li><div class="mini">${scr[i]}</div>${dgN(i)}<b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>`;
},
/* U3 S7: estante de libros */
'Etapas de una edición de calidad': it=>
  `<div class="dg-shelf" data-items='${JSON.stringify(it)}'><p class="dg-hint">Los libros van en orden. Toca cada uno.</p><div class="books">${it.map((x,i)=>`<button type="button" class="book b${i}" data-i="${i}"><i>${i+1}</i><span>${x[0]}</span></button>`).join('')}</div><div class="plank"></div><p class="dg-out" aria-live="polite"><b>1. ${it[0][0]}:</b> ${it[0][1]}.</p></div>`,
/* U1 S9: sellos en la hoja de entrega */
'Cuatro pasos antes de entregar un trabajo apoyado en IA': it=>
  `<div class="dg-stamps"><p class="dg-hint">Hoja de entrega: toca cada casilla para sellarla.</p><div class="grid">${it.map((x,i)=>`<button type="button" class="stamp" aria-pressed="false"><span>Paso ${i+1}</span><b>${x}</b></button>`).join('')}</div><p class="dg-out" aria-live="polite">0 de ${it.length} sellos.</p></div>`,
/* U3 S3: boletín de la fuente */
'Cinco criterios para decidir en qué fuentes confiar': it=>
  `<div class="dg-card"><p class="dg-hint">Califica una fuente tuya: 1 débil, 2 aceptable, 3 fuerte.</p>${it.map(x=>`<div class="crit"><b>${x}</b><span>${[1,2,3].map(v=>`<button type="button" data-v="${v}" aria-label="${x}: ${v}">${v}</button>`).join('')}</span></div>`).join('')}<p class="dg-out" aria-live="polite">Califica los cinco criterios.</p></div>`,
/* U3 S9: la burbuja se va cerrando */
'Cómo se refuerza lo que ves': it=>
  `<div class="dg-bubble"><div class="rings">${it.map((x,i)=>`<div class="ring r${i}"><span>${i+1}</span></div>`).join('')}</div><ol>${it.map(x=>`<li>${x}</li>`).join('')}</ol></div>`,
/* U3 S10: panal de diseño */
'Cinco pasos para producir con propósito': it=>
  `<ol class="dg-hex">${it.map((x,i)=>`<li><div>${dgN(i)}<b>${x}</b></div></li>`).join('')}</ol><p class="dg-key">Al terminar, se vuelve a escuchar a la comunidad.</p>`
};

/* ---------- comparaciones (antes: columnas iguales) ---------- */
const dgE = t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const dgUl = a=>`<ul>${a.map(t=>`<li>${dgE(t)}</li>`).join('')}</ul>`;
/* un solo panel visible a la vez */
const dgPanels = (cols,first)=>cols.map((c,i)=>`<div class="dg-panel" data-p="${i}"${i===first?'':' hidden'}><b>${dgE(c[0])}</b>${dgUl(c[1])}</div>`).join('');

/* escena de realidad virtual, aumentada y mixta */
const dgHeart = (x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 26C-30 6-30-22-11-22c6 0 10 4 11 8 1-4 5-8 11-8 19 0 19 28-11 48z" fill="#e07a2c" stroke="#b8651f" stroke-width="2"/>`;
const DG_ROOM = '<rect width="320" height="200" fill="#eef0f4"/><rect y="150" width="320" height="50" fill="#d9dce3"/><rect x="24" y="24" width="70" height="56" fill="#fff" stroke="#aab0be" stroke-width="3"/><path d="M59 24v56M24 52h70" stroke="#aab0be" stroke-width="2"/><rect x="70" y="132" width="180" height="10" rx="3" fill="#566074"/><path d="M84 142v40M236 142v40" stroke="#566074" stroke-width="7"/>';
const DG_XR = [
  /* virtual */
  '<rect width="320" height="200" fill="#2e3340"/><circle cx="262" cy="42" r="18" fill="#f2a65a"/><path d="M0 160h320v40H0z" fill="#566074"/><path d="M92 160l14-26h12l10-24h10l8-22h28l8 22h10l10 24h12l14 26z" fill="#aab0be"/><path d="M146 88V66h28v22M152 66V54h16v12" fill="#d9dce3"/><path d="M150 160l6-72h8l6 72z" fill="#d9dce3"/><path d="M0 0h320v200H0z M40 22q-24 0-24 28v100q0 28 24 28h68q20 0 30-18q8-14 22-14t22 14q10 18 30 18h68q24 0 24-28V50q0-28-24-28z" fill="#111319" fill-rule="evenodd"/>',
  /* aumentada */
  DG_ROOM+dgHeart(160,96,1.1)+'<g fill="none" stroke="#2e3340" stroke-width="5"><path d="M96 52V36h24M224 52V36h-24M96 150v16h24M224 150v16h-24"/></g><text x="160" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="#2e3340">Se ve encima, a través de la cámara</text>',
  /* mixta */
  DG_ROOM+dgHeart(150,108,1.1)+'<rect x="112" y="112" width="52" height="20" rx="2" fill="#2e3340"/><path d="M118 118h40M118 125h30" stroke="#aab0be" stroke-width="2"/><path d="M232 74q-14-8-30 4l-26 14q-4 8 8 8l16-6q-4 14 14 14q22-2 34-14z" fill="#fff" stroke="#2e3340" stroke-width="2.5"/><text x="160" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="#2e3340">El libro real lo tapa y tu mano lo mueve</text>'
];

Object.assign(DIAG,{
/* U1 S2: ¿en qué grupo cae cada programa? */
'Libre, propietario y en la nube': cols=>{
  const apps=[['GIMP','0'],['Audacity','0'],['LibreOffice','0'],['Photoshop de escritorio','1'],['Word de escritorio','1'],['Canva','12'],['Google Docs','12'],['Genially','12']];
  const ic=[
    '<rect x="12" y="30" width="36" height="26" rx="5" fill="#e07a2c"/><path d="M20 30V18a10 10 0 0 1 20 0" fill="none" stroke="#2e3340" stroke-width="5" transform="translate(14 -2)"/>',
    '<rect x="12" y="30" width="36" height="26" rx="5" fill="#2e3340"/><path d="M20 30V18a10 10 0 0 1 20 0v12" fill="none" stroke="#2e3340" stroke-width="5"/>',
    '<path d="M16 48a12 12 0 0 1 1-24a15 15 0 0 1 28-1a12.5 12.5 0 0 1-1 25z" fill="#aab0be" stroke="#2e3340" stroke-width="3"/>'];
  return `<div class="dg-soft"><p class="dg-hint">Toca un programa y mira en qué grupos cae.</p><div class="apps">${apps.map(a=>`<button type="button" data-g="${a[1]}">${a[0]}</button>`).join('')}</div><p class="dg-out" aria-live="polite">Algunos caen en dos grupos.</p><div class="groups">${cols.map((c,i)=>`<div class="g" data-n="${dgE(c[0])}"><svg viewBox="0 0 64 60" aria-hidden="true">${ic[i]}</svg><b>${dgE(c[0])}</b>${dgUl(c[1])}</div>`).join('')}</div></div>`;
},
/* U1 S4: hoja impresa y pantalla */
'Dos formas de contar lo mismo': cols=>{
  const para=n=>`<p>${'<span><i></i></span>'.repeat(n)}</p>`;
  return `<div class="dg-read"><div class="two"><div><div class="sheet"><span class="h"></span>${para(6)}${para(5)}</div><b>${dgE(cols[0][0])}</b>${dgUl(cols[0][1])}</div><div><div class="screen"><span class="h"></span><span class="sub"></span>${para(2)}<span class="sub"></span><p class="bul"><span><i></i></span><span><i></i></span><span><i></i></span></p><span class="link"></span></div><b>${dgE(cols[1][0])}</b>${dgUl(cols[1][1])}</div></div><button type="button" class="eye" aria-pressed="false">Ver por dónde pasa la vista</button></div>`;
},
/* U1 S5: la misma noticia en cuatro géneros */
'Un torneo de robótica, cuatro maneras de contarlo': cols=>{
  const ex=[
    ['Equipo del colegio gana torneo de robótica','El club de robótica ganó el sábado el torneo intercolegial, realizado en el gimnasio.'],
    ['Tres horas para un abrazo','A las ocho nadie hablaba en el gimnasio. Tres horas después, el equipo saltaba abrazado alrededor de su robot.'],
    ['«El sensor falló diez minutos antes»','— ¿Qué fue lo más difícil? — Que el sensor dejara de responder justo antes de competir.'],
    ['La robótica merece más espacio','Creemos que el colegio debe apoyar el club: enseña a resolver problemas en equipo.']];
  return `<div class="dg-paper dg-tabs"><div class="mast">El Semanario Escolar</div><div class="dg-bar" role="group" aria-label="Género">${cols.map((c,i)=>`<button type="button" data-t="${i}" class="${i?'':'on'}">${dgE(c[0])}</button>`).join('')}</div>${cols.map((c,i)=>`<div class="dg-panel" data-p="${i}"${i?' hidden':''}><h5>${ex[i][0]}</h5><div class="cols"><p>${ex[i][1]}</p><div><b>Cómo reconocerlo</b>${dgUl(c[1])}</div></div></div>`).join('')}<small class="fake">Textos de ejemplo inventados.</small></div>`;
},
/* U2 S5: un cuadro que cambia de proporción */
'El mismo mensaje, tres formatos': cols=>
  `<div class="dg-ratio dg-tabs" data-shape="0"><div class="dg-bar" role="group" aria-label="Formato">${cols.map((c,i)=>`<button type="button" data-t="${i}" class="${i?'':'on'}">${dgE(c[0])}</button>`).join('')}</div><div class="stage"><div class="frame"><svg viewBox="0 0 100 100" aria-hidden="true">${ART.ICON.robot||ART.ICON.camera||''}</svg><div><strong>Feria de robótica</strong><span>Sábado, 9:00</span></div></div></div>${dgPanels(cols,0)}</div>`,
/* U3 S2: dos búsquedas, con la buena explicada por partes */
'Una pregunta bien escrita ahorra tiempo': cols=>{
  const q=cols[1][1][0], m=/^(".*?")\s+(.*?)\s+(filetype:\S+)$/.exec(q);
  const parts=m?[[m[1],'frase exacta'],[m[2],'quién y dónde'],[m[3],'tipo de archivo']]:[[q,'']];
  const lupa='<svg class="lupa" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="3"/></svg>';
  return `<div class="dg-query"><div class="one weak"><em>${dgE(cols[0][0])}</em><div class="bar">${lupa}<span>${dgE(cols[0][1][0])}</span></div>${dgUl(cols[0][1].slice(1))}</div><div class="one good"><em>${dgE(cols[1][0])}</em><div class="bar">${lupa}<span class="parts">${parts.map((p,i)=>`<span class="p p${i}"><code>${dgE(p[0])}</code><small>${p[1]}</small></span>`).join('')}</span></div>${dgUl(cols[1][1].slice(1))}</div></div>`;
},
/* U3 S4: la misma página, capa por capa */
'Estructura, aspecto y comportamiento': cols=>
  `<div class="dg-layers"><p class="dg-hint">Activa las capas y prueba el botón «Inscribirme».</p><div class="switches"><button type="button" class="on" disabled>HTML</button><button type="button" data-l="css" aria-pressed="false">+ CSS</button><button type="button" data-l="js" aria-pressed="false">+ JavaScript</button></div><div class="win"><div class="lbar"><i></i><i></i><i></i></div><div class="page"><h1>Club de robótica</h1><p>Nos reunimos los viernes.</p><button type="button" class="go">Inscribirme</button><p class="ans"></p></div></div><p class="dg-out" aria-live="polite">Solo HTML: hay contenido, sin diseño ni respuesta.</p><div class="legend">${cols.map((c,i)=>`<div class="${i?'':'on'}"><b>${dgE(c[0])}</b>${dgUl(c[1])}</div>`).join('')}</div></div>`,
/* U3 S5: de lo más rápido a lo de mayor control */
'Ventajas y límites de cada camino': cols=>{
  const ic=[
    '<rect x="6" y="8" width="52" height="44" rx="5" fill="#fff" stroke="#2e3340" stroke-width="3"/><rect x="13" y="15" width="38" height="9" fill="#e07a2c"/><path d="M13 33h38M13 42h26" stroke="#aab0be" stroke-width="4"/>',
    '<rect x="6" y="30" width="24" height="22" rx="3" fill="#2e3340"/><rect x="34" y="30" width="24" height="22" rx="3" fill="#aab0be"/><rect x="20" y="6" width="24" height="22" rx="3" fill="#e07a2c"/>',
    '<rect x="4" y="8" width="56" height="44" rx="5" fill="#2e3340"/><path d="M22 20L12 30l10 10M42 20l10 10-10 10" fill="none" stroke="#fff" stroke-width="4"/><path d="M36 18l-8 24" stroke="#e07a2c" stroke-width="4"/>'];
  return `<div class="dg-spec"><div class="axis"><span>Más rápido de empezar</span><span>Más control</span></div><ol>${cols.map((c,i)=>`<li><svg viewBox="0 0 64 60" aria-hidden="true">${ic[i]}</svg><b>${dgE(c[0])}</b>${dgUl(c[1])}</li>`).join('')}</ol></div>`;
},
/* U3 S8: del mundo real al digital */
'Tres formas de mezclar lo real y lo digital': cols=>
  `<div class="dg-xr dg-tabs"><p class="dg-hint">Muévete del mundo real al digital.</p><div class="line"><span>Real</span><div class="dg-bar" role="group" aria-label="Tipo de realidad">${[1,2,0].map((i,k)=>`<button type="button" data-t="${i}" class="${k?'':'on'}">${dgE(cols[i][0].replace('Realidad ',''))}</button>`).join('')}</div><span>Digital</span></div><div class="view">${DG_XR.map((g,i)=>`<svg class="dg-panel" data-p="${i}"${i===1?'':' hidden'} viewBox="0 0 320 200" role="img" aria-label="${dgE(cols[i][0])}">${g}</svg>`).join('')}</div>${dgPanels(cols,1)}</div>`
});

/* ---------- cuadrantes, maquetas, capas y embudo ---------- */
Object.assign(DIAG,{
/* U1 S3: arma la publicación con dos interruptores. Celdas: [arriba izq, arriba der, abajo izq, abajo der] */
'Información y presentación van juntas': (cells,f)=>
  `<div class="dg-eval" data-info="0" data-look="0"><p class="dg-hint">Cambia las dos cosas en esta publicación inventada y mira qué resulta.</p><div class="switches"><button type="button" data-k="info" aria-pressed="false">${f.x}: <span>${f.xl[0]}</span></button><button type="button" data-k="look" aria-pressed="false">${f.y}: <span>${f.xl[0]}</span></button></div><div class="ev-post"><strong>Robots que aprenden a clasificar</strong><div class="body"><span class="pic"></span><p>El club probó un sensor de color para separar piezas.</p><p>El robot acertó la mayoría de intentos.</p></div><div class="ev-src"><span class="no">Sin autor, sin fecha, sin fuente</span><span class="yes">Autor, fecha y fuente a la vista</span></div></div><div class="verdict" aria-live="polite">${[2,0,3,1].map((c,i)=>`<div class="v v${i}"><b>${cells[c][0]}</b><span>${cells[c][1]}</span></div>`).join('')}</div></div>`,
/* U2 S1: cuatro carteles reales, elige el que usarías */
'Dos decisiones que mejoran casi cualquier diseño': cells=>
  `<div class="dg-posters"><p class="dg-hint">Mismo texto, cuatro diseños. Toca el que pondrías en la puerta del aula.</p><div class="grid">${['soft','good','chaos','flat'].map((c,i)=>`<button type="button" data-i="${i}" aria-label="Cartel ${i+1}"><span class="poster ${c}"><span class="t">Feria de robótica</span><span class="d">Sábado 9:00</span><span class="p">Gimnasio. Entrada libre.</span></span><span class="tag"><b>${cells[i][0]}</b><small>${cells[i][1]}</small></span></button>`).join('')}</div><p class="dg-out" aria-live="polite">Todavía no has elegido.</p></div>`,
/* U1 S7: resultado de búsqueda con puntos numerados */
'Un resultado de búsqueda y sus metadatos': (rows,f)=>{
  const pin=i=>`<button type="button" class="pin${i?'':' on'}" data-i="${i}" aria-label="${dgE(rows[i][0])}">${i+1}</button>`;
  return `<div class="dg-serp"><p class="dg-hint">Toca cada número.</p><div class="win"><div class="url">${pin(2)}<span>${dgE(f.bar)}</span></div><div class="sr-res"><div class="txt"><div class="line">${pin(0)}<span class="title">Torneo de robótica: así competimos</span></div><div class="line">${pin(1)}<span class="desc">Conoce cómo el club diseñó, probó y mejoró su robot antes del torneo.</span></div></div><div class="img">${pin(3)}<span>Estudiantes ajustan las ruedas de un robot</span></div></div></div><div class="info" aria-live="polite">${rows.map((r,i)=>`<div class="dg-panel" data-p="${i}"${i?' hidden':''}><b>${i+1}. ${dgE(r[0])}</b><small>${dgE(r[1])}</small></div>`).join('')}</div><small class="fake">Ejemplo inventado.</small></div>`;
},
/* U2 S8: plano de una página */
'Las cuatro zonas de la mayoría de páginas': (rows,f)=>{
  const z=(i,tag,deco)=>`<div class="z pz-${tag}"><code>&lt;${tag}&gt;</code><b>${dgE(rows[i][0].replace(/\s*\(.*\)/,''))}</b>${deco}<small>${dgE(rows[i][1])}</small></div>`;
  return `<div class="dg-plan"><div class="url">${dgE(f.bar)}</div>${z(0,'header','')}${z(1,'nav','<span class="menu"><i></i><i></i><i></i><i></i></span>')}${z(2,'main','<span class="deco"><i class="h"></i><i></i><i></i><i class="img"></i></span>')}${z(3,'footer','')}</div>`;
},
/* U1 S8: el dominio por partes, de derecha a izquierda */
'Un dominio se lee de derecha a izquierda': it=>{
  const parts=['aula','liceotec','edu','gt'];
  return `<div class="dg-domain"><div class="addr">${parts.map((p,k)=>{const i=3-k;return `${k?'<i>.</i>':''}<span class="s s${i}"><code>${p}</code><em>${i+1}</em></span>`}).join('')}</div><div class="dir"><span>Se lee en este sentido</span></div><ol>${it.map((x,i)=>`<li class="s${i}">${dgN(i)}<div><b>${x[0]} <code>${parts[3-i]}</code></b><small>${x[1]}</small></div></li>`).join('')}</ol></div>`;
},
/* U2 S3: editor de video en miniatura */
'Capas de una línea de tiempo de edición': it=>{
  const wave=Array.from({length:40},(_,i)=>`<i style="height:${25+((i*37)%70)}%"></i>`).join('');
  const track=(k,i,inner)=>`<div class="track tk-${k}"><button type="button" data-k="${k}" aria-pressed="true" aria-label="${it[i][0]}: mostrar u ocultar">${['Video','Audio','Texto'][i]}</button><div class="clips">${inner}<span class="head"></span></div></div>`;
  return `<div class="dg-edit"><p class="dg-hint">Mueve el cursor de tiempo. Apaga una pista y fíjate que las otras no cambian.</p><div class="screen" data-clip="0"><span class="scene">Presentación del robot</span><span class="sub">Club de robótica</span><span class="vu"><i></i><i></i><i></i><i></i></span></div>${track('video',0,'<span class="c">Presentación</span><span class="c">Armado</span><span class="c">Prueba</span>')}${track('audio',1,`<span class="wave">${wave}</span>`)}${track('text',2,'<span class="c">Título</span><span class="c">Subtítulos</span>')}<input type="range" min="0" max="99" value="10" aria-label="Cursor de tiempo"><button type="button" class="export">${it[3][0]}</button><p class="dg-out" aria-live="polite"></p><ul>${it.map(x=>`<li><b>${x[0]}:</b> ${x[1]}</li>`).join('')}</ul></div>`;
},
/* U3 S1: muchos resultados que se van filtrando (el ejemplo es el de la tabla) */
'Cómo se reduce el tema hasta una investigación manejable': it=>{
  const ex=['Energía','¿Cómo se puede reducir el consumo de electricidad en el aula de computación del liceo?','Datos de consumo, artículos divulgativos y entrevista a mantenimiento.','De cada fuente: título, autoría, fecha y enlace.'];
  return `<div class="dg-sift" data-s="0"><p class="dg-hint">Desliza para estrechar la búsqueda.</p><div class="dots" aria-hidden="true">${Array.from({length:60},(_,i)=>`<i class="${i%20===7?'k3':i%4===1?'k1':''}"></i>`).join('')}</div><input type="range" min="0" max="3" value="0" step="1" aria-label="Etapa de la investigación"><div class="marks">${it.map((x,i)=>`<button type="button" data-i="${i}" class="${i?'':'on'}">${x[0]}</button>`).join('')}</div>${it.map((x,i)=>`<div class="dg-panel" data-p="${i}"${i?' hidden':''}><b>${x[0]}: ${x[1].toLowerCase()}</b><small>${ex[i]}</small></div>`).join('')}<small class="fake">Los puntos son una representación, no un conteo real.</small></div>`;
}
});

/* U3 S4: el mismo envío, con y sin cifrado (usa las pestañas de .dg-tabs) */
Object.assign(DIAG,{
'Lo que puede ver alguien en tu misma red': cols=>{
  const candado='<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M10 20v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#2e3340" stroke-width="5"/><rect x="4" y="20" width="32" height="22" rx="5" fill="#e07a2c"/><circle cx="20" cy="31" r="4" fill="#fff"/></svg>';
  return `<div class="dg-https dg-tabs" data-shape="0"><div class="dg-bar" role="group" aria-label="Protocolo">${cols.map((c,i)=>`<button type="button" data-t="${i}" class="${i?'':'on'}">${c[0]}</button>`).join('')}</div><div class="path"><span class="end">Tu navegador</span><div class="wire"><div class="pack"><code class="plain">usuario: ana<br>clave: robot123</code><span class="safe">${candado}Cifrado</span></div></div><span class="end">Servidor</span></div><div class="spy"><b>Alguien en tu misma red ve:</b><code class="plain">usuario: ana · clave: robot123</code><code class="safe">9f#Qm2 x7!kT4 Lp0@zR 8d$Wc1</code></div>${dgPanels(cols,0)}<small class="fake">Datos de ejemplo inventados.</small></div>`;
}
});

/* U3 S8: circuito armado como se ve en Tinkercad Circuits (dibujo propio, no es una captura) */
Object.assign(DIAG,{
'Un circuito como se ve en Tinkercad Circuits': it=>{
  const badge=(x,y,n)=>`<g><circle cx="${x}" cy="${y}" r="12" fill="#2e3340" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" font-family="Roboto,Arial,sans-serif">${n}</text></g>`;
  const pinsA=Array.from({length:10},(_,i)=>`<circle cx="${85+i*10}" cy="121" r="2.4" fill="#c9a227"/>`).join('');
  const pinsB=Array.from({length:8},(_,i)=>`<circle cx="${195+i*10}" cy="121" r="2.4" fill="#c9a227"/>`).join('');
  const powA=Array.from({length:8},(_,i)=>`<circle cx="${105+i*10}" cy="291" r="2.4" fill="#c9a227"/>`).join('');
  const powB=Array.from({length:8},(_,i)=>`<circle cx="${195+i*10}" cy="291" r="2.4" fill="#c9a227"/>`).join('');
  const svg=`<svg viewBox="0 0 680 318" role="img" aria-label="Circuito con un LED y una resistencia en una placa de pruebas, conectado a una placa Arduino Uno, como se ve en Tinkercad Circuits">
<defs>
<pattern id="tcHole" x="320" y="146" width="12" height="12" patternUnits="userSpaceOnUse"><rect x="3.5" y="3.5" width="5" height="5" rx="1" fill="#5b6070" opacity=".8"/></pattern>
<pattern id="tcGrid" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#d5d9e2"/></pattern>
</defs>
<rect x="1" y="1" width="678" height="316" rx="12" fill="#fff" stroke="#cfd3dc" stroke-width="2"/>
<rect x="2" y="40" width="676" height="274" fill="url(#tcGrid)"/>
<path d="M1 13a12 12 0 0 1 12-12h654a12 12 0 0 1 12 12v27H1z" fill="#2e3340"/>
<text x="20" y="26" font-size="15" font-weight="700" fill="#fff" font-family="Roboto,Arial,sans-serif">Circuito 1</text>
<g class="tc-btn tc-b-code" data-tc="code" role="button" tabindex="0" aria-pressed="false" aria-label="Código: mostrar u ocultar el programa">
<rect class="hit" x="428" y="0" width="104" height="40"/><rect class="bx" x="438" y="8" width="88" height="24" rx="5"/>
<text x="482" y="25" text-anchor="middle" font-size="13" font-family="Roboto,Arial,sans-serif">Código</text></g>
<g class="tc-btn tc-b-run" data-tc="run" role="button" tabindex="0" aria-pressed="false" aria-label="Iniciar o detener la simulación">
<rect class="hit" x="532" y="0" width="148" height="40"/><rect class="bx" x="534" y="8" width="136" height="24" rx="5"/>
<text class="t-run" x="602" y="25" text-anchor="middle" font-size="12" font-weight="700" font-family="Roboto,Arial,sans-serif">Iniciar simulación</text>
<text class="t-stop" x="602" y="25" text-anchor="middle" font-size="12" font-weight="700" font-family="Roboto,Arial,sans-serif">Detener simulación</text></g>

<g data-part="placa-de-pruebas">
<rect x="300" y="84" width="370" height="216" rx="8" fill="#f1efe9" stroke="#c9c5b8" stroke-width="2"/>
<rect x="312" y="207" width="346" height="22" fill="#e1ded3"/>
<line x1="320" y1="96" x2="656" y2="96" stroke="#d9534f" stroke-width="2.5"/>
<line x1="320" y1="126" x2="656" y2="126" stroke="#3a6fb0" stroke-width="2.5"/>
<path d="M303 104h8M307 100v8" stroke="#d9534f" stroke-width="2"/><path d="M303 116h8" stroke="#3a6fb0" stroke-width="2"/>
<rect x="320" y="98" width="336" height="24" fill="url(#tcHole)"/>
<rect x="320" y="146" width="336" height="60" fill="url(#tcHole)"/>
<rect x="320" y="230" width="336" height="60" fill="url(#tcHole)"/>
</g>

<g data-part="arduino">
<rect x="14" y="112" width="266" height="190" rx="10" fill="#00979d" stroke="#00767b" stroke-width="3"/>
<rect x="4" y="132" width="50" height="52" rx="3" fill="#b8bcc6" stroke="#8a91a1" stroke-width="2"/>
<rect x="4" y="226" width="54" height="46" rx="4" fill="#2e3340"/><circle cx="24" cy="249" r="9" fill="#566074"/>
<circle cx="76" cy="164" r="8" fill="#e8ecef" stroke="#9aa0ad" stroke-width="2"/>
<rect x="80" y="114" width="100" height="14" rx="2" fill="#2e3340"/><rect x="190" y="114" width="80" height="14" rx="2" fill="#2e3340"/>
${pinsA}${pinsB}
<rect x="100" y="284" width="90" height="14" rx="2" fill="#2e3340"/><rect x="190" y="284" width="80" height="14" rx="2" fill="#2e3340"/>
${powA}${powB}
<rect x="110" y="214" width="124" height="30" rx="2" fill="#2e3340"/><circle cx="118" cy="229" r="3" fill="#00979d"/>
<text x="96" y="196" font-size="24" font-weight="700" fill="#fff" opacity=".92" font-family="Roboto,Arial,sans-serif">UNO</text>
<circle cx="115" cy="121" r="4.6" fill="none" stroke="#2e3340" stroke-width="2"/><circle cx="125" cy="121" r="4.6" fill="none" stroke="#e07a2c" stroke-width="2"/>
</g>

<g data-part="cables" fill="none" stroke-linecap="round">
<path d="M115 121C115 92 350 88 350 116" stroke="#2e3340" stroke-width="5"/>
<path d="M125 121C125 52 410 50 410 152" stroke="#e07a2c" stroke-width="5"/>
<path d="M482 116V152" stroke="#2e3340" stroke-width="5"/>
</g>
<g stroke="#fff" stroke-width="1.5"><circle cx="115" cy="121" r="4" fill="#2e3340"/><circle cx="350" cy="116" r="4" fill="#2e3340"/><circle cx="482" cy="116" r="4" fill="#2e3340"/><circle cx="482" cy="152" r="4" fill="#2e3340"/><circle cx="125" cy="121" r="4" fill="#e07a2c"/><circle cx="410" cy="152" r="4" fill="#e07a2c"/></g>

<g data-part="resistencia">
<path d="M410 164H422M458 164H470" stroke="#9aa0ad" stroke-width="3" fill="none"/>
<circle cx="410" cy="164" r="3" fill="#6b7280"/><circle cx="470" cy="164" r="3" fill="#6b7280"/>
<rect x="422" y="157" width="36" height="14" rx="7" fill="#d9b88f"/>
<rect x="428" y="157" width="4" height="14" fill="#c0392b"/><rect x="435" y="157" width="4" height="14" fill="#c0392b"/><rect x="442" y="157" width="4" height="14" fill="#7a4a21"/><rect x="451" y="157" width="4" height="14" fill="#c9a227"/>
</g>

<g data-part="led">
<circle class="tc-halo" cx="476" cy="182" r="38" fill="#ff5a5a" opacity=".12"/><circle class="tc-halo" cx="476" cy="182" r="28" fill="#ff5a5a" opacity=".18"/>
<path d="M470 194V200M482 194V200" stroke="#9aa0ad" stroke-width="3"/>
<circle cx="470" cy="200" r="2.6" fill="#6b7280"/><circle cx="482" cy="200" r="2.6" fill="#6b7280"/>
<path class="tc-dome" d="M464 194V182a12 12 0 0 1 24 0V194z" fill="#cf8a8a"/>
<rect class="tc-flange" x="461" y="192" width="30" height="4" rx="2" fill="#b87272"/>
<path d="M468 182a8 8 0 0 1 6-7" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/>
</g>

${badge(200,160,1)}${badge(267,72,2)}${badge(440,136,3)}${badge(432,198,4)}${badge(352,262,5)}
<g class="tc-codep" font-family="Consolas,'Courier New',monospace">
<rect x="492" y="46" width="184" height="264" rx="6" fill="#fff" stroke="#cfd3dc" stroke-width="2"/>
<path d="M492 52a6 6 0 0 1 6-6h172a6 6 0 0 1 6 6v20H492z" fill="#2e3340"/>
<text x="504" y="64" font-size="12" font-weight="700" fill="#fff" font-family="Roboto,Arial,sans-serif">Código · Texto</text>
<rect class="tc-hl tc-hl-hi" x="494" y="174" width="180" height="37" fill="#fff3e8"/>
<rect class="tc-hl tc-hl-lo" x="494" y="212" width="180" height="37" fill="#fff3e8"/>
${["void setup() {","  pinMode(13, OUTPUT);","}","","void loop() {","  digitalWrite(13, HIGH);","  delay(1000);","  digitalWrite(13, LOW);","  delay(1000);","}"].map((t,i)=>`<text x="500" y="${92+i*19}" font-size="9" fill="#9aa0ad">${i+1}</text><text x="516" y="${92+i*19}" font-size="10" fill="#2e3340">${t.replace(/^ +/,m=>'&#160;'.repeat(m.length))}</text>`).join('')}
<line x1="494" y1="274" x2="674" y2="274" stroke="#e1e4ea"/>
<circle class="tc-ind" cx="660" cy="291" r="6" fill="#cf8a8a"/>
<text class="tc-st tc-st-off" x="504" y="295" font-size="11" fill="#566074" font-family="Roboto,Arial,sans-serif">Simulación detenida</text>
<text class="tc-st tc-st-hi" x="504" y="295" font-size="11" font-weight="700" fill="#2e3340" font-family="Roboto,Arial,sans-serif">Pin 13 = HIGH (LED encendido)</text>
<text class="tc-st tc-st-lo" x="504" y="295" font-size="11" font-weight="700" fill="#2e3340" font-family="Roboto,Arial,sans-serif">Pin 13 = LOW (LED apagado)</text>
</g>
</svg>`;
  return `<div class="dg-tc">${svg}<ol class="dg-tc-l">${it.map((x,i)=>`<li>${dgN(i)}<span><b>${dgE(x[0])}</b>${dgE(x[1])}</span></li>`).join('')}</ol></div>`;
}
});

function figVariant(s){
  const fn=DIAG[s.figTitle]; if(!fn) return null;
  const f=s.fig; return fn(f.items||f.cols||f.cells||f.rows, f);
}
function mountFigs(root){
  /* circuito estilo Tinkercad: «Iniciar simulación» hace parpadear el LED y «Código» muestra el programa */
  $$('.dg-tc',root).forEach(w=>{
    const run=$('[data-tc="run"]',w), code=$('[data-tc="code"]',w); let t=0, on=false;
    const tap=(b,fn)=>{ b.addEventListener('click',fn); b.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); fn(); } }); };
    const step=()=>{ on=!on; w.classList.toggle('lit',on); w.dataset.ph=on?'hi':'lo'; };
    const stop=()=>{ clearInterval(t); t=0; on=false; w.classList.remove('run','lit'); delete w.dataset.ph; run.setAttribute('aria-pressed','false'); };
    tap(run,()=>{ if(t){ stop(); return; } on=false; step(); t=setInterval(step,1000); w.classList.add('run'); run.setAttribute('aria-pressed','true'); });
    tap(code,()=>{ const open=w.classList.toggle('code'); code.setAttribute('aria-pressed',open); });
  });
  /* publicación con dos interruptores */
  $$('.dg-eval',root).forEach(el=>{
    $$('[data-k]',el).forEach(b=>b.addEventListener('click',()=>{
      const k=b.dataset.k, v=el.dataset[k]==='1'?'0':'1';
      el.dataset[k]=v; b.setAttribute('aria-pressed',v==='1');
      $('span',b).textContent=v==='1'?'alta':'baja';
    }));
  });
  /* carteles */
  $$('.dg-posters',root).forEach(el=>{
    const bs=$$('[data-i]',el), fb=['Se sabe qué leer primero, pero el texto casi no se ve. Prueba otro.','Buena elección: el título manda y todo se lee sin esfuerzo.','Cuesta leerlo y no se sabe por dónde empezar. Prueba otro.','Se lee, pero todo pesa igual: no se sabe qué es lo importante. Prueba otro.'];
    bs.forEach(b=>b.addEventListener('click',()=>{
      b.classList.add('open'); bs.forEach(x=>x.classList.toggle('on',x===b));
      $('.dg-out',el).textContent=fb[+b.dataset.i];
    }));
  });
  /* puntos del resultado de búsqueda */
  $$('.dg-serp',root).forEach(el=>{
    const pins=$$('.pin',el);
    pins.forEach(b=>b.addEventListener('click',()=>{
      pins.forEach(x=>x.classList.toggle('on',x===b));
      $$('.dg-panel',el).forEach(p=>p.toggleAttribute('hidden',p.dataset.p!==b.dataset.i));
    }));
  });
  /* editor de video */
  $$('.dg-edit',root).forEach(el=>{
    const screen=$('.screen',el), range=$('input',el), out=$('.dg-out',el);
    const move=()=>{
      const t=+range.value, clip=t<34?0:t<67?1:2;
      screen.dataset.clip=clip;
      $('.scene',el).textContent=['Presentación del robot','Armado de las piezas','Prueba en la pista'][clip];
      $('.sub',el).textContent=t<34?'Club de robótica':clip===1?'Primero armamos la base.':'Ahora lo probamos.';
      $$('.vu i',el).forEach((b,i)=>b.style.height=(25+((t*(i+3)*7)%75))+'%');
      $$('.head',el).forEach(h=>h.style.left=t+'%');
    };
    range.addEventListener('input',move);
    $$('[data-k]',el).forEach(b=>b.addEventListener('click',()=>{
      const on=b.getAttribute('aria-pressed')!=='true';
      b.setAttribute('aria-pressed',on); el.classList.toggle('no-'+b.dataset.k,!on); out.textContent='';
    }));
    $('.export',el).addEventListener('click',()=>{
      const off=$$('[aria-pressed=false]',el).map(b=>b.textContent.toLowerCase());
      out.textContent=off.length?`Ojo: el archivo saldría sin ${off.join(' ni ')}.`:'Listo: se unen las tres pistas en un solo archivo.';
    });
    move();
  });
  /* filtrar resultados */
  $$('.dg-sift',root).forEach(el=>{
    const range=$('input',el), bs=$$('.marks button',el);
    const show=i=>{el.dataset.s=i; range.value=i;
      bs.forEach((b,j)=>b.classList.toggle('on',j===i));
      $$('.dg-panel',el).forEach(p=>p.toggleAttribute('hidden',+p.dataset.p!==i));
    };
    range.addEventListener('input',()=>show(+range.value));
    bs.forEach(b=>b.addEventListener('click',()=>show(+b.dataset.i)));
  });
  /* pestañas de las comparaciones */
  $$('.dg-tabs',root).forEach(el=>{
    const bs=$$('.dg-bar button',el);
    bs.forEach(b=>b.addEventListener('click',()=>{
      bs.forEach(x=>x.classList.toggle('on',x===b));
      $$('.dg-panel',el).forEach(p=>p.toggleAttribute('hidden',p.dataset.p!==b.dataset.t));
      if(el.dataset.shape!==undefined) el.dataset.shape=b.dataset.t;
    }));
  });
  /* programas y grupos */
  $$('.dg-soft',root).forEach(el=>{
    const bs=$$('.apps button',el), gs=$$('.g',el);
    bs.forEach(b=>b.addEventListener('click',()=>{
      const on=b.dataset.g.split('').map(Number);
      bs.forEach(x=>x.classList.toggle('on',x===b));
      gs.forEach((g,i)=>g.classList.toggle('on',on.includes(i)));
      $('.dg-out',el).textContent=`${b.textContent}: ${on.map(i=>gs[i].dataset.n.toLowerCase()).join(' y ')}.`;
    }));
  });
  /* recorrido de la vista */
  $$('.dg-read',root).forEach(el=>{
    const b=$('.eye',el);
    b.addEventListener('click',()=>{
      const on=el.classList.toggle('seen'); b.setAttribute('aria-pressed',on); b.textContent=on?'Quitar el recorrido':'Ver por dónde pasa la vista';
    });
  });
  /* capas de una página */
  $$('.dg-layers',root).forEach(el=>{
    const page=$('.page',el), ans=$('.ans',el), out=$('.dg-out',el), on={css:false,js:false};
    let n=0;
    const say=()=>out.textContent=on.css&&on.js?'Las tres capas: contenido, diseño y respuesta.':on.css?'HTML y CSS: ya tiene diseño, pero el botón no responde.':on.js?'HTML y JavaScript: el botón responde, aunque se ve sin diseño.':'Solo HTML: hay contenido, sin diseño ni respuesta.';
    $$('[data-l]',el).forEach(b=>b.addEventListener('click',()=>{
      const l=b.dataset.l; on[l]=!on[l];
      b.classList.toggle('on',on[l]); b.setAttribute('aria-pressed',on[l]);
      page.classList.toggle('css',on.css); $$('.legend>div',el)[l==='css'?1:2].classList.toggle('on',on[l]);
      if(!on.js){ans.textContent=''; n=0} say();
    }));
    $('.go',el).addEventListener('click',()=>{
      if(on.js) ans.textContent=`¡Inscripción recibida! (${++n})`;
      else out.textContent='El botón no hace nada: falta JavaScript.';
    });
  });
  /* rutas */
  $$('.dg-road',root).forEach(el=>{
    $$('.r',el).forEach(b=>b.addEventListener('click',()=>{el.classList.remove('go-a','go-b'); el.classList.add('go-'+b.dataset.r)}));
  });
  /* mensaje viral */
  $$('.dg-phone',root).forEach(el=>{
    const found=JSON.parse(el.dataset.found), it=JSON.parse(el.dataset.steps), next=$('.next',el), out=$('.dg-out',el);
    let k=0;
    const show=i=>{k=i;
      $('h5',el).textContent=`${i+1}. ${it[i][0]}`; $('.q',el).textContent=it[i][1]; $('.f',el).textContent=found[i];
      $$('.dots button',el).forEach((b,j)=>{b.classList.toggle('on',j===i); b.classList.toggle('done',j<i)});
      $('.dec',el).hidden=i!==it.length-1; out.textContent=''; next.textContent=i===it.length-1?'Volver al inicio':'Siguiente paso';
    };
    $$('.dots button',el).forEach(b=>b.addEventListener('click',()=>show(+b.dataset.i)));
    next.addEventListener('click',()=>show((k+1)%it.length));
    const fb=['No: sin origen y sin confirmación, compartirlo puede dañar a alguien.','Sirve si ya lo habías compartido: avisa que no está confirmado y da la razón.','Bien. No lo reenvíes y explica a quien te lo mandó lo que revisaste.'];
    $$('[data-d]',el).forEach(b=>b.addEventListener('click',()=>out.textContent=fb[+b.dataset.d]));
    show(0);
  });
  /* libros */
  $$('.dg-shelf',root).forEach(el=>{
    const it=JSON.parse(el.dataset.items), bs=$$('.book',el);
    const show=i=>{bs.forEach((b,j)=>b.classList.toggle('on',j===i)); $('.dg-out',el).innerHTML=`<b>${i+1}. ${it[i][0]}:</b> ${it[i][1]}.`};
    bs.forEach(b=>b.addEventListener('click',()=>show(+b.dataset.i))); show(0);
  });
  /* sellos */
  $$('.dg-stamps',root).forEach(el=>{
    const bs=$$('.stamp',el);
    bs.forEach(b=>b.addEventListener('click',()=>{
      b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true');
      const n=bs.filter(x=>x.getAttribute('aria-pressed')==='true').length;
      $('.dg-out',el).textContent=n===bs.length?'Hoja completa: revisas, declaras y respondes por el resultado.':`${n} de ${bs.length} sellos.`;
    }));
  });
  /* boletín CRAAP */
  $$('.dg-card',root).forEach(el=>{
    const rows=$$('.crit',el), val=rows.map(()=>0);
    rows.forEach((r,i)=>$$('button',r).forEach(b=>b.addEventListener('click',()=>{
      val[i]=+b.dataset.v; $$('button',r).forEach(x=>x.classList.toggle('on',x===b));
      const left=val.filter(v=>!v).length, sum=val.reduce((a,v)=>a+v,0), weak=rows.filter((_,j)=>val[j]===1).map(x=>$('b',x).textContent);
      $('.dg-out',el).textContent=left?`Faltan ${left} por calificar.`:`Total ${sum} de 15. ${weak.length?'Revisa antes de usarla: '+weak.join(', ')+'.':sum>=13?'Fuente sólida.':'Úsala junto con otra fuente.'}`;
    })));
  });
}

const GAMES = {dron,ranita,topo,piramide,tiro,nubes,ritmo,cesta,catapulta,foto,pesca,portero,moto,culebra,match,order,classify,flip,terminal,hotspot,semaforo,caza,cuadricula,ruleta,escenario,armar,caida,lab,crucigrama,reloj,escape:escapeRoom,arrastrar,sopa,conectar,completar,atrapa,anagrama,quiz:(el,g)=>quiz(el,g.items,{label:g.label||'Caso'})};
const KIND = {dron:'Juego de vuelo',topo:'Juego de reflejos',piramide:'Juego de armado',tiro:'Tiro al blanco',nubes:'Parejas en las nubes',ritmo:'Juego de ritmo',cesta:'Juego de puntería',catapulta:'Juego de catapulta',foto:'Juego de encuadre',pesca:'Juego de pesca',portero:'Juego de portería',moto:'Juego de carriles',culebra:'Juego de la culebrita',ranita:'Juego de saltos',match:'Emparejamiento',order:'Ordenar pasos',classify:'Clasificación',flip:'Memoria',terminal:'Simulación',hotspot:'Diagrama interactivo',semaforo:'Verdadero o falso',caza:'Detección de errores',cuadricula:'Pizarrón',ruleta:'Ruleta de retos',escenario:'Toma de decisiones',armar:'Constructor',caida:'Clasificación al vuelo',lab:'Laboratorio de código',crucigrama:'Crucigrama',reloj:'Reto contrarreloj',escape:'Escape room',arrastrar:'Arrastrar y soltar',sopa:'Sopa de letras',conectar:'Unir con líneas',completar:'Completar el texto',atrapa:'Reto de reflejos',anagrama:'Armar palabras',quiz:'Casos'};
function gameSteps(g){
  const t=String(g.hint||'').replace(/<[^>]+>/g,'').trim();
  const parts=t?t.split(/(?<=[.!?])\s+/).filter(Boolean):[];
  return parts.length?parts:['Lee con calma lo que se pide.','Responde y revisa la retroalimentación.','Puedes repetir la actividad todas las veces que quieras.'];
}
function gameBlock(g){
  return `<div class="game"><div class="game-head"><h3>${g.title}</h3><span class="kindtag">${KIND[g.type]||'Actividad'}</span></div><div class="gintro"><h4>Instrucciones</h4><ol>${gameSteps(g).map(x=>`<li>${x}</li>`).join('')}</ol><button type="button" class="gplay">Empezar actividad</button></div><div class="gbody" data-type="${g.type}" hidden></div></div>`;
}
function mountGames(root,list){
  $$('.gbody',root).forEach((el,k)=>{ const g=list[k]; if(!g||!GAMES[g.type]) return;
    const intro=$('.gintro',el.parentNode), btn=$('.gplay',el.parentNode);
    btn.addEventListener('click',()=>{ intro.hidden=true; el.hidden=false; GAMES[g.type](el,g); },{once:true});
  });
}

/* ---------------- Bloques de contenido ---------------- */
const LVL = {1:'Nivel 1 · Panorama general',2:'Nivel 2 · De cerca',3:'Nivel 3 · En detalle'};
function planHTML(p){
  if(!p) return '';
  return `<div class="plan"><h4>Lo que trabajamos esta semana</h4><p class="ind"><b>Indicador de logro.</b> ${p.ind}</p><div class="plan-grid"><div><b>Saber</b><span>${p.con}</span></div><div><b>Hacer</b><span>${p.pro}</span></div><div><b>Ser</b><span>${p.act}</span></div></div></div>`;
}
const cleanH = h=>{const t=String(h).replace(/^(Panorama|De cerca|En detalle|Ilustración):\s*/,'').trim();return t.replace(/^([¿¡«"']*)(\S)/,(m,a,c)=>a+c.toUpperCase())};
const isDeep = s=>!s.lab && (/^Ejemplo guiado/.test(s.h||'') || ((s.lvl===3||!s.lvl) && !s.fig && !s.art));
function sectionHTML(s,fv){
  let h = `<div class="sec${s.lvl?' lv'+s.lvl:''}">${s.lvl?`<div class="lvl"><span class="dots">${[1,2,3].map(k=>`<i class="${k<=s.lvl?'on':''}"></i>`).join('')}</span>${LVL[s.lvl]}</div>`:''}${s.h?`<h3><span class="dot"></span>${cleanH(s.h)}</h3>`:''}${s.lead?`<p class="lead">${s.lead}</p>`:''}`;
  (Array.isArray(s.p)?s.p:s.p?[s.p]:[]).forEach(p=>h+=`<p>${p}</p>`);
  if(s.flow) h+=`<ol class="flow${fv?' fv-'+fv:''}">${s.flow.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  if(s.cards) h+=`<div class="kcards">${s.cards.map((k,n)=>`<div class="kc"><span class="n">${n+1}</span><b>${k[0]}</b><p>${k[1]}</p></div>`).join('')}</div>`;
  if(s.vs) h+=`<div class="vs">${s.vs.map(c=>`<div class="${c.c||''}"><h4>${c.h}</h4><ul>${c.list.map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>`;
  if(s.list) h+=`<ul>${s.list.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  if(s.ol) h+=`<ol>${s.ol.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  if(s.kv) h+=`<div class="kv">${s.kv.map(k=>`<div><b>${k[0]}</b><span>${k[1]}</span></div>`).join('')}</div>`;
  if(s.table) h+=`<div class="tblwrap"><table><thead><tr>${s.table.head.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if(s.art) h+=`<figure class="art">${ART.map[s.art]()}${s.cap?`<figcaption>${s.cap}</figcaption>`:''}</figure>`;
  const own = s.fig?figVariant(s):null;
  if(own) h+=`<figure class="art dg"><div class="art-t">${s.figTitle}</div>${own}${s.cap?`<figcaption>${s.cap}</figcaption>`:''}</figure>`;
  else if(s.fig) h+=`<figure class="art"><div class="art-t">${s.figTitle||''}</div>${ART.fig(s.fig)}${s.cap?`<figcaption>${s.cap}</figcaption>`:''}</figure>`;
  if(s.code) h+=`<pre class="codeblock"><code>${String(s.code).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</code></pre>`;
  if(s.lab) h+=`<div class="labbody"></div>`;
  if(s.term) h+=`<pre class="term">${s.term}</pre>`;
  (Array.isArray(s.note)?s.note:s.note?[s.note]:[]).forEach(n=>{const d=NOTE[n.k||'tip'];h+=`<div class="note ${d[0]}"><b class="t">${n.t||d[1]}</b>${n.x}</div>`});
  return h+'</div>';
}
/* imágenes y páginas interactivas (src/data/media.js) */
const escH = t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
function imgHTML(m){
  return `<figure class="photo"${m.w?` style="max-width:${m.w}px"`:''}><h4>${m.title}</h4><img src="${m.src}" alt="${escH(m.alt)}" loading="lazy"><figcaption>${m.cap}<small>Imagen: <a href="${m.page}" target="_blank" rel="noopener">${escH(m.by)}</a> · <a href="${m.licurl}" target="_blank" rel="noopener">${m.lic}</a> · Wikimedia Commons</small></figcaption></figure>`;
}
function labHTML(m){
  return `<div class="xlab"><span class="xk">${m.kind}</span><h4>${m.title}</h4><ol>${m.do.map(x=>`<li>${x}</li>`).join('')}</ol>${m.code?`<pre class="codeblock"><code>${escH(m.code)}</code></pre>`:''}<div class="xbtns">${m.embed?`<button type="button" class="xopen" data-src="${m.embed}" data-title="${escH(m.title)}">Abrir aquí</button>`:''}${m.links?m.links.map((l,i)=>`<a class="${m.embed||i?'alt':''}" href="${l[1]}" target="_blank" rel="noopener">Abrir ${l[0]}</a>`).join(''):`<a class="${m.embed?'alt':''}" href="${m.url}" target="_blank" rel="noopener">Abrir en otra pestaña</a>`}</div><div class="xframe" hidden></div><small>${m.note}</small></div>`;
}
function mountLabs(root){
  root.querySelectorAll('.xopen').forEach(b=>b.addEventListener('click',()=>{
    const box=b.closest('.xlab').querySelector('.xframe');
    if(box.hidden){
      box.innerHTML=`<iframe src="${b.dataset.src}" title="${escH(b.dataset.title)}" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe><p>Puede tardar unos segundos en cargar. Si queda en blanco, usa «Abrir en otra pestaña».</p>`;
      box.hidden=false; b.textContent='Cerrar';
    }else{ box.hidden=true; box.innerHTML=''; b.textContent='Abrir aquí'; }
  }));
}
function contentHTML(P){
  /* las listas de pasos cambian de estilo de una semana a otra */
  const m=/u(\d)-semana-(\d+)/.exec(P.id||'')||[0,0,0], fv=['linea','chev','num','zig','nota'][(Number(m[1])*2+Number(m[2]))%5];
  const secs = P.sections.map(s=>isDeep(s)?`<details class="deep"><summary>${cleanH(s.h)}</summary>${sectionHTML(s,fv)}</details>`:sectionHTML(s,fv));
  secs.splice(Math.min(2,secs.length),0,widgetHTML(P.id));
  secs.splice(1,0,illusHTML(P.id));   // la ilustración va en el desarrollo, no al inicio
  const facts = P.facts?`<div class="facts">${P.facts.map(f=>`<div><b>${f[0].replace(/</g,'&lt;')}</b>${f[1]}</div>`).join('')}</div>`:'';
  const media = P.media||[];
  const labs = media.filter(x=>x.t==='lab');
  secs.splice(Math.min(4,secs.length),0,...media.filter(x=>x.t==='img').map(imgHTML));   // imágenes a media lectura
  return facts+secs.join('')+(labs.length?'<h3 class="rec-h">Explóralo tú</h3>'+labs.map(labHTML).join(''):'');
}
function videoHTML(v){
  if(!v) return '';
  const q = v.q?`https://www.youtube.com/results?search_query=${encodeURIComponent(v.q)}`:null;
  if(v.id) return `<h3 class="rec-h">Video recomendado</h3><div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${v.id}" referrerpolicy="strict-origin-when-cross-origin" title="${v.title||'Video'}" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="vcap">${v.title||''}${v.title?' · ':''}<a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">Abrir en YouTube</a></p>${v.why?`<p class="vwhy"><b>Qué observar:</b> ${v.why}</p>`:''}`;
  return `<h3 class="rec-h">Video sugerido</h3><div class="videoalt"><div class="pl">&#9654;&#xFE0E;</div><div><b>Busca un video de apoyo sobre este tema</b><br><span class="vcap">Consulta los recursos de abajo o <a href="${q}" target="_blank" rel="noopener">búscalo en YouTube</a>.</span></div></div>`;
}
function resourcesHTML(list){
  if(!list||!list.length) return '';
  const card=r=>`<a class="res" href="${r[1]}" target="_blank" rel="noopener"><span class="rt">${r[2]||'Recurso'}</span><b>${r[0]}</b>${r[3]?`<span class="rs">${r[3]}</span>`:''}</a>`;
  const first=list.slice(0,3), rest=list.slice(3);
  return `<h3 class="rec-h">Para profundizar</h3><div class="reslist">${first.map(card).join('')}</div>${rest.length?`<details class="more"><summary>Ver ${rest.length} recurso${rest.length>1?'s':''} más</summary><div class="reslist">${rest.map(card).join('')}</div></details>`:''}`;
}
function sourcesHTML(list){
  if(!list||!list.length) return '';
  return `<details class="more"><summary>Fuentes consultadas (${list.length})</summary><ul class="src">${list.map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a></li>`).join('')}</ul></details>`;
}
function checklistHTML(items,key){
  return `<div class="progress"><i></i></div><ul class="check" data-key="${key}">${items.map((t,k)=>`<li data-k="${k}"><input type="checkbox"><span>${t}</span></li>`).join('')}</ul><div class="stat-row"><span class="cnt"></span></div>`;
}
function mountChecklists(root){
  $$('ul.check',root).forEach(ul=>{
    const key='c:'+ul.dataset.key; let saved=[]; try{saved=JSON.parse(store.get(key)||'[]')}catch(e){}
    const lis=$$('li',ul), bar=ul.previousElementSibling.firstElementChild, cnt=ul.nextElementSibling.firstElementChild;
    const upd=()=>{const n=lis.filter(l=>l.classList.contains('done')).length;bar.style.width=(n/lis.length*100)+'%';cnt.innerHTML=`Completado: <b>${n}</b> de ${lis.length}`+(n===lis.length?' ':'');store.set(key,JSON.stringify(lis.map((l,k)=>l.classList.contains('done')?k:-1).filter(k=>k>=0)))};
    lis.forEach((li,k)=>{
      const cb=$('input',li); if(saved.includes(k)){li.classList.add('done');cb.checked=true}
      li.addEventListener('click',e=>{ if(e.target!==cb) cb.checked=!cb.checked; li.classList.toggle('done',cb.checked); upd(); });
    });
    upd();
  });
}

/* ---------------- Tipos de página ---------------- */
/* Cada semana es UNA página de desplazamiento vertical con cinco secciones:
   1 CONTENIDO · 2 VIDEO O RECURSO DE APOYO · 3 ACTIVIDADES E INSTRUCCIONES DE TRABAJO
   · 4 ACTIVIDAD INTERACTIVA · 5 MINI QUIZ. Los objetivos no se muestran como sección. */
function secHead(id,title){ return `<div class="wsec-h" id="${id}"><h2>${title}</h2><hr></div>`; }
function practiceHTML(pr,key){
  const tools = pr.tools||pr.materials;
  const dl = Array.isArray(pr.deliverables)?pr.deliverables:(pr.deliver?[pr.deliver]:[]);
  return `<div class="prac"><div class="prac-head">${pr.kind?`<span class="kind">${pr.kind}</span>`:''}<h3>${pr.title}</h3></div>
    <div class="meta">${pr.mode?`<span>Modalidad: ${pr.mode}</span>`:''}${tools?`<span>Herramientas: ${tools}</span>`:''}</div>
    ${pr.intro?`<p>${pr.intro}</p>`:''}
    <h4 class="prac-h">Instrucciones paso a paso</h4>${checklistHTML(pr.steps,key)}
    ${dl.length?`<div class="note safe"><b class="t">Entregable${dl.length>1?'s':''}</b>${dl.length>1?`<ul>${dl.map(x=>`<li>${x}</li>`).join('')}</ul>`:dl[0]}</div>`:''}
    ${pr.criteria&&pr.criteria.length?`<details class="more"><summary>Revisa antes de entregar</summary><ul class="sq crit">${pr.criteria.map(x=>`<li>${x}</li>`).join('')}</ul></details>`:''}</div>`;
}
function weekPage(P,ctx){
  const col = P.color, pr = P.practice, games = (P.games||[]).slice(0,2), quizOn = P.quiz&&P.quiz.length;
  let h = `<div class="wkpage" style="--c:${col}">`;
  if(ctx.mode==='embed') h+=`<div class="week-head"><div><span class="badge">${P.unitLabel} · Semana ${P.n}</span><h2>${P.title}</h2><p>${P.summary}</p></div></div>`;
  h+=`<nav class="wnav" aria-label="Secciones de la semana">${[['contenido','Contenido'],['recurso','Video'],['actividades','Actividades'],['actividad-interactiva','Actividad interactiva'],['mini-quiz','Mini quiz']].filter(x=>x[0]!=='actividad-interactiva'||games.length).map(x=>`<a href="#${x[0]}">${x[1]}</a>`).join('')}</nav>`;
  h+=`<section class="wsec">${secHead('contenido','Contenido')}${contentHTML(P)}</section>`;
  h+=`<section class="wsec">${secHead('recurso','Video o recurso de apoyo')}${videoHTML(P.video)}${resourcesHTML(P.resources)}${sourcesHTML(P.sources)}</section>`;
  h+=`<section class="wsec">${secHead('actividades','Actividades e instrucciones de trabajo')}${practiceHTML(pr,P.id)}</section>`;
  if(games.length){
    h+=`<section class="wsec">${secHead('actividad-interactiva','Actividad interactiva')}${games.map(gameBlock).join('')}</section>`;
  }
  if(quizOn) h+=`<section class="wsec">${secHead('mini-quiz','Mini quiz')}<p class="wsec-intro">Comprueba lo aprendido. No afecta tu nota: es para practicar. Las respuestas cambian de lugar en cada intento.</p><div id="quizmount"></div></section>`;
  h+=`</div>`;
  return {html:h, mount(root){
    mountWidgets(root); mountLabs(root); mountFigs(root);
    const labs=P.sections.filter(s=>s.lab).map(s=>s.lab);
    $$('.labbody',root).forEach((el,k)=>{ if(labs[k]) lab(el,Object.assign({id:P.id+'-l'+k},labs[k])); });
    if(games.length) mountGames(root,games);
    if(quizOn) quiz($('#quizmount',root),P.quiz,{key:P.id});
    mountChecklists(root);
    const hs=location.hash.replace('#',''); if(hs){ const t=document.getElementById(hs); if(t) setTimeout(()=>t.scrollIntoView(),50); }
  }};
}

/* ============================================================
   Páginas de proyecto: ficha, ruta por fases, y en cada fase un ejemplo y su rúbrica.
   Los textos del proyecto y las rúbricas están en src/data/projects.js.
   Los ejemplos de abajo son inventados y solo muestran cómo puede verse cada entrega.
   ============================================================ */
const PJ_ICO = {
  ask:'<path d="M18 18a6 6 0 1 1 9 5c-2 1.4-3 2.6-3 5"/><path d="M24 35v.5"/><circle cx="24" cy="24" r="21"/>',
  flag:'<path d="M12 44V6M12 8h24l-5 8 5 8H12"/>',
  box:'<path d="M24 4l18 9v22l-18 9-18-9V13zM6 13l18 9 18-9M24 22v22"/>',
  tool:'<path d="M31 6a11 11 0 0 0-10 15L6 36l6 6 15-15a11 11 0 0 0 15-10l-7 7-8-2-2-8z"/>',
  spark:'<path d="M24 4l5 14 15 6-15 6-5 14-5-14-15-6 15-6z"/>',
  globe:'<circle cx="24" cy="24" r="20"/><path d="M4 24h40M24 4c-12 12-12 28 0 40M24 4c12 12 12 28 0 40"/>',
  check:'<rect x="7" y="7" width="34" height="34" rx="6"/><path d="M15 24l7 7 12-14"/>'
};
const pjIco = n=>`<svg class="pj-ico" viewBox="0 0 48 48" aria-hidden="true">${PJ_ICO[n]}</svg>`;

/* portada dibujada de cada proyecto */
const PJ_COVER = {
1:['Periódico digital abierto en una tableta, con una cámara y un micrófono',
  '<rect x="34" y="18" width="200" height="164" rx="16" fill="#2e3340"/><rect x="46" y="30" width="176" height="140" rx="5" fill="#fff"/><rect x="56" y="40" width="156" height="20" rx="3" fill="#e07a2c"/><text x="134" y="55" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">VOCES TEC</text><rect x="56" y="68" width="92" height="56" rx="3" fill="#fff3e8"/><path d="M60 120l26-30 18 18 14-12 26 24z" fill="#e07a2c"/><circle cx="130" cy="82" r="7" fill="#f2a65a"/><g fill="#aab0be"><rect x="156" y="68" width="56" height="7" rx="3"/><rect x="156" y="81" width="56" height="5" rx="2"/><rect x="156" y="92" width="48" height="5" rx="2"/><rect x="156" y="103" width="52" height="5" rx="2"/><rect x="156" y="114" width="36" height="5" rx="2"/><rect x="56" y="134" width="156" height="5" rx="2"/><rect x="56" y="146" width="140" height="5" rx="2"/><rect x="56" y="158" width="150" height="5" rx="2"/></g><rect x="224" y="112" width="72" height="52" rx="8" fill="#e07a2c"/><rect x="236" y="104" width="24" height="10" rx="3" fill="#e07a2c"/><circle cx="260" cy="138" r="17" fill="#fff"/><circle cx="260" cy="138" r="9" fill="#2e3340"/><g stroke="#2e3340" stroke-width="5" fill="none" stroke-linecap="round"><path d="M262 48v10a14 14 0 0 0 28 0V48M276 72v14M264 86h24"/></g><rect x="266" y="24" width="20" height="38" rx="10" fill="#2e3340"/>'],
2:['Robot frente a una cámara dentro de un cuadro de video con barra de reproducción',
  '<rect x="28" y="20" width="264" height="160" rx="14" fill="#2e3340"/><rect x="40" y="32" width="240" height="116" rx="5" fill="#fff"/><rect x="40" y="120" width="240" height="28" fill="#fff3e8"/><rect x="118" y="62" width="64" height="48" rx="12" fill="#e07a2c"/><circle cx="136" cy="84" r="9" fill="#fff"/><circle cx="164" cy="84" r="9" fill="#fff"/><circle cx="137" cy="85" r="4" fill="#2e3340"/><circle cx="165" cy="85" r="4" fill="#2e3340"/><rect x="136" y="100" width="28" height="4" rx="2" fill="#2e3340"/><path d="M150 62V48" stroke="#2e3340" stroke-width="4"/><circle cx="150" cy="46" r="6" fill="#2e3340"/><circle cx="128" cy="122" r="14" fill="#2e3340"/><circle cx="172" cy="122" r="14" fill="#2e3340"/><circle cx="128" cy="122" r="5" fill="#aab0be"/><circle cx="172" cy="122" r="5" fill="#aab0be"/><g fill="none" stroke="#e07a2c" stroke-width="4" stroke-linecap="round"><path d="M198 70a22 22 0 0 1 0 30"/><path d="M210 60a38 38 0 0 1 0 50"/></g><rect x="238" y="66" width="12" height="82" fill="#aab0be"/><path d="M48 158l12 7-12 7z" fill="#fff"/><rect x="70" y="163" width="208" height="5" rx="2.5" fill="#566074"/><rect x="70" y="163" width="96" height="5" rx="2.5" fill="#e07a2c"/><circle cx="166" cy="165.5" r="6" fill="#fff"/>'],
3:['Celular con una lección de robótica conectado a un robot en una cuadrícula',
  '<rect x="38" y="12" width="104" height="176" rx="18" fill="#2e3340"/><rect x="46" y="26" width="88" height="146" rx="5" fill="#fff"/><rect x="54" y="34" width="72" height="12" rx="3" fill="#e07a2c"/><g fill="#aab0be"><rect x="54" y="54" width="72" height="5" rx="2"/><rect x="54" y="65" width="56" height="5" rx="2"/></g><rect x="54" y="80" width="72" height="18" rx="5" fill="#fff3e8" stroke="#e07a2c" stroke-width="2"/><rect x="62" y="102" width="64" height="18" rx="5" fill="#fff3e8" stroke="#e07a2c" stroke-width="2"/><rect x="54" y="124" width="72" height="18" rx="5" fill="#fff3e8" stroke="#e07a2c" stroke-width="2"/><rect x="66" y="150" width="48" height="15" rx="7.5" fill="#2e3340"/><path d="M148 100h26" stroke="#e07a2c" stroke-width="4" stroke-dasharray="6 5"/><g fill="#fff" stroke="#aab0be" stroke-width="2"><path d="M180 46h104v104H180zM214.7 46v104M249.3 46v104M180 80.7h104M180 115.3h104"/></g><path d="M197 133V98h35V63h35" fill="none" stroke="#e07a2c" stroke-width="4" stroke-dasharray="7 5"/><rect x="185" y="121" width="24" height="24" rx="6" fill="#2e3340"/><circle cx="192" cy="130" r="3" fill="#fff"/><circle cx="202" cy="130" r="3" fill="#fff"/><path d="M262 76V50h20l-6 8 6 8h-20" fill="#e07a2c" stroke="#2e3340" stroke-width="2"/>']
};
const pjCover = n=>`<svg class="pj-cover" viewBox="0 0 320 200" role="img" aria-label="${PJ_COVER[n][0]}">${PJ_COVER[n][1]}</svg>`;

/* ---------- piezas comunes de los ejemplos ---------- */
const pjDoc = (title,body,cls)=>`<div class="pj-doc${cls?' '+cls:''}"><div class="pj-doc-h">${title}</div><div class="pj-doc-b">${body}</div></div>`;
const pjTable = (head,rows)=>`<div class="pj-scroll"><table class="pj-t"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td data-h="${head[i]}">${c}</td>`:`<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const pjVideo = (id,title,why)=>`<div class="video"><iframe data-keep src="https://www.youtube-nocookie.com/embed/${id}" referrerpolicy="strict-origin-when-cross-origin" title="${title}" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="pj-note">${why} <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Abrir en YouTube</a></p>`;
const pjBars = (title,rows,total)=>`<div class="pj-bars"><b>${title}</b>${rows.map(r=>`<div class="pj-bar"><span>${r[0]}</span><i><u style="width:${Math.round(r[1]/total*100)}%"></u></i><em>${r[1]} de ${total}</em></div>`).join('')}</div>`;
const pjReflex = (q,a)=>pjDoc('Reflexión escrita · fragmento',q.map((x,i)=>`<p class="pj-q">${x}</p><p class="pj-hand">${a[i]}</p>`).join(''));

/* ---------- ejemplos por proyecto y fase: [pestaña, html] ---------- */
const pjArticle = {
  portada:['Portada','Feria científica: el liceo abre sus laboratorios','Una sola noticia principal, con foto, y debajo los accesos a cada sección.','Noticia','Redacción Voces TEC'],
  cronica:['Crónica','Seis horas armando un robot que no quería girar','A las ocho de la mañana el motor izquierdo seguía mudo. El equipo respiró, revisó los cables y volvió a empezar.','Crónica','Nombre del redactor'],
  entrevista:['Entrevista','«Aprendí más cuando algo falló»','Pregunta: ¿Qué fue lo más difícil del proyecto? Respuesta: Entender por qué el sensor medía mal a pocos centímetros.','Entrevista','Nombre de quien entrevista'],
  editorial:['Editorial','Antes de reenviar, comprobemos','Como redacción opinamos que ninguna noticia del liceo debe circular sin fuente, fecha y autor.','Editorial','Equipo editorial']
};
const PJ_EX = {
1:[
 [['Acta del equipo', pjDoc('Acta del equipo de redacción · Equipo 2',
    pjTable(['Rol','Responsable','Se encarga de'],[['Editor','Integrante A','Revisar y aprobar antes de publicar'],['Redactor','Integrante B','Entrevistas y textos'],['Fotógrafo','Integrante C','Fotos con consentimiento'],['Diseñador web','Integrante D','Menú, portada y accesibilidad']])
    +'<h5>Acuerdo de netiqueta</h5><ul><li>Respondemos los mensajes del equipo antes del día siguiente.</li><li>No publicamos fotos de nadie sin su permiso.</li><li>Corregimos el texto, no atacamos a la persona.</li></ul><h5>Temas posibles</h5><div class="pj-tags"><span>Torneo de robótica</span><span>Huerto escolar</span><span>Entrevista a un egresado</span></div>')]],
 [['Cuadro comparativo', pjTable(['Plataforma','Sirve para','Quién publica','En Voces TEC'],[['Blog','Entradas por fecha, con opinión','Una o varias personas autoras','Columna de opinión'],['Wiki','Construir información entre muchos','Cualquiera con permiso de edición','Glosario del equipo'],['Sitio web','Páginas estables y ordenadas','Quien administra el sitio','El medio completo'],['Red social','Avisos breves y conversación','Cada cuenta','Anunciar cada artículo']])],
  ['Noticia reescrita', '<div class="pj-two"><div class="pj-before"><span>Como en papel</span><p>El pasado viernes, en el marco de las actividades que cada año organiza nuestro establecimiento y con la presencia de docentes y familias, se llevó a cabo una feria en la que participaron varios grados, y al final se anunció que el equipo de robótica representará al liceo.</p></div><div class="pj-after"><span>Para la Web</span><h5>El equipo de robótica representará al liceo</h5><p><b>El anuncio se hizo el viernes, al cierre de la feria científica.</b></p><h6>Qué pasó en la feria</h6><ul><li>Participaron varios grados.</li><li>Asistieron docentes y familias.</li></ul><p class="pj-link">Ver las fotos de la feria</p></div></div>'],
  ['Ficha de metadatos', pjDoc('Ficha de metadatos · artículo modelo','<dl class="pj-dl"><dt>Título</dt><dd>El equipo de robótica representará al liceo</dd><dt>Descripción</dt><dd>El anuncio se hizo al cierre de la feria científica del Liceo TEC.</dd><dt>Etiquetas</dt><dd>robótica, feria científica, Liceo TEC</dd><dt>Autoría</dt><dd>Equipo 2 de redacción</dd><dt>Texto alternativo</dt><dd>Tres estudiantes ajustan un robot sobre una mesa</dd><dt>Licencia</dt><dd>CC BY-NC 4.0</dd><dt>Uso de IA</dt><dd>Se usó para revisar la ortografía; el equipo comprobó cada cambio.</dd></dl>')
    +'<p class="pj-note">Prueba tu título y tu descripción en <a href="https://metatags.io/" target="_blank" rel="noopener">Meta Tags</a> para ver si salen cortados.</p>']],
 [['Sitio en construcción', '<div class="pj-web"><div class="pj-web-top"><i></i><i></i><i></i><span>sites.google.com/…/voces-tec</span></div><div class="pj-web-nav"><b>VOCES TEC</b>'
    +Object.keys(pjArticle).map((k,i)=>`<button type="button" class="${i?'':'on'}" data-art="${k}">${pjArticle[k][0]}</button>`).join('')+'</div>'
    +Object.entries(pjArticle).map(([k,a],i)=>`<article data-page="${k}"${i?' hidden':''}><div class="pj-photo"><span>Foto con texto alternativo y crédito</span></div><h5>${a[1]}</h5><small>Por ${a[4]} · Fecha de publicación</small><p>${a[2]}</p><div class="pj-meta" hidden><b>Etiquetas:</b> ${a[3].toLowerCase()}, Liceo TEC · <b>Licencia:</b> CC BY-NC 4.0 · <b>Descripción:</b> ${a[1]}</div></article>`).join('')
    +'<button type="button" class="pj-btn line" data-meta aria-pressed="false">Ver metadatos</button></div><p class="pj-note">Maqueta de ejemplo: usa el menú. Tu sitio se construye en Google Sites.</p>'],
  ['Video: Google Sites', pjVideo('8pE1wWHQqbM','Tutorial de Google Sites para principiantes','Fíjate en cómo se crea el menú, se agregan páginas y se publica.')]],
 [['Prueba con usuarios', pjBars('¿Qué lograron hacer sin ayuda?',[['Encontrar la entrevista',9],['Saber quién escribió',6],['Volver a la portada',8],['Leer cómodo en celular',5]],10)
    +'<div class="pj-two"><div class="pj-before"><span>Encontramos</span><p>La firma queda muy abajo y la letra se ve pequeña en el celular.</p></div><div class="pj-after"><span>Cambiamos</span><p>La firma pasó debajo del título y los párrafos son más cortos.</p></div></div>'],
  ['Presentación oral', '<ol class="pj-slides"><li><b>Nuestro medio</b><span>Qué es Voces TEC y para quién es</span></li><li><b>Cómo trabajamos</b><span>Roles, calendario y revisiones</span></li><li><b>Diseño y metadatos</b><span>Una decisión explicada con captura</span></li><li><b>Lo que mejoramos</b><span>Resultado de la prueba con usuarios</span></li></ol>'],
  ['Reflexión', pjReflex(['¿Cuándo comuniqué con integridad?','¿Qué haría distinto?'],['Cambié un titular que exageraba lo que dijo la persona entrevistada, aunque llamaba más la atención.','Pediría los permisos de las fotos antes de tomarlas y no después.'])]]
],
2:[
 [['Ficha del tema', pjDoc('Ficha de selección del tema','<div class="pj-side"><svg viewBox="0 0 200 140" role="img" aria-label="Sensor ultrasónico con dos cilindros y cuatro pines"><rect x="14" y="26" width="172" height="76" rx="8" fill="#2e3340"/><circle cx="60" cy="64" r="29" fill="#aab0be"/><circle cx="140" cy="64" r="29" fill="#aab0be"/><circle cx="60" cy="64" r="20" fill="#566074"/><circle cx="140" cy="64" r="20" fill="#566074"/><g stroke="#e07a2c" stroke-width="5"><path d="M82 102v30M94 102v30M106 102v30M118 102v30"/></g><text x="60" y="68" text-anchor="middle" font-size="11" fill="#fff">emite</text><text x="140" y="68" text-anchor="middle" font-size="11" fill="#fff">recibe</text></svg><dl class="pj-dl"><dt>Componente</dt><dd>Sensor ultrasónico</dd><dt>Para quién</dt><dd>Familias y estudiantes de básico</dd><dt>Pregunta</dt><dd>¿Cómo sabe el robot que hay una pared?</dd><dt>Por qué</dt><dd>Se ve en las ferias, pero casi nadie sabe qué hacen sus «ojos».</dd></dl></div>')]],
 [['Storyboard', '<div class="pj-board">'+[
      ['Plano general','El robot avanza hacia una pared.','Voz: «¿Cómo sabe que debe parar?»','<rect x="14" y="34" width="34" height="26" rx="6" fill="#e07a2c"/><circle cx="21" cy="63" r="6" fill="#2e3340"/><circle cx="41" cy="63" r="6" fill="#2e3340"/><rect x="98" y="8" width="10" height="62" fill="#aab0be"/><path d="M52 47h28m-8-6l8 6-8 6" stroke="#2e3340" stroke-width="3" fill="none"/>'],
      ['Primer plano','El sensor llena la pantalla.','Voz: «Estos no son ojos».','<rect x="12" y="18" width="96" height="44" rx="6" fill="#2e3340"/><circle cx="38" cy="40" r="17" fill="#aab0be"/><circle cx="82" cy="40" r="17" fill="#aab0be"/>'],
      ['Animación','Las ondas salen y regresan.','Efecto: «ping».','<rect x="10" y="26" width="20" height="30" rx="4" fill="#2e3340"/><g fill="none" stroke="#e07a2c" stroke-width="3"><path d="M40 28a18 18 0 0 1 0 26M54 20a30 30 0 0 1 0 42M68 14a42 42 0 0 1 0 54"/></g><rect x="98" y="8" width="10" height="62" fill="#aab0be"/>'],
      ['Plano medio','El robot se detiene y gira.','Texto: «Distancia = velocidad × tiempo ÷ 2».','<rect x="48" y="30" width="34" height="26" rx="6" fill="#e07a2c"/><circle cx="55" cy="59" r="6" fill="#2e3340"/><circle cx="75" cy="59" r="6" fill="#2e3340"/><path d="M42 28a26 26 0 0 1 36-12m0 0l-10-3m10 3l-6 9" stroke="#2e3340" stroke-width="3" fill="none"/><rect x="98" y="8" width="10" height="62" fill="#aab0be"/>']
    ].map((v,i)=>`<figure><svg viewBox="0 0 120 78" aria-hidden="true">${v[3]}</svg><figcaption><b>${i+1}. ${v[0]}</b><span>${v[1]}</span><em>${v[2]}</em></figcaption></figure>`).join('')+'</div>'],
  ['Animación de práctica', '<div class="pj-anim"><svg viewBox="0 0 400 150" role="img" aria-label="Animación: un robot se acerca a una pared, emite ondas, las recibe de vuelta y se detiene"><rect x="0" y="118" width="400" height="6" fill="#aab0be"/><rect x="352" y="24" width="18" height="94" fill="#566074"/><g class="pj-robot"><rect x="30" y="68" width="62" height="38" rx="9" fill="#e07a2c"/><rect x="80" y="74" width="14" height="22" rx="4" fill="#2e3340"/><circle cx="44" cy="108" r="11" fill="#2e3340"/><circle cx="78" cy="108" r="11" fill="#2e3340"/></g><g class="pj-wave-go" fill="none" stroke="#e07a2c" stroke-width="4"><path d="M222 65a28 28 0 0 1 0 40"/><path d="M236 55a42 42 0 0 1 0 60"/></g><g class="pj-wave-back" fill="none" stroke="#2e3340" stroke-width="4" stroke-dasharray="7 6"><path d="M340 65a28 28 0 0 0 0 40"/><path d="M326 55a42 42 0 0 0 0 60"/></g></svg><div class="pj-caps"><span>1. El robot avanza.</span><span>2. El sensor emite un sonido que no oímos.</span><span>3. El eco rebota en la pared y regresa.</span><span>4. El robot calcula la distancia y se detiene.</span></div><button type="button" class="pj-btn" data-pause aria-pressed="false">Pausar</button></div><p class="pj-note">Una práctica así dura unos 10 segundos y explica un solo proceso.</p>'],
  ['Buenas prácticas con IA', pjTable(['Situación','Sí','No'],[['Voz generada','Avisar en los créditos que es sintética','Imitar la voz de una persona real'],['Imágenes de IA','Rotularlas como generadas','Presentarlas como fotos de la feria'],['Rostro de un compañero','Pedir consentimiento antes de grabar','Ponerlo en otro video sin permiso'],['Música','Usar pistas libres y dar crédito','Tomar una canción comercial']])]],
 [['Video interactivo', '<div class="pj-ivid"><div class="pj-stage"><svg viewBox="0 0 400 190" aria-hidden="true"><rect width="400" height="190" fill="#fff3e8"/><rect y="150" width="400" height="40" fill="#aab0be"/><rect x="316" y="40" width="22" height="110" fill="#566074"/><rect x="180" y="92" width="86" height="44" rx="11" fill="#e07a2c"/><circle cx="200" cy="140" r="14" fill="#2e3340"/><circle cx="246" cy="140" r="14" fill="#2e3340"/><circle cx="252" cy="108" r="9" fill="#fff"/><g fill="none" stroke="#2e3340" stroke-width="4"><path d="M276 94a22 22 0 0 1 0 30M290 84a38 38 0 0 1 0 50"/></g></svg><div class="pj-ask"><p>El video se detiene. <b>¿Qué crees que hará el robot?</b></p><button type="button" data-route="a">Chocar con la pared</button><button type="button" data-route="b">Detenerse y girar</button></div><div class="pj-route" data-r="a" hidden><b>Ruta de repaso</b><p>El sensor ya detectó la pared. Mira otra vez cómo regresa el eco.</p><button type="button" data-route="">Volver a la pregunta</button></div><div class="pj-route" data-r="b" hidden><b>Ruta de avance</b><p>Así es: el programa ordena detenerse. Sigue con la parte de los motores.</p><button type="button" data-route="">Volver a la pregunta</button></div></div><div class="pj-line"><i></i><u></u></div></div><p class="pj-note">Toca una respuesta: cada una lleva a una ruta distinta. Tú lo armas en Genially.</p>'],
  ['Modelo 3D', '<div class="pj-3d"><div class="pj-scene"><div class="pj-obj"><div class="pj-pcb"></div><div class="pj-pcb back"></div>'+[-52,52].map(x=>Array.from({length:12},(_,k)=>`<div class="pj-disc${k===11?' top':''}" style="transform:translateX(${x}px) translateZ(${(k+1)*3}px)"></div>`).join('')).join('')+[-24,-8,8,24].map(x=>`<div class="pj-pin" style="transform:translateX(${x}px)"></div>`).join('')+'</div></div><label>Gira el modelo<input type="range" min="-70" max="70" value="-32" data-turn></label></div><p class="pj-note">Modelo sencillo del sensor: una placa, dos cilindros y cuatro pines. Con esas formas se arma en Tinkercad.</p>'],
  ['Video: stop motion', pjVideo('DipjYVclEkA','Cómo hacer una animación stop motion con tu celular','Observa cómo se coloca el celular y cuánto se mueve el objeto entre fotos.')]],
 [['Prueba con público', pjTable(['Parte del video','Se entendió','No se entendió','Mejora aplicada'],[['Qué es el sensor','8','2','Se agregó un rótulo con su nombre'],['El eco','4','6','Se hizo una animación más lenta'],['La fórmula','3','7','Se explicó con un ejemplo de 10 cm'],['El giro','9','1','Sin cambios']])+'<p class="pj-note">Datos inventados: 10 estudiantes de básico.</p>'],
  ['Festival', '<div class="pj-poster"><small>Liceo TEC presenta</small><b>Robótica en pantalla</b><span>Festival de videos de 5.º Bachillerato</span><ol><li><em>1</em>¿Cómo «ve» un robot? · Sensor ultrasónico</li><li><em>2</em>La fuerza que lo mueve · Motor</li><li><em>3</em>El cerebro de la placa · Microcontrolador</li></ol><span>Cada equipo explica cómo produjo su video</span></div>'],
  ['Reflexión', pjReflex(['¿Qué cambió al explicar con imágenes y sonido?','¿Cómo cumplí mi rol?'],['Con texto habría escrito tres párrafos; en el video bastó mostrar el eco regresando.','Me encargué del audio y repetí la voz en off porque se oía el ventilador.'])]]
],
3:[
 [['Perfil del usuario', '<div class="pj-persona"><svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="44" fill="#fff3e8"/><circle cx="45" cy="34" r="17" fill="#e07a2c"/><path d="M14 80a31 27 0 0 1 62 0 44 44 0 0 1-62 0z" fill="#2e3340"/></svg><div><h5>Estudiante de 6.º primaria <small>Perfil de ejemplo</small></h5><dl class="pj-dl"><dt>Dispositivo</dt><dd>Celular compartido con su familia</dd><dt>Conexión</dt><dd>Datos móviles, pocos y por la tarde</dd><dt>Sabe</dt><dd>Usar videos y mensajería</dd><dt>Le falta</dt><dd>Robots y computadora en su escuela</dd><dt>Necesita</dt><dd>Lecciones cortas, videos livianos y botones grandes</dd></dl></div></div>']],
 [['Bitácora de fuentes', pjDoc('Bitácora de investigación · fuente 1 de 5','<p class="pj-apa">VEX Robotics. (s. f.). <i>VEXcode VR</i>. https://vr.vex.com/</p>'+pjTable(['Criterio CRAAP','Qué revisamos'],[['Actualidad','La herramienta abre y funciona hoy'],['Pertinencia','Permite programar un robot sin tenerlo'],['Autoridad','La publica la empresa que fabrica los robots VEX'],['Exactitud','Probamos un reto y el robot hizo lo programado'],['Propósito','Enseñar y también promover sus productos']])+'<p><b>Decisión:</b> la usamos para los retos y buscamos otra fuente para la teoría.</p>')],
  ['Página de práctica', '<div class="pj-code"><label>HTML y CSS (puedes editarlo)<textarea data-code spellcheck="false" rows="11">&lt;style&gt;\n  body { font-family: sans-serif; text-align: center; }\n  h1 { color: #e07a2c; }\n  button { padding: 10px 18px; }\n&lt;/style&gt;\n&lt;h1&gt;Mi primer robot&lt;/h1&gt;\n&lt;p&gt;Un robot siente, decide y actúa.&lt;/p&gt;\n&lt;button&gt;Ver reto&lt;/button&gt;</textarea></label><div><span>Así se ve</span><iframe data-view sandbox="" title="Vista previa de la página de práctica"></iframe></div></div><p class="pj-note">Cambia el título o el color y mira el resultado.</p>'],
  ['Análisis de usabilidad', pjDoc('Lista de cotejo · portal analizado: (nombre del portal)',pjTable(['Pregunta','Resultado','Evidencia'],[['¿Encuentro el trámite en menos de 3 toques?','No','Está dentro de dos menús'],['¿Se lee bien en el celular?','En parte','La tabla se sale de la pantalla'],['¿Los botones dicen qué hacen?','Sí','«Consultar», «Descargar»'],['¿Hay ayuda si me equivoco?','No','El error solo dice «Inválido»']]))],
  ['Video: evaluar fuentes', pjVideo('H4VK6xnBqg4','Evalúa tus fuentes de información','Anota las preguntas del video y compáralas con los criterios CRAAP.')]],
 [['Mapa del sitio', '<div class="pj-map"><div class="pj-root">Inicio</div><ul>'+[['Lección 1','Qué es un robot','Reto: avanzar'],['Lección 2','Giros y trayectorias','Reto: dibujar un cuadrado'],['Lección 3','Sensores','Reto: parar ante la pared'],['Campaña','Videos y carruseles','Cómo compartirlo']].map(x=>`<li><b>${x[0]}</b><span>${x[1]}</span><em>${x[2]}</em></li>`).join('')+'</ul></div>'],
  ['Reto de una lección', '<div class="pj-maze"><div class="pj-grid" data-grid></div><div class="pj-ctl"><p><b>Reto:</b> lleva el robot hasta la bandera sin pisar los bloques oscuros.</p><div><button type="button" data-cmd="A">Avanzar</button><button type="button" data-cmd="I">Girar a la izquierda</button><button type="button" data-cmd="D">Girar a la derecha</button></div><ol data-prog aria-label="Tu programa"></ol><div><button type="button" class="pj-btn" data-run>Ejecutar</button><button type="button" class="pj-btn line" data-clear>Borrar</button></div><p class="pj-msg" data-msg aria-live="polite">Arma tu programa tocando las instrucciones.</p></div></div><p class="pj-note">Así puede ser un reto de tu recurso; en el proyecto los resuelves en <a href="https://vr.vex.com/" target="_blank" rel="noopener">VEXcode VR</a>.</p>'],
  ['Carrusel de campaña', '<div class="pj-car"><div class="pj-track">'+[['1','¿Sin robot en tu escuela?','Puedes programar uno desde el celular.'],['2','3 lecciones cortas','Avanza, gira y usa sensores en un simulador.'],['3','Compártelo','Envía el enlace a quien quiera aprender.']].map(x=>`<div class="pj-slide"><em>${x[0]} / 3</em><b>${x[1]}</b><p>${x[2]}</p><span>Aprende Robótica TEC</span></div>`).join('')+'</div><div class="pj-carbar"><button type="button" class="pj-btn line" data-prev>Anterior</button><button type="button" class="pj-btn" data-next>Siguiente</button></div></div>']],
 [['Validación con usuarios', pjBars('Lo que logró el grupo de prueba',[['Abrir la lección 1',10],['Completar el reto 1',8],['Completar el reto 3',4],['Entender el video sin audio',7]],10)
    +'<div class="pj-two"><div class="pj-before"><span>Observamos</span><p>En el reto 3 no sabían qué bloque usaba el sensor.</p></div><div class="pj-after"><span>Cambiamos</span><p>Se agregó una captura que señala el bloque y una pista.</p></div></div><p class="pj-note">Datos inventados: 10 estudiantes.</p>'],
  ['Recurso publicado', '<div class="pj-phones">'+[['Inicio',['Lección 1','Lección 2','Lección 3'],'Empezar'],['Lección 1',['Video corto','Qué aprenderás','Reto: avanzar'],'Ver solución'],['Compartir',['Enlace del sitio','Piezas de campaña','Créditos y fuentes'],'Enviar']].map(x=>`<div class="pj-phone"><b>${x[0]}</b>${x[1].map(t=>`<span>${t}</span>`).join('')}<em>${x[2]}</em></div>`).join('')+'</div>'],
  ['Reflexión', pjReflex(['¿A quién puede ayudar este recurso?','¿Cuándo indagué de verdad?'],['A quienes solo tienen un celular: pueden probar ideas de robótica sin laboratorio.','Cuando una fuente decía algo distinto y busqué una tercera antes de escribir la lección.'])]]
]
};

function pjExample(n,k){
  const tabs=PJ_EX[n][k];
  return `<div class="pj-ex"><div class="pj-ex-h"><h3>Así se puede ver</h3><span>Ejemplo con datos inventados</span></div>
  ${tabs.length>1?`<div class="pj-tabs" role="group" aria-label="Ejemplos de la fase">${tabs.map((t,i)=>`<button type="button" class="${i?'':'on'}" aria-pressed="${!i}" data-tab="${i}">${t[0]}</button>`).join('')}</div>`:''}
  ${tabs.map((t,i)=>`<div class="pj-pane" data-pane="${i}"${i?' hidden':''}>${tabs.length>1?'':`<h4>${t[0]}</h4>`}${t[1]}</div>`).join('')}</div>`;
}

const PJ_LVL = ['Excelente','Bueno','En proceso','Inicial'];
/* puntos de una fase (0 = no tiene punteo) */
const pjPts = (P,k)=>P.rubric.filter(x=>x[0]===k+1).reduce((a,x)=>a+x[2],0);
function pjRubric(P,k){
  const crit = P.rubric.filter(x=>x[0]===k+1);
  if(!crit.length) return '<p class="pj-nopts">Esta fase no tiene punteo: sirve para conocer el reto y organizarte.</p>';
  return `<div class="pj-rt-h"><h3>Rúbrica de esta fase</h3><b>${pjPts(P,k)} puntos</b></div><table class="pj-rt"><thead><tr><th scope="col">Criterio</th>${PJ_LVL.map(l=>`<th scope="col">${l}</th>`).join('')}</tr></thead><tbody>${crit.map(([,nom,pts,...desc])=>`<tr><th scope="row">${nom}<em>${pts} pts</em></th>${desc.map((t,i)=>{const v=P.scale[pts][i], u=v===1?'pt':'pts';return `<td data-h="${PJ_LVL[i]} · ${v} ${u}"><b>${v} ${u}</b>${t}</td>`}).join('')}</tr>`).join('')}</tbody></table>`;
}

function projectPage(P,ctx){
  const emb = ctx.mode==='embed';
  const ex = Object.fromEntries(P.extra);
  const card=(ic,t,body,cls)=>`<div class="pj-card${cls?' '+cls:''}">${pjIco(ic)}<h4>${t}</h4>${body}</div>`;
  const tools = ex['Herramientas y plataformas'];
  let h = `<div class="pj">`;
  if(emb) h += `<div class="pj-head"><h2>${P.title}</h2><p>${P.summary}</p></div>`;
  h += `<nav class="pj-route-nav" aria-label="Partes del proyecto">${P.phases.map((f,i)=>`<button type="button" data-go="f${i+1}"><b>${i+1}</b><span>${f.t.split(': ')[1]}</span><small>${f.weeks.length>1?`Semanas ${f.weeks[0].n} a ${f.weeks[f.weeks.length-1].n}`:`Semana ${f.weeks[0].n}`}</small><em>${pjPts(P,i)?pjPts(P,i)+' puntos':'Sin punteo'}</em></button>`).join('')}</nav>`;

  h += `<div class="pband"><h2>Objetivo</h2></div><div class="pj-wide">
    <div class="pj-hero">${pjCover(P.n)}<div><h3>Objetivo General del Proyecto</h3><p>${P.goal}</p></div></div>
    <div class="pj-question">${pjIco('ask')}<div><h4>Pregunta guía</h4><p>${ex['Pregunta guía']}</p></div></div>
    <div class="pj-cards">${card('flag','Reto o situación motivadora',`<p>${ex['Reto o situación motivadora']}</p>`)}${card('box','Producto final',`<p>${ex['Producto final']}</p>`,'main')}${card('spark','Gran idea',`<p>${ex['Gran idea']}</p>`)}${card('globe','Enfoque IB',`<p>${ex['Enfoque IB']}</p>`)}${card('tool','Herramientas y plataformas',`<p>${tools}</p>`,'wide')}${card('check','Evaluación',`<p>${ex['Evaluación']}</p><ul class="pj-pts">${P.phases.map((f,k)=>pjPts(P,k)?`<li>${f.t.split(': ')[1]}<b>${pjPts(P,k)} pts</b></li>`:'').join('')}<li class="sum">Total<b>${P.rubric.reduce((a,x)=>a+x[2],0)} pts</b></li></ul>`,'wide')}</div></div>`;

  P.phases.forEach((f,k)=>{
    h += `<div class="pband" id="f${k+1}"><h2>${f.t}</h2></div><div class="pj-wide">
      <p class="pj-goal"><b>Objetivo:</b> ${f.goal}</p>
      <h3 class="pj-sub">Instrucciones y evidencias</h3>
      <ol class="pj-weeks">${f.weeks.map(w=>`<li><div class="pj-wn"><small>Semana</small><b>${w.n}</b></div><div><h4>${w.tarea}</h4><small class="pj-grado">Semana ${w.grado} del grado</small><p>${w.body}</p><p class="pj-evid">${pjIco('check')}<span><b>Evidencia:</b> ${w.evid}</span></p></div></li>`).join('')}</ol>
      ${pjExample(P.n,k)}
      ${pjRubric(P,k)}</div>`;
  });

  h += `<div class="pband"><h2>GALERÍA DE EVIDENCIAS</h2></div><div class="pcol"><a class="gbtn" href="${ctx.href(P.gallery)}">Ir a la Galería</a></div></div>`;
  return {html:h,mount(root){mountProject(root)}};
}

function projectsPage(P,ctx){
  return {html:`<div class="pj-list">${P.projects.map((p,i)=>`<a class="pj-item" href="${ctx.href(p.id)}">${pjCover(p.n)}<span class="pj-num">${p.n}</span><div><small>${ORD[i]} unidad</small><h3>${p.title}</h3><p>${p.ask}</p><span class="pj-go">Entrar al proyecto</span></div></a>`).join('')}</div>`,mount(){}};
}

/* ---------- interacciones ---------- */
function mountProject(root){
  $$('[data-go]',root).forEach(b=>b.addEventListener('click',()=>{
    const t=root.querySelector('#'+b.dataset.go);
    if(t) window.scrollTo({top:t.getBoundingClientRect().top+window.scrollY-(document.body.classList.contains('embed')?0:68),behavior:'smooth'});
  }));
  /* pestañas de ejemplos (al salir de un video, se detiene) */
  $$('.pj-ex',root).forEach(ex=>$$('[data-tab]',ex).forEach(b=>b.addEventListener('click',()=>{
    $$('[data-tab]',ex).forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});
    $$('[data-pane]',ex).forEach(p=>{
      const off=p.dataset.pane!==b.dataset.tab;
      if(off&&!p.hidden) $$('iframe[data-keep]',p).forEach(f=>{f.src=f.src});
      p.hidden=off;
    });
  })));
  /* maqueta del medio digital */
  $$('.pj-web',root).forEach(w=>{
    $$('[data-art]',w).forEach(b=>b.addEventListener('click',()=>{
      $$('[data-art]',w).forEach(x=>x.classList.toggle('on',x===b));
      $$('[data-page]',w).forEach(a=>a.hidden=a.dataset.page!==b.dataset.art);
    }));
    const m=$('[data-meta]',w);
    m.addEventListener('click',()=>{const on=m.getAttribute('aria-pressed')!=='true';m.setAttribute('aria-pressed',on);m.textContent=on?'Ocultar metadatos':'Ver metadatos';$$('.pj-meta',w).forEach(x=>x.hidden=!on)});
  });
  /* animación, video interactivo, modelo 3D */
  $$('[data-pause]',root).forEach(b=>b.addEventListener('click',()=>{const on=b.closest('.pj-anim').classList.toggle('paused');b.textContent=on?'Continuar':'Pausar';b.setAttribute('aria-pressed',on)}));
  $$('.pj-ivid',root).forEach(v=>$$('[data-route]',v).forEach(b=>b.addEventListener('click',()=>{
    const r=b.dataset.route;
    $('.pj-ask',v).hidden=!!r; $$('.pj-route',v).forEach(x=>x.hidden=x.dataset.r!==r);
    v.dataset.at=r;
  })));
  $$('[data-turn]',root).forEach(i=>{const o=i.closest('.pj-3d').querySelector('.pj-obj');const t=()=>o.style.transform=`rotateX(18deg) rotateY(${i.value}deg)`;i.addEventListener('input',t);t()});
  /* editor de la página de práctica */
  $$('[data-code]',root).forEach(t=>{const v=t.closest('.pj-code').querySelector('[data-view]');const r=()=>v.srcdoc=t.value;t.addEventListener('input',r);r()});
  /* carrusel */
  $$('.pj-car',root).forEach(c=>{const tr=$('.pj-track',c);const go=d=>tr.scrollBy({left:d*tr.clientWidth,behavior:'smooth'});$('[data-prev]',c).addEventListener('click',()=>go(-1));$('[data-next]',c).addEventListener('click',()=>go(1))});
  $$('.pj-maze',root).forEach(pjMaze);
}

/* reto de ejemplo: cuadrícula 4×4 */
function pjMaze(box){
  const N=4, WALL=['1,1','2,1','1,3'], GOAL='3,0', NAMES={A:'Avanzar',I:'Girar izquierda',D:'Girar derecha'};
  const grid=$('[data-grid]',box), list=$('[data-prog]',box), msg=$('[data-msg]',box);
  let prog=[], bot, timer=0;
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){
    const c=document.createElement('i'), k=x+','+y;
    c.dataset.k=k; if(WALL.includes(k)) c.className='wall'; if(k===GOAL) c.className='goal';
    grid.appendChild(c);
  }
  const arrow=document.createElement('u'); arrow.innerHTML='<svg viewBox="0 0 40 40" role="img" aria-label="Robot"><rect x="4" y="4" width="32" height="32" rx="9" fill="#e07a2c"/><path d="M20 9l10 14H10z" fill="#fff"/></svg>';
  const draw=()=>{ grid.querySelector(`[data-k="${bot.x},${bot.y}"]`).appendChild(arrow); arrow.style.transform=`rotate(${bot.turn*90}deg)`; };
  const reset=()=>{ clearInterval(timer); timer=0; bot={x:0,y:3,turn:0}; draw(); };
  const show=at=>{ list.innerHTML=prog.map((c,i)=>`<li class="${i===at?'on':''}">${NAMES[c]}</li>`).join(''); };
  $$('[data-cmd]',box).forEach(b=>b.addEventListener('click',()=>{ if(prog.length>=14){msg.textContent='El programa admite 14 instrucciones.';return} reset(); prog.push(b.dataset.cmd); show(); msg.textContent=prog.length+' instrucciones. Pulsa «Ejecutar».'; }));
  $('[data-clear]',box).addEventListener('click',()=>{ prog=[]; reset(); show(); msg.textContent='Arma tu programa tocando las instrucciones.'; });
  $('[data-run]',box).addEventListener('click',()=>{
    reset(); if(!prog.length){ msg.textContent='Primero agrega instrucciones.'; return; }
    let i=0; msg.textContent='Ejecutando…';
    const end=t=>{ clearInterval(timer); timer=0; msg.textContent=t; };
    timer=setInterval(()=>{
      if(i>=prog.length) return end('Terminó el programa y no llegó a la bandera. Ajusta las instrucciones.');
      const c=prog[i]; show(i); i++;
      if(c==='I') bot.turn--; else if(c==='D') bot.turn++;
      else{
        const d=((bot.turn%4)+4)%4, x=bot.x+[0,1,0,-1][d], y=bot.y+[-1,0,1,0][d];
        if(x<0||y<0||x>=N||y>=N||WALL.includes(x+','+y)) return end('Chocó en la instrucción '+i+'. Revisa ese paso.');
        bot.x=x; bot.y=y;
      }
      draw();
      if(bot.x+','+bot.y===GOAL) end('Llegó a la bandera con '+i+' instrucciones.');
    },450);
  });
  reset();
}


function galleryPage(P,ctx){
  const tiles = [1,2,3,4,5,6].map(k=>`<div class="gt">Espacio para evidencia ${k}</div>`).join('');
  return {html:`<div class="gal"><p class="j">Fotografías y capturas del trabajo realizado por los estudiantes durante el proyecto.</p><div class="gg">${tiles}</div><a class="gbtn line" href="${ctx.href(P.project)}">Volver al proyecto</a></div>`,mount(){}};
}

const ORD = ['1ra','2da','3ra'];

function unitPage(P,ctx){
  const rows = P.weeks.map(w=>`<div class="wk"><a class="c" href="${ctx.href(w.id)}" aria-label="Semana ${w.n}">${w.n}</a><div class="wk-r"><div class="wh" role="button" tabindex="0"><h2>Semana ${w.n}</h2><span class="chev"></span></div><hr><div class="wb"><p><a href="${ctx.href(w.id)}"><b>${w.title}</b></a></p><p>${w.summary}</p></div></div></div>`).join('');
  return {html:`<div class="wklist">${rows}</div>`,mount(root){
    $$('.wh',root).forEach(wh=>{const wb=wh.parentElement.querySelector('.wb');const tg=()=>{wb.classList.toggle('open');wh.classList.toggle('open')};wh.addEventListener('click',tg);wh.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg()}})});
  }};
}

function contentsPage(P,ctx){
  const S=ctx.site;
  return {html:`<div class="circles big">${S.units.map((u,i)=>`<a class="ci" href="${ctx.href(u.id)}"><span class="c">${i+1}</span><span class="lb">${ORD[i]} unidad</span></a>`).join('')}</div>`,mount(){}};
}

const SVG_TELESCOPE = '<svg viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-32 50 42)"><rect x="22" y="32" width="56" height="16" rx="3"/><rect x="10" y="29" width="12" height="22" rx="3"/><rect x="78" y="28" width="9" height="24" rx="3"/></g><rect x="44" y="50" width="12" height="9" rx="1"/><path d="M50 59 L40 92 M50 59 L50 92 M50 59 L60 92"/></svg>';
const SVG_STAR = '<svg viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"><polygon points="50,11 61,38 90,38 67,56 76,86 50,68 24,86 33,56 10,38 39,38"/></svg>';
const SVG_PEOPLE = '<svg viewBox="0 0 120 120" fill="none" stroke="#30343f" stroke-width="12" stroke-linejoin="round"><circle cx="78" cy="34" r="18"/><path d="M48 92 V86 a30 30 0 0 1 60 0 V92 Z"/><circle cx="40" cy="62" r="16"/><path d="M12 112 V106 a28 28 0 0 1 56 0 V112 Z"/></svg>';

function homePage(P,ctx){
  return {html:`<section class="welcome"><div class="wh" role="button" tabindex="0"><h2>¡Bienvenidos a nuestro espacio digital educativo!</h2><span class="chev"></span></div><hr><div class="wb"><p>Aquí encontrarás los contenidos de cada semana, las prácticas, los proyectos ABP de cada unidad y actividades para repasar.</p></div></section>
  <section class="vm">
    <div class="vm-i"><div class="c">${SVG_TELESCOPE}</div><h3>Visión</h3><p>Ser una institución educativa líder en el oriente del país, reconocida por formar estudiantes éticos, autónomos, emprendedores y líderes, mediante una propuesta pedagógica innovadora que integra metodologías ágiles, inteligencia emocional, inteligencia artificial, robótica, experimentación e investigación científica.</p></div>
    <div class="vm-i"><div class="c">${SVG_STAR}</div><h3>Misión</h3><p>Brindar una educación de excelencia que forme estudiantes íntegros, autónomos y emprendedores a través de un modelo innovador que integra metodologías ágiles, inteligencia artificial y robótica.</p><p>Como institución líder en innovación metodológica, ofrecemos un enfoque moderno, flexible y efectivo de enseñanza-aprendizaje que prepara a nuestros estudiantes para enfrentar con éxito los retos del mundo actual.</p></div>
  </section>
  <section class="perfil"><h2>Perfil del Estudiante</h2><p>Al terminar el curso de Producción de Contenidos Digitales, el estudiante de 5to Bachillerato:</p><hr>
    <div class="perfil-g"><div><ul class="sq">
      <li>Produce y publica contenidos digitales de calidad, aplicando criterios técnicos, éticos y legales.</li>
      <li>Investiga, evalúa y gestiona información de diversas fuentes digitales con pensamiento crítico.</li>
      <li>Aplica la tecnología, la robótica y la programación para comunicar ideas y proponer soluciones a problemas de su comunidad.</li>
    </ul><p class="vals"><b>Valores:</b> seguridad en sí mismos, empatía, liderazgo, trabajo en equipo, conciencia ambiental, conciencia social, creatividad y pensamiento crítico.</p></div><div class="pi">${SVG_PEOPLE}</div></div></section>`,
  mount(root){
    const wh=$('.wh',root), wb=$('.wb',root);
    const tg=()=>{wb.classList.toggle('open');wh.classList.toggle('open')};
    wh.addEventListener('click',tg);
    wh.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg()}});
  }};
}

function gamesPage(P,ctx){
  const S=ctx.site;
  const list = S.units.map(u=>`<h3 style="margin-top:18px;color:${u.color}">${u.label} · ${u.name}</h3><div class="chips" style="margin-top:6px">${u.weeks.filter(w=>w.games.length).map(w=>ctx.mode==='site'?`<a class="btn line sm" href="${ctx.href(w.id)}#actividad-interactiva" style="font-family:inherit">S${w.n} · ${w.games.join(' · ')}</a>`:`<span class="btn line sm" style="font-family:inherit">S${w.n} · ${w.games.join(' · ')}</span>`).join('')}</div>`).join('');
  return {html:`<div class="note"><b class="t">Retos extra</b>Estas actividades interactivas no pertenecen a una semana específica: úsalas como calentamiento o repaso antes de un examen.</div>${P.games.map(gameBlock).join('')}${ctx.mode==='site'?`<h2 class="section-title">Actividades interactivas por semana</h2>${list}`:''}`,mount(root){mountGames(root,P.games)}};
}

function glossaryPage(P,ctx){
  return {html:`<input class="search" id="gq" type="search" placeholder="Buscar término (ej. metadatos, DNS, CRAAP…)" aria-label="Buscar"><div class="gl" id="gl">${P.terms.map(t=>`<div data-k="${(t[0]+' '+t[1]).toLowerCase()}"><b>${t[0]}</b><small>${t[2]}</small>${t[1]}</div>`).join('')}</div><p id="gn" style="display:none;color:var(--muted);text-align:center">No se encontró ese término.</p>`,mount(root){
    const q=$('#gq',root);q.addEventListener('input',()=>{const v=q.value.toLowerCase().trim();let n=0;$$('#gl div',root).forEach(d=>{const s=!v||d.dataset.k.includes(v);d.style.display=s?'':'none';if(s)n++});$('#gn',root).style.display=n?'none':'block'});
  }};
}

const TYPES={contents:contentsPage,week:weekPage,project:projectPage,gallery:galleryPage,projects:projectsPage,unit:unitPage,home:homePage,games:gamesPage,glossary:glossaryPage};

/* ---------------- Marco del sitio ---------------- */
function navHTML(S,ctx,P){
  const on = (id,types)=>(P.id===id||P.parent===id||(types&&types.includes(P.type)))?' on':'';
  const items = [`<div class="item"><a class="top${on('index')}" href="${ctx.href('index')}">Inicio</a></div>`];
  items.push(`<div class="item has"><a class="top${on('contenidos',['contents','unit','week'])}" href="${ctx.href('contenidos')}">Contenidos</a><div class="drop">${S.units.map(u=>`<a class="${P.unitId===u.id||P.id===u.id?'on':''}" href="${ctx.href(u.id)}">${u.label}</a>`).join('')}</div></div>`);
  items.push(`<div class="item has"><a class="top${on('proyectos',['projects','project','gallery'])}" href="${ctx.href('proyectos')}">Proyectos</a><div class="drop">${S.projects.map(p=>`<a class="${P.id===p.id?'on':''}" href="${ctx.href(p.id)}">Proyecto U${p.n}</a><a class="${P.id===p.gallery?'on':''}" href="${ctx.href(p.gallery)}">Galería de Evidencias U${p.n}</a>`).join('')}</div></div>`);
  return items.join('');
}

function pagerHTML(P,ctx){
  if(P.type!=='week') return '';
  const u=ctx.site.units.find(x=>x.id===P.unitId), k=u.weeks.findIndex(w=>w.id===P.id);
  const prev=u.weeks[k-1], next=u.weeks[k+1], nu=ctx.site.units[ctx.site.units.indexOf(u)+1];
  const card=(cls,href,lab,tit)=>`<a class="pg ${cls}" href="${href}"><span class="pg-l">${lab}</span><span class="pg-t">${tit}</span></a>`;
  const L = prev ? card('prev',ctx.href(prev.id),'← Semana anterior',`Semana ${prev.n}: ${prev.title}`)
                 : card('prev',ctx.href(u.id),'← Volver',`${u.label}: todas las semanas`);
  const R = next ? card('next',ctx.href(next.id),'Semana siguiente →',`Semana ${next.n}: ${next.title}`)
         : nu ? card('next end',ctx.href(nu.id),'Siguiente unidad →',`${nu.label}: ${nu.name}`)
              : card('next end',ctx.href('proyectos'),'Continuar →','Proyectos');
  return `<nav class="pgr" aria-label="Cambiar de semana">${L}${R}</nav>`;
}

function heroText(P){
  switch(P.type){
    case 'home': return {h:'Producción de Contenidos Digitales',it:true,tag:'EduTEC'};
    case 'week': return {h:'Semana '+P.n};
    case 'unit': return {h:'Semanas de Trabajo',it:true};
    case 'contents': return {h:'Unidades',it:true};
    case 'projects': return {h:'Unidades',it:true};
    case 'project': return {h:P.title,it:true,tag:P.summary};
    case 'gallery': return {h:P.title,it:true};
    case 'games': return {h:'Actividades interactivas'};
    default: return {h:P.title};
  }
}
let LOGO_SRC=null;
function logoImg(cls,fallback){
  if(!LOGO_SRC) return fallback.includes('remove')?'':'<div class="wordmark">LICEO TEC</div>';
  return `<img class="${cls}" src="${LOGO_SRC}" alt="Liceo TEC" onerror="${fallback}">`;
}
function bandHTML(P,ctx){
  switch(P.type){
    case 'home': return `<section class="band logo-band">${logoImg('band-logo',"this.outerHTML='<div class=&quot;wordmark&quot;>LICEO TEC</div>'")}</section>`;
    case 'week': return `<section class="band"><h2>${P.title}</h2></section>`;
    case 'project': return '';
    case 'gallery': return `<section class="band"><p class="it">Evidencias del proyecto de la unidad ${P.n}</p></section>`;
    case 'unit': return `<section class="band"><p class="it">¡Haz click en los íconos para ingresar a cada sesión de clases!</p></section>`;
    case 'contents': return `<section class="band"><p class="it">¡Haz click en los íconos para ingresar a la unidad correspondiente!</p></section>`;
    case 'projects': return `<section class="band"><p class="it">¡Haz click en los íconos para ingresar a los proyectos!</p></section>`;
    default: return `<section class="band"><h2>${P.title}</h2></section>`;
  }
}

function render(P,site,mode){
  const ctx={site,mode,href:id=>id==='index'?'index.html':id+'.html'};
  LOGO_SRC=site.logo||null;
  const comp=TYPES[P.type](P,ctx);
  const app=document.getElementById('app');
  if(mode==='embed'){
    document.body.classList.add('embed');
    app.innerHTML=`<div class="wrap${P.type==='project'?' full':''}">${comp.html}</div>`;
    comp.mount(app); return;
  }
  const ht=heroText(P);
  document.title = (P.type==='home'?'':P.title+' · ')+site.title;
  app.innerHTML=`<header class="site-header" id="hdr"><div class="in"><button class="burger" aria-label="Menú"><span></span><span></span><span></span></button><a class="brand" href="${ctx.href('index')}">${logoImg('hd-logo',"this.remove()")}<span>${site.shortTitle}</span></a><nav class="nav">${navHTML(site,ctx,P)}</nav></div></header>
  <section class="hero"><div class="in"><h1${ht.it?' class="it"':''}>${ht.h}</h1><span class="bar"></span>${ht.tag?`<p class="tag">${ht.tag}</p>`:''}</div></section>${bandHTML(P,ctx)}
  <main class="wrap${P.type==='unit'?' wide':''}${P.type==='home'?' home':''}${P.type==='project'?' full':''}">${comp.html}</main>
  <footer class="site-footer"><div class="fbs"><a class="fb" href="${ctx.href('index')}">Página Principal</a><a class="fb" href="${ctx.href('contenidos')}">Unidades de Trabajo</a></div></footer>`;
  const hdr=$('#hdr',app), nav=$('.nav',app);
  const sync=()=>hdr.classList.toggle('solid',window.scrollY>40||nav.classList.contains('open'));
  window.addEventListener('scroll',sync,{passive:true});
  $('.burger',app).addEventListener('click',()=>{nav.classList.toggle('open');sync()});
  sync();
  comp.mount(app);
}

window.RST={render};
})();
