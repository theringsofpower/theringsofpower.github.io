/* ---------- Personajes que se desbloquean ----------
   Galadriel y Sauron son de todos. El resto se compra con puntos o se gana jugando. Los comprados viajan con la cuenta: Progreso 'per' = ids.
   El administrador los tiene todos, y en la Expedición se puede ir con cualquiera. */
const Personajes = (() => {
  const LIBRES = ['galadriel', 'sauron'], PRECIO = 1500, CAMBIO = Date.parse('2026-12-29T00:00:00+01:00');
  const RETO = {
    brujo:{d:'Completa una Expedición.', b:'Ir a la Expedición', ok:() => Expedicion.record().veces >= 1, va:() => Expedicion.abre(), v:() => [Expedicion.record().mejor, 8]},
    extrano:{d:'Completa la primera línea de La Senda de los Anillos.', b:'Ir a La Senda', ok:() => SENDA.slice(0, FILA).every(c => estrellas(c.id) & 1), va:() => abrirSenda(), v:() => [SENDA.slice(0, FILA).filter(c => estrellas(c.id) & 1).length, FILA]}};
  const PASE = ['mago', 'halbrand', 'annatar']; PASE.forEach(id => { RETO[id] = {get d(){ return `Premio del pase premium, nivel ${Pase.nivelDePremio('c', id)}.`; }, b:'Ir al pase', ok:() => false, va:() => Pase.abre(), v:() => { const n = Pase.nivelDePremio('c', id); return [Math.min(n, Pase.nivelDe(Pase.lee().x)), n]; }}; });
  const suyos = () => Progreso.lista('per');
  const libre = id => LIBRES.includes(id) || esAdmin() || suyos().includes(id) || !!(RETO[id] && RETO[id].ok());
  const candado = '<svg class="pjCan" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.500" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const elegido = () => { try { return localStorage.getItem('heroe'); } catch (e) { return ''; } };
  /* Al cargar la cuenta: vuelve a tu último personaje si lo tienes; si no, a Galadriel. Las cuentas de antes del cambio conservan el que estaban usando */
  function revisa(){
    const q = elegido(), B = window.GameBridge;
    if (B && B.online && B.alta && !Progreso.lee('perV')){
      const antigua = Date.parse(B.alta) < CAMBIO; if (antigua && HEROES.some(h => h.id === q) && !libre(q)) Progreso.pon('per', [...suyos(), q].join(',')); Progreso.pon('perV', '1'); saveGame();
    }
    const miro = libre(q) ? q : ''; if (B && B.online && miro && Progreso.lee('her') !== miro){ Progreso.pon('her', miro); saveGame(); }
    heroId = HEROES.some(h => h.id === q) && libre(q) ? q : libre(heroId) ? heroId : 'galadriel'; renderChar();
  }
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'pjDlg'; document.body.appendChild(dlg); let quien = '', luego = null;
  function abre(id, despues){
    const h = HEROES.find(x => x.id === id), P = PODERES[id], R = RETO[id], falta = PRECIO - SAVE.pts, [a, b] = R ? R.v() : [0, 1]; quien = id; luego = despues || null; dlg.setAttribute('aria-label', h.n); dlg.classList.remove('ya');
    dlg.innerHTML = `<div class="pjCara"><img draggable="false" src="${h.img}" alt="">${candado}</div><div class="pjTxt"><h2>${esc(h.n)}</h2><p class="pjPod"><b>${esc(P.n)}</b> <span>${esc(P.d)}</span></p>
      ${R ? `<p class="pjReto">${R.d}</p><div class="pjBar"><i><u style="width:${a / b * 100}%"></u></i><b>${a} / ${b}</b></div>` : `<p class="pjReto">${falta > 0 ? `Te faltan ${falta} puntos. Ganas más jugando partidas.` : `Tienes ${SAVE.pts} puntos.`}</p>`}
      <div class="fd-btns">${R ? `<button type="button" class="pjSi" data-va>${R.b}</button>` : `<button type="button" class="pjSi" data-si${falta > 0 ? ' disabled' : ''}><span>Desbloquear</span> · 🪙 ${PRECIO}</button>`}<button type="button" data-no>Cerrar</button></div></div>`;
    if (!dlg.open) dlg.showModal();
  }
  dlg.addEventListener('click', e => {
    if (e.target === dlg || e.target.closest('[data-no]')) return dlg.close();
    if (e.target.closest('[data-va]')){ const R = RETO[quien]; document.querySelectorAll('dialog[open]').forEach(d => d.close()); snd('click'); return Velo(R.va); }
    if (!e.target.closest('[data-si]') || SAVE.pts < PRECIO || libre(quien)) return;
    SAVE.pts -= PRECIO; Progreso.pon('per', [...suyos(), quien].join(',')); saveGame(); updateBal(); usaHeroe(quien); snd('legend'); dlg.classList.add('ya');
    setTimeout(() => { dlg.close(); if (luego) luego(quien); }, 1300);
  });
  /* Los que se ganan jugando avisan en cuanto se consiguen */
  let antes = null; const mira = () => Object.keys(RETO).filter(libre);
  oyentes.push(t => { if (t === 'prepara') antes = mira(); else if (t === 'fin' && antes) setTimeout(() => { mira().filter(id => !antes.includes(id)).forEach(id => { const h = HEROES.find(x => x.id === id); Medalla({tipo:'Personaje desbloqueado', n:h.n, ico:`<img src="${h.img}" alt="">`}); }); antes = mira(); }, 1200); });
  return {libre, oculto:id => PASE.includes(id) && !libre(id), abre, revisa, candado, PRECIO, RETO, cls:id => libre(id) ? '' : ' class="cerr"', can:id => libre(id) ? '' : candado, pie:id => PASE.includes(id) ? `Pase · nivel ${Pase.nivelDePremio('c', id)}` : RETO[id] ? RETO[id].d : `🪙 ${PRECIO}`};
})();
Personajes.revisa();
