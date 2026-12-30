/* ---------- Nazgûl ----------
   Reglas propias de la facción (cartas 55-79). El motor (partida.js) llama a estas funciones.
   · Espectro: la primera vez que muere, vuelve al campo con 1 VIDA (u.esp = todavía le queda).
   · Terror: las unidades enemigas con 2 de ATQ o menos no pueden atacarla.
   · Máscaras (70-73): mejoras solo para Nazgûl; cada una concede una habilidad. */
const MASCARAS = {70:'GUARDIA', 71:'EMBESTIR', 72:'TERROR', 73:'REPRESALIA'}, NAZ_MEJ = {70:[0,2], 71:[2,0], 72:[1,1], 73:[1,1], 74:[2,2]};
const LUGAR_TURNOS = {48:4, 79:3};
const SOMBRA = {id:'sombra', nombre:'Sombra', bando:Z, tipo:'Unidad', rareza:'Común', coste:0, atk:1, vid:1, tags:['ESPECTRO'], detalle:'[Espectro]'};
const enmascarado = u => u.mej.some(id => MASCARAS[id]);
const habilidadNaz = (u, t) => u.mej.some(id => MASCARAS[id] === t) || (t === 'TERROR' && u.c.id === 67 && enmascarado(u));
/* ¿Le da miedo atacar a t? */
const teme = (u, s, t) => t !== 'L' && has(t, 'TERROR') && curAtk(u, s) <= 2;

const asustada = (u, s) => (s === G.p ? G.e : G.p).board.some(t => teme(u, s, t));   // hay enfrente alguna unidad a la que no se atreve a atacar

/* Daño que hace u al atacar a t, y el que recibe de vuelta */
const danoA = (u, s, t) => { const a = curAtk(u, s) + (u.esc ? 2 : 0);   // desde el escondite, por sorpresa
  const m = danoNT(u, t); return t === 'L' ? a + m : m + a * (u.c.id === 47 && SHIPS.has(t.c.id) ? 2 : 1) + (u.c.id === 57 && t.dmg > 0 ? 2 : 0); };
const represalia = t => (t.c.tags.includes('REPRESALIA') ? (t.c.id === 65 ? 2 : 1) : 0) + (t.mej.includes(73) ? 1 : 0);
const vuelta = (u, t, o, sobrevive) => u.c.id === 59 ? 0 : curAtk(t, o) + (sobrevive ? represalia(t) : 0);

/* Cartas que necesitan un objetivo: de = 'a' unidad aliada, 'e' unidad enemiga */
const soloNaz = {de:'a', ok:(u, s, c) => u.c.bando === Z && !u.mej.includes(c.id), pide:'Elige al Nazgûl que llevará la máscara', falta:'Necesitas un Nazgûl que no la lleve ya'};
const OBJETIVO = {70:soloNaz, 71:soloNaz, 72:soloNaz, 73:soloNaz,
  75:{de:'a', ok:u => u.c.bando === Z && (u.dmg > 0 || !u.esp), pide:'Elige al Nazgûl que se regenera', falta:'Necesitas un Nazgûl herido o sin Espectro'},
  76:{de:'a', ok:() => true, pide:'Elige la unidad que sacrificas', falta:'Necesitas una unidad'},
  78:{de:'e', ok:(u, o) => hp(u, o) > 1, pide:'Elige una unidad enemiga con más de 1 VIDA', falta:'El rival no tiene unidades con más de 1 VIDA'}};
const ladoObj = (s, c) => OBJETIVO[c.id].de === 'a' ? s : s === G.p ? G.e : G.p;
const valeObj = (s, c, t) => { const q = ladoObj(s, c); return !!t && q.board.includes(t) && !(t.esc && OBJETIVO[c.id].de === 'e') && OBJETIVO[c.id].ok(t, q, c); };
const hayObj = (s, c) => ladoObj(s, c).board.some(t => valeObj(s, c, t));

/* Los Nazgûl del cementerio, por orden de caída */
const nazCaidos = (s, tope = 99) => (s.cem || []).filter(id => { const c = byId(id); return c && c.bando === Z && c.tipo === 'Unidad' && c.coste <= tope; });
const sacaCem = (s, id) => { s.cem.splice(s.cem.lastIndexOf(id), 1); return byId(id); };
const destruye = (t, s) => { fx(t, '-' + hp(t, s), 'dmg'); t.dmg = maxhp(t, s); };
const debiles = o => o.board.filter(t => !t.esc && curAtk(t, o) <= 2);

