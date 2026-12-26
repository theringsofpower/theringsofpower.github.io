/* ---------- Apertura de sobres ----------
   El sobre cae, tiembla y se rasga de izquierda a derecha; sale luz del color de la mejor carta, las cartas suben
   desde dentro, vuelan a su sitio y se giran una a una. Estilo en css/apertura.css.
   Todas las parejas cerrado/abierto (740×1141) comparten la misma línea de rasgado: RASGADO. */
const RASGADO = [[268,30],[285,34],[315,63],[345,97],[375,132],[405,154],[435,157],[465,156],[495,160],[525,162],[555,164],[585,168],[615,173],[645,181],[675,188],[706,197],[740,204]];
const SOBRES = () => ({[O]:[IMG.sobreOscuro, IMG.sobreAbiertoOscuro], [D]:[IMG.sobreEnanos, IMG.sobreAbiertoEnanos], [N]:[IMG.sobreNumenor, IMG.sobreAbiertoNumenor], [Z]:[IMG.sobreNazgul, IMG.sobreAbiertoNazgul], [H]:[IMG.sobreHarfoot, IMG.sobreAbiertoHarfoot]}[packSel?.faccion] || [IMG.sobre, IMG.sobreAbierto]);
const LUZ = {Legendaria:'255,206,84', 'Élite':'186,130,255', Rara:'112,184,255', 'Común':'255,226,180'};
const sinShow = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('ligero');

/* Chispas y trocitos de papel de plata */
const Chispas = (() => {
  let cv = null, cx = null, L = [], raf = 0, ant = 0;
  const pinta = t => {
    const dt = Math.min(.04, (t - ant) / 1000 || .016); ant = t;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.scale(cv.k, cv.k);
    L = L.filter(p => (p.v -= dt / p.d) > 0);
    for (const p of L){
      p.vy += p.g * dt; p.vx *= 1 - 1.4 * dt; p.vy *= 1 - (p.plata ? 1.6 : 1.1) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.plata){ p.r += p.w * dt; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); const h = p.s * (.25 + .75 * Math.abs(Math.sin(p.r * 1.7))), b = 150 + 100 * Math.abs(Math.cos(p.r * 1.7)) | 0; cx.globalAlpha = Math.min(1, p.v * 3); cx.fillStyle = `rgb(${b},${b},${b + 5})`; cx.fillRect(-p.s / 2, -h / 2, p.s, h); cx.restore(); }
      else { cx.globalCompositeOperation = 'lighter'; const a = Math.min(1, p.v * 2), v = Math.hypot(p.vx, p.vy) || 1, q = Math.min(16, v * .035);
        cx.globalAlpha = a; cx.strokeStyle = `rgb(${p.c})`; cx.lineWidth = p.s; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx / v * q, p.y - p.vy / v * q); cx.stroke();
        cx.globalAlpha = a * .22; cx.lineWidth = p.s * 4; cx.stroke(); cx.globalCompositeOperation = 'source-over'; }
    }
    raf = L.length ? requestAnimationFrame(pinta) : (cx.setTransform(1, 0, 0, 1, 0, 0), cx.clearRect(0, 0, cv.width, cv.height), 0);
  };
  return {
    echa(x, y, n, o = {}){
      if (sinShow()) return;
      if (!cv){ cv = document.createElement('canvas'); cv.id = 'opChispas'; cv.setAttribute('aria-hidden', 'true'); $('opening').appendChild(cv); cx = cv.getContext('2d'); }
      if (!raf){ cv.k = Math.min(devicePixelRatio || 1, 1.5); cv.width = innerWidth * cv.k; cv.height = innerHeight * cv.k; ant = performance.now(); raf = requestAnimationFrame(pinta); }
      const {ang = -Math.PI / 2, ab = Math.PI * 2, v = 260, c = '255,214,130', g = 260, plata = false, d = .8, ancho = 0, alto = 0} = o;
      for (let i = 0; i < n && L.length < 420; i++){ const a = ang + (Math.random() - .5) * ab, k = v * (.35 + Math.random() * .9);
        L.push({x:x + (Math.random() - .5) * ancho, y:y + (Math.random() - .5) * alto, vx:Math.cos(a) * k, vy:Math.sin(a) * k, g, c, plata, v:1, d:d * (.6 + Math.random() * .8), s:plata ? 3 + Math.random() * 6 : 1 + Math.random() * 1.7, r:Math.random() * 6, w:(Math.random() - .5) * 16}); }
    },
    fuera(){ L = []; }
  };
})();

