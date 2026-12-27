/* ---------- Harfoots ----------
   Reglas propias de la facción (cartas 80-109). El motor (partida.js) llama a estas funciones.
   · Escondida (u.esc): el rival no puede atacarla ni elegirla con hechizos, Entradas o poderes hasta que ella ataque. El daño a todas sí le llega.
   · El Extraño (87) empieza siempre en la mano inicial. Con HECHIZOS_GANDALF de magia se convierte en Gandalf: suman los hechizos y usos del poder de la partida (s.hz) y las piezas que lleve puestas (bastón, sombrero).
   · Gandalf no es una carta de la colección: solo aparece así (como las fichas), aunque puede volver a la mano y jugarse. */
const nomBando = f => f === H ? 'Pelosos' : f;   // la facción se guarda como «Harfoots» y se enseña como Pelosos / Peu-pilosos / Harfoots según el idioma
const HARFOOT = {id:'harfoot', nombre:'Harfoot', bando:H, tipo:'Unidad', rareza:'Común', coste:0, atk:1, vid:1, tags:['ESCONDIDA'], detalle:'[Escondida]'};
const GANDALF = {id:'gandalf', nombre:'Gandalf', bando:H, tipo:'Unidad', rareza:'Legendaria', coste:8, atk:5, vid:7, tags:['GUARDIA'], detalle:'[Guardia] «¡No puedes pasar!»: al aparecer, las unidades enemigas no pueden atacar en su próximo turno. Tus hechizos hacen 1 de daño más.'};
/* Si despierta estando aún en la mano, conserva el coste de El Extraño */
const GANDALF_MANO = {...GANDALF, coste:+byId(87).coste};
const HECHIZOS_GANDALF = 3, TOM = 89, H_MEJ = {90:[2,1], 91:[1,2], 92:[1,1]};
Object.assign(NAZ_MEJ, H_MEJ); Object.assign(LUGAR_TURNOS, {107:3, 108:3, 109:3});
/* Baraja un mazo dejando a El Extraño arriba del todo: siempre sale en la mano inicial */
const mezcla = a => { const m = rnd(a), i = m.findIndex(c => c.id === 87); if (i >= 0) m.push(m.splice(i, 1)[0]); return m; };
const esMago = u => u.c.id === 87 || u.c.id === 'gandalf', conMago = s => s.board.some(esMago);
const visibles = o => o.board.filter(t => !t.esc);
const piezas = u => (u.mej.includes(90) ? 1 : 0) + (u.mej.includes(91) ? 1 : 0), magia = (s, u) => (s.hz || 0) + (u ? piezas(u) : 0);
const sombrero = s => s.hzT !== G.tn && s.board.some(u => u.mej.includes(91));   // el primer hechizo de cada turno
const poderHechizo = s => s.board.reduce((n, u) => n + (u.c.id === 'gandalf' ? 1 : 0) + u.mej.filter(id => id === 90).length, 0);

const mejH = {de:'a', ok:(u, s, c) => !u.mej.includes(c.id), pide:'Elige una unidad aliada para la mejora', falta:'Necesitas una unidad que no lo lleve ya'};
const enemigo = {de:'e', ok:() => true, pide:'Elige una unidad enemiga', falta:'No hay unidades enemigas a las que elegir'};
Object.assign(OBJETIVO, {90:mejH, 91:mejH,
  93:{de:'a', ok:u => !u.esc && u.c.id !== 89 && !u.c.tags.includes('GUARDIA'), pide:'Elige la unidad que se esconde', falta:'Necesitas una unidad que no esté escondida ni sea Guardia'},
  94:{de:'a', ok:u => typeof u.c.id === 'number' || u.c.id === 'gandalf', pide:'Elige la unidad que vuelve a tu mano', falta:'Necesitas una unidad'},
  95:{de:'a', ok:u => u.dmg > 0 || u.c.id === 87, pide:'Elige la unidad que se come la manzana', falta:'Necesitas una unidad herida o a El Extraño'},
  99:{de:'a', ok:() => true, pide:'Elige una unidad aliada', falta:'Necesitas una unidad'},
  100:{de:'e', ok:(u, o) => curAtk(u, o) > 1, pide:'Elige una unidad enemiga con más de 1 de ATQ', falta:'No hay unidades enemigas con más de 1 de ATQ a las que elegir'},
  101:enemigo, 103:enemigo, 105:enemigo});
