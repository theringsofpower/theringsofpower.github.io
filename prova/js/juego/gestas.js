/* ---------- Gestas (logros) y encargos del día ----------
   Se cumplen jugando y pagan puntos para sobres. Cada gesta se cobra una sola vez; los encargos cambian cada día. */
const GESTAS = [
  ['aprendiz', '🎓', 'Aprendiz de la Forja', 'Completa el tutorial.', 100],
  ['primera', '⚔️', 'Primera sangre', 'Gana tu primer duelo.', 100],
  ['diez', '🏅', 'Veterano de la Forja', 'Gana 10 duelos.', 300],
  ['gal', '✨', 'La Dama cede', 'Vence a Galadriel.', 100],
  ['sau', '👁️', 'El ojo parpadea', 'Vence a Sauron.', 100],
  ['dur', '⛏️', 'Más duro que la piedra', 'Vence a Durin IV.', 100],
  ['pha', '⚓', 'Motín en la flota', 'Vence a Ar-Pharazôn.', 100],
  ['bru', '👑', 'Los Nueve de rodillas', 'Vence a Nazganol.', 100],
  ['ext', '🍎', 'Lejos de casa', 'Vence a El Extraño.', 100],
  ['gandalf', '✨', 'Tú eres el amigo', 'Convierte a El Extraño en Gandalf.', 150],
  ['dificil', '🧠', 'Estratega', 'Vence a la IA difícil.', 300],
  ['intacto', '🛡️', 'Ni un rasguño', 'Gana con 20 de VIDA o más.', 200],
  ['filo', '🕯️', 'Al filo', 'Gana con 3 de VIDA o menos.', 200],
  ['rapida', '⚡', 'Carga de los Rohirrim', 'Gana en 7 turnos tuyos o menos.', 200],
  ['golpe', '💥', 'Golpe de leyenda', 'Haz 10 o más de daño en un solo ataque.', 150],
  ['muralla', '🧱', 'Muralla viva', 'Ten 3 unidades con Guardia a la vez.', 150],
  ['armada', '⛵', 'La gran armada', 'Ten 3 barcos en el campo a la vez.', 150],
  ['narsil', '🗡️', 'La espada que fue quebrada', 'Equipa a Isildur con Narsil.', 200],
  ['ola', '🌊', 'Nadie escapa al mar', 'Destruye 3 unidades enemigas con tu Gran Ola.', 200],
  ['mazo', '🃏', 'Maestro de mazos', 'Crea tu propio mazo.', 100],
  ['mitad', '📖', 'Coleccionista', 'Consigue la mitad de las cartas.', 300],
  ['todas', '💍', 'Un álbum para gobernarlas a todas', 'Consigue todas las cartas.', 1000],
  ['senda', '🗺️', 'Fin del camino', 'Completa La Senda de los Anillos.', 500],
  ['senda3', '🌟', 'Leyenda de la Segunda Edad', 'Consigue las 24 estrellas de la Senda.', 1000],
  ['forja', '⚒️', 'Obra del maestro', 'Forja tu primera carta.', 100],
  ['mithril', '💠', 'Hasta la última veta', 'Forja una carta Legendaria.', 300],
  ['sendaB', '⚔️', 'La Última Alianza', 'Completa la segunda Senda.', 750],
  ['sendaB3', '💫', 'Luz de la Segunda Edad', 'Consigue las 24 estrellas de la segunda Senda.', 1500],
  ['sendaC', '⛵', 'El último barco', 'Completa la tercera Senda.', 1000],
  ['sendaC3', '✨', 'Más allá de los círculos del mundo', 'Consigue las 24 estrellas de la tercera Senda.', 2000],
  ['expe', '🧭', 'Ida y vuelta', 'Completa una Expedición.', 750],
  ['martillo', '🔨', 'El herrero secreto', 'Enciende las 14 gemas del martillo.', 50],
  ['v25', '🏆', 'Señor de la guerra', 'Gana 25 duelos.', 400],
  ['v50', '🦅', 'Leyenda viva', 'Gana 50 duelos.', 700],
  ['dif5', '♟️', 'Maestro estratega', 'Vence 5 veces a la IA difícil.', 500],
  ['expe3', '🏔️', 'Conocedor de los caminos', 'Completa 3 Expediciones.', 1000],
  ['ami1', '🤝', 'Buena compañía', 'Termina un duelo con un amigo.', 100],
  ['ami5', '🍻', 'La Compañía del Anillo', 'Termina 5 duelos con amigos.', 300],
  ['lleno', '🏰', 'Casa llena', 'Ten 6 unidades en el campo a la vez.', 150],
  ['poder3', '🔮', 'La fuerza del líder', 'Usa 3 veces tu poder en un mismo duelo.', 150],
  ['pase10', '🔥', 'La marcha hacia Mordor', 'Llega al nivel 10 de la temporada.', 200],
  ['pase30', '🌋', 'En la cima del Orodruin', 'Llega al nivel 30 de la temporada.', 500]
].map(([id, ico, n, d, pts]) => ({id, ico, n, d, pts}));
const GESTA = Object.fromEntries(GESTAS.map(g => [g.id, g]));
/* Encargos: [clave, texto, meta] */
const ENCARGOS = [
  ['ganar', 'Gana 2 duelos', 2], ['jugar', 'Termina 3 duelos', 3], ['danio', 'Haz 30 de daño a líderes rivales', 30], ['bajas', 'Destruye 12 unidades enemigas', 12],
  ['unidades', 'Juega 15 unidades', 15], ['guardias', 'Juega 5 unidades con Guardia', 5], ['hechizos', 'Juega 5 hechizos o mejoras', 5], ['legend', 'Juega 4 cartas legendarias', 4], ['sobres', 'Abre 3 sobres', 3], ['caras', 'Juega 4 cartas de coste 5 o más', 4],
  ['senda', 'Gana un duelo en la Senda', 1], ['expe', 'Gana un combate en la Expedición', 1], ['poder', 'Usa 4 veces el poder de tu líder', 4]
];
const ENC_PTS = 100;
const MISV = 'b';   // cambia si cambia la lista de misiones, de hoy o de la semana: así nadie hereda el avance de otra misión
const hoy = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
function encargosHoy(){   // tres distintos, los mismos para todo el mundo ese día
  let s = hoy() * 7919 % 2147483647; const r = () => (s = s * 48271 % 2147483647) / 2147483647, a = ENCARGOS.slice(), out = [];
  while (out.length < 3) out.push(a.splice(Math.floor(r() * a.length), 1)[0]);
  const [dia, v] = Progreso.lee('dia').split(':'), n = dia === hoy() + MISV ? v.split('-').map(Number) : [0, 0, 0];
  return out.map(([k, t, meta], i) => ({k, t, meta, n:Math.min(meta, n[i] || 0)}));
}
function avanza(k, n = 1){
  Pase.mision(k, n);
  const e = encargosHoy(), x = e.find(y => y.k === k);
  if (!x || x.n >= x.meta || n <= 0) return;
  x.n = Math.min(x.meta, x.n + n); Progreso.pon('dia', hoy() + MISV + ':' + e.map(y => y.n).join('-'));
  if (x.n >= x.meta){ SAVE.pts += ENC_PTS; updateBal(); Medalla({tipo:'Misión cumplida', n:x.t, ico:'📜', pts:ENC_PTS}); suceso('encargo', {}); }
  saveGame();
}
const tieneGesta = id => Progreso.lista('gestas').includes(id);
function logra(id){
  if (tieneGesta(id)) return;
  Progreso.pon('gestas', [...Progreso.lista('gestas'), id].join(',')); SAVE.pts += GESTA[id].pts; Pase.suma(Pase.XP.logro);
  Medalla({tipo:'Logro conseguido', n:GESTA[id].n, ico:GESTA[id].ico, pts:GESTA[id].pts}); saveGame(); updateBal();
}
const CARTAS_ALBUM = CARDS.filter(c => !noSale(c)).length;   // las de premio no cuentan
const cartasDistintas = () => CARDS.filter(c => !noSale(c) && copiesOf(c.id) > 0).length;
function revisaColeccion(){
  if (SAVE.invitado) return;   // el invitado ya tiene todas las cartas: no es mérito
  const n = cartasDistintas(); if (n >= CARTAS_ALBUM / 2) logra('mitad'); if (n >= CARTAS_ALBUM) logra('todas'); }