/* La vuelta de un Espectro: misma casilla, valores de la carta y 1 VIDA. Pierde lo que llevaba puesto.
   u.fan = ya ha vuelto: su carta se pinta fantasmal (css/nazgul.css, .espectral). */
function vuelve(s, u, k){
  const v = {...ficha(u.c, +u.c.atk, +u.c.vid), esp:false, fan:true}; v.dmg = v.vid - 1;
  sueltaMejoras(s, u); snd('magic'); lg(`${u.c.nombre} (${s.n}) vuelve de entre los muertos con 1 VIDA`); suceso('vuelve', {k, u:v});
  return v;
}
/* Las mejoras de un caído van al cementerio, menos el Anillo de los Nueve, que vuelve a la mano */
function sueltaMejoras(s, u){
  u.mej.forEach(id => { if (id === 74){ s.hand.push(byId(74)); lg('El Anillo de los Nueve vuelve a la mano de su dueño'); } else alCem(s, id); });
}

function hechizoNaz(k, c, tgt){
  const s = G[k], o = G[foe(k)];
  if (c.id === 75){ const h = tgt.dmg; tgt.dmg = 0; tgt.esp = true; fx(tgt, h ? '+' + h : 'Espectro', 'buf'); lg(`Regeneración del Anillo: ${tgt.c.nombre} se cura del todo y tiene Espectro`); }
  if (c.id === 76){ lg(`Sacrificio: ${s.n} entrega a ${tgt.c.nombre} y roba 2 cartas`); destruye(tgt, s); drawC(s); drawC(s); }
  if (c.id === 77){
    const x = o.hand.slice().sort((a, b) => costOf(o, b) - costOf(o, a))[0], i = o.hand.indexOf(x);
    o.hand[i] = {...x, extra:(x.extra || 0) + 2}; lg(`Visita Nazgûl: la carta más cara de ${o.n} cuesta 2 más`); fx(foe(k), 'Coste +2', 'dmg');
  }
  if (c.id === 78){ const h = hp(tgt, o) - 1; tgt.dmg += h; fx(tgt, '-' + h, 'dmg'); lg(`La Prueba: ${tgt.c.nombre} se queda con 1 VIDA`); }
}

/* Al morir. El Mensajero ya está en el cementerio cuando se llama: él mismo no cuenta, hace falta otro */
function muereNaz(k, u){
  const s = G[k]; if (u.c.id === 56 && nazCaidos(s).length > 1){ drawC(s); lg('Mensajero Nazgûl: roba 1 carta'); }
}
function entradaNaz(k, c, u){
  const s = G[k], o = G[foe(k)];
  if (c.id === 63){
    const L = [...new Set(nazCaidos(s))];
    if (!L.length) lg('Señor Buscador: no hay ningún Nazgûl en el cementerio');
    else if (k === 'p'){ G.pendM = 'cem'; eligeCaido(L); }
    else recupera(k, L.sort((a, b) => byId(b).coste - byId(a).coste)[0]);
  }
  if (c.id === 64){
    const L = debiles(o); if (!L.length) lg('Asesino Nazgûl: no hay unidades con 2 de ATQ o menos');
    else if (k === 'p'){ G.pendG = 1; G.pendMode = 'caza'; G.pendSrc = u; }
    else caza(k, L.sort((a, b) => hp(b, o) - hp(a, o))[0]);
  }
  if (c.id === 66){ let n = 0; while (n < 2 && s.board.length < MAXB){ s.board.push({...ficha(SOMBRA, 1, 1)}); n++; } lg(`Grupo Nazgûl invoca ${n} Sombra(s) 1/1 con Espectro`); snd('summon'); }
  if (c.id === 68 && o.board.length){ o.board.forEach(t => { t.dmg += 1; fx(t, '-1', 'dmg'); }); lg('Bestia alada: 1 de daño a todas las unidades enemigas'); }
  if (c.id === 69){
    let n = 0; while (n < 2 && s.board.length < MAXB){ const L = nazCaidos(s, 3); if (!L.length) break; const x = sacaCem(s, L[L.length - 1]); s.board.push(ficha(x, +x.atk, +x.vid)); lg(`Trío Nazgûl revive a ${x.nombre}`); n++; }
    if (n) snd('summon'); else lg('Trío Nazgûl: nadie a quien revivir');
  }
}
function caza(k, t){ const o = G[foe(k)]; lg(`Asesino Nazgûl destruye a ${t.c.nombre}`); destruye(t, o); check(); }
function recupera(k, id){ const s = G[k], c = sacaCem(s, id); s.hand.push(c); lg(`Señor Buscador: ${c.nombre} vuelve a la mano de ${s.n}`); }
function eligeCaido(L){
  $('magePick').innerHTML = `<div class="mage-panel cemElige"><h3>Elige un Nazgûl de tu cementerio</h3><p>Vuelve a tu mano.</p><div class="cemCartas">${L.map(id => `<button data-cem="${id}" aria-label="${esc(byId(id).nombre)}">${cardHTML(byId(id))}</button>`).join('')}</div></div>`;
  $('magePick').classList.add('show');
}
$('magePick').addEventListener('click', e => {
  const b = e.target.closest('[data-cem]'); if (!b || !G || G.pendM !== 'cem') return;
  e.stopImmediatePropagation(); G.pendM = false; $('magePick').classList.remove('show'); recupera('p', +b.dataset.cem); ui();
}, true);
/* Fortaleza de Gundabad: al empezar tu turno, el último Nazgûl caído vuelve a tu mano */
function gundabad(s){
  if (!s.lugares.some(x => x.id === 79)) return;
  const L = nazCaidos(s); if (!L.length) return;
  const c = sacaCem(s, L[L.length - 1]); s.hand.push(c); lg(`Fortaleza de Gundabad: ${c.nombre} vuelve a la mano de ${s.n}`);
}

