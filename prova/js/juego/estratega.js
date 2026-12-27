/* ---------- IA difícil del duelo rápido ----------
   Antes de cada movimiento ensaya en una copia de la partida todo lo que puede hacer, termina el turno, imagina tu respuesta con lo que hay
   en la mesa y se queda con lo que mejor la deja. Juega limpio: no mira tu mano, tu mazo ni el orden del suyo (los baraja o los vacía en la copia).
   La Senda sigue con iaDificil(), que es con la que están medidos sus capítulos. */
const Estratega = (() => {
  const TOPE = 90;   // ms como mucho por decisión
  const nada = () => {}, lado = s => { const c = {...s}; for (const k in c) if (Array.isArray(c[k])) c[k] = c[k].slice(); c.board = s.board.map(u => ({...u, mej:u.mej.slice()})); c.lugares = s.lugares.map(x => ({...x})); c.olas = s.olas.map(x => ({...x})); return c; };
  let sem = 1; const azar = () => (sem = sem * 16807 % 2147483647) / 2147483647, baraja = a => { for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } };
  /* Todo lo que pase dentro no se ve, no suena y no deja rastro */
  function ensaya(f){
    const w = [G, uid, ui, fx, snd, showPlayed, doAttack, window.setTimeout, Math.random, window.GameSound, window.OlaWater], oy = oyentes.splice(0);
    ui = fx = snd = showPlayed = nada; doAttack = (k, u, t) => { if (!attack(k, u, t)) u.rdy = false; }; window.setTimeout = () => 0; Math.random = azar; window.GameSound = window.OlaWater = null;
    try { return f(w[0]); }
    finally { [G, uid, ui, fx, snd, showPlayed, doAttack, window.setTimeout, Math.random, window.GameSound, window.OlaWater] = w; oyentes.push(...oy); }
  }
  const copia = g => { const e = lado(g.e), p = lado(g.p); baraja(e.deck); baraja(p.deck); p.hand = []; return {...g, e, p, log:[], aiSkip:g.aiSkip ? new Set(g.aiSkip) : null}; };
  const juegaTurno = () => { for (let n = 0; n < 45 && !G.over && G.turn === 'e'; n++) if (!iaDificil()) break; };

  const vida = h => 15 * Math.log(Math.max(0, h) + 4);
  const pieza = (u, s) => { const a = curAtk(u, s), h = hp(u, s); return .5 + a * 1.25 + h * .85 + Math.min(a, h) * .15 + (has(u, 'GUARDIA') ? .9 : 0) + (u.esp ? 1.6 : 0) + (u.esc ? .8 : 0) + (u.c.id === 89 ? 3 : 0) + (u.c.id === 87 ? 1.5 : 0) + (u.c.id === 26 || u.c.id === 12 ? 1 : 0); };
  const mesa = s => s.board.reduce((n, u) => n + pieza(u, s), 0), tierra = s => s.board.reduce((n, u) => n + (SHIPS.has(u.c.id) ? pieza(u, s) * .6 : pieza(u, s)), 0);
  function nota(yo, el, gana){
    if (G.over) return G.over === 'draw' ? -60 : gana ? 900 : -900;
    let v = mesa(yo) - mesa(el) + vida(yo.hp) - vida(el.hp);
    v += yo.hand.slice(0, 8).reduce((n, c) => n + 1.1 + Math.min(6, costOf(yo, c)) * .24, 0) + yo.lugares.reduce((n, x) => n + Math.min(4, x.n) * .7, 0) - el.lugares.reduce((n, x) => n + Math.min(4, x.n) * .7, 0);
    yo.olas.concat(el.olas).forEach(o => { v += (tierra(el) - tierra(yo)) * (o.n <= 1 ? .7 : o.n <= 2 ? .5 : .35); });
    if (yo.hand.some(c => c.id === 87) || yo.board.some(u => u.c.id === 87)) v += Math.min(HECHIZOS_GANDALF, yo.hz || 0) * 1.7;
    return v;
  }
  /* Una jugada y lo que viene detrás: mi turno acabado, tu respuesta y vuelta a mí */
  function prueba(g, hace, sigue = true){
    G = copia(g); const yo = G.e, el = G.p;
    if (hace && hace() === false) return -1e9;
    check(); if (sigue) juegaTurno();
    if (!G.over){ endTurn('e');
      if (!G.over){ el.hand = []; [G.p, G.e] = [G.e, G.p]; G.turn = 'e'; juegaTurno(); if (!G.over) endTurn('e'); } }
    return nota(yo, el, G.over && G.over !== 'draw' && G[G.over] === yo);
  }
  function opciones(){
    const s = G.e, o = G.p, L = [], vistas = new Set();
    s.hand.forEach((c, i) => {
      if (vistas.has(c) || !canPlay(s, c) || (G.aiSkip && G.aiSkip.has(c))) return; vistas.add(c);
      const propio = c.tipo === 'Equipamiento' || c.tipo === 'Mejora' || c.id === 51, b = OBJETIVO[c.id] ? ladoObj(s, c).board : s.board, mio = b === s.board, ts = OBJETIVO[c.id] ? b.filter(t => valeObj(s, c, t)) : propio ? s.board.filter(t => c.id !== 50 || !t.mej.includes(50)) : [null];
      ts.forEach(t => L.push({t:'c', i, c, mio, j:t ? b.indexOf(t) : -1}));
    });
    s.board.forEach((u, i) => { if (!u.rdy || danoA(u, s, 'L') <= 0) return; if (canHit('e', u, 'L')) L.push({t:'a', i, j:'L'}); o.board.forEach((t, j) => { if (!t.esc && canHit('e', u, t)) L.push({t:'a', i, j}); }); });
    if (s.pw && puedePoder('e')){ const P = PODERES[s.pw], b = P.obj === 'e' ? o.board : s.board; P.obj ? b.forEach((t, j) => { if (!t.esc || P.obj !== 'e') L.push({t:'p', j, mio:P.obj !== 'e'}); }) : L.push({t:'p', j:-1}); }
    return L;
  }
  const blanco = x => x.j === 'L' ? 'L' : x.j < 0 ? null : (x.t === 'a' || !x.mio ? G.p : G.e).board[x.j];
  const hazla = x => x.t === 'c' ? play('e', x.i, blanco(x)) : x.t === 'p' ? usarPoder('e', blanco(x)) : attack('e', G.e.board[x.i], blanco(x));

  /* Devuelve true si ha movido (y ya ha programado el siguiente paso); false si el turno acaba */
  function mueve(){
    const L = opciones(); if (!L.length) return false;
    let mejor = null; const t0 = performance.now(), base = G.tn * 7919 + G.e.hp * 131 + G.p.hp * 17 + G.e.hand.length + 1;
    /* Primero cada jugada suelta; después, las más prometedoras seguidas de otra, y de otra más: así ve las combinaciones */
    ensaya(g => {
      const haz = xs => { for (const x of xs){ if (G.over || hazla(x) === false) return false; check(); } }, tarde = () => performance.now() - t0 > TOPE;
      const mira = xs => { sem = base; const v = prueba(g, () => haz(xs)); if (!mejor || v > mejor.v + 1e-6) mejor = {x:xs[0], v}; return {xs, v}; };
      sem = base; mejor = {x:null, v:prueba(g, null, false)};
      let R = []; for (const x of L){ R.push(mira([x])); if (tarde()) return; }
      for (const ancho of [6, 4]){
        const S = R.filter(r => r.v > -1e8).sort((p, q) => q.v - p.v).slice(0, ancho); R = [];
        for (const r of S){
          sem = base; G = copia(g); if (haz(r.xs) === false || G.over) continue;
          for (const y of opciones()){ R.push(mira([...r.xs, y])); if (tarde()) return; }
        }
      }
    });
    const x = mejor.x; if (!x) return false;
    if (x.t === 'a'){ doAttack('e', G.e.board[x.i], blanco(x), () => later(aiStep, 350)); return true; }
    if (!hazla(x)){ if (x.t === 'c') (G.aiSkip = G.aiSkip || new Set()).add(x.c); else G.e.pwT = G.tn; }
    ui(); later(aiStep); return true;
  }
  /* Mano inicial: si no hay nada que jugar en los primeros turnos, la cambia entera, como puedes hacer tú */
  function mano(){
    const s = G.e; if (s.hand.filter(c => c.tipo === 'Unidad' && c.coste <= 3).length) return;
    const n = s.hand.length; s.deck = mezcla([...s.deck, ...s.hand]); s.hand = []; for (let i = 0; i < n; i++) drawC(s);
  }
  return {mueve, mano};
})();
