/* ---------- Taller de mazos: curva de maná y completar automáticamente ---------- */
(() => {
  const d = document.createElement('div'); d.id = 'bdCurva'; d.setAttribute('aria-label', 'Curva de maná'); $('bdMsg').after(d);
  const b = document.createElement('button'); b.type = 'button'; b.id = 'bdAuto'; b.textContent = 'Completar mazo'; $('bdSave').before(b);
  b.onclick = completarMazo;
})();
function pintarCurva(){
  if (!bd) return;
  const n = Array(8).fill(0); let u = 0, o = 0;
  Object.entries(bd.q).forEach(([id, q]) => { const c = byId(+id); n[Math.min(7, c.coste)] += q; c.tipo === 'Unidad' ? u += q : o += q; });
  const mx = Math.max(6, ...n);
  $('bdCurva').innerHTML = `<div class="barras">${n.slice(1).map((v, i) => `<span title="Coste ${i + 1}: ${v}"><b>${v || ''}</b><i style="height:${v / mx * 100}%"></i><small>${i + 1}${i === 6 ? '+' : ''}</small></span>`).join('')}</div><p><span>Curva de maná</span><br><b>${u}</b> <span>unidades</span> · <b>${o}</b> <span>apoyos</span></p>`;
  $('bdAuto').disabled = bdTotal() >= DECK_SIZE;
}
/* Respeta lo que ya hay y rellena buscando una curva jugable: pocas caras, bastantes baratas y no demasiados apoyos. tope(c) = copias que se pueden poner */
function rellena(q, fac, tope, par){
  const ideal = [0, 4, 7, 7, 6, 3, 2, 1], cuenta = f => Object.entries(q).reduce((n, [id, x]) => n + (f(byId(+id)) ? x : 0), 0);
  while (cuenta(() => true) < DECK_SIZE){
    const op = CARDS.filter(c => cabeEn(c, fac, par) && (q[c.id] || 0) < tope(c));
    if (!op.length) break;
    const nota = c => {
      const k = Math.min(7, c.coste), falta = ideal[k] - cuenta(x => Math.min(7, x.coste) === k); let v = falta * 2 + RAR[c.rareza] * .7 - (q[c.id] || 0) * .8;
      if (c.tipo !== 'Unidad') v -= 1 + Math.max(0, cuenta(x => x.tipo !== 'Unidad') - 5) * 2;
      if (c.id === 50 && !q[42]) v -= 3; if (c.id === 48 && cuenta(x => SHIPS.has(x.id)) < 4) v -= 8;
      if (fac === 'Mixto') v += cuenta(x => x.bando === c.bando) * .25;   // en mixto, tiende a juntar facciones con sinergia
      if (c.bando === NT) v -= 1.5;   // antes las de la facción
      return v;
    };
    const m = op.sort((a, b) => nota(b) - nota(a) || a.id - b.id)[0]; q[m.id] = (q[m.id] || 0) + 1;
  }
}
function completarMazo(){
  if (!bd) return;
  rellena(bd.q, bd.faccion, c => Math.min(copiesOf(c.id), maxCopiesFor(c.id)), bd.par);
  updateBd();
  if (bdTotal() < DECK_SIZE) $('bdMsg').textContent = bd.par ? `No tienes bastantes cartas de estas dos facciones: faltan ${DECK_SIZE - bdTotal()}. Abre sobres o elige otras.` : `No tienes bastantes cartas de esta facción: faltan ${DECK_SIZE - bdTotal()}. Abre sobres o prueba un mazo Mixto.`;
}
