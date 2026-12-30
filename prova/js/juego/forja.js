/* ===== Animación de la forja integrada en el menú principal ===== */
const forge$ = id => document.getElementById(id);
const forgeReduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const forgeStage = forge$('forgeStage'),
  forgeLid = forge$('lid'),
  forgeLidBody = forge$('lidBody'),
  forgeLidShadow = forge$('lidShadow');
const forgeLavaL = forge$('lavaL'),
  forgeEyeL = forge$('eyeL'),
  forgeForjaL = forge$('forjaL');
const forgeSmoke = forge$('smoke'),
  forgeCtx = forgeSmoke.getContext('2d');
/* Con la puerta cerrada el Ojo no se ve: sus animaciones se quedan quietas para no gastar gráfica */
function ojoVivo(si){ $('forgeStage').classList.toggle('vivo', si); }
let forgeState = 'idle',
  forgeHeatTarget = 0.45,
  forgeHeat = 0.45,
  forgeEmit = 'closed',
  forgeBurst = 0,
  forgeSmokeOpacity = 1;
const forgeCX = 0.5025 * 1280,
  forgeCY = 0.5031 * 720,
  forgeLidR = 0.129 * 1280,
  forgeHoleR = 0.1011 * 1280,
  forgeParts = [];
function forgeSprite(r, g, b) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const x = c.getContext('2d'),
    gr = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`);
  gr.addColorStop(0.4, `rgba(${r},${g},${b},.5)`);
  gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr;
  x.fillRect(0, 0, 96, 96);
  return c;
}
const forgeSmokeSprites = [];
for (let i = 0; i < 8; i++) {
  const t = i / 7;
  forgeSmokeSprites.push(forgeSprite(Math.round(255 - 85 * t), Math.round(175 - 10 * t), Math.round(110 + 50 * t)));
}
const forgeEmber = forgeSprite(255, 170, 60),
  forgeRnd = (a, b) => a + Math.random() * (b - a);
function forgeSpawnSmoke() {
  let x, y, vx, vy, s0, s1, life, amax;
  if (forgeEmit === 'closed') {
    const a = Math.random() * Math.PI * 2,
      R = forgeLidR * 0.97;
    x = forgeCX + Math.cos(a) * R;
    y = forgeCY + Math.sin(a) * R * 0.98;
    vx = Math.cos(a) * forgeRnd(6, 16);
    vy = Math.sin(a) * forgeRnd(4, 10) - forgeRnd(10, 22);
    s0 = forgeRnd(16, 30);
    s1 = forgeRnd(60, 110);
    life = forgeRnd(4.5, 7);
    amax = forgeRnd(0.1, 0.18);
  } else {
    const a = Math.random() * Math.PI * 2,
      R = Math.sqrt(Math.random()) * forgeHoleR * 0.85;
    x = forgeCX + Math.cos(a) * R;
    y = forgeCY + Math.sin(a) * R;
    vx = forgeRnd(-10, 10);
    vy = -forgeRnd(35, 80);
    s0 = forgeRnd(30, 60);
    s1 = forgeRnd(120, 200);
    life = forgeRnd(3.5, 5.5);
    amax = forgeRnd(0.12, 0.24);
  }
  forgeParts.push({ k: 's', x, y, vx, vy, s0, s1, life, age: 0, amax, seed: Math.random() * 10 });
}
function forgeSpawnEmber() {
  const a = Math.random() * Math.PI * 2,
    R = Math.sqrt(Math.random()) * forgeHoleR * 0.8;
  forgeParts.push({
    k: 'e',
    x: forgeCX + Math.cos(a) * R,
    y: forgeCY + Math.sin(a) * R,
    vx: forgeRnd(-25, 25),
    vy: -forgeRnd(60, 190),
    s0: forgeRnd(3, 7),
    s1: 1.5,
    life: forgeRnd(1.6, 3.2),
    age: 0,
    amax: forgeRnd(0.6, 1),
    seed: Math.random() * 10,
  });
}
let forgeLast = performance.now(),
  forgeAccS = 0,
  forgeAccE = 0;
/* Fluidez: en pantallas de 120 o 144 Hz el humo se dibuja como mucho a unos 70 por segundo. Si el equipo va justo (menos de 40 imágenes por segundo
   durante un rato) la portada pasa a «suave»: humo a media cadencia y sin los giros lentos del fondo, que apenas se notan. Lo demás no cambia. */
let forgeSum = 0, forgeN = 0, forgeCalor = '';
function forgeFrame(now) {
  const raw = now - forgeLast, suave = document.documentElement.classList.contains('suave');
  if (raw < (suave ? 30 : 13) && raw >= 0) return requestAnimationFrame(forgeFrame);
  if (!suave && forgeState === 'idle' && raw < 400 && (forgeSum += raw, ++forgeN) >= 150) { if (forgeSum / forgeN > 25) document.documentElement.classList.add('suave'); forgeSum = forgeN = 0; }
  const dt = Math.min(0.05, raw / 1000);
  forgeLast = now;
  forgeHeat += (forgeHeatTarget - forgeHeat) * Math.min(1, dt * 2.2);
  const flick = 1 + Math.sin(now / 230) * 0.035 + Math.sin(now / 97) * 0.025 + Math.sin(now / 41) * 0.012;
  const calor = (0.8 + forgeHeat * flick * 0.45).toFixed(2);
  if (forgeState !== 'zooming' && !suave && calor !== forgeCalor) forgeLavaC.style.filter = `brightness(${(forgeCalor = calor)})`;   // solo se toca la lava, no toda la portada
  const rate = forgeEmit === 'closed' ? 7 : forgeEmit === 'open' ? 26 : 0;
  forgeAccS += rate * dt;
  while (forgeAccS >= 1) {
    forgeAccS--;
    if (forgeParts.length < 420) forgeSpawnSmoke();
  }
  if (forgeEmit === 'open') {
    forgeAccE += 16 * dt;
    while (forgeAccE >= 1) {
      forgeAccE--;
      forgeSpawnEmber();
    }
  }
  while (forgeBurst > 0) {
    forgeBurst--;
    forgeSpawnSmoke();
  }
  forgeCtx.clearRect(0, 0, 1280, 720);
  for (let i = forgeParts.length - 1; i >= 0; i--) {
    const p = forgeParts[i];
    p.age += dt;
    if (p.age >= p.life) {
      forgeParts.splice(i, 1);
      continue;
    }
    const t = p.age / p.life;
    p.x += (p.vx + Math.sin(p.age * 1.4 + p.seed) * (p.k === 's' ? 9 : 30)) * dt;
    p.y += p.vy * dt;
    if (p.k === 's') {
      p.vy *= 1 - 0.08 * dt;
      const size = p.s0 + (p.s1 - p.s0) * (1 - Math.pow(1 - t, 2)),
        al = p.amax * (t < 0.15 ? t / 0.15 : (1 - t) / 0.85);
      forgeCtx.globalCompositeOperation = 'source-over';
      forgeCtx.globalAlpha = al;
      forgeCtx.drawImage(forgeSmokeSprites[Math.min(7, Math.floor(t * 9))], p.x - size / 2, p.y - size / 2, size, size);
    } else {
      const size = (p.s0 + (p.s1 - p.s0) * t) * 2.2;
      forgeCtx.globalCompositeOperation = 'lighter';
      forgeCtx.globalAlpha = p.amax * (1 - t) * (0.7 + 0.3 * Math.sin(p.age * 30 + p.seed));
      forgeCtx.drawImage(forgeEmber, p.x - size / 2, p.y - size / 2, size, size);
    }
  }
  forgeCtx.globalAlpha = 1;
  forgeCtx.globalCompositeOperation = 'source-over';
  if (forgeSmokeShown !== forgeSmokeOpacity) {
    forgeSmokeShown = forgeSmokeOpacity;
    forgeSmoke.style.opacity = forgeSmokeOpacity;
    forgeSmoke.style.display = forgeSmokeOpacity <= 0.001 ? 'none' : '';
  }
  if (forgeMenu.classList.contains('show')) requestAnimationFrame(forgeFrame);
  else forgeRunning = false;
}
/* El bucle de humo y brasas solo trabaja con el menú a la vista (antes seguía dibujando durante toda la partida). */
const forgeMenu = forge$('menu');
let forgeRunning = false,
  forgeSmokeShown = -1;
function forgeWake() {
  if (forgeRunning) return;
  forgeRunning = true;
  forgeLast = performance.now();
  requestAnimationFrame(forgeFrame);
}
setInterval(() => {
  if (forgeState !== 'idle' || forgeReduce || !forgeMenu.classList.contains('show')) return;
  forgeLid.classList.remove('rattle');
  void forgeLid.offsetWidth;
  forgeLid.classList.add('rattle');
}, 5200);
(function () {
  const back = forge$('lidBack'),
    N = 18,
    step = 1 / N,
    over = 0.1,
    D = 0.032;
  for (let k = 0; k < N; k++) {
    const outer = 1 - step * k,
      inner = Math.max(0, 1 - step * (k + 1) - over),
      z = -D * (1 - outer * outer),
      comp = 1 + -z / 1.2,
      r = document.createElement('div');
    r.className = 'ring';
    const m = `radial-gradient(circle closest-side,transparent ${inner * 100}%,#000 ${inner * 100 + 0.6}%,#000 ${outer * 100 - 0.2}%,transparent ${outer * 100}%)`;
    r.style.webkitMaskImage = m;
    r.style.maskImage = m;
    r.style.transform = `translateZ(calc(var(--W) * ${z.toFixed(5)})) scale(${comp.toFixed(4)})`;
    back.appendChild(r);
  }
})();
const forgeEase = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
/* La cinemática se puede saltar: forgeSkip() invalida lo pendiente y pasa a elegir rival. */
let forgeRun = 0;
function forgeSkip() {
  if (forgeState === 'idle') return;
  forgeRun++;
  forgeState = 'idle'; ojoVivo(false);
  forgeStage.classList.remove('zooming');
  show('opponentPick');
}
const forgeEyeC = document.querySelector('#forgeStage .eye'),
  forgeLavaC = document.querySelector('#forgeStage .lava');
