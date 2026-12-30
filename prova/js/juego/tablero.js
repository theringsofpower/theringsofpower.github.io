/* Símbolos del tablero, dibujados con el mismo trazo (nada de emojis): css/nazgul.css, .gli */
const GLIFO = Object.fromEntries(Object.entries({
  zzz:'<path d="M3 12h8.500L3 21.500h9M12.500 6.500h6L12.500 13.500h6.500M18.500 2.500h4L18.500 7.500h4.300"/>',
  ancla:'<circle cx="12" cy="4.500" r="2.300"/><path d="M12 7v14.500M7.500 10.500h9M3 13.500c.4 5 4 8 9 8s8.600-3 9-8M1.500 16 3 13.200l2.800 1.600M22.500 16 21 13.200l-2.800 1.600"/>',
  ola:'<path d="M1.500 19.500c2-9 7-14.500 13-14.500 4.300 0 7 2.700 7 6-1.300-1.700-3-2.300-4.700-1.900-2.600.6-3.500 3.600-1.500 5.900 1.700 2 4.700 2.700 7.200 2.200M1.500 19.500c2.500-1.600 4.500-1.600 7 0s4.500 1.600 7 0 4.500-1.600 7 0"/>',
  torre:'<path d="M7.500 21.500V9.500M16.500 21.500V9.500M5.500 9.500h13V3.500h-3v2.500h-2V3.500h-3v2.500h-2V3.500h-3zM4 21.500h16M10.500 21.500v-4a1.500 1.500 0 0 1 3 0v4M12 12v2"/>',
  hoja:'<path d="M4 20C3 10 9 3 21 3c0 12-6 18-14 16.500M4 21.500C7 15 11 11 15.500 8.500M9 14.500V10M12.500 11.500h4"/>',
  calavera:'<path d="M7.500 17.500C4.700 16 3 13.500 3 10.500 3 5.700 7 2.500 12 2.500s9 3.200 9 8c0 3-1.700 5.500-4.500 7v3.500h-9zM10.500 21v-2.500M13.500 21v-2.500"/><path class="ll" d="M6.800 10.800c1.700-.8 3.300-.4 4 .9-.3 2-1.600 2.800-3 2.400-1-.5-1.400-1.800-1-3.300zM17.200 10.800c-1.700-.8-3.300-.4-4 .9.300 2 1.600 2.800 3 2.400 1-.5 1.400-1.800 1-3.300z"/>'
}).map(([k, d]) => [k, `<svg class="gli g-${k}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`]));
const view = (u, s) => { const mh = maxhp(u, s), cur = hp(u, s);
  return {...u.c, _f:u.fan ? 1 : 0, atk:curAtk(u, s), vid:cur, _a: curAtk(u, s) > +u.c.atk ? 'buf' : '', _h: cur < mh ? 'hurt' : (mh > +u.c.vid ? 'buf' : '')}; };
