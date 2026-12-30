/* ---------- Mazos ---------- */
// [id carta, copias]. Los iniciales no se pueden editar.
const MAZOS = [
  // El jugador empieza únicamente con el mazo de Elfos. El mazo oscuro queda reservado a la IA.
  {id:'elfos', clase:'elf', nombre:'Mazo inicial: Elfos', cartas:[[1,4],[2,1],[3,2],[4,4],[5,2],[6,1],[7,2],[8,2],[9,2],[10,2],[11,2],[12,1],[13,1],[113,1],[116,1],[118,1],[125,1]]}
];
const CARD_BY_ID = new Map(CARDS.map(c => [c.id, c]));
const byId = id => CARD_BY_ID.get(id);
// Solo las cartas de los mazos iniciales están activas; el resto saldrá en sobres
const ACTIVAS = new Set(MAZOS.flatMap(m => m.cartas.map(([id]) => id)));

/* Mazos propios: cada mazo pertenece a una facción y se puede seleccionar para jugar. */
const DECK_SIZE = 30, MIN_DECK_SIZE = 30, MAX_COPIES = 3, MAX_USER_DECKS = 4;
// Límites especiales por carta: Mirdania x5, Guardias de Lindon x4, Elrond x2 y El Extraño x1.
const maxCopiesFor = id => (byId(id) && noSale(byId(id))) || id === 87 ? 1 : ({1:5, 4:4, 11:2}[id] || MAX_COPIES);
const factionClass = f => f === O ? 'dark' : f === D ? 'dwarf' : f === N ? 'numenor' : f === Z ? 'nazgul' : f === H ? 'harfoot' : f === 'Mixto' ? 'mixed' : 'elf';
/* El invitado (modo prueba) y el administrador (clase es-admin, la pone auth-ui.js) tienen además un mazo completo de cada facción,
   los mismos que usa la IA. No se guardan en la cuenta ni tocan su colección: una facción nueva aparece sola. */
const esAdmin = () => document.body.classList.contains('es-admin'), MAZO_ADMIN = 'rop_admin_mazo';
/* Solo para el administrador: el mazo de dos facciones (Elfos y Fuerzas Oscuras) que mejor salió de probar unos 10.000 en partidas simuladas (gana el 88 % contra los seis de la IA) */
const MAZO_DEL_ANILLO = [[1,4],[4,4],[7,3],[13,2],[14,3],[16,1],[22,2],[24,3],[110,1],[114,1],[115,3],[125,1],[131,1],[132,1]];
const mazosInvitado = () => SAVE.invitado || esAdmin() ? [['inv-oscuro', 'Fuerzas Oscuras', O, IA_OSCURO], ['inv-enanos', 'Enanos', D, IA_ENANOS], ['inv-numenor', 'Númenor', N, IA_NUMENOR], ['inv-nazgul', 'Nazgûl', Z, IA_NAZGUL], ['inv-harfoot', 'Pelosos', H, IA_HARFOOT]]
  .map(([id, n, f, cartas]) => ({id, nombre:'Mazo completo: ' + n, clase:factionClass(f), cartas})).concat(esAdmin() ? [{id:'inv-admin', nombre:'El mazo del Anillo', clase:'mixed', par:[E, O], cartas:MAZO_DEL_ANILLO}] : []) : [];
/* Mazos guardados antes del límite de El Extraño: las copias de más se juegan como «El Extraño caído» (y si no cabe, Largo o Poppy). No se toca lo guardado. */
function ajustado(cartas){
  const q = Object.fromEntries(cartas); let n = (q[87] || 0) - maxCopiesFor(87); if (n <= 0) return cartas; q[87] -= n;
  for (const id of [102, 82, 81]) while (n > 0 && (q[id] || 0) < maxCopiesFor(id)){ q[id] = (q[id] || 0) + 1; n--; }
  return Object.entries(q).map(([id, c]) => [+id, c]);
}
/* Mazos mixtos: dos facciones como mucho, más las neutrales, los premios de la Senda y las cartas del pase, que no cuentan como facción.
   La pareja sale de las propias cartas; si solo hay de una, la otra está en la cuenta (Progreso 'mxF' = mazo~dosCifras,…, posiciones en FACCIONES). */