const puedeH = (s, c) => c.id === 112 ? s.board.length > 0
  : c.id === 96 ? s.hp < 20 || s.board.some(u => u.dmg > 0)
  : c.id === 97 || c.id === 98 ? s.deck.length > 0
  : c.id === 104 || c.id === 106 ? true : null;   // null = lo que diga la regla general

const curaU = (u, n) => { const h = Math.min(n, u.dmg); if (h > 0){ u.dmg -= h; fx(u, '+' + h, 'buf'); } return h; };
const curaL = (k, n) => { const s = G[k], h = Math.min(n, 20 - s.hp); if (h > 0){ s.hp += h; fx(k, '+' + h, 'buf'); } return h; };
const masHerida = (s, menos) => s.board.filter(u => u !== menos && u.dmg > 0).sort((a, b) => b.dmg - a.dmg)[0];
const esconde = u => { if (!u.esc && u.c.id !== TOM && !has(u, 'GUARDIA')){ u.esc = true; return true; } return false; };
function invocaHarfoot(s, n){ let m = 0; while (m < n && s.board.length < MAXB){ s.board.push(ficha(HARFOOT, 1, 1)); m++; } if (m) snd('summon'); return m; }

/* Devolver una unidad a la mano de su dueño: suelta lo que llevaba; las fichas (salvo Gandalf) desaparecen */
function aLaMano(s, u, menos = 0){
  s.board.splice(s.board.indexOf(u), 1); sueltaMejoras(s, u);
  if (typeof u.c.id !== 'number' && u.c.id !== 'gandalf') return false;
  const c = u.c.id === 'gandalf' ? GANDALF : byId(u.c.id);
  s.hand.push(menos || u.c._galadrielReturned ? {...c, ...(menos && {extra:-menos}), ...(u.c._galadrielReturned && {_galadrielReturned:true})} : c); return true;
}

/* El Extraño recuerda quién es: Gandalf ocupa su sitio, con sus mejoras puestas */
function despierta(k, u){
  const s = G[k], i = s.board.indexOf(u); if (i < 0) return;
  const g = {...ficha(GANDALF, GANDALF.atk + u.atk - 1, GANDALF.vid + u.vid - 4), mej:u.mej.slice(), rdy:u.rdy, ya:u.ya, esc:false, lockedUntil:u.lockedUntil, tmp:u.tmp};
  s.board[i] = g; lg(`¡El Extraño recuerda quién es! Gandalf entra en la batalla de ${s.n}`); suceso('despierta', {k, u:g, de:u}); llegaGandalf(s, g);
}
function llegaGandalf(s, g){   // «¡No puedes pasar!»
  const o = s === G.p ? G.e : G.p, suyo = s === (G.turn === 'p' ? G.p : G.e);
  o.board.forEach(u => { u.lockedUntil = G.tn + (suyo ? 1 : 2); fx(u, 'zZ', 'buf'); }); if (o.board.length) lg('«¡No puedes pasar!»: Gandalf detiene a las unidades de ' + o.n + ' un turno');
}
/* Tras cada carta: ¿hay algún Extraño listo para despertar? */
/* La magia cuenta: cada hechizo y cada uso del poder de El Extraño */
function trasCarta(k, c){
  const s = G[k];
  if (!c || isSpell(c)){ if (c) s.hzT = G.tn; s.hz = (s.hz || 0) + 1; }
  if (!c || isSpell(c) || c.id === 90 || c.id === 91) s.board.forEach(u => { if (u.c.id === 87 && magia(s, u) < HECHIZOS_GANDALF) fx(u, magia(s, u) + '/' + HECHIZOS_GANDALF, 'buf'); });
  if ((s.hz || 0) >= HECHIZOS_GANDALF) s.hand.forEach((x, i) => { if (x.id === 87){   // aún en la mano: la carta se transforma allí mismo
    s.hand[i] = GANDALF_MANO; lg(`¡El Extraño recuerda quién es! Gandalf aguarda en la mano de ${s.n}`); suceso('despiertaMano', {k}); } });
  s.board.filter(u => u.c.id === 87 && hp(u, s) > 0 && magia(s, u) >= HECHIZOS_GANDALF).forEach(u => despierta(k, u));
}

