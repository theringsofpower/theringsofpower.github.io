/* ---------- Comodidades de duelo: arrastrar, flecha de ataque, previsión y resumen ----------
   Arrastrar no tiene reglas propias: al soltar, pulsa por ti los mismos botones que el juego de siempre. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', flecha = document.createElementNS(NS, 'svg'); flecha.setAttribute('class', 'flecha'); flecha.setAttribute('aria-hidden', 'true');
  flecha.innerHTML = '<defs><linearGradient id="fgr" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd27a" stop-opacity=".25"/><stop offset="1" stop-color="#ff5a4d"/></linearGradient></defs><path class="f1"/><path class="f2"/>'; document.body.appendChild(flecha);
  const [f1, f2] = flecha.querySelectorAll('path'), gr = flecha.querySelector('linearGradient');
  const apunta = (x0, y0, x, y) => {
    const cx = (x0 + x) / 2 + (y - y0) * .12, cy = (y0 + y) / 2 - Math.abs(x - x0) * .18 - 30, a = Math.atan2(y - cy, x - cx), q = 26, p = (r, d) => `${x - Math.cos(a + d) * r} ${y - Math.sin(a + d) * r}`;
    f1.setAttribute('d', `M${x0} ${y0}Q${cx} ${cy} ${p(q * .7, 0)}`); f2.setAttribute('d', `M${x} ${y}L${p(q, .5)}L${p(q * .65, 0)}L${p(q, -.5)}Z`);
    for (const [k, v] of [['x1', x0], ['y1', y0], ['x2', x], ['y2', y]]) gr.setAttribute(k, v);
  };
  const libre = () => !(tuto && tuto.fin) && G && !G.over && !G.mull && G.turn === 'p' && !G.busy && !G.pendG && !G.pendP && !G.pendM && !apuntando;
  const en = (x, y, q) => document.elementsFromPoint(x, y).map(e => e.closest(q)).find(Boolean);
  let tragar = false;
  addEventListener('click', e => { if (tragar && e.isTrusted){ tragar = false; e.stopPropagation(); e.preventDefault(); } }, true);
  $('game').addEventListener('pointerdown', ev => {
    tragar = false;
    if (ev.button > 0 || !libre()) return;
    const b = ev.target.closest('#gH>[data-z="h"],#fP [data-z="pu"].rdy'); if (!b) return;
    const mano = b.dataset.z === 'h', i = +b.dataset.i, x0 = ev.clientX, y0 = ev.clientY, g0 = gid, tn = G.tn;
    let on = false, gh = null, ox = 0, oy = 0;
    const mueve = e => {
      if (e.pointerId !== ev.pointerId) return;
      if (!on){
        if (Math.hypot(e.clientX - x0, e.clientY - y0) < 12) return;
        if (!libre() || g0 !== gid) return fin();
        on = true; document.body.classList.add('arrastra');
        if (mano){
          sel = pend = null; note = ''; ui();
          const w = Math.max(100, innerWidth * .1); gh = document.createElement('div'); gh.className = 'fantasma'; gh.style.width = w + 'px'; gh.appendChild(b.querySelector('.card').cloneNode(true)); document.body.appendChild(gh); b.classList.add('ida'); ox = w / 2; oy = w * .69;
        } else {
          pend = null; note = ''; sel = G.p.board[i]; ui(); const r = b.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height * .35; flecha.classList.add('ve');
        }
      }
      if (gh) gh.style.transform = `translate(${e.clientX - ox}px,${e.clientY - oy}px) rotate(${Math.max(-10, Math.min(10, e.movementX || 0))}deg)`;
      else apunta(ox, oy, e.clientX, e.clientY);
      const t = en(e.clientX, e.clientY, mano ? '#fP .gu,#fE .gu.gtgt' : '.gtgt,.orb.tgt'); document.querySelectorAll('.encima').forEach(q => q !== t && q.classList.remove('encima')); if (t) t.classList.add('encima');
    };
    const suelta = e => {
      if (e.pointerId !== ev.pointerId) return;
      if (on && g0 === gid && tn === G.tn && libre()){
        const x = e.clientX, y = e.clientY;
        if (mano){
          if (y < $('gH').getBoundingClientRect().top - 4){
            const u = en(x, y, '#fP [data-z="pu"],#fE [data-z="eu"]'), k = u && u.dataset.i, el = document.querySelector(`#gH>[data-i="${i}"]`);
            window.__handGo = true; el && el.click(); if (pend !== null && u){ const d = document.querySelector(`.field [data-z="${u.dataset.z}"][data-i="${k}"]`); d && d.click(); } window.__handGo = false;
          }
        } else { const t = en(x, y, '#fE [data-z="eu"],#oE'); if (t) t.click(); else { sel = null; ui(); } }
      }
      if (on){ tragar = true; setTimeout(() => { tragar = false; }, 60); }
      fin();
    };
    const fin = () => {
      removeEventListener('pointermove', mueve); removeEventListener('pointerup', suelta); removeEventListener('pointercancel', cancela);
      if (gh) gh.remove(); b.classList.remove('ida'); flecha.classList.remove('ve'); document.body.classList.remove('arrastra'); document.querySelectorAll('.encima').forEach(q => q.classList.remove('encima'));
    };
    const cancela = e => { if (e.pointerId !== ev.pointerId) return; if (on && !mano && g0 === gid){ sel = null; ui(); } fin(); };
    addEventListener('pointermove', mueve); addEventListener('pointerup', suelta); addEventListener('pointercancel', cancela);
  });

  /* Previsión: con una unidad elegida, cada objetivo enseña lo que pasaría */
  uiHooks.push(() => {
    document.querySelectorAll('.prev').forEach(e => e.remove());
    if (!sel || G.over || G.turn !== 'p') return;
    const a = curAtk(sel, G.p), pone = (el, h, cls) => { const d = document.createElement('span'); d.className = 'prev' + cls; d.innerHTML = h; el.appendChild(d); };
    document.querySelectorAll('#fE .gu.gtgt').forEach(el => {
      const t = G.e.board[+el.dataset.i]; if (!t) return;
      const d = danoA(sel, G.p, t), mata = d >= hp(t, G.e), rec = vuelta(sel, t, G.e, !mata);
      pone(el, `<b>${mata ? GLIFO.calavera + `<span>${t.esp ? 'Queda a 1' : 'Cae'}</span>` : '−' + d}</b>${rec >= hp(sel, G.p) ? `<em>${sel.esp ? 'La tuya, a 1' : 'La tuya cae'}</em>` : rec ? `<small>Recibes ${rec}</small>` : ''}`, mata ? ' mata' : '');
    });
    const L = document.querySelector('#oE.tgt'); if (L) pone(L, `<b>${a >= G.e.hp ? GLIFO.calavera + '<span>Victoria</span>' : '−' + a}</b>`, a >= G.e.hp ? ' mata' : '');
  });

  /* Resumen: tu mejor carta, el golpe más fuerte y lo que falta para el próximo premio */
  const falta = (n, uno, varios) => n === 1 ? uno : varios.replace('#', n);
  function proximos(){   // como mucho dos: la carta de la Senda si estás en ella, el encargo que más avanzado llevas y el próximo sobre
    if (G.red || tuto) return [];
    const L = [], e = encargosHoy().filter(x => x.n < x.meta).sort((a, b) => b.n / b.meta - a.n / a.meta)[0];
    if (reto){ const f = Math.floor((reto.id - 1) / FILA), id = PREMIOS[f]; let h = 0; for (let i = f * FILA + 1; i <= (f + 1) * FILA; i++) if (estrellas(i) & 1) h++;
      if (id && h < FILA && !(SAVE.inv[id] > 0)) L.push({t:byId(id).nombre, n:h, m:FILA, d:falta(FILA - h, 'Falta 1 capítulo', 'Faltan # capítulos')}); }
    const s = SAVE.invitado ? null : SAVE.pts >= PACK_COST ? {t:'Sobre de cartas', n:1, m:1, d:falta(Math.floor(SAVE.pts / PACK_COST), '¡Ya puedes abrir 1!', '¡Ya puedes abrir #!')} : {t:'Sobre de cartas', n:SAVE.pts, m:PACK_COST, d:falta(PACK_COST - SAVE.pts, 'Falta 1 punto', 'Faltan # puntos')};
    if (e) L.push({t:e.t, n:e.n, m:e.meta, d:`${e.n} de ${e.meta} · +${ENC_PTS} 🪙`}); if (s) L.splice(e && e.n / e.meta > s.n / s.m && s.n < s.m ? L.length : L.length - (e ? 1 : 0), 0, s);
    return L.slice(0, 2);
  }
  let R = null; const box = document.createElement('div'); box.id = 'rInfo'; $('rSub').after(box);
  oyentes.push((t, x) => {
    if (t === 'prepara') R = {u:new Map(), d:0, b:0, t:0, g:0, u1:null};
    else if (!R) return;
    else if (t === 'turno'){ R.u1 = null; if (x.k === 'p') R.t++; }
    else if (t === 'ataca' && x.k !== 'p') R.u1 = null;
    else if (t === 'ataca'){ const v = R.u1 = R.u.get(x.u.id) || {c:x.u.c, d:0, b:0}; v.d += x.tot; R.g = Math.max(R.g, x.tot); R.u.set(x.u.id, v); R.d += x.tot; }
    else if (t === 'muere' && x.k === 'e'){ R.b++; if (R.u1) R.u1.b++; }
  });
  uiHooks.push(() => {
    if (!G.over || !R){ box.innerHTML = ''; box._g = 0; return; }
    if (box._g === gid) return; box._g = gid;
    const m = [...R.u.values()].sort((a, b) => b.d + b.b * 2 - a.d - a.b * 2)[0], prox = proximos();
    box.innerHTML = (G.estrellas && G.over === 'p' ? `<div class="est">${[1, 2, 4].map(b => `<i class="${G.estrellas & b ? 'on' : ''}">★</i>`).join('')}</div>` : '')
      + `<div class="rnum"><span><b>${R.t}</b> <small>${R.t === 1 ? 'turno' : 'turnos'}</small></span><span><b>${R.d}</b> <small>daño</small></span><span><b>${R.b}</b> <small>${R.b === 1 ? 'baja' : 'bajas'}</small></span>${R.g ? `<span><b>${R.g}</b> <small>golpe más fuerte</small></span>` : ''}</div>`
      + (m ? `<div class="mvp"><img src="${IMG.retrato(m.c.id)}" alt=""><span><small>Tu mejor carta</small> <b>${esc(m.c.nombre)}</b> <small>${m.d} de daño</small>${m.b ? `<small>${falta(m.b, '1 baja', '# bajas')}</small>` : ''}</span></div>` : '')
      + (G.premio ? `<div class="premio">🎁 <span>Carta ganada:</span> <b>${esc(G.premio.nombre)}</b></div>` : '')
      + (prox.length ? `<div class="prox"><h3>Próximo premio</h3>${prox.map(x => `<div class="${x.n >= x.m ? 'ya' : ''}"><b>${esc(x.t)}</b><small>${x.d}</small><i><u style="width:${Math.min(100, x.n / x.m * 100)}%"></u></i></div>`).join('')}</div>` : '');
  });
})();