const FACCIONES = [E, O, D, N, Z, H], sinFaccion = c => c.bando === NT || noSale(c);
const facsDe = cartas => { const n = {}; cartas.forEach(([id, q]) => { const c = byId(id); if (c && !sinFaccion(c)) n[c.bando] = (n[c.bando] || 0) + q; }); return Object.keys(n).sort((a, b) => n[b] - n[a] || FACCIONES.indexOf(a) - FACCIONES.indexOf(b)); };
const parGuardado = id => { const x = Progreso.lista('mxF').map(v => v.split('~')).find(v => v[0] === String(id).slice(0, 8)); return x ? [...x[1]].map(i => FACCIONES[+i]).filter(Boolean) : []; };
const parDe = d => [...new Set([...facsDe(d.cartas).slice(0, 2), ...parGuardado(d.id)])].slice(0, 2);
const guardaPar = (id, par) => { const vivos = new Set(SAVE.decks.map(d => String(d.id).slice(0, 8))), k = String(id).slice(0, 8), L = Progreso.lista('mxF').filter(v => { const i = v.split('~')[0]; return i !== k && vivos.has(i); }); if (par) L.push(k + '~' + par.map(f => FACCIONES.indexOf(f)).join('')); Progreso.pon('mxF', L.join(',')); };
const sobranFacs = d => d.faccion === 'Mixto' && facsDe(d.cartas).length > 2;
const conPar = (cartas, par) => cartas.filter(([id]) => { const c = byId(id); return c && (sinFaccion(c) || par.includes(c.bando)); });
/* Mixtos guardados con tres facciones o más: para jugar se quedan con las dos que más cartas tienen y se completan como los de abajo. Lo guardado no se toca.
   Mazos guardados cuando eran de 25: para jugar se completan solos hasta 30 (primero con tus cartas; si no llegan, con Comunes prestadas). Lo guardado no se toca: el jugador lo edita cuando quiera. */
const cuantas = cartas => cartas.reduce((n, [, q]) => n + q, 0), COMPLETOS = new Map();
function completo(d){
  const par = d.faccion === 'Mixto' ? parDe(d) : null, base = ajustado(sobranFacs(d) ? conPar(d.cartas, par) : d.cartas), t = cuantas(base); if (!t || t >= DECK_SIZE) return base;
  const llave = JSON.stringify([d.faccion, par, base, SAVE.inv, legacyBase()]), ya = COMPLETOS.get(d.id); if (ya && ya[0] === llave) return ya[1];
  const q = Object.fromEntries(base), f = d.faccion || E;
  rellena(q, f, c => Math.min(copiesOf(c.id), maxCopiesFor(c.id)), par);
  rellena(q, f, c => c.rareza === 'Común' && !c.especial ? maxCopiesFor(c.id) : 0, par);
  const r = Object.entries(q).map(([id, n]) => [+id, n]); COMPLETOS.set(d.id, [llave, r]); return r;
}
const allDecks = () => [...MAZOS, ...mazosInvitado(), ...SAVE.decks.map(d => ({...d, guardadas:cuantas(d.cartas), revisa:sobranFacs(d), par:d.faccion === 'Mixto' ? parDe(d) : null, cartas:completo(d), clase:factionClass(d.faccion || E), user:true}))];
/* El mazo completo que el administrador dejó elegido en este dispositivo */
function recuperaMazoAdmin(){ if (!esAdmin()) return; try { const id = localStorage.getItem(MAZO_ADMIN); if (id && mazosInvitado().some(m => m.id === id)) SAVE.sel = id; } catch (e) {} }
const activeDeck = () => allDecks().find(d => d.id === SAVE.sel) || MAZOS[0];
/* Cuentas anteriores (marcadas con 'legacy-base-v1' en redeemed_codes por supabase/migration_004.sql) conservan las cartas base de los Elfos como propias.
   Las cuentas nuevas y el invitado no: solo cuenta lo que hay en la colección (SAVE.inv). */
