/* ---------- Tutorial ----------
   Un duelo real y guiado: mismas reglas y mismo tablero, pero con cartas preparadas y un rival que sigue un guion.
   No da puntos por ganar ni cuenta para encargos o victorias; solo la gesta «Aprendiz de la Forja», una vez. */
let tuto = null;
const TUTO_MANO = [1, 4, 7, 6, 5, 8, 9, 3, 10, 4, 5, 7];                      // orden en que se roban
const enMovil = () => matchMedia('(max-height:520px)').matches;
const tutoCarta = id => {   // en el móvil la luz va paso a paso: botón Mano, la carta y Jugar
  const i = G.p.hand.findIndex(c => c.id === id); if (i < 0) return null;
  if (!enMovil()) return document.querySelector(`#gH>[data-i="${i}"]`);
  if (!$('handDrawer').classList.contains('open')) return $('handBtn');
  const c = document.querySelector(`#hdList [data-i="${i}"]`);
  if (c && c.classList.contains('sel')) return $('hdPlay');
  if (c){ const r = c.getBoundingClientRect(), l = $('hdList').getBoundingClientRect(); if (r.left < l.left || r.right > l.right) c.scrollIntoView({inline:'center', block:'nearest', behavior:'instant'}); }   // que la carta que toca siempre se vea
  return c;
};
const tutoUnidad = id => { const u = G.p.board.find(x => x.c.id === id); return u && document.querySelector(`[data-uid="${u.id}"]`); };
/* foco: qué se ilumina · deja: qué se puede tocar · fin: aviso del motor que da el paso por hecho (sin fin, se avanza con «Siguiente») */
const TUTO_PASOS = [
  {t:'¡Bienvenido a la Forja!', d:'Cada líder empieza con 20 de vida. Gana quien deje a 0 la del rival. A este uruk le quedan solo 8: vamos a por él.', foco:() => $('hE')},
  {t:'Tu maná', d:'La gema verde es tu maná: lo que gastas para jugar cartas. Cada turno tienes 1 más, hasta 10.', foco:() => document.querySelector('#cP .leader-mana')},
  {t:'Juega tu primera carta', d:'Mirdania cuesta 1, justo lo que tienes. Arrástrala al tablero o haz clic en ella.', dm:'Mirdania cuesta 1, justo lo que tienes. Abre tu mano, tócala y pulsa Jugar.', foco:() => tutoCarta(1), carta:1, fin:(t, x) => t === 'juega' && x.c.id === 1},
  {t:'Ataque y vida', d:'Abajo a la izquierda, su ataque. A la derecha, su vida. Las unidades llegan cansadas: podrá atacar el próximo turno.', foco:() => tutoUnidad(1)},
  {t:'Pasa el turno', d:'Ya no te queda maná. Pulsa el botón para que juegue el rival.', foco:() => $('gEnd'), deja:'#gEnd', fin:(t, x) => t === 'turno' && x.k === 'e'},
  {rival:true},
  {t:'¡A la carga!', d:'El borde verde indica que Mirdania ya puede atacar. Arrástrala hasta el retrato del rival, o haz clic en ella y luego en él.', foco:() => sel ? $('oE') : tutoUnidad(1), deja:'#fP [data-z="pu"],#oE', fin:(t, x) => t === 'ataca' && x.k === 'p'},
  {t:'Mejora a tus unidades', d:'La daga de Finrod es una mejora: da +0/+1 a un Elfo. Suéltala encima de Mirdania.', dm:'La daga de Finrod es una mejora: da +0/+1 a un Elfo. Juégala desde tu mano y luego toca a Mirdania.', foco:() => pend !== null ? tutoUnidad(1) : tutoCarta(6), carta:6, deja:'#fP [data-z="pu"]', fin:(t, x) => t === 'juega' && x.c.id === 6},
  {t:'Pasa el turno', d:'Bien hecho. Veamos qué hace el rival.', foco:() => $('gEnd'), deja:'#gEnd', fin:(t, x) => t === 'turno' && x.k === 'e'},
  {rival:true},
  {t:'Levanta un muro', d:'El uruk te ha golpeado. El Guardia de Lindon tiene Guardia: mientras viva, el rival tendrá que atacarlo a él primero.', foco:() => tutoCarta(4), carta:4, fin:(t, x) => t === 'juega' && x.c.id === 4},
  {t:'Elige bien tus ataques', d:'Si eliges una unidad, cada objetivo muestra lo que pasará antes de atacar. Haz que Mirdania ataque si quieres, y pasa el turno.', foco:() => $('gEnd'), deja:'#gEnd,#fP [data-z="pu"],#fE [data-z="eu"],#oE', fin:(t, x) => t === 'turno' && x.k === 'e'},
  {rival:true},
  {t:'Llega Arondir', d:'La Guardia ha cumplido. Arondir tiene Embestir: puede atacar el mismo turno en que entra. ¡Juégalo!', foco:() => tutoCarta(7), carta:7, fin:(t, x) => t === 'juega' && x.c.id === 7},
  {t:'¡Remata!', d:'Ataca al líder rival con todas tus unidades y gana el duelo.', arriba:true, foco:() => sel ? $('oE') : [...document.querySelectorAll('#fP .gu.rdy')][0] || $('gEnd'), deja:'#fP [data-z="pu"],#fE [data-z="eu"],#oE,#gEnd,[data-z="h"],#hdPlay'}
];

