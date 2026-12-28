/* ---------- La forja de cartas ----------
   Las copias repetidas se funden en mithril y con mithril se forja la carta que falte.
   El mithril se guarda como etiqueta en SAVE.codes (ver progreso.js). De cada carta se conserva siempre una copia. */
const FUNDIR = {'Común':1, 'Rara':3, 'Élite':6, 'Legendaria':12};
const FORJAR = {'Común':10, 'Rara':30, 'Élite':70, 'Legendaria':130};
const FORJAR_OLA = 260;                                     // las cartas de marco especial cuestan el doble
const mithril = () => +Progreso.lee('mithril') || 0;
const ponMithril = n => Progreso.pon('mithril', Math.max(0, n));
const costeForja = c => c.especial ? FORJAR_OLA : FORJAR[c.rareza];
const tengo = id => SAVE.inv[id] || 0;
/* Copias que se pueden fundir: nunca la última, ni las que usa alguno de tus mazos */
const enMazos = id => Math.max(0, ...SAVE.decks.map(d => (ajustado(d.cartas).find(([x]) => x === id) || [0, 0])[1])) - (copiesOf(id) - tengo(id));
const sobran = id => Math.max(0, tengo(id) - Math.max(1, enMazos(id)));
const MTH = '<svg class="mth" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5 21 7v10l-9 5.500L3 17V7z" fill="#bfe9ff"/><path d="M12 1.5 21 7l-9 5-9-5z" fill="#f4fcff"/><path d="M12 12l9-5v10l-9 5.500z" fill="#6fb4d8"/></svg>';

let fjSel = null, fjFac = '', fjFiltro = '', fjBusy = false;
function renderForja(){
  $('fjMith').innerHTML = `${MTH} <b>${mithril()}</b> <span>de mithril</span>`;
  const L = CARDS.filter(c => c.bando !== TM && (!fjFac || c.bando === fjFac) && (!fjFiltro || (fjFiltro === 'falta' ? tengo(c.id) === 0 : sobran(c.id) > 0))).sort((a, b) => a.id - b.id);
  fjPag.set(L);
  document.querySelectorAll('#fjFiltros [data-f]').forEach(b => b.classList.toggle('on', b.dataset.f === fjFiltro));
  pintarYunque();
}
const fjPag = crearPaginas($('fjLista'), {get min(){ return bajo() ? 66 : amplio() ? 132 : 104; }, max:180, extra:10, get gap(){ return bajo() ? 12 : 18; }, vacio:'No hay cartas con este filtro.'}, c => { const n = tengo(c.id), mx = maxCopiesFor(c.id);
  return `<button type="button" class="fjc${n ? '' : ' no'}${fjSel === c.id ? ' sel' : ''}${n < mx && mithril() >= costeForja(c) ? ' puede' : ''}" data-id="${c.id}" aria-label="${esc(c.nombre)}">${cardHTML(c)}<span>${n}/${mx}</span></button>`; });
