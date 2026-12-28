/* Pantalla táctil: 1.er toque en una carta de la mano = la levanta y agranda; 2.º toque = jugarla. Tocar en otro sitio la baja.
   Con ratón todo sigue igual (hover + un clic). Mantener pulsada = ver carta a pantalla completa (ya existía). */
(function(){
  const touch = matchMedia('(pointer:coarse)');
  let peekI = null;
  const apply = () => {
    document.querySelectorAll('#gH .gu').forEach(b => b.classList.toggle('peek', peekI !== null && +b.dataset.i === peekI));
  };
  uiHooks.push(() => { if (peekI !== null && (!G || peekI >= G.p.hand.length || G.turn !== 'p')) peekI = null; apply(); });
  const game = document.getElementById('game');
  game.addEventListener('click', ev => {
    if (!touch.matches || window.__handGo || typeof lpDone !== 'undefined' && lpDone) return;
    const b = ev.target.closest('#gH [data-z="h"]');
    if (!b){ if (peekI !== null){ peekI = null; apply(); } return; }
    if (!G || G.over || G.mull || G.turn !== 'p' || G.busy || G.pendG || G.pendP || G.pendM) return;
    const i = +b.dataset.i;
    if (peekI !== i){ peekI = i; apply(); ev.stopPropagation(); }   // primer toque: solo la levanta
    else peekI = null;                                              // segundo toque: sigue al juego (la juega)
  }, true);
})();

/* ---------- La mano en el móvil ----------
   Siempre a la vista bajo el tablero, como en los juegos de cartas de móvil:
   · tocar una carta (o pasar el dedo por ellas) la enseña en grande a la derecha de la pantalla;
   · arrastrarla hacia el tablero la juega; si es una mejora, se suelta sobre la unidad;
   · un toque corto la deja fijada, con su botón «Jugar».
   No tiene reglas propias: para jugar pulsa la carta de siempre (#gH). */
