/* ---------- Expedición ----------
   Ocho combates seguidos con un mazo que empieza pequeño y crece por el camino. La VIDA se arrastra de un combate a otro; si caes, se acaba.
   Se parte con una reliquia a elegir; tras cada victoria se cogen 2 de 5 cartas (de cualquier facción, sin repetir) y, tras el 2.º, el 4.º y el 6.º combate, otra reliquia. No usa ni gasta la colección.
   El estado viaja con la cuenta en Progreso ('exp', JSON corto; 'expR' = récord y veces completada). Los combates usan el mismo «reto» que la Senda. */
const Expedicion = (() => {
  const ETAPAS = 8, VIDA = 20, CURA = 6, HUIDA = 5, PREMIO = 1000, SOBRES = 2, FACS = [E, O, D, N, Z, H];
  const SOBRE = {[E]:IMG.sobre, [O]:IMG.sobreOscuro, [D]:IMG.sobreEnanos, [N]:IMG.sobreNumenor, [Z]:IMG.sobreNazgul, [H]:IMG.sobreHarfoot}, imgRel = i => `${IMG_DIR}expedicion/reliquia_${i}.webp`;
  const NIVEL = [   // VIDA del rival, recorte del mazo (solo Comunes y Raras), IA difícil, IA que piensa por adelantado
    {hp:12, flojo:1}, {hp:15, flojo:1}, {hp:18, flojo:1, dif:1}, {hp:20, dif:1}, {hp:23, dif:1}, {hp:26, dif:1}, {hp:28, dif:1, sabia:1}, {hp:34, dif:1, sabia:1}];
  const AJUSTE = {[E]:-2, [O]:1, [D]:-2, [N]:0, [Z]:1, [H]:1};   // más o menos VIDA del rival según lo fuerte que arranca cada facción
  const RIV = {
    uruk:['Hueste uruk', 'uruk', 'sauron', 'uruk', 'fondo_arondir'], arondir:['Arondir', 'arondir', 'galadriel', 'arondir', 'fondo_arboles'], extrano:['El Extraño', 'stranger', 'extrano', 'extrano', 'fondo_harfoots'],
    durin:['Durin IV', 'durin_1', 'durin', 'durin', 'fondo_khazad'], adar:['Adar', 'adar', 'sauron', 'adar', 'fondo_valle'], elrond:['Elrond', 'elrond', 'galadriel', 'elrond', 'fondo_valinor'],
    pharazon:['Ar-Pharazôn', 'pharazon', 'pharazon', 'pharazon', 'fondo_numenor'], gilgalad:['Gil-galad', 'gilgalad', 'galadriel', 'gilgalad', 'fondo_valinor'], galadriel:['Galadriel', 'galadriel', 'galadriel', 'galadriel', 'fondo_arboles'],
    brujo:['Nazganol', 'nazgul', 'brujo', 'brujo', 'fondo_gundabad'], balrog:['Balrog', 'balrog', 'sauron', 'balrog', 'fondo_khazad'], sauron:['Sauron', 'sauron_1', 'sauron', 'sauron', 'fondo_sauron']};
  const TRAMOS = [['uruk', 'arondir', 'extrano', 'durin'], ['uruk', 'arondir', 'extrano', 'durin'], ['adar', 'elrond', 'pharazon', 'durin'], ['adar', 'elrond', 'pharazon', 'extrano'], ['gilgalad', 'galadriel', 'pharazon', 'adar'], ['gilgalad', 'galadriel', 'elrond', 'brujo'], ['brujo', 'balrog', 'galadriel'], ['sauron', 'balrog', 'brujo']];
  /* Desde el tercer combate, cada rival trae una regla */
  const REGLAS = [
    {t:'El rival empieza con un Warg 3/1 en el campo.', prep:g => g.e.board.push(ficha(byId(115), 3, 1))},
    {t:'El rival empieza con 1 de maná más.', prep:g => { g.e.max = 1; }},
    {t:'El rival empieza con 1 carta más en la mano.', prep:g => drawC(g.e)},
    {t:'Al empezar cada turno del rival, sus unidades se curan 1.', turno:(g, k) => { if (k === 'e') g.e.board.forEach(u => curaU(u, 1)); }},
    {t:'Cada 3 turnos del rival acude un Orco de Mordor 2/2 a su lado.', turno:(g, k) => { if (k === 'e' && g.nE % 3 === 0 && g.e.board.length < MAXB){ g.e.board.push(ficha(ORCO, 2, 2)); lg('Acude un Orco de Mordor 2/2 al lado del rival'); snd('summon'); } }},
    {t:'Camino helado: cada 3 turnos tuyos, tu líder pierde 1 de VIDA.', turno:(g, k) => { if (k === 'p' && g.nP % 3 === 0 && g.p.hp > 1){ g.p.hp -= 1; fx('p', '-1', 'dmg'); lg('El frío del camino: pierdes 1 de VIDA'); } }}];
  const nueva = x => x.k === 'p' && x.c.tipo === 'Unidad' && G.p.board.find(u => u.c === x.c && u.nw);
  const RELIQUIAS = [   // la imagen es img/expedicion/reliquia_<posición>.webp
    {n:'Manzana del camino', d:'Tras cada victoria recuperas 4 de VIDA más.'},
    {n:'Bendición del Árbol', d:'Empiezas cada combate con 5 de VIDA más.', prep:g => { g.p.hp += 5; }},
    {n:'Mensaje cifrado', d:'Empiezas cada combate con 1 carta más.', prep:g => drawC(g.p)},
    {n:'Fuego del campamento', d:'Empiezas cada combate con 1 de maná más.', prep:g => { g.p.max += 1; }},
    {n:'Amiga de las Águilas', d:'Empiezas cada combate con una Gran Águila 2/3 en el campo.', prep:g => g.p.board.push(ficha(byId(116), 2, 3))},
    {n:'Filo de Narsil', d:'Tus unidades entran con +1 de ATQ.', juega:x => { const u = nueva(x); if (u){ u.atk++; fx(u, '+1 ATQ', 'buf'); } }},
    {n:'Temple del herrero', d:'Tus unidades entran con +1 de VIDA.', juega:x => { const u = nueva(x); if (u){ u.vid++; fx(u, '+0/+1', 'buf'); } }},
    {n:'Farol de Sadoc', d:'Al empezar cada turno tuyo, tu líder se cura 1.', turno:(g, k) => { if (k === 'p') curaL('p', 1); }},
    {n:'Estrella caída', d:'Cada rival empieza con 4 de VIDA menos.', prep:g => { g.e.hp -= 4; }},
    {n:'Palantír agrietado', d:'Cada 2 turnos tuyos robas 1 carta más.', turno:(g, k) => { if (k === 'p' && g.nP % 2 === 0 && g.p.deck.length) drawC(g.p); }},
    {n:'Anillo tentador', d:'Tus unidades entran con +2 de ATQ, pero empiezas cada combate con 4 de VIDA menos.', prep:g => { g.p.hp = Math.max(1, g.p.hp - 4); }, juega:x => { const u = nueva(x); if (u){ u.atk += 2; fx(u, '+2 ATQ', 'buf'); } }},
    {n:'Compañeros de viaje', d:'Al empezar tu 3.er turno acuden dos Pelosos 1/1.', turno:(g, k) => { if (k === 'p' && g.nP === 3) invocaHarfoot(g.p, 2); }},
    {n:'Estrella de Eärendil', d:'La primera unidad que juegas en cada combate entra con +2/+2.', juega:x => { const u = !G.estreno && nueva(x); if (u){ G.estreno = true; u.atk += 2; u.vid += 2; fx(u, '+2/+2', 'buf'); } }},
    {n:'Tormenta en la mano', d:'Al empezar tu 4.º turno, 2 de daño a todas las unidades enemigas.', turno:(g, k) => { if (k === 'p' && g.nP === 4 && g.e.board.length){ g.e.board.forEach(u => { u.dmg += 2; fx(u, '-2', 'dmg'); }); snd('magic'); } }}];

  /* ---- Estado: {s:fase, h:personaje, f:facción, n:combate (0-7), hp, d:[[id,copias]], r:[reliquias], v:[rivales], g:[reglas], o:opciones, k:[cartas cogidas tras cada combate], z:[cartas ya vistas], p:[sobres de premio sin abrir], c:1 si hay un combate a medias} ---- */
  const lee = () => { try { const e = JSON.parse(Progreso.lee('exp') || 'null'); return e && Array.isArray(e.d) && FACS[e.f] && RIV[e.v[e.n]] ? e : null; } catch (x) { return null; } };
  const guarda = e => { Progreso.pon('exp', e ? JSON.stringify(e) : ''); saveGame(); };
  const record = () => { const [m, v] = Progreso.lee('expR').split('-').map(Number); return {mejor:m || 0, veces:v || 0}; };
  const az = n => Math.floor(Math.random() * n), saca = a => a.splice(az(a.length), 1)[0];
  const deFac = f => CARDS.filter(c => c.bando === f && !c.especial && c.id !== GRAN_OLA);
  const mas = (d, id, n) => { const x = d.find(y => y[0] === id); if (x) x[1] += n; else d.push([id, n]); };
  const total = d => d.reduce((n, x) => n + x[1], 0);
  const cuantasDe = (d, id) => (d.find(y => y[0] === id) || [0, 0])[1];
  function mazoSalida(f){   // 15 cartas distintas: diez de tu facción (con una Legendaria), tres neutrales y dos de otros pueblos
    const d = [], L = deFac(FACS[f]), pon = (P, n) => { P = P.filter(c => !cuantasDe(d, c.id)); while (n-- > 0 && P.length) mas(d, saca(P).id, 1); }, u = c => c.tipo === 'Unidad', leg = c => c.rareza === 'Legendaria';
    pon(L.filter(c => leg(c) && u(c)), 1); pon(L.filter(c => !leg(c) && u(c) && c.coste <= 2), 3); pon(L.filter(c => !leg(c) && u(c) && c.coste >= 3 && c.coste <= 4), 3); pon(L.filter(c => !leg(c) && !u(c)), 2); pon(L.filter(c => !leg(c) && u(c)), 10 - total(d));
    pon(CARDS.filter(c => c.bando === NT && u(c) && c.coste <= 3), 3); pon(FACS.filter((_, i) => i !== f).flatMap(deFac).filter(c => u(c) && c.coste <= 3 && ['Común', 'Rara'].includes(c.rareza)), 15 - total(d)); return d;
  }
  function empieza(f, h = heroId){
    const v = []; TRAMOS.forEach(t => { const op = t.filter(x => !v.includes(x)); v.push((op.length ? op : t)[az((op.length ? op : t).length)]); });
    const d = mazoSalida(f), rg = REGLAS.map((_, i) => i), g = TRAMOS.map((_, i) => i < 2 ? -1 : saca(rg)); const e = {s:'reliquia', h, f, n:0, hp:VIDA, d, r:[], v, g, k:[], z:d.map(x => x[0]), c:0}; e.o = ofreceReliquias(e); guarda(e);
  }
  function ofreceCartas(e){   // cinco sin repetir en todo el camino: dos de tu facción, dos de otros pueblos y una neutral
    const op = [], z = e.z = e.z || e.d.map(x => x[0]), otras = FACS.filter((_, i) => i !== e.f), pon = P => {
      const x = Math.random(), r = x < .14 + e.n * .02 ? 'Legendaria' : x < .42 + e.n * .03 ? 'Élite' : x < .78 ? 'Rara' : 'Común'; P = P.filter(c => !z.includes(c.id)); const q = P.filter(c => c.rareza === r), L = q.length ? q : P;
      if (L.length){ const c = L[az(L.length)]; op.push(c.id); z.push(c.id); } }, nt = CARDS.filter(c => c.bando === NT);
    pon(deFac(FACS[e.f])); pon(deFac(FACS[e.f])); for (let i = 0; i < 2; i++) pon(deFac(saca(otras))); pon(nt); while (op.length < 5) pon(FACS.flatMap(deFac));
    return op;
  }
  const ofreceReliquias = e => { const L = RELIQUIAS.map((_, i) => i).filter(i => !e.r.includes(i)); return [saca(L), saca(L), saca(L)]; };

  /* ---- Combate ---- */
  const LIM = f => ({galadriel:IA_ELFOS, sauron:IA_OSCURO, durin:IA_ENANOS, pharazon:IA_NUMENOR, brujo:IA_NAZGUL, extrano:IA_HARFOOT})[f];
  function mazoRival(riv, flojo){
    const m = LIM(riv); if (!flojo) return m; const d = m.filter(([id]) => ['Común', 'Rara'].includes(byId(id).rareza)).map(x => x.slice()); let i = 0;
    while (cuantas(d) < DECK_SIZE && i < 99) d[i++ % d.length][1]++; return d;
  }
  const heroe = e => HEROES.find(x => x.id === e.h) || HEROES.find(x => x.id === heroId);
  function combate(e){   // lo que necesita la partida, con la misma forma que un capítulo de la Senda
    const [quien, img, riv, pw, fondo] = RIV[e.v[e.n]], N = NIVEL[e.n], R = REGLAS[e.g[e.n]], L = e.r.map(i => RELIQUIAS[i]);
    return {exp:true, heroe:heroe(e).id, id:0, n:quien, riv, quien, img:null, foto:PFP + img + '.webp', pw, fondo, hp:N.hp + AJUSTE[FACS[e.f]], dif:!!N.dif, regla:R ? R.t : '', titulo:`Expedición · Combate ${e.n + 1} de ${ETAPAS}`, mazo:mazoRival(riv, N.flojo),
      prep:g => { g.p.deck = mezcla(e.d.flatMap(([id, q]) => Array(q).fill(byId(id)))); g.p.hp = e.hp; g.sabia = !!N.sabia; g.bonus = e.n < 2 ? -100 : 0; if (R && R.prep) R.prep(g); L.forEach(r => r.prep && r.prep(g)); },
      turno:(g, k) => { if (R && R.turno) R.turno(g, k); L.forEach(r => r.turno && r.turno(g, k)); }, juega:x => L.forEach(r => r.juega && r.juega(x))};
  }
  function lucha(){ const e = lee(); if (!e || e.s !== 'ruta') return; e.c = 1; guarda(e); reto = combate(e); selectedOpponent = reto.riv; show('game'); newGame(reto.riv); }
  oyentes.push((t, x) => {
    if (t === 'prepara') document.body.classList.toggle('en-exp', !!(reto && reto.exp));
    if (!reto || !reto.exp) return;
    if (t === 'juega') reto.juega(x);
    else if (t === 'fin'){
      const e = lee(); if (!e) return; e.c = 0; if (x.r === 'draw') return guarda(e);
      const R = record();
      if (x.r === 'p'){
        const llega = Math.max(R.mejor, e.n + 1);
        if (e.n + 1 >= ETAPAS){ e.s = 'gana'; e.hp = G.p.hp; { const L = FACS.slice(); e.p = Array.from({length:SOBRES}, () => FACS.indexOf(saca(L))); } SAVE.pts += PREMIO; G.gain += PREMIO; Progreso.pon('expR', llega + '-' + (R.veces + 1)); guarda(e); updateBal(); return logra('expe'); }
        e.hp = Math.min(VIDA, Math.max(1, G.p.hp) + CURA + (e.r.includes(0) ? 4 : 0)); e.n++; e.s = 'carta'; e.o = ofreceCartas(e); Progreso.pon('expR', llega + '-' + R.veces);
      } else { e.s = 'cae'; e.hp = 0; }
      guarda(e);
    }
  });

  /* ---- Pantalla ---- */
  const caja = $('expCaja'); let fac = 0, lid = '', elegidas = [];
  const foto = v => PFP + RIV[v][1] + '.webp', arte = id => IMG_DIR + RETRATOS[id];
  /* De los Puertos Grises a Mordor. Puntos en píxeles del mapa original (2576×1449); la pantalla enseña el trozo centrado en CEN, ampliado ZOOM (igual que .expFoto en el CSS) */
  const CAMINO = (() => {
    const CEN = [1340, 600], ZOOM = 1.6, pts = [[735, 395], [835, 325], [935, 395], [1050, 325], [1165, 400], [1300, 345], [1425, 425], [1325, 520], [1450, 590], [1372, 688], [1485, 760], [1600, 700], [1610, 865], [1715, 925], [1815, 835], [1960, 880]]
      .map(([x, y]) => [50 + (x - CEN[0]) / 2576 * 100 * ZOOM, 50 + (y - CEN[1]) / 1449 * 100 * ZOOM]);
    const S = [], v = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 12; j++){ const u = j / 12, [a, b, c, d] = [v(i - 1), v(i), v(i + 1), v(i + 2)]; S.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u))); }
    S.push(pts[pts.length - 1]); const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot((S[i][0] - S[i - 1][0]) * 16 / 9, S[i][1] - S[i - 1][1]));
    const en = f => { const d = f * L[L.length - 1]; let i = L.findIndex(l => l >= d); if (i < 1) i = f > 0 ? S.length - 1 : 1; const u = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return [0, 1].map(k => +(S[i - 1][k] + (S[i][k] - S[i - 1][k]) * Math.max(0, Math.min(1, u))).toFixed(2)); };
    return {en, traza:f => 'M' + [...S.filter((_, i) => L[i] < f * L[L.length - 1]).map(q => q.map(n => n.toFixed(2)).join(' ')), en(f).join(' ')].join('L')};
  })();
  /* El camino: rival → carta → rival → carta → reliquia… y el cofre al final. Lo ya andado enseña lo que se consiguió */
  function ruta(e){
    const gana = e.s === 'gana';
    const P = [], reli = (q, ya) => P.push({w:1, y:50, c:'rel', h:q !== undefined, ya, t:q !== undefined ? esc(RELIQUIAS[q].n) : 'Reliquia', x:q !== undefined ? `<img draggable="false" src="${imgRel(q)}" alt="">` : `<img draggable="false" src="${IMG_DIR}expedicion/aro.webp" alt=""><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z"/></svg>`});
    reli(e.r[0], e.n === 0 && e.s === 'reliquia');
    for (let i = 0; i < ETAPAS; i++){
      P.push({w:1.35, y:i % 2 ? 66 : 36, c:'riv' + (i === ETAPAS - 1 ? ' jefe' : ''), h:i < e.n || gana, ya:i === e.n && (e.s === 'ruta' || e.s === 'cae'), t:esc(i <= e.n || gana ? RIV[e.v[i]][0] : 'Rival'),
        x:(i <= e.n || gana ? `<img draggable="false" src="${foto(e.v[i])}" alt="">` : i === ETAPAS - 1 ? `<img class="som" draggable="false" src="${foto(e.v[i])}" alt="">` : `<img draggable="false" src="${IMG_DIR}expedicion/aro.webp" alt=""><i>?</i>`) + `<b>${i + 1}</b>`});
      if (i === ETAPAS - 1) break;
      const k = [].concat((e.k || [])[i] || []).filter(byId), h = i + 1 < e.n || i + 1 === e.n && e.s !== 'carta', ya = i + 1 === e.n && e.s === 'carta';
      P.push({w:1, y:50, c:'car', h, ya, t:k.length ? k.map(q => esc(byId(q).nombre)).join(' · ') : 'Cartas', x:h && !k.length ? '<i>–</i>' : [0, 1].map(j => k[j] ? `<img class="art" draggable="false" src="${arte(k[j])}" alt="">` : h ? '' : `<img draggable="false" src="${IMG.dorsoCarta({bando:NT})}" alt="">`).join('')});
      if (i === 1 || i === 3 || i === 5) reli(e.r[(i + 1) / 2], i + 1 === e.n && e.s === 'reliquia');
    }
    P.push({w:1.3, y:46, c:'cof', h:gana, ya:gana, t:'Premio', x:`<img draggable="false" src="${IMG.sobreOscuro}" alt=""><img draggable="false" src="${IMG.sobre}" alt="">`});
    /* Cada paso cae sobre el camino del mapa, a la distancia que le toca */
    const T = P.reduce((n, p) => n + p.w, 0); let x = 0; P.forEach(p => { p.c0 = x + p.w / 2; x += p.w; }); const c0 = P[0].c0, c1 = P[P.length - 1].c0;
    P.forEach(p => { p.q = CAMINO.en((p.c0 - c0) / (c1 - c0)); });
    const aqui = P.findIndex(p => p.ya), hasta = gana ? 1 : aqui > 0 ? (P[aqui].c0 - c0) / (c1 - c0) : 0;
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="sb" d="${CAMINO.traza(1)}"/><path class="s0" d="${CAMINO.traza(1)}"/>${hasta ? `<path class="s1" d="${CAMINO.traza(hasta)}"/>` : ''}</svg>${P.map(p => `<span class="expN ${p.c}${p.h ? ' hecho' : ''}${p.ya ? ' ya' : ''}" style="left:${p.q[0]}%;top:${p.q[1]}%" title="${p.t}">${p.x}</span>`).join('')}`;
  }
  const chapas = e => e.r.map(i => `<span class="expRel" tabindex="0"><img draggable="false" src="${imgRel(i)}" alt=""><span><b>${esc(RELIQUIAS[i].n)}</b><small>${esc(RELIQUIAS[i].d)}</small></span></span>`).join('');
  const datos = e => `<div class="expDatos"><span class="expVida"><img draggable="false" src="${heroe(e).img}" alt="${esc(heroe(e).n)}"><b>${e.hp}</b><small>VIDA</small></span><button type="button" data-x="mazo">Ver mazo · <b>${total(e.d)}</b></button>${chapas(e)}</div>`;
  /* La misma chapa que en la Senda: antes de partir cambia personaje y mazo; por el camino, solo el personaje */
  const chapa = document.createElement('button'); chapa.type = 'button'; chapa.id = 'expEquipo'; chapa.className = 'equipo'; $('expRec').after(chapa);
  const pintaChapa = e => { chapa.hidden = !!e && ['gana', 'cae'].includes(e.s); const h = e ? heroe(e) : HEROES.find(x => x.id === lid); chapa.innerHTML = `<img src="${h.img}" alt=""><span><small>Juegas con</small><b><span>${esc(h.n)}</span> · <span>${esc(nomBando(FACS[e ? e.f : fac]))}</span></b></span><i>Cambiar</i>`; };
  chapa.onclick = () => { snd('click'); const e = lee(); Equipo.abre({h:() => { const q = lee(); return q ? heroe(q).id : lid; }, usaH:id => { const q = lee(); if (q){ q.h = id; guarda(q); } else lid = id; pinta(); },
    D:e ? null : FACS.map((f, i) => ({id:i, nombre:nomBando(f), clase:factionClass(f)})), d:() => fac, usaD:i => { fac = +i; pinta(); }, clase:() => factionClass(FACS[lee().f]), nota:'En la Expedición el mazo crece contigo por el camino: no se puede cambiar hasta que termine.'}); };
  function pinta(){
    const e = lee(), R = record(); $('expedicion').dataset.vista = !e ? 'lejos' : e.s === 'ruta' ? 'ruta' : 'tenue'; $('expNodos').innerHTML = e ? ruta(e) : ''; $('expRec').textContent = R.veces ? `Completada: ${R.veces}` : R.mejor ? `Récord: ${R.mejor} / ${ETAPAS}` : '';
    if (!e){
      if (!lid || !Personajes.libre(lid)) lid = heroId; const P = PODERES[lid]; caja.className = 'expCaja inicio';
      caja.innerHTML = `<p class="expTxt">Ocho combates seguidos con un mazo pequeño que crece por el camino. Tu VIDA pasa de un combate a otro: si caes, vuelves a empezar.</p>
        <h3><i>1</i> <span>Elige tu personaje</span></h3><div class="expLid">${HEROES.map(h => `<button type="button"${Personajes.cls(h.id)} data-l="${h.id}" aria-pressed="${h.id === lid}"><img draggable="false" src="${h.img}" alt=""><span>${esc(h.n)}</span><small><b>${esc(PODERES[h.id].n)}</b><em>${Personajes.libre(h.id) ? esc(PODERES[h.id].d) : Personajes.pie(h.id)}</em></small>${Personajes.can(h.id)}</button>`).join('')}</div><p class="expPod"><b>${esc(P.n)}</b> <span>${esc(P.d)}</span></p>
        <h3><i>2</i> <span>Elige tu mazo</span></h3><div class="expFacs">${FACS.map((f, i) => `<button type="button" data-f="${i}" aria-pressed="${i === fac}"><img draggable="false" src="${DECK_IMG[factionClass(f)]}" alt=""><span>${esc(nomBando(f))}</span></button>`).join('')}</div>
        <div class="expPie"><p class="expTxt menos">No necesitas tener las cartas: cada expedición te da 15 distintas. Premio al completarla: ${PREMIO} 🪙 y ${SOBRES} sobres.</p><button type="button" class="expGo" data-x="parte">Partir</button></div>`;
    } else if (e.s === 'ruta'){
      const c = combate(e); caja.className = 'expCaja camino';
      caja.innerHTML = datos(e) + `<div class="sendaFicha"><div class="sf-img" style="background-image:url('${IMG_DIR}fondos/${c.fondo}.webp')"><img draggable="false" src="${c.foto}" alt=""><span>${esc(c.quien)}</span></div>
        <div class="sf-txt"><small>Combate ${e.n + 1} de ${ETAPAS}</small><h3>${esc(c.quien)}</h3><p>${e.n === ETAPAS - 1 ? 'El último obstáculo. Después de este, el camino es tuyo.' : e.n < 2 ? 'Los primeros pasos son los más tranquilos. Aprovecha para guardar fuerzas.' : 'El camino se empina. Mira bien la regla antes de entrar.'}</p>
        <p class="regla"><b>El rival tiene ${c.hp} de VIDA</b> <span>${esc(c.regla)}</span></p>
        <div class="sf-pie"><button type="button" class="expDeja" data-x="deja">Abandonar</button><button type="button" data-x="lucha">Combatir</button></div></div></div>`;
    } else if (e.s === 'carta' || e.s === 'reliquia'){
      const k = e.s === 'carta'; caja.className = 'expCaja elige';
      caja.innerHTML = datos(e) + `<h3>${k ? 'Elige 2 cartas para tu mazo' : e.n ? 'Elige una reliquia' : 'Elige una reliquia para el camino'}</h3><div class="expOps ${k ? 'cartas' : 'rels'}">${e.o.map((o, i) => k ? `<button type="button" data-o="${i}" aria-pressed="${elegidas.includes(i)}">${cardHTML(byId(o))}</button>`
        : `<button type="button" data-o="${i}" aria-pressed="${elegidas.includes(i)}"><img draggable="false" src="${imgRel(o)}" alt=""><b>${esc(RELIQUIAS[o].n)}</b><span>${esc(RELIQUIAS[o].d)}</span></button>`).join('')}</div><div class="expPie">${k ? '<button type="button" class="expDeja" data-x="nada">No quiero ninguna</button>' : ''}<button type="button" class="expGo" data-x="coge"${elegidas.length ? '' : ' disabled'}>Elegir</button></div>`;
    } else {
      const g = e.s === 'gana', q = (e.p || []).filter(x => x >= 0).length, cifra = (n, t) => `<span><b>${n}</b><small>${t}</small></span>`; caja.className = 'expCaja fin ' + (g ? 'gana' : 'cae');
      caja.innerHTML = `<div class="expGran" style="--fondo:url('${new URL(IMG_DIR + 'fondos/' + (g ? 'fondo_valinor' : 'fondo_gundabad') + '.webp', location.href)}')">${g ? '<div class="expRayos" aria-hidden="true"></div>' : ''}
        <div class="expHeroe"><img draggable="false" src="${heroe(e).img}" alt="${esc(heroe(e).n)}"></div>
        <div class="expRes"><h3>${g ? '¡Expedición completada!' : 'La expedición termina aquí'}</h3><p>${g ? 'Los ocho rivales han caído. En la Tierra Media se hablará de este camino.' : `${esc(RIV[e.v[e.n]][0])} te cierra el paso. El próximo camino será distinto.`}</p>
          <div class="expCifras">${cifra(`${g ? ETAPAS : e.n} / ${ETAPAS}`, 'combates')}${cifra(total(e.d), 'cartas')}${cifra(e.r.length, 'reliquias')}${g ? cifra(e.hp, 'VIDA') : ''}</div><div class="expDatos">${chapas(e)}</div></div>
        ${g ? `<div class="expBotin"><h4>Tu recompensa</h4><div class="expPremios"><span class="expMon"><i>🪙</i><b>+${PREMIO}</b></span>${(e.p || []).map((f, i) => `<button type="button" class="expSobre${f < 0 ? ' abierto' : ''}" data-p="${i}"${f < 0 ? ' disabled' : ''}><img draggable="false" src="${SOBRE[FACS[f < 0 ? -f - 1 : f]]}" alt=""><span>${f < 0 ? 'Abierto' : 'Abrir'}</span></button>`).join('')}</div></div>` : ''}
        <div class="expPie"><button type="button" class="expDeja" data-x="mazo">Ver mazo · <b>${total(e.d)}</b></button><button type="button" class="expGo" data-x="otra"${q ? ' disabled' : ''}>${q ? 'Abre tus sobres' : 'Nueva expedición'}</button></div></div>`;
    }
    pintaChapa(e); enteras(caja); $('expedicion').scrollTop = 0;
  }
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'expDlg'; document.body.appendChild(dlg);
  dlg.addEventListener('click', ev => { const b = ev.target.closest('[data-d]'); if (ev.target === dlg || (b && b.dataset.d === 'no')) return dlg.close(); if (b && b.dataset.d === 'si'){ dlg.close(); const e = lee(); if (e){ e.s = 'cae'; guarda(e); } pinta(); } });
  const verMazo = e => { dlg.classList.add('ancho'); dlg.innerHTML = `<h2>Tu mazo · <span>${total(e.d)}</span></h2><div class="expMazo">${e.d.slice().sort((a, b) => byId(a[0]).coste - byId(b[0]).coste || a[0] - b[0]).map(([id, n]) => `<div>${cardHTML(byId(id))}${n > 1 ? `<b>×${n}</b>` : ''}</div>`).join('')}</div><div class="fd-btns"><button type="button" data-d="no">Cerrar</button></div>`; dlg.showModal(); };
  caja.addEventListener('click', ev => {
    const e = lee(), f = ev.target.closest('[data-f]'), l = ev.target.closest('[data-l]'), s = ev.target.closest('[data-p]'), o = ev.target.closest('[data-o]'), b = ev.target.closest('[data-x]'), x = b && b.dataset.x;
    if (l){ if (!Personajes.libre(l.dataset.l)){ snd('click'); return Personajes.abre(l.dataset.l, id => { lid = id; pinta(); }); } lid = l.dataset.l; snd('click'); return pinta(); }
    if (s && e && e.s === 'gana'){ const i = +s.dataset.p, x = e.p[i]; if (!(x >= 0)) return; e.p[i] = -x - 1; Progreso.pon('exp', JSON.stringify(e)); $('opAgain').hidden = true; abreSobres(FACS[x], 1); return pinta(); }
    if (f){ fac = +f.dataset.f; snd('click'); return pinta(); }
    if (o){ const i = +o.dataset.o, max = e.s === 'carta' ? 2 : 1; snd('click'); if (elegidas.includes(i)) elegidas = elegidas.filter(q => q !== i); else elegidas = [...elegidas, i].slice(-max); caja.querySelectorAll('[data-o]').forEach(q => q.setAttribute('aria-pressed', elegidas.includes(+q.dataset.o))); caja.querySelector('[data-x=coge]').disabled = !elegidas.length; return; }
    if (!x) return; snd('click');
    if (x === 'parte'){ empieza(fac, lid); pinta(); }
    else if (x === 'lucha') lucha();
    else if (x === 'mazo' && e) verMazo(e);
    else if (x === 'otra'){ guarda(null); pinta(); }
    else if (x === 'deja'){ dlg.classList.remove('ancho'); dlg.innerHTML = '<h2>¿Abandonar la expedición?</h2><p>Perderás el mazo y las reliquias de este camino.</p><div class="fd-btns"><button type="button" data-d="no">Seguir</button><button type="button" data-d="si">Abandonar</button></div>'; dlg.showModal(); }
    else if ((x === 'coge' || x === 'nada') && e){
      if (x === 'coge' && !elegidas.length) return;
      if (e.s === 'carta'){ const L = x === 'coge' ? elegidas.map(i => e.o[i]) : []; (e.k = e.k || [])[e.n - 1] = L; L.forEach(id => mas(e.d, id, 1)); if (e.n === 2 || e.n === 4 || e.n === 6){ e.s = 'reliquia'; e.o = ofreceReliquias(e); } else { e.s = 'ruta'; delete e.o; } }
      else if (e.s === 'reliquia' && x === 'coge'){ e.r.push(e.o[elegidas[0]]); e.s = 'ruta'; delete e.o; }
      elegidas = []; guarda(e); pinta();
    }
  });
  function abre(){
    reto = null; elegidas = []; const e = lee();
    if (e && e.c){ e.c = 0; e.hp = Math.max(1, e.hp - HUIDA); guarda(e); setTimeout(() => aviso(`Dejaste un combate a medias: pierdes ${HUIDA} de VIDA.`), 500); }
    pinta(); show('expedicion'); scrollTo(0, 0);
  }
  const aviso = t => { const a = $('expAviso'); a.textContent = t; a.classList.add('ve'); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove('ve'), 5000); };
  $('expBack').onclick = () => Velo(() => $('forgeSenda').onclick());
  const r = document.createElement('button'); r.type = 'button'; r.id = 'rExp'; $('rAgain').after(r); r.onclick = () => { gid++; ow('reset'); Velo(() => { $('result').className = ''; abre(); }); };
  uiHooks.push(() => { const si = !!(reto && reto.exp); r.hidden = !si; if (si){ $('rSenda').hidden = $('rShop').hidden = true; r.textContent = 'Seguir la expedición'; } $('rAgain').classList.toggle('noexp', si); });

  /* ---- Selector de modos ---- */
  const adelanta = n => { new Image().src = `${IMG_DIR}expedicion/${n}.webp`; };   // el mapa empieza a bajar al abrir los modos, antes de entrar
  $('forgeSenda').onclick = () => { adelanta(innerHeight <= 520 ? 'mapa_p' : 'mapa_g'); const e = lee(); $('modoExpEst').textContent = e && !['gana', 'cae'].includes(e.s) ? `En curso: combate ${e.n + 1} de ${ETAPAS}` : record().mejor ? `Récord: ${record().mejor} / ${ETAPAS}` : 'Nuevo'; $('modoSendaEst').textContent = `★ ${totalEst()} / ${SENDA.length * 3}`; $('modoSenda').classList.toggle('con-aviso', sinReclamar().length > 0); show('modos'); };
  $('modosBack').onclick = returnToForge; $('sendaBack').onclick = () => Velo(() => $('forgeSenda').onclick());
  $('modoSenda').onclick = () => { snd('click'); Velo(() => abrirSenda(), $('modoSenda')); }; $('modoExp').onclick = () => { snd('click'); Velo(abre, $('modoExp')); };
  return {abre, lee, record, combate, empieza, ofreceCartas, mazoSalida, ofreceReliquias, NIVEL, RELIQUIAS, REGLAS, RIV, mas, FACS};
})();
