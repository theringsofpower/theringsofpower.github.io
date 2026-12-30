/* ---------- Partida rápida: Elfos (tú) vs Fuerzas Oscuras (IA) ----------
   Reglas: líder 20 VID · maná = nº de turno · robas 1 por turno (mazo vacío = fatiga)
   · máx. 6 unidades · una unidad no ataca el turno que entra salvo [Embestir] · [Guardia] obliga
   · [Entrada] se resuelve al jugar · las mejoras se juegan sobre una unidad aliada. */
const MAXB = 6;
const ORCO = {id:'orco', nombre:'Orco de Mordor', bando:'Fuerzas Oscuras', tipo:'Unidad', rareza:'Común', coste:0, atk:2, vid:2, tags:[], detalle:'Invocado por Adar o Sauron.'};
const ORCO_ADAR = {...ORCO, tags:['GUARDIA'], detalle:'[Guardia]'};   // los que trae Adar protegen
const DWARF_TOKEN = {id:'dwarf-token', nombre:'Guerrera enana', bando:D, tipo:'Unidad', rareza:'Común', coste:0, atk:1, vid:1, tags:[], detalle:'Invocada por Guerreras enanas.'};
// Mazos de la IA, de 30 cartas y con tres neutrales cada uno (son también los mazos completos del invitado y del administrador)
const IA_ELFOS = [[1,3],[4,3],[5,2],[6,2],[7,2],[8,3],[9,2],[10,3],[11,3],[12,2],[13,2],[113,1],[116,1],[118,1]];
const IA_OSCURO = [[14,3],[15,3],[16,3],[17,3],[18,2],[19,3],[20,3],[21,1],[22,1],[23,2],[24,1],[25,1],[26,1],[119,1],[126,1],[128,1]];
const IA_NUMENOR = [[40,1],[41,1],[42,1],[43,3],[44,3],[45,1],[46,3],[47,3],[48,1],[49,2],[50,1],[51,2],[52,1],[53,1],[54,3],[116,1],[118,1],[129,1]];
const IA_NAZGUL = [[55,3],[56,2],[57,2],[58,2],[59,2],[60,2],[61,2],[62,1],[63,1],[64,1],[65,1],[66,1],[67,1],[68,1],[69,1],[70,1],[72,1],[74,1],[76,1],[115,1],[122,1],[128,1]];
const IA_HARFOOT = [[80,1],[81,2],[82,2],[83,1],[84,3],[85,1],[86,2],[87,1],[89,1],[90,1],[91,1],[95,2],[97,1],[98,1],[101,2],[102,1],[103,1],[104,1],[106,1],[108,1],[118,1],[123,1],[125,1]];
const IA_ENANOS = [[27,3],[28,2],[29,2],[30,3],[31,2],[32,2],[33,2],[34,2],[35,2],[36,3],[37,1],[38,2],[39,1],[125,1],[127,1],[130,1]];
/* Los sonidos nunca deben romper la partida: si el sonido falla o js/sound.js es una versión antigua, el juego sigue igual. */
/* Agua de La Gran Ola (js/ola-water.js): si el archivo no está, no pasa nada. */
function ow(f, a){ try { const W = window.OlaWater; if (!W) return; if (!W.mounted) W.mount($('gameLayer')); W[f](a); } catch (e) {} }
const OLA_NIVEL = [0, .74, .46, .2, .14, .10];   // nivel del agua según los turnos que faltan (1…5)
function snd(k){ try { window.GameSound && GameSound.play && GameSound.play(k); } catch (e) {} }
const OLA_TURNOS = 3;   // cuenta atrás de La Gran Ola (también en el texto de la carta 53)
const MARINERO = {id:'marinero', nombre:'Marinero', bando:N, tipo:'Unidad', rareza:'Común', coste:0, atk:2, vid:2, tags:[], detalle:'Invocado por la Galera Númenóreana o la Gran Expedición.'};
let G = null, sel = null, pend = null, note = '', gid = 0, uid = 0, lpDone = false, selectedOpponent = 'sauron';
const rnd = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const has = (u, t) => t === 'ESPECTRO' ? !!u.esp : t === 'ESCONDIDA' ? !!u.esc : t === 'GUARDIA' && u.sinG ? false : u.c.tags.includes(t) || (t === 'GUARDIA' && !!u.shield) || habilidadNaz(u, t); // u.shield = escudo-guardián concedido por un efecto
const foe = k => k === 'p' ? 'e' : 'p';
const maxhp = (u, s) => u.vid
  + (u.c.id === 4 ? s.board.filter(x => x !== u && x.c.bando === E).length : 0)
  + (u.c.id === 30 ? s.board.filter(x => x !== u && x.c.bando === D).length : 0)
  + ((u.c.bando === D && s.board.some(x => x.c.id === 37 && x !== u)) ? 1 : 0)
  + (u.c.id === 8 && s.board.some(x => x.c.id === 12) ? 1 : 0)
  + (SHIPS.has(u.c.id) && s.board.some(x => x.c.id === 40) ? 1 : 0)   // Míriel: tus barcos tienen +0/+1
  + bonDef(u, s);
