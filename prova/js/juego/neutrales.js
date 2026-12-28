/* ---------- Neutrales (cartas 113-130, bando NT) ----------
   Caben en cualquier mazo, hasta 3 copias. No tienen sobre propio: salen en los de todas las facciones (ver neutralesDe). El motor llama a estas funciones. */
const VACA = 114, AGUILA = 116, ESTRID = 117, BRONWYN = 118, CAZADORES = 119, ORIENTAL = 120, ESPECTROS_M = 122, MISTICAS = 123, TROL = 124, MUMAK = 126, MARTILLO = 127, MARCA = 128, OSTIRITH = 129, ORODRUIN = 130;
Object.assign(LUGAR_TURNOS, {[OSTIRITH]:3});
Object.assign(OBJETIVO, {113:{de:'a', ok:() => true, pide:'Elige una unidad aliada para curarla', falta:'Necesitas una unidad'}, [MARTILLO]:mejH, [MARCA]:enemigo});

/* ---- En los sobres ----
   Una neutral solo ocupa el sitio de una carta Común de los dos primeros huecos: nunca le quita a nadie una Rara o mejor, ni la carta asegurada del final.
   Así, más o menos la mitad de los sobres trae una y solo 1 de cada 50 trae dos. */
const NEUTRAL_UNA = .66, NEUTRAL_DOS = .1;
const neutralesDe = () => { const una = Math.random() < NEUTRAL_UNA; return una ? (Math.random() < NEUTRAL_DOS ? 2 : 1) : 0; };

/* Daño de más al atacar */
const danoNT = (u, t) => u.c.id === ORIENTAL && t === 'L' ? 2 : u.c.id === CAZADORES && t !== 'L' && has(t, 'GUARDIA') ? 2 : 0;
/* Lo que sumó cada mejora, para poder quitarla */
const sumaMejora = (id, u) => id === 2 ? ([12, 13, 9].includes(u.c.id) ? [2, 2] : [0, 1]) : id === 6 ? (u.c.id === 12 ? [2, 1] : [0, 1]) : id === 20 ? [1, 1] : id === 50 ? (u.c.id === 42 ? [4, 2] : [2, 1])
  : id === MARTILLO ? [1 + u.mej.indexOf(id), 1 + u.mej.indexOf(id)] : NAZ_MEJ[id] || [0, 0];   // el Martillo sumó uno más por cada mejora que ya había
const masCargada = o => visibles(o).filter(u => u.mej.length).sort((a, b) => b.mej.length - a.mej.length || valorU(b, o) - valorU(a, o))[0];
function quitaMejora(o, u){   // la última que se puso; quitarla nunca mata
  const id = u.mej[u.mej.length - 1], [a, v] = sumaMejora(id, u); u.mej.pop(); u.atk -= a; u.vid -= v; if (hp(u, o) < 1) u.dmg = maxhp(u, o) - 1; alCem(o, id); fx(u, `-${a}/-${v}`, 'dmg'); return byId(id);
}

