/* ---------- Álbum ---------- */
const PER_LEAF = 6, PER_PAGE = 12;   // álbum en forma de libro: 6 cartas por página, 12 por doble página
let factionSel = '';   // filtro de facción del álbum ('' = todas)
const filtered = () => CARDS.filter(c => !factionSel || c.bando === factionSel);
const pagesN = () => Math.max(1, Math.ceil(filtered().length / PER_PAGE));
const owned = new Set();      // ids con retrato ya colocado
let pg = 0, list = [], cur = 0, sortKey = 'num';

/* ---------- Orden ---------- */
const RAR = {'Común':0,'Rara':1,'Élite':2,'Legendaria':3};
const atkN = c => c.atk === '' ? null : +c.atk;
const atkCmp = dir => (a, b) => {           // las cartas sin ataque van siempre al final
  const x = atkN(a), y = atkN(b);
  if (x === null && y === null) return a.id - b.id;
  if (x === null) return 1;
  if (y === null) return -1;
  return dir * (x - y) || a.id - b.id;
};
const SORTS = {
  num:     (a, b) => a.id - b.id,
  rareza:  (a, b) => RAR[a.rareza] - RAR[b.rareza] || a.coste - b.coste || a.id - b.id,
  valor:   (a, b) => a.coste - b.coste || RAR[a.rareza] - RAR[b.rareza] || a.id - b.id,
  faccion: (a, b) => (a.bando === E ? 0 : a.bando === O ? 1 : a.bando === D ? 2 : 3) - (b.bando === E ? 0 : b.bando === O ? 1 : b.bando === D ? 2 : 3) || a.id - b.id,
  atkAlto: atkCmp(-1),
  atkBajo: atkCmp(1)
};

/* Carga de imágenes: nada se pide de golpe al abrir la web. El navegador trae solo lo que se ve y js/juego/precarga.js
   va adelantando el resto en los ratos libres. Una carta está "colocada" si tiene retrato; si su archivo falla, vuelve a ser un hueco. */
CARDS.forEach(c => { if (RETRATOS[c.id]) owned.add(c.id); });
function retratoFallido(id){ if (owned.delete(id) && $('coll').classList.contains('show')) queueRender(); }

