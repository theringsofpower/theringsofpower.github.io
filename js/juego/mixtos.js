/* ---------- Mazos mixtos: elegir las dos facciones ----------
   Mixtos.elige(actuales, fin, q) · fin([a, b]) al aceptar. q = cartas del mazo que se está editando, para avisar de las que se quitarían. */
const Mixtos = (() => {
  const d = document.createElement('dialog'); d.className = 'forja-dlg'; d.id = 'mxDlg'; d.setAttribute('aria-label', 'Elige dos facciones'); document.body.appendChild(d); let par = [], fin = null, q = null;
  const tengo = f => CARDS.reduce((n, c) => n + (c.bando === f && !c.pase ? copiesOf(c.id) : 0), 0);
  function pinta(){
    const ok = par.length === 2, fuera = ok && q ? Object.entries(q).reduce((n, [id, x]) => { const c = byId(+id); return n + (sinFaccion(c) || par.includes(c.bando) ? 0 : x); }, 0) : 0;
    d.innerHTML = `<h2>Elige dos facciones</h2><div class="mxG">${FACCIONES.map((f, i) => { const k = par.indexOf(f); return `<button type="button" data-i="${i}" aria-pressed="${k >= 0}" class="${k >= 0 ? 'uso' : ok ? 'no' : ''}"><img draggable="false" src="${DECK_IMG[factionClass(f)]}" alt="">${k >= 0 ? `<em>${k + 1}</em>` : ''}<b>${esc(nomBando(f))}</b><small>${`Tienes ${tengo(f)} cartas`}</small></button>`; }).join('')}</div>
      <p class="mxP">${ok ? `<b>${nomPar(par)}</b>` : par.length ? 'Elige una facción más.' : 'Solo saldrán las cartas de las dos que elijas.'}</p><p class="mxN">${fuera ? `Cartas de otras facciones que se quitarán: ${fuera}` : 'También caben las neutrales, los premios de la Senda y las cartas del pase.'}</p>
      <div class="fd-btns"><button type="button" data-no>Cancelar</button><button type="button" data-ok${ok ? '' : ' disabled'}>Continuar</button></div>`;
  }
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-no]')) return d.close(); if (e.target.closest('[data-ok]')){ const f = fin, p = par.slice(); if (p.length !== 2) return; snd('swipe'); d.close(); return f && f(p); }
    const b = e.target.closest('[data-i]'); if (!b) return; const f = FACCIONES[b.dataset.i]; snd('click'); par = par.includes(f) ? par.filter(x => x !== f) : [...par.slice(-1), f]; pinta(); d.querySelector(`[data-i="${b.dataset.i}"]`).focus({preventScroll:true});
  });
  d.addEventListener('close', () => { if (d.open) return; d.innerHTML = ''; fin = q = null; });
  /* Aviso en la portada para quien tenga guardado un mixto con más de dos facciones: lleva directo a cambiarlo y se va solo al arreglarlo */
  const av = document.createElement('button'); av.type = 'button'; av.id = 'mxAviso'; av.hidden = true; $('menu').appendChild(av);
  function avisa(){
    const L = SAVE.decks.filter(sobranFacs), m = L.find(x => x.id === SAVE.sel) || L[0]; av.hidden = !m; ['forgeCartas', 'forgeDecks'].forEach(id => $(id).classList.toggle('con-pet', !!m)); if (!m) return;
    av.dataset.id = m.id; av.innerHTML = `<i aria-hidden="true">!</i><span><b translate="no">${esc(m.nombre)}</b><small>Este mazo tiene más de 2 facciones</small></span><em>Cambiarlo</em>`;
  }
  av.onclick = () => { snd('click'); openBuilder(av.dataset.id); };
  new MutationObserver(avisa).observe($('menu'), {attributes:true, attributeFilter:['class']});
  return {avisa, elige(p, f, cartas){ par = p.slice(0, 2); fin = f; q = cartas || null; pinta(); if (!d.open) d.showModal(); }};
})();
