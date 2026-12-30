/* ---------- Celebración ----------
   Al comprar el pase o conseguir algo especial, el premio se enseña en grande: luz, onda, chispas y su nombre.
   Fiesta({tipo, n, img, minis, luego, pase}) · img y minis son HTML ya hecho. Se cierra con el botón o tocando donde sea. */
const Fiesta = (() => {
  const d = document.createElement('dialog'); d.id = 'fiesta'; document.body.appendChild(d); let luego = null, t0 = 0;
  const chispas = n => Array.from({length:n}, (_, i) => { const a = i * 2.39996, r = 26 + i * 17 % 30; return `<i style="--x:${(Math.cos(a) * r).toFixed(1)}vmax;--y:${(Math.sin(a) * r * .8 - 4).toFixed(1)}vmax;--s:${3 + i * 7 % 6}px;--d:${(i % 5 * .04).toFixed(2)}s"></i>`; }).join('');
  d.addEventListener('click', () => { if (performance.now() - t0 > (d.classList.contains('pase') ? 1700 : 700)) d.close(); });
  d.addEventListener('close', () => { d.innerHTML = ''; const f = luego; luego = null; if (f) f(); });
  return x => {
    if (d.open) return x.luego && x.luego(); luego = x.luego; t0 = performance.now(); d.className = x.pase ? 'pase' : ''; d.setAttribute('aria-label', x.n);
    d.innerHTML = `<div class="fiCaja"><div class="fiFoco" aria-hidden="true"><span class="fiRay"></span><span class="fiHalo"></span><span class="fiOnda"></span><span class="fiOnda b"></span>${chispas(x.pase ? 34 : 22)}<div class="fiImg">${x.img}</div></div><small>${esc(x.tipo)}</small><h2>${esc(x.n)}</h2>${x.minis && x.minis.length ? `<div class="fiMin" aria-hidden="true">${x.minis.map((m, i) => `<span style="--i:${i}">${m}</span>`).join('')}</div>` : ''}<button type="button" autofocus>${x.boton || 'Continuar'}</button></div>`;
    d.showModal(); if (x.pase){ snd('cling'); setTimeout(() => { if (d.open) snd('legendReveal'); }, 850); } else snd('legendReveal');
  };
})();
