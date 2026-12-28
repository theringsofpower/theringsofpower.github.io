/* ---------- Mejoras de experiencia ----------
   Todo lo de este archivo es añadido: no cambia reglas, cartas ni IA. Si se quita su <script> (y css/mejoras.css), el juego funciona igual.
   1 Cartel de turno · 2 Avisos breves · 3 Menú de pausa · 4 Historial · 5 Gráficos ligeros · 6 Saltar cinemática · 7 Esc · 8 Instalable y sin conexión */
(() => {
  const div = (cls, attrs = {}) => { const d = document.createElement('div'); d.className = cls; Object.entries(attrs).forEach(([k, v]) => d.setAttribute(k, v)); return d; };
  const enJuego = () => $('game').classList.contains('show');
  const enVivo = () => enJuego() && G && !G.over;

  /* 1 · Cartel de turno */
  const cartel = div('cartel-turno', {'aria-live':'polite'}); document.body.appendChild(cartel);
  let turnoVisto = '';
  const verTurno = () => {
    if (!enVivo() || G.mull) return;
    const k = gid + ':' + G.tn; if (k === turnoVisto) return; turnoVisto = k;
    cartel.textContent = G.turn === 'p' ? 'Tu turno' : 'Turno del rival';
    cartel.classList.remove('va'); void cartel.offsetWidth;
    cartel.classList.toggle('rival', G.turn !== 'p'); cartel.classList.add('va');
  };
  cartel.addEventListener('animationend', () => cartel.classList.remove('va'));

  /* 2 · Avisos: por qué no se puede hacer algo, o qué hay que elegir (antes esos mensajes existían pero estaban ocultos) */
  const aviso = div('aviso', {role:'status'}); document.body.appendChild(aviso);
  let avisoT = 0, ultimo = '';
  const avisar = t => { aviso.textContent = t; aviso.classList.add('ve'); clearTimeout(avisoT); avisoT = setTimeout(() => aviso.classList.remove('ve'), 2600); };
  const quitarAviso = () => aviso.classList.remove('ve');
  $('game').addEventListener('click', () => { ultimo = ''; }, true);
  const verAviso = () => {
    const t = enVivo() && G.turn === 'p' ? (note || (G.pendG ? $('gst')._v : '')) : '';
    if (t && t !== ultimo) avisar(t); else if (!t) quitarAviso();
    ultimo = t;
  };
  uiHooks.push(verTurno, verAviso);

  /* 5 · Gráficos ligeros (preferencia de este dispositivo) */
  const GFX = 'rop_gfx', raiz = document.documentElement;
  try { raiz.classList.toggle('ligero', localStorage.getItem(GFX) === 'ligero'); } catch (e) {}

  /* 3 · Menú de pausa */
  const pausa = document.createElement('dialog'); pausa.className = 'forja-dlg'; pausa.setAttribute('aria-label', 'Partida en pausa');
  pausa.innerHTML = `<h2>Partida en pausa</h2><div class="fd-btns"><button type="button" data-p="seguir" autofocus>Continuar partida</button><button type="button" data-p="full">Pantalla completa</button><button type="button" data-p="gfx"></button><button type="button" data-p="otra">Reiniciar partida</button><button type="button" data-p="salir">Salir al menú</button></div><p>Si sales, pierdes esta partida y sus puntos.</p>`;
  document.body.appendChild(pausa);
  const bt = k => pausa.querySelector(`[data-p="${k}"]`), puedeFull = !!(document.fullscreenEnabled && raiz.requestFullscreen);
  const pintar = () => {
    bt('gfx').textContent = raiz.classList.contains('ligero') ? 'Gráficos: ligeros' : 'Gráficos: completos';
    bt('full').hidden = !puedeFull; bt('full').textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
  };
  const abrirPausa = () => { if (!enVivo() || pausa.open) return; pintar(); enPausa = true; pausa.showModal(); };
  pausa.addEventListener('close', () => { enPausa = false; });
  document.addEventListener('fullscreenchange', pintar);
  const salirDirecto = $('btnBack3').onclick;
  const salir = () => { salirDirecto(); quitarAviso(); cartel.classList.remove('va'); $('magePick').classList.remove('show'); };
  pausa.addEventListener('click', e => {
    if (e.target === pausa) return pausa.close();
    const k = e.target.dataset.p;
    if (k === 'seguir') pausa.close();
    else if (k === 'full') (document.fullscreenElement ? document.exitFullscreen() : raiz.requestFullscreen()).catch(() => {});
    else if (k === 'gfx'){ const on = raiz.classList.toggle('ligero'); try { localStorage.setItem(GFX, on ? 'ligero' : 'completo'); } catch (x) {} pintar(); }
    else if (k === 'otra'){ pausa.close(); newGame(); }
    else if (k === 'salir'){ pausa.close(); salir(); }
  });
  $('btnBack3').onclick = () => enVivo() ? abrirPausa() : salir();   // con la partida viva se pregunta antes de perderla

  /* 4 · Historial */
  const hist = document.createElement('dialog'); hist.className = 'forja-dlg forja-hist'; hist.setAttribute('aria-label', 'Historial de la partida');
  hist.innerHTML = '<h2>Historial de la partida</h2><div class="fh-n"><span></span><span></span></div><ol tabindex="0"></ol><div class="fd-btns"><button type="button" autofocus>Cerrar</button></div>';
  document.body.appendChild(hist);
  const abrirHist = () => {
    if (!G || hist.open) return;
    const [a, b] = hist.querySelectorAll('.fh-n span');
    a.textContent = `Tú: ${G.p.hand.length} en la mano, ${G.p.deck.length} en el mazo`; b.textContent = `Rival: ${G.e.hand.length} en la mano, ${G.e.deck.length} en el mazo`;
    hist.querySelector('ol').innerHTML = G.log.map(t => `<li${t.startsWith('—') ? ' class="t"' : ''}>${esc(t)}</li>`).join('');
    enPausa = true; hist.showModal();
  };
  hist.addEventListener('close', () => { enPausa = false; });
  hist.addEventListener('click', e => { if (e.target === hist || e.target.closest('button')) hist.close(); });

  const barra = document.querySelector('#gameLayer>.bar');
  const icono = (id, titulo, d, f) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'btn-ico'; b.title = titulo; b.setAttribute('aria-label', titulo);
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; b.onclick = e => { e.stopPropagation(); f(); }; barra.insertBefore(b, $('btnBack3')); };
  icono('btnHist', 'Historial de la partida', '<path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5"/><path d="M9 8h6M9 12h6M9 16h4"/>', abrirHist);
  icono('btnPausa', 'Menú de pausa', '<path d="M9 5v14M15 5v14" stroke-width="3"/>', abrirPausa);

  /* 6 · Saltar la cinemática de la forja */
  const salta = div('salta'); salta.textContent = 'Toca para saltar'; $('menu').appendChild(salta);
  let t0 = 0;
  forgeLid.addEventListener('click', () => { t0 = performance.now(); setTimeout(() => { if (forgeState !== 'idle') salta.classList.add('ve'); }, 900); });
  $('menu').addEventListener('click', e => { if (forgeState !== 'idle' && performance.now() - t0 > 600 && !e.target.closest('.rop-snd')){ forgeSkip(); } });
  new MutationObserver(() => { if (!$('menu').classList.contains('show')) salta.classList.remove('ve'); }).observe($('menu'), {attributes:true, attributeFilter:['class']});

  /* 7 · Esc: suelta lo seleccionado o abre la pausa. Se escucha en captura para saber si Esc iba dirigido a otra ventana ya abierta */
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !enVivo() || G.mull || document.querySelector('.played-flash,dialog[open],#lb.show,#ropVol:not([hidden]),#ropCodesOv:not([hidden]),#emoMenu:not([hidden]),#magePick.show')) return;
    e.preventDefault();
    if (apuntando){ apuntando = false; note = ''; ui(); }
    else if (sel || pend !== null){ sel = null; pend = null; note = ''; ui(); } else abrirPausa();
  }, true);

  /* 8 · Instalable y con caché: la segunda visita carga casi al instante y el modo invitado funciona sin conexión */
  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