function forgeZoom() {
  const run = forgeRun;
  forgeState = 'zooming'; ojoVivo(true);
  forgeEmit = 'off';
  forgeStage.classList.add('zooming');
  const dur = forgeReduce ? 1200 : 3400,
    t0 = performance.now(),
    maxLn = Math.log(16),
    logo = forge$('logoWrap'),
    flash = forge$('flash'),
    eyeC = forgeEyeC,
    lavaC = forgeLavaC;
  (function step(now) {
    if (run !== forgeRun) return;
    const p = Math.min(1, (now - t0) / dur),
      e = forgeEase(p),
      F = Math.exp(maxLn * e),
      E = Math.pow(F, 0.74);
    {
      const sm = x => {
        x = Math.min(1, Math.max(0, x));
        return x * x * (3 - 2 * x);
      };
      forgeStage.style.setProperty('--bo', (1 - sm(p / 0.5)).toFixed(3));
      forgeStage.style.setProperty('--bb', (1 - sm(p / 0.55)).toFixed(3));
    }
    if (p > 0.5 && !forgeStage.__bh) {
      forgeStage.__bh = 1;
      document.querySelectorAll('#forgeStage .bruma').forEach(e => (e.style.display = 'none'));
    }
    forgeForjaL.style.transform = `scale(${F})`;
    forgeLavaL.style.transform = `scale(${F})`;
    forgeEyeL.style.transform = `scale(${E})`;
    logo.style.opacity = Math.max(0, 1 - p * 4);
    forge$('logoShade').style.opacity = Math.max(0, 1 - p * 3);
    logo.style.transform = `translateX(-50%) translateY(${-p * 40}px) scale(${1 + p * 0.25})`;
    const bl = Math.pow(Math.max(0, (p - 0.12) / 0.88), 1.6);
    {
      const qe = Math.round(Math.min(bl * 7, 3)),
        ql = Math.round(Math.min(bl * 3.5, 2));
      const fe = qe ? `blur(${qe}px)` : '',
        fl = ql ? `blur(${ql}px)` : '';
      if (eyeC.__f !== fe) {
        eyeC.style.filter = fe;
        eyeC.__f = fe;
      }
      if (lavaC.__f !== fl) {
        lavaC.style.filter = fl;
        lavaC.__f = fl;
      }
    }
    forgeSmokeOpacity = Math.max(0, 1 - p * 3);
    const fo = Math.min(1, Math.max(0, (p - 0.6) / 0.26));
    flash.style.opacity = fo;
    if (fo >= 1 && forgeStage.style.visibility !== 'hidden') {
      forgeStage.style.visibility = 'hidden';
      logo.style.visibility = 'hidden';
    }
    if (p < 0.9) requestAnimationFrame(step);
    else {
      forgeState = 'idle'; ojoVivo(false);
      forgeStage.classList.remove('zooming');
      show('opponentPick');
    }
  })(t0);
}
function forgeOpenLid() {
  if (forgeState !== 'idle') return;
  forgeState = 'opening'; ojoVivo(true);
  forgeLid.style.pointerEvents = 'none';
  forge$('forgeNav').classList.add('leaving');
  forge$('hint').classList.add('gone');

  const run = ++forgeRun;
  const DUR = forgeReduce ? 600 : 2450,
    at = f => DUR * f;
  const kf = forgeReduce
    ? [{ opacity: 1 }, { opacity: 0 }]
    : [
        { offset: 0, transform: 'translate3d(0,0,0) rotate(0deg) scale(1)', opacity: 1, easing: 'ease-out' },
        {
          offset: 0.1,
          transform: 'translate3d(-.35%,.25%,0) rotate(-.45deg) scale(1.005)',
          opacity: 1,
          easing: 'cubic-bezier(.2,.7,.25,1)',
        },
        {
          offset: 0.3,
          transform: 'translate3d(.45%,-3%,0) rotate(1deg) scale(1.018)',
          opacity: 1,
          easing: 'cubic-bezier(.22,.7,.3,1)',
        },
        {
          offset: 0.62,
          transform: 'translate3d(1.1%,-19%,0) rotate(2.8deg) scale(1.045)',
          opacity: 0.94,
          easing: 'cubic-bezier(.3,.65,.45,1)',
        },
        { offset: 1, transform: 'translate3d(3%,-112%,0) rotate(5deg) scale(1.075)', opacity: 0 },
      ];
  const shadowFrames = forgeReduce
    ? [{ opacity: 0.62 }, { opacity: 0 }]
    : [
        { offset: 0, transform: 'translate(0,2.6%) scale(1)', opacity: 0.62, filter: 'brightness(0) blur(1vw)' },
        { offset: 0.3, transform: 'translate(.3%,3.5%) scale(.96)', opacity: 0.5, filter: 'brightness(0) blur(1.4vw)' },
        { offset: 0.62, transform: 'translate(.8%,5%) scale(.82)', opacity: 0.26, filter: 'brightness(0) blur(2vw)' },
        { offset: 1, transform: 'translate(1.5%,7%) scale(.58)', opacity: 0, filter: 'brightness(0) blur(3vw)' },
      ];
  const anim = forgeLidBody.animate(kf, { duration: DUR, fill: 'forwards', easing: 'cubic-bezier(.22,.65,.3,1)' });
  forgeLidShadow.animate(shadowFrames, { duration: DUR, fill: 'forwards', easing: 'ease-out' });

  setTimeout(
    () => {
      if (run !== forgeRun) return;
      forgeBurst = 80;
      forgeEmit = 'open';
      forgeHeatTarget = 1;
    },
    forgeReduce ? 100 : at(0.3),
  );
  [forge$('bruma1'), forge$('bruma2')].forEach((el, i) =>
    el.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: forgeReduce ? 600 : 3200,
      delay: forgeReduce ? 0 : at(0.36) + i * 500,
      fill: 'forwards',
      easing: 'ease-in-out',
    }),
  );
  anim.onfinish = () => {
    if (run !== forgeRun) return;
    forgeLid.style.display = 'none';
    forgeState = 'open';
  };
  setTimeout(() => run === forgeRun && forgeZoom(), (forgeReduce ? 600 : at(0.72)) + 2500);
}
forgeLid.addEventListener('click', forgeOpenLid);
(async () => {
  const imgs = [...document.querySelectorAll('#forgeViewport img')];
  await Promise.race([
    Promise.all(imgs.map(i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()))),
    new Promise(r => setTimeout(r, 2500)),
  ]);
  forge$('forgeViewport').classList.add('ready');
})();

