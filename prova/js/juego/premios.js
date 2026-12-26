/* ---------- Premios de la Senda (cartas 110-112, facción TM) ----------
   Una por cada senda terminada. Valen para cualquier mazo, 1 copia; no salen en sobres ni se forjan. */
const ANILLO = 110, EARENDIL = 111, REGRESO = 112, PREMIOS = [ANILLO, EARENDIL, REGRESO];   // en el orden de las sendas
const esPremio = c => c.bando === TM;
Object.assign(NAZ_MEJ, {[ANILLO]:[4,4]}); OBJETIVO[ANILLO] = mejH;
const devuelve = u => typeof u.c.id === 'number' || u.c.id === 'gandalf';

function efectoPremio(k, c, u){
  const s = G[k], o = G[foe(k)];
  if (c.id === EARENDIL){
    s.board.forEach(x => { if (x !== u){ curaU(x, 99); x.atk++; x.vid++; fx(x, '+1/+1', 'buf'); } });
    const v = o.board.filter(x => x.esc); v.forEach(x => { x.esc = false; });
    lg('La luz de Eärendil: las unidades de ' + s.n + ' se curan del todo y ganan +1/+1'); if (v.length) lg('La luz de Eärendil descubre a las unidades escondidas');
  }
  if (c.id === REGRESO){
    const L = s.board.slice(); let n = 0;
    L.forEach(x => { if (devuelve(x)) n++; aLaMano(s, x, 1); });
    curaL(k, L.length * 2); lg(`Regreso a Valinor: ${n} unidad(es) de ${s.n} vuelven a su mano`);
  }
}
/* El precio del Anillo: al empezar el turno de quien lo lleva */
function pesoAnillo(k){
  const s = G[k], n = s.board.filter(u => u.mej.includes(ANILLO)).length;
  if (n){ s.hp -= n; fx(k, '-' + n, 'dmg'); lg(`El Anillo Único reclama su precio: ${s.n} pierde ${n} de VIDA`); }
}
/* Para la IA (solo las lleva en el duelo del espejo) */
const objetivoP = s => s.board.filter(u => u.c.id !== TOM && !u.mej.includes(ANILLO)).sort((a, b) => (b.rdy ? 3 : 0) + hp(b, s) + b.atk - (a.rdy ? 3 : 0) - hp(a, s) - a.atk)[0] || null;
const valorP = (c, s) => c.id === ANILLO ? (s.hp > 7 && objetivoP(s) ? c.coste + 2.5 : -1) : c.id === EARENDIL ? c.coste + 1 + s.board.length : s.hp <= 8 && s.board.length >= 2 ? c.coste + 3 : -1;

/* Premios ganados y sin recoger. Quien vence ahora el último capítulo lo recibe al momento; quien ya lo había vencido antes de que
   existiera la carta ve un punto en «Senda» y la reclama allí. */
const sinReclamar = () => PREMIOS.filter((id, f) => estrellas((f + 1) * FILA) & 1 && !(SAVE.inv[id] > 0));
function entregaPremio(id){ if (!sinReclamar().includes(id)) return false; SAVE.inv[id] = 1; saveGame(); puntoSenda(); return true; }
const puntoSenda = () => $('forgeSenda').classList.toggle('con-aviso', sinReclamar().length > 0);
function reclamaPremio(id, desde){
  const r = desde && desde.getBoundingClientRect(); if (!entregaPremio(id)) return;
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, d = document.createElement('div'); d.className = 'reclamo'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', byId(id).nombre);
  d.innerHTML = `<i class="rc-luz"></i><div class="rc-carta">${cardHTML(byId(id))}</div><p>Ya está en tu colección</p>`; document.body.appendChild(d); snd('legendReveal');
  const c = d.querySelector('.rc-carta');
  if (!quieto){ const f = c.getBoundingClientRect(), a = r && r.width ? r : f;   // la carta vuela desde el pergamino, da la vuelta y se queda en el centro
    c.animate([{transform:`translate(${a.left + a.width / 2 - f.left - f.width / 2}px,${a.top + a.height / 2 - f.top - f.height / 2}px) scale(${a.width / f.width})`}, {transform:'translate(0,-4%) scale(1.12)', offset:.7}, {transform:'none'}], {duration:1100, easing:'cubic-bezier(.2,.8,.2,1)'});
    const fl = c.querySelector('.flip'); fl.animate([{transform:'rotateY(-540deg)'}, {transform:'rotateY(0deg)'}], {duration:1100, easing:'cubic-bezier(.2,.8,.2,1)'}); }
  const t0 = Date.now(), fin = e => { if (e && (Date.now() - t0 < 700 || e.type === 'keydown' && !['Escape', 'Enter', ' '].includes(e.key))) return; if (e) e.preventDefault(); removeEventListener('keydown', fin, true); d.remove(); };
  d.onclick = fin; addEventListener('keydown', fin, true); renderSenda();
}
/* El administrador tiene siempre todas las cartas, al máximo de copias, también las que se añadan */
function coleccionAdmin(){
  if (!esAdmin()) return; let n = 0;
  CARDS.forEach(c => { const m = maxCopiesFor(c.id); if ((SAVE.inv[c.id] || 0) < m){ SAVE.inv[c.id] = m; n++; } }); if (n) saveGame();
}
