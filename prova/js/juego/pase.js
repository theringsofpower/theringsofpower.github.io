/* ---------- Pase de batalla y misiones de la semana ----------
   Una temporada = TEMP. Todo viaja con la cuenta en Progreso:
     'pase' = temporada.versión de los premios:experiencia:premium(0/1):recogidos arriba:recogidos abajo   (los dos últimos, un bit por nivel en hexadecimal)
     'sem'  = semana:avance-avance-avance
   Para la temporada siguiente basta con cambiar TEMP y las dos filas de premios. */
const Pase = (() => {
  const TEMP = {id:1, n:'Temporada 1: El poder de Mordor', v:4, fin:Date.parse('2027-02-10T00:00:00+01:00')};
  const NIVELES = 30, POR = 150, PRECIO = 5000, XP = {encargo:100, gana:75, pierde:40, mision:200, logro:100, senda:100, expe:300}, CON_AMIGOS = 6, REGALO = {c:Personajes.PRECIO, b:Tableros.PRECIO, f:1000, r:1000}, DONDE = {c:'per', b:'tabs', f:'funs', r:'mars'};
  const TIT = {carne:'Carne de catapulta', sombra:'Siervo de la Sombra', heraldo:'Heraldo de Mordor', dones:'Señor de los Dones'};
  /* Premios: p puntos · m mithril · s sobres [facción, cuántos] · e carta Élite a elegir · l Legendaria a elegir · t título · c personaje · f funda · r marco de mazo · b tablero · x carta que solo da el pase */
  const p = n => ({k:'p', n}), m = n => ({k:'m', n}), s = (f, n = 1) => ({k:'s', f, n}), e = {k:'e'}, l = {k:'l'}, t = id => ({k:'t', id}), c = id => ({k:'c', id}), b = id => ({k:'b', id}), f = id => ({k:'f', id}), r = id => ({k:'r', id}), x = id => ({k:'x', id});
  const FILAS = [
    [p(100), s(O), p(150), m(10), e,  p(200), s(Z), t('carne'), m(15), s(O, 2),  p(200), s(N), p(250), m(20), e,  p(250), s(D), p(250), m(25), e,  p(300), s(E), t('sombra'), m(30), r('bronce'),  p(300), s(H), p(400), m(40), l],
    [p(500), s(O, 3), c('mago'), m(30), x(132),  s(Z, 3), f('sello'), m(30), t('heraldo'), l,  s(O, 3), r('hierro'), x(134), e, c('halbrand'),  s(Z, 3), p(500), m(40), f('brujo'), x(133),  s(O, 3), f('ojo'), m(50), l, b('mordor'),  s(Z, 3), p(600), t('dones'), x(131), c('annatar')]];
  const nivelDePremio = (k, id) => 1 + Math.max(...FILAS.map(F => F.findIndex(r => r.k === k && String(r.id) === String(id))));
  const SOB = {[E]:IMG.sobre, [O]:IMG.sobreOscuro, [D]:IMG.sobreEnanos, [N]:IMG.sobreNumenor, [Z]:IMG.sobreNazgul, [H]:IMG.sobreHarfoot}, AR = IMG_DIR + 'pase/';

  /* ---- Estado ---- */
  const lee = () => { const [id, x, pr, a, z] = Progreso.lee('pase').split(':'); const [T, V] = id.split('.'), al = +V === TEMP.v;   // si cambia la versión de los premios se conserva el nivel y se vuelven a recoger
    return +T === TEMP.id ? {x:+x || 0, pr:+pr || 0, r:al ? [parseInt(a, 16) || 0, parseInt(z, 16) || 0] : [0, 0]} : {x:0, pr:0, r:[0, 0]}; };
  const pon = q => Progreso.pon('pase', [TEMP.id + '.' + TEMP.v, q.x, q.pr, q.r[0].toString(16), q.r[1].toString(16)].join(':'));
  const nivelDe = x => Math.min(NIVELES, 1 + Math.floor(x / POR)), abierto = () => Date.now() < TEMP.fin;   // se empieza en el nivel 1, con su premio ya listo
  const cobrado = (q, f, i) => (q.r[f] >>> i & 1) === 1, listo = (q, f, i) => i < nivelDe(q.x) && !cobrado(q, f, i) && (!f || q.pr === 1);
  const pendientes = q => [0, 1].flatMap(f => FILAS[f].map((_, i) => [f, i])).filter(([f, i]) => listo(q, f, i));
  const punto = () => $('forgeGestas').classList.toggle('con-aviso', pendientes(lee()).length > 0);
  const tieneTitulo = id => { const q = lee(), f = [0, 1].find(f => FILAS[f].some(r => r.k === 't' && r.id === id)); return cobrado(q, f, FILAS[f].findIndex(r => r.k === 't' && r.id === id)) || Progreso.lista('ptit').includes(id); };
  function suma(n){
    if (!abierto()) return; const q = lee(), a = nivelDe(q.x); q.x = Math.min((NIVELES - 1) * POR, q.x + n); pon(q); const z = nivelDe(q.x);
    if (z > a) Medalla({tipo:'Pase de batalla', n:`Nivel ${z}`, ico:`<img src="${AR}ojo.webp" alt="">`}); punto(); [10, 30].forEach(m => { if (z >= m) logra('pase' + m); });
  }

  /* ---- Misiones de la semana (cambian el lunes) ----  La primera es siempre de la temporada */
  const DE_TEMP = [['villano', 'Vence 4 veces a Sauron o a Nazganol', 4], ['caza', 'Destruye 25 unidades de Sauron o de Nazganol', 25]];
  const RESTO = [['ganar', 'Gana 8 duelos', 8], ['jugar', 'Termina 12 duelos', 12], ['danio', 'Haz 150 de daño a líderes rivales', 150], ['bajas', 'Destruye 50 unidades enemigas', 50], ['unidades', 'Juega 60 unidades', 60], ['hechizos', 'Juega 20 hechizos o mejoras', 20], ['guardias', 'Juega 15 unidades con Guardia', 15], ['legend', 'Juega 12 cartas legendarias', 12], ['dificil', 'Vence 3 veces a la IA difícil', 3], ['poder', 'Usa 15 veces el poder de tu líder', 15], ['caras', 'Juega 20 cartas de coste 5 o más', 20], ['sobres', 'Abre 8 sobres', 8], ['amigo', 'Termina 2 duelos con amigos', 2]];
  const FIJAS = [['senda', 'Gana 3 duelos en la Senda', 3], ['expe', 'Gana 4 combates en la Expedición', 4]], SEMANALES = 6;   // una de la temporada, estas dos y tres al azar
  const semana = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 3) / 7); };
  function misiones(){
    let q = semana() * 6271 % 2147483647; const r = () => (q = q * 48271 % 2147483647) / 2147483647, R = RESTO.slice(), S = [DE_TEMP[semana() % DE_TEMP.length], ...FIJAS]; r();
    while (S.length < SEMANALES) S.push(R.splice(Math.floor(r() * R.length), 1)[0]);
    const [w, v] = Progreso.lee('sem').split(':'), n = w === semana() + MISV ? v.split('-').map(Number) : [];
    return S.map(([k, t, meta], i) => ({k, t, meta, n:Math.min(meta, n[i] || 0)}));
  }
  function mision(k, n = 1){
    const L = misiones(), x = L.find(y => y.k === k); if (!x || x.n >= x.meta || n <= 0 || !abierto()) return;
    x.n = Math.min(x.meta, x.n + n); Progreso.pon('sem', semana() + MISV + ':' + L.map(y => y.n).join('-'));
    if (x.n >= x.meta){ Medalla({tipo:'Misión cumplida', n:x.t, ico:`<img src="${AR}ojo.webp" alt="">`}); suma(XP.mision); } saveGame();
  }
  oyentes.push((t, x) => {
    if (tuto) return; const red = !!(G && G.red), villano = !red && ['sauron', 'brujo'].includes(selectedOpponent);
    if (t === 'encargo') suma(XP.encargo); else if (t === 'senda' && x.nuevo) suma(XP.senda); else if (t === 'expedicion') suma(XP.expe);
    else if (t === 'muere' && x.k === 'e' && villano) mision('caza');
    else if (t === 'fin'){
      if (red){   // con amigos da lo mismo, hasta CON_AMIGOS duelos al día. Progreso 'ama' = día:cuántos
        const [d, n] = Progreso.lee('ama').split(':'), van = +d === hoy() ? +n || 0 : 0; if (G.misT < 3 || van >= CON_AMIGOS) return; Progreso.pon('ama', `${hoy()}:${van + 1}`); G.exp = x.r === 'p' ? XP.gana : XP.pierde; suma(G.exp); return saveGame();
      }
      if (G.misT >= 3) suma(x.r === 'p' ? XP.gana : XP.pierde);   // rendirse nada más empezar no da experiencia
      if (x.r === 'p'){ if (villano) mision('villano'); if (G.dif) mision('dificil'); } saveGame();
    }
  });

  /* ---- Recoger premios ---- */
  const heroe = id => HEROES.find(h => h.id === id), texto = r => ({p:() => `${r.n} puntos`, m:() => `${r.n} de mithril`, s:() => r.n > 1 ? `${r.n} sobres: ${nomBando(r.f)}` : `Sobre: ${nomBando(r.f)}`, e:() => 'Carta Élite a elegir', l:() => 'Legendaria a elegir', t:() => `Título: ${TIT[r.id]}`, c:() => `Personaje: ${heroe(r.id).n}`, f:() => `Funda: ${Fundas.nombre(r.id)}`, r:() => `Marco: ${Marcos.nombre(r.id)}`, x:() => `Carta: ${byId(r.id).nombre}`, b:() => `Tablero: ${Tableros.nombre(r.id)}`})[r.k]();
  const dibujo = (r, pre) => ({p:() => `<img src="${AR}monedas_${r.n < 300 ? 'pocas' : 'muchas'}.webp" alt="">`, m:() => `<img src="${AR}mithril_${pre ? 2 : 1}.webp" alt="">`, s:() => `<span class="paS n${r.n}">${`<img src="${SOB[r.f]}" alt="">`.repeat(r.n)}</span>`, f:() => `<img src="${Fundas.img(r.id)}" alt="">`, x:() => `<span class="paX">${cardHTML(byId(r.id))}</span>`, r:() => `<img ${Marcos.pinta(r.id + (pre ? '.fuerzas_oscuras' : '.mixto'))} alt="">`, e:() => `<img src="${IMG.dorso('Élite')}" alt="">`, l:() => `<img src="${IMG.dorso('Legendaria')}" alt="">`,
    t:() => '<svg viewBox="0 0 48 30" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M9 6h30v16H9zM9 10H2l4 7-4 7h11v-2M39 10h7l-4 7 4 7H35v-2"/><path d="M15 14h18" stroke-linecap="round"/></svg>', c:() => `<img src="${heroe(r.id).img}" alt="">`, b:() => `<img src="${Tableros.vista(r.id)}" alt="">`})[r.k]();
  const marca = (f, i) => { const q = lee(); if (!listo(q, f, i)) return false; q.r[f] |= 1 << i; pon(q); return true; };
  const gana = (k, n) => { if (k === 'p') SAVE.pts += n; else ponMithril(mithril() + n); };
  /* Aplica un premio que no necesita elegir ni abrir nada. Lo que ya se tenga se cambia por su precio en puntos */
  function da(r){
    if (r.k === 'p' || r.k === 'm') gana(r.k, r.n); /* devuelve true si es algo nuevo que merece celebrarse */
    else if (r.k === 'x'){ if (SAVE.inv[r.id] > 0){ SAVE.pts += 1000; Medalla({tipo:'Ya lo tenías', n:texto(r), ico:`<img src="${AR}monedas_pocas.webp" alt="">`, pts:1000}); return false; } SAVE.inv[r.id] = 1; revisaColeccion(); }
    else if (r.k === 't') Progreso.pon('ptit', [...new Set([...Progreso.lista('ptit'), r.id])].join(','));
    else { const K = DONDE[r.k], L = Progreso.lista(K); if (L.includes(r.id)){ const n = REGALO[r.k]; SAVE.pts += n; Medalla({tipo:'Ya lo tenías', n:texto(r), ico:`<img src="${AR}monedas_pocas.webp" alt="">`, pts:n}); return false; } Progreso.pon(K, [...L, r.id].join(',')); }
    return !'pm'.includes(r.k);
  }
  const alElegir = r => 'el'.includes(r.k), fin = () => { saveGame(); updateBal(); punto(); pinta(); };
  function recoge(f, i){
    const r = FILAS[f][i]; if (!listo(lee(), f, i)) return;
    if (alElegir(r)) return elige(f, i);
    if (!marca(f, i)) return;
    if (r.k === 's'){ saveGame(); punto(); $('opAgain').hidden = true; const antes = packSel; packSel = {faccion:r.f, qty:r.n}; $('opClose').addEventListener('click', () => { packSel = antes; }, {once:true, capture:true}); abreSobres(r.f, r.n); return pinta(); }
    if (da(r)) Fiesta({tipo:'Premio del pase', n:texto(r), img:grande(r, f)}); else { vuela(f, i); snd('sell'); if ('pm'.includes(r.k)) Medalla({tipo:'Premio del pase', n:texto(r), ico:`<img src="${AR}ojo.webp" alt="">`}); } fin();
  }
  const grande = (r, f) => `<div class="k-${r.k}">${dibujo(r, f)}</div>`;
  /* El premio salta de su casilla y se deshace en chispas */
  function vuela(f, i){
    const o = $('paTira').querySelector(`.paC[data-f="${f}"][data-i="${i}"] .paD`); if (!o || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const b = o.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'paVuela k-' + FILAS[f][i].k + (f ? ' pre' : ''); d.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`; d.innerHTML = o.outerHTML + Array.from({length:12}, (_, j) => `<i style="--a:${j * 30 + i * 7}deg;--r:${70 + j * 29 % 50}px"></i>`).join(''); document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
  }
  function todo(){   // lo que se puede dar de golpe; los sobres se abren y las cartas se eligen una a una
    const L = pendientes(lee()).filter(([f, i]) => !alElegir(FILAS[f][i]) && FILAS[f][i].k !== 's'); if (!L.length) return; let P = 0; const B = [];
    L.forEach(([f, i]) => { if (!marca(f, i)) return; const r = FILAS[f][i]; if (r.k === 'p') P += r.n; if (da(r)) B.push([r, f]); else vuela(f, i); });
    if (B.length){ const c = B.findLast(x => x[0].k === 'c') || B.at(-1); Fiesta({tipo:`${L.length} premios recogidos`, n:texto(c[0]), img:grande(...c), minis:B.filter(x => x !== c && x[0].k !== 't').slice(-8).map(x => grande(...x))}); if (P) Medalla({tipo:'Premios del pase', n:'Puntos', ico:`<img src="${AR}monedas_muchas.webp" alt="">`, pts:P}); }
    else snd('legend'), Medalla({tipo:'Premios del pase', n:`${L.length} premios recogidos`, ico:`<img src="${AR}ojo.webp" alt="">`, pts:P}); fin();
  }
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'paDlg'; document.body.appendChild(dlg); let que = null, fac = '', cual = 0;
  function elige(f, i){
    const R = FILAS[f][i].k === 'e' ? 'Élite' : 'Legendaria', cabe = CARDS.filter(c => c.rareza === R && !noSale(c) && copiesOf(c.id) < maxCopiesFor(c.id));
    if (!cabe.length){ if (marca(f, i)){ const n = FORJAR[R]; gana('m', n); Medalla({tipo:'Ya tienes todas', n:`${n} de mithril`, ico:MTH}); fin(); } return; }
    que = [f, i]; if (!cabe.some(c => c.id === cual)) cual = 0; const L = cabe.filter(c => !fac || c.bando === fac); dlg.classList.add('ancho'); dlg.setAttribute('aria-label', 'Elige tu carta');
    dlg.innerHTML = `<h2>Elige tu carta</h2><div class="favF">${['', E, O, D, N, Z, H].map(x => `<button type="button" data-f="${x}" aria-pressed="${x === fac}">${x ? esc(nomBando(x)) : 'Todas'}</button>`).join('')}</div>
      <div class="favL">${L.map(c => `<button type="button" data-c="${c.id}"${c.id === cual ? ' class="sel"' : ''} aria-label="${esc(c.nombre)}">${cardHTML(c)}<em>${copiesOf(c.id)}/${maxCopiesFor(c.id)}</em></button>`).join('') || '<p>Ya tienes todas las de esta facción.</p>'}</div>
      <div class="fd-btns"><button type="button" class="pjSi" data-lleva${cual ? '' : ' disabled'}>Quedármela</button><button type="button" data-no>Cerrar</button></div>`; if (!dlg.open) dlg.showModal();
  }
  function compra(){
    const falta = PRECIO - SAVE.pts, n = nivelDe(lee().x), cuenta = k => FILAS[1].filter(r => r.k === k).length; que = 'compra'; dlg.classList.remove('ancho'); dlg.setAttribute('aria-label', 'Pase premium');
    dlg.innerHTML = `<img class="paEsc" src="${AR}escudo_premium_cerrado.webp" alt=""><h2>Pase premium</h2><p>Abre la fila de abajo hasta el final de la temporada.</p>
      <ul><li>${cuenta('x')} cartas Legendarias de Sauron que solo da el pase</li><li>${cuenta('c')} personajes, ${cuenta('f')} fundas, 1 marco y el tablero de Mordor</li><li>${cuenta('l')} Legendarias y ${cuenta('e')} Élites a elegir</li><li>${FILAS[1].reduce((a, r) => a + (r.k === 's' ? r.n : 0), 0)} sobres y ${FILAS[1].reduce((a, r) => a + (r.k === 'p' ? r.n : 0), 0)} puntos</li><li>Mithril y títulos</li></ul>
      <p class="pjReto">${n > 1 ? `Vas por el nivel ${n}: recibes al momento los premios que ya has pasado.` : 'Los premios se quedan en tu cuenta para siempre.'}</p><p class="pjReto">Se paga con los puntos del juego, nunca con dinero.</p><p class="pjReto">${falta > 0 ? `Te faltan ${falta} puntos. Ganas más jugando partidas.` : `Tienes ${SAVE.pts} puntos.`}</p>
      <div class="fd-btns"><button type="button" class="pjSi" data-si${falta > 0 ? ' disabled' : ''}><span>Mejorar</span> · 🪙 ${PRECIO}</button><button type="button" data-no>Cerrar</button></div>`; if (!dlg.open) dlg.showModal();
  }
  dlg.addEventListener('click', ev => {
    const f = ev.target.closest('[data-f]'), k = ev.target.closest('[data-c]'); if (ev.target === dlg || ev.target.closest('[data-no]')) return dlg.close();
    if (f){ fac = f.dataset.f; snd('click'); return elige(...que); }
    if (k){ cual = +k.dataset.c; snd('swipe'); dlg.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('sel', x === k)); dlg.querySelector('[data-lleva]').disabled = false; return; }
    if (ev.target.closest('[data-lleva]') && cual && Array.isArray(que) && marca(...que)){ SAVE.inv[cual] = (SAVE.inv[cual] || 0) + 1; const id = cual; cual = 0; dlg.close(); Fiesta({tipo:'Carta conseguida', n:byId(id).nombre, img:`<div class="k-x"><span class="paX">${cardHTML(byId(id))}</span></div>`}); revisaColeccion(); return fin(); }
    if (ev.target.closest('[data-si]') && que === 'compra' && SAVE.pts >= PRECIO && !lee().pr){ SAVE.pts -= PRECIO; const q = lee(); q.pr = 1; pon(q); dlg.close(); fin();
      const R = FILAS[1].map((r, i) => [r, i]).filter(([r]) => 'cfrbx'.includes(r.k)); $('paCuerpo').classList.remove('con-premium');
      Fiesta({pase:1, tipo:TEMP.n, n:'Pase premium desbloqueado', boton:'Ver mis premios', img:`<img class="cer" src="${AR}escudo_premium_cerrado.webp" alt=""><img class="abi" src="${AR}escudo_premium_abierto.webp" alt="">`, minis:R.map(([r]) => grande(r, 1)), luego:enciende}); }
  });
  /* Tras la compra: el escudo se abre y la fila premium se enciende casilla a casilla */
  function enciende(){
    centra(); const T = $('paTira'), w = T.querySelector('.paC').offsetWidth || 1, a = Math.floor(T.scrollLeft / w); $('paCuerpo').classList.add('con-premium');
    T.querySelectorAll('.pre').forEach((x, i) => x.style.setProperty('--o', Math.max(0, Math.min(12, i - a)))); T.classList.add('abre'); snd('legend'); setTimeout(() => T.classList.remove('abre'), 2600);
  }
  dlg.addEventListener('close', () => { dlg.innerHTML = ''; que = null; });

  /* ---- Pantalla ---- */
  const can = '<svg class="paCan" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.500" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', ok = '<svg class="paOk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg>';
  function pinta(){
    if (!$('gestas').classList.contains('v-pase')) return;
    const q = lee(), n = nivelDe(q.x), max = n >= NIVELES, x = max ? POR : q.x % POR, dias = Math.ceil((TEMP.fin - Date.now()) / 864e5), facil = pendientes(q).filter(([f, i]) => !alElegir(FILAS[f][i]) && FILAS[f][i].k !== 's').length;
    $('paCab').innerHTML = `<img class="paOjo" src="${AR}ojo.webp" alt=""><div class="paNom"><small>${TEMP.n}</small><h3>Pase de batalla</h3></div>
      <div class="paNiv"><p><b>Nivel ${n} / ${NIVELES}</b><span>${dias > 1 ? `Quedan ${dias} días` : dias === 1 ? 'Último día' : 'Temporada terminada'}</span></p><i><u style="width:${x / POR * 100}%"></u><em>${max ? 'Completado' : `${x} / ${POR} EXP`}</em></i></div>
      ${facil > 1 ? '<button type="button" id="paTodo">Recoger todo</button>' : ''}${q.pr ? '<div class="paPrem ya">Premium activo</div>' : `<button type="button" class="paPrem" data-compra><b>Mejorar a premium</b><span>🪙 ${PRECIO}</span></button>`}`;
    const celda = (r, f, i) => { const y = cobrado(q, f, i), li = listo(q, f, i), ce = f && !q.pr; return `<button type="button" class="paC k-${r.k}${f ? ' pre' : ''}${y ? ' ya' : li ? ' listo' : i >= n ? ' lejos' : ''}${ce ? ' cerr' : ''}" style="grid-row:${f ? 3 : 1};grid-column:${i + 1}" data-f="${f}" data-i="${i}"><span class="paD">${dibujo(r, f)}</span><b>${esc(texto(r))}</b>${y ? ok : ce ? can : ''}${li ? `<em>${r.k === 's' ? 'Abrir' : alElegir(r) ? 'Elegir carta' : 'Recoger'}</em>` : ''}</button>`; };
    const tira = $('paTira'), nivs = Array.from({length:NIVELES}, (_, i) => `<div class="paN${i < n ? ' on' : ''}${i === n - 1 && !max ? ' aqui' : ''}" style="grid-column:${i + 1};--x:${x / POR * 100}%"><span>${i + 1}</span></div>`).join('');
    const a = tira.scrollLeft; tira.innerHTML = FILAS[0].map((r, i) => celda(r, 0, i)).join('') + nivs + FILAS[1].map((r, i) => celda(r, 1, i)).join(''); tira.scrollLeft = a;
    $('paCuerpo').classList.toggle('con-premium', !!q.pr);
    if (!$('paMax').firstChild) { $('paMax').innerHTML = escaparate(); dice(); }
  }
  /* Escaparate de la izquierda, con la composición de Markie: la carta preside con Annatar, el Mago y Halbrand alrededor, debajo las tres fundas y el tesoro sobre el tablero.
     Cada pieza dice qué es al pasar por encima y, al tocarla, lleva a su nivel. */
  const escaparate = () => { const im = u => `<img draggable="false" src="${u}" alt="">`, o = (r, c, x, y, w, g, z, h) => `<button type="button" class="esp ${c}" ${r ? `data-k="${r[0]}" data-id="${r[1]}"` : 'data-k=""'} style="left:${x}%;top:${y}%;width:${w}%;--g:${g}deg;z-index:${z};--t:${(3.6 + z * .37).toFixed(2)}s;--d:-${(z * 1.3).toFixed(1)}s"><span>${h}</span></button>`;
    return `<span class="espLuz" aria-hidden="true"></span><small>Recompensa máxima</small><div class="espC"><span class="espHumo" aria-hidden="true"></span>
      ${o(['b', 'mordor'], 'tab', 49.8, 86.3, 114.2, 0, 1, im(`${IMG_DIR}tableros/mordor_m.webp`))}
      ${o(['c', 'halbrand'], 'pj', 85.3, 46.3, 29.3, 0, 2, im(heroe('halbrand').img))}${o(['x', 131], 'ca', 49.6, 24.5, 62.1, 0, 3, cardHTML(byId(131)))}
      ${o(['c', 'annatar'], 'pj', 81.6, 26.3, 36.6, 0, 4, im(heroe('annatar').img))}${o(['c', 'mago'], 'pj', 18.0, 44.3, 36.3, 0, 4, im(heroe('mago').img))}
      ${o(['f', 'ojo'], 'fu', 21.8, 66.8, 33.6, -11, 5, im(Fundas.img('ojo')))}${o(['f', 'sello'], 'fu', 78.1, 66.8, 33.6, 11, 5, im(Fundas.img('sello')))}${o(['f', 'brujo'], 'fu', 49.8, 63.7, 45.5, 0, 6, im(Fundas.img('brujo')))}
      ${o(null, 'mo', 25.3, 88.7, 45.5, 0, 7, im(AR + 'monedas_muchas.webp'))}${o(null, 'mi', 78.1, 86.9, 24.7, 0, 7, im(AR + 'mithril_2.webp'))}
      ${Array.from({length:10}, (_, i) => `<i aria-hidden="true" style="left:${8 + i * 37 % 86}%;--t:${3.4 + i * .53 % 2.6}s;--d:-${i * .9}s"></i>`).join('')}</div><p id="paQue"></p>`; };
  const dice = z => { const k = z && z.dataset.k, r = k ? {k, id:k === 'x' ? +z.dataset.id : z.dataset.id} : z ? null : {k:'c', id:'annatar'}; $('paQue').innerHTML = r ? `<b>${esc(texto(r))}</b><span>${`Nivel ${nivelDePremio(r.k, r.id)}`}</span>` : '<b>Puntos y mithril</b>'; };
  const lleva = z => { const {k, id} = z.dataset; if (!k) return; const n = nivelDePremio(k, id), f = FILAS[1].some(r => r.k === k && String(r.id) === String(id)) ? 1 : 0, c = $('paTira').querySelector(`.paC[data-f="${f}"][data-i="${n - 1}"]`); if (!c) return; snd('swipe');
    $('paTira').scrollTo({left:c.offsetLeft - ($('paTira').clientWidth - c.offsetWidth) / 2, behavior:'smooth'}); c.classList.remove('mira'); void c.offsetWidth; c.classList.add('mira'); setTimeout(() => c.classList.remove('mira'), 2200); };
  const centra = () => { const c = $('paTira').querySelector('.paC.listo') || $('paTira').querySelector('.paN.aqui') || $('paTira').lastElementChild; if (c) $('paTira').scrollLeft = c.offsetLeft - $('paTira').clientWidth * .25; };
  const barra = (x, xp, pts, w) => `<div class="encargo${x.n >= x.meta ? ' ok' : ''}${w ? ' sem' : ''}"><div><b>${esc(x.t)}</b><i><u style="width:${x.n / x.meta * 100}%"></u></i><small>${x.n >= x.meta ? 'Cumplido' : `${x.n} / ${x.meta}`}</small></div><p><b>+${xp} EXP</b>${pts ? `<small>+${pts} 🪙</small>` : ''}</p></div>`;
  function pintaMisiones(){
    $('encargos').innerHTML = encargosHoy().map(x => barra(x, XP.encargo, ENC_PTS)).join(''); $('semanales').innerHTML = misiones().map(x => barra(x, XP.mision, 0, 1)).join('');
    const d = 7 - (new Date().getDay() + 6) % 7; $('semQueda').textContent = d > 1 ? `Cambian en ${d} días` : 'Cambian mañana';
    $('paComo').textContent = `Cada duelo también suma: ${XP.gana} EXP si ganas y ${XP.pierde} si pierdes. Con amigos también cuenta, hasta ${CON_AMIGOS} duelos al día. Cada capítulo nuevo de la Senda da ${XP.senda}, completar la Expedición ${XP.expe} y cada logro ${XP.logro}.`;
  }
  function pesta(k){
    ['pase', 'logros', 'misiones'].forEach(x => $('gestas').classList.toggle('v-' + x, x === k)); $('dsTabs').querySelectorAll('button').forEach(z => z.setAttribute('aria-pressed', z.dataset.k === k));
    if (k === 'pase'){ pinta(); centra(); } else if (k === 'logros') renderGestas(); else pintaMisiones();
  }
  $('dsTabs').addEventListener('click', ev => { const z = ev.target.closest('[data-k]'); if (z){ snd('click'); pesta(z.dataset.k); } });
  $('gestas').addEventListener('click', ev => {
    if (ev.target.closest('[data-compra]')){ snd('click'); return compra(); } if (ev.target.closest('#paTodo')) return todo();
    const v = ev.target.closest('.esp'); if (v) return lleva(v);
    const z = ev.target.closest('.paC'); if (!z || arr > 6) return; const f = +z.dataset.f, i = +z.dataset.i;
    if (listo(lee(), f, i)) recoge(f, i); else if (z.classList.contains('cerr')){ snd('click'); compra(); }
  });
  /* La tira se mueve con el dedo, la rueda, arrastrando o con las flechas */
  const T = $('paTira'); let x0 = 0, s0 = 0, arr = 0, on = false;
  T.addEventListener('wheel', ev => { if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)){ ev.preventDefault(); T.scrollLeft += ev.deltaY; } }, {passive:false});
  T.addEventListener('pointerdown', ev => { arr = 0; if (ev.pointerType !== 'mouse') return; on = true; x0 = ev.clientX; s0 = T.scrollLeft; }); addEventListener('pointermove', ev => { if (on){ arr = Math.max(arr, Math.abs(ev.clientX - x0)); if (arr > 6) T.scrollLeft = s0 - (ev.clientX - x0); } }); addEventListener('pointerup', () => { on = false; });
  /* Las casillas se inclinan hacia el ratón */
  T.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' || on) return; const z = ev.target.closest('.paC'); if (!z) return; const b = z.getBoundingClientRect(); z.style.setProperty('--ry', ((ev.clientX - b.left) / b.width * 2 - 1).toFixed(2)); z.style.setProperty('--rx', (1 - (ev.clientY - b.top) / b.height * 2).toFixed(2)); });
  const V = $('paMax');
  V.addEventListener('pointerleave', () => dice()); ['pointerover', 'focusin'].forEach(n => V.addEventListener(n, ev => { const z = ev.target.closest('.esp'); if (z) dice(z); }));
  $('paAnt').onclick = () => T.scrollBy({left:-T.clientWidth * .8, behavior:'smooth'}); $('paSig').onclick = () => T.scrollBy({left:T.clientWidth * .8, behavior:'smooth'});
  $('forgeGestas').onclick = () => { revisaColeccion(); $('gestasBal').textContent = `🪙 ${SAVE.pts} puntos`; $('gestasNota').hidden = !!(window.GameBridge && GameBridge.online); show('gestas'); pesta('pase'); };
  new MutationObserver(() => { if ($('menu').classList.contains('show')) punto(); if ($('gestas').classList.contains('show')) $('gestasBal').textContent = `🪙 ${SAVE.pts} puntos`; }).observe($('menu'), {attributes:true, attributeFilter:['class']}); punto();
  TITULOS.splice(-1, 0, ...Object.entries(TIT).map(([id, n]) => ({id:'p' + id, n, d:'Premio del pase de batalla, temporada 1.', ok:() => tieneTitulo(id)})));
  return {abre:() => $('forgeGestas').click(), nivelDePremio, mision, suma, lee, nivelDe, misiones, pesta, punto, PRECIO, FILAS, XP};
})();