function limpiaApertura(){
  const ov = $('opening'); ov.classList.remove('abriendo'); Chispas.fuera(); const r = $('opRayos'); if (r) r.remove();
  $('opStage').style.display = 'none'; $('opStage').innerHTML = '';
}
const estadoCarta = (c, n, total) => n.fundida ? (total > 3 ? ` 🔥${n.valor}` : ` · FUNDIDA +${n.valor}`) : n.nueva ? (total > 15 ? ' ★' : ' · ¡NUEVA!') : '';
const cartasSobre = (cards, news, mithrilGanado, tapadas) => cards.map((c, i) => { const clase = RAREZA[c.rareza], h = cardHTML(c);
  return `<div class="opc reveal-${clase}${tapadas ? ' tapada' : ''}" data-pack-index="${i}" data-rarity="${clase}" role="button" tabindex="0" aria-label="Ampliar ${esc(c.nombre)}"><div class="opcard">${tapadas ? h.replace('class="flip"', 'class="flip is-back"') : h}</div><div class="oprar r-${clase}">${esc(c.rareza.toUpperCase())}${estadoCarta(c, news[i] || {}, cards.length)}</div></div>`; }).join('')
  + (mithrilGanado ? `<div class="opsold${tapadas ? ' espera' : ''}">🔥 Repetidas fundidas: +${mithrilGanado} de mithril</div>` : '');
function botonesSobre(){
  const q = packSel?.qty || 1; $('opSkip').hidden = true;
  $('opAgain').disabled = SAVE.pts < q * PACK_COST; $('opAgain').textContent = `Abrir otros ${q}`; $('opBtns').style.visibility = 'visible';
  document.querySelectorAll('#opCards .opsold').forEach(e => e.classList.remove('espera'));
}