const hp = (u, s) => u.ola ? 0 : maxhp(u, s) - (u.c.id === 89 ? 0 : u.dmg);   // a Tom Bombadil nada le hace daño (salvo La Gran Ola: u.ola = se la lleva el mar)
const ORCOS = new Set([17,18,19,'orco']), orc = x => ORCOS.has(x.c.id);
/* Sinergias: lo que el texto de la carta llama "DEF" es VIDA (bonDef); solo las "+X/+Y" suman también ataque (bon). */
const bonDef = (u, s) => {
  const o = s === G.p ? G.e : G.p, id = u.c.id;
  if (id === 15) return s.board.some(x => x !== u && x.c.bando === O) ? 1 : 0; // Waldreg
  if (id === 17) return s.board.some(x => x !== u && x.c.bando === O) ? 2 : 0; // Glug: aliado oscuro / Adar
  if (id === 18) return [...G.p.board, ...G.e.board].some(x => x !== u && (orc(x) || x.dmg > 0)) ? 2 : 0; // Marnukh
  if (id === 19) return s.board.filter(orc).length >= 3 ? 1 : 0;
  if (id === 23) return o.board.some(x => x.dmg > 0) ? 1 : 0; // Khamul
  if (id === 28) return s.board.filter(x => x !== u && x.c.bando === D).length;
  if (id === 32) return s.board.some(x => x !== u && x.c.bando === D) ? 1 : 0;
  if (id === 33) return s.board.some(x => x !== u && x.c.bando === D && x.dmg > 0) ? 2 : 0;
  if (id === 67) return enmascarado(u) ? 2 : 0; // El Enmascarado
  return 0;
};
const bon = (u, s) => {
  const id = u.c.id;
  if (id === 8 && s.board.some(x => x.c.id === 12)) return 1;
  if (id === 32) return s.board.some(x => x !== u && x.c.bando === D) ? 1 : 0;
  if (id === 46) return s.board.some(x => SHIPS.has(x.c.id)) ? 1 : 0;   // Guardia Númenóreana
  if (id === 67) return enmascarado(u) ? 2 : 0;
  return 0;
};
const curAtk = (u, s) => Math.max(0, u.atk + bon(u, s) + (u.tmp || 0));
/* Coste real: los barcos cuestan 1 menos con Pharazôn en juego y 1 menos con el Puerto de Armenelos activo. */
const costOf = (s, c) => !SHIPS.has(c.id) ? Math.max(0, c.coste + (c.extra || 0) - (isSpell(c) && sombrero(s) ? 1 : 0))
  : Math.max(0, c.coste + (c.extra || 0) - (s.board.some(x => x.c.id === 41) ? 1 : 0) - ((s.lugares || []).some(x => x.id === 48) ? 1 : 0));
const isSpell = c => c.tipo === 'Hechizo' || c.tipo === 'Cataclismo';
const canPlay = (s, c) => costOf(s, c) <= s.mana && !(c.lockedUntil && c.lockedUntil >= G.tn) && (
  OBJETIVO[c.id] ? hayObj(s, c)
  : puedeH(s, c) !== null ? puedeH(s, c)
  : c.id === 77 ? (s === G.p ? G.e : G.p).hand.length > 0
  : c.tipo === 'Equipamiento' ? s.board.some(u => !u.mej.includes(50))
  : c.tipo === 'Lugar' ? true
  : c.id === 49 ? s.deck.length > 0
  : c.id === 51 ? s.board.length > 0
  : c.id === 52 ? s.board.length < MAXB
  : isSpell(c) ? true
  : c.tipo === 'Mejora' ? s.board.length > 0
  : (s.board.length < MAXB && (c.id !== 24 || s.board.length <= 2)));
/* La carta de la mano tal como está ahora: coste real y, en los hechizos de daño, el daño real (_p = lo que suman Gandalf y el Bastón) */
const HECHIZOS_DANO = new Set([101, 103, 104, 106, 130]);
const costView = (s, c) => { const k = costOf(s, c), p = HECHIZOS_DANO.has(c.id) ? poderHechizo(s) : 0; return k === c.coste && !p ? c : {...c, ...(k !== c.coste && {coste:k, _c:k < c.coste ? 'buf' : 'hurt'}), ...(p && {_p:p})}; };
const lg = t => G.log.unshift(t);
/* Cementerio: el número de cada carta que sale de la partida. Las fichas invocadas (sin número) no entran. */
const alCem = (s, ...ids) => { s.cem = s.cem || []; ids.forEach(id => { if (typeof id === 'number') s.cem.push(id); }); };
/* Lo que está programado espera mientras el menú de pausa está abierto (el rival no juega a tus espaldas). */
let enPausa = false;
const later = (f, ms = 700) => { const id = gid, run = () => { if (id !== gid) return; if (enPausa) setTimeout(run, 150); else f(); }; setTimeout(run, ms); };

/* Avisos del motor: los módulos de la expansión (senda, gestas, poderes, resumen) escuchan aquí sin tocar las reglas. */
const oyentes = [];
const suceso = (tipo, d) => oyentes.forEach(f => { try { f(tipo, d || {}); } catch (e) { console.error('[' + tipo + ']', e); } });

