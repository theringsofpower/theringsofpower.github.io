/* ---------- Espectáculo ----------
   Entradas de legendarias, golpes, muertes y final de partida. Solo adorna: escucha los avisos del motor, no bloquea ningún toque,
   no hace esperar a nadie y no usa Math.random ni temporizadores del juego. Con «Gráficos ligeros» o movimiento reducido no aparece. */
(() => {
  const TEMA = {[E]:['#fff6d8', '#9fdcff', '#7fe6b4'], [O]:['#ffd08a', '#ff5a2a', '#b3122a'], [D]:['#fff0b8', '#ffb23e', '#e0701c'], [N]:['#eafcff', '#58d3e6', '#2a86c8'], [Z]:['#e9fff6', '#6fd6b4', '#1f6b5c'], [H]:['#fff7cf', '#ffd76a', '#8fbf4a'], [TM]:['#ffffff', '#cfe2ff', '#6f9cf0'], [NT]:['#ffffff', '#cfd8dc', '#8a979e']};
  const EPITETO = {11:'Heraldo del Rey Supremo', 12:'La Dama de la Luz', 13:'Rey Supremo de los Noldor', 21:'El terror de las profundidades', 25:'La sombra de Rhûn', 26:'El Señor Oscuro', 28:'Rey de Khazad-dûm',
    29:'Príncipe de Khazad-dûm', 37:'El reino bajo la montaña', 40:'Reina de Númenor', 41:'El último rey de Númenor', 42:'Heredero de Elendil', 45:'Orgullo de la flota', 50:'La espada de Elendil', 52:'Hacia la Tierra Media', 53:'El castigo del mar', 67:'El rey sin rostro', 68:'Alas de Mordor', 69:'Tres de los Nueve', 74:'Un regalo de Sauron', 87:'El que cayó del cielo', 89:'Es el Señor', 106:'Los enviados de Valinor', 110:'Uno para gobernarlos a todos', 111:'La estrella más amada', 112:'El último viaje', gandalf:'Servidor del Fuego Secreto'};
  const lienzo = document.createElement('canvas'); lienzo.id = 'epica'; lienzo.setAttribute('aria-hidden', 'true'); document.body.appendChild(lienzo);
  const cx = lienzo.getContext('2d'); let P = [], raf = 0, antes = 0, esc = 1;
  let sem = 7; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + (b - a) * az();   // azar propio: no toca el de las reglas
  const activo = () => !document.documentElement.classList.contains('ligero') && !matchMedia('(prefers-reduced-motion:reduce)').matches && $('game').classList.contains('show') && !document.hidden;
  const suma = (a, b) => { const p = s => s.split(' ').map(parseFloat), [x, y = 0] = p(a), [u, v = 0] = p(b); return `${x + u}px ${y + v}px`; };
  const talla = () => Math.max(.55, Math.min(1.3, innerHeight / 800));

  const bucle = t => {
    const dt = Math.min(.04, (t - antes) / 1000 || .016); antes = t; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, lienzo.width, lienzo.height); cx.setTransform(esc, 0, 0, esc, 0, 0); cx.globalCompositeOperation = 'lighter';
    P = P.filter(p => {
      p.v += dt; if (p.v < 0) return true; const k = p.v / p.d; if (k >= 1) return false;
      if (p.onda){ cx.globalAlpha = (1 - k) * (1 - k) * .9; cx.strokeStyle = p.c; cx.lineWidth = p.g * (1 - k) + 1; cx.beginPath(); cx.ellipse(p.x, p.y, p.r * (1 - (1 - k) ** 3), p.r * (1 - (1 - k) ** 3) * p.a, 0, 0, 7); cx.stroke(); return true; }
      if (p.tajo){ const s = 1 - (1 - Math.min(1, k * 2.6)) ** 3, w = p.g * (1 - k) ** 1.5, u = Math.cos(p.a), n = Math.sin(p.a), l = p.r; cx.globalAlpha = 1 - k * k; cx.fillStyle = p.c; cx.beginPath(); cx.moveTo(p.x - u * l, p.y - n * l); cx.quadraticCurveTo(p.x - n * w, p.y + u * w, p.x - u * l + u * l * 2 * s, p.y - n * l + n * l * 2 * s); cx.quadraticCurveTo(p.x + n * w, p.y - u * w, p.x - u * l, p.y - n * l); cx.fill(); return true; }
      if (p.luz){ const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, p.c); g.addColorStop(1, 'transparent'); cx.globalAlpha = (1 - k) ** 2 * p.a; cx.fillStyle = g; cx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); return true; }
      p.vx *= 1 - 1.8 * dt; p.vy = p.vy * (1 - 1.8 * dt) + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      cx.globalAlpha = Math.min(1, (1 - k) * 1.6); cx.strokeStyle = p.c; cx.lineWidth = p.r * (1 - k * .5); cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035 + .1); cx.stroke(); return true;
    });
    if (P.length) raf = requestAnimationFrame(bucle); else { raf = 0; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, lienzo.width, lienzo.height); lienzo.style.display = 'none'; }
  };
  const arranca = () => {
    if (raf) return; esc = Math.min(1.5, devicePixelRatio || 1); const w = Math.round(innerWidth * esc), h = Math.round(innerHeight * esc);
    if (lienzo.width !== w || lienzo.height !== h){ lienzo.width = w; lienzo.height = h; } lienzo.style.display = 'block'; antes = performance.now(); raf = requestAnimationFrame(bucle);
  };
  const chispas = (x, y, n, cs, {f = 300, g = 420, r = 2.6, d = .7, ang = 0, ap = Math.PI * 2, t = 0, an = 0} = {}) => {
    const s = talla(); if (P.length > 420) return;
    for (let i = 0; i < n; i++){ const a = ang + (az() - .5) * ap, v = f * s * entre(.25, 1); P.push({x:x + entre(-an, an), y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, g:g * s, r:r * s * entre(.5, 1.2), c:cs[Math.floor(az() * cs.length)], d:d * entre(.6, 1.2), v:-t}); } arranca();
  };
  const onda = (x, y, r, c, {a = .5, g = 7, d = .5, t = 0} = {}) => { P.push({onda:1, x, y, r, c, a, g:g * talla(), d, v:-t}); arranca(); };
  const luz = (x, y, r, c, {a = .8, d = .45, t = 0} = {}) => { P.push({luz:1, x, y, r, c, a, d, v:-t}); arranca(); };
  const tajo = (x, y, r, a, c, g, t = 0) => { P.push({tajo:1, x, y, r, a, c, g:g * talla(), d:.34, v:-t}); arranca(); };   // marca del golpe
  const centro = el => { const r = el.getBoundingClientRect(); return {x:r.left + r.width / 2, y:r.top + r.height / 2, w:r.width, h:r.height}; };
  const unidad = u => document.querySelector(`[data-uid="${u.id}"]`), lider = k => $('o' + k.toUpperCase());
  const tiembla = (px, ms = 260, delay = 0) => { const s = px * talla(); $('gameLayer').animate([{transform:'translate(0,0)'}, {transform:`translate(${s}px,${-s * .6}px)`}, {transform:`translate(${-s * .8}px,${s * .7}px)`}, {transform:`translate(${s * .4}px,${s * .3}px)`}, {transform:'translate(0,0)'}], {duration:ms, delay, composite:'add', easing:'ease-out'}); };

  /* Una legendaria cae en su sitio: baja con peso, onda y chispas de su facción, y su nombre asoma un momento junto a ella */
  const rotulo = (c, x, y, col, bajo) => {
    document.querySelectorAll('.ep-rot').forEach(e => e.remove());
    const d = document.createElement('div'); d.className = 'ep-rot'; d.style.setProperty('--c', col); d.innerHTML = `<b>${esc2(c.nombre)}</b><small>${esc2(EPITETO[c.id] || nomBando(c.bando))}</small>`; document.body.appendChild(d);
    d.style.left = Math.max(d.offsetWidth / 2 + 6, Math.min(innerWidth - d.offsetWidth / 2 - 6, x)) + 'px'; d.style.top = (bajo || Math.max(4, y - d.offsetHeight)) + 'px'; d.addEventListener('animationend', () => d.remove());
  };
  const esc2 = window.esc || (s => String(s).replace(/[&<>"]/g, m => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[m])));
  let llegan = [], caidos = [];
  const entra = (c, u, k) => {
    const T = TEMA[c.bando] || TEMA[E], el = u && unidad(u); if (!el){ const p = centro($(k === 'p' ? 'fP' : 'fE')); luz(p.x, p.y, p.h * 1.3, T[1], {a:.5, d:.7}); onda(p.x, p.y, p.w * .5, T[1], {a:.3, d:.7}); return; }
    const p = centro(el), movil = innerHeight <= 520, cae = movil ? .62 : .24, y = p.y + p.h * .42;
    /* En el teléfono las cartas son pequeñas: la legendaria se presenta grande en el centro un instante y luego cae en su sitio */
    const g = innerHeight * .8 / Math.max(p.h, el.querySelector('.card').offsetHeight), dx = innerWidth / 2 - p.x, dy = innerHeight / 2 - p.y;
    el.style.zIndex = 60; const im = movil ? el.querySelector('.card').animate([{transform:`translate(${dx}px,${dy}px) scale(${g * .8})`, filter:'brightness(2)', opacity:0}, {transform:`translate(${dx}px,${dy}px) scale(${g})`, filter:'brightness(1.15)', opacity:1, offset:.16, easing:'linear'}, {transform:`translate(${dx}px,${dy}px) scale(${g * 1.03})`, filter:'brightness(1.1)', offset:.56, easing:'cubic-bezier(.6,0,.9,.6)'}, {transform:'translateY(0) scale(.96)', filter:'brightness(1.5)', offset:.8, easing:'ease-out'}, {transform:'none', filter:'brightness(1)'}], {duration:1150}) : el.querySelector('.card').animate([{transform:'translateY(-55%) scale(1.55)', filter:'brightness(1.8)'}, {transform:'translateY(0) scale(.96)', filter:'brightness(1.5)', offset:.45, easing:'ease-out'}, {transform:'none', filter:'brightness(1)'}], {duration:cae * 1000 / .45, easing:'cubic-bezier(.6,0,.9,.6)'});
    im.onfinish = im.oncancel = () => { el.style.zIndex = ''; };
    if (movil){ luz(innerWidth / 2, innerHeight / 2, innerHeight * .85, T[1], {a:.8, d:.75}); chispas(innerWidth / 2, innerHeight / 2, 40, T, {f:620, d:.8, g:120}); }
    const cae2 = movil ? .92 : cae;
    luz(p.x, p.y, p.h * 1.5, T[1], {a:.75, d:.6, t:cae2}); onda(p.x, y, p.w * 1.9, T[0], {a:.34, d:.5, t:cae2}); onda(p.x, y, p.w * 2.7, T[1], {a:.34, d:.7, g:4, t:cae2 + .07});
    chispas(p.x, y, 34, T, {f:430, ang:-Math.PI / 2, ap:2.6, g:c.bando === N ? 900 : c.bando === E ? 90 : 420, d:.75, t:cae2, an:p.w * .4});
    tiembla(6, 260, cae2 * 1000); movil ? rotulo(c, innerWidth / 2, 0, T[1], innerHeight * .8) : rotulo(c, p.x, p.y - p.h * .56, T[1]);
  };

  /* El Extraño despierta: columna de luz blanca y dorada, y Gandalf en su sitio */
  const despiertaEp = (u, k) => setTimeout(() => {
    const el = unidad(u); if (!el || !activo()) return; const p = centro(el);
    el.style.zIndex = 45; const im = el.querySelector('.card').animate([{transform:'scale(.9)', filter:'brightness(6) saturate(0)'}, {transform:'scale(1.42)', filter:'brightness(3.2) saturate(.4)', offset:.3}, {transform:'scale(1.3)', filter:'brightness(1.5)', offset:.62}, {transform:'none', filter:'brightness(1)'}], {duration:1500, easing:'ease-in-out'}); im.onfinish = im.oncancel = () => { el.style.zIndex = ''; };
    luz(p.x, p.y, p.h * 3.4, '#fffbe6', {a:1, d:1.3}); luz(p.x, p.y, p.h * 1.8, '#ffd76a', {a:.9, d:1.7, t:.2}); for (let i = 0; i < 4; i++) onda(p.x, p.y, p.w * (1.8 + i * 1.3), i % 2 ? '#ffd76a' : '#ffffff', {a:.8, d:1, g:6, t:.12 * i});
    chispas(p.x, p.y, 110, ['#ffffff', '#fff3b0', '#ffd76a'], {f:760, g:60, d:1.5, r:3}); chispas(p.x, p.y + p.h * .5, 70, ['#ffffff', '#ffe58a'], {f:900, ang:-Math.PI / 2, ap:.35, g:-60, d:1.6, an:p.w * .35, t:.25});
    tiembla(9, 420, 120); rotulo(GANDALF, p.x, p.y - p.h * .62, '#ffd76a'); snd('legendReveal');
  }, 40);

  /* Y si despierta en la mano: la carta sube al centro, gira y vuelve a la mano convertida en Gandalf. No tapa los toques ni hace esperar. */
  const despiertaMano = k => setTimeout(() => {
    if (!activo()) return;
    if (k === 'e'){ const p = centro($('enemyHand')); luz(p.x, p.y, 190 * talla(), '#ffd76a', {a:1, d:1.1}); luz(p.x, p.y, 90 * talla(), '#ffffff', {a:1, d:.7}); chispas(p.x, p.y + p.h * .3, 46, ['#ffffff', '#fff3b0', '#ffd76a'], {f:330, g:160, d:1}); snd('legendReveal'); return; }
    const i = G.p.hand.findIndex(c => c.id === 'gandalf'), movil = innerHeight <= 520, el = i >= 0 && document.querySelector(movil ? `#mano .mc[data-i="${i}"]` : `#gH .gu[data-i="${i}"]`); if (!el) return;
    const r = el.getBoundingClientRect(), W = innerHeight * (movil ? .5 : .4), H = W * 1.381, x = innerWidth / 2, y = innerHeight * (movil ? .44 : .46), x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, e0 = r.width / W;
    const d = document.createElement('div'); d.className = 'gan-mano'; d.style.cssText = `width:${W}px;left:${x - W / 2}px;top:${y - H / 2}px`; d.innerHTML = `<div>${cardHTML(byId(87))}</div><div>${cardHTML(GANDALF_MANO)}</div>`; document.body.appendChild(d);
    el.style.visibility = 'hidden'; const vuelve = () => { el.style.visibility = ''; }, [a, b] = d.children, T = 2150;
    const cerca = `translate(${x0 - x}px,${y0 - y}px) scale(${e0})`;
    const an = d.animate([{transform:cerca}, {transform:'none', offset:.22, easing:'linear'}, {transform:'scale(1.06)', offset:.34}, {transform:'scale(1.16)', offset:.42, easing:'ease-out'}, {transform:'scale(1.04)', offset:.78, easing:'cubic-bezier(.6,0,.8,.5)'}, {transform:cerca}], {duration:T, easing:'cubic-bezier(.2,.8,.3,1)', fill:'forwards'});
    const gira = (q, de, a2) => q.animate([{transform:`perspective(1200px) rotateY(${de}deg)`, filter:'brightness(1)', offset:0}, {transform:`perspective(1200px) rotateY(${de}deg)`, filter:'brightness(1)', offset:.24}, {transform:`perspective(1200px) rotateY(${(de + a2) / 2}deg)`, filter:'brightness(5) saturate(.2)', offset:.37}, {transform:`perspective(1200px) rotateY(${a2}deg)`, filter:'brightness(1.5)', offset:.52}, {transform:`perspective(1200px) rotateY(${a2}deg)`, filter:'brightness(1)', offset:1}], {duration:T, fill:'forwards'});
    gira(a, 0, 180); gira(b, -180, 0);
    const t0 = T * .37 / 1000; luz(x, y, H * 1.5, '#fffbe6', {a:1, d:.9, t:t0 - .1}); luz(x, y, H, '#ffd76a', {a:.9, d:1.2, t:t0}); for (let j = 0; j < 3; j++) onda(x, y, W * (1.3 + j), j % 2 ? '#ffffff' : '#ffd76a', {a:.8, d:.8, g:6, t:t0 + j * .1});
    chispas(x, y, 90, ['#ffffff', '#fff3b0', '#ffd76a'], {f:620, g:120, d:1.2, r:3, t:t0}); setTimeout(() => { if (d.isConnected){ snd('legendReveal'); rotulo(GANDALF, x, 0, '#ffd76a', Math.min(innerHeight - 60, y + H * .5 + 6)); } }, t0 * 1000);
    an.onfinish = an.oncancel = () => { d.remove(); vuelve(); if (!el.isConnected) return; const q = centro(el); chispas(q.x, q.y, 22, ['#ffffff', '#ffd76a'], {f:240, d:.6}); }; setTimeout(vuelve, T + 400);
  }, 60);

  /* El golpe que decide la partida: la cámara se acerca al líder, todo se oscurece alrededor y el tiempo se frena hasta el impacto */
  let velo = null, camara = null;
  const sueltaCamara = () => { if (velo){ velo.remove(); velo = null; } if (camara){ camara.cancel(); camara = null; } };
  const remate = x => {
    sueltaCamara(); const F = x.f = 1.9, T = 1150 * F, golpe = 560 / 1150, p = centro(x.el), L = $('gameLayer'), r = centro(L), S = innerHeight <= 520 ? 1.12 : 1.2;
    const tx = (1 - S) * (p.x - r.x - r.w / 2) + (innerWidth / 2 - p.x) * .16, ty = (1 - S) * (p.y - r.y - r.h / 2) + (innerHeight / 2 - p.y) * .16;
    camara = L.animate([{translate:'0 0', scale:1, easing:'cubic-bezier(.3,0,.2,1)'}, {translate:`${tx}px ${ty}px`, scale:S, offset:golpe * .8}, {translate:`${tx}px ${ty}px`, scale:S, offset:golpe + .16, easing:'cubic-bezier(.4,0,.2,1)'}, {translate:'0 0', scale:1}], {duration:T, composite:'replace'});
    const base = getComputedStyle(L).translate; if (base && base !== 'none') camara.effect.setKeyframes(camara.effect.getKeyframes().map(({offset, easing, translate, scale}) => ({offset, easing, scale, translate:suma(base, translate)})));
    velo = document.createElement('div'); velo.className = 'ep-remate'; velo.style.setProperty('--x', p.x + (innerWidth / 2 - p.x) * .16 + 'px'); velo.style.setProperty('--y', p.y + (innerHeight / 2 - p.y) * .16 + 'px'); velo.style.animationDuration = T + 'ms'; document.body.appendChild(velo);
    const v = velo; velo.addEventListener('animationend', () => v.remove()); window.GameSound && GameSound.remate && GameSound.remate(560 * F);
  };

  oyentes.push((t, x) => {
    if (t === 'despierta') return despiertaEp(x.u, x.k);
    if (t === 'despiertaMano') return despiertaMano(x.k);
    if (t === 'prepara'){ sueltaCamara(); llegan = []; caidos.forEach(a => a.cancel()); caidos = []; document.body.classList.remove('fin-epico'); P = []; document.querySelectorAll('.ep-rot').forEach(e => e.remove()); return; }
    if (t === 'poder' && $('game').classList.contains('show')){   // que se note quién usa su poder y cuál es
      const b = $(x.k === 'p' ? 'pwP' : 'pwE'), W = PODERES[G[x.k].pw]; if (!b || b.hidden) return; const p = centro(b);
      if (x.k === 'e') rotulo({nombre:W.n, bando:'Poder del rival'}, p.x, p.y, '#8fdcff', p.y + p.h * .75);
      if (activo()){ b.animate([{scale:1}, {scale:1.5, filter:'brightness(1.9)'}, {scale:1}], {duration:520, easing:'ease-out'}); onda(p.x, p.y, p.w * 1.8, '#8fdcff', {a:1, d:.55}); chispas(p.x, p.y, 18, ['#e6fbff', '#7fd4ff', '#3f9fe0'], {f:230, g:0, d:.6}); }
      return;
    }
    if (!activo()) return;
    if (t === 'remate') return tuto ? 0 : remate(x);
    if (t === 'juega' && (x.c.rareza === 'Legendaria' || x.c.id === 21)) llegan.push({c:x.c, k:x.k, u:x.tgt || (x.c.tipo === 'Unidad' ? G[x.k].board.find(u => u.c === x.c && u.nw) : null)});   // se anima cuando ya está pintada en el tablero
    else if (t === 'ataca'){
      const el = x.t === 'L' ? lider(foe(x.k)) : unidad(x.t); if (!el || !x.tot) return;
      /* Todo crece con el daño: el número, la luz, las chispas, el retroceso, el tajo y el temblor */
      const p = centro(el), T = TEMA[x.u.c.bando] || TEMA[E], n = Math.min(12, x.tot), duro = x.tot >= 5, brutal = x.tot >= 8, o = unidad(x.u), q = o ? centro(o) : {x:p.x, y:p.y + (x.k === 'p' ? 99 : -99)};
      const l = Math.hypot(p.x - q.x, p.y - q.y) || 1, ux = (p.x - q.x) / l, uy = (p.y - q.y) / l, ang = Math.atan2(uy, ux), e = (3 + n * 3.2) * talla();
      el.animate([{transform:'none'}, {transform:`translate(${ux * e}px,${uy * e}px) scale(${1 - n * .008})`, offset:.18, easing:'cubic-bezier(.3,0,.3,1)'}, {transform:'none'}], {duration:300 + n * 22, composite:'add', easing:'ease-out'});
      luz(p.x, p.y, p.w * (.6 + n * .1), '#ffd9a0', {a:.85, d:.2 + n * .012}); chispas(p.x, p.y, 6 + n * 4, ['#fff3d0', '#ffb14a', T[1]], {f:220 + n * 44, r:1.9 + n * .16, d:.45 + n * .02, ang, ap:n > 2 ? 3.4 : 6.3});
      if (x.tot >= 3) tajo(p.x, p.y, p.w * (.5 + n * .045), ang + (x.k === 'p' ? .9 : -.9), '#fff6de', 5 + n * 1.5);
      if (brutal) tajo(p.x, p.y, p.w * (.5 + n * .045), ang - (x.k === 'p' ? .75 : -.75), T[1], 5 + n * 1.4, .06);
      if (duro) onda(p.x, p.y, p.w * (1.1 + n * .12), '#ffcf8a', {a:.8, d:.38}); if (brutal) onda(p.x, p.y, p.w * (1.7 + n * .16), T[1], {a:.8, d:.55, t:.06});
      document.querySelectorAll('.pop.dmg').forEach(z => { if (Math.abs(parseFloat(z.style.left) - p.x) < 8 && Math.abs(parseFloat(z.style.top) - p.y) < 8){ z.style.fontSize = (innerHeight <= 520 ? 28 : 52) * (1 + n * .075) + 'px'; z.classList.toggle('gordo', duro); } });
      if (duro || x.t === 'L') tiembla(Math.min(14, 1.5 + n * 1.05), 200 + n * 16);
      if (x.t === 'L' && x.k === 'e'){ const d = document.createElement('div'); d.className = 'ep-herida'; d.addEventListener('animationend', () => d.remove()); document.body.appendChild(d); }
    }
    else if (t === 'muere'){ const el = unidad(x.u); if (!el) return; const p = centro(el), T = TEMA[x.u.c.bando] || TEMA[E]; chispas(p.x, p.y + p.h * .2, 16, [T[1], T[2]], {f:130, g:-150, r:2.4, d:.9, ang:-Math.PI / 2, ap:3, an:p.w * .4}); }
    else if (t === 'fin' && !tuto){
      document.body.classList.add('fin-epico'); const cae = x.r === 'p' ? ['e'] : x.r === 'e' ? ['p'] : ['p', 'e'];
      cae.forEach(k => { const el = lider(k); if (!el) return; const p = centro(el), c = x.r === 'p' ? ['#fff6d8', '#ffd05e', '#ff8a2a'] : ['#ffb08a', '#e0352a', '#7a1210'];
        caidos.push(el.animate([{transform:'scale(1)', filter:'brightness(1)'}, {transform:'scale(1.22)', filter:'brightness(2.2)', offset:.3}, {transform:'scale(.94)', filter:'grayscale(1) brightness(.45)'}], {duration:900, fill:'forwards'}));
        luz(p.x, p.y, p.w * 4, c[1], {a:1, d:.7, t:.26}); [2.4, 4, 6].forEach((r, i) => onda(p.x, p.y, p.w * r, c[Math.min(i, 1)], {a:1, d:.6 + i * .15, t:.26 + i * .07})); chispas(p.x, p.y, 80, c, {f:620, r:3.2, d:1.1, t:.26}); });
      tiembla(11, 420, 260);
      if (x.r === 'p') for (let i = 0; i < 6; i++) chispas(innerWidth / 2, innerHeight + 6, 16, ['#fff0b8', '#ffc54e', '#ff9a3a'], {f:innerHeight / talla() * 1.05, g:60, r:2.6, d:1.9, ang:-Math.PI / 2, ap:.7, t:.95 + i * .3, an:innerWidth * .5});
    }
  });
  uiHooks.push(() => { if (!llegan.length) return; const L = llegan; llegan = []; if (activo()) L.forEach(x => entra(x.c, x.u, x.k)); });
})();