/* Efectos: números flotantes y sacudida */
function fx(tg, txt, cls){
  if (tg && tg.c && tg.c.id === 89 && cls === 'dmg'){ txt = '0'; cls = 'buf'; }   // Tom Bombadil ni se inmuta
  window.GameSound && GameSound.fx(txt, cls, typeof tg === 'string'); /* [SOUND-HOOK 4] suena aunque la carta ya no esté en pantalla */
  const el = typeof tg === 'string' ? $('o' + tg.toUpperCase()) : document.querySelector(`[data-uid="${tg.id}"]`);
  if (!el) return;
  const r = el.getBoundingClientRect(), d = document.createElement('div');
  d.className = 'pop ' + cls; d.textContent = txt;
  d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 1400);
  if (cls === 'dmg'){
    el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 350);
    /* Sacudida con la propiedad 'translate' (independiente de 'transform'): antes se sumaba al transform del ataque y provocaba un parpadeo de un fotograma */
    el.animate([{translate:'0 0'},{translate:'-16px 0'},{translate:'16px 0'},{translate:'-10px 0'},{translate:'6px 0'},{translate:'0 0'}], {duration:450, composite:'add'});
  }
}
function lunge(a, t, pre, elapsed, f = 1){
  let dx, dy;
  if (pre){ dx = pre.dx; dy = pre.dy; } else {
    const ra = a.getBoundingClientRect(), rt = t.getBoundingClientRect();
    dx = rt.left + rt.width / 2 - ra.left - ra.width / 2; dy = rt.top + rt.height / 2 - ra.top - ra.height / 2;
  }
  a.style.zIndex = 60;
  a.animate([
    {transform:'translate(0,0) scale(1) rotate(0)'},
    {transform:`translate(${-dx * .18}px,${-dy * .18}px) scale(1.15) rotate(-4deg)`, offset:.28},
    {transform:`translate(${dx * .8}px,${dy * .8}px) scale(1.35) rotate(3deg)`, offset:.5},
    {transform:`translate(${dx * .8}px,${dy * .8}px) scale(1.3) rotate(0)`, offset:.62},
    {transform:'translate(0,0) scale(1) rotate(0)'}
  ], {duration:1100 * f, easing:'ease-in-out', delay: elapsed ? -elapsed : 0});
  return {dx, dy};
}
function beam(a, t){
  const ra = a.getBoundingClientRect(), rt = t.getBoundingClientRect();
  const x1 = ra.left + ra.width / 2, y1 = ra.top + ra.height / 2, x2 = rt.left + rt.width / 2, y2 = rt.top + rt.height / 2;
  const d = document.createElement('div'); d.className = 'atkline';
  d.style.cssText = `left:${x1}px;top:${y1 - 4}px;width:${Math.hypot(x2 - x1, y2 - y1)}px;--ang:${Math.atan2(y2 - y1, x2 - x1)}rad`;
  document.body.appendChild(d); setTimeout(() => d.remove(), 1150);
}
function doAttack(k, u, t, cb){
  const id = gid, a = document.querySelector(`[data-uid="${u.id}"]`);
  const tg = t === 'L' ? $('o' + foe(k).toUpperCase()) : document.querySelector(`[data-uid="${t.id}"]`);
  const ok = a && tg;
  G.busy = true;
  /* El golpe que gana la partida va a cámara lenta: epica.js sube `f` si puede lucirse (nunca con gráficos ligeros) */
  const lento = {k, u, el:tg, f:1}; if (ok && t === 'L' && danoA(u, G[k], 'L') >= G[foe(k)].hp) suceso('remate', lento); const f = lento.f;
  let ln = null, tL = 0; if (ok){ tL = performance.now(); ln = lunge(a, tg, null, 0, f); if (f === 1) beam(a, tg); a.classList.add('atk-src'); tg.classList.add('atk-tgt'); document.body.classList.add('fighting'); }
  setTimeout(() => {
    if (id === gid && !attack(k, u, t)) u.rdy = false;
    /* attack() vuelve a pintar el tablero y sustituye las cartas: se retoma el movimiento en las nuevas en el mismo instante para que no haya parpadeo */
    if (ok && id === gid){
      const a2 = document.querySelector(`[data-uid="${u.id}"]`);
      if (a2 && a2 !== a){ a2.classList.add('atk-src'); lunge(a2, null, ln, performance.now() - tL, f); }
      const t2 = t === 'L' ? $('o' + foe(k).toUpperCase()) : document.querySelector(`[data-uid="${t.id}"]`);
      if (t2 && t2 !== tg) t2.classList.add('atk-tgt');
    }
  }, ok ? 560 * f : 0);
  setTimeout(() => { document.body.classList.remove('fighting'); if (id !== gid) return; G.busy = false; ui(); if (cb) cb(); }, ok ? 1150 * f : 10);
}
/* ---------- Pintado del tablero ----------
   ui() no borra y vuelve a crear las cartas: cada unidad y cada carta de la mano conserva su elemento y solo se tocan
   los valores que han cambiado. Así no hay parpadeos, no se vuelven a decodificar imágenes y las animaciones no se cortan. */
const elDe = html => { const t = document.createElement('template'); t.innerHTML = html; return document.importNode(t.content, true).firstElementChild; };   // importNode: el elemento debe pertenecer a la página, no al <template>
const setTxt = (el, v) => { v = String(v); if (el && el._v !== v){ el._v = v; el.textContent = v; } };
const setCls = (el, v) => { if (el.className !== v) el.className = v; };
const setAttr = (el, k, v) => { if (el['_' + k] !== v){ el['_' + k] = v; el.setAttribute(k, v); } };
/* Coloca los hijos en orden moviendo solo lo imprescindible */
function colocar(box, els){
  const keep = new Set(els);
  [...box.children].forEach(c => { if (!keep.has(c)) c.remove(); });
  els.forEach((el, i) => { if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null); });
}
/* Popup de número al cambiar: verde si sube, rojo si baja */
function latido(el, antes, ahora){
  if (!el || antes == null || antes === ahora) return;
  el.classList.remove('pu', 'pd'); void el.offsetWidth; el.classList.add(ahora > antes ? 'pu' : 'pd');
}
const finLatido = e => { if (/^o?p[ud]$/.test(e.animationName)) e.target.classList.remove('pu', 'pd'); };

