/* ---------- Tableros ----------
   Se compran en la Tienda y se eligen aquí o en el perfil. En la cuenta: Progreso 'tabs' = comprados y 'tab' = el que se usa.
   Cada tablero son dos imágenes (img/tableros/<id>_t = el tablero, <id>_f = lo que hay detrás; _p = versión para el móvil), que solo se bajan si se usan. */
const Tableros = (() => {
  const PRECIO = 1500, L = [['clasico', 'La mesa de la forja', 'El tablero de siempre.'], ['elfos', 'La piedra de los elfos', 'Plata, filigrana de oro y piedra de luna.'], ['enanos', 'El granito de Khazad-dûm', 'Hierro, cobre y runas talladas en la roca.'], ['oscuros', 'El trono de Mordor', 'Un marco de roca que todavía arde.'],
    ['nazgul', 'Las torres de Gundabad', 'Hielo que nunca se derrite.'], ['valinor', 'La luz de Valinor', 'Mármol blanco bajo la luz del oro y de la plata.'], ['magia', 'El círculo de runas', 'Obsidiana, estrellas y palabras que brillan.']].map(([id, n, d]) => ({id, n, d}));
  const suyos = () => Progreso.lista('tabs'), mio = id => id === 'clasico' || suyos().includes(id), uso = () => { const t = Progreso.lee('tab'); return L.some(x => x.id === t) && mio(t) ? t : 'clasico'; }, vista = id => `${IMG_DIR}tableros/${id}_v.webp`;
  const aplica = () => { const t = uso(); if (t === 'clasico') delete document.body.dataset.tablero; else document.body.dataset.tablero = t; };
  const prepara = () => { const t = uso(), m = innerHeight <= 520 ? '_p' : ''; if (t !== 'clasico') ['t', 'f'].forEach(k => { new Image().src = `${IMG_DIR}tableros/${t}_${k}${m}.webp`; }); };
  const lupa = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.500"/><path d="M15.500 15.500L21 21"/></svg>';
  const lista = () => L.map(t => { const m = mio(t.id), u = uso() === t.id; return `<div class="tbC"><button type="button" class="tbT${u ? ' uso' : ''}${m ? '' : ' cerr'}" data-tb="${t.id}" aria-pressed="${u}"><img class="pjNo" draggable="false" src="${vista(t.id)}" alt=""><b>${esc(t.n)}</b><i>${u ? 'En uso' : m ? 'Usar' : `🪙 ${PRECIO}`}</i></button><button type="button" class="tbLupa" data-lupa="${t.id}" aria-label="Ver cómo queda" title="Ver cómo queda">${lupa}</button></div>`; }).join('');
  /* Vista previa a pantalla completa, con cartas puestas: con la lupa se queda abierta; manteniendo pulsado, solo mientras se pulsa */
  const pv = document.createElement('dialog'); pv.id = 'tbPrev'; document.body.appendChild(pv);
  const MUESTRA = {clasico:[11, 26, 41], elfos:[8, 12, 11], oscuros:[21, 26, 24], enanos:[30, 29, 34], nazgul:[58, 63, 62], valinor:[13, 12, 9], magia:[87, 89, 85]}, RIVAL = {clasico:'sauron', elfos:'sauron', oscuros:'galadriel', enanos:'sauron', nazgul:'gilgalad', valinor:'brujo', magia:'brujo'};
  function previa(id, corta){
    const t = L.find(x => x.id === id), p = innerHeight <= 520 ? '_p' : '', B = id === 'clasico' ? ['paneljugar/tablero_imagenes', 'paneljugar/fondo-tablero'] : [`tableros/${id}_t${p}`, `tableros/${id}_f${p}`], fila = (C, k) => `<div class="tpF ${k}">${C.map(c => `<span>${cardHTML(byId(c))}</span>`).join('')}</div>`, r = HEROES.find(h => h.id === RIVAL[id]);
    pv.setAttribute('aria-label', t.n); pv.classList.toggle('corta', !!corta); pv.style.backgroundImage = `url("${IMG_DIR + B[1]}.webp")`;
    pv.innerHTML = `<div class="tpM" style="background-image:url('${IMG_DIR + B[0]}.webp')"><img class="tpR" src="${r.img}" alt=""><img class="tpY" src="${hero().img}" alt=""><b class="n1">20</b><b class="n2">4</b><b class="n3">5</b><b class="n4">20</b>${fila([19, 115, 119], 'e')}${fila(MUESTRA[id], 'p')}</div><div class="tpP"><span>${esc(t.n)}</span>${corta ? '' : `<button type="button" data-cierra>Cerrar</button><button type="button" class="pjSi" data-elige="${id}">${uso() === id ? 'En uso' : mio(id) ? 'Usar' : `Comprar · 🪙 ${PRECIO}`}</button>`}</div>`; if (!pv.open) pv.showModal();
  }
  pv.addEventListener('click', e => { const b = e.target.closest('[data-elige]'); if (!b && !e.target.closest('[data-cierra]') && e.target !== pv) return; snd('click'); pv.close(); if (b && uso() !== b.dataset.elige) mio(b.dataset.elige) ? usa(b.dataset.elige) : ver(b.dataset.elige); });
  let dedo = 0, larga = false; const suelta = () => { clearTimeout(dedo); if (pv.open && pv.classList.contains('corta')) pv.close(); };
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-tb]'); larga = false; if (b) dedo = setTimeout(() => { larga = true; snd('swipe'); previa(b.dataset.tb, true); }, 380); });
  ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, suelta)); document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.tbC,#tbPrev')) e.preventDefault(); });

  let cambia = () => {};
  /* Tableros retirados que alguien llegó a comprar: se devuelven los puntos */
  const devuelve = () => { const T = suyos(), q = T.filter(id => L.some(x => x.id === id)); if (q.length < T.length){ SAVE.pts += PRECIO * (T.length - q.length); Progreso.pon('tabs', q.join(',')); saveGame(); updateBal(); } };
  const usa = id => { Progreso.pon('tab', id); saveGame(); aplica(); prepara(); pinta(); };
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'tbDlg'; dlg.setAttribute('aria-label', 'Tablero'); document.body.appendChild(dlg); let ficha = '';
  const pinta = () => { $('tableros').innerHTML = lista(); if (dlg.open && !ficha) dlg.querySelector('.tbL').innerHTML = lista(); cambia(); };
  function abre(){ ficha = ''; dlg.classList.remove('una'); dlg.innerHTML = `<h2>Elige tu tablero</h2><div class="tbL">${lista()}</div><div class="fd-btns"><button type="button" data-no>Cerrar</button></div>`; if (!dlg.open) dlg.showModal(); }
  let desde = false;
  function ver(id){
    const t = L.find(x => x.id === id), falta = PRECIO - SAVE.pts; desde = dlg.open; ficha = id; dlg.classList.add('una');
    dlg.innerHTML = `<h2>${esc(t.n)}</h2><button type="button" class="tbGv" data-lupa="${id}" aria-label="Ver cómo queda"><img class="tbG" draggable="false" src="${vista(id)}" alt=""><span>${lupa}<b>Ver cómo queda</b></span></button><p>${esc(t.d)}</p><p class="pjReto">${falta > 0 ? `Te faltan ${falta} puntos. Ganas más jugando partidas.` : `Tienes ${SAVE.pts} puntos.`}</p><div class="fd-btns"><button type="button" data-no>Volver</button><button type="button" class="pjSi" data-si${falta > 0 ? ' disabled' : ''}><span>Comprar</span> · 🪙 ${PRECIO}</button></div>`; if (!dlg.open) dlg.showModal();
  }
  const vuelve = () => { if (ficha && desde) return abre(); dlg.close(); };
  const toca = e => { if (larga){ larga = false; return true; } const z = e.target.closest('[data-lupa]'); if (z){ snd('click'); previa(z.dataset.lupa); return true; } const b = e.target.closest('[data-tb]'); if (!b) return false; snd('click'); if (mio(b.dataset.tb)) usa(b.dataset.tb); else ver(b.dataset.tb); return true; };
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
  return {abre, devuelve, uso, vista, aplica, prepara, nombre:id => L.find(t => t.id === id).n, alCambiar:f => { cambia = f; }, tienda:() => pesta('tableros')};
})();
