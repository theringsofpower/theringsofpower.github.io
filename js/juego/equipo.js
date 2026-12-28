/* ---------- Con quién juegas: personaje y mazo, a la vista y a un clic ----------
   Chapa en la barra de la Senda + ventana para cambiarlos sin volver a la forja. Usa los mismos estilos que la sala del duelo (css/red.css). */
const Equipo = (() => {
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg prep'; dlg.id = 'eligeDlg'; dlg.setAttribute('aria-label', 'Personaje y mazo'); document.body.appendChild(dlg);
  const chapa = document.createElement('button'); chapa.type = 'button'; chapa.id = 'sendaEquipo'; chapa.className = 'equipo'; $('sendaTot').before(chapa);
  const pinta = () => { const h = hero(); chapa.innerHTML = `<img src="${h.img}" alt=""><span><small>Juegas con</small><b><span>${esc(h.n)}</span> · <span>${esc(activeDeck().nombre || '')}</span></b></span><i>Cambiar</i>`; };
  /* o = null: tu personaje y tu mazo de siempre. La Expedición pasa los suyos: {h, usaH, D:[{id, nombre, clase}] o null, d, usaD, nota} */
  let o = null;
  const abre = op => {
    if (op !== undefined) o = op; const act = o ? o.d() : activeDeck().id, yo = o ? o.h() : heroId, D = o ? o.D : allDecks(), P = PODERES[yo], pos = [...dlg.querySelectorAll('.sr-hs,.sr-ds')].map(x => x.scrollTop);
    dlg.innerHTML = `<h2>¿Con quién juegas?</h2><div class="sr-prep">
      <section><h3>Tu personaje</h3><div class="sr-hs">${HEROES.map(h => `<button type="button"${Personajes.cls(h.id)} data-h="${h.id}" aria-pressed="${h.id === yo}"><img src="${h.img}" alt=""><span>${esc(h.n)}</span>${Personajes.can(h.id)}</button>`).join('')}</div><p class="sr-pw"><b>${esc(P.n)}</b> <span>${esc(P.d)}</span></p></section>
      <section><h3>Tu mazo</h3>${D ? `<div class="sr-ds">${D.map(d => `<button type="button" data-d="${esc(String(d.id))}" aria-pressed="${String(d.id) === String(act)}"><img src="${DECK_IMG[d.clase] || DECK_IMG.mixed}" alt=""><span>${esc(d.nombre)}</span></button>`).join('')}</div>` : `<p class="sr-fijo"><img src="${DECK_IMG[o.clase()]}" alt=""><span>${o.nota}</span></p>`}</section></div>
      <div class="fd-btns"><button type="button" data-ok>Listo</button></div>`;
    dlg.querySelectorAll('.sr-hs,.sr-ds').forEach((x, i) => { if (pos[i] !== undefined) x.scrollTop = pos[i]; else { const s = x.querySelector('[aria-pressed="true"]'); if (s) x.scrollTop = s.offsetTop - x.offsetTop - 20; } });
    if (!dlg.open) dlg.showModal();
  };
  dlg.addEventListener('click', e => {
    if (e.target === dlg || e.target.closest('[data-ok]')){ snd('click'); return dlg.close(); }
    const h = e.target.closest('[data-h]'), d = e.target.closest('[data-d]'); if (!h && !d) return; snd('click');
    const pon = id => { o ? o.usaH(id) : usaHeroe(id); pinta(); abre(); };
    if (h){ if (!Personajes.libre(h.dataset.h)) return Personajes.abre(h.dataset.h, pon); pon(h.dataset.h); } else { o ? o.usaD(d.dataset.d) : usaMazo(d.dataset.d); pinta(); abre(); }
  });
  dlg.addEventListener('close', () => { dlg.innerHTML = ''; });
  chapa.onclick = () => { snd('click'); abre(null); };
  const _r = renderSenda; renderSenda = () => { _r(); pinta(); };
  return {abre, pinta};
})();

/* Paso entre el selector de modos, la Senda y la Expedición: un fundido corto con un leve acercamiento, sin la losa lateral */
const Velo = (() => {
  const v = document.createElement('div'); v.id = 'modoVelo'; v.setAttribute('aria-hidden', 'true'); document.body.appendChild(v); let on = false;
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (hacer, desde) => {
    if (on) return; if (quieto()) return hacer(); on = true; v.classList.add('ve'); if (desde) desde.classList.add('entra');
    setTimeout(() => { try { hacer(); } finally { if (desde) desde.classList.remove('entra'); requestAnimationFrame(() => requestAnimationFrame(() => { v.classList.remove('ve'); setTimeout(() => { on = false; }, 220); })); } }, 170);
  };
})();