function hechizoNT(k, c, tgt){
  const s = G[k], o = G[foe(k)];
  if (c.id === 113){ curaU(tgt, 2); if (s.deck.length) drawC(s); lg(`Semillas de alfirin: ${tgt.c.nombre} se cura y ${s.n} roba 1 carta`); }
  if (c.id === MARCA){ const g = has(tgt, 'GUARDIA'); tgt.sinG = true; tgt.dmg++; fx(tgt, '-1', 'dmg'); lg(g ? `Marca de Sauron: ${tgt.c.nombre} sufre 1 de daño y pierde Guardia` : `Marca de Sauron: ${tgt.c.nombre} sufre 1 de daño`); }
  if (c.id === ORODRUIN){ const d = 2 + poderHechizo(s); [s, o].forEach(x => x.board.forEach(t => { t.dmg += d; fx(t, '-' + d, 'dmg'); })); lg(`Orodruin entra en erupción: ${d} de daño a todas las unidades`); }
}
function entradaNT(k, c){
  const s = G[k], o = G[foe(k)];
  if (c.id === AGUILA){ const v = o.board.filter(x => x.esc); v.forEach(x => { x.esc = false; }); if (v.length) lg('La Gran Águila descubre a las unidades escondidas'); }
  if (c.id === ESTRID){ const u = masCargada(o); if (u) lg(`Estrid le quita ${quitaMejora(o, u).nombre} a ${u.c.nombre}`); else lg('Estrid: no hay ninguna mejora que quitar'); }
  if (c.id === BRONWYN && curaL(k, 3)) lg(`Bronwyn cuida de ${s.n}`);
}
function muereNT(k, u){
  const s = G[k], o = G[foe(k)];
  if (u.c.id === VACA && o.board.length){ o.board.forEach(t => { t.dmg += 2; fx(t, '-2', 'dmg'); }); lg('Vaca enferma: su leche negra hace 2 de daño a todas las unidades enemigas'); }
  if (u.c.id === MISTICAS){ s.hand.push(byId(ESPECTROS_M)); lg(`Las Místicas muestran quiénes son: sus Espectros llegan a la mano de ${s.n}`); }
}
function atacaNT(k, u, t, idx){
  const o = G[foe(k)];
  if (u.c.id === TROL) u.lockedUntil = G.tn + 2;   // descansa el próximo turno de su dueño
  if (u.c.id === MUMAK && t !== 'L') [o.board[idx - 1], o.board[idx + 1]].filter(Boolean).forEach(x => { x.dmg += 2; fx(x, '-2', 'dmg'); lg(`El mûmak aplasta a ${x.c.nombre}: 2 de daño`); });
}
function inicioNT(k){
  const s = G[k], o = G[foe(k)]; if (!(s.lugares || []).some(x => x.id === OSTIRITH)) return;
  const t = visibles(o).filter(x => x.c.id !== TOM).sort((a, b) => curAtk(b, o) - curAtk(a, o) || hp(a, o) - hp(b, o))[0];
  if (t){ t.dmg++; fx(t, '-1', 'dmg'); lg(`Los arqueros de Ostirith hacen 1 de daño a ${t.c.nombre}`); }
}

/* ---- Para la IA (las lleva en el duelo del espejo) ---- */
function objetivoNT(s, c){
  const o = s === G.p ? G.e : G.p, L = ladoObj(s, c).board.filter(t => valeObj(s, c, t)), por = f => L.slice().sort((a, b) => f(b) - f(a))[0] || null;
  if (c.id === 113) return por(t => Math.min(2, t.dmg));
  if (c.id === MARTILLO) return por(t => (t.c.id === TOM ? -9 : 0) + t.mej.length * 3 + (t.rdy ? 2 : 0) + t.atk * .4 + hp(t, s) * .4);
  const t = por(t => (hp(t, o) <= 1 && !t.esp ? valorU(t, o) : 1) + (has(t, 'GUARDIA') ? 3 : 0)); return t && (hp(t, o) <= 1 || has(t, 'GUARDIA')) ? t : null;
}
function valorNT(c, s, o, base){
  if (OBJETIVO[c.id] && !objetivoNT(s, c)) return -1;
  switch (c.id){
    case 113: return base - .3 + Math.min(2, objetivoNT(s, c).dmg) * .6;
    case AGUILA: return base + o.board.filter(t => t.esc).length;
    case ESTRID: return base + (masCargada(o) ? 2.5 : 0);
    case BRONWYN: return base + Math.min(3, 20 - s.hp) * .3;
    case VACA: return base + o.board.filter(t => hp(t, o) <= 2).length * .4;
    case MARTILLO: return base + objetivoNT(s, c).mej.length;
    case OSTIRITH: return s.lugares.some(x => x.id === OSTIRITH) ? -1 : base - .4 + Math.min(2, o.board.length) * .4;
    case ORODRUIN: { const d = 2 + poderHechizo(s), v = b => b.board.reduce((n, t) => n + (t.c.id === TOM ? 0 : hp(t, b) <= d ? valorU(t, b) * .8 : d * .5), 0), n = v(o) - v(s); return n < 3 ? -1 : n; }
    default: return base;
  }
}
