/* ---------- IA difícil ----------
   Juega con las mismas reglas, cartas y maná que la clásica: no ve tu mano ni roba de más. Solo piensa mejor:
   remata si puede ganar, reparte el maná, guarda los refuerzos para cuando hay a quién reforzar y elige bien los intercambios. */
const valorU = (u, s) => curAtk(u, s) * 1.2 + hp(u, s) * .8 + (has(u, 'GUARDIA') ? 1 : 0) + (u.mej.length ? .5 : 0);
function valorCarta(c, s, o){
  const base = costOf(s, c) + .5, aliados = f => s.board.filter(x => x.c.bando === f).length, cae = d => o.board.some(x => hp(x, o) <= d);
  const herida = Math.max(0, ...s.board.map(u => u.dmg)), mesa = b => b.board.reduce((n, u) => n + valorU(u, b), 0);
  if (c.bando === Z) return valorNaz(c, s, o, base);
  if (c.bando === H) return valorH(c, s, o, base);
  if (c.bando === TM) return valorP(c, s);
  if (c.bando === NT) return valorNT(c, s, o, base);
  if (c.pase) return valorPase(c, s, o, base);
  switch (c.id){
    case 1: return base + s.board.filter(x => x.c.bando === E && has(x, 'GUARDIA')).length * 1.6 - .4;
    case 8: case 12: return base + aliados(E) * .9;
    case 27: return base + aliados(D) * .5; case 29: return base + aliados(D) * .9;
    case 10: return base + (s.board.some(x => x.c.id === 1) ? 2 : 0);
    case 14: case 16: return base + (cae(1) ? 1.6 : .3);
    case 21: case 44: case 47: return base + (cae(2) ? 2 : o.board.length ? .6 : -.8);
    case 25: return base + (o.board.length ? 1.5 : -2);
    case 2: return s.board.some(x => [9, 12, 13].includes(x.c.id)) ? base + 2 : s.board.some(x => x.c.bando === E) ? base - 1.6 : -1;
    case 6: return s.board.some(x => x.c.id === 12) ? base + 1.5 : s.board.some(x => x.c.bando === E) ? base - 1 : -1;
    case 3: return base - .6 + s.board.filter(x => x.c.bando === E && x.dmg).length * .6;
    case 51: return herida >= 2 ? base + Math.min(3, herida) * .4 : -1;
    case 48: return s.lugares.length || ![...s.hand, ...s.deck].some(x => SHIPS.has(x.id)) ? -1 : base - .4;
    case 50: { const i = s.board.some(u => u.c.id === 42); return i ? base + 2.5 : [...s.hand, ...s.deck].some(x => x.id === 42) && s.hp > 8 ? base - 1 : base + .3; }
    case 52: return s.board.length <= MAXB - 3 ? base + .8 : -1;
    case 53: return s.olas.length || o.olas.length ? -1 : base - 1 + Math.max(-3, Math.min(5, (mesa(o) - mesa(s)) * .3)) + s.board.filter(x => SHIPS.has(x.c.id)).length;
    case 43: return base + (s.board.some(x => SHIPS.has(x.c.id)) ? 1.2 : 0);
    default: return base;
  }
}
function planMana(s, o, tope = s.mana){   // el grupo de cartas que mejor aprovecha el maná disponible
  const op = s.hand.filter(c => canPlay(s, c) && !(G.aiSkip && G.aiSkip.has(c))).map(c => ({c, k:costOf(s, c), v:valorCarta(c, s, o)})).filter(x => x.v > 0).slice(0, 10);
  let mejor = null;
  for (let m = 1; m < 1 << op.length; m++){
    let k = 0, v = 0, u = 0; const g = [];
    for (let i = 0; i < op.length; i++) if (m >> i & 1){ k += op[i].k; v += op[i].v; g.push(op[i].c); if (op[i].c.tipo === 'Unidad') u++; }
    if (k > tope || s.board.length + u > MAXB) continue;
    if (!mejor || v > mejor.v) mejor = {v, g};
  }
  if (!mejor) return null;
  const orden = c => c.id === 76 || c.id === 93 || c.id === 97 ? 4 : [132, 131, 98, 101, 102, 103, 104, 107, 113, 128, 130, 117, 64, 68, 77, 78, 14, 16, 21, 25, 44, 47].includes(c.id) ? 0 : c.id === 48 ? 0 : [1, 8, 12, 27, 29, 134].includes(c.id) ? 2 : c.tipo === 'Unidad' ? 1 : 3;   // los refuerzos, cuando ya hay a quién reforzar
  return mejor.g.sort((a, b) => orden(a) - orden(b) || b.coste - a.coste)[0];
}
function objetivoAliado(c, s){
  if (OBJETIVO[c.id]) return objetivoNaz(s, c);
  const b = s.board, por = f => b.slice().sort((x, y) => f(y) - f(x))[0];
  if (c.id === 50) return por(u => u.mej.includes(50) ? -99 : (u.c.id === 42 ? 20 : 0) + (u.rdy ? 3 : 0) + hp(u, s) * .5 + u.atk * .2);
  if (c.id === 51) return por(u => Math.min(u.dmg, SHIPS.has(u.c.id) ? 5 : 3));
  if (c.id === 2) return por(u => ([12, 13, 9].includes(u.c.id) ? 100 : u.c.bando === E ? 10 : -100) + u.atk);
  if (c.id === 6) return por(u => (u.c.id === 12 ? 100 : u.c.bando === E ? 10 : -100) + u.atk);
  return c.tipo === 'Mejora' ? por(u => (u.rdy ? 3 : 0) + u.atk + hp(u, s) * .3) : null;
}
/* Devuelve true si ha hecho algo (y ya ha programado el siguiente paso); false si el turno puede terminar */
function iaDificil(){
  const s = G.e, o = G.p, listas = s.board.filter(u => u.rdy), cara = listas.filter(u => canHit('e', u, 'L')), fuerza = cara.reduce((n, u) => n + danoA(u, s, 'L'), 0);
  const ataca = (u, t) => { doAttack('e', u, t, () => later(aiStep, 350)); return true; };
  if (fuerza >= o.hp && cara.length) return ataca(cara.sort((a, b) => curAtk(b, s) - curAtk(a, s))[0], 'L');   // remate
  const res = iaReserva(), c = planMana(s, o, s.mana - res);
  if (c){ if (!play('e', s.hand.indexOf(c), objetivoAliado(c, s))) (G.aiSkip = G.aiSkip || new Set()).add(c); ui(); later(aiStep); return true; }
  if (res){ if (!iaPoder()) s.pwNo = G.tn; ui(); later(aiStep); return true; }
  const amenaza = o.board.reduce((n, u) => n + curAtk(u, o), 0) >= s.hp - 2 && !guards(s).length;
  let m = null;
  for (const u of listas){
    const a = danoA(u, s, 'L'), vu = valorU(u, s); if (!a || aguarda(u, s, o)) continue;
    const g = guards(o).filter(t => !teme(u, s, t)), cara = g.length ? null : (u.esc ? .75 : 1) * a * (o.hp <= 8 ? 1.9 : 1.15) * (amenaza ? .5 : 1);
    if (cara !== null && (!m || cara > m.v)) m = {u, t:'L', v:cara};
    for (const t of (g.length ? g : o.board.filter(t => !teme(u, s, t) && !intocable(t)))){
      const d = danoA(u, s, t), h = hp(t, o), mata = d >= h, rec = vuelta(u, t, o, !mata), cae = rec >= hp(u, s), vt = valorU(t, o) * (t.esp ? .45 : 1) * (amenaza ? 1.4 : 1);
      const v = (mata ? vt - (d - h) * .15 : vt * .4 * d / h) - (cae ? vu * (u.esp ? .35 : .9) : vu * .3 * rec / hp(u, s)) + (g.length ? 2 : 0);
      if (!m || v > m.v) m = {u, t, v};
    }
  }
  if (m && m.v > -1.5) return ataca(m.u, m.t);
  if (iaPoder()){ ui(); later(aiStep); return true; }
  return false;
}