/* ---- Para la IA: a quién apuntar (null = mejor no jugarla ahora) y cuánto vale cada carta ---- */
function objetivoNaz(s, c){
  if (c.bando === TM) return objetivoP(s);
  if (c.pase) return objetivoPase(s, c);
  if (c.bando === NT) return objetivoNT(s, c);
  if (c.bando === H) return objetivoH(s, c);
  const o = s === G.p ? G.e : G.p, L = ladoObj(s, c).board.filter(t => valeObj(s, c, t)), por = f => L.slice().sort((a, b) => f(b) - f(a))[0] || null;
  if (c.id === 78) { const v = t => (hp(t, o) - 1) * 1.1 + curAtk(t, o) * .5, t = por(v); return t && hp(t, o) >= 4 ? t : null; }   // merece la pena con las que tienen mucha vida
  if (c.id === 75){ const t = por(t => Math.min(t.dmg, 5) + (t.esp ? 0 : 2 + t.atk * .4)); return t && Math.min(t.dmg, 5) + (t.esp ? 0 : 2 + t.atk * .4) >= 3 ? t : null; }
  if (c.id === 76){ const v = t => t.esp ? 6 - valorU(t, s) * .3 : 3 - valorU(t, s), t = por(v); return t && v(t) > -.5 ? t : null; }
  return por(t => (t.c.id === 67 && !enmascarado(t) ? 6 : 0) + (c.id === 71 ? (t.rdy ? 1 : t.ya === G.tn ? 0 : 3) : 0) + (c.id === 70 && has(t, 'GUARDIA') || c.id === 72 && has(t, 'TERROR') ? -4 : 0) + t.atk * .6 + hp(t, s) * .5);
}
function valorNaz(c, s, o, base){
  if (OBJETIVO[c.id] && !objetivoNaz(s, c)) return -1;
  switch (c.id){
    case 56: return base + (nazCaidos(s).length ? .8 : .3);
    case 63: return base + (nazCaidos(s).length ? 1.6 : -1.5);
    case 64: return base + (debiles(o).length ? 1 + Math.max(...debiles(o).map(t => valorU(t, o))) * .4 : -1.6);
    case 66: return base + Math.min(2, MAXB - 1 - s.board.length) * .5;
    case 68: return base + o.board.reduce((n, t) => n + (hp(t, o) <= 1 ? 1.6 : .4), 0);
    case 69: return base - 1.5 + Math.min(2, nazCaidos(s, 3).length, MAXB - 1 - s.board.length) * 2;
    case 71: case 70: case 72: case 73: return base + (s.board.some(u => u.c.id === 67 && !enmascarado(u)) ? 1.6 : .2);
    case 74: return s.board.length ? base + 1.5 : -1;
    case 75: return base + .4;
    case 76: return base + (s.board.some(u => u.esp) ? 2 : .4);
    case 77: return o.hand.length ? base - .3 : -1;
    case 78: return base + Math.min(3, (hp(objetivoNaz(s, c), o) - 3) * .5);
    case 79: return s.lugares.some(x => x.id === 79) ? -1 : base - 1.2 + Math.min(3, nazCaidos(s).length + s.board.filter(u => u.c.bando === Z).length * .5);
    default: return base;
  }
}