let olaP = null;   // bajas de tu Gran Ola en el turno en que golpea
const DEL_DUELO = ['prepara', 'turno', 'juega', 'ataca', 'ola', 'muere', 'despierta', 'despiertaMano', 'poder', 'fin'], lograYa = logra;
oyentes.push((t, x) => {
  if (tuto) return; const red = !!(G && G.red) && DEL_DUELO.includes(t), logra = red ? () => {} : lograYa;   // con amigos avanzan las misiones, pero no los logros
  if (t === 'prepara'){ G.misT = G.misP = 0; olaP = null; }
  else if (t === 'poder' && x.k === 'p'){ avanza('poder'); if (++G.misP >= 3) logra('poder3'); }
  else if (t === 'turno'){ if (x.k === 'p') G.misT++; olaP = null; }
  else if (t === 'despierta' || t === 'despiertaMano'){ if (x.k === 'p') logra('gandalf'); }
  else if (t === 'juega' && x.k === 'p'){
    const c = x.c;
    if (c.tipo === 'Unidad'){ avanza('unidades'); if (c.tags.includes('GUARDIA')) avanza('guardias'); } else avanza('hechizos');
    if (c.rareza === 'Legendaria') avanza('legend'); if (c.coste >= 5) avanza('caras');
    if (c.id === 50 && x.tgt && x.tgt.c.id === 42) logra('narsil');
    if (G.p.board.length >= MAXB) logra('lleno');
    if (guards(G.p).length >= 3) logra('muralla');
    if (G.p.board.filter(u => SHIPS.has(u.c.id)).length >= 3) logra('armada');
  }
  else if (t === 'ataca' && x.k === 'p'){ if (x.t === 'L') avanza('danio', x.tot); if (x.tot >= 10) logra('golpe'); }
  else if (t === 'ola' && x.k === 'p') olaP = 0;
  else if (t === 'muere' && x.k === 'e'){ avanza('bajas'); if (olaP !== null && ++olaP >= 3) logra('ola'); }
  else if (t === 'fin'){
    if (red && G.misT >= 3){ const n = (+Progreso.lee('nami') || 0) + 1; Progreso.pon('nami', n); Pase.mision('amigo'); lograYa('ami1'); if (n >= 5) lograYa('ami5'); }
    avanza('jugar'); if (x.r !== 'p') return;
    avanza('ganar'); if (red) return; logra('primera');
    const v = Math.max(+Progreso.lee('victorias') || 0, (window.GameBridge && GameBridge.online ? GameBridge.stats.wins : 0) - 1) + 1; Progreso.pon('victorias', v);
    if (v >= 10) logra('diez'); if (v >= 25) logra('v25'); if (v >= 50) logra('v50'); if (reto) avanza(reto.exp ? 'expe' : 'senda');
    if (!reto) logra({galadriel:'gal', sauron:'sau', durin:'dur', pharazon:'pha', brujo:'bru', extrano:'ext'}[selectedOpponent]);
    if (G.dif){ logra('dificil'); const n = (+Progreso.lee('ndif') || 0) + 1; Progreso.pon('ndif', n); if (n >= 5) logra('dif5'); }
    if (Expedicion.record().veces >= 3) logra('expe3');
    if (G.p.hp >= 20) logra('intacto'); if (G.p.hp <= 3) logra('filo'); if (G.misT <= 7) logra('rapida');
    revisaColeccion(); saveGame();
  }
  else if (t === 'senda'){ if (x.c.id === FILA) logra('senda'); if (estFila(0) >= FILA * 3) logra('senda3'); if (x.c.id === FILA * 2) logra('sendaB'); if (estFila(1) >= FILA * 3) logra('sendaB3'); if (x.c.id === FILA * 3) logra('sendaC'); if (estFila(2) >= FILA * 3) logra('sendaC3'); }
  else if (t === 'sobre'){ avanza('sobres', x.qty); revisaColeccion(); }
  else if (t === 'mazo') logra('mazo');
  else if (t === 'forja'){ logra('forja'); if (x.c.rareza === 'Legendaria') logra('mithril'); revisaColeccion(); }
  else if (t === 'martillo') logra('martillo');
});
const gestasPag = crearPaginas($('gestasLista'), {get min(){ return bajo() ? 235 : amplio() ? 370 : 300; }, get alto(){ return bajo() ? 48 : amplio() ? 84 : 70; }, get gap(){ return bajo() ? 7 : 11; }},
  x => { const ok = tieneGesta(x.id); return `<div class="gesta${ok ? ' ok' : ''}"><i>${x.ico}</i><div><b>${esc(x.n)}</b><small>${esc(x.d)}</small></div><span>${ok ? '✓' : x.pts + ' 🪙'}</span></div>`; });
function renderGestas(){
  const g = Progreso.lista('gestas');
  $('gestasTot').textContent = `${g.length} / ${GESTAS.length}`;
  gestasPag.set(GESTAS);
}
$('gestasBack').onclick = returnToForge;