const LEGACY_TAG = 'legacy-base-v1';
const legacyBase = () => Array.isArray(SAVE.codes) && SAVE.codes.includes(LEGACY_TAG);
const copiesOf = id => { const c = byId(id); if (!c) return 0; const base = legacyBase() ? MAZOS.find(m => m.id === 'elfos') : null; return (base?.cartas.find(([x]) => x === id)?.[1] || 0) + (SAVE.inv[id] || 0); };
const usaMazo = id => { SAVE.sel = id; if (esAdmin()) try { id.startsWith('inv-') ? localStorage.setItem(MAZO_ADMIN, id) : localStorage.removeItem(MAZO_ADMIN); } catch (e) {} saveGame(); updateBal(); };
let delArm = null;
const DECK_IMG = Object.fromEntries(Object.entries({elf:'elfos',dark:'fuerzas_oscuras',dwarf:'enanos',numenor:'numenor',nazgul:'nueve',harfoot:'harfoots',mixed:'mixto'}).map(([k,v]) => [k, `${IMG_DIR}creamazo/mazo_${v}.webp`]));
function renderDecks(){
  const act = activeDeck().id;
  const fichas = allDecks().map(m => {
    const total = m.cartas.reduce((n, [, q]) => n + q, 0);
    const cartas = m.cartas.map(([id, q]) => ({c: byId(id), q}));
    const coste = (cartas.reduce((n, x) => n + x.c.coste * x.q, 0) / total).toFixed(1);
    const enUso = m.id === act;
    const foot = `<div class="dfoot"><button data-act="use" data-deck="${m.id}"${enUso ? ' class="on" aria-pressed="true"' : ''}>${enUso ? '&#10004; En uso' : 'Usar para jugar'}</button>${m.user ? `<button data-act="edit" data-deck="${m.id}"${m.guardadas < DECK_SIZE || m.revisa ? ' class="pide"' : ''}>${m.guardadas < DECK_SIZE || m.revisa ? 'Actualizar' : 'Editar'}</button><button data-act="del" data-deck="${m.id}">${delArm === m.id ? '¿Seguro? Borrar' : 'Borrar'}</button>` : ''}</div>`;
    const img = Marcos.img(m);
    return `<div class="deck dbox ${m.clase}${enUso ? ' use' : ''}">
      <button class="dimg" data-act="view" data-deck="${m.id}" aria-label="Ver las cartas de ${esc(m.nombre)}"><img draggable="false" ${img} alt=""></button><button type="button" class="mrB" data-act="marco" data-deck="${m.id}" aria-label="Cambiar la portada" title="Cambiar la portada"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2.500" width="16" height="19" rx="2"/><path d="M8 17.500V10a4 4 0 0 1 8 0v7.500z"/></svg></button>
      <h3>${esc(m.nombre)}</h3>
      <div class="sub"><span class="lock">${m.par && m.par.length ? nomPar(m.par) : m.user ? 'MAZO PROPIO' : '&#128274; INICIAL'}</span>${m.revisa ? '<span class="corto">Más de 2 facciones</span>' : m.user && m.guardadas < DECK_SIZE ? `<span class="corto">${m.guardadas} / ${DECK_SIZE} cartas</span>` : `<span>${total} cartas</span>`}<span>Coste medio ${coste}</span></div>
      ${foot}
    </div>`;
  });
  fichas.push(SAVE.decks.length < MAX_USER_DECKS
    ? `<div class="newdeck" role="button" tabindex="0" data-act="new"><b>+</b><span>Crear mazo nuevo</span><small>MÍN. ${MIN_DECK_SIZE} · MÁX. ${DECK_SIZE} CARTAS</small><small>${SAVE.decks.length}/${MAX_USER_DECKS} MAZOS CREADOS</small></div>`
    : `<div class="newdeck" aria-disabled="true"><b>✓</b><span>Límite de mazos alcanzado</span><small>${MAX_USER_DECKS}/${MAX_USER_DECKS} MAZOS CREADOS</small><small>Borra uno para crear otro</small></div>`);
  mazosPag.set(fichas);
}
const mazosPag = crearPaginas($('decklist'), {get min(){ return bajo() ? 190 : 176; }, get ratio(){ return bajo() ? .62 : 1.62; }, get max(){ return amplio() ? 288 : bajo() ? 225 : 262; }, gap:14}, x => x);
$('decklist').onclick = e => {
  const a = e.target.closest('[data-act]');
  if (a){
    const id = a.dataset.deck, k = a.dataset.act; if (k === 'marco'){ snd('click'); return Marcos.abre(id); }
    if (k === 'new') return openDeckPick();
    if (k === 'view'){ const m = allDecks().find(x => x.id === id); list = m.cartas.map(([cid]) => byId(cid)); return open(0); }
    if (k === 'edit') return openBuilder(id);
    if (k === 'use'){ usaMazo(id); return renderDecks(); }
    if (k === 'del'){
      if (delArm === id){ SAVE.decks = SAVE.decks.filter(d => d.id !== id); if (SAVE.sel === id) SAVE.sel = 'elfos'; saveGame(); delArm = null; updateBal(); return renderDecks(); }
      delArm = id; renderDecks(); setTimeout(() => { if (delArm === id){ delArm = null; renderDecks(); } }, 3000); return;
    }
  }
  const b = e.target.closest('.dcard');
  if (!b) return;
  const m = allDecks().find(x => x.id === b.dataset.deck);
  list = m.cartas.map(([id]) => byId(id));
  open(list.findIndex(c => c.id === +b.dataset.id));
};
/* Pulsar «Gran Ola · n» o el Puerto de Armenelos en el campo: vista ampliada de la carta */
function verCartaCampo(e){
  const t = e.target.closest && e.target.closest('[data-prev]'); if (!t) return;
  if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault(); e.stopPropagation();
  list = [byId(+t.dataset.prev)]; open(0);
}
document.addEventListener('click', verCartaCampo, true); document.addEventListener('keydown', verCartaCampo, true);
$('decklist').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.newdeck')){ e.preventDefault(); openDeckPick(); } };

