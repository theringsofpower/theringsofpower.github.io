/* ---------- Fundas de cartas ----------
   La funda es el dorso de tus cartas: la ve tu rival en los duelos con amigos, y tú al robar, en la sala de Cartas y en el perfil.
   En la cuenta: Progreso 'funs' = conseguidas y 'fun' = la que se usa. Funda nueva: su imagen en img/fundas/<id>.webp y una línea en L. */
const Fundas = (() => {
  const L = [['clasica', 'Clásica'], ['sello', 'Sello de Sauron'], ['brujo', 'Rey Brujo'], ['ojo', 'Ojo de Sauron']].map(([id, n]) => ({id, n})), GEMA = {'Común':'c', 'Rara':'r', 'Élite':'e', 'Legendaria':'l'};
  const suyas = () => Progreso.lista('funs'), hay = id => L.some(x => x.id === id), mia = id => id === 'clasica' || suyas().includes(id), uso = () => { const f = Progreso.lee('fun'); return hay(f) && mia(f) ? f : 'clasica'; };
  const img = id => id === 'clasica' ? IMG.dorso('Común') : `${IMG_DIR}fundas/${id}.webp`, nombre = id => L.find(x => x.id === id).n, valida = id => hay(id) ? id : 'clasica';
  const usa = id => { if (!mia(id)) return; Progreso.pon('fun', id); saveGame(); pinta(); if (dlg.open) abre(); };
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'fuDlg'; dlg.setAttribute('aria-label', 'Elige tu funda'); document.body.appendChild(dlg);
  function abre(){
    dlg.innerHTML = `<h2>Elige tu funda</h2><div class="fuL">${L.map(x => { const m = mia(x.id), u = uso() === x.id; return `<button type="button" data-fu="${x.id}" class="${u ? 'uso' : ''}${m ? '' : ' cerr'}" aria-pressed="${u}"><img draggable="false" src="${img(x.id)}" alt="">${m ? '' : Personajes.candado}<b>${esc(x.n)}</b><i>${u ? 'En uso' : m ? 'Usar' : `Pase · nivel ${Pase.nivelDePremio('f', x.id)}`}</i></button>`; }).join('')}</div><p>Es el dorso de tus cartas. Tu rival la ve en los duelos con amigos.</p><div class="fd-btns"><button type="button" data-no>Cerrar</button></div>`; if (!dlg.open) dlg.showModal();
  }
  dlg.addEventListener('click', e => { const b = e.target.closest('[data-fu]'); if (e.target === dlg || e.target.closest('[data-no]')) return dlg.close(); if (!b) return; snd('click'); if (mia(b.dataset.fu)) return usa(b.dataset.fu); dlg.close(); Pase.abre(); });
  dlg.addEventListener('close', () => { dlg.innerHTML = ''; });
  const pinta = () => { const b = $('pfFun'), f = uso(); b.innerHTML = `<img draggable="false" src="${img(f)}" alt=""><b>${esc(nombre(f))}</b><span>Cambiar</span>`; };
  $('pfFun').onclick = () => { snd('click'); abre(); };
  /* Mano del rival: su funda, con una gema del color de la rareza para que se sepa lo mismo que con el dorso clásico */
  function rival(caja, c, f){
    const im = caja.firstChild, puesta = f && f !== 'clasica' && hay(f); setAttr(im, 'src', puesta ? img(f) : IMG.dorsoCarta(c)); setCls(caja, 'enemy-back' + (puesta ? ' funda g-' + (GEMA[c.rareza] || 'c') : ''));
  }
  /* Al robar, la carta llega de espaldas y se gira (solo si llevas una funda) */
  function roba(L){
    const f = uso(); if (f === 'clasica' || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    L.forEach(c => { const d = document.createElement('img'); d.className = 'fuGira'; d.draggable = false; d.alt = ''; d.src = img(f); c.appendChild(d); const fin = () => d.remove(); d.animate([{transform:'rotateY(0)'}, {transform:'rotateY(0)', offset:.45}, {transform:'rotateY(90deg)'}], {duration:520, easing:'ease-in'}).onfinish = fin; setTimeout(fin, 700); });
  }
  return {uso, usa, img, nombre, valida, mia, suyas, abre, pinta, rival, roba, L};
})();