const unitNodes = new Map();   // id de unidad -> elemento y referencias
function unitNode(u, s, z, i){
  const v = view(u, s);
  let n = unitNodes.get(u.id);
  if (!n){
    const el = elDe(`<button class="thumb gu">${cardHTML(v)}</button>`);
    n = {el, atk:el.querySelector('.attack'), vid:el.querySelector('.health'), ent:u.nw};
    el.dataset.uid = u.id; el._gid = gid;
    el.addEventListener('animationend', e => { finLatido(e); if (e.target === el && e.animationName === 'ent'){ n.ent = false; el.classList.remove('ent'); } });
    unitNodes.set(u.id, n);
  }
  u.nw = false;
  const el = n.el, my = G.turn === 'p', live = !G.over, mine = z === 'pu', guard = has(u, 'GUARDIA'), tired = mine && !u.rdy && my && live && u.c.id !== 89;
  setCls(el, 'thumb gu' + (mine && u.rdy && my ? ' rdy' : '') + (tired && G.pendSrc !== u ? ' tired' : '') + (G.pendSrc === u ? ' casting' : '')
    + (z === 'eu' && live && ((G.pendG && pendOK(u)) || (!G.pendG && sel && my && canHit('p', sel, u))) ? ' gtgt' : '')
    + (pend !== null && my && live && G.p.hand[pend] && OBJETIVO[G.p.hand[pend].id] && valeObj(G.p, G.p.hand[pend], u) ? ' gtgt' : '') + (sel === u ? ' sel' : '') + (guard ? ' grd' : '') + (n.ent ? ' ent' : '') + (el.classList.contains('hit') ? ' hit' : '') + (n.fb ? ' grd-fb' : ''));
  setAttr(el, 'data-z', z); setAttr(el, 'data-i', String(i));
  const mh = maxhp(u, s);
  setTxt(n.atk, v.atk); n.atk.classList.toggle('buf', v.atk > +u.c.atk); n.atk.classList.toggle('hurt', v.atk < +u.c.atk); latido(n.atk, u.pa, v.atk); u.pa = v.atk;
  setTxt(n.vid, v.vid); n.vid.classList.toggle('hurt', v.vid < mh); n.vid.classList.toggle('buf', v.vid >= mh && mh > +u.c.vid); latido(n.vid, u.ph, v.vid); u.ph = v.vid;
  capa(n, 'zz', tired, () => elDe('<span class="zz">' + GLIFO.zzz + '<span>Cansada</span></span>'));
  capa(n, 'emb', u.emb && u.rdy && live, () => { const im = elDe(`<img class="efx-emb" draggable="false" src="${IMG.embestida}" alt="">`); im.onerror = () => im.remove(); return im; });
  capa(n, 'esp', !!u.esp && live, () => elDe('<span class="efx-esp" title="Espectro"></span>'));
  capa(n, 'esc', !!u.esc && live, () => elDe('<span class="efx-esc"><i></i><i></i><i></i><i></i><i></i><i></i><b><svg viewBox="0 0 24 24" aria-hidden="true"><path class="h1" d="M1.500 12.500S5.500 5.500 12 5.500s10.500 7 10.500 7-4 7-10.500 7-10.500-7-10.500-7z"/><circle class="h2" cx="12" cy="12.500" r="3.400"/><path class="h4" d="M4.500 20.500 19.500 4.500"/><path class="h3" d="M4.500 20.500 19.500 4.500"/></svg></b></span>')); el.classList.toggle('escondida', !!u.esc);
  capa(n, 'gan', u.c.id === 'gandalf' && live, () => elDe('<span class="efx-gan"></span>'));
  capa(n, 'hzc', u.c.id === 87 && live, () => elDe('<span class="efx-hz" title="Magia para despertar a Gandalf">' + '<i></i>'.repeat(HECHIZOS_GANDALF) + '</span>')); if (n.hzc) [...n.hzc.children].forEach((e, i) => e.classList.toggle('on', i < magia(s, u)));
  el.classList.toggle('terror', has(u, 'TERROR'));
  const susto = live && asustada(u, s); capa(n, 'mdo', susto, () => elDe('<span class="efx-miedo" title="Le da miedo atacar a las unidades con Terror"><svg viewBox="0 0 48 48" aria-hidden="true"><path class="m1" d="M9 22 7 7l6 8 2-12 5 11 4-12 4 12 5-11 2 12 6-8-2 15c0 11-6 19-15 23C15 41 9 33 9 22Z"/><path class="m2" d="M10 20.500c9 3 19 3 28 0"/><path class="m3" d="M14 25.500c3.500.3 6.300 1.800 8 4.700-3.600.9-6.600-.6-8-4.700ZM34 25.500c-3.500.3-6.300 1.800-8 4.700 3.600.9 6.600-.6 8-4.700Z"/></svg></span>'));
  if (susto && !n.susto){ el.style.setProperty('--tir', -(u.id * .83 % 2.9).toFixed(2) + 's');   // cada una tiembla a su aire, y todas a la vez en cuanto llega el Terror
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) el.animate([0, -7, 7, -6, 6, -4, 4, -2, 0].map(x => ({translate:x + 'px 0'})), {duration:620, delay:180, composite:'add'}); }
  n.susto = susto; el.classList.toggle('asustada', susto);
  const puestas = u.mej.filter(id => id >= 70 && id <= 74 || id >= 90 && id <= 92 || id === 110); if (n._mj !== puestas.join()){ n._mj = puestas.join(); if (n.mj) n.mj.remove(); n.mj = puestas.length ? elDe(`<span class="efx-mej">${puestas.map(id => `<i><img draggable="false" src="${IMG.retrato(id)}" alt="${esc(byId(id).nombre)}"></i>`).join('')}</span>`) : null; if (n.mj) el.appendChild(n.mj); }
  capa(n, 'gfx', guard, () => { const im = elDe(`<img class="gfx" draggable="false" src="${IMG.efecto}" alt="">`); im.onerror = () => { n.fb = true; el.classList.add('grd-fb'); im.remove(); }; return im; });
  return el;
}
/* Capas opcionales sobre la carta (zzz, embestida, escudo de guardia): se crean al hacer falta y se quitan al sobrar */
function capa(n, k, on, crear){
  if (on && !n[k]) n.el.appendChild(n[k] = crear());
  else if (!on && n[k]){ n[k].remove(); n[k] = null; }
}