function openPack(cards, news, mithrilGanado = 0){
  cardsForZoom = cards.slice(); window.__packNews = news; window.__packSold = mithrilGanado;
  const tok = ++opTok, ov = $('opening'), st = $('opStage'), corto = sinShow();
  const luego = (ms, f) => setTimeout(() => { if (tok === opTok && ov.classList.contains('show')) f(); }, ms);
  limpiaApertura(); ov.classList.add('show', 'abriendo'); $('packZoom').classList.remove('show');
  $('opCards').classList.toggle('batch', cards.length > 4); $('opBtns').style.visibility = 'hidden'; $('opSkip').hidden = false;
  $('opCards').innerHTML = cartasSobre(cards, news, mithrilGanado, true);
  const items = [...document.querySelectorAll('#opCards .opc')], mejor = ['Legendaria', 'Élite', 'Rara', 'Común'].find(r => cards.some(c => c.rareza === r)), color = LUZ[mejor];
  items.forEach(e => e.classList.add('dentro'));
  const [cerrado, abierto] = SOBRES(), extra = Math.min(2, (packSel?.qty || 1) - 1);
  ov.style.setProperty('--luz', color); st.style.display = '';
  const rayos = document.createElement('div'); rayos.id = 'opRayos'; rayos.innerHTML = '<i></i><b></b>'; ov.prepend(rayos);
  st.innerHTML = `<div class="apSobre">${[...Array(extra)].map((_, i) => `<img class="apOtro o${i + 1}" src="${cerrado}" alt="">`).join('')}<img class="apAbierto" src="${abierto}" alt=""><img class="apCerrado" src="${cerrado}" alt=""><img class="apTira" src="${cerrado}" alt=""><i class="apFilo"></i></div>`;
  const sobre = st.firstChild, q = s => sobre.querySelector(s), cer = q('.apCerrado'), tira = q('.apTira'), filo = q('.apFilo'), abi = q('.apAbierto');

  /* Sin florituras: gráficos ligeros o movimiento reducido */
  if (corto){
    luego(350, () => { snd('packOpen'); cer.style.opacity = 0; });
    luego(850, () => { st.style.display = 'none'; items.forEach(e => e.classList.remove('dentro')); });
    luego(1100, () => gira(0)); return void 0;
  }

  /* 1 · cae y se carga de luz */
  sobre.animate([{transform:'translateY(-46%) rotate(-7deg) scale(.82)', opacity:0}, {transform:'translateY(3%) rotate(1.2deg) scale(1.02)', opacity:1, offset:.62}, {transform:'none', opacity:1}], {duration:480, easing:'cubic-bezier(.3,.7,.3,1)'});
  luego(470, () => sobre.animate([0, -1.1, 1.1, -1.6, 1.6, -2.1, 2.1, -1.2, 0].map((r, i) => ({transform:`rotate(${r}deg) scale(${1 + i * .006})`})), {duration:460}));
  luego(520, () => rayos.classList.add('carga'));

  /* 2 · se rasga */
  luego(900, () => {
    snd('packOpen'); abi.style.opacity = 1; tira.style.opacity = 1; filo.style.opacity = 1;
    const t0 = performance.now(), T = 560, x0 = RASGADO[0][0], x1 = 740;
    const alto = x => { let i = 1; while (i < RASGADO.length - 1 && RASGADO[i][0] < x) i++; const [a, b] = RASGADO[i - 1], [c, d] = RASGADO[i]; return b + (d - b) * Math.min(1, Math.max(0, (x - a) / (c - a))); };
    const paso = t => {
      if (tok !== opTok || !sobre.isConnected) return;
      const k = Math.min(1, (t - t0) / T), e = k < .16 ? k * .7 : .112 + (k - .16) / .84 * .888, x = x0 + (x1 - x0) * e, y = alto(x), P = n => (n / 7.4).toFixed(2) + '%', Q = n => (n / 11.41).toFixed(2) + '%';
      cer.style.clipPath = `inset(0 0 0 ${P(x)})`;
      tira.style.clipPath = `polygon(${P(x0 - 6)} 0,${P(x)} 0,${P(x)} ${Q(y + 5)},${RASGADO.filter(p => p[0] < x).reverse().map(p => P(p[0]) + ' ' + Q(p[1] + 5)).join(',')})`;
      tira.style.transformOrigin = `${P(x)} ${Q(y)}`; tira.style.transform = `perspective(900px) rotate(${(4 + 27 * e).toFixed(1)}deg) rotateY(${(-34 * Math.sin(e * 2.6)).toFixed(1)}deg)`;
      filo.style.left = P(x); filo.style.top = Q(y);
      const r = sobre.getBoundingClientRect(), px = r.left + r.width * x / 740, py = r.top + r.height * y / 1141;
      Chispas.echa(px, py, 3, {c:color, ang:-2.2, ab:2.2, v:300, d:.6}); if (Math.random() < .45) Chispas.echa(px, py, 1, {plata:true, v:210, g:620, d:1.3});
      if (k < 1) return requestAnimationFrame(paso);
      // la tira sale volando y el sobre queda abierto
      cer.style.opacity = 0; filo.style.opacity = 0;
      tira.animate([{transform:tira.style.transform, opacity:1}, {transform:'perspective(900px) translate(34%,-15%) rotate(78deg) rotateY(-120deg)', opacity:1, offset:.45}, {transform:'perspective(900px) translate(58%,34%) rotate(190deg) rotateY(-260deg)', opacity:0}], {duration:900, easing:'cubic-bezier(.25,.6,.6,1)', fill:'forwards'});
      Chispas.echa(r.left + r.width * .7, r.top + r.height * .13, 46, {c:color, ab:1.9, v:520, d:1, ancho:r.width * .5}); Chispas.echa(r.left + r.width * .72, r.top + r.height * .13, 9, {plata:true, v:330, g:640, d:1.5, ancho:r.width * .5});
      rayos.classList.add('abre'); salen();
    };
    requestAnimationFrame(paso);
  });

  /* 3 · las cartas suben desde dentro y vuelan a su sitio */
  function salen(){
    const n = items.length, cada = Math.min(130, 900 / n), dura = 980, r = sobre.getBoundingClientRect(), cxS = r.left + r.width / 2, cyS = r.top + r.height / 2;
    items.map(e => [e, e.querySelector('.opcard').getBoundingClientRect(), e.getBoundingClientRect()]).forEach(([e, a, b], i) => {
      const s = r.width * .8 / a.width, dx = cxS - (b.left + b.width / 2), dy = cyS - (a.top + a.height / 2), ab = n > 1 ? (i % 3 - 1) * 7 : 0;
      e.style.zIndex = n - i;
      setTimeout(() => { if (tok === opTok){ e.classList.remove('dentro'); if (i < 3 || i % 4 === 0) snd('swipe'); } }, i * cada);
      e.animate([{transform:`translate(${dx}px,${dy}px) scale(${s})`, easing:'cubic-bezier(.2,.75,.35,1)'}, {transform:`translate(${dx + ab * 3}px,${dy - r.height * .5}px) scale(${s * 1.02}) rotate(${ab}deg)`, offset:.42, easing:'cubic-bezier(.55,0,.25,1)'}, {transform:'none'}], {duration:dura, delay:i * cada, fill:'backwards'})
        .onfinish = () => { e.style.zIndex = ''; };
    });
    const cae = cada * (n - 1) + 330;
    luego(cae, () => { rayos.classList.add('fin'); sobre.animate([{transform:'none', opacity:1}, {transform:'translateY(-3%) scale(1.02)', opacity:1, offset:.18}, {transform:'translateY(75%) rotate(5deg) scale(.9)', opacity:0}], {duration:560, easing:'cubic-bezier(.5,0,.8,.5)', fill:'forwards'}).onfinish = () => { if (tok === opTok) st.style.display = 'none'; }; });
    luego(cada * (n - 1) + dura + 160, () => gira(0));
  }

  /* 4 · se giran una a una; las buenas se hacen esperar */
  function gira(i){
    if (i >= items.length) return luego(items.length > 3 ? 500 : 750, botonesSobre);
    const e = items[i], c = cards[i], pocas = items.length <= 3, buena = c.rareza === 'Legendaria' || c.rareza === 'Élite', leg = c.rareza === 'Legendaria';
    const espera = corto || !buena ? 0 : leg ? 780 : 420;
    if (espera) e.classList.add('late');
    luego(espera, () => {
      e.classList.remove('late', 'tapada'); e.querySelector('.flip').classList.remove('is-back'); snd('flip');
      if (!corto) e.querySelector('.opcard').animate([{transform:'none'}, {transform:`translateY(-4%) scale(${leg ? 1.16 : 1.08})`, offset:.4}, {transform:'none'}], {duration:leg ? 900 : 620, easing:'ease-out'});
      luego(corto ? 0 : 260, () => { if (c.rareza !== 'Común') e.classList.add('rarity-hit'); if (leg) snd('legendReveal');
        if (buena){ const r = e.getBoundingClientRect(); Chispas.echa(r.left + r.width / 2, r.top + r.height * .45, leg ? 90 : 34, {c:LUZ[c.rareza], v:leg ? 620 : 380, d:leg ? 1.3 : .8, g:leg ? 180 : 240, ancho:r.width * .9, alto:r.height * .8}); } });
      luego(pocas ? (leg ? 1250 : 720) : leg ? 900 : buena ? 420 : 190, () => gira(i + 1));
    });
  }
}
