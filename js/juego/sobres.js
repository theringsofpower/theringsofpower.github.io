/* ---------- Puntos y sobres ----------
   De momento todo se guarda en este navegador (localStorage); más adelante
   irá a la cuenta del usuario. Empiezas con 2.200 puntos para abrir sobres y probar suerte.   */
const SAVE_KEY = 'anillos_guardado';
const PUNTOS_INICIO = 2200, PUNTOS_GANAR = 200, PUNTOS_PERDER = 100;
const PACK_COST = 200, PACK_CARDS = 3;
const PACK_BATCHES = [1, 5, 10]; // cantidades disponibles para cada facción
/* Probabilidades de los sobres.
   PESO es el reparto base. Una rareza con menos de 3 cartas en la facción pesa menos (si no, saldría siempre la misma),
   así que al añadir cartas nuevas los porcentajes se recalculan solos. Lo que enseña la tienda es lo que se aplica. */
const PESO = {'Común':50, 'Rara':30, 'Élite':15, 'Legendaria':5};
const SIN_LEGENDARIA = 12;                 // tras 12 sobres seguidos sin ninguna Legendaria, el siguiente trae una
let SAVE = {pts: PUNTOS_INICIO, inv: {}, decks: [], sel: 'elfos', starterGrantV1: true};
/* [SUPABASE-HOOK 1] El progreso ya NO se carga ni se guarda en localStorage:
   - Invitado = modo prueba (sin guardado).
   - Con cuenta, js/auth-ui.js carga SAVE desde Supabase (GameBridge.applySave) y js/persistence.js lo sincroniza.
   - El guardado antiguo (clave SAVE_KEY) NO se borra: solo se lee para ofrecer migrarlo a la cuenta. */
const saveGame = () => { window.GameBridge && GameBridge.notifySave(); };