function pintarYunque(){
  const box = $('fjYunque'), c = fjSel && byId(fjSel);
  if (!c){ box.innerHTML = '<div class="fjVacio"><b>Elige una carta</b><p>Funde tus repetidas para conseguir mithril y forja con él las cartas que te falten.</p></div>'; return; }
  const n = tengo(c.id), mx = maxCopiesFor(c.id), s = sobran(c.id), k = costeForja(c), m = mithril();
  if (box._id !== c.id || !box.querySelector('.fjCarta')){
    box._id = c.id; box.innerHTML = `<div class="fjCarta">${cardHTML(c)}<i class="fjCalor"></i></div><div class="fjDatos"><p class="fjN"></p><div class="fjB"><button type="button" id="fjForjar"></button><button type="button" id="fjFundir"></button></div><small class="fjPor" role="status"></small></div>`;
  }
  box.querySelector('.fjCarta').classList.toggle('no', !n);
  box.querySelector('.fjN').innerHTML = `<b>${esc(c.nombre)}</b><br><span>${c.bando === NT ? 'Neutral' : esc(c.rareza)}</span> · <span>Tienes ${n} de ${mx}</span>`;
  const F = $('fjForjar'), D = $('fjFundir');
  F.innerHTML = `<span>Forjar</span> ${k} ${MTH}`; D.innerHTML = `<span>Fundir una</span> +${FUNDIR[c.rareza]} ${MTH}`;
  F.disabled = fjBusy || n >= mx || m < k; D.disabled = fjBusy || !s;
  box.querySelector('.fjPor').textContent = n >= mx ? 'Ya tienes todas las copias que caben en un mazo.' : m < k ? `Te faltan ${k - m} de mithril para forjarla.` : n > 1 && !s ? 'Tus repetidas están en uso en un mazo.' : '';
}
function chispas(el, n){
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('ligero')) return;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .55;
  for (let i = 0; i < n; i++){
    const e = document.createElement('i'), a = -Math.PI * Math.random(), v = 90 + Math.random() * 190; e.className = 'fjChispa'; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.appendChild(e);
    e.animate([{transform:'translate(0,0) scale(1)', opacity:1}, {transform:`translate(${Math.cos(a) * v}px,${Math.sin(a) * v}px) scale(.8)`, opacity:1, offset:.5}, {transform:`translate(${Math.cos(a) * v * 1.3}px,${Math.sin(a) * v * .4 + 130}px) scale(.1)`, opacity:0}], {duration:600 + Math.random() * 500, easing:'cubic-bezier(.1,.7,.5,1)'}).onfinish = () => e.remove();
  }
}
async function forjarCarta(){
  const c = byId(fjSel); if (fjBusy || !c || tengo(c.id) >= maxCopiesFor(c.id) || mithril() < costeForja(c)) return;
  /* Primero se anota y se guarda; la animación viene después, para que cerrar la web a mitad no pierda nada */
  ponMithril(mithril() - costeForja(c)); SAVE.inv[c.id] = tengo(c.id) + 1; saveGame(); suceso('forja', {c});
  fjBusy = true; const el = $('fjYunque').querySelector('.fjCarta'), z = ms => new Promise(r => setTimeout(r, ms)), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  $('fjForjar').disabled = $('fjFundir').disabled = true; $('fjMith').querySelector('b').textContent = mithril();
  el.classList.remove('no'); el.classList.add('candente');
  if (!quieto) for (let i = 0; i < 3; i++){ await z(i ? 430 : 350); window.GameSound && GameSound.hammer('click'); el.animate([{transform:'none'}, {transform:'translateY(7px) scale(1.03,.96)', offset:.25}, {transform:'none'}], {duration:240}); chispas(el, 16); }
  await z(quieto ? 0 : 380); snd('legendReveal'); chispas(el, 34); el.classList.replace('candente', 'enfria');
  await z(quieto ? 0 : 900); el.classList.remove('enfria'); fjBusy = false; if ($('yunque').classList.contains('show')) renderForja();
}
function fundirCarta(){
  const c = byId(fjSel); if (fjBusy || !c || sobran(c.id) < 1) return;
  SAVE.inv[c.id]--; ponMithril(mithril() + FUNDIR[c.rareza]); saveGame(); suceso('funde', {c}); snd('sell');
  const el = $('fjYunque').querySelector('.fjCarta'); chispas(el, 10); el.animate([{filter:'brightness(2.2) sepia(1) saturate(4) hue-rotate(-20deg)'}, {filter:'none'}], {duration:500});
  renderForja();
}
function abrirForja(id){ fjSel = id || null; fjBusy = false; $('fjYunque')._id = 0; renderForja(); show('yunque'); $('yunque').scrollTop = 0; }
$('fjLista').onclick = e => { const b = e.target.closest('.fjc'); if (!b || fjBusy) return; fjSel = +b.dataset.id; snd('click'); document.querySelectorAll('.fjc.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); pintarYunque(); };
$('fjYunque').onclick = e => { if (e.target.closest('#fjForjar')) forjarCarta(); else if (e.target.closest('#fjFundir')) fundirCarta(); else if (e.target.closest('.fjCarta') && !fjBusy){ list = [byId(fjSel)]; open(0); } };
$('fjFiltros').onclick = e => { const b = e.target.closest('[data-f]'); if (b){ fjFiltro = fjFiltro === b.dataset.f ? '' : b.dataset.f; renderForja(); } };
$('fjFac').onchange = e => { fjFac = e.target.value; renderForja(); };
$('fjBack').onclick = () => { show('coll'); render(); };
$('collForja').onclick = $('shopForja').onclick = () => abrirForja();