/* Lugares y Grandes Olas en marcha: miniaturas al margen izquierdo de cada bando, fuera del carril de las unidades.
   Se reutiliza cada miniatura y solo cambia su contador. Con tres o más, se solapan para no ocupar más sitio. */
function pintarFichas(box, s){
  const L = [...s.lugares.map(x => ({c:x, n:x.n, ico:x.id === 79 ? 'calavera' : x.bando === H ? 'hoja' : x.bando === NT ? 'torre' : 'ancla', t:x.bando === H || x.bando === NT ? `${x.nombre}: quedan ${x.n} turno(s)` : x.id === 79 ? `${x.nombre}: recupera al último Nazgûl caído durante ${x.n} turno(s)` : `${x.nombre}: tus barcos cuestan 1 menos durante ${x.n > 50 ? '∞' : x.n} turno(s)`})),
    ...s.olas.map(o => ({c:byId(53), n:o.n, ico:'ola', ola:true, t:`La Gran Ola llega en ${o.n} turno(s) y destruye todas las unidades del campo (todos los barcos se quedan con 1 VIDA)`}))];
  if (box._g !== gid){ box._g = gid; box._m = new Map(); box.innerHTML = ''; }
  const vistos = new Set();
  colocar(box, L.map((x, i) => {
    const o = x.ola ? s.olas[i - s.lugares.length] : s.lugares[i];   // cada copia conserva la suya
    let el = box._m.get(o);
    if (!el){ el = elDe(`<span class="placecard${x.ola ? ' ola' : ''}" data-prev="${x.c.id}" role="button" tabindex="0">${cardHTML(x.c)}<b>${GLIFO[x.ico]}<span></span></b></span>`); box._m.set(o, el); }
    vistos.add(o); setTxt(el.lastElementChild.lastChild, x.n > 50 ? '∞' : x.n); setAttr(el, 'title', x.t); el.classList.toggle('ya', !!x.ola && x.n <= 1);
    return el;
  }));
  box._m.forEach((el, o) => { if (!vistos.has(o)) box._m.delete(o); });
  box.style.setProperty('--k', L.length); box.classList.toggle('muchas', L.length > 2);
}

function pintarCampo(k, s, z){
  const f = $(k);
  if (!f._rw){ f.innerHTML = '<div class="sidechips"></div><div class="rw"></div>'; f._ch = f.firstChild; f._rw = f.lastChild; }
  pintarFichas(f._ch, s);
  const els = s.board.map((u, i) => unitNode(u, s, z, i));
  [...f._rw.children].forEach(el => { if (!els.includes(el)) caida(el); });
  colocar(f._rw, els);
}