function hechizoH(k, c, tgt){
  const s = G[k], o = G[foe(k)], p = poderHechizo(s), todos = (d, n) => { o.board.forEach(t => { t.dmg += d; fx(t, '-' + d, 'dmg'); }); lg(`${n}: ${d} de daño a todas las unidades enemigas`); };
  switch (c.id){
    case 93: esconde(tgt); fx(tgt, 'Escondida', 'buf'); lg(`Esconderse: ${tgt.c.nombre} se esconde`); if (s.deck.length) drawC(s); break;
    case 94: aLaMano(s, tgt, 2); lg(`Nadie se queda atrás: ${tgt.c.nombre} vuelve a la mano de ${s.n} y cuesta 2 menos`); break;
    case 95: curaU(tgt, 3); if (tgt.c.id === 87){ tgt.atk++; tgt.vid++; fx(tgt, '+1/+1', 'buf'); } lg(`La manzana del Extraño: ${tgt.c.nombre} se recupera`); break;
    case 96: s.board.forEach(u => curaU(u, 2)); curaL(k, 2); lg(`Comida para el camino: ${s.n} cura 2 VIDA a sus unidades y a su líder`); break;
    case 97: { const n = Math.min(s.board.length >= 3 ? 2 : 1, s.deck.length); for (let i = 0; i < n; i++) drawC(s); lg(`Recolecta Harfoot: ${s.n} roba ${n} carta(s)`); break; }
    case 98: for (let i = 0; i < 2 && s.deck.length; i++) drawC(s); lg(`Fuego eterno: ${s.n} roba 2 cartas`); break;
    case 99: tgt.dmg = 0; tgt.atk += 2; tgt.vid += 2; fx(tgt, '+2/+2', 'buf'); lg(`Poder del Árbol: ${tgt.c.nombre} se cura del todo y gana +2/+2`); break;
    case 100: { const n = curAtk(tgt, o) - 1; tgt.atk -= n; fx(tgt, '-' + n + ' ATQ', 'dmg'); lg(`Amansar bestias: ${tgt.c.nombre} se queda con 1 de ATQ`); break; }
    case 101: tgt.dmg += 4 + p; fx(tgt, '-' + (4 + p), 'dmg'); lg(`Meteorito: ${4 + p} de daño a ${tgt.c.nombre}`); break;
    case 102: { const i = (s.cem || []).lastIndexOf(87);
      if (i >= 0){ s.cem.splice(i, 1); s.hand.push(byId(87)); lg(`El Extraño caído: El Extraño vuelve a la mano de ${s.n}`); } else if (s.deck.length){ drawC(s); lg(`El Extraño caído: ${s.n} roba 1 carta`); } break; }
    case 103: tgt.dmg += 2 + p; tgt.lockedUntil = G.tn + 1; fx(tgt, '-' + (2 + p), 'dmg'); lg(`Servidor del Fuego Secreto: ${2 + p} de daño a ${tgt.c.nombre}, que no podrá atacar en su próximo turno`); break;
    case 104: todos(2 + p, 'Poder mágico'); break;
    case 105: { const v = aLaMano(o, tgt); lg(v ? `Vendaval: ${tgt.c.nombre} vuelve a la mano de ${o.n}` : `Vendaval: ${tgt.c.nombre} sale volando`); break; }
    case 106: todos(2 + p, 'Los cinco magos'); s.board.forEach(u => curaU(u, 2)); for (let i = 0; i < 2 && s.deck.length; i++) drawC(s); break;
  }
}