(function(){
  const phone = () => matchMedia('(max-height:520px)').matches;
  const game = $('game');
  const mano = document.createElement('div'); mano.id = 'mano'; mano.setAttribute('role', 'group'); mano.setAttribute('aria-label', 'Tu mano');
  const gran = document.createElement('div'); gran.id = 'manoVe'; gran.innerHTML = '<div class="mv-c"></div><button type="button">Jugar</button>';
  game.append(mano, gran);
  let firma = '', act = -1, fija = false, W = 0, paso = 0, n = 0;
  const real = i => document.querySelector(`#gH [data-z="h"][data-i="${i}"]`);
  const puede = () => G && !G.over && !G.mull && G.turn === 'p' && !G.busy && !G.pendG && !G.pendP && !G.pendM;

  const place = () => { firma = ''; pinta(); inicial(); };
  /* Mano inicial: en el móvil se elige viendo las cartas grandes (en el ordenador, la mano ya se ve entera abajo) */
  const mull = $('mull'), mc = $('mullCartas');
  const inicial = () => { if (!phone() || !mull.classList.contains('show') || !G || !G.p) return void (mc.innerHTML = ''); const L = G.p.hand; mc.style.setProperty('--n', Math.max(3, L.length)); mc.innerHTML = L.map((c, i) => `<button type="button" data-c="${i}" aria-label="${esc(c.nombre)}">${cardHTML(c)}</button>`).join(''); };
  mc.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b){ list = G.p.hand.map(c => costView(G.p, c)); open(+b.dataset.c); } });
  new MutationObserver(inicial).observe(mull, {attributes:true, attributeFilter:['class']});
  const pinta = () => {
    if (!phone() || !G || !G.p) return;
    mano.classList.toggle('no', !!G.over);
    const gH = $('gH'), f = gid + '|' + poderHechizo(G.p) + '|' + innerWidth + ($('cemP') && !$('cemP').hidden) + '|' + [...gH.querySelectorAll('.gu')].map(b => b.className + b.querySelector('.cost').textContent + G.p.hand[+b.dataset.i]?.id).join();
    if (f === firma) return; const antes = n; firma = f;
    const L = [...gH.querySelectorAll('.gu')]; n = L.length;
    mano.innerHTML = L.map((b, i) => `<div class="mc${b.classList.contains('dim') ? ' dim' : ''}${b.classList.contains('pend') ? ' pend' : ''}" data-i="${i}" role="button" aria-label="${esc(G.p.hand[i].nombre)}">${b.innerHTML}</div>`).join('');
    const w = mano.firstChild ? mano.firstChild.offsetWidth : 60; if (!w){ firma = ''; return; }   // aún oculta: se coloca al mostrarse
    const hueco = Math.max(160, ($('cemP') && !$('cemP').hidden ? $('cemP') : $('cP').querySelector('.leader-mana')).getBoundingClientRect().left - mano.getBoundingClientRect().left - 10);
    paso = n > 1 ? Math.min(w * .94, (hueco - w) / (n - 1)) : w; W = w;
    [...mano.children].forEach((c, i) => { c.style.left = i * paso + 'px'; c.style.setProperty('--r', (i - (n - 1) / 2) * 1.4 + 'deg'); });
    mano.style.width = Math.max(w, paso * (n - 1) + w) + 'px';
    if (n > antes && antes && !matchMedia('(prefers-reduced-motion:reduce)').matches) mano.lastChild.animate([{translate:'0 100%'}, {translate:'0 0'}], {duration:320, easing:'cubic-bezier(.2,.8,.25,1)'});
    if (act >= n) suelta(); else if (act >= 0) ver(act);
  };
  const ver = i => {
    act = i; [...mano.children].forEach((c, j) => c.classList.toggle('on', j === i));
    const c = mano.children[i]; if (!c) return suelta();
    gran.firstChild.innerHTML = c.innerHTML; gran.lastChild.disabled = c.classList.contains('dim') || !puede();
    gran.classList.add('ve'); gran.classList.toggle('fija', fija); document.body.classList.add('mano-ve');
  };
  const suelta = () => { act = -1; fija = false; gran.classList.remove('ve', 'fija'); document.body.classList.remove('mano-ve'); [...mano.children].forEach(c => c.classList.remove('on')); };
  const jugar = (i, u) => {
    const b = real(i), k = u && u.dataset.i; suelta(); if (!b) return;
    window.__handGo = true; b.click();
    if (pend !== null && u){ const d = document.querySelector(`.field [data-z="${u.dataset.z}"][data-i="${k}"]`); d && d.click(); }
    window.__handGo = false;
  };
  /* La carta que se ve bajo el dedo (están en abanico y se solapan); fuera de ellas, la más cercana */
  const cual = (x, y) => { const m = mano.getBoundingClientRect(), e = document.elementsFromPoint(x, Math.max(m.top + 14, Math.min(innerHeight - 4, y))).find(e => e.classList.contains('mc')); return e ? +e.dataset.i : Math.max(0, Math.min(n - 1, Math.floor((x - m.left) / Math.max(1, paso)))); };
  const enUnidad = (x, y) => document.elementsFromPoint(x, y).map(e => e.closest('#fP [data-z="pu"],#fE [data-z="eu"]')).find(Boolean);

  mano.addEventListener('pointerdown', ev => {
    if (ev.button > 0 || !n || !phone()) return; ev.preventDefault(); ev.stopPropagation();
    const i0 = cual(ev.clientX, ev.clientY), era = fija && act === i0, x0 = ev.clientX, y0 = ev.clientY, t0 = Date.now(), g0 = gid, tope = mano.getBoundingClientRect().top;
    let gh = null, movido = false, xa = x0, ya = y0, asent = i0, tAct = 0; fija = false; ver(i0); snd('hover');
    const mueve = e => {
      if (e.pointerId !== ev.pointerId) return; if (g0 !== gid) return fin();
      const x = e.clientX, y = e.clientY; if (Math.hypot(x - x0, y - y0) > 10) movido = true;
      /* Hacia los lados se repasan las cartas; hacia arriba (aunque sea en diagonal) se levanta la que se está viendo */
      const dx = Math.abs(x - xa), dy = ya - y;
      if (!gh && act >= 0 && (dy > 15 && dy > dx * .2 || y < tope - 4)){
        if (Date.now() - tAct < 170 && act !== asent) ver(asent);   // de un tirón: cuenta la carta desde la que se salió, no las que se cruzan
        gh = document.createElement('div'); gh.className = 'fantasma movil'; gh.style.width = Math.round(innerHeight * .27) + 'px'; gh.appendChild(mano.children[act].querySelector('.card').cloneNode(true)); gh._i = act;
        document.body.appendChild(gh); document.body.classList.add('arrastra', 'soltar'); gran.classList.remove('ve'); mano.children[act].classList.add('ida');
      } else if (gh && y > ya - 5){ gh.remove(); gh = null; xa = x; document.body.classList.remove('arrastra', 'soltar'); [...mano.children].forEach(c => c.classList.remove('ida')); }
      document.querySelectorAll('.encima').forEach(q => q.classList.remove('encima'));
      if (gh){
        gh.style.transform = `translate(${x - gh.offsetWidth / 2}px,${y - gh.offsetHeight * .8}px)`;
        const c = G.p.hand[gh._i], q = c && (c.tipo === 'Mejora' || c.tipo === 'Equipamiento' || c.id === 51 || OBJETIVO[c.id]) && enUnidad(x, y), u = q && q.dataset.z === (OBJETIVO[c.id] && OBJETIVO[c.id].de === 'e' ? 'eu' : 'pu') && q; if (u) u.classList.add('encima');
      } else if (dx > 12 && dy <= dx * .2){ xa = x; ya = y; const k = cual(x, y); if (k !== act){ if (Date.now() - tAct >= 170) asent = act; tAct = Date.now(); snd('hover'); ver(k); } }
      else if (!gran.classList.contains('ve')) ver(act);
    };
    const fin = () => {
      removeEventListener('pointermove', mueve); removeEventListener('pointerup', sube); removeEventListener('pointercancel', fin);
      if (gh) gh.remove(); document.body.classList.remove('arrastra', 'soltar'); document.querySelectorAll('.encima').forEach(q => q.classList.remove('encima')); [...mano.children].forEach(c => c.classList.remove('ida'));
      if (!fija) suelta();
    };
    const sube = e => {
      if (e.pointerId !== ev.pointerId) return;
      if (gh){ const i = gh._i, u = enUnidad(e.clientX, e.clientY); fin(); if (g0 === gid && puede() && e.clientY < tope - 4) jugar(i, u); return; }
      if (!movido && Date.now() - t0 < 350 && !era && act >= 0){ fija = true; ver(act); }
      fin();
    };
    addEventListener('pointermove', mueve); addEventListener('pointerup', sube); addEventListener('pointercancel', fin);
  });
  mano.addEventListener('click', e => e.stopPropagation());
  gran.addEventListener('click', e => { e.stopPropagation(); const i = act; if (i < 0) return; if (e.target.closest('button')) return jugar(i); suelta(); list = [costView(G.p, G.p.hand[i])]; open(0); });
  document.addEventListener('pointerdown', e => { if (fija && !e.target.closest('#mano,#manoVe')) suelta(); }, true);
  window.manoMovil = {carta:i => fija && act === i && !gran.lastChild.disabled ? gran.lastChild : mano.children[i], suelta};
  uiHooks.push(pinta); addEventListener('resize', place); addEventListener('orientationchange', place); place();
})();