// La entrada como invitado crea SIEMPRE una partida limpia, con sus 2.200 puntos.
let guestEntryRunning = false;
/* [SUPABASE-HOOK 2] La entrada cinematográfica a la forja es común al modo prueba y a las cuentas (GameBridge.enterMenu). */
function enterMenuCinematic(note){
  if (guestEntryRunning) return;
  guestEntryRunning = true;
  try { updateBal(); }
  catch (err) { console.warn('No se pudo actualizar el HUD inicial:', err); }

  // La verja se abre hacia los lados, la cámara cruza el arco y, tras una llamarada, aparece la forja.
  const ph = $('prehome'), veil = $('cinematicVeil'), corto = matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('ligero') || !ph.classList.contains('show');
  const T = corto ? 0 : 1500;   // lo que tarda la verja
  document.querySelectorAll('dialog.pergamino[open]').forEach(d => d.close());
  if (corto) ph.classList.add('cinematic-exit'); else { ph.classList.add('abre'); snd('shield'); setTimeout(() => snd('slide'), 260); }
  setTimeout(() => { veil.classList.remove('play'); void veil.offsetWidth; veil.classList.add('play'); }, T);
  setTimeout(() => {
    show('menu');
    const menu = $('menu');
    menu.classList.add('arriving');
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.remove('arriving')));
    if (note) $('welcomeNote').textContent = note;
  }, T + 640);
  setTimeout(() => {
    veil.classList.remove('play');
    ph.classList.remove('cinematic-exit', 'abre');
    guestEntryRunning = false;
  }, T + 1900);
}
function startGuestGame(){
  if (guestEntryRunning) return;
  /* Invitado: como no se guarda nada, prueba el juego entero. Todas las cartas de las cuatro facciones, al máximo de copias. */
  const giftInv = {}; CARDS.forEach(c => { giftInv[c.id] = maxCopiesFor(c.id); });
  SAVE = {pts: PUNTOS_INICIO, inv: giftInv, decks: [], sel: 'elfos', starterGrantV1: true, invitado: true};   // modo prueba: partida nueva, sin guardado
  enterMenuCinematic('Modo prueba: tu progreso NO se guarda. Tienes todas las cartas y un mazo completo de cada facción.');
}
$('btnGuest').onclick = startGuestGame;
/* [SUPABASE-HOOK 3] #btnLogin y #btnRegister los conecta js/auth-ui.js (no poner aquí otros onclick). */
saveGame();
const packPool = faction => CARDS.filter(c => c.bando === faction);
const GRAN_OLA = 53, GRAN_OLA_PROB = 0.004;   // La Gran Ola: 0,4 % por carta; en 10 sobres de Númenor sale al menos una (ver buyPack)
const poolRareza = (faction, r) => packPool(faction).filter(c => c.rareza === r && !c.especial);
function oddsDe(faction){
  const w = Object.entries(PESO).map(([r, p]) => [r, p * Math.min(1, poolRareza(faction, r).length / 3)]), tot = w.reduce((n, x) => n + x[1], 0);
  return w.map(([r, p]) => [r, p / tot * 100]).filter(x => x[1] > 0);
}
/* minimo: 'Rara' = nada de comunes (cada sobre lleva al menos una Rara o mejor) · 'Legendaria' = garantizada */
function pullCard(faction, excluded = new Set(), counts = SAVE.inv, minimo = ''){
  if (faction === N && !excluded.has(GRAN_OLA) && Math.random() < GRAN_OLA_PROB) return byId(GRAN_OLA);
  const ord = r => RAR_ORD[r], libres = r => poolRareza(faction, r).filter(c => !excluded.has(c.id));
  const odds = oddsDe(faction).filter(([r]) => (!minimo || ord(r) >= ord(minimo)) && libres(r).length), tot = odds.reduce((n, x) => n + x[1], 0);
  let x = Math.random() * tot, rar = odds[odds.length - 1][0];
  for (const [r, p] of odds){ if (x < p){ rar = r; break; } x -= p; }
  /* Dentro de la rareza, un empujón a las que faltan: 3 si no la tienes, 2 si te caben más copias, 1 si ya vas completo */
  const pool = libres(rar).map(c => [c, (counts[c.id] || 0) === 0 ? 3 : (counts[c.id] || 0) < maxCopiesFor(c.id) ? 2 : 1]);
  let y = Math.random() * pool.reduce((n, p) => n + p[1], 0);
  for (const [c, p] of pool){ if (y < p) return c; y -= p; }
  return pool[0][0];
}
const poolList = (faction = E) => packPool(faction).sort((a, b) => RAR_ORD[a.rareza] - RAR_ORD[b.rareza] || a.id - b.id);
const RAR_ORD = {'Común':0,'Rara':1,'Élite':2,'Legendaria':3};
function updateBal(){ ['menuBal', 'shopBal'].forEach(id => { const el = $(id); if (el) el.textContent = `🪙 ${SAVE.pts} puntos`; }); $('menuDeck').textContent = `Mazo para jugar: ${activeDeck().nombre}`; }

