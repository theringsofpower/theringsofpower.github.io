/* Portada V2: genera las brasas y mueve ligeramente logo y resplandor con el ratón (solo decorativo). */
(function(){
  const ph = document.getElementById('prehome'); if (!ph) return;
  const box = document.createElement('div'); box.className = 'embers'; box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 26; i++){
    const e = document.createElement('i'), r = Math.random;
    e.style.cssText = `--x:${(r() * 100).toFixed(1)}%;--s:${(2 + r() * 4).toFixed(1)}px;--d:${(7 + r() * 9).toFixed(1)}s;--dl:${(-r() * 14).toFixed(1)}s;--dx:${((r() - .5) * 160).toFixed(0)}px`;
    box.appendChild(e);
  }
  ph.insertBefore(box, ph.firstChild);
  const near = document.createElement('div'); near.className = 'embers near'; near.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 9; i++){                                   // brasas grandes y desenfocadas, más lentas
    const e = document.createElement('i'), r = Math.random;
    e.style.cssText = `--x:${(r() * 100).toFixed(1)}%;--s:${(9 + r() * 14).toFixed(1)}px;--b:${(1.5 + r() * 2.5).toFixed(1)}px;--d:${(13 + r() * 12).toFixed(1)}s;--dl:${(-r() * 22).toFixed(1)}s;--dx:${((r() - .5) * 260).toFixed(0)}px`;
    near.appendChild(e);
  }
  ph.appendChild(near);
  if (matchMedia('(hover:hover) and (pointer:fine)').matches){
    let raf = 0, mx = 0, my = 0;
    ph.addEventListener('mousemove', ev => { mx = ev.clientX / innerWidth * 2 - 1; my = ev.clientY / innerHeight * 2 - 1;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; ph.style.setProperty('--mx', mx.toFixed(3)); ph.style.setProperty('--my', my.toFixed(3)); }); });
  }
})();
