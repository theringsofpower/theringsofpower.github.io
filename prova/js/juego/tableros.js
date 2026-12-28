/* ---------- Tableros ----------
   Uno por facción. Se compran en la Tienda y se eligen aquí o en el perfil. En la cuenta: Progreso 'tabs' = comprados y 'tab' = el que se usa.
   Cada tablero son dos imágenes (img/tableros/<id>_t = el tablero, <id>_f = lo que hay detrás; _p = versión para el móvil), que solo se bajan si se usan. */
const Tableros = (() => {
  const PRECIO = 1500, L = [['clasico', 'La mesa de la forja', 'El tablero de siempre.'], ['elfos', 'Los Dos Árboles', 'La luz que iluminó Valinor.'], ['oscuros', 'El trono de Mordor', 'La roca arde bajo el Señor Oscuro.'], ['enanos', 'Los salones de Khazad-dûm', 'Mil faroles en el corazón de la montaña.'],
    ['numenor', 'La isla de Númenor', 'La ciudad blanca a orillas del mar.'], ['nazgul', 'Las torres de Gundabad', 'Donde los Nueve aguardan en la niebla.'], ['pelosos', 'La cosecha de los Pelosos', 'Fruta fresca y nadie se queda atrás.']].map(([id, n, d]) => ({id, n, d}));
  const suyos = () => Progreso.lista('tabs'), mio = id => id === 'clasico' || SAVE.invitado || esAdmin() || suyos().includes(id), uso = () => { const t = Progreso.lee('tab'); return L.some(x => x.id === t) && mio(t) ? t : 'clasico'; }, vista = id => `${IMG_DIR}tableros/${id}_v.webp`;
  const aplica = () => { const t = uso(); if (t === 'clasico') delete document.body.dataset.tablero; else document.body.dataset.tablero = t; };
  const prepara = () => { const t = uso(), m = innerHeight <= 520 ? '_p' : ''; if (t !== 'clasico') ['t', 'f'].forEach(k => { new Image().src = `${IMG_DIR}tableros/${t}_${k}${m}.webp`; }); };
  const lista = () => L.map(t => { const m = mio(t.id), u = uso() === t.id; return `<button type="button" class="tbT${u ? ' uso' : ''}${m ? '' : ' cerr'}" data-tb="${t.id}" aria-pressed="${u}"><img class="pjNo" draggable="false" src="${vista(t.id)}" alt=""><b>${esc(t.n)}</b><i>${u ? 'En uso' : m ? 'Usar' : `🪙 ${PRECIO}`}</i></button>`; }).join('');
  let cambia = () => {};
  const usa = id => { Progreso.pon('tab', id); saveGame(); aplica(); prepara(); pinta(); };
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'tbDlg'; dlg.setAttribute('aria-label', 'Tablero'); document.body.appendChild(dlg); let ficha = '';
  const pinta = () => { $('tableros').innerHTML = lista(); if (dlg.open && !ficha) dlg.querySelector('.tbL').innerHTML = lista(); cambia(); };
  function abre(){ ficha = ''; dlg.classList.remove('una'); dlg.innerHTML = `<h2>Elige tu tablero</h2><div class="tbL">${lista()}</div><div class="fd-btns"><button type="button" data-no>Cerrar</button></div>`; if (!dlg.open) dlg.showModal(); }
  let desde = false;
  function ver(id){
    const t = L.find(x => x.id === id), falta = PRECIO - SAVE.pts; desde = dlg.open; ficha = id; dlg.classList.add('una');
    dlg.innerHTML = `<h2>${esc(t.n)}</h2><img class="tbG" draggable="false" src="${vista(id)}" alt=""><p>${esc(t.d)}</p><p class="pjReto">${falta > 0 ? `Te faltan ${falta} puntos. Ganas más jugando partidas.` : `Tienes ${SAVE.pts} puntos.`}</p><div class="fd-btns"><button type="button" data-no>Volver</button><button type="button" class="pjSi" data-si${falta > 0 ? ' disabled' : ''}><span>Comprar</span> · 🪙 ${PRECIO}</button></div>`; if (!dlg.open) dlg.showModal();
  }
  const vuelve = () => { if (ficha && desde) return abre(); dlg.close(); };
  const toca = e => { const b = e.target.closest('[data-tb]'); if (!b) return false; snd('click'); if (mio(b.dataset.tb)) usa(b.dataset.tb); else ver(b.dataset.tb); return true; };
  dlg.addEventListener('click', e => {
    if (toca(e)) return; if (e.target === dlg) return dlg.close(); if (e.target.closest('[data-no]')) return vuelve();
    if (e.target.closest('[data-si]') && SAVE.pts >= PRECIO && ficha && !mio(ficha)){ SAVE.pts -= PRECIO; Progreso.pon('tabs', [...suyos(), ficha].join(',')); updateBal(); snd('legend'); const id = ficha; vuelve(); ficha = ''; usa(id); }
  });
  dlg.addEventListener('close', () => { ficha = ''; dlg.innerHTML = ''; });
  $('tableros').addEventListener('click', toca);
  /* Pestañas de la Tienda */
  const pesta = k => { $('shop').classList.toggle('ver-tableros', k === 'tableros'); $('shopTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); if (k === 'tableros') pinta(); };
  $('shopTabs').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b){ snd('click'); pesta(b.dataset.k); } });
  oyentes.push(t => { if (t === 'prepara') aplica(); });
  addEventListener('load', () => setTimeout(prepara, 6000));
  return {abre, uso, vista, aplica, prepara, nombre:id => L.find(t => t.id === id).n, alCambiar:f => { cambia = f; }, tienda:() => pesta('tableros')};
})();