let packSel = null, opTok = 0;
function renderShop(){
  updateBal(); if (!packSel) packSel = {faccion:E, qty:1};
  const choices = [{f:E,title:'Elfos',cls:'elf',img:IMG.sobre,desc:'Cartas de los pueblos élficos'},{f:O,title:'Oscuridad',cls:'dark',img:IMG.sobreOscuro,desc:'Cartas de las Fuerzas Oscuras'},{f:D,title:'Enanos',cls:'dwarf',img:IMG.sobreEnanos,desc:'Los clanes y reyes de Khazad-dûm'},{f:N,title:'Númenor',cls:'numenor',img:IMG.sobreNumenor,desc:'Los reyes marinos de Númenor'},{f:Z,title:'Nazgûl',cls:'nazgul',img:IMG.sobreNazgul,desc:'Los Nueve, esclavos de los anillos'}];
  const available = choices.map(x => `<div class="packChoice ${x.cls}${packSel?.faccion===x.f ? ' sel' : ''}" data-f="${x.f}"><img draggable="false" src="${x.img}" alt="Sobre ${x.title}"><b>${x.title}</b><small>${x.desc}</small><div class="packQtys">${PACK_BATCHES.map(q => `<button class="${packSel?.faccion===x.f && packSel?.qty===q?'sel':''}" data-faction="${x.f}" data-qty="${q}" aria-pressed="${packSel?.faccion===x.f && packSel?.qty===q}">${q}</button>`).join('')}</div><small>🪙 ${PACK_COST} / sobre</small></div>`).join('');
  // Por ahora solo se muestran los tres sobres principales.
  $('packs').innerHTML = available;
  const faction = packSel?.faccion || E;
  $('shopTodas').hidden = !SAVE.invitado;
  if (!$('pool').dataset.faction || $('pool').dataset.faction !== faction){ $('pool').dataset.faction = faction; $('pool').innerHTML = poolList(faction).map(c => `<button class="pthumb pr-${RAREZA[c.rareza]}" data-id="${c.id}" aria-label="${esc(c.nombre)} (${esc(c.rareza)})">${cardHTML(c)}</button>`).join(''); }
  $('odds').textContent = 'Probabilidad por carta: ' + oddsDe(faction).map(([n, p]) => `${n} ${Math.round(p)}%`).join(' · ') + ' · Al menos una Rara o mejor en cada sobre' + (faction === N ? ' · La Gran Ola es muy difícil de conseguir (al comprar 10 sobres de Númenor, al menos 1 es segura)' : '');
  const qty = packSel?.qty || 1;
  $('packCant').innerHTML = PACK_BATCHES.map(q => `<button type="button" data-q="${q}" class="${q === qty ? 'sel' : ''}" aria-pressed="${q === qty}">×${q}</button>`).join('');
  const cost = qty * PACK_COST, falta = cost - SAVE.pts;
  $('btnBuy').textContent = `Comprar ${qty} ${qty === 1 ? 'sobre' : 'sobres'} · 🪙 ${cost}`;
  $('btnBuy').disabled = !packSel || falta > 0;
  $('shopMsg').textContent = falta > 0 ? `Te faltan ${falta} puntos. Juega una partida: +${PUNTOS_PERDER} si pierdes, +${PUNTOS_GANAR} si ganas.` : !packSel ? 'Elige facción y cantidad.' : `Abrirás ${qty} sobres de ${faction} y recibirás ${qty * PACK_CARDS} cartas.`;
}
$('packCant').onclick = e => { const b = e.target.closest('[data-q]'); if (b){ packSel.qty = +b.dataset.q; snd('click'); renderShop(); } };
$('btnPool').onclick = e => { e.stopPropagation(); $('shop').classList.toggle('hoja'); };
$('shop').addEventListener('click', e => { if (!e.target.closest('.poolbox') || e.target.closest('.hojaX')) $('shop').classList.remove('hoja'); });
$('packs').onclick = e => { const b = e.target.closest('button[data-faction]'), c = e.target.closest('.packChoice'); if (!c || !b && c.dataset.f === packSel.faccion) return; packSel = b ? {faccion:b.dataset.faction, qty:+b.dataset.qty} : {faccion:c.dataset.f, qty:packSel.qty}; $('pool').dataset.faction = ''; renderShop(); };
// Si una imagen del sobre no carga, se ve un icono en su lugar
$('packs').addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; }, true);