let bookTurning = false, finTurn = null, lastBook = '', rq = 0;
const queueRender = () => { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; if (bookTurning) return setTimeout(queueRender, 300); render(); }); };
function render(dir){
  if (!dir && finTurn) finTurn();   // si cambias el filtro o el orden a medio girar, la hoja termina antes
  const view = filtered().sort(SORTS[sortKey]);
  if (pg > pagesN() - 1) pg = pagesN() - 1;
  list = view.filter(c => owned.has(c.id));
  document.querySelectorAll('#sorts button').forEach(b => {
    b.classList.toggle('on', b.dataset.sort === sortKey);
    b.setAttribute('aria-pressed', b.dataset.sort === sortKey);
  });
  $('count').textContent = `${view.filter(c => owned.has(c.id)).length} / ${view.length} cartas`;
  const cardSlot = c => owned.has(c.id)
    ? `<button class="thumb${SAVE.inv[c.id] ? ' hasq' : ''}${(SAVE.inv[c.id] || (legacyBase() && ACTIVAS.has(c.id))) ? '' : ' inactive'}${noSale(c) ? ' premio' : ''}"${noSale(c) ? ` style="--np:'${enIdioma(c.pase ? 'PREMIO DEL PASE' : 'PREMIO DE LA SENDA')}'"` : ''} data-id="${c.id}" aria-label="${esc(c.nombre)}">${cardHTML(c)}${SAVE.inv[c.id] ? `<span class="cqty">×${SAVE.inv[c.id]}</span>` : ''}</button>`
    : `<div class="slot"><b>${c.id}</b><span>${esc(c.nombre)}</span><small>${c.bando === E ? 'ELFOS' : c.bando === D ? 'ENANOS' : c.bando === N ? 'NÚMENOR' : c.bando === NT ? 'NEUTRALES' : 'FUERZAS OSCURAS'}</small></div>`;
  /* Móvil apaisado: en vez del libro, una tira de cartas que se desliza de lado */
  const phoneList = matchMedia('(max-height:520px)').matches;
  $('coll').classList.toggle('phone-list', phoneList);
  if (phoneList){
    let st = $('strip');
    if (!st){ st = document.createElement('div'); st.id = 'strip'; $('book').after(st);
      st.onclick = e => { const t = e.target.closest('.thumb'); if (!t) return; list = filtered().sort(SORTS[sortKey]).filter(c => owned.has(c.id)); open(list.findIndex(c => c.id === +t.dataset.id)); }; }
    const html = view.map(cardSlot).join('');
    if (st.dataset.h !== String(html.length) + sortKey + factionSel){ st.innerHTML = html; st.dataset.h = String(html.length) + sortKey + factionSel; st.scrollLeft = 0; }
    return;
  }
  const leaf = (side, n) => {                       // una página del libro: sus 6 cartas, adornos de esquina y número
    const cs = view.slice(pg * PER_PAGE + (side === 'r' ? PER_LEAF : 0), pg * PER_PAGE + (side === 'r' ? 2 * PER_LEAF : PER_LEAF));
    return `<div class="leaf ${side}"><i class="cr tl"></i><i class="cr tr"></i><i class="cr bl"></i><i class="cr br"></i><div class="lg">${cs.map(cardSlot).join('')}</div><div class="pn">${n}</div></div>`;
  };
  const nL = leaf('l', pg * 2 + 1), nR = leaf('r', pg * 2 + 2);
  const page = $('page');
  if (dir && page.children.length === 2 && !bookTurning && !matchMedia('(prefers-reduced-motion:reduce)').matches) turnPage(dir, nL, nR);
  else if (nL + nR !== lastBook || page.children.length !== 2) page.innerHTML = nL + nR;   // si no ha cambiado nada, no se toca el DOM
  lastBook = nL + nR;
  $('pInfo').textContent = `Página ${pg + 1} de ${pagesN()}`;
  $('pPrev').disabled = pg === 0;
  $('pNext').disabled = pg >= pagesN() - 1;
}
/* Giro de página en 3D: la hoja se levanta por el lomo y deja ver la doble página siguiente */
function turnPage(dir, nL, nR){
  const page = $('page'), spread = $('spread'), oldL = page.children[0].outerHTML, oldR = page.children[1].outerHTML;
  const next = dir > 0, t = document.createElement('div');
  t.className = 'bk-turn ' + (next ? 'bk-sig' : 'bk-ant');
  t.innerHTML = `<div class="bk-face front">${next ? oldR : oldL}</div><div class="bk-face back">${next ? nL : nR}</div>`;
  page.innerHTML = next ? oldL + nR : nL + oldR;      // debajo de la hoja que gira: la página que se descubre
  spread.appendChild(t); bookTurning = true; snd('flip');
  void t.offsetWidth; t.classList.add('go');
  finTurn = () => { clearTimeout(reloj); page.innerHTML = nL + nR; t.remove(); bookTurning = false; finTurn = null; };
  const reloj = setTimeout(() => finTurn && finTurn(), 980);
}
addEventListener('resize', () => { if ($('coll').classList.contains('show')) { const st = $('strip'); if (st) st.dataset.h = ''; queueRender(); } });
let collectionLongPress = false;
$('page').addEventListener('pointerdown', ev => {
  const thumb = ev.target.closest('.thumb');
  if (!thumb || ev.button > 0) return;
  collectionLongPress = false;
  const startX = ev.clientX, startY = ev.clientY;
  let finished = false;
  const cleanup = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', cleanup);
    removeEventListener('pointercancel', cleanup);
  };
  const move = e => { if (Math.hypot(e.clientX-startX,e.clientY-startY)>10) cleanup(); };
  const timer = setTimeout(() => {
    collectionLongPress = true;
    cleanup();
    list = filtered().sort(SORTS[sortKey]).filter(c => owned.has(c.id));
    const index = list.findIndex(c => c.id === +thumb.dataset.id);
    if (index >= 0) open(index);
  }, 420);
  addEventListener('pointermove', move, {passive:true});
  addEventListener('pointerup', cleanup, {once:true});
  addEventListener('pointercancel', cleanup, {once:true});
});
$('page').onclick = e => {
  const t = e.target.closest('.thumb');
  if (!t) return;
  if (collectionLongPress) { collectionLongPress = false; e.preventDefault(); return; }
  list = filtered().sort(SORTS[sortKey]).filter(c => owned.has(c.id));
  open(list.findIndex(c => c.id === +t.dataset.id));
};
$('sorts').onclick = e => {
  const b = e.target.closest('button[data-sort]');
  if (!b) return;
  sortKey = (sortKey === b.dataset.sort) ? 'num' : b.dataset.sort; pg = 0; render();   // pulsar otra vez el orden activo vuelve al orden por número
};
$('factionFilter').onchange = e => { factionSel = e.target.value; pg = 0; render(); };
const turnBook = d => { if (bookTurning) return; const n = pg + d; if (n < 0 || n > pagesN() - 1) return; pg = n; render(d); };
$('pPrev').onclick = () => turnBook(-1);
$('pNext').onclick = () => turnBook(1);
document.addEventListener('keydown', e => {                      // ← → pasan página con el álbum abierto
  if (!$('coll').classList.contains('show') || $('lb').classList.contains('show') || e.target.closest('select,input')) return;
  if (e.key === 'ArrowRight') turnBook(1); else if (e.key === 'ArrowLeft') turnBook(-1);
});
(() => { let x0 = null, y0 = 0; const bk = $('book');          // en pantalla táctil: deslizar para pasar página
  bk.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive:true});
  bk.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) turnBook(dx < 0 ? 1 : -1); }, {passive:true}); })();

/* ---------- Dificultar guardar las imágenes ---------- */
document.addEventListener('contextmenu', e => { if (e.target.closest('.card, .thumb, #lb')) e.preventDefault(); });
document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });
