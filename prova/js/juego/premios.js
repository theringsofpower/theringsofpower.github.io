/* ---------- Premios de la Senda (cartas 110-112, facción TM) ----------
   Una por cada senda terminada. Valen para cualquier mazo, 1 copia; no salen en sobres ni se forjan. */
const ANILLO = 110, EARENDIL = 111, REGRESO = 112, PREMIOS = [ANILLO, EARENDIL, REGRESO];   // en el orden de las sendas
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

/* ---- Las cuatro de Sauron que solo da el pase premium (131-134, Fuerzas Oscuras) ---- */
const SENOR_OSCURO = 133, FUEGO = 132, SENOR_ANILLOS = 131, HACEDOR = 134; OBJETIVO[FUEGO] = enemigo;
function cartaPase(k, c, u, tgt){
  if (!c.pase) return; const s = G[k], o = G[foe(k)];
  if (c.id === FUEGO){
    const d = 3 + poderHechizo(s), cae = hp(tgt, o) <= d; tgt.dmg += d; fx(tgt, '-' + d, 'dmg'); lg(`Fuego del Orodruin: ${d} de daño a ${tgt.c.nombre}`);
    if (cae){ o.hp -= 2; fx(foe(k), '-2', 'dmg'); lg(`El fuego alcanza al líder de ${o.n}: 2 de daño`); }
  }
  if (c.id === SENOR_OSCURO){ let n = 0; while (n < 3 && s.board.length < MAXB){ s.board.push(ficha(SOMBRA, 1, 1)); n++; } lg(`El Señor Oscuro llama a ${n} Sombra(s) 1/1 con Espectro`); if (n) snd('summon'); }
  if (c.id === SENOR_ANILLOS && o.board.length){ o.board.forEach(t => { const q = Math.min(2, Math.max(0, t.atk)); t.atk -= q; fx(t, `-${q} ATQ`, 'dmg'); }); lg('El Señor de los Anillos: las unidades enemigas pierden 2 de ATQ'); }
  if (c.id === HACEDOR){ s.board.forEach(x => { if (x !== u){ x.atk++; x.vid++; fx(x, '+1/+1', 'buf'); } }); if (s.deck.length) drawC(s); lg(`El Hacedor de Anillos: las demás unidades de ${s.n} ganan +1/+1 y roba 1 carta`); }
}
const objetivoPase = (s, c) => { const o = s === G.p ? G.e : G.p, d = 3 + poderHechizo(s); return o.board.filter(t => valeObj(s, c, t)).sort((a, b) => (hp(b, o) <= d && !b.esp ? 9 : 0) + valorU(b, o) - (hp(a, o) <= d && !a.esp ? 9 : 0) - valorU(a, o))[0] || null; };
function valorPase(c, s, o, base){
  if (c.id === FUEGO){ const t = objetivoPase(s, c); return !t ? -1 : base + (hp(t, o) <= 3 + poderHechizo(s) ? 2.5 : -.5); }
  if (c.id === SENOR_OSCURO) return base + Math.min(3, MAXB - 1 - s.board.length) * .6;
  return c.id === SENOR_ANILLOS ? base + o.board.length * .8 : base + .6 + s.board.length * .9;
}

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
