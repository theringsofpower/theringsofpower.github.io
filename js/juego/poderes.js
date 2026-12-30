/* ---------- Poderes de líder y modos de duelo ----------
   Con los poderes activados, el personaje elegido importa: cada líder tiene una habilidad propia que cuesta 2 de maná y se usa una vez por turno.
   El rival también tiene el suyo. Vienen activados; con «Sin poderes» no existen y la partida es la clásica. */
const PODER_COSTE = 2;
const ficha = (c, a, v) => ({c, atk:a, vid:v, dmg:0, rdy:false, mej:[], id:++uid, nw:true, ...(c.tags.includes('ESPECTRO') && {esp:true}), ...(c.tags.includes('ESCONDIDA') && {esc:true})});
/* obj: a quién apunta ('e' unidad enemiga, 'a' unidad aliada, '' nadie) · ok: si ahora mismo sirve de algo · ia: a quién lo lanzaría la IA */
const MAGIA_DANO = 1;
const PODERES = {
  arondir:{n:'Flecha certera', d:'Inflige 1 de daño a una unidad enemiga.', obj:'e', ok:(s, o) => o.board.length > 0,
    ia:(s, o) => o.board.slice().sort((a, b) => hp(a, o) - hp(b, o))[0], usa:(s, o, t) => { t.dmg += 1; fx(t, '-1', 'dmg'); },
    ico:'<path d="M5 19 19 5M19 5h-6M19 5v6M5 19l1-4M5 19l4-1"/>'},
  elrond:{n:'Manos sanadoras', d:'Cura 2 VIDA a tu líder.', obj:'', ok:s => s.hp < 20,
    usa:(s, o, t, k) => { const h = Math.min(2, 20 - s.hp); s.hp += h; fx(k, '+' + h, 'buf'); }, ico:'<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11zM12 9v5M9.5 11.500h5"/>'},
  galadriel:{n:'Luz de Eärendil', d:'Una unidad aliada gana +0/+2.', obj:'a', ok:s => s.board.length > 0,
    ia:s => s.board.slice().sort((a, b) => has(b, 'GUARDIA') - has(a, 'GUARDIA') || b.atk - a.atk)[0], usa:(s, o, t) => { t.vid += 2; fx(t, '+0/+2', 'buf'); },
    ico:'<path d="M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z"/>'},
  gilgalad:{n:'Lanza Aeglos', d:'Una unidad aliada gana +2 ATQ hasta el final del turno.', obj:'a', ok:s => s.board.length > 0,
    ia:s => s.board.filter(u => u.rdy).sort((a, b) => b.atk - a.atk)[0], usa:(s, o, t) => { t.tmp = (t.tmp || 0) + 2; fx(t, '+2 ATQ', 'buf'); },
    ico:'<path d="M12 2l4 6-4 5-4-5zM12 13v9M9 17h6"/>'},
  sauron:{n:'Voluntad oscura', d:'Drena 1 VIDA al líder enemigo.', obj:'', ok:() => true,
    usa:(s, o, t, k) => { o.hp -= 1; fx(foe(k), '-1', 'dmg'); if (s.hp < 20){ s.hp++; fx(k, '+1', 'buf'); } }, ico:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 8c1.5 2.5 1.5 5.5 0 8-1.5-2.5-1.5-5.5 0-8z"/>'},
  durin:{n:'Llamada del clan', d:'Invoca una Guerrera enana 1/1.', obj:'', ok:s => s.board.length < MAXB,
    usa:s => { s.board.push(ficha(DWARF_TOKEN, 1, 1)); snd('summon'); }, ico:'<path d="M6 4h9l3 3v4H6zM10 11v10M13 11v10M10 21h3"/>'},
  pharazon:{n:'Tributo del Rey', d:'Roba 1 carta y tu líder pierde 1 VIDA.', obj:'', ok:s => s.deck.length > 0 && s.hp > 1,
    usa:(s, o, t, k) => { drawC(s); s.hp -= 1; fx(k, '-1', 'dmg'); }, ico:'<path d="M3 18h18M4 18 3 7l5 4 4-7 4 7 5-4-1 11"/>'},
  brujo:{n:'Aliento negro', d:'Una unidad enemiga pierde 1 ATQ.', obj:'e', ok:(s, o) => o.board.some(u => curAtk(u, o) > 0),
    ia:(s, o) => o.board.filter(u => curAtk(u, o) > 0).sort((a, b) => (curAtk(b, o) === 3 && s.board.some(x => has(x, 'TERROR'))) - (curAtk(a, o) === 3 && s.board.some(x => has(x, 'TERROR'))) || curAtk(b, o) - curAtk(a, o))[0], usa:(s, o, t) => { t.atk -= 1; fx(t, '-1 ATQ', 'dmg'); },
    ico:'<path d="M5 9 7 4l2 4 3-6 3 6 2-4 2 5v5c0 4-3 7-7 7s-7-3-7-7zM8.500 13l2.500 1M15.500 13l-2.500 1M10 17v2M12 17v3M14 17v2"/>'},
  extrano:{n:'Magia sin control', d:'Hace 1 de daño a un enemigo al azar. Cuenta como magia para despertar a Gandalf.', obj:'', ok:() => true,
    usa:(s, o, t, k) => { const L = [...visibles(o).filter(u => u.c.id !== TOM), null], x = L[Math.floor(Math.random() * L.length)]; if (x){ x.dmg += MAGIA_DANO; fx(x, '-' + MAGIA_DANO, 'dmg'); } else { o.hp -= MAGIA_DANO; fx(foe(k), '-' + MAGIA_DANO, 'dmg'); }
      lg(`Magia sin control: ${MAGIA_DANO} de daño a ${x ? x.c.nombre : o.n}`); trasCarta(k); }, ico:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.600 5.600l2.800 2.800M15.600 15.600l2.800 2.800M18.400 5.600l-2.800 2.800M8.400 15.600l-2.800 2.800"/><path d="M13 8.500 10 12.300h4L11 15.500"/>'},
  /* Solo de rivales de la Senda */
  uruk:{n:'Grito de guerra', d:'Una unidad aliada gana +1 ATQ hasta el final del turno.', obj:'a', ok:s => s.board.some(u => u.rdy),
    ia:s => s.board.filter(u => u.rdy).sort((a, b) => b.atk - a.atk)[0], usa:(s, o, t) => { t.tmp = (t.tmp || 0) + 1; fx(t, '+1 ATQ', 'buf'); }, ico:'<path d="M4 9v6l9 4V5zM13 9c3 0 3 6 0 6M17 6c5 3 5 9 0 12M6 15v5h3v-4"/>'},
  adar:{n:'Padre de los uruks', d:'Cura 2 VIDA a una unidad aliada.', obj:'a', ok:s => s.board.some(u => u.dmg > 0),
    ia:s => s.board.filter(u => u.dmg > 0).sort((a, b) => Math.min(2, b.dmg) - Math.min(2, a.dmg) || b.atk - a.atk)[0], usa:(s, o, t) => { const h = Math.min(2, t.dmg); t.dmg -= h; fx(t, '+' + h, 'buf'); }, ico:'<path d="M6 21V11a2 2 0 0 1 4 0V5a2 2 0 0 1 4 0v6a2 2 0 0 1 4 0v4c0 4-2 6-5 6z"/>'},
  balrog:{n:'Látigo de fuego', d:'Inflige 1 de daño a una unidad enemiga.', obj:'e', ok:(s, o) => o.board.length > 0,
    ia:(s, o) => o.board.slice().sort((a, b) => hp(a, o) - hp(b, o))[0], usa:(s, o, t) => { t.dmg += 1; fx(t, '-1', 'dmg'); }, ico:'<path d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 1-6 1-10z"/>'}
};
/* Personajes del pase: mismos efectos que otros líderes, con su propio nombre y dibujo. Así el pase no da ventaja */
Object.assign(PODERES, {
  mago:{...PODERES.arondir, n:'Magia prohibida', ico:'<path d="M12 21V10M12 10c-4 0-5-3-4-6 1 2 2 3 4 3s3-1 4-3c1 3 0 6-4 6zM8 21h8M4 13l2 1M20 13l-2 1"/>'},
  halbrand:{...PODERES.gilgalad, n:'Acero de herrero', ico:'<path d="M4 7h10l3 3-3 3H4zM9 13v8M17 10h3"/>'},
  annatar:{...PODERES.galadriel, n:'Don de Annatar', ico:'<circle cx="12" cy="14" r="6"/><path d="M9 8l1.500-4h3L15 8M12 11.500v5M9.500 14h5"/>'}
});
let apuntando = false;
const puedePoder = k => { const s = G[k]; return !!(s.pw && s.mana >= PODER_COSTE && s.pwT !== G.tn && (PODERES[s.pw].obj !== 'e' || visibles(G[foe(k)]).length) && PODERES[s.pw].ok(s, G[foe(k)])); };
function usarPoder(k, t){
  if (!puedePoder(k)) return false;
  const s = G[k], o = G[foe(k)], P = PODERES[s.pw];
  if (P.obj && !(t && (P.obj === 'e' ? o : s).board.includes(t) && !(P.obj === 'e' && t.esc))) return false;
  s.mana -= PODER_COSTE; s.pwT = G.tn;
  lg(`${s.n} usa «${P.n}»`); snd('magic');
  P.usa(s, o, t, k); suceso('poder', {k, t}); check(); return true;
}
/* La IA guarda maná para su poder cuando con el resto sigue aprovechando el turno igual de bien */
function iaReserva(){
  const s = G.e; if (!s.pw || s.pwT === G.tn || s.pwNo === G.tn || s.mana < PODER_COSTE) return 0;
  const C = s.hand.filter(c => canPlay(s, c) && !(G.aiSkip && G.aiSkip.has(c))).map(c => costOf(s, c));
  const gasta = m => { let r = 1; C.forEach(k => { r |= r << k; }); for (let x = m; x > 0; x--) if (r >> x & 1) return x; return 0; };
  const con = gasta(s.mana - PODER_COSTE) + PODER_COSTE, sin = gasta(s.mana);
  return con > sin || con === sin && C.length > 1 && s.board.length >= G.p.board.length && s.board.length > 1 ? PODER_COSTE : 0;   // si gasta más maná, siempre; a igualdad, solo si no va por detrás en el tablero
}
function iaPoder(){
  if (!G.e.pw || G.over || !puedePoder('e')) return false;
  const P = PODERES[G.e.pw];
  if (G.e.pw === 'pharazon' && (G.e.hp < 6 || G.e.hand.length > 5)) return false;
  const B = G.p.board; if (P.obj === 'e') G.p.board = visibles(G.p);   // no puede elegir a las escondidas
  let t = null; try { t = P.obj ? P.ia(G.e, G.p) : null; } finally { G.p.board = B; }
  return P.obj && !t ? false : usarPoder('e', t);
}

/* ---- Modo de duelo: se elige junto al rival y se recuerda en este dispositivo ---- */
const MODO = {dif:false, pod:true}, BONUS_DIFICIL = 200;
try { const m = JSON.parse(localStorage.getItem('rop_modo') || '{}'); MODO.dif = !!m.dif; if (m.v === 2) MODO.pod = !!m.pod; } catch (e) {}
(() => {
  const bar = document.createElement('div'); bar.className = 'modos';
  bar.innerHTML = `<div role="group" aria-label="Dificultad"><span>Rival</span><button type="button" data-m="dif" data-v="0">Clásico</button><button type="button" data-m="dif" data-v="1" title="El rival ensaya varias jugadas por delante antes de mover. Ganarle da +200 puntos">Difícil · +200 🪙</button></div><div role="group" aria-label="Poderes de líder"><span>Poderes de líder</span><button type="button" data-m="pod" data-v="0">Sin poderes</button><button type="button" data-m="pod" data-v="1" title="Tu personaje y el rival tienen una habilidad propia">Con poderes</button></div>`;
  document.querySelector('.opponent-options').after(bar);
  const pinta = () => bar.querySelectorAll('button').forEach(b => { const on = +MODO[b.dataset.m] === +b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  bar.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; MODO[b.dataset.m] = b.dataset.v === '1'; try { localStorage.setItem('rop_modo', JSON.stringify({...MODO, v:2})); } catch (x) {} pinta(); };
  pinta();
})();
oyentes.push(t => {
  if (t !== 'prepara') return;
  apuntando = false;
  if (!reto && !tuto){ G.dif = G.sabia = MODO.dif; G.bonus = MODO.dif ? BONUS_DIFICIL : 0; if (MODO.pod){ G.p.pw = heroId; G.e.pw = selectedOpponent; } }
});

/* ---- Orbes de poder en el tablero ---- */
(() => {
  const orbe = k => {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'pw' + k.toUpperCase(); b.className = 'orbe'; b.hidden = true;
    b.innerHTML = `<img class="ob" draggable="false" src="${IMG_DIR}paneljugar/poder.webp" alt=""><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg><img class="tp" draggable="false" src="${IMG_DIR}paneljugar/poder_tapa.webp" alt=""><b>${PODER_COSTE}</b><span class="otip"><strong></strong><em></em></span>`;
    $('gameLayer').appendChild(b); return b;
  };
  const oP = orbe('p'), oE = orbe('e');
  const libre = () => G && !G.over && G.turn === 'p' && !G.busy && !G.mull && !G.pendG && !G.pendP && !G.pendM;
  uiHooks.push(() => {
    for (const [k, b] of [['p', oP], ['e', oE]]){
      const s = G[k]; b.hidden = !s.pw; if (!s.pw) continue;
      const P = PODERES[s.pw];
      if (b._pw !== s.pw){ b._pw = s.pw; b.querySelector('svg').innerHTML = P.ico; b.querySelector('strong').textContent = P.n; b.querySelector('em').textContent = P.d; b.setAttribute('aria-label', P.n + ': ' + P.d); }
      const on = k === 'p' ? libre() && puedePoder('p') : s.pwT !== G.tn;
      b.classList.toggle('lista', on); b.classList.toggle('apunta', k === 'p' && apuntando);
    }
    if (apuntando && !(libre() && puedePoder('p'))) apuntando = false;
    if (apuntando){ const z = PODERES[G.p.pw].obj === 'e' ? 'eu' : 'pu'; document.querySelectorAll(`#game .field [data-z="${z}"]`).forEach(e => { if (z === 'eu' && e.classList.contains('escondida')) return; e.classList.add(z === 'eu' ? 'gtgt' : 'agtgt'); }); }
  });
  oP.onclick = e => {
    e.stopPropagation();
    if (!libre()) return;
    if (!puedePoder('p')){ note = G.p.pwT === G.tn ? 'Ya has usado tu poder este turno' : G.p.mana < PODER_COSTE ? 'No tienes maná suficiente' : 'Ahora mismo tu poder no tendría efecto'; return ui(); }
    sel = pend = null; note = '';
    const P = PODERES[G.p.pw];
    if (!P.obj){ usarPoder('p'); return ui(); }
    apuntando = !apuntando; if (apuntando) note = P.obj === 'e' ? 'Elige una unidad enemiga para tu poder' : 'Elige una unidad aliada para tu poder';
    ui();
  };
  $('game').addEventListener('click', e => {   // con el poder apuntando, el siguiente clic elige objetivo
    if (!apuntando || lpDone || e.target.closest('.orbe,.bar')) return;
    e.stopImmediatePropagation();
    const b = e.target.closest('[data-z="eu"],[data-z="pu"]'), z = PODERES[G.p.pw].obj === 'e' ? 'eu' : 'pu';
    apuntando = false; note = '';
    if (b && b.dataset.z === z) usarPoder('p', (z === 'eu' ? G.e : G.p).board[+b.dataset.i]);
    ui();
  }, true);
})();