/* Constructor de mazos */
let bd = null;
const bdTotal = () => Object.values(bd.q).reduce((n, x) => n + x, 0);
/* Cartas que caben en el mazo que se está haciendo: las de su facción y los premios de la Senda que ya tengas */
const cabeEn = (c, f, par) => noSale(c) && !copiesOf(c.id) ? false : c.bando === NT || c.bando === TM || (f === 'Mixto' ? !!c.pase || !par || par.includes(c.bando) : c.bando === f), cabe = c => cabeEn(c, bd.faccion, bd.par);
const nomPar = par => par.map(f => `<span>${esc(nomBando(f))}</span>`).join(' + ');
/* Filtro de arriba: una facción, las neutrales o los premios (Senda y pase) */
const enFiltro = c => !bd.fil || (bd.fil === TM ? noSale(c) : c.bando === bd.fil);
/* En el constructor salen primero las de la facción, después los premios de la Senda y al final las neutrales */
const ordenCaja = (x, y) => (x.bando === NT) - (y.bando === NT) || noSale(x) - noSale(y) || (bd && bd.par ? bd.par.indexOf(x.bando) - bd.par.indexOf(y.bando) : 0) || x.id - y.id;
const bdBoxTotal = () => CARDS
  .filter(cabe)
  .reduce((n, c) => n + copiesOf(c.id), 0);
