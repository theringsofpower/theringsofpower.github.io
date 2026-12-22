/* Pantalla táctil: 1.er toque en una carta de la mano = la levanta y agranda; 2.º toque = jugarla. Tocar en otro sitio la baja.
   Con ratón todo sigue igual (hover + un clic). Mantener pulsada = ver carta a pantalla completa (ya existía). */
(function(){
  const touch = matchMedia('(pointer:coarse)');
  let peekI = null;
  const apply = () => {
    document.querySelectorAll('#gH .gu').forEach(b => b.classList.toggle('peek', peekI !== null && +b.dataset.i === peekI));
  };
  uiHooks.push(() => { if (peekI !== null && (!G || peekI >= G.p.hand.length || G.turn !== 'p')) peekI = null; apply(); });
  const game = document.getElementById('game');
  game.addEventListener('click', ev => {
    if (!touch.matches || window.__handGo || typeof lpDone !== 'undefined' && lpDone) return;
    const b = ev.target.closest('#gH [data-z="h"]');
    if (!b){ if (peekI !== null){ peekI = null; apply(); } return; }
    if (!G || G.over || G.mull || G.turn !== 'p' || G.busy || G.pendG || G.pendP || G.pendM) return;
    const i = +b.dataset.i;
    if (peekI !== i){ peekI = i; apply(); ev.stopPropagation(); }   // primer toque: solo la levanta
    else peekI = null;                                              // segundo toque: sigue al juego (la juega)
  }, true);
})();

(function(){
  const phone = () => matchMedia('(max-height:520px)').matches;
  const game = document.getElementById('game'), grow = game.querySelector('.grow'), gst = game.querySelector('.gstat');
  /* Pasar turno: en móvil vive fuera del tablero (a la derecha de la pantalla) */
  const place = () => { if (phone()){ if (grow.parentElement !== game) game.appendChild(grow); } else if (grow.parentElement === game) gst.after(grow); drawerOff(); };
  /* Botón MANO + cajón */
  const btn = document.createElement('button'); btn.id = 'handBtn'; btn.type = 'button'; btn.innerHTML = 'Mano <b id="handN">0</b>';
  const dr = document.createElement('div'); dr.id = 'handDrawer';
  dr.innerHTML = '<div id="hdList"></div><div id="hdSide"><button id="hdClose" type="button">✕ Cerrar</button><div id="hdHint">Desliza y toca una carta</div><button id="hdPlay" type="button" disabled>Jugar</button></div>';
  game.append(btn, dr);
  const list = dr.querySelector('#hdList'), play = dr.querySelector('#hdPlay');
  let sel = null;
  const drawerOff = () => { if (!phone()) dr.classList.remove('open'); };
  const fill = () => {
    const src = document.getElementById('gH');
    list.innerHTML = src.innerHTML.replace(/ gu(?=[ "])/g, '').replace(/\bpend\b/g, '');
    if (sel !== null && !list.querySelector('[data-i="' + sel + '"]')) sel = null;
    list.querySelectorAll('button').forEach(b => b.classList.toggle('sel', +b.dataset.i === sel));
    play.disabled = sel === null;
    document.getElementById('handN').textContent = (typeof G !== 'undefined' && G && G.p) ? G.p.hand.length : 0;
  };
  const open = () => { sel = null; fill(); dr.classList.add('open'); };
  const close = () => { dr.classList.remove('open'); sel = null; };
  btn.onclick = open; dr.querySelector('#hdClose').onclick = close;
  /* El cajón está dentro de #game: sin stopPropagation, tocar una carta para elegirla también la jugaba, y «Jugar» lanzaba otra más */
  list.onclick = e => { e.stopPropagation(); if (lpDone){ lpDone = false; return; } const b = e.target.closest('button[data-i]'); if (!b) return; sel = +b.dataset.i; list.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); play.disabled = false; b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'}); };
  play.onclick = () => {
    if (sel === null) return;
    const real = document.querySelector('#gH [data-z="h"][data-i="' + sel + '"]'); close();
    if (real){ window.__handGo = true; real.click(); window.__handGo = false; }
  };
  uiHooks.push(() => {
    if (!phone()) return;
    btn.classList.toggle('hot', !!(G && G.turn === 'p' && document.querySelector('#gH .gu:not(.dim)')));
    document.getElementById('handN').textContent = G ? G.p.hand.length : 0;
    if (dr.classList.contains('open')) fill();
  });
  addEventListener('resize', place); addEventListener('orientationchange', place); place();
})();