function newGame(opponent = selectedOpponent){
  $('magePick').classList.remove('show');
  selectedOpponent = opponent;
  // El escenario sigue la facción del mazo activo: Elfos o Fuerzas Oscuras.
  const arenaFaction = opponent === 'pharazon' ? 'numenor' : opponent === 'durin' ? 'dwarf' : opponent === 'sauron' ? 'dark' : opponent === 'brujo' ? 'nazgul' : opponent === 'extrano' ? 'harfoot' : activeDeck().clase;
  $('game').classList.toggle('dark-zone', arenaFaction === 'dark'); $('game').classList.toggle('dwarf-zone', arenaFaction === 'dwarf'); $('game').classList.toggle('numenor-zone', arenaFaction === 'numenor'); $('game').classList.toggle('nazgul-zone', arenaFaction === 'nazgul'); $('game').classList.toggle('harfoot-zone', arenaFaction === 'harfoot');
  gid++; sel = pend = null; note = ''; ow('reset');
  const side = (m, n) => ({n, hp:20, f:0, max:0, mana:0, board:[], hand:[], lugares:[], olas:[], cem:[],
    deck: mezcla(m.cartas.flatMap(([id, q]) => Array(q).fill(byId(id))))});
  const esNumenor = opponent === 'pharazon';
  const esGaladriel = opponent === 'galadriel';
  const esDurin = opponent === 'durin';
  const mazoIA = esNumenor ? IA_NUMENOR : esGaladriel ? IA_ELFOS : esDurin ? IA_ENANOS : opponent === 'brujo' ? IA_NAZGUL : opponent === 'extrano' ? IA_HARFOOT : IA_OSCURO;
  const rival = esNumenor ? 'Ar-Pharazôn' : esGaladriel ? 'Galadriel' : esDurin ? 'Durin IV' : opponent === 'brujo' ? 'Nazganol' : opponent === 'extrano' ? 'El Extraño' : 'Sauron';
  G = {p:side(activeDeck(), hero().n + ' (Tú)'), e:side({cartas:mazoIA}, rival + ' (IA)'), turn:'p', over:null, log:[], mull:true};
  suceso('prepara', {opponent});
  for (let i = 0; i < 3; i++){ drawC(G.p); drawC(G.e); }
  if (G.sabia) Estratega.mano();
  startTurn('p'); ui(); openMull();
}
function openMull(){
  $('mull').classList.add('show');
  setTimeout(() => $('gH').scrollIntoView({block:'end', behavior:'smooth'}), 50);
}
function closeMull(){ $('mull').classList.remove('show'); G.mull = false; lg('Te quedas con tu mano inicial'); ui(); }
$('mKeep').onclick = () => { if (G && G.mull) closeMull(); };
$('mSwap').onclick = () => {
  if (!G || !G.mull) return;
  const p = G.p, n = p.hand.length;
  p.deck = mezcla([...p.deck, ...p.hand]); p.hand = [];
  for (let i = 0; i < n; i++) p.hand.push(p.deck.pop());
  G.mull = false; $('mull').classList.remove('show'); lg('Cambias toda tu mano inicial'); ui();
};
function drawC(s){
  if (!s.deck.length){ s.f++; s.hp -= s.f; lg(`${s.n}: sin cartas, ${s.f} de daño`); return; }
  s.hand.push(s.deck.pop());
}
function startTurn(k){
  const s = G[k]; G.turn = k; G.aiSkip = null; G.tn = (G.tn || 0) + 1; s.max = Math.min(10, s.max + 1); s.mana = s.max;
  s.board.forEach(u => { u.rdy = !(u.lockedUntil && u.lockedUntil >= G.tn) && u.c.id !== 89; u.emb = false; }); drawC(s); lg(`— Turno de ${s.n} —`);
  inicioH(k); inicioNT(k);
  // Lugares (Puerto de Armenelos): duran 4 turnos de su dueño
  if (s.lugares && s.lugares.length){
    gundabad(s);
    s.lugares.forEach(x => x.n--);
    s.lugares.filter(x => x.n <= 0).forEach(x => { lg(`${x.nombre} de ${s.n} desaparece`); alCem(s, x.id); });
    s.lugares = s.lugares.filter(x => x.n > 0);
  }
  // La Gran Ola: cuenta atrás de su dueño (OLA_TURNOS); al llegar a 0 destruye todas las unidades.
  if (s.olas && s.olas.length){
    s.olas.forEach(o => o.n--);
    const hechas = s.olas.filter(o => o.n <= 0); s.olas = s.olas.filter(o => o.n > 0);
    hechas.forEach(() => {
      const f = G[foe(k)]; alCem(s, 53);
      suceso('ola', {k}); showPlayed(byId(53)); snd('waveHit'); ow('hit');
      lg(`¡La Gran Ola de ${s.n} arrasa el campo! Todos los barcos resisten con 1 VIDA`);
      // Destruye TODAS las unidades del campo; con la Sinergia, todos los barcos (aliados y enemigos) sobreviven con 1 de vida.
      [s, f].forEach(side => side.board.forEach(u => { if (!SHIPS.has(u.c.id)){ const v = hp(u, side); u.dmg = maxhp(u, side); u.ola = !u.esp; fx(u, '-' + v, 'dmg'); } }));   // quien aún tiene Espectro muere y vuelve como fantasma; cada unidad muestra la vida que pierde
      check(true);   // caen primero todas las unidades que no son barcos (y su efecto de apoyo, p. ej. el +0/+1 de Míriel)…
      [s, f].forEach(side => side.board.forEach(u => { if (SHIPS.has(u.c.id)){ const v = hp(u, side) - 1; u.dmg = maxhp(u, side) - 1; if (v > 0) fx(u, '-' + v, 'dmg'); } }));   // …y los barcos se quedan con 1 VIDA
    });
    if (s.olas.length) lg(`La Gran Ola de ${s.n}: faltan ${s.olas.map(o => o.n).join(', ')} turno(s)`);
  }
  suceso('turno', {k});
  check();
}
/* Retira a los caídos. Si al caer uno otra unidad pierde su apoyo y se queda a 0, cae también: se repite hasta que no quede nadie a 0.
   unaVez = solo la primera tanda (lo usa La Gran Ola para poner los barcos a 1 VIDA antes de seguir comprobando). */