const canta = s => { if (s.board.filter(u => curaU(u, 99)).length + curaL(s === G.p ? 'p' : 'e', 2)) lg('Tom Bombadil canta y ' + s.n + ' se recupera'); };
function entradaH(k, c, u){
  const s = G[k];
  if (c.id === 81 && s.deck.length){ drawC(s); lg('Poppy: roba 1 carta'); }
  if (c.id === 84 && s.deck.length){
    const top = s.deck.splice(-Math.min(3, s.deck.length)).reverse();
    if (k === 'p'){ G.pendP = top; G.pendQ = 'Sadoc'; renderPalantir(); }
    else palantirPick(k, top, top.indexOf(top.slice().sort((a, b) => (b.id === 87) - (a.id === 87) || b.coste - a.coste)[0]), 'Sadoc');
  }
  if (c.id === 85){ const t = masHerida(s, u); if (t && curaU(t, 2)) lg(`Nori cura a ${t.c.nombre}`); if (conMago(s) && s.deck.length){ drawC(s); lg('Nori encuentra a su amigo: roba 1 carta'); } }
  if (c.id === 86) lg(`Familia Harfoot: llegan ${invocaHarfoot(s, 2)} Harfoot(s) 1/1 escondidos`);
  if (c.id === TOM) canta(s);
  if (c.id === 'gandalf') llegaGandalf(s, u);
}
/* La Caravana: quien llega al campo gana +1/+1 */
const caravana = (s, L) => L.forEach(u => { u.atk++; u.vid++; fx(u, '+1/+1', 'buf'); });
/* Al empezar el turno de k */
function inicioH(k){
  pesoAnillo(k);
  const s = G[k], L = id => (s.lugares || []).some(x => x.id === id);
  if (L(108) && invocaHarfoot(s, 1)){ if (L(107)) caravana(s, s.board.slice(-1)); lg(`Comunidad: un Harfoot se une a ${s.n}`); }
  if (L(109)){ curaL(k, 2); s.board.forEach(u => curaU(u, 1)); lg(`Casa de Tom Bombadil: ${s.n} descansa y se cura`); }
  s.board.filter(u => u.c.id === 83).forEach(m => { if (s.board.filter(u => u !== m && curaU(u, 1)).length) lg('Marigold cuida de los suyos: cura 1 VIDA'); });
  if (s.board.some(u => u.c.id === TOM)) canta(s);
}

