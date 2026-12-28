/* ---------- Expedición ----------
   Ocho combates seguidos con un mazo que empieza pequeño y crece por el camino. La VIDA se arrastra de un combate a otro; si caes, se acaba.
   Tras cada victoria se elige 1 de 3 cartas y, tras el 2.º, el 4.º y el 6.º combate, además 1 de 3 reliquias. No usa ni gasta la colección.
   El estado viaja con la cuenta en Progreso ('exp', JSON corto; 'expR' = récord y veces completada). Los combates usan el mismo «reto» que la Senda. */
const Expedicion = (() => {
  const ETAPAS = 8, VIDA = 20, CURA = 6, HUIDA = 5, PREMIO = 1000, FACS = [E, O, D, N, Z, H];
  const LIDER = {[E]:GALADRIEL, [O]:SAURON, [D]:DURIN, [N]:PHARAZON, [Z]:BRUJO, [H]:EXTRANO};
  const NIVEL = [   // VIDA del rival, recorte del mazo (solo Comunes y Raras), IA difícil, IA que piensa por adelantado
    {hp:10, flojo:1}, {hp:13, flojo:1}, {hp:15, flojo:1, dif:1}, {hp:17, dif:1}, {hp:18, dif:1}, {hp:20, dif:1}, {hp:22, dif:1, sabia:1}, {hp:26, dif:1, sabia:1}];
  const AJUSTE = {[E]:-1, [O]:1, [D]:3, [N]:-1, [Z]:0, [H]:-3};   // más o menos VIDA del rival según lo fuerte que arranca cada facción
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
  const ico = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const nueva = x => x.k === 'p' && x.c.tipo === 'Unidad' && G.p.board.find(u => u.c === x.c && u.nw);
  const RELIQUIAS = [
    {n:'Pan de lembas', d:'Tras cada victoria recuperas 4 de VIDA más.', i:'<path d="M12 3c5 3 7 6 7 9s-2 6-7 9c-5-3-7-6-7-9s2-6 7-9zM12 7v10M9 10l3 2 3-2"/>'},
    {n:'Cota de mithril', d:'Empiezas cada combate con 5 de VIDA más.', i:'<path d="M8 3 4 6v5h3v10h10V11h3V6l-4-3-4 3z"/>', prep:g => { g.p.hp += 5; }},
    {n:'Mapa del camino', d:'Empiezas cada combate con 1 carta más.', i:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', prep:g => drawC(g.p)},
    {n:'Ascua de la forja', d:'Empiezas cada combate con 1 de maná más.', i:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z"/>', prep:g => { g.p.max += 1; }},
    {n:'Silbato de plata', d:'Empiezas cada combate con una Gran Águila 2/3 en el campo.', i:'<path d="M3 13h9l8-5v4l-6 5a5 5 0 1 1-9 0z"/>', prep:g => g.p.board.push(ficha(byId(116), 2, 3))},
    {n:'Piedra de afilar', d:'Tus unidades entran con +1 de ATQ.', i:'<path d="M5 19 16 8l1-5 4 4-5 1L5 19zM4 14l6 6"/>', juega:x => { const u = nueva(x); if (u){ u.atk++; fx(u, '+1 ATQ', 'buf'); } }},
    {n:'Escudo de roble', d:'Tus unidades entran con +1 de VIDA.', i:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 3v18M4 11h16"/>', juega:x => { const u = nueva(x); if (u){ u.vid++; fx(u, '+0/+1', 'buf'); } }},
    {n:'Frasco de luz', d:'Al empezar cada turno tuyo, tu líder se cura 1.', i:'<path d="M9 3h6M10 3v5l-4 8a4 4 0 0 0 4 5h4a4 4 0 0 0 4-5l-4-8V3M8 14h8"/>', turno:(g, k) => { if (k === 'p') curaL('p', 1); }},
    {n:'Hierbas de athelas', d:'Cada rival empieza con 4 de VIDA menos.', i:'<path d="M12 21V9M12 13c-5 0-7-3-7-7 4 0 7 2 7 7zM12 11c0-5 3-7 7-7 0 4-2 7-7 7z"/>', prep:g => { g.e.hp -= 4; }}];

  /* ---- Estado: {s:fase, f:facción, n:combate (0-7), hp, d:[[id,copias]], r:[reliquias], v:[rivales], g:[reglas], o:opciones, c:1 si hay un combate a medias} ---- */
  const lee = () => { try { const e = JSON.parse(Progreso.lee('exp') || 'null'); return e && Array.isArray(e.d) && FACS[e.f] && RIV[e.v[e.n]] ? e : null; } catch (x) { return null; } };
  const guarda = e => { Progreso.pon('exp', e ? JSON.stringify(e) : ''); saveGame(); };
  const record = () => { const [m, v] = Progreso.lee('expR').split('-').map(Number); return {mejor:m || 0, veces:v || 0}; };
  const az = n => Math.floor(Math.random() * n), saca = a => a.splice(az(a.length), 1)[0];
  const deFac = f => CARDS.filter(c => c.bando === f && !c.especial && c.id !== GRAN_OLA);
  const mas = (d, id, n) => { const x = d.find(y => y[0] === id); if (x) x[1] += n; else d.push([id, n]); };
  const total = d => d.reduce((n, x) => n + x[1], 0);
  const cuantasDe = (d, id) => (d.find(y => y[0] === id) || [0, 0])[1];
  function mazoSalida(f){   // 15 cartas: baratas sobre todo, con mayoría de unidades, y una Legendaria para darle carácter
    const L = deFac(FACS[f]), d = [], pon = (ok, n, tope = 2) => { while (n > 0){ const op = L.filter(c => ok(c) && cuantasDe(d, c.id) < tope); if (!op.length) return; mas(d, op[az(op.length)].id, 1); n--; } };
    const b = c => c.rareza === 'Común' || c.rareza === 'Rara', u = c => c.tipo === 'Unidad';
    pon(c => b(c) && u(c) && c.coste <= 2, 5); pon(c => b(c) && u(c) && c.coste === 3, 3); pon(c => b(c) && u(c) && c.coste >= 4, 3); pon(c => b(c) && !u(c), 3); pon(c => c.rareza === 'Legendaria' && u(c), 1);
    if (total(d) < 15) pon(c => c.rareza === 'Élite', Math.min(4, 15 - total(d)), 1);   // facciones con pocas Comunes: algo más de variedad
    while (total(d) < 15){ const n = CARDS.filter(c => c.bando === NT && c.coste <= 4 && !cuantasDe(d, c.id)); mas(d, n[az(n.length)].id, 1); }
    return d;
  }
  function empieza(f){
    const v = []; TRAMOS.forEach(t => { const op = t.filter(x => !v.includes(x)); v.push((op.length ? op : t)[az((op.length ? op : t).length)]); });
    const rg = REGLAS.map((_, i) => i), g = TRAMOS.map((_, i) => i < 2 ? -1 : saca(rg)); guarda({s:'ruta', f, n:0, hp:VIDA, d:mazoSalida(f), r:[], v, g, c:0});
  }
  const copias = c => c.rareza === 'Élite' || c.rareza === 'Legendaria' ? 1 : 2;
  function ofreceCartas(e){
    const op = [], L = [...deFac(FACS[e.f]), ...CARDS.filter(c => c.bando === NT)];
    while (op.length < 3){
      const x = Math.random(), r = x < .12 + e.n * .02 ? 'Legendaria' : x < .36 + e.n * .03 ? 'Élite' : x < .72 ? 'Rara' : 'Común', nt = Math.random() < .25;
      const p = L.filter(c => !op.includes(c.id) && (nt ? c.bando === NT : c.bando !== NT && c.rareza === r) && cuantasDe(e.d, c.id) + copias(c) <= Math.max(copias(c), maxCopiesFor(c.id))); if (p.length) op.push(p[az(p.length)].id);
    } return op;
  }
  const ofreceReliquias = e => { const L = RELIQUIAS.map((_, i) => i).filter(i => !e.r.includes(i)); return [saca(L), saca(L), saca(L)]; };

  /* ---- Combate ---- */
  const LIM = f => ({galadriel:IA_ELFOS, sauron:IA_OSCURO, durin:IA_ENANOS, pharazon:IA_NUMENOR, brujo:IA_NAZGUL, extrano:IA_HARFOOT})[f];
  function mazoRival(riv, flojo){
    const m = LIM(riv); if (!flojo) return m; const d = m.filter(([id]) => ['Común', 'Rara'].includes(byId(id).rareza)).map(x => x.slice()); let i = 0;
    while (cuantas(d) < DECK_SIZE && i < 99) d[i++ % d.length][1]++; return d;
  }
  function combate(e){   // lo que necesita la partida, con la misma forma que un capítulo de la Senda
    const [quien, img, riv, pw, fondo] = RIV[e.v[e.n]], N = NIVEL[e.n], R = REGLAS[e.g[e.n]], L = e.r.map(i => RELIQUIAS[i]);
    return {exp:true, id:0, n:quien, riv, quien, img:null, foto:PFP + img + '.webp', pw, fondo, hp:N.hp + AJUSTE[FACS[e.f]], dif:!!N.dif, regla:R ? R.t : '', titulo:`Expedición · Combate ${e.n + 1} de ${ETAPAS}`, mazo:mazoRival(riv, N.flojo),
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
        if (e.n + 1 >= ETAPAS){ e.s = 'gana'; e.hp = G.p.hp; SAVE.pts += PREMIO; G.gain += PREMIO; Progreso.pon('expR', llega + '-' + (R.veces + 1)); guarda(e); updateBal(); return logra('expe'); }
        e.hp = Math.min(VIDA, Math.max(1, G.p.hp) + CURA + (e.r.includes(0) ? 4 : 0)); e.n++; e.s = 'carta'; e.o = ofreceCartas(e); Progreso.pon('expR', llega + '-' + R.veces);
      } else { e.s = 'cae'; e.hp = 0; }
      guarda(e);
    }
  });

  /* ---- Pantalla ---- */
  const caja = $('expCaja'); let fac = 0, elegida = -1;
  const foto = v => PFP + RIV[v][1] + '.webp';
  const ruta = e => `<div class="expRuta">${e.v.map((v, i) => { const h = i < e.n || e.s === 'gana', ya = i === e.n && !h; return `<span class="expN${h ? ' hecho' : ya ? ' ya' : ''}">${h || ya ? `<img draggable="false" src="${foto(v)}" alt="${esc(RIV[v][0])}">` : '<i>?</i>'}<b>${i + 1}</b></span>`; }).join('')}</div>`;
  const datos = e => `<div class="expDatos"><span class="expVida"><b>${e.hp}</b><small>VIDA</small></span><button type="button" data-x="mazo">Ver mazo · <b>${total(e.d)}</b></button>${e.r.map(i => `<span class="expRel" tabindex="0" title="${esc(RELIQUIAS[i].d)}">${ico(RELIQUIAS[i].i)}<small>${esc(RELIQUIAS[i].n)}</small></span>`).join('')}</div>`;
  function pinta(){
    const e = lee(), R = record(); $('expRec').textContent = R.veces ? `Completada: ${R.veces}` : R.mejor ? `Récord: ${R.mejor} / ${ETAPAS}` : '';
    if (!e){
      caja.className = 'expCaja inicio';
      caja.innerHTML = `<p class="expTxt">Ocho combates seguidos con un mazo pequeño que crece por el camino. Tu VIDA se arrastra de un combate a otro: si caes, vuelves a empezar.</p>
        <h3>Elige tu facción</h3><div class="expFacs">${FACS.map((f, i) => `<button type="button" data-f="${i}" aria-pressed="${i === fac}"><img draggable="false" src="${LIDER[f]}" alt=""><span>${esc(nomBando(f))}</span></button>`).join('')}</div>
        <p class="expTxt menos">No necesitas tener las cartas: cada expedición te da un mazo distinto. Premio al completarla: ${PREMIO} 🪙</p><button type="button" class="expGo" data-x="parte">Partir</button>`;
    } else if (e.s === 'ruta'){
      const c = combate(e); caja.className = 'expCaja';
      caja.innerHTML = ruta(e) + datos(e) + `<div class="sendaFicha"><div class="sf-img" style="background-image:url('${IMG_DIR}fondos/${c.fondo}.webp')"><img draggable="false" src="${c.foto}" alt=""><span>${esc(c.quien)}</span></div>
        <div class="sf-txt"><small>Combate ${e.n + 1} de ${ETAPAS}</small><h3>${esc(c.quien)}</h3><p>${e.n === ETAPAS - 1 ? 'El último obstáculo. Después de este, el camino es tuyo.' : e.n < 2 ? 'Los primeros pasos son los más tranquilos. Aprovecha para guardar fuerzas.' : 'El camino se empina. Mira bien la regla antes de entrar.'}</p>
        <p class="regla"><b>El rival tiene ${c.hp} de VIDA</b> <span>${esc(c.regla)}</span></p>
        <div class="sf-pie"><button type="button" class="expDeja" data-x="deja">Abandonar</button><button type="button" data-x="lucha">Combatir</button></div></div></div>`;
    } else if (e.s === 'carta' || e.s === 'reliquia'){
      const k = e.s === 'carta'; caja.className = 'expCaja elige';
      caja.innerHTML = ruta(e) + datos(e) + `<h3>${k ? 'Elige una carta para tu mazo' : 'Elige una reliquia'}</h3><div class="expOps ${k ? 'cartas' : 'rels'}">${e.o.map((o, i) => k ? `<button type="button" data-o="${i}" aria-pressed="${i === elegida}">${cardHTML(byId(o))}<small>${copias(byId(o)) === 2 ? '2 copias' : '1 copia'}</small></button>`
        : `<button type="button" data-o="${i}" aria-pressed="${i === elegida}">${ico(RELIQUIAS[o].i)}<b>${esc(RELIQUIAS[o].n)}</b><span>${esc(RELIQUIAS[o].d)}</span></button>`).join('')}</div><div class="expPie">${k ? '<button type="button" class="expDeja" data-x="nada">No quiero ninguna</button>' : ''}<button type="button" class="expGo" data-x="coge"${elegida < 0 ? ' disabled' : ''}>Elegir</button></div>`;
    } else {
      const g = e.s === 'gana'; caja.className = 'expCaja fin';
      caja.innerHTML = ruta(e) + `<h3 class="expFin">${g ? 'Has llegado al final del camino' : 'La expedición termina aquí'}</h3><p class="expTxt">${g ? `Ocho rivales vencidos. Te llevas ${PREMIO} 🪙.` : `Has vencido ${e.n} de ${ETAPAS} combates. El próximo camino será distinto.`}</p>${datos(e)}<button type="button" class="expGo" data-x="otra">Nueva expedición</button>`;
    }
  }
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'expDlg'; document.body.appendChild(dlg);
  dlg.addEventListener('click', ev => { const b = ev.target.closest('[data-d]'); if (ev.target === dlg || (b && b.dataset.d === 'no')) return dlg.close(); if (b && b.dataset.d === 'si'){ dlg.close(); const e = lee(); if (e){ e.s = 'cae'; guarda(e); } pinta(); } });
  const verMazo = e => { dlg.classList.add('ancho'); dlg.innerHTML = `<h2>Tu mazo · <span>${total(e.d)}</span></h2><div class="expMazo">${e.d.slice().sort((a, b) => byId(a[0]).coste - byId(b[0]).coste || a[0] - b[0]).map(([id, n]) => `<div>${cardHTML(byId(id))}<b>×${n}</b></div>`).join('')}</div><div class="fd-btns"><button type="button" data-d="no">Cerrar</button></div>`; dlg.showModal(); };
  caja.addEventListener('click', ev => {
    const e = lee(), f = ev.target.closest('[data-f]'), o = ev.target.closest('[data-o]'), b = ev.target.closest('[data-x]'), x = b && b.dataset.x;
    if (f){ fac = +f.dataset.f; snd('click'); return pinta(); }
    if (o){ elegida = +o.dataset.o; snd('click'); caja.querySelectorAll('[data-o]').forEach(q => q.setAttribute('aria-pressed', q === o)); caja.querySelector('[data-x=coge]').disabled = false; return; }
    if (!x) return; snd('click');
    if (x === 'parte'){ empieza(fac); pinta(); }
    else if (x === 'lucha') lucha();
    else if (x === 'mazo' && e) verMazo(e);
    else if (x === 'otra'){ guarda(null); pinta(); }
    else if (x === 'deja'){ dlg.classList.remove('ancho'); dlg.innerHTML = '<h2>¿Abandonar la expedición?</h2><p>Perderás el mazo y las reliquias de este camino.</p><div class="fd-btns"><button type="button" data-d="no">Seguir</button><button type="button" data-d="si">Abandonar</button></div>'; dlg.showModal(); }
    else if ((x === 'coge' || x === 'nada') && e){
      if (x === 'coge' && elegida < 0) return;
      if (e.s === 'carta'){ if (x === 'coge') mas(e.d, e.o[elegida], copias(byId(e.o[elegida]))); if (e.n === 2 || e.n === 4 || e.n === 6){ e.s = 'reliquia'; e.o = ofreceReliquias(e); } else { e.s = 'ruta'; delete e.o; } }
      else if (e.s === 'reliquia' && x === 'coge'){ e.r.push(e.o[elegida]); e.s = 'ruta'; delete e.o; }
      elegida = -1; guarda(e); pinta();
    }
  });
  function abre(){
    reto = null; elegida = -1; const e = lee();
    if (e && e.c){ e.c = 0; e.hp = Math.max(1, e.hp - HUIDA); guarda(e); setTimeout(() => aviso(`Dejaste un combate a medias: pierdes ${HUIDA} de VIDA.`), 500); }
    pinta(); show('expedicion'); scrollTo(0, 0);
  }
  const aviso = t => { const a = $('expAviso'); a.textContent = t; a.classList.add('ve'); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove('ve'), 5000); };
  $('expBack').onclick = () => show('modos');
  const r = document.createElement('button'); r.type = 'button'; r.id = 'rExp'; $('rAgain').after(r); r.onclick = () => { gid++; ow('reset'); $('result').className = ''; abre(); };
  uiHooks.push(() => { const si = !!(reto && reto.exp); r.hidden = !si; if (si){ $('rSenda').hidden = $('rShop').hidden = true; r.textContent = 'Seguir la expedición'; } $('rAgain').classList.toggle('noexp', si); });

  /* ---- Selector de modos ---- */
  $('forgeSenda').onclick = () => { const e = lee(); $('modoExpEst').textContent = e && !['gana', 'cae'].includes(e.s) ? `En curso: combate ${e.n + 1} de ${ETAPAS}` : record().mejor ? `Récord: ${record().mejor} / ${ETAPAS}` : 'Nuevo'; $('modoSendaEst').textContent = `★ ${totalEst()} / ${SENDA.length * 3}`; $('modoSenda').classList.toggle('con-aviso', sinReclamar().length > 0); show('modos'); };
  $('modosBack').onclick = returnToForge; $('sendaBack').onclick = () => $('forgeSenda').onclick();
  $('modoSenda').onclick = () => { snd('click'); abrirSenda(); }; $('modoExp').onclick = () => { snd('click'); abre(); };
  return {abre, lee, combate, empieza, ofreceCartas, mazoSalida, ofreceReliquias, NIVEL, RELIQUIAS, REGLAS, RIV, mas, copias, FACS};
})();