function empezarTutorial(){ reto = null; tuto = {i:0}; selectedOpponent = 'sauron'; show('game'); newGame('sauron'); }
(() => {
  const luz = document.createElement('div'); luz.className = 'tuto-luz'; luz.setAttribute('aria-hidden', 'true');
  const caja = document.createElement('div'); caja.className = 'tuto-caja'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-live', 'polite');
  document.body.append(luz, caja);
  const paso = () => TUTO_PASOS[tuto.i];
  let raf = 0, pintado = -1;
  const esconder = () => { luz.classList.remove('ve'); caja.classList.remove('ve'); };
  const pintar = () => {
    if (!tuto){ esconder(); raf = 0; return; }
    raf = requestAnimationFrame(pintar);
    const p = paso(); if (!p || p.rival || !G || G.over || enPausa){ if (!tuto.fin) esconder(); return; }
    if (pintado !== tuto.i){
      pintado = tuto.i;
      caja.innerHTML = `<b>${esc(p.t)}</b><p>${esc(enMovil() && p.dm ? p.dm : p.d)}</p><div>${p.fin || tuto.i === TUTO_PASOS.length - 1 ? '' : '<button type="button" data-t="sig">Siguiente</button>'}<button type="button" class="sal" data-t="sal">Saltar tutorial</button></div>`;
    }
    const f = p.foco && p.foco(), r = f && f.getBoundingClientRect(); caja.classList.add('ve');
    const w = caja.offsetWidth, h = caja.offsetHeight, W = innerWidth, H = innerHeight;
    if (!r || !r.width || document.body.classList.contains('fighting') || document.body.classList.contains('arrastra')) luz.classList.remove('ve');
    else {
      const m = 8, b = Math.min(H, r.bottom); luz.classList.add('ve');
      luz.style.cssText = `left:${r.left - m}px;top:${r.top - m}px;width:${r.width + 2 * m}px;height:${b - r.top + 2 * m}px;border-radius:${f.matches('.orb,.lhp b,.leader-mana') ? '50%' : '14px'}`;
      /* La caja va donde haya sitio, sin tapar lo iluminado: derecha, izquierda, debajo o encima */
      const cx = r.left + r.width / 2, y = Math.max(10, Math.min(H - h - 10, r.top + r.height / 2 - h / 2)); let x, yy;
      if (p.arriba){ x = (W - w) / 2; yy = Math.max(10, H * .2); }
      else if (r.right + 24 + w < W - 8){ x = r.right + 24; yy = y; } else if (r.left - 24 - w > 8){ x = r.left - 24 - w; yy = y; }
      else { x = Math.max(8, Math.min(W - w - 8, cx - w / 2)); yy = b + 20 + h < H ? b + 20 : Math.max(8, r.top - h - 20); }
      caja.style.left = x + 'px'; caja.style.top = yy + 'px'; return;
    }
    if (!caja.style.left){ caja.style.left = (W - w) / 2 + 'px'; caja.style.top = (H - h) / 2 + 'px'; }
  };
  const avanzar = () => { tuto.i++; };
  const acabar = ok => {
    if (!tuto || tuto.fin) return; tuto.fin = true; luz.classList.remove('ve');
    caja.classList.add('ve', 'final'); caja.style.left = caja.style.top = '';
    caja.innerHTML = `<b>¡Ya sabes jugar!</b><p>Mantén pulsada cualquier carta para leerla en grande. Cuando quieras más, prueba los poderes de líder, la Senda o crea tu propio mazo.</p><div><button type="button" data-t="rival">Elegir rival</button><button type="button" data-t="senda">Ir a la Senda</button></div>`;
    logra('aprendiz');
  };
  const cerrar = () => { tuto = null; pintado = -1; caja.classList.remove('final'); esconder(); };
  caja.onclick = e => {
    const k = e.target.dataset.t; if (!k) return;
    if (k === 'sig'){ snd('click'); avanzar(); }
    else { cerrar(); gid++; ow('reset'); k === 'senda' ? abrirSenda() : show('opponentPick'); }
  };
  /* El rival sigue un guion: así cada turno enseña una cosa */
  const guion = () => {
    const s = G.e, u = s.board[0], fin = () => later(() => endTurn('e'), 700); G.tE = (G.tE || 0) + 1;
    if (G.tE === 1){ s.board.push(ficha(byId(14), 2, 2)); lg(`${s.n} juega Explorador Uruk`); snd('summon'); ui(); return fin(); }
    if (u && u.rdy) return doAttack('e', u, guards(G.p)[0] || 'L', fin);
    fin();
  };
  oyentes.push((t, x) => {
    if (!tuto) return;
    if (t === 'prepara'){
      tuto = {i:0}; pintado = -1; caja.classList.remove('final');
      G.guion = guion; G.paid = G.resHide = true;                       // sin premio ni ventana de resultado: el tutorial tiene su propio final
      G.e.hp = 8; G.e.n = 'Hueste uruk (IA)'; G.rivalImg = PFP + 'uruk.webp';
      G.p.deck = TUTO_MANO.map(byId).reverse(); G.e.deck = Array(20).fill(byId(15));
      setTimeout(() => { if (tuto && G.mull) closeMull(); if (!raf) pintar(); }, 0); return;
    }
    const p = paso(); if (!p) return;
    if (p.rival ? t === 'turno' && x.k === 'p' : p.fin && p.fin(t, x)) avanzar();
  });
  uiHooks.push(() => { if (tuto && !tuto.fin && G.over && !G.busy) setTimeout(acabar, 500); });
  /* Mientras dura, solo responde lo que pide cada paso (y siempre pausa, sonido, salir y ampliar cartas) */
  const permitido = el => {
    const p = paso(); if (!p || tuto.fin) return false;
    if (el.closest('.bar,#handBtn,#hdClose,#lb')) return true;
    const h = el.closest('[data-z="h"]'); if (h && p.carta) return (G.p.hand[+h.dataset.i] || {}).id === p.carta;
    if (p.carta && el.closest('#hdPlay')) return true;
    return !!(p.deja && el.closest(p.deja)) || !!el.closest('#handDrawer') && !h && !el.closest('#hdPlay');
  };
  for (const ev of ['click', 'pointerdown']) $('game').parentNode.addEventListener(ev, e => {
    if (!tuto || !e.target.closest('#game') || permitido(e.target)) return;
    if (ev === 'pointerdown' && e.target.closest('.gu')) return;        // deja mantener pulsada para ampliar
    e.stopPropagation(); e.preventDefault();
  }, true);
  new MutationObserver(() => { if (tuto && !$('game').classList.contains('show')) cerrar(); }).observe($('game'), {attributes:true, attributeFilter:['class']});

  /* Botón en «Elige a tu rival» */
  const b = document.createElement('button'); b.type = 'button'; b.id = 'btnTuto'; b.innerHTML = '<span>🎓</span> <span>Aprende a jugar</span>'; b.onclick = empezarTutorial;
  document.querySelector('.modos').prepend(b);
  new MutationObserver(() => { if ($('opponentPick').classList.contains('show')) b.classList.toggle('nuevo', !tieneGesta('aprendiz')); }).observe($('opponentPick'), {attributes:true, attributeFilter:['class']});
})();