function resetForgeMenu() {
  if (!forgeLid) return;
  forgeRun++;
  /* El desenfoque del zoom y la bruma encendida se quedaban puestos al volver de una partida */
  [forgeEyeC, forgeLavaC].forEach(el => {
    el.style.filter = '';
    el.__f = '';
  });
  [forge$('bruma1'), forge$('bruma2')].forEach(el => el.getAnimations().forEach(a => a.effect.target === el && !(a instanceof CSSAnimation) && a.cancel()));
  forgeStage.style.visibility = '';
  forge$('logoWrap').style.visibility = '';
  forgeStage.__bh = 0;
  forgeStage.style.removeProperty('--bo');
  forgeStage.style.removeProperty('--bb');
  document.querySelectorAll('#forgeStage .bruma').forEach(e => (e.style.display = ''));
  forgeSmoke.style.display = '';
  forgeStage.classList.remove('zooming');
  forgeState = 'idle'; ojoVivo(false);
  forgeEmit = 'closed';
  forgeHeatTarget = 0.45;
  forgeHeat = 0.45;
  forgeBurst = 0;
  forgeSmokeOpacity = 1;
  forgeParts.length = 0;
  [forgeLavaL, forgeEyeL, forgeForjaL].forEach(el => {
    el.style.transform = '';
    el.style.filter = '';
  });
  forge$('logoWrap').style.opacity = '';
  forge$('logoWrap').style.transform = 'translateX(-50%)';
  forge$('logoShade').style.opacity = '';
  forge$('flash').style.opacity = '0';
  forge$('bruma1').style.opacity = '0';
  forge$('bruma2').style.opacity = '0';
  /* los botones del menú vuelven siempre a su sitio, vengas de donde vengas */
  forge$('forgeNav').classList.remove('leaving');
  forge$('forgeNav').style.opacity = '';
  forge$('forgeNav').style.transform = '';
  hideForgePanel && hideForgePanel();
  forgeLid.style.display = '';
  forgeLid.style.pointerEvents = 'auto';
  forgeLidBody.getAnimations().forEach(a => a.cancel());
  forgeLidShadow.getAnimations().forEach(a => a.cancel());
  forgeLidBody.style.transform = '';
  forgeLidShadow.style.transform = '';
  forgeLidShadow.style.opacity = '.62';
  forge$('hint').classList.remove('gone');
  forge$('hint').style.opacity = '';
}

function hideForgePanel() {
  forge$('forgePanel').classList.remove('show');
  forge$('forgePanel').setAttribute('aria-hidden', 'true');
}
forge$('forgeCharacter').onclick = () => {
  renderChars();
  show('chars');
};
forge$('forgeDecks').onclick = () => {
  renderDecks();
  show('decks');
};
forge$('forgeCollection').onclick = () => {
  render();
  show('coll');
};
forge$('forgeShop').onclick = () => forge$('btnShop').click();
forge$('forgePanelClose').onclick = hideForgePanel;