function check(unaVez){
  while (caidos() && !unaVez);
  G.over = G.over || (G.p.hp <= 0 && G.e.hp <= 0 ? 'draw' : G.p.hp <= 0 ? 'e' : G.e.hp <= 0 ? 'p' : null);
}
function caidos(){
  let n = 0;
  for (const k of ['p','e']) {
    G[k].board.forEach(u => { if (u.c.id === 89) u.dmg = 0; });
    const s = G[k], dead = s.board.filter(u => hp(u, s) <= 0);
    n += dead.length;
    if (dead.length){ const vuelta = new Map(dead.filter(u => u.esp).map(u => [u, vuelve(s, u, k)])); s.board = s.board.flatMap(u => vuelta.has(u) ? [vuelta.get(u)] : dead.includes(u) ? [] : [u]); }
    for (const u of dead) {
      if (u.esp) continue;   // Espectro: ya ha vuelto a su sitio
      lg(`${u.c.nombre} (${s.n}) muere`); snd('death'); suceso('muere', {k, u});
      sueltaMejoras(s, u); alCem(s, u.c.id === 12 && !u.c._galadrielReturned ? null : u.c.id === 'gandalf' ? 87 : u.c.id);   // Galadriel, la primera vez, vuelve a la mano; Gandalf descansa como El Extraño (87)
      muereNT(k, u); muereNaz(k, u);
      if (u.c.id === 12 && !u.c._galadrielReturned) {
        s.hand.push({...u.c, extra:undefined, _galadrielReturned:true});
        lg('Último aliento de Galadriel: vuelve a la mano (una vez por partida)');
      }
      if (SHIPS.has(u.c.id)) s.board.filter(x => x.c.id === 42).forEach(x => { x.atk += 2; fx(x, '+2 ATQ', 'buf'); lg(`Isildur se enfurece por la caída de ${u.c.nombre}: +2 ATQ permanente`); });
      if (u.c.id === 39) {
        drawC(s);
        s.board.filter(x => x.c.bando === D).forEach(x => { x.vid++; lg(`Thráin fortalece a ${x.c.nombre}: +0/+1`); });
      }
      if (u.c.id === 26 && !u.ola && s.board.length < MAXB) {
        s.board.push({c:ORCO, atk:2, vid:2, dmg:0, rdy:false, mej:[], id:++uid, nw:true});
        lg('Último aliento de Sauron: invoca un Orco de Mordor 2/2'); snd('summon');
      }
    }
  }
  return n;
}
function golpeA(k, d, t){
  const o = G[foe(k)];
  if (t === 'L'){ o.hp -= d; fx(foe(k), '-' + d, 'dmg'); lg(`[Entrada] ${d} de daño al líder de ${o.n}`); }
  else { t.dmg += d; fx(t, '-' + d, 'dmg'); lg(`[Entrada] ${d} de daño a ${t.c.nombre}`); }
  check();
}
/* Daño de [Entrada] solo a unidades (la IA); soloBarcos: si hay barcos enemigos, solo ellos. */
function golpeU(k, d, preferirBarcos){
  const o = G[foe(k)];
  let pool = visibles(o);
  if (preferirBarcos && pool.some(x => SHIPS.has(x.c.id))) pool = pool.filter(x => SHIPS.has(x.c.id));
  const t = pool.slice().sort((a, b) => hp(a, o) - hp(b, o) || b.atk - a.atk)[0];
  if (!t){ lg('[Entrada] no hay unidades enemigas a las que dañar'); return; }
  golpeA(k, d, t);
}
function golpe(k, d){
  const o = G[foe(k)];
  // La IA prioriza siempre una unidad enemiga; no golpea al líder
  // simplemente porque el daño de Entrada no sea suficiente para matarla.
  const t = visibles(o).sort((a, b) => hp(a, o) - hp(b, o) || b.atk - a.atk)[0];
  if (t){ t.dmg += d; fx(t, '-' + d, 'dmg'); lg(`[Entrada] ${d} de daño a ${t.c.nombre}`); }
  else { o.hp -= d; fx(foe(k), '-' + d, 'dmg'); lg(`[Entrada] ${d} de daño al líder de ${o.n}`); }
  check();
}
function play(k, i, tgt){
  const s = G[k], c = s.hand[i];
  if (!c || !canPlay(s, c)) return false;
  const cost = costOf(s, c), uid0 = uid;
  if (c.tipo === 'Equipamiento' && (!tgt || !s.board.includes(tgt) || tgt.mej.includes(50))) return false;
  if (c.id === 51 && (!tgt || !s.board.includes(tgt))) return false;
  if (OBJETIVO[c.id] && !valeObj(s, c, tgt)) return false;
  if (c.tipo === 'Lugar'){
    s.mana -= cost; s.hand.splice(i, 1); window.GameSound && GameSound.card(k, 'Hechizo');
    const ya = s.lugares.find(x => x.id === c.id);   // si ya hay uno activo, se renueva la duración (no se acumulan)
    const dura = LUGAR_TURNOS[c.id];
    if (ya){ ya.n = dura; alCem(s, c.id); } else s.lugares.push({...c, n:dura});
    lg(c.id === 79 ? `${s.n} activa ${c.nombre}: durante 3 turnos recupera al último Nazgûl caído` : c.bando === H || c.bando === NT ? `${s.n} llega a ${c.nombre}: durante 3 turnos` : `${s.n} activa ${c.nombre}: sus barcos cuestan 1 menos durante 4 turnos`);
  } else if (isSpell(c)){
    s.mana -= cost; s.hand.splice(i, 1); window.GameSound && GameSound.card(k, c.tipo, c.rareza); /* [SOUND-HOOK 3] */
    if (c.id !== 53) alCem(s, c.id);   // La Gran Ola va al cementerio cuando rompe
    hechizoNaz(k, c, tgt); hechizoH(k, c, tgt); efectoPremio(k, c); hechizoNT(k, c, tgt); cartaPase(k, c, null, tgt);
    if (c.id === 3) {
      let healed = 0;
      s.board.filter(x => x.c.bando === E && x.dmg > 0).forEach(x => { x.dmg -= 1; healed++; fx(x, '+1', 'buf'); });
      const handBefore = s.hand.length; drawC(s);
      const drawn = s.hand.length > handBefore ? 1 : 0;
      lg(`El Gran Árbol de Lindon: cura 1 VIDA a ${healed} aliado(s) Elfo y ${drawn ? 'roba 1 carta' : 'no quedan cartas para robar'}.`);
    }
    if (c.id === 49) {   // Palantír: ver 3, quedarse con 1, las otras 2 al fondo
      const top = s.deck.splice(-Math.min(3, s.deck.length)).reverse();   // top[0] = carta de arriba
      if (k === 'p'){ G.pendP = top; renderPalantir(); }
      else { const best = top.slice().sort((a, b) => b.coste - a.coste)[0]; palantirPick(k, top, top.indexOf(best)); }
    }
    if (c.id === 51) {
      const h = SHIPS.has(tgt.c.id) ? 5 : 3, real = Math.min(h, tgt.dmg);
      tgt.dmg -= real; fx(tgt, '+' + h, 'buf'); lg(`Favor de Eärendil: cura ${h} VIDA a ${tgt.c.nombre}`);
    }
    if (c.id === 52) {
      const n = s.board.some(x => SHIPS.has(x.c.id)) ? 4 : 3; let m = 0;
      while (m < n && s.board.length < MAXB){ s.board.push({c:MARINERO, atk:2, vid:2, dmg:0, rdy:false, mej:[], id:++uid, nw:true}); m++; }
      lg(`Gran Expedición: invoca ${m} Marinero(s) 2/2`); snd('summon');
    }
    if (c.id === 53) { s.olas.push({n:OLA_TURNOS}); lg(`${s.n} desata La Gran Ola: llegará en ${OLA_TURNOS} turnos`); }
  } else if (c.tipo === 'Mejora' || c.tipo === 'Equipamiento'){
    if (!tgt) return false;
    if ((c.id === 2 || c.id === 6) && tgt.c.bando !== E) return false;
    let a = 0, v = 1;
    if (c.id === 2) { // Tres Anillos: +2/+2 en portadores clave; +0/+1 para otros Elfos
      const clave = [12,13,9].includes(tgt.c.id);
      a = clave ? 2 : 0; v = clave ? 2 : 1;
    } else if (c.id === 6) { // Daga: Galadriel +2/+1; otros Elfos +0/+1
      a = tgt.c.id === 12 ? 2 : 0; v = 1;
    } else if (c.id === 20) { a = 1; v = 1; }
    else if (c.id === 50) { a = tgt.c.id === 42 ? 4 : 2; v = a / 2; }   // Narsil: el doble en manos de Isildur
    else if (c.id === MARTILLO) a = v = 1 + tgt.mej.length;
    else if (NAZ_MEJ[c.id]) [a, v] = NAZ_MEJ[c.id];
    tgt.atk += a; tgt.vid += v; tgt.mej.push(c.id); if (c.id === 71 && tgt.ya !== G.tn && !(tgt.lockedUntil >= G.tn) && !tgt.rdy) tgt.rdy = tgt.emb = true; fx(tgt, `+${a}/+${v}`, 'buf');
    s.mana -= cost; s.hand.splice(i, 1); window.GameSound && GameSound.card(k, c.tipo, c.rareza); /* [SOUND-HOOK 3] */
    lg(`${s.n} juega ${c.nombre} sobre ${tgt.c.nombre}`);
  } else {
    if (s.board.length >= MAXB) return false;
    s.mana -= cost; s.hand.splice(i, 1); window.GameSound && GameSound.card(k, c.tipo, c.rareza); /* [SOUND-HOOK 3] */
    const embiste = c.tags.includes('EMBESTIR');
    const u = {c, atk:+c.atk+(c.bonusAtk||0), vid:+c.vid+(c.bonusVid||0), dmg:0, rdy:!!embiste, emb:!!embiste, mej:[], id:++uid, nw:true, esp:c.tags.includes('ESPECTRO'), esc:c.tags.includes('ESCONDIDA')};
    s.board.push(u); lg(`${s.n} juega ${c.nombre}`); entradaNaz(k, c, u); entradaH(k, c, u); efectoPremio(k, c, u); entradaNT(k, c); cartaPase(k, c, u);
    if (c.id === 8) { s.board.filter(x => x !== u && x.c.bando === E).forEach(ally => { ally.atk++; ally.vid++; fx(ally, '+1/+1', 'buf'); }); lg('Celeborn fortalece a los demás Elfos: +1/+1'); }
    if (c.id === 9) { const handBefore = s.hand.length; drawC(s); drawC(s); const drawn = s.hand.length - handBefore; if (drawn) lg(`Círdan: robas ${drawn} cartas`); }
    if (c.id === 1) {
      const guardsInField = s.board.filter(x => x !== u && x.c.bando === E && has(x, 'GUARDIA'));
      guardsInField.forEach(guard => { guard.atk += 2; fx(guard, '+2/0', 'buf'); });
      if (guardsInField.length) lg(`Mirdania fortalece a ${guardsInField.length} Guardia(s) aliado(s): +2 ATQ`);
    }
    if (c.id === 10) {
      const mirdania = s.board.find(x => x.c.id === 1);
      if (mirdania) { u.atk += 2; u.vid += 2; fx(u, '+2/+2', 'buf'); lg('Sinergia de Celebrimbor: obtiene +2/+2 gracias a Mirdania'); }
    }
    if (c.id === 12) { s.board.filter(x => x !== u && x.c.bando === E).forEach(x => { x.atk++; x.vid++; fx(x, '+1/+1', 'buf'); }); lg('Galadriel inspira a los demás Elfos: +1/+1'); }
    if (c.id === 14 || c.id === 16) { if (k === 'p'){ G.pendG = 1; G.pendSrc = u; } else golpe(k, 1); }
    if (c.id === 21) { if (k === 'p'){ G.pendG = 2; G.pendSrc = u; } else golpe(k, 2); }
    if (c.id === 24) {
      let n = 0; while (n < 2 && s.board.length < MAXB) {
        s.board.push({c:ORCO_ADAR, atk:2, vid:2, dmg:0, rdy:false, mej:[], id:++uid, nw:true}); n++;
      }
      lg(`Adar invoca ${n} Orco(s) de Mordor 2/2 con Guardia`); snd('summon');
    }
    if (c.id === 25) applyMageExhaustion(k);
    if (c.id === 27) s.board.filter(x => x !== u && x.c.bando === D).forEach(x => { x.vid++; fx(x, '+0/+1', 'buf'); });
    if (c.id === 29) s.board.filter(x => x !== u && x.c.bando === D).forEach(x => { x.atk++; x.vid++; fx(x, '+1/+1', 'buf'); });
    if (c.id === 31) { const ally = s.board.find(x => x !== u && x.c.bando === D && x.dmg > 0); if (ally) { const heal = Math.min(2, ally.dmg); ally.dmg -= heal; fx(ally, '+'+heal, 'buf'); } }
    if (c.id === 34) drawC(s);
    if (c.id === 36) { let n=0; while(n<2 && s.board.length<MAXB){ s.board.push({c:DWARF_TOKEN,atk:1,vid:1,dmg:0,rdy:false,mej:[],id:++uid,nw:true}); n++; } lg(`Guerreras enanas invoca ${n} Guerrera(s) 1/1`); snd('summon'); }
    if (SHIPS.has(c.id)) s.board.filter(x => x.c.id === 41).forEach(x => { x.tmp = (x.tmp || 0) + 1; fx(x, '+1 ATQ', 'buf'); lg('Pharazôn: +1 ATQ hasta el final del turno'); });
    if (c.id === 54) {   // Barco Explorador: busca un barco (al azar) en el mazo
      const ships = s.deck.map((x, n) => SHIPS.has(x.id) ? n : -1).filter(n => n >= 0);
      if (ships.length){ const [sh] = s.deck.splice(ships[Math.floor(Math.random() * ships.length)], 1); s.hand.push(sh); lg(`Barco Explorador encuentra ${sh.nombre} en el mazo de ${s.n}`); if (k === 'p') showPlayed(sh); }
      else lg('Barco Explorador: no quedan barcos en el mazo');
    }
    if (c.id === 40) { let n = 0; s.board.forEach(x => { if (x.dmg > 0){ x.dmg = Math.max(0, x.dmg - 2); fx(x, '+2', 'buf'); n++; } }); lg(`Míriel cura 2 VIDA a tus unidades (${n} herida(s))`); }
    if (c.id === 43 && s.board.some(x => SHIPS.has(x.c.id))) { const antes = s.hand.length; drawC(s); lg(s.hand.length > antes ? 'Anárion: controlas un barco, robas 1 carta' : 'Anárion: no quedan cartas para robar'); }
    if (c.id === 44) { if (k === 'p'){ if (visibles(G.e).length){ G.pendG = 2; G.pendMode = 'unit'; G.pendSrc = u; } else lg('Barcos de Combate: no hay unidades enemigas'); } else golpeU(k, 2, false); }
    if (c.id === 45 && s.board.length < MAXB) { s.board.push({c:MARINERO, atk:2, vid:2, dmg:0, rdy:false, mej:[], id:++uid, nw:true}); lg('Galera Númenóreana invoca un Marinero 2/2'); snd('summon'); }
    if (c.id === 47) { if (k === 'p'){ if (visibles(G.e).length){ G.pendG = 2; G.pendMode = 'unit'; G.pendSrc = u; } else lg('Gusano Marino: no hay unidades enemigas'); } else golpeU(k, 2, false); }
    if (c.id === 38) { const ally = s.board.find(x => x !== u && x.c.bando === D); if (ally) { ally.atk++; ally.vid++; fx(ally,'+1/+1','buf'); } }
  }
  const llegan = s.board.filter(u => u.id > uid0); if (c.id !== 107 && s.lugares.some(x => x.id === 107)) caravana(s, llegan); if (s.sigilo) llegan.forEach(esconde);
  if (c.tipo !== 'Unidad' && !(k === 'p' && G.pendP)) showPlayed(c);   // si hay que elegir carta (Palantír), nada tapa la ventana
  suceso('juega', {k, c, tgt}); trasCarta(k, c);
  check(); return true;
}
/* Las cartas que no son tropas (hechizos, mejoras, lugares…) se muestran unos segundos en el campo para que se vea qué se ha jugado. */
function showPlayed(c){
  document.querySelectorAll('.played-flash').forEach(e => e.remove());
  const d = document.createElement('div'); d.className = 'played-flash';
  d.innerHTML = cardHTML(c); document.body.appendChild(d);
  const quita = () => { d.remove(); removeEventListener('pointerdown', fuera, true); removeEventListener('keydown', esc, true); };
  const fuera = () => quita(), esc = e => { if (e.key === 'Escape' && d.isConnected){ e.preventDefault(); e.stopImmediatePropagation(); quita(); } };   // se quita antes con Esc o tocando en cualquier sitio
  addEventListener('pointerdown', fuera, true); addEventListener('keydown', esc, true); setTimeout(quita, 2300);
}
const pendOK = t => !(t !== 'L' && t.esc) && (!G.pendMode || (t !== 'L' && (G.pendMode === 'unit' || (G.pendMode === 'caza' ? curAtk(t, G.e) <= 2 : SHIPS.has(t.c.id)))));
function palantirPick(k, top, idx, quien = 'el Palantír'){
  const s = G[k], el = top.splice(idx, 1)[0];
  s.hand.push(el); s.deck.unshift(...top);   // el fondo del mazo es el principio de la lista
  lg(`${s.n} usa ${quien === 'Sadoc' ? 'a Sadoc' : quien}: ${k === 'p' && !G.red ? 'se queda con ' + el.nombre : 'elige una carta'} y deja ${top.length} al fondo del mazo`);
}
function renderPalantir(){
  const box = $('magePick');
  if (!box || !G || !G.pendP) return;
  box.innerHTML = `<div class="mage-panel"><h3>${G.pendQ || 'Palantír'}: elige una carta</h3><p>La elegida va a tu mano; las otras irán al fondo de tu mazo.</p><div class="mage-options">${G.pendP.map((c, i) => `<button data-pal="${i}"><b>${esc(c.nombre)}</b><small>Coste ${c.coste} · ${esc(c.tipo)}${c.atk === '' ? '' : ' · ' + c.atk + '/' + c.vid}</small></button>`).join('')}</div></div>`;
  box.classList.add('show');
}
function applyMageExhaustion(k){
  const target = G[foe(k)];
  if (!visibles(target).length) { lg('El Mago Oscuro no encuentra cartas en el tablero rival'); return; }
  if (k === 'p') {
    G.pendM = true;
    renderMagePicker();
  } else {
    const u = visibles(target).sort((a, b) => curAtk(b, target) - curAtk(a, target))[0];
    u.lockedUntil = G.tn + 1; fx(u, 'zZ', 'buf');
    lg(`El Mago Oscuro agota ${u.c.nombre}: no podrá atacar durante el próximo turno`);
  }
}
function renderMagePicker(){
  const box = $('magePick');
  if (!box || !G) return;
  box.innerHTML = `<div class="mage-panel"><h3>Elige una carta del tablero rival</h3><p>Quedará cansada y no podrá atacar durante su próximo turno.</p><div class="mage-options">${G.e.board.map((u,i)=>u.esc ? '' : `<button data-mage="${i}"><b>${esc(u.c.nombre)}</b><small>ATQ ${curAtk(u, G.e)} · VIDA ${hp(u, G.e)}</small></button>`).join('')}</div></div>`;
  box.classList.add('show');
}

