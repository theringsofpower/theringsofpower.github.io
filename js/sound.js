/* La Forja de los Anillos — sonido del juego (script clásico, independiente de Supabase).
   Interfaz estable: window.GameSound = { hammer(kind), mute(bool), isMuted() }
   El resto se engancha solo observando el HTML (menú visible, clic en la forja, popup de resultado). */
(function () {
  'use strict';
  const BASE = 'https://raw.githubusercontent.com/theringsofpower/theringsofpower.github.io/0f109caf0407353d1b03b6eb26ee9b8483b6474c/sounds/';
  const SRC = {
    welcome: 'welcome_to_the_game.mp3', forge: 'forge_sound.mp3', play: 'play.mp3', whispers: 'dark_whispers.mp3',
    lose: 'game_over.mp3', win: 'you_Are_the_winner.mp3',
    cling1: 'hammer_cling_1.mp3', cling2: 'hammer_cling_2.mp3', final: 'oh_hammer.mp3'
  };
  const VOL = { welcome: .8, forge: .35, play: .8, whispers: .6, lose: .8, win: .8, cling: .3, final: .3 };
  const DAY_KEY = 'rop_welcome_day';

  let muted = false;
  const pool = {};
  const get = k => pool[k] || (pool[k] = Object.assign(new Audio(BASE + SRC[k]), { preload: 'auto' }));

  /* Sonidos precargados y decodificados en memoria (WebAudio): suenan al instante, sin esperar descarga.
     Si algo falla se usa el reproductor normal (<audio>) como respaldo. */
  const dbg = { buf: 0, el: 0 };
  let ctx = null; const bufs = {};
  try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); } catch (e) {}
  if (ctx) Object.keys(SRC).forEach(k => {
    fetch(BASE + SRC[k]).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(b => { bufs[k] = b; }).catch(() => {});
  });
  const ready = k => !!(ctx && bufs[k] && ctx.state === 'running');

  /* Los navegadores no dejan sonar nada hasta el primer toque del jugador: lo pendiente espera a ese momento */
  let unlocked = false; const waiting = [];
  const unlock = () => { if (unlocked) return; unlocked = true; const run = () => waiting.splice(0).forEach(f => f()); if (ctx && ctx.state !== 'running') { let d = false; const once = () => { if (!d) { d = true; run(); } }; ctx.resume().then(once, once); setTimeout(once, 200); } else run(); };
  ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'keydown', 'touchstart', 'touchend'].forEach(e => window.addEventListener(e, unlock, { capture: true, passive: true }));
  const whenAllowed = f => { if (unlocked) f(); else waiting.push(f); };

  function playOnce(k, vol, onOk) {
    if (muted) return;
    const go = () => {
      if (muted) return;
      if (ready(k)) {
        try { const sr = ctx.createBufferSource(), g = ctx.createGain(); sr.buffer = bufs[k]; g.gain.value = vol; sr.connect(g); g.connect(ctx.destination); sr.start(); dbg.buf++; onOk && onOk(); return; } catch (e) {}
      }
      try {
        dbg.el++;
        const a = new Audio(get(k).src); a.volume = vol;
        const p = a.play();
        if (p && p.then) p.then(() => onOk && onOk()).catch(() => { unlocked = false; waiting.push(go); });
        else onOk && onOk();
      } catch (e) {}
    };
    whenAllowed(go);
  }

  /* ---- Bucle de la forja (solo con el menú visible) ---- */
  let loopWanted = false, loopTimer = 0;
  const fade = (a, to, ms, done) => {
    clearInterval(loopTimer); const from = a.volume, t0 = performance.now();
    loopTimer = setInterval(() => {
      const t = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, from + (to - from) * t));
      if (t >= 1) { clearInterval(loopTimer); done && done(); }
    }, 40);
  };
  let loopNode = null;
  function startLoop() {
    loopWanted = true; if (muted) return;
    whenAllowed(() => {
      if (!loopWanted || muted) return;
      if (ready('forge')) {
        const t = ctx.currentTime;
        if (loopNode) { loopNode.g.gain.cancelScheduledValues(t); loopNode.g.gain.setValueAtTime(loopNode.g.gain.value, t); loopNode.g.gain.linearRampToValueAtTime(VOL.forge, t + .5); return; }
        const sr = ctx.createBufferSource(), g = ctx.createGain(); sr.buffer = bufs.forge; sr.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(VOL.forge, t + .9);
        sr.connect(g); g.connect(ctx.destination); sr.start(); loopNode = { sr, g }; dbg.buf++; return;
      }
      const a = get('forge'); a.loop = true;
      if (!a.paused) { fade(a, VOL.forge, 500); return; }
      a.volume = 0;
      const p = a.play();
      const ok = () => fade(a, VOL.forge, 900);
      if (p && p.then) p.then(ok).catch(() => { unlocked = false; waiting.push(startLoop); }); else ok();
    });
  }
  function stopLoop() {
    loopWanted = false;
    if (loopNode) { const n = loopNode, t = ctx.currentTime; loopNode = null; n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(n.g.gain.value, t); n.g.gain.linearRampToValueAtTime(0, t + .6); try { n.sr.stop(t + .65); } catch (e) {} return; }
    const a = pool.forge; if (!a || a.paused) return;
    fade(a, 0, 600, () => { if (!loopWanted) a.pause(); });
  }

  /* ---- Bienvenida: la primera vez que entras al menú cada día ---- */
  function welcomeToday() {
    let today; try { today = new Date().toLocaleDateString('sv-SE'); } catch (e) { return; }
    try { if (localStorage.getItem(DAY_KEY) === today) return; } catch (e) { return; }
    playOnce('welcome', VOL.welcome, () => { try { localStorage.setItem(DAY_KEY, today); } catch (e) {} });
  }

  /* ---- Menú visible / oculto ---- */
  const menu = document.getElementById('menu');
  if (menu) {
    let on = menu.classList.contains('show');
    const sync = () => {
      const now = menu.classList.contains('show');
      if (now === on) return; on = now;
      if (now) { startLoop(); welcomeToday(); } else stopLoop();
    };
    new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['class'] });
    if (on) { startLoop(); welcomeToday(); }
  }

  /* ---- JUGAR: clic en la forja -> transición ---- */
  let lastPlay = 0;
  const transition = () => {
    if (Date.now() - lastPlay < 1500) return; lastPlay = Date.now();
    playOnce('play', VOL.play); setTimeout(() => playOnce('whispers', VOL.whispers), 400);
  };
  const lid = document.getElementById('lid');
  if (lid) lid.addEventListener('click', () => { try { if (forgeState !== 'idle') return; } catch (e) {} transition(); }, true);
  const bp = document.getElementById('btnPlay');
  if (bp) bp.addEventListener('click', transition, true);

  /* ---- Resultado de la partida ---- */
  const rs = document.getElementById('result');
  if (rs) {
    let shown = rs.classList.contains('show');
    new MutationObserver(() => {
      const now = rs.classList.contains('show');
      if (now && !shown) { if (rs.classList.contains('win')) playOnce('win', VOL.win); else if (rs.classList.contains('lose')) playOnce('lose', VOL.lose); }
      shown = now;
    }).observe(rs, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---- Martillo: dos golpes que se alternan al azar sin repetir, y el final ---- */
  let lastCling = 0;
  /* ---- Botón de silencio (esquina del menú, junto a la insignia de sesión) ---- */
  const MUTE_KEY = 'rop_muted';
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}
  if (menu) {
    const st = document.createElement('style');
    st.textContent = '#ropSound{position:absolute;top:10px;right:12px;z-index:61;width:32px;height:32px;display:flex;align-items:center;justify-content:center;padding:0;border:1px solid rgba(169,133,80,.55);border-radius:50%;background:rgba(14,10,7,.62);color:#f1dfba;cursor:pointer;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}#ropSound:hover{background:rgba(60,42,20,.8)}#ropSound:focus-visible{outline:2px solid #f1dfba}#ropSound svg{width:17px;height:17px;display:block}#ropBadge{right:52px!important}#forgeNav.leaving~#ropSound,body:has(#forgeNav.leaving) #ropSound{opacity:0;pointer-events:none}';
    document.head.appendChild(st);
    const b = document.createElement('button'); b.type = 'button'; b.id = 'ropSound';
    const ico = m => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/>' + (m ? '<path d="m16 9 5 6M21 9l-5 6"/>' : '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>') + '</svg>';
    const paint = () => { b.innerHTML = ico(muted); b.title = muted ? 'Activar sonido' : 'Silenciar sonido'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(muted)); };
    b.onclick = () => { window.GameSound.mute(!muted); try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {} paint(); };
    paint(); menu.appendChild(b);
  }

  window.GameSound = {
    hammer(kind) {
      if (kind === 'final') return playOnce('final', VOL.final);
      lastCling = lastCling === 1 ? 2 : lastCling === 2 ? 1 : (Math.random() < .5 ? 1 : 2);
      if (Math.random() < .35) lastCling = lastCling === 1 ? 2 : 1;
      playOnce('cling' + lastCling, VOL.cling);
    },
    mute(m) { muted = !!m; if (muted) { stopLoop(); } else if (menu && menu.classList.contains('show')) startLoop(); },
    isMuted: () => muted,
    _dbg: dbg
  };
})();