function buyPack(){
  if (!packSel) return;
  const qty = packSel.qty, faction = packSel.faccion, cost = qty * PACK_COST;
  if (SAVE.pts < cost) return;
  SAVE.pts -= cost;

  const cards = [], news = [];
  let mithrilGanado = 0, olaSalida = false, racha = +Progreso.lee('racha') || 0;
  const forzada = (faction === N && qty >= 10) ? {p: Math.floor(Math.random() * qty), s: Math.floor(Math.random() * PACK_CARDS)} : null;   // garantía: 10 sobres de Númenor = mínimo 1 Gran Ola
  // Se generan los sobres de dos en dos: no pueden contener dos copias
  // de la misma carta. La protección de cartas nuevas se aplica en cada sobre.
  for (let p = 0; p < qty; p++) {
    const usadasEnSobre = new Set(); let buena = false, leg = false;
    for (let slot = 0; slot < PACK_CARDS; slot++) {
      const ultima = slot === PACK_CARDS - 1;
      let c = pullCard(faction, usadasEnSobre, SAVE.inv, ultima && !leg && racha >= SIN_LEGENDARIA ? 'Legendaria' : ultima && !buena ? 'Rara' : '');
      if (forzada && forzada.p === p && forzada.s === slot && !olaSalida && !usadasEnSobre.has(GRAN_OLA)) c = byId(GRAN_OLA);
      if (c.id === GRAN_OLA) olaSalida = true;
      usadasEnSobre.add(c.id); if (c.rareza !== 'Común') buena = true; if (c.rareza === 'Legendaria') leg = true;
      cards.push(c);

      const actuales = SAVE.inv[c.id] || 0;
      const nu = (legacyBase() ? !ACTIVAS.has(c.id) : true) && actuales === 0;
      if (actuales >= maxCopiesFor(c.id)) {          // no cabe en ningún mazo: se funde sola
        const valor = FUNDIR[c.rareza]; mithrilGanado += valor;
        news.push({nueva:false, fundida:true, valor});
      } else {
        SAVE.inv[c.id] = actuales + 1;
        news.push({nueva:nu, fundida:false, valor:0});
      }
    }
    racha = leg ? 0 : racha + 1;
  }
  Progreso.pon('racha', racha); if (mithrilGanado) ponMithril(mithril() + mithrilGanado);
  saveGame(); updateBal();
  snd('buy'); if (mithrilGanado > 0) setTimeout(() => snd('sell'), 700);
  suceso('sobre', {qty, cards});
  openPack(cards, news, mithrilGanado);
}
let cardsForZoom = [];
function renderOpenedCards(cards, news, mithrilGanado = 0, tok = opTok){
  if (tok !== opTok) return;
  $('opStage').style.display = 'none';
  $('opSkip').hidden = true;
  $('packZoom').classList.remove('show'); $('packZoomCard').innerHTML = '';
  $('opCards').innerHTML = cards.map((c, i) => { const n = news[i] || {}; const clase = RAREZA[c.rareza]; const estado = n.fundida ? (cards.length > 3 ? ` 🔥${n.valor}` : ` · FUNDIDA +${n.valor}`) : n.nueva ? (cards.length > 15 ? ' ★' : ' · ¡NUEVA!') : ''; return `<div class="opc reveal-${clase}" data-pack-index="${i}" data-rarity="${clase}" role="button" tabindex="0" aria-label="Ampliar ${esc(c.nombre)}"><div class="opcard">${cardHTML(c)}</div><div class="oprar r-${clase}">${esc(c.rareza.toUpperCase())}${estado}</div></div>`; }).join('') + (mithrilGanado ? `<div class="opsold">🔥 Repetidas fundidas: +${mithrilGanado} de mithril</div>` : '');
  $('opCards').querySelectorAll('.opc').forEach(item => { if (!item.classList.contains('reveal-comun')) item.classList.add('rarity-hit'); });
  const cost = (packSel?.qty || 1) * PACK_COST;
  $('opAgain').disabled = SAVE.pts < cost;
  $('opAgain').textContent = `Abrir otros ${packSel?.qty || 1}`;
  $('opBtns').style.visibility = 'visible';
}
function openPack(cards, news, mithrilGanado = 0){
  cardsForZoom = cards.slice();
  window.__packNews = news; window.__packSold = mithrilGanado;
  const tok = ++opTok, ov = $('opening'), ok = () => tok === opTok;
  ov.classList.add('show'); $('opCards').innerHTML = ''; $('opCards').classList.toggle('batch', cards.length > 4); $('opBtns').style.visibility = 'hidden'; $('opSkip').hidden = false;
  const fb = "this.outerHTML='<div class=opk-fb>🎴</div>'";
  const packClosed = packSel?.faccion === O ? IMG.sobreOscuro : packSel?.faccion === D ? IMG.sobreEnanos : packSel?.faccion === N ? IMG.sobreNumenor : packSel?.faccion === Z ? IMG.sobreNazgul : IMG.sobre;
  const packOpened = packSel?.faccion === O ? IMG.sobreAbiertoOscuro : packSel?.faccion === D ? IMG.sobreAbiertoEnanos : packSel?.faccion === N ? IMG.sobreAbiertoNumenor : packSel?.faccion === Z ? IMG.sobreAbiertoNazgul : IMG.sobreAbierto;
  $('opStage').style.display = 'flex';
  $('opStage').innerHTML = `<img class="opk shake" draggable="false" src="${packClosed}" alt="" onerror="${fb}">`;
  setTimeout(() => { if (ok()) snd('packOpen'); if (ok()) $('opStage').innerHTML = `<img class="opk openp" draggable="false" src="${packOpened}" alt="" onerror="${fb}">`; }, 900);
  setTimeout(() => {
    if (!ok()) return;
    $('opStage').style.display = 'none';
    $('opCards').innerHTML = cards.map((c, i) => { const n = news[i] || {}; const clase = RAREZA[c.rareza]; const estado = n.fundida ? (cards.length > 3 ? ` 🔥${n.valor}` : ` · FUNDIDA +${n.valor}`) : n.nueva ? (cards.length > 15 ? ' ★' : ' · ¡NUEVA!') : ''; return `<div class="opc reveal-${clase}" data-pack-index="${i}" data-rarity="${clase}" role="button" tabindex="0" aria-label="Ampliar ${esc(c.nombre)}"><div class="opcard">${cardHTML(c).replace('class="flip"', 'class="flip is-back"')}</div><div class="oprar r-${clase}">${esc(c.rareza.toUpperCase())}${estado}</div></div>`; }).join('') + (mithrilGanado ? `<div class="opsold">🔥 Repetidas fundidas: +${mithrilGanado} de mithril</div>` : '');
    const fl = [...document.querySelectorAll('#opCards .flip')];
    fl.forEach((f, i) => setTimeout(() => { if (ok()) { f.classList.remove('is-back'); snd('flip'); if (cards[i] && cards[i].rareza === 'Legendaria') setTimeout(() => snd('legendReveal'), 250); const item = f.closest('.opc'); if (item && !item.classList.contains('reveal-comun')) item.classList.add('rarity-hit'); } }, 500 + i * 800));
    setTimeout(() => { if (!ok()) return; $('opSkip').hidden = true; const cost = (packSel?.qty || 1) * PACK_COST; $('opAgain').disabled = SAVE.pts < cost; $('opAgain').textContent = `Abrir otros ${packSel?.qty || 1}`; $('opBtns').style.visibility = 'visible'; }, 500 + fl.length * 800 + 400);
  }, 1800);
}
$('opSkip').onclick = () => {
  if ($('opSkip').hidden) return;
  const tok = ++opTok;
  renderOpenedCards(cardsForZoom, window.__packNews || [], window.__packSold || 0, tok);
};
// Ampliar una carta revelada sin cerrar la pantalla de sobres.
$('opCards').addEventListener('click', e => {
  const item = e.target.closest('.opc[data-pack-index]');
  if (!item) return;
  const idx = Number(item.dataset.packIndex);
  const c = cardsForZoom[idx];
  if (!c) return;
  $('packZoomCard').innerHTML = cardHTML(c);
  $('packZoom').classList.add('show');
});
$('pool').onclick = e => { const b = e.target.closest('.pthumb'); if (!b) return; list = poolList(packSel?.faccion || E); open(list.findIndex(c => c.id === +b.dataset.id)); };
$('btnBuy').onclick = () => { if (packSel) buyPack(); };
$('opAgain').onclick = () => { const cost = (packSel?.qty || 1) * PACK_COST; if (packSel !== null && SAVE.pts >= cost) buyPack(); };
$('opClose').onclick = () => { opTok++; $('opSkip').hidden = true; $('packZoom').classList.remove('show'); $('opening').classList.remove('show'); renderShop(); };
$('packZoomClose').onclick = () => $('packZoom').classList.remove('show');
$('packZoom').onclick = e => { if (e.target === $('packZoom')) $('packZoom').classList.remove('show'); };
$('packZoomCard').onclick = e => { if (!e.target.closest('.tag')) { const f = $('packZoomCard').querySelector('.flip'); if (f) f.classList.toggle('is-back'); } };
$('btnShop').onclick = () => { show('shop'); renderShop(); };
$('btnBack5').onclick = returnToForge;
$('rShop').onclick = () => { gid++; $('result').className = ''; show('shop'); renderShop(); };
updateBal();
