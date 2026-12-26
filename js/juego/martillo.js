/* ===== Martillo: un clic = un cristal. Al 14.º, sacudida con brillo y vuelta a empezar ===== */
(function(){
  /* Pon aquí la ruta de los sonidos cuando los tengas (déjalos vacíos para silencio) */
  const HAMMER_SND = { click: '', final: '' };
  const R = IMG_DIR + 'hammer/';
  const BASE = R + 'hammer-feanor_nd.webp', N = 14;
  const layer = document.getElementById('gameLayer'); if (!layer) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div'); box.id = 'hammer'; box.setAttribute('aria-hidden', 'true');
  const base = document.createElement('img'); base.src = BASE; base.alt = ''; base.draggable = false; box.appendChild(base);
  /* Cada gema es una imagen pequeña colocada en su sitio (x, y, x2, y2 sobre el martillo de 885×1481): así no gasta memoria de más */
  const CAJA = [[170,176,189,196],[220,155,237,185],[211,83,235,104],[269,96,291,128],[301,45,317,70],[344,102,362,126],[397,83,415,108],[305,179,327,208],[294,227,313,248],[350,200,366,228],[333,244,355,274],[363,314,382,343],[413,435,433,465],[449,526,466,551]];
  const gems = [];
  for (let i = 1; i <= N; i++){ const g = document.createElement('img'), [x, y, x2, y2] = CAJA[i - 1]; g.className = 'gem'; g.src = R + 'gema_' + i + '.webp'; g.style.cssText = `left:${x / 8.85}%;top:${y / 14.81}%;width:${(x2 - x) / 8.85}%;height:${(y2 - y) / 14.81}%`; g.alt = ''; g.draggable = false; box.appendChild(g); gems.push(g); }
  const GC = [[179.5,186],[228.5,170],[223,93.5],[280,112],[309,57.5],[353,114],[406,95.5],[316,193.5],[303.5,237.5],[358,214],[344,259],[372.5,328.5],[423,450],[457.5,538.5]];
  const spark = (i, big) => { if (reduce) return;
    const e = document.createElement('i'); e.className = 'spark'; e.style.left = (GC[i][0] / 885 * 100) + '%'; e.style.top = (GC[i][1] / 1481 * 100) + '%'; box.appendChild(e);
    const k = big ? 1.5 : 1;
    const an = e.animate([{opacity:0,transform:'scale(.2) rotate(0deg)'},{opacity:1,transform:`scale(${k}) rotate(45deg)`,offset:.35},{opacity:0,transform:`scale(${k*.3}) rotate(90deg)`}], {duration: big ? 700 : 600, easing:'ease-out'});
    an.onfinish = () => e.remove(); };
  layer.insertBefore(box, layer.firstChild);

  const play = k => { if (window.GameSound) return GameSound.hammer(k); /* [SOUND-HOOK 2] */ const src = HAMMER_SND[k]; if (!src) return; try { const a = new Audio(src); a.volume = .7; a.play().catch(() => {}); } catch (e) {} };

  /* Zona clicable = solo los píxeles visibles del martillo (si el navegador no deja leerlos, vale todo su rectángulo) */
  let mask = null;
  const mi = new Image();
  mi.onload = () => { try { const c = document.createElement('canvas'); c.width = mi.naturalWidth; c.height = mi.naturalHeight; const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(mi, 0, 0); x.getImageData(0, 0, 1, 1); mask = {x, w: c.width, h: c.height}; } catch (e) { mask = null; } };
  mi.src = BASE;
  const hit = (cx, cy) => {
    const r = base.getBoundingClientRect(), nw = base.naturalWidth || 885, nh = base.naturalHeight || 1481;
    const sc = Math.min(r.width / nw, r.height / nh), dw = nw * sc, dh = nh * sc, ox = r.right - dw, oy = r.top;
    const px = (cx - ox) / sc, py = (cy - oy) / sc;
    if (px < 0 || py < 0 || px >= nw || py >= nh) return false;
    if (!mask) return true;
    try { return mask.x.getImageData(Math.floor(px), Math.floor(py), 1, 1).data[3] > 24; } catch (e) { return true; }
  };
  const onHammer = ev => ev.target === layer && hit(ev.clientX, ev.clientY);
  layer.addEventListener('mousemove', ev => layer.classList.toggle('hammer-hover', onHammer(ev)));
  layer.addEventListener('mouseleave', () => layer.classList.remove('hammer-hover'));

  let n = 0, busy = false;
  const wiggle = () => {
    if (reduce) return;
    const a = (Math.random() < .5 ? -1 : 1);
    box.animate([
      {transform:'rotate(0deg) translate(0,0)'},
      {transform:`rotate(${(1.1*a).toFixed(2)}deg) translate(${(-.25*a).toFixed(2)}%,.35%)`, offset:.35},
      {transform:`rotate(${(-.5*a).toFixed(2)}deg) translate(${(.12*a).toFixed(2)}%,-.1%)`, offset:.7},
      {transform:'rotate(0deg) translate(0,0)'}
    ], {duration:240, easing:'ease-out'});
  };
  const flashGem = g => { if (reduce) return;
    g.animate([{filter:'brightness(3.2) drop-shadow(0 0 .9cqw #fff)'},{filter:'brightness(1.6) drop-shadow(0 0 .4cqw #ffd98a)',offset:.45},{filter:'brightness(1)'}], {duration:650, easing:'ease-out'}); };
  const finale = () => {
    busy = true; play('final'); suceso('martillo'); gems.forEach((g, i) => setTimeout(() => spark(i, true), 150 + i * 80));
    const glow = 'brightness(1.5) drop-shadow(0 0 1.6cqw rgba(255,215,120,.95)) drop-shadow(0 0 3.2cqw rgba(255,190,80,.7))';
    gems.forEach(g => { if (!reduce) g.animate([{filter:'brightness(1)'},{filter:'brightness(2.6)',offset:.5},{filter:'brightness(1)'}], {duration:1800, easing:'ease-in-out'}); });
    box.animate([{filter:'brightness(1)'},{filter:glow,offset:.4},{filter:glow,offset:.7},{filter:'brightness(1)'}], {duration:1900, easing:'ease-in-out'});
    if (!reduce){
      const fr = [], steps = 20;
      for (let i = 0; i <= steps; i++){ const t = i / steps, amp = Math.sin(Math.PI * t) * 1.15, s = i % 2 ? 1 : -1; fr.push({transform: i === 0 || i === steps ? 'rotate(0deg) translate(0,0)' : `rotate(${(amp*s).toFixed(2)}deg) translate(${(-amp*.18*s).toFixed(2)}%,${(amp*.12).toFixed(2)}%)`, offset:t}); }
      box.animate(fr, {duration:1600, delay:100, easing:'linear'});
    }
    setTimeout(() => { gems.forEach(g => g.classList.remove('on')); }, 2000);
    setTimeout(() => { n = 0; busy = false; }, 2600);
  };
  layer.addEventListener('click', ev => {
    if (!onHammer(ev) || busy) return;
    play('click'); wiggle();
    const g = gems[n]; g.classList.add('on'); flashGem(g); spark(n); n++;
    if (n >= N) setTimeout(finale, 450);
    else busy = false;
    if (n >= N) busy = true;
  });
  window.__hammer = {click(){ const r = base.getBoundingClientRect(); layer.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+r.width*.5,clientY:r.top+r.height*.12})); }, state:()=>({n,busy})};
})();
