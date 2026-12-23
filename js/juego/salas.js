/* ---------- Salas a pantalla completa ----------
   Ninguna sección tiene scroll: el contenido se mide y se ajusta al hueco. Si no cabe con un tamaño legible, se reparte en páginas. */

/* El mayor tamaño con el que caben n fichas en W×H. ratio = alto/ancho de la carta · extra = alto fijo bajo ella */
function encajar(W, H, n, {ratio = 1116 / 808, extra = 0, gap = 12, max = 1e9} = {}){
  let m = {c:1, r:1, w:0};
  for (let c = 1; c <= Math.max(1, n); c++){
    const r = Math.ceil(n / c), w = Math.min(max, (W - gap * (c - 1)) / c, ((H - gap * (r - 1)) / r - extra) / ratio);
    if (w > m.w + .5 || w > max - .5) m = {c, r, w};
  }
  return m;
}
/* Rejilla paginada. o: {min, max, ratio, extra, gap} para cartas, o {min, alto, gap} para filas de alto fijo */
function crearPaginas(box, o, ficha, tras){
  const pie = document.createElement('div'); pie.className = 'paginas'; box.after(pie); box.classList.add('rejilla');
  let items = [], pg = 0, per = 1, tam = '';
  const pinta = () => {
    const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
    tam = W + 'x' + H; const n = items.length, g = o.gap ?? 12; let c, w;
    if (o.alto){ c = Math.max(1, Math.floor((W + g) / (o.min + g))); per = c * Math.max(1, Math.floor((H + g) / (o.alto + g))); w = 0; }
    else {
      const todo = encajar(W, H, n, o); 
      if (todo.w >= o.min){ per = Math.max(1, n); c = todo.c; w = todo.w; }
      else { const q = o.ratio || 1116 / 808, f = Math.max(1, Math.floor((H + g) / (o.min * q + (o.extra || 0) + g))), ideal = bajo() ? Math.max(o.min, Math.min(o.max || 1e9, ((H - g * (f - 1)) / f - (o.extra || 0)) / q) * .64) : o.min; c = Math.max(1, Math.floor((W + g) / (ideal + g))); per = c * f; const e = encajar(W, H, per, o); c = e.c; w = e.w; }
    }
    const N = Math.max(1, Math.ceil(n / per)); pg = Math.max(0, Math.min(N - 1, pg));
    box.style.gap = g + 'px'; box.style.gridTemplateColumns = w ? `repeat(${c},${Math.floor(w)}px)` : `repeat(${c},minmax(0,1fr))`; box.style.gridAutoRows = o.alto ? o.alto + 'px' : '';
    box.innerHTML = items.slice(pg * per, pg * per + per).map(ficha).join('') || (o.vacio ? `<p class="vacio">${o.vacio}</p>` : '');
    pie.hidden = N < 2;
    pie.innerHTML = N < 2 ? '' : `<button type="button" class="nav" data-p="-1" aria-label="Página anterior"${pg ? '' : ' disabled'}>‹</button>${N <= 12 ? Array.from({length:N}, (_, i) => `<i data-i="${i}"${i === pg ? ' class="on"' : ''}></i>`).join('') : `<span>${pg + 1} / ${N}</span>`}<button type="button" class="nav" data-p="1" aria-label="Página siguiente"${pg < N - 1 ? '' : ' disabled'}>›</button>`;
    tras && tras();
  };
  const ir = d => { const N = Math.ceil(items.length / per), n = Math.max(0, Math.min(N - 1, d)); if (n === pg) return; const s = n > pg ? 1 : -1; pg = n; pinta(); snd('flip');
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) box.animate([{transform:`translateX(${s * 34}px)`, opacity:.2}, {transform:'none', opacity:1}], {duration:220, easing:'ease-out'}); };
  pie.onclick = e => { const b = e.target.closest('[data-p]'), i = e.target.closest('[data-i]'); if (b) ir(pg + +b.dataset.p); else if (i) ir(+i.dataset.i); };
  let ult = 0; box.addEventListener('wheel', e => { if (pie.hidden) return; e.preventDefault(); const t = Date.now(); if (t - ult < 260 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 8) return; ult = t; ir(pg + ((e.deltaY || e.deltaX) > 0 ? 1 : -1)); }, {passive:false});
  let x0 = null, y0 = 0; box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive:true});
  box.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) ir(pg + (dx < 0 ? 1 : -1)); }, {passive:true});
  document.addEventListener('keydown', e => { if (!box.clientWidth || $('lb').classList.contains('show') || e.target.closest('input,select,dialog')) return; if (e.key === 'ArrowRight') ir(pg + 1); else if (e.key === 'ArrowLeft') ir(pg - 1); });
  new ResizeObserver(() => { if (box.clientWidth && box.clientWidth + 'x' + box.clientHeight !== tam) pinta(); }).observe(box);
  return {set(l, inicio){ items = l; if (inicio) pg = 0; pinta(); }, pinta};
}

const bajo = () => innerHeight <= 520;   // móvil apaisado
const amplio = () => innerHeight >= 880 && innerWidth >= 1600;   // monitor grande
/* Las cartas de los sobres abiertos (3, 15 o 30) caben siempre a la vez */
function ajustarSobres(){
  const box = $('opCards'), n = box.querySelectorAll('.opc').length; if (!n || !$('opening').classList.contains('show')) return;
  const nota = box.querySelector('.opsold'), g = bajo() ? 5 : n > 15 ? 9 : 16, extra = n > 15 ? (bajo() ? 13 : 24) : bajo() ? 22 : 40;
  const W = innerWidth - (bajo() ? 20 : 60), H = innerHeight - (bajo() ? 62 : 120) - (nota ? (bajo() ? 20 : 34) : 0), max = n > 3 ? 210 : 270;
  let m = encajar(W, H, n, {gap:g, extra, max}), lleno = null;
  for (let c = 3; c <= n; c++) if (n % c === 0){ const r = n / c, w = Math.min(max, (W - g * (c - 1)) / c, ((H - g * (r - 1)) / r - extra) * 808 / 1116); if (!lleno || w > lleno.w) lleno = {c, w}; }
  if (lleno && lleno.w > m.w * .8) m = lleno;   // mejor filas completas si casi no se pierde tamaño
  box.style.setProperty('--ow', Math.floor(m.w) + 'px'); box.style.setProperty('--og', g + 'px'); box.style.setProperty('--oc', m.c); box.dataset.n = n > 15 ? 'mucho' : n > 3 ? 'medio' : 'poco';
}
new MutationObserver(ajustarSobres).observe($('opCards'), {childList:true});
addEventListener('resize', ajustarSobres);
