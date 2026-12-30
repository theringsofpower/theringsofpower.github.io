/* ---------- Perfil, títulos y sala de Cartas ----------
   Todo viaja con la cuenta en Progreso: 'tit' = título puesto, 'fav' = hasta 4 cartas favoritas (ids). En el duelo con un amigo se envían
   solo sus claves (nunca texto) y cada navegador las comprueba aquí. */
const TITULOS = [   // clave, texto, cómo se consigue ('' = de regalo), condición
  ['viajero', 'Viajero de la Tierra Media', ''], ['aprendiz', 'Aprendiz de herrero', ''], ['caminante', 'Caminante sin rumbo', ''], ['amigo', 'Amigo de los Pelosos', ''],
  ['veterano', 'Veterano de mil batallas', 'Gana 10 duelos.', () => tieneGesta('diez')],
  ['estratega', 'Mente maestra', 'Vence a la IA difícil.', () => tieneGesta('dificil')],
  ['intocable', 'El Intocable', 'Gana con 20 de VIDA o más.', () => tieneGesta('intacto')],
  ['ola', 'Señor de las mareas', 'Destruye 3 unidades enemigas con tu Gran Ola.', () => tieneGesta('ola')],
  ['gandalf', 'Amigo de Gandalf', 'Convierte a El Extraño en Gandalf.', () => tieneGesta('gandalf')],
  ['cazador', 'Cazador de Nazgûl', 'Vence a Nazganol.', () => tieneGesta('bru')],
  ['herrero', 'Heredero de Celebrimbor', 'Forja una carta Legendaria.', () => tieneGesta('mithril')],
  ['coleccion', 'Guardián de reliquias', 'Consigue la mitad de las cartas.', () => tieneGesta('mitad')],
  ['album', 'Señor de todas las cartas', 'Consigue todas las cartas.', () => tieneGesta('todas')],
  ['anillo', 'Portador del Anillo', 'Completa La Senda de los Anillos.', () => tieneGesta('senda')],
  ['luz', 'Luz de la Segunda Edad', 'Completa la segunda Senda.', () => tieneGesta('sendaB')],
  ['valinor', 'El que volvió de Valinor', 'Completa la tercera Senda.', () => tieneGesta('sendaC')],
  ['mordor', 'Superviviente de Mordor', 'Completa una Expedición.', () => Expedicion.record().veces >= 1],
  ['leyenda', 'Leyenda de los caminos', 'Completa 5 Expediciones.', () => Expedicion.record().veces >= 5],
  ['forja', 'Señor de la Forja', 'Solo para el creador del juego.', () => esAdmin()]
].map(([id, n, d, ok]) => ({id, n, d, ok:ok || (() => true)}));
const Perfil = (() => {
  const FAVS = 4, NT_TIT = 'viajero', titulo = id => TITULOS.find(t => t.id === id);
  const mio = () => { const t = titulo(Progreso.lee('tit')); return t && t.ok() ? t.id : esAdmin() && !Progreso.lee('tit') ? 'forja' : NT_TIT; };
  const favs = () => Progreso.lista('fav').map(Number).filter(id => byId(id) && copiesOf(id) > 0).slice(0, FAVS);
  const enLinea = () => !!(window.GameBridge && GameBridge.online), nombre = () => (enLinea() && $('ropNick') && $('ropNick').textContent.trim()) || 'Invitado';
  const capitulo = () => SENDA.filter(c => estrellas(c.id) & 1).length;

  const dato = (v, k, extra, pc) => `<div class="pfDato"><b>${v}</b><small>${k}</small>${pc !== undefined ? `<i><u style="width:${pc}%"></u></i>` : ''}<em>${extra || ''}</em></div>`;
  const datos = p => dato(`${p.senda} / ${SENDA.length}`, 'La Senda', p.senda >= SENDA.length ? 'Completada' : esc(SENDA[p.senda].n), p.senda / SENDA.length * 100)
    + dato(p.exp.veces, 'Expediciones completadas', p.exp.mejor ? `Récord: ${p.exp.mejor} / 8` : 'Aún sin empezar', p.exp.mejor / 8 * 100)
    + dato(p.w, 'Victorias', p.l === null ? '' : `${p.l | 0} derrotas`)
    + dato(`${p.col} / ${CARTAS_ALBUM}`, 'Colección', '', p.col / CARTAS_ALBUM * 100)
    + dato(`${p.ges} / ${GESTAS.length}`, 'Logros', '', p.ges / GESTAS.length * 100);
  function pinta(){
    const h = hero(), t = titulo(mio()), f = favs(), n = cartasDistintas(), W = enLinea() ? GameBridge.stats : {wins:+Progreso.lee('victorias') || 0, losses:null}, cap = capitulo(), X = Expedicion.record();
    $('pfYo').innerHTML = `<button type="button" class="pfCara" id="pfCara" aria-label="Cambiar personaje"><img draggable="false" src="${h.img}" alt=""><span>Cambiar</span></button>
      <h3${enLinea() ? ' translate="no"' : ''}>${esc(nombre())}</h3>
      <div class="pfTit"><button type="button" id="pfTitB" aria-haspopup="listbox" aria-expanded="false"><span>${esc(t.n)}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div id="pfTitL" role="listbox" aria-label="Títulos" hidden></div></div>
      <p class="pfPod"><b>${esc(h.n)}</b><span>${esc(PODERES[h.id].n)}</span></p>`;
    $('pfFavs').innerHTML = Array.from({length:FAVS}, (_, i) => f[i] ? `<button type="button" data-fav="${i}" aria-label="Cambiar carta favorita">${cardHTML(byId(f[i]))}</button>` : `<button type="button" class="pfHueco" data-fav="${i}"><span>+</span><small>Elegir carta</small></button>`).join('');
    $('pfDatos').innerHTML = datos({senda:cap, exp:X, w:W.wins | 0, l:W.losses, col:n, ges:Progreso.lista('gestas').length});
    pintaTab(); $('pfSalir').hidden = !enLinea(); $('pfNota').hidden = enLinea(); enteras($('perfil'));
  }
  const pintaTab = () => { const t = Tableros.uso(); $('pfTab').innerHTML = `<img draggable="false" src="${Tableros.vista(t)}" alt=""><b>${esc(Tableros.nombre(t))}</b><span>Cambiar</span>`; };
  Tableros.alCambiar(pintaTab); $('pfTab').onclick = () => { snd('click'); Tableros.abre(); };
  const lista = si => {
    const L = $('pfTitL'), m = mio(), tengo = TITULOS.filter(t => t.ok()); if (si === undefined) si = L.hidden;
    if (si) L.innerHTML = [...tengo, ...TITULOS.filter(t => !t.ok() && t.id !== 'forja')].map(t => t.ok() ? `<button type="button" role="option" data-t="${t.id}" aria-selected="${t.id === m}">${esc(t.n)}</button>` : `<div class="cerrado"><b>${esc(t.n)}</b><small>${esc(t.d)}</small></div>`).join('');
    L.hidden = !si; $('pfTitB').setAttribute('aria-expanded', si);
  };
  /* Elegir carta favorita */
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'favDlg'; dlg.setAttribute('aria-label', 'Elige una carta favorita'); document.body.appendChild(dlg);
  let hueco = 0, fac = '';
  const elige = () => {
    const F = favs(), L = CARDS.filter(c => copiesOf(c.id) > 0 && (!fac || c.bando === fac)).sort((a, b) => RAR_ORD[b.rareza] - RAR_ORD[a.rareza] || a.id - b.id);
    dlg.innerHTML = `<h2>Elige una carta favorita</h2><div class="favF">${['', E, O, D, N, Z, H, NT].map(f => `<button type="button" data-f="${f}" aria-pressed="${f === fac}">${f ? esc(nomBando(f)) : 'Todas'}</button>`).join('')}</div>
      <div class="favL">${L.map(c => `<button type="button" data-c="${c.id}"${F.includes(c.id) ? ' class="ya"' : ''} aria-label="${esc(c.nombre)}">${cardHTML(c)}</button>`).join('')}</div>
      <div class="fd-btns">${F[hueco] ? '<button type="button" data-q>Quitar</button>' : ''}<button type="button" data-x>Cerrar</button></div>`; if (!dlg.open) dlg.showModal();
  };
  dlg.addEventListener('click', e => {
    const f = e.target.closest('[data-f]'), c = e.target.closest('[data-c]'); if (e.target === dlg || e.target.closest('[data-x]')) return dlg.close();
    if (f){ fac = f.dataset.f; snd('click'); return elige(); }
    const L = favs(); if (e.target.closest('[data-q]')) L.splice(hueco, 1); else if (c){ const id = +c.dataset.c, ya = L.indexOf(id); if (ya >= 0 && L[hueco]) L[ya] = L[hueco]; else if (ya >= 0) L.splice(ya, 1); if (hueco < L.length) L[hueco] = id; else L.push(id); } else return;
    snd('swipe'); Progreso.pon('fav', [...new Set(L)].join(',')); saveGame(); dlg.close(); pinta();
  });
  dlg.addEventListener('close', () => { dlg.innerHTML = ''; });
  $('perfil').addEventListener('click', e => {
    const t = e.target.closest('[data-t]'), f = e.target.closest('[data-fav]');
    if (t){ Progreso.pon('tit', t.dataset.t); saveGame(); snd('click'); return pinta(); }
    if (e.target.closest('#pfTitB')){ snd('click'); return lista(); } if (!e.target.closest('#pfTitL') && $('pfTitL') && !$('pfTitL').hidden) lista(false);
    if (e.target.closest('#pfCara')){ snd('click'); renderChars(); vuelta = 'perfil'; return show('chars'); }
    if (f){ snd('click'); hueco = Math.min(+f.dataset.fav, favs().length); fac = ''; elige(); }
  });
  $('pfNov').onclick = () => { snd('click'); $('papelNovedades').click(); avisoNov(); };
  const avisoNov = () => ['pfNov', 'forgePerfil'].forEach(id => $(id).classList.toggle('con-aviso', $('papelNovedades').classList.contains('nuevo')));
  $('papelNovedades').addEventListener('click', avisoNov); avisoNov();
  $('pfSalir').onclick = () => $('ropLogout').click();
  /* Personaje se abre desde la forja o desde aquí: «Volver» lleva a donde estabas */
  let vuelta = ''; const _p = $('forgeCharacter').onclick; $('forgeCharacter').onclick = () => { vuelta = ''; _p(); };
  $('btnBack4').onclick = () => { if (vuelta){ vuelta = ''; return Velo(abre); } returnToForge(); };
  const abre = () => { pinta(); Fundas.pinta(); show('perfil'); };
  $('forgePerfil').onclick = abre; $('perfilBack').onclick = returnToForge;

  /* ---- Sala de Cartas: colección y mazos ---- */
  const caja = d => Marcos.img(d);
  const abanico = L => L.map((x, i) => `<span style="--i:${i - (L.length - 1) / 2}">${x}</span>`).join('');
  const pon = (id, h) => { const e = $(id); if (e._h !== h){ e._h = h; e.innerHTML = h; } };   // si no ha cambiado nada no se vuelve a dibujar
  function cartas(){
    const f = favs().map(byId), L = [...f, ...CARDS.filter(c => copiesOf(c.id) > 0 && !f.includes(c)).sort((a, b) => RAR_ORD[b.rareza] - RAR_ORD[a.rareza])].slice(0, 5), act = activeDeck(), todos = allDecks(), D = todos.filter(d => d.id !== act.id).slice(0, 3);
    pon('cartasFan', abanico(Array.from({length:5}, (_, i) => L[i] ? cardHTML(L[i]) : `<img class="dorso" draggable="false" src="${Fundas.img(Fundas.uso())}" alt="">`))); pon('mazosTab', `<img draggable="false" src="${IMG_DIR}tableros/${Tableros.uso()}_m.webp" alt=""><img class="r" draggable="false" src="${SAURON}" alt=""><img class="y" draggable="false" src="${hero().img}" alt="">`); pon('mazosFan', abanico([D[1], D[0], D[2]].map((d, i) => `<img draggable="false"${d ? '' : ' class="dorso"'} ${d ? caja(d) : `src="${Fundas.uso() !== 'clasica' ? Fundas.img(Fundas.uso()) : IMG.dorso(['Común', 'Élite', 'Rara'][i])}"`} alt="">`)));
    $('cartasBar').style.width = cartasDistintas() / CARTAS_ALBUM * 100 + '%'; $('cartasEst').textContent = `${cartasDistintas()} / ${CARTAS_ALBUM} cartas`; $('mazosEst').textContent = todos.length === 1 ? '1 mazo' : `${todos.length} mazos`;
    pon('usoFan', `<span>${Fundas.uso() === 'clasica' ? '' : `<img class="fuDet" draggable="false" src="${Fundas.img(Fundas.uso())}" alt="">`}<img draggable="false" ${caja(act)} alt=""></span>`); $('usoNom').innerHTML = `<span translate="${act.user ? 'no' : 'yes'}">${esc(act.nombre || '')}</span>`; enteras($('cartas'));
  }
  /* Mazo en uso: aquí se elige con qué mazo juegas y qué funda llevan sus cartas. Cada toque se aplica al momento */
  const mz = document.createElement('dialog'); mz.className = 'forja-dlg'; mz.id = 'mazoDlg'; mz.setAttribute('aria-label', 'Tu mazo y tu funda'); document.body.appendChild(mz); let mzT = 'm', mzV = '';
  function eligeMazo(){
    const a = activeDeck(), L = allDecks(), f = mzV || Fundas.uso(), ok = Fundas.mia(f), y = mz.querySelector('.mrR')?.scrollTop || 0;
    mz.innerHTML = `<h2>Tu mazo y tu funda</h2><div class="mrC"><div class="mrV"><div class="mzP"><img class="mzF" draggable="false" src="${Fundas.img(f)}" alt=""><img class="mzM" draggable="false" ${caja(a)} alt=""></div><span${a.user ? ' translate="no"' : ''}>${esc(a.nombre || '')}</span><small>${ok ? esc('Funda: ' + Fundas.nombre(f)) : `Pase de batalla · nivel ${Pase.nivelDePremio('f', f)}`}</small></div>
      <div class="mrD"><div class="mrT" role="group"><button type="button" data-t="m" aria-pressed="${mzT === 'm'}">Mazo</button><button type="button" data-t="f" aria-pressed="${mzT === 'f'}">Funda</button></div><div class="mrR">${mzT === 'm'
      ? `<div class="mrG mzG">${L.map(d => `<button type="button" data-d="${esc(d.id)}" class="${d.id === a.id ? 'uso' : ''}" aria-pressed="${d.id === a.id}"><img draggable="false" ${caja(d)} alt=""><b${d.user ? ' translate="no"' : ''}>${esc(d.nombre || '')}</b></button>`).join('')}</div>${L.length === 1 ? '<p>Solo tienes este mazo. Puedes crear más en «Tus mazos».</p>' : ''}`
      : `<div class="mrG mzG">${Fundas.L.map(x => { const m = Fundas.mia(x.id); return `<button type="button" data-u="${x.id}" class="${f === x.id ? 'uso' : ''}${m ? '' : ' cerr'}" aria-pressed="${f === x.id}"><img draggable="false" src="${Fundas.img(x.id)}" alt="">${m ? '' : Personajes.candado}<b>${esc(x.n)}</b></button>`; }).join('')}</div><p>Es el dorso de tus cartas. Tu rival la ve en los duelos con amigos.</p>`}</div></div></div>
      <div class="fd-btns">${ok ? '<button type="button" data-p>Cambiar la portada</button>' : '<button type="button" data-pase>Ir al pase</button>'}<button type="button" data-x>Listo</button></div>`; mz.querySelector('.mrR').scrollTop = y; if (!mz.open) mz.showModal();
  }
  $('cartasUso').onclick = () => { snd('click'); mzT = 'm'; mzV = ''; eligeMazo(); };
  mz.addEventListener('click', e => {
    if (e.target === mz || e.target.closest('[data-x]')) return mz.close(); const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
    if ('p' in D){ snd('click'); const a = activeDeck(); return Marcos.elige(Marcos.de(a), q => { Marcos.pon(a, q); saveGame(); cartas(); eligeMazo(); }); } if ('pase' in D){ mz.close(); return Pase.abre(); }
    if (D.t){ snd('click'); mzT = D.t; mzV = ''; mz.querySelector('.mrR').scrollTop = 0; } else if (D.d){ snd('swipe'); usaMazo(D.d); } else if (D.u){ snd('swipe'); mzV = Fundas.mia(D.u) ? '' : D.u; if (!mzV) Fundas.usa(D.u); }
    cartas(); eligeMazo(); const m = mz.querySelector(D.u ? '.mzF' : D.d ? '.mzM' : '.x'); if (m) m.animate([{transform:'rotateY(90deg) scale(.9)'}, {}], {duration:300, easing:'cubic-bezier(.2,.9,.3,1.2)'});
  });
  mz.addEventListener('close', () => { mz.innerHTML = ''; });
  const abreCartas = () => { cartas(); show('cartas'); };
  /* La sala se prepara mientras miras la forja: al abrirla ya está todo puesto */
  let tc = 0; const previo = () => { clearTimeout(tc); if ($('menu').classList.contains('show')) tc = setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (!$('menu').classList.contains('show')) return; try { cartas(); $('cartas').querySelectorAll('img').forEach(i => { if (i.decode) i.decode().catch(() => {}); }); } catch (e) {} }), 900); };
  new MutationObserver(previo).observe($('menu'), {attributes:true, attributeFilter:['class']}); previo();
  $('forgeCartas').onclick = abreCartas; $('cartasBack').onclick = returnToForge;
  for (const id of ['forgeCollection', 'forgeDecks']){ const _f = $(id).onclick; $(id).onclick = () => { snd('click'); Velo(_f, $(id)); }; }
  for (const id of ['btnBack', 'btnBack2']) $(id).onclick = () => Velo(abreCartas);

  /* ---- Presentación del duelo: quién juega contra quién ---- */
  const vs = document.createElement('div'); vs.id = 'versus'; vs.hidden = true; vs.setAttribute('role', 'status'); document.body.appendChild(vs); let tv = 0;
  const lado = (y, c) => { const h = HEROES.find(x => x.id === y.h) || HEROES[0], t = titulo(y.t); return `<div class="vsL ${c}"><img class="vsCara" src="${h.img}" alt=""><b translate="no">${esc(y.n)}</b>${t ? `<small>${esc(t.n)}</small>` : ''}<div class="vsF">${(y.f || []).map(id => `<span>${cardHTML(byId(id))}</span>`).join('')}</div></div>`; };
  const cierraVs = () => { clearTimeout(tv); vs.classList.remove('ve'); tv = setTimeout(() => { vs.hidden = true; vs.innerHTML = ''; }, 420); };
  vs.addEventListener('click', cierraVs);
  return {
    abre, pinta, titulo, mio, favs, datos,
    ficha:() => ({t:mio(), f:favs(), u:Fundas.uso()}), limpia:y => ({u:Fundas.valida(y && y.u), t:titulo(y && y.t) ? y.t : '', f:(Array.isArray(y && y.f) ? y.f : []).map(Number).filter(id => byId(id)).slice(0, FAVS)}),
    versus(yo, el){ clearTimeout(tv); vs.innerHTML = lado(yo, 'yo') + '<div class="vsX">VS</div>' + lado(el, 'el'); vs.hidden = false; void vs.offsetWidth; vs.classList.add('ve'); snd('legend'); tv = setTimeout(cierraVs, 4200); }
  };
})();