function openDeckPick(){
  if (SAVE.decks.length >= MAX_USER_DECKS){ alert(`Ya has creado ${MAX_USER_DECKS} mazos. Borra uno para crear otro.`); return; }
  show('deckPick'); window.scrollTo(0, 0);
}
function openBuilder(id, fac, par){
  if (!id && SAVE.decks.length >= MAX_USER_DECKS){
    alert(`Ya has creado ${MAX_USER_DECKS} mazos. Borra uno para crear otro.`);
    return;
  }
  const d = id ? SAVE.decks.find(x => x.id === id) : null;
  if ((d ? d.faccion : fac) === 'Mixto' && !par){ par = d ? parDe(d) : []; if (par.length < 2) return Mixtos.elige(par, p => openBuilder(id, fac, p)); }
  bd = {id: d ? d.id : null, q: {}, faccion: d ? (d.faccion || E) : (fac || E), par: par || null};
  if (d) d.cartas.forEach(([cid, n]) => { bd.q[cid] = cid === 87 ? Math.min(n, maxCopiesFor(87)) : n; });
  const fuera = bd.par ? quitaDeFuera() : 0;
  $('bdName').value = d ? d.nombre : '';
  $('bdFaction').value = bd.faccion;
  bdFacciones();
  $('bdTitle').textContent = d ? 'Editar mazo' : 'Crear mazo';
  bd.por = d ? Marcos.de({id:d.id, clase:factionClass(bd.faccion)}) : Marcos.suya(factionClass(bd.faccion)); bdPortada();
  bd.fil = ''; renderBuilderPool();
  updateBd(); show('builder'); window.scrollTo(0, 0);
  if (fuera) $('bdMsg').textContent = `Los mazos mixtos ahora son de dos facciones. Cartas quitadas de las demás: ${fuera}. Completa el mazo y guárdalo.`;
}
function quitaDeFuera(){ let n = 0; Object.keys(bd.q).forEach(id => { const c = byId(+id); if (!sinFaccion(c) && !bd.par.includes(c.bando)){ n += bd.q[id]; delete bd.q[id]; } }); return n; }
const bdFacciones = () => { const t = $('bdFacTag'); t.classList.toggle('par', !!bd.par); t.innerHTML = bd.par ? `<button type="button" id="bdPar" title="Cambiar las facciones">${nomPar(bd.par)}<i>Cambiar</i></button>` : esc(nomBando(bd.faccion)); };
$('bdFacTag').onclick = e => { if (!bd || !bd.par || !e.target.closest('#bdPar')) return; snd('click'); Mixtos.elige(bd.par, p => { if (!bd) return; bd.par = p; const n = quitaDeFuera(); bd.fil = ''; bdFacciones(); renderBuilderPool(); updateBd(); if (n) $('bdMsg').textContent = `Cartas quitadas de otras facciones: ${n}`; }, bd.q); };
/* Portada del mazo que se está haciendo: se elige aquí y se guarda con el mazo */
const bdPortada = () => { $('bdPor').innerHTML = `<img draggable="false" ${Marcos.pinta(bd.por)} alt=""><span>Cambiar la portada</span>`; };
$('bdPor').onclick = () => { if (!bd) return; snd('click'); Marcos.elige(bd.por, p => { if (bd){ bd.por = p; bdPortada(); } }); };
function renderBuilderPool(){
  const pool = CARDS.filter(cabe).sort(ordenCaja);
  const F = ['', ...(bd.par || [bd.faccion]), NT, ...(pool.some(noSale) ? [TM] : [])];
  $('bdFil').innerHTML = F.map(f => `<button type="button" data-f="${f}"${(bd.fil || '') === f ? ' class="on"' : ''}>${f === TM ? 'Premios' : nomBando(f) || 'Todas'}</button>`).join('');
  bdPag.set(pool.filter(enFiltro), true);
}
const bdPag = crearPaginas($('bdPool'), {get min(){ return bajo() ? 68 : amplio() ? 128 : 98; }, max:190, get extra(){ return bajo() ? 30 : 38; }, get gap(){ return bajo() ? 7 : 14; }}, c => {
  const ok = copiesOf(c.id) > 0, note = ok ? `Tienes ${copiesOf(c.id)} · máx. ${maxCopiesFor(c.id)}` : 'No la tienes';
  return `<div class="bdc${ok ? '' : ' off'}" data-id="${c.id}" title="${note}"><button class="bdv" data-act="view" aria-label="Ver ${esc(c.nombre)}">${cardHTML(c)}</button><div class="bdctl"><button data-act="rem" aria-label="Quitar ${esc(c.nombre)}">&minus;</button><span class="bdn"></span><button data-act="add" aria-label="Añadir ${esc(c.nombre)}">+</button></div></div>`;
}, () => bd && updateBd());
$('bdFil').onclick = e => { const b = e.target.closest('[data-f]'); if (b && bd){ bd.fil = b.dataset.f; renderBuilderPool(); } };
function updateBd(){
  const t = bdTotal();
  $('bdCount').textContent = `${t} / ${DECK_SIZE} cartas`; $('bdCount').classList.toggle('ok', t >= MIN_DECK_SIZE);
  $('bdBoxCount').textContent = `En la caja · ${nomBando(bd.faccion)}: ${bdBoxTotal()} cartas`;
  document.querySelectorAll('#bdPool .bdc').forEach(el => {
    const id = +el.dataset.id, q = bd.q[id] || 0, cp = Math.min(copiesOf(id), maxCopiesFor(id)), ok = cp > 0;
    el.querySelector('.bdn').textContent = ok ? `${q}/${cp}` : '–';
    el.querySelector('[data-act="rem"]').disabled = !ok || q === 0;
    el.querySelector('[data-act="add"]').disabled = !ok || q >= cp || t >= DECK_SIZE;
    el.classList.toggle('has', q > 0);
  });
$('bdSum').innerHTML = Object.keys(bd.q).map(Number).sort((x, y) => byId(x).coste - byId(y).coste || x - y).map(id => `<span><b>${bd.q[id]}</b><i>${esc(byId(id).nombre)}</i><small>${byId(id).coste}</small></span>`).join('');
  $('bdSave').disabled = t < MIN_DECK_SIZE || !$('bdName').value.trim();
  $('bdMsg').textContent = t < MIN_DECK_SIZE ? `Necesitas al menos ${MIN_DECK_SIZE} cartas para guardarlo. Te faltan ${MIN_DECK_SIZE - t}.` : !$('bdName').value.trim() ? 'Escribe un nombre para el mazo.' : `Mazo válido · ${t} cartas · ${bd.faccion === 'Mixto' ? 'multifacción' : nomBando(bd.faccion)}. ¡Ya puedes guardarlo!`;
  pintarCurva();
}
$('bdPool').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled || !bd) return;
  const id = +b.closest('.bdc').dataset.id;
  if (b.dataset.act === 'view'){ list = CARDS.filter(c => cabe(c) && enFiltro(c)).sort(ordenCaja); return open(list.findIndex(c => c.id === id)); }
  if (b.dataset.act === 'add' && (bd.q[id] || 0) >= Math.min(copiesOf(id), maxCopiesFor(id))) return;
  bd.q[id] = (bd.q[id] || 0) + (b.dataset.act === 'add' ? 1 : -1);
  if (!bd.q[id]) delete bd.q[id];
  updateBd();
};
$('bdFaction').onchange = () => { if (!bd) return; bd.faccion = $('bdFaction').value; bd.par = null; if (bd.faccion !== 'Mixto') Object.keys(bd.q).forEach(id => { if (![bd.faccion, TM, NT].includes(byId(+id)?.bando)) delete bd.q[id]; }); bd.fil = ''; renderBuilderPool(); updateBd(); };
$('bdName').oninput = () => { if (bd) updateBd(); };
$('bdSave').onclick = () => {
  if (!bd || (!bd.id && SAVE.decks.length >= MAX_USER_DECKS) || bdTotal() < MIN_DECK_SIZE || bdTotal() > DECK_SIZE || !$('bdName').value.trim()) return;
  if (Object.entries(bd.q).some(([id, q]) => q > Math.min(copiesOf(+id), maxCopiesFor(+id)))) return;
  if (bd.par && facsDe(Object.entries(bd.q).map(([id, q]) => [+id, q])).some(f => !bd.par.includes(f))) return;
  const nombre = $('bdName').value.trim();
  const cartas = Object.keys(bd.q).map(Number).sort((x, y) => x - y).map(id => [id, bd.q[id]]);
  const d = bd.id && SAVE.decks.find(x => x.id === bd.id);
  const id = d ? d.id : (window.GameBridge && GameBridge.newDeckId()) || 'u' + Date.now();
  if (d){ d.nombre = nombre; d.cartas = cartas; d.faccion = bd.faccion; } else SAVE.decks.push({id, nombre, cartas, faccion:bd.faccion}); Marcos.pon({id, clase:factionClass(bd.faccion)}, bd.por); guardaPar(id, bd.par); suceso('mazo');   /* [SUPABASE-HOOK 4] uuid cuando hay cuenta */
  saveGame(); bd = null; updateBal(); show('decks'); renderDecks();
};
$('dpBack').onclick = () => { show('decks'); renderDecks(); };
$('dpGrid').onclick = e => { const b = e.target.closest('.dpbox'); if (b){ if (b.dataset.faction === 'Mixto') snd('click'); openBuilder(null, b.dataset.faction); } };
$('bdBack').onclick = () => { bd = null; show('decks'); renderDecks(); };
