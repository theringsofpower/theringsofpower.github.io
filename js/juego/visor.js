/* ---------- Visor con giro ---------- */
function open(i){
  hideTip();
  cur = (i + list.length) % list.length;
  $('lbcard').innerHTML = cardHTML(list[cur]);
  const mj = list[cur]._mej || []; $('lb').classList.toggle('con-mej', !!mj.length); $('lbmej').style.setProperty('--n', mj.length);
  $('lbmej').innerHTML = mj.length ? `<h3>Lleva puesto</h3><div>${mj.map((c, i) => `<button type="button" data-mj="${i + 1}" aria-label="${esc(c.nombre)}">${cardHTML(c)}</button>`).join('')}</div>` : '';
  $('lb').classList.toggle('single', list.length < 2);
  $('lb').classList.add('show');
}
const close = () => { hideTip(); $('lb').classList.remove('show'); };
const turn = () => $('lbcard').querySelector('.flip').classList.toggle('is-back');

function hideTip(){ $('tip').style.display = 'none'; }
function showTip(el){
  const t = $('tip'), k = el.dataset.tag;
  t.innerHTML = `<b>[${k}]</b>${esc(EFECTOS[k] || 'Sin descripción.')}`;
  t.style.display = 'block';
  const r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
  let x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
  let y = r.bottom + 8;
  if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 8);
  t.style.left = x + 'px'; t.style.top = y + 'px';
}
/* Arrastrar = inclinar con efecto holo · clic sin mover = girar / ver efecto */
const lbc = $('lbcard');
lbc.addEventListener('dragstart', e => e.preventDefault());
lbc.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  const card = lbc.querySelector('.card');
  if (!card) return;
  const tag = e.target.closest('.tag');
  const x0 = e.clientX, y0 = e.clientY;
  let moved = false;
  const tilt = ev => {
    const r = card.getBoundingClientRect();
    // el rectángulo ya está inclinado; usamos el centro, que no cambia
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const nx = Math.max(-1, Math.min(1, (ev.clientX - cx) / (r.width / 2)));
    const ny = Math.max(-1, Math.min(1, (ev.clientY - cy) / (r.height / 2)));
    const px = Math.max(0, Math.min(100, 50 + nx * 50)), py = Math.max(0, Math.min(100, 50 + ny * 50));
    const st = card.style;
    st.setProperty('--ry', (nx * 20).toFixed(1) + 'deg');
    st.setProperty('--rx', (-ny * 20).toFixed(1) + 'deg');
    st.setProperty('--sc', '1.04');
    st.setProperty('--mx', px.toFixed(0) + '%');
    st.setProperty('--my', py.toFixed(0) + '%');
    st.setProperty('--bx', px.toFixed(0) + '%');
    st.setProperty('--by', py.toFixed(0) + '%');
    st.setProperty('--lp', (1 - px / 100).toFixed(2));
    st.setProperty('--ho', '1');
  };
  const move = ev => {
    if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
    if (!moved) { moved = true; hideTip(); card.classList.add('dragging'); }
    tilt(ev);
  };
  const up = () => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    card.classList.remove('dragging');
    ['--rx','--ry','--sc','--ho','--lp'].forEach(v => card.style.removeProperty(v));
    if (moved) return;
    if (tag) showTip(tag);
    else { hideTip(); turn(); }
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
});
lbc.addEventListener('keydown', e => {
  const tag = e.target.closest('.tag');
  if (!tag || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault();
  showTip(tag);
});
$('prev').onclick = () => open(cur - 1);
$('next').onclick = () => open(cur + 1);
$('close').onclick = close;
$('lbmej').onclick = e => { const t = e.target.closest('.tag'), b = e.target.closest('[data-mj]'); if (t) showTip(t); else if (b) open(+b.dataset.mj); };
/* Un toque o clic en cualquier sitio que no sea la carta (ni las flechas) la cierra */
let lbFuera = false;
$('lb').addEventListener('pointerdown', e => { lbFuera = !e.target.closest('.card, .nav, #tip, #lbmej'); });
$('lb').onclick = e => { if (lbFuera && !e.target.closest('.card, .nav, #tip, #lbmej')) close(); else if (!e.target.closest('.tag, #tip')) hideTip(); lbFuera = false; };
document.addEventListener('keydown', e => {
  if (!$('lb').classList.contains('show')) return;
  if (e.key === 'Escape') { close(); }
  else if (e.key === 'ArrowLeft') open(cur - 1);
  else if (e.key === 'ArrowRight') open(cur + 1);
  else if (e.key === ' ') { e.preventDefault(); hideTip(); turn(); }
});
