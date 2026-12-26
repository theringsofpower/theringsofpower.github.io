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

/* Entrega: al terminar una senda, y también a quien ya la terminó antes de que existiera el premio */
function entregaPremios(avisa){
  const L = PREMIOS.filter((id, f) => estrellas((f + 1) * FILA) & 1 && !(SAVE.inv[id] > 0));
  L.forEach(id => { SAVE.inv[id] = 1; }); if (L.length) saveGame();
  if (avisa) L.forEach(id => Medalla({ico:'💍', tipo:'Premio de la Senda', n:byId(id).nombre}));
  return L;
}
/* El administrador tiene siempre todas las cartas, al máximo de copias, también las que se añadan */
function coleccionAdmin(){
  if (!esAdmin()) return; let n = 0;
  CARDS.forEach(c => { const m = maxCopiesFor(c.id); if ((SAVE.inv[c.id] || 0) < m){ SAVE.inv[c.id] = m; n++; } }); if (n) saveGame();
}
