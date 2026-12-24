/* ---------- Cementerio ----------
   El motor guarda en G.p.cem y G.e.cem (partida.js, alCem) el número de cada carta que sale de la partida, por orden:
   unidades caídas con sus mejoras, hechizos usados, lugares agotados y Olas ya rotas. Las fichas invocadas no entran.
   Aquí solo se enseña: una pila por jugador en el tablero y una ventana para mirarlas todas. */
(() => {
  const capa = $('gameLayer'), pila = {};
  for (const k of ['e', 'p']){ const b = document.createElement('button'); b.type = 'button'; b.className = 'cemPila'; b.id = 'cem' + k.toUpperCase(); b.hidden = true; b.innerHTML = '<span class="cc"></span><b></b>'; b.onclick = e => { e.stopPropagation(); abre(k); }; capa.appendChild(b); pila[k] = {b, n:0, id:0}; }
  const v = document.createElement('div'); v.id = 'cemVer'; v.hidden = true; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Cementerio');
  v.innerHTML = '<div class="cemCab"><h2>Cementerio</h2><div class="sorts" role="group"><button type="button" data-k="p"></button><button type="button" data-k="e"></button></div><button type="button" class="cemX">Cerrar</button></div><div class="cemMesa"><div id="cemLista"></div></div>';
  document.body.appendChild(v);
  let de = 'p', visto = '';
  const cartas = k => ((G && G[k].cem) || []).map(byId).filter(Boolean).reverse();   // la última en caer, primero
  const pag = crearPaginas($('cemLista'), {get min(){ return bajo() ? 92 : 128; }, max:210, get gap(){ return bajo() ? 8 : 16; }, vacio:'Aquí todavía no ha caído nadie.'}, x => `<button type="button" class="cemC" data-n="${x.n}" aria-label="${esc(x.c.nombre)}">${cardHTML(x.c)}</button>`);
  const pinta = inicio => { for (const b of v.querySelectorAll('[data-k]')){ const k = b.dataset.k; b.innerHTML = `<span>${k === 'p' ? 'Mío' : 'Del rival'}</span> · ${cartas(k).length}`; b.classList.toggle('on', k === de); b.setAttribute('aria-pressed', k === de); } pag.set(cartas(de).map((c, n) => ({c, n})), inicio); };
  const firma = () => gid + '|' + G.p.cem?.length + '|' + G.e.cem?.length;
  const abre = k => { de = k; visto = firma(); v.hidden = false; pinta(true); snd('flip'); v.querySelector('.cemX').focus({preventScroll:true}); };
  const cierra = () => { if (!v.hidden){ v.hidden = true; pila[de].b.focus({preventScroll:true}); } };
  v.onclick = e => { const t = e.target.closest('[data-k]'), c = e.target.closest('.cemC'); if (t){ de = t.dataset.k; pinta(true); snd('click'); } else if (c){ list = cartas(de); open(+c.dataset.n); } else if (e.target === v || e.target.closest('.cemX')) cierra(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !v.hidden && !$('lb').classList.contains('show')){ e.stopImmediatePropagation(); cierra(); } }, true);

  uiHooks.push(() => {
    if (!G) return; const fuera = !!(typeof tuto !== 'undefined' && tuto);
    for (const k of ['e', 'p']){
      const x = pila[k], c = cartas(k), n = fuera ? 0 : c.length; if (x.g !== gid){ x.g = gid; x.n = 0; x.id = 0; }
      x.b.hidden = !n; if (!n){ x.n = 0; continue; }
      if (x.id !== c[0].id){ x.id = c[0].id; x.b.firstChild.innerHTML = cardHTML(c[0]); }
      if (x.n !== n){ x.b.lastChild.textContent = n; x.b.classList.toggle('varias', n > 1); x.b.setAttribute('aria-label', `${k === 'p' ? 'Tu cementerio' : 'Cementerio del rival'}: ${n}`); x.b.title = k === 'p' ? 'Tu cementerio' : 'Cementerio del rival';
        if (n > x.n && !matchMedia('(prefers-reduced-motion:reduce)').matches) x.b.firstChild.animate([{transform:'translateY(-22%) scale(1.25)', opacity:0}, {transform:'none', opacity:1}], {duration:380, easing:'cubic-bezier(.3,1.2,.5,1)'}); x.n = n; }
    }
    if (!v.hidden){ if (!$('game').classList.contains('show')) v.hidden = true; else if (visto !== firma()){ visto = firma(); pinta(); } }
  });
  new MutationObserver(() => { if (!$('game').classList.contains('show')) v.hidden = true; }).observe($('game'), {attributes:true, attributeFilter:['class']});
})();