/* ---- Para la IA ---- */
/* El Extraño espera escondido a tener su último hechizo, si lo lleva en la mano o casi */
const aguarda = (u, s, o) => u.c.id === 87 && u.esc && s.hp > 7 && o.hp > 5 && (s.hand.some(isSpell) || (s.hz || 0) > 0 || s.hand.some(c => c.id === 90 || c.id === 91));
function objetivoH(s, c){
  const o = s === G.p ? G.e : G.p, L = ladoObj(s, c).board.filter(t => valeObj(s, c, t)), por = f => L.slice().sort((a, b) => f(b) - f(a))[0] || null, p = poderHechizo(s);
  if (c.id === 90 || c.id === 91) return por(t => (t.c.id === 87 ? 12 + piezas(t) * 3 : 0) - (t.c.id === TOM ? 3 : 0) + t.atk * .4 + hp(t, s) * .4);
  if (c.id === 93) return por(t => (t.c.id === 87 ? 9 : 0) + valorU(t, s) - (t.rdy ? 1 : 0));
  if (c.id === 94){ const v = t => typeof t.c.id !== 'number' || t.c.id === 87 ? -9 : t.dmg * .9 + ([81, 84, 85, 86].includes(t.c.id) ? 1.6 : 0) - t.mej.length * 2 - (t.rdy ? 1 : 0) - .6, t = por(v); return t && v(t) > 1 ? t : null; }
  if (c.id === 95){ const v = t => Math.min(3, t.dmg) + (t.c.id === 87 ? 2 : 0), t = por(v); return t && v(t) >= 2 ? t : null; }
  if (c.id === 99) return por(t => t.c.id === TOM ? -5 : Math.min(5, t.dmg) + t.atk * .3 + (t.rdy ? 2 : 0) + (t.c.id === 87 ? 2 : 0));
  if (c.id === 100){ const t = por(t => curAtk(t, o)); return t && curAtk(t, o) >= 4 ? t : null; }
  if (c.id === 101 || c.id === 103){ const d = (c.id === 101 ? 4 : 2) + p, v = t => (hp(t, o) <= d && !t.esp ? valorU(t, o) * 1.2 - (d - hp(t, o)) * .4 : valorU(t, o) * .35 * Math.min(1, d / hp(t, o))) + (c.id === 103 ? curAtk(t, o) * .5 : 0), t = por(v); return t && t.c.id !== TOM && v(t) > 2 ? t : null; }
  if (c.id === 105){ const v = t => typeof t.c.id === 'number' ? t.c.coste - t.dmg * .5 + t.mej.length * 1.5 + (t.c.id === TOM ? 2 : 0) : t.c.id === 'gandalf' ? 9 : valorU(t, o) * .7, t = por(v); return t && v(t) >= 3.5 ? t : null; }
  return por(t => t.atk);
}
function valorH(c, s, o, base){
  if (OBJETIVO[c.id] && !objetivoH(s, c)) return -1;
  const mago = s.board.find(u => u.c.id === 87), empuja = isSpell(c) && magia(s, mago) < HECHIZOS_GANDALF && (mago || s.hand.some(x => x.id === 87)) ? (mago ? 1.1 : .4) + magia(s, mago) * .5 : 0, sitio = MAXB - s.board.length, p = poderHechizo(s);
  const barre = d => o.board.reduce((n, t) => n + (t.c.id === TOM ? 0 : hp(t, o) <= d ? valorU(t, o) * .8 : d * .5), 0);
  switch (c.id){
    case 81: return base + 1; case 84: return base + 1;
    case 85: return base + (masHerida(s) ? 1 : 0) + (conMago(s) ? 1.4 : 0);
    case 82: return base + 1 + (o.board.length > guards(s).length ? .8 : 0);
    case 83: return base + 1 + s.board.filter(u => u.dmg > 0).length * .5;
    case 86: return base + Math.min(2, sitio - 1) * .8;
    case 'gandalf': return base + 9;
    case 87: return base + 2.5 + ((s.hz || 0) >= HECHIZOS_GANDALF ? 8 : (s.hz || 0) * .6);
    case 89: return s.board.length ? base - .4 + s.board.reduce((n, u) => n + Math.min(4, u.dmg), 0) * .6 + Math.min(2, 20 - s.hp) * .5 : base - 2;
    case 90: case 91: return base + (mago ? 1.5 + (magia(s, mago) + 1 >= HECHIZOS_GANDALF ? 5 : magia(s, mago) * .5) : .1);
    case 93: return 1.7 + empuja;
    case 94: return .8 + empuja;
    case 95: return 1.2 + empuja;
    case 96: { const n = s.board.reduce((x, u) => x + Math.min(2, u.dmg), 0) + Math.min(2, 20 - s.hp) * .7; return n < 2 && !empuja ? -1 : n * .75 + empuja; }
    case 97: return (s.board.length >= 3 ? 3.4 : 1.4) + empuja;
    case 98: return base + empuja - (s.hand.length > 6 ? 2 : 0);
    case 102: return (s.cem || []).includes(87) ? base + 4 : base - .8 + empuja;
    case 104: { const n = barre(2 + p); return n < 3.5 ? -1 : n + empuja; }
    case 106: { const n = barre(2 + p) + s.board.reduce((x, u) => x + Math.min(2, u.dmg), 0) * .6 + 2.6; return n < 4 ? -1 : n + empuja; }
    case 101: case 103: case 105: case 100: return base + 1 + empuja;
    case 99: return base + .8 + empuja;
    case 107: return s.lugares.some(x => x.id === 107) ? -1 : base - 1 + s.hand.filter(x => x.tipo === 'Unidad').length * .7;
    case 108: return s.lugares.some(x => x.id === 108) || sitio < 2 ? -1 : base + .3;
    case 109: return s.lugares.some(x => x.id === 109) ? -1 : base - 1.6 + Math.min(3, s.board.reduce((x, u) => x + Math.min(2, u.dmg), 0) * .5 + (20 - s.hp) * .15);
    default: return base + empuja;
  }
}
