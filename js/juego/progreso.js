/* ---------- Progreso de la expansión ----------
   Senda, gestas y encargos se guardan como etiquetas dentro de SAVE.codes, la lista que ya se sincroniza con la cuenta
   (columna redeemed_codes). Así viajan entre dispositivos sin cambiar la base de datos. Formato: 'x:clave=valor'. */
const Progreso = {
  lee(k){ const p = 'x:' + k + '=', e = Array.isArray(SAVE.codes) && SAVE.codes.find(c => String(c).startsWith(p)); return e ? e.slice(p.length) : ''; },
  pon(k, v){ const p = 'x:' + k + '='; SAVE.codes = (Array.isArray(SAVE.codes) ? SAVE.codes : []).filter(c => !String(c).startsWith(p)); SAVE.codes.push(p + v); },
  lista(k){ return this.lee(k).split(',').filter(Boolean); }
};
/* Medalla que baja desde arriba al conseguir algo; si hay varias, esperan turno */
const Medalla = (() => {
  const d = document.createElement('div'); d.className = 'medalla'; d.setAttribute('role', 'status'); document.body.appendChild(d);
  const cola = []; let on = false;
  const sig = () => { const x = cola.shift(); if (!x){ on = false; return; } on = true;
    d.innerHTML = `<i>${x.ico}</i><div><small>${esc(x.tipo)}</small><b>${esc(x.n)}</b></div>${x.pts ? `<span>+${x.pts} 🪙</span>` : ''}`; d.classList.add('ve'); snd('sell');
    setTimeout(() => { d.classList.remove('ve'); setTimeout(sig, 450); }, 3000); };
  return x => { cola.push(x); if (!on) sig(); };
})();