const guards = o => o.board.filter(u => has(u, 'GUARDIA') && !u.esc && u.c.id !== 89);   // una Guardia escondida no protege
const intocable = t => t !== 'L' && (!!t.esc || t.c.id === 89);
const canHit = (k, u, t) => { if (teme(u, G[k], t) || intocable(t)) return false; const g = guards(G[foe(k)]).filter(x => !teme(u, G[k], x)); return !g.length || has(u, 'SIGILO') || (t !== 'L' && g.includes(t)); };
function attack(k, u, t){
  const s = G[k], o = G[foe(k)];
  if (!u.rdy || !canHit(k, u, t)) return false;
  u.rdy = false; u.emb = false; u.ya = G.tn;
  const a = danoA(u, s, t); u.esc = false;
  const dobleBarco = t !== 'L' && u.c.id === 47 && SHIPS.has(t.c.id);   // Gusano Marino: doble daño a los barcos
  const hits = 1, tot = a;                     // Arquero: dos golpes al mismo objetivo
  const pops = tg => { fx(tg, '-' + tot, 'dmg'); if (hits > 1) setTimeout(() => fx(tg, '-' + tot, 'dmg'), 300); };
  const lugar = t === 'L' ? -1 : o.board.indexOf(t);
  if (t === 'L'){ o.hp -= tot; pops(foe(k)); lg(`${u.c.nombre} ataca al líder${hits > 1 ? ' dos veces' : ''}: -${tot}`); }
  else {
    const h = hp(t, o), idx = o.board.indexOf(t), ta = vuelta(u, t, o, false);
    if (has(t, 'GUARDIA')) snd('shield');
    t.dmg += tot; u.dmg += ta; pops(t); if (ta) fx(u, '-' + ta, 'dmg');
    if (represalia(t) && hp(t, o) > 0 && u.c.id !== 59) { const r = represalia(t); u.dmg += r; fx(u, '-' + r, 'dmg'); lg(`${t.c.nombre} activa Represalia: ${r} de daño a ${u.c.nombre}`); }
    lg(`${u.c.nombre} ataca a ${t.c.nombre}${hits > 1 ? ' dos veces' : ''}${dobleBarco ? ': ¡doble daño a un barco!' : ''}`);
    if (u.mej.includes(20) && tot > h){ o.hp -= tot - h; fx(foe(k), '-' + (tot - h), 'dmg'); lg(`Hoja negra: ${tot - h} de daño sobrante al líder`); }
    if (u.c.id === 5) [o.board[idx - 1], o.board[idx + 1]].filter(Boolean).forEach(x => { x.dmg += 1; fx(x, '-1', 'dmg'); lg(`Disparo de cobertura: ${x.c.nombre} recibe 1 de daño`); });
    if (has(u, 'ARRASTRAR')) [o.board[idx - 1], o.board[idx + 1]].filter(Boolean).forEach(x => { x.dmg += 1; fx(x, '-1', 'dmg'); lg(`${u.c.nombre} arrastra: 1 de daño a ${x.c.nombre}`); });
  }
  atacaNT(k, u, t, lugar);
  suceso('ataca', {k, u, t, tot});
  check(); return true;
}
function endTurn(k){
  if (G.over) return;
  const s = G[k];   // Elrond: al final del turno cura 2 VID a los demás aliados
  s.board.filter(e => e.c.id === 11).forEach(e => s.board.forEach(x => {
    if (x !== e && x.dmg > 0){ const h = Math.min(1, x.dmg); x.dmg -= h; fx(x, '+' + h, 'buf'); lg(`Elrond cura ${h} VIDA a ${x.c.nombre}`); } }));
  s.board.forEach(u => { u.tmp = 0; });
  startTurn(foe(k)); ui();
  if (!G.over && G.turn === 'e' && !G.red) later(aiStep);   // en red, el rival es una persona
}
function aiStep(){
  if (!G || G.over || G.turn !== 'e' || G.red) return ui();
  if (G.guion) return G.guion();   // tutorial: el rival sigue un guion
  if (G.dif){ if (!(G.sabia ? Estratega.mueve() : iaDificil())) endTurn('e'); return; }
  const s = G.e, o = G.p, lim = s.mana - iaReserva();
  const opts = s.hand.map((c, i) => ({c, i})).filter(x => canPlay(s, x.c) && costOf(s, x.c) <= lim && !(G.aiSkip && G.aiSkip.has(x.c)) && (x.c.id !== 51 || s.board.some(u => u.dmg > 0)) && (x.c.bando !== Z || valorNaz(x.c, s, o, 1) > 0) && (x.c.bando !== H || valorH(x.c, s, o, 1) > 0) && (x.c.bando !== TM || valorP(x.c, s) > 0) && (x.c.bando !== NT || valorNT(x.c, s, o, 1) > 0) && (!x.c.pase || valorPase(x.c, s, o, 1) > 0)).sort((a, b) => costOf(s, b.c) - costOf(s, a.c));
  if (opts.length){
    const {c, i} = opts[0];
    const tg = OBJETIVO[c.id] ? objetivoNaz(s, c) : c.tipo === 'Equipamiento' ? objetivoAliado(c, s)
      : c.id === 51 ? [...s.board].sort((a, b) => b.dmg - a.dmg)[0]
      : c.tipo === 'Mejora' ? [...s.board].sort((a, b) => b.atk - a.atk)[0] : null;
    /* Si la carta elegida no se puede jugar, la IA la descarta este turno y sigue (antes podía quedarse intentándolo sin fin). */
    if (!play('e', i, tg)) (G.aiSkip = G.aiSkip || new Set()).add(c);
    ui(); return later(aiStep);
  }
  if (lim < s.mana){ if (!iaPoder()) s.pwNo = G.tn; ui(); return later(aiStep); }   // guardó maná para su poder: lo usa antes de atacar (o, si no sirve, sigue con sus cartas)
  const u = s.board.find(x => x.rdy);
  if (u){
    const g = guards(o).filter(t => !teme(u, s, t)), forced = g.length && !has(u, 'SIGILO');
    const good = (forced ? g : o.board.filter(t => !teme(u, s, t) && !intocable(t))).filter(t => hp(t, o) <= danoA(u, s, t) && vuelta(u, t, o, false) < hp(u, s)).sort((a, b) => b.atk - a.atk)[0];
    const t = forced ? (good || g[0]) : (o.hp <= curAtk(u, s) ? 'L' : good || 'L');
    return doAttack('e', u, t, () => later(aiStep, 350));
  }
  if (iaPoder()){ ui(); return later(aiStep); }
  endTurn('e');
}