/* Una unidad destruida se desvanece en su sitio en vez de desaparecer de golpe (solo visual) */
function caida(el){
  if (el._gid !== gid || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const r = el.getBoundingClientRect(); if (!r.width) return;
  const d = document.createElement('div'); d.className = 'caida'; d.setAttribute('aria-hidden', 'true');
  d.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px`;
  d.appendChild(el.querySelector('.card').cloneNode(true)); document.body.appendChild(d);
  setTimeout(() => d.remove(), 520);
}

let handNodes = [];
function pintarMano(p){
  const box = $('gH'), libres = handNodes.slice(), primera = !libres.length, nuevas = [];
  handNodes = p.hand.map((c, i) => {
    const v = costView(p, c), j = libres.findIndex(n => n.id === c.id);
    let n = j >= 0 ? libres.splice(j, 1)[0] : null;
    if (!n){
      const el = elDe(`<button class="thumb gu">${cardHTML(v)}</button>`);
      setAttr(el, 'data-z', 'h'); n = {id:c.id, el, cost:el.querySelector('.cost')};
      if (!primera) nuevas.push(el.firstElementChild);
    }
    setCls(n.el, 'thumb gu' + (costOf(p, c) > p.mana || (c.lockedUntil && c.lockedUntil >= G.tn) ? ' dim' : '') + (pend === i ? ' pend' : '') + (c.id === 87 ? ' hz' + Math.min(HECHIZOS_GANDALF, p.hz || 0) : ''));
    if (c.id === 87){ if (!n.hz) n.el.firstElementChild.appendChild(n.hz = elDe('<span class="efx-hz" title="Magia para despertar a Gandalf">' + '<i></i>'.repeat(HECHIZOS_GANDALF) + '</span>')); [...n.hz.children].forEach((e, j) => e.classList.toggle('on', j < (p.hz || 0))); }
    if ((n.p || 0) !== (v._p || 0)){ if (n.p !== undefined || v._p) n.el.querySelector('.ability').innerHTML = elDe(cardHTML(v)).querySelector('.ability').innerHTML; n.p = v._p || 0; }
    setAttr(n.el, 'data-i', String(i)); if (n.i !== i){ n.i = i; n.el.style.setProperty('--i', i); }
    setTxt(n.cost, v.coste); n.cost.classList.toggle('buf', v._c === 'buf'); n.cost.classList.toggle('hurt', v._c === 'hurt');
    return n;
  });
  if (handNodes.length) colocar(box, handNodes.map(n => n.el));
  else if (!box.querySelector(':scope>small')) box.innerHTML = '<small>(mano vacía)</small>';
  box.style.setProperty('--n', Math.max(1, p.hand.length));
  /* La carta robada entra desde abajo. Se anima con la carta ya colocada y sin tocar la opacidad: pase lo que pase, la carta se ve. */
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
    nuevas.forEach(c => c.animate([{translate:'0 45%'}, {translate:'0 0'}], {duration:340, easing:'cubic-bezier(.2,.8,.25,1)'}));
  Fundas.roba(nuevas);
}

/* Mano rival visible como dorsos auténticos de cada rareza, sin revelar sus cartas. */
function pintarManoRival(e){
  let box = $('enemyHand');
  if (!box){ box = document.createElement('div'); box.id = 'enemyHand'; $('gameLayer').appendChild(box); }
  while (box.children.length > e.hand.length) box.lastChild.remove();
  while (box.children.length < e.hand.length) box.appendChild(elDe('<span class="enemy-back"><img draggable="false" alt="Carta rival"></span>'));
  e.hand.forEach((c, i) => Fundas.rival(box.children[i], c, G.rivalFunda));
  box.style.setProperty('--n', Math.max(1, e.hand.length));
}

const RETRATO_ALT = {   // si el medallón no carga, se usa la carta del personaje
  sauron:RETRATOS[26], durin:RETRATOS[29], galadriel:RETRATOS[12], arondir:RETRATOS[7], elrond:RETRATOS[11], gilgalad:RETRATOS[13], pharazon:RETRATOS[41], brujo:RETRATOS[60], extrano:RETRATOS[87]
};
function pintarLider(k, cls){
  const box = $(k === 'e' ? 'cE' : 'cP'), s = G[k], K = k.toUpperCase();
  const tg = k === 'e' && (sel || G.pendG) && !G.over, blk = tg && !G.pendG && !canHit('p', sel, 'L'), noL = tg && G.pendG && !!G.pendMode;
  const src = k === 'e' ? (G.rivalImg || opponentPortrait()) : hero().img, id = src + '|' + s.n;
  if (box._id !== id){
    box._id = id; const tag = k === 'e' ? 'button' : 'div';
    box.innerHTML = `<div class="leader ${cls}"><${tag} class="orb" id="o${K}"${k === 'e' ? ' data-z="eL"' : ''}><img class="pfp" draggable="false" src="${src}" alt="Retrato de ${esc(s.n)}"></${tag}><div class="lhp"><b id="h${K}"></b><small></small></div><span class="leader-mana" aria-label="Maná"><b></b></span><div class="leader-name">${esc(s.n)}</div><div class="leader-deck"></div></div>`;
    const q = x => box.querySelector(x), im = q('.pfp'), alt = RETRATO_ALT[k === 'e' ? selectedOpponent : heroId];
    im.onerror = () => { im.onerror = null; if (alt) im.src = IMG_DIR + alt; };
    box._r = {orb:q('.orb'), lhp:q('.lhp'), hp:q('.lhp b'), lab:q('.lhp small'), mana:q('.leader-mana b'), deck:q('.leader-deck')};
    box._r.hp.addEventListener('animationend', finLatido);
  }
  const r = box._r;
  setCls(r.orb, 'orb' + (tg && !noL ? (blk ? ' blk' : ' tgt') : '') + (r.orb.classList.contains('hit') ? ' hit' : ''));
  setCls(r.lhp, 'lhp' + (tg ? ' tg' : ''));
  setTxt(r.hp, Math.max(0, s.hp)); if (G.ph) latido(r.hp, G.ph[k], s.hp);
  setTxt(r.lab, tg && !noL ? (G.pendG ? 'ELEGIR' : blk ? 'BLOQUEADO' : 'ATACAR') : 'VID');
  setTxt(r.mana, s.mana); setTxt(r.deck, `✋ ${s.hand.length} · 📚 ${s.deck.length}`);
}

const uiHooks = [];   // otros módulos (móvil, mejoras) se apuntan aquí para actuar después de cada pintado
let uiGid = -1;
function ui(){
  if (uiGid !== gid){ uiGid = gid; unitNodes.clear(); handNodes = []; }   // partida nueva: tablero limpio
  const {p, e} = G, my = G.turn === 'p' && !G.over;
  pintarLider('e', 'dk'); pintarLider('p', 'elf');
  G.ph = {p:p.hp, e:e.hp};
  pintarManoRival(e);
  pintarCampo('fE', e, 'eu'); pintarCampo('fP', p, 'pu');
  if (unitNodes.size > p.board.length + e.board.length){ const vivos = new Set([...p.board, ...e.board].map(u => u.id)); unitNodes.forEach((n, id) => { if (!vivos.has(id)) unitNodes.delete(id); }); }
  pintarMano(p);
  $('gst').classList.toggle('fin', !!G.over);
  setTxt($('gst'), G.over ? ({p:'¡Felicidades, has ganado!', e:'Has perdido... ¡inténtalo de nuevo!', draw:'Empate: los dos líderes caen.'}[G.over])
    : my ? (note || (G.pendG ? (G.pendMode === 'caza' ? '[Entrada]: elige una unidad enemiga con 2 de ATQ o menos para destruirla' : G.pendMode === 'ship' ? `[Entrada]: elige un BARCO enemigo para infligirle ${G.pendG} de daño` : G.pendMode === 'unit' ? `[Entrada]: elige una unidad enemiga para infligirle ${G.pendG} de daño` : `[Entrada]: elige un enemigo (unidad o líder) para infligirle ${G.pendG} de daño`) : '') || 'Tu turno · mantén pulsada una carta para ampliarla · verde = puede atacar · escudo = guardia') : G.red ? 'Turno del rival' : 'Turno de la IA...');
  if (G.over && !G.paid && G.red){ G.paid = true; G.gain = 0; suceso('fin', {r:G.over}); }   // duelo amistoso: ni puntos ni victorias
  if (G.over && !G.paid){ G.paid = true; G.gain = G.over === 'p' ? PUNTOS_GANAR + (G.bonus || 0) : PUNTOS_PERDER; SAVE.pts += G.gain; saveGame(); updateBal(); window.GameBridge && GameBridge.onGameEnd(G.over); suceso('fin', {r:G.over}); }   // una sola vez por partida  [SUPABASE-HOOK 5] victorias/derrotas
  const R = {p:['¡VICTORIA!','¡Felicidades, has ganado la partida!','win'], e:['DERROTA','Esta vez no ha podido ser. ¡Suerte en la próxima!','lose'], draw:['EMPATE','Los dos líderes caen a la vez.','draw']}[G.over];
  const rs = $('result'); rs.className = (R && !G.resHide) ? 'show ' + R[2] : '';
  if (R){ $('rTitle').textContent = R[0]; $('rSub').textContent = R[1]; $('rGain').textContent = G.red ? (G.exp ? `Duelo amistoso · +${G.exp} EXP` : 'Duelo amistoso: no da puntos') : `+${G.gain} puntos · Total: 🪙 ${SAVE.pts}`; }
  // Bucle de La Gran Ola: suena mientras haya una cuenta atrás en marcha, en cualquiera de los dos bandos
  try { window.GameSound && GameSound.waveLoop && GameSound.waveLoop(!G.over && !!$('game').classList.contains('show') && (G.p.olas.length + G.e.olas.length > 0)); } catch (e) {}
  try { const ns = [...G.p.olas, ...G.e.olas].map(o => o.n); ow('set', (!G.over && $('game').classList.contains('show') && ns.length) ? (OLA_NIVEL[Math.max(1, Math.min(5, Math.min(...ns)))] || 0) : 0); } catch (e) {}
  $('gEnd').disabled = !my || G.busy || G.mull || !!G.pendG || !!G.pendP || !!G.pendM;
  const stuck = my && !G.busy && !G.mull && !G.pendG && pend === null && !p.board.some(u => u.rdy) && !p.hand.some(c => canPlay(p, c)) && !puedePoder('p');
  $('endpop').classList.toggle('show', !!stuck && G.nag !== G.tn);
  $('gEnd').classList.toggle('on', !!stuck);
  uiHooks.forEach(f => f());
}
/* Ampliar una carta del campo enseña también lo que lleva puesto: mejoras, máscaras, Narsil, el Anillo… */
const abreCarta = b => { const u = b.dataset.z === 'pu' ? G.p.board[+b.dataset.i] : b.dataset.z === 'eu' ? G.e.board[+b.dataset.i] : null, m = u ? u.mej.map(byId).filter(Boolean) : []; list = m.length ? [{...cardFor(b), _mej:m}, ...m] : [cardFor(b)]; open(0); };
function cardFor(b){
  const z = b.dataset.z, i = +b.dataset.i;
  return z === 'h' ? costView(G.p, G.p.hand[i]) : z === 'pu' ? view(G.p.board[i], G.p) : view(G.e.board[i], G.e);
}
/* Mantener pulsada una carta = ampliarla (con efectos clicables) */
$('game').addEventListener('pointerdown', ev => {
  lpDone = false;
  const b = ev.target.closest('[data-z="h"],[data-z="pu"],[data-z="eu"]');
  if (!b || !G) return;
  const x = ev.clientX, y = ev.clientY;
  const stop = () => { clearTimeout(t); removeEventListener('pointermove', mv); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); };
  const mv = e2 => { if (Math.hypot(e2.clientX - x, e2.clientY - y) > 10) stop(); };
  const t = setTimeout(() => { lpDone = true; stop(); abreCarta(b); }, 380);
  addEventListener('pointermove', mv); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
});
$('magePick').onclick = ev => {
  const pb = ev.target.closest('[data-pal]');
  if (pb && G && G.pendP){ const top = G.pendP; G.pendP = null; palantirPick('p', top, +pb.dataset.pal, G.pendQ); G.pendQ = undefined; $('magePick').classList.remove('show'); return ui(); }
  const b = ev.target.closest('[data-mage]');
  if (!b || !G || !G.pendM) return;
  const i = +b.dataset.mage, u = G.e.board[i];
  if (u) { u.lockedUntil = G.tn + 1; fx(u, 'zZ', 'buf'); lg(`El Mago Oscuro agota ${u.c.nombre}: no podrá atacar durante el próximo turno`); }
  G.pendM = false; $('magePick').classList.remove('show'); ui();
};
$('game').onclick = ev => {
  if (lpDone){ lpDone = false; return; }
  if (ev.target.closest('[data-mage],[data-pal]')) return;
  const b = ev.target.closest('[data-z]');
  if (!b || !G || G.over || G.mull || G.turn !== 'p' || G.busy || G.pendP || G.pendM) return;
  const z = b.dataset.z, i = +b.dataset.i; note = '';
  if (G.pendG){
    if (z === 'eu' || z === 'eL'){ const t = z === 'eL' ? 'L' : G.e.board[i]; if (t && !pendOK(t)){ note = G.pendMode === 'caza' ? 'Elige una unidad enemiga con 2 de ATQ o menos' : G.pendMode === 'ship' ? 'Debes elegir un barco enemigo' : 'Elige una unidad enemiga'; return ui(); } const d = G.pendG, m = G.pendMode; G.pendG = 0; G.pendMode = null; G.pendSrc = null; if (t) m === 'caza' ? caza('p', t) : golpeA('p', d, t); }
    else note = 'Primero elige a quién infligir el daño del [Entrada]';
    return ui();
  }
  if (z === 'end'){ sel = pend = null; return endTurn('p'); }
  if (z === 'h'){
    const c = G.p.hand[i]; sel = null; pend = null;
    if (c.lockedUntil && c.lockedUntil >= G.tn) note = 'Esta carta está cansada y no puedes jugarla durante este turno';
    else if (costOf(G.p, c) > G.p.mana) note = 'No tienes maná suficiente';
    else if (OBJETIVO[c.id]){ if (hayObj(G.p, c)){ pend = i; note = OBJETIVO[c.id].pide; } else note = OBJETIVO[c.id].falta; }
    else if (c.id === 77 && !G.e.hand.length) note = 'El rival no tiene cartas en la mano';
    else if (c.tipo === 'Equipamiento'){ if (G.p.board.some(u => !u.mej.includes(50))){ pend = i; note = 'Elige quién empuña Narsil: en manos de Isildur vale el doble'; } else note = 'Necesitas una unidad'; }
    else if (c.id === 51){ if (G.p.board.length){ pend = i; note = 'Elige una unidad aliada para curarla'; } else note = 'Necesitas una unidad'; }
    else if (c.tipo === 'Mejora'){ if (G.p.board.length){ pend = i; note = 'Elige una unidad aliada para la mejora'; } else note = 'Necesitas una unidad'; }
    else if (puedeH(G.p, c) === false) note = c.id === 112 ? 'Necesitas una unidad' : c.id === 96 ? 'No hay nadie a quien curar' : 'Tu mazo está vacío';
    else if (c.id === 49 && !G.p.deck.length) note = 'Tu mazo está vacío';
    else if (!play('p', i)) note = 'Tablero lleno';
  } else if (z === 'pu'){
    const u = G.p.board[i];
    if (pend !== null){ if (!play('p', pend, u)) note = 'Esa carta no se puede usar sobre esa unidad'; pend = null; }
    else if (u.c.id === 89){ sel = null; note = 'Tom Bombadil no ataca: se queda cantando'; }
    else if (!u.rdy){ sel = null; note = 'Esa unidad aún no puede atacar'; }
    else sel = sel === u ? null : u;
  } else if (pend !== null && z === 'eu' && OBJETIVO[G.p.hand[pend].id]){
    const c = G.p.hand[pend]; if (!play('p', pend, G.e.board[i])) note = OBJETIVO[c.id].de === 'e' ? OBJETIVO[c.id].pide : 'Esa carta no se puede usar sobre esa unidad'; pend = null;
  } else if (sel){
    const u = sel, t = z === 'eL' ? 'L' : G.e.board[i]; sel = null;
    if (teme(u, G.p, t)) note = 'Con 2 de ATQ o menos no se atreve a atacar a una unidad con Terror';
    else if (t !== 'L' && t.c.id === 89) note = 'Nada puede hacerle daño a Tom Bombadil';
    else if (t !== 'L' && t.esc) note = 'Está escondida: no puedes atacarla ni elegirla hasta que ataque';
    else if (!canHit('p', u, t)) note = 'Debes atacar primero a una unidad con GUARDIA';
    else { ui(); return doAttack('p', u, t); }
  }
  ui();
};
document.addEventListener('contextmenu', e => {
  const b = e.target.closest('#game [data-z="h"], #game [data-z="pu"], #game [data-z="eu"]');
  if (b && G) abreCarta(b);
});
$('btnBack3').onclick = () => { gid++; ow('reset'); $('result').className = ''; $('mull').classList.remove('show'); $('endpop').classList.remove('show'); show('menu'); };
$('epYes').onclick = () => { if (G && G.turn === 'p' && !G.busy && !G.over){ sel = pend = null; $('endpop').classList.remove('show'); endTurn('p'); } };
$('epNo').onclick = () => { if (G){ G.nag = G.tn; ui(); } };
$('btnNew').onclick = () => newGame();
$('rAgain').onclick = () => newGame();   // sin argumentos: repite contra el MISMO rival
$('rView').onclick = () => { if (G){ G.resHide = true; ui(); } };
$('rMenu').onclick = () => { gid++; $('result').className = ''; show('menu'); };
