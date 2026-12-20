/* La Forja de los Anillos — sonido del juego (script clásico, independiente de Supabase).
   Interfaz estable: window.GameSound = { hammer(kind), mute(bool), isMuted() }
   El resto se engancha solo observando el HTML (menú visible, clic en la forja, popup de resultado). */
(function () {
  'use strict';
  const BASE = 'https://raw.githubusercontent.com/theringsofpower/theringsofpower.github.io/0f109caf0407353d1b03b6eb26ee9b8483b6474c/sounds/';
  const B2 = 'https://raw.githubusercontent.com/theringsofpower/theringsofpower.github.io/b7eb9333548292a248c483b06da69ce951b3d7b0/sounds/';
  const B3 = 'https://raw.githubusercontent.com/theringsofpower/theringsofpower.github.io/81a26595540bd4fe55c68aab57d4af7a02debda0/sounds/';
  const url = k => /^https?:/.test(SRC[k]) ? SRC[k] : BASE + SRC[k];
  const SRC = {
    welcome: 'welcome_to_the_game.mp3', forge: 'forge_sound.mp3', play: 'play.mp3', whispers: 'dark_whispers.mp3',
    lose: 'game_over.mp3', win: 'you_Are_the_winner.mp3',
    cling1: 'hammer_cling_1.mp3', cling2: 'hammer_cling_2.mp3', final: 'oh_hammer.mp3',
    attack1: B2 + 'attack_1.mp3', attack2: B2 + 'attack_2.mp3', attack3: B2 + 'attack_3.mp3', heal: B2 + 'heal.mp3',
    button: 'https://raw.githubusercontent.com/theringsofpower/theringsofpower.github.io/acd7f0a5fb8d63a2b879ac2327e4147268492dd9/sounds/button_on.mp3',
    click: B3 + 'click_card.mp3', swipe: B3 + 'swipe%20card.mp3', magic: B3 + 'effect_magic.mp3'
  };
  const VOL = { welcome: .8, forge: .35, play: .8, whispers: .6, lose: .8, win: .8, cling: .3, final: .3, attack1: .5, attack2: .6, attack3: .7, heal: .5, click: .5, swipe: .35, magic: .5, button: .5 };

  let muted = false;
  const pool = {};
  const get = k => pool[k] || (pool[k] = Object.assign(new Audio(url(k)), { preload: 'auto' }));

  /* Sonidos precargados y decodificados en memoria (WebAudio): suenan al instante, sin esperar descarga.
     Si algo falla se usa el reproductor normal (<audio>) como respaldo. */
  const dbg = { buf: 0, el: 0 };
  let ctx = null; const bufs = {};
  try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); } catch (e) {}
  if (ctx) Object.keys(SRC).forEach(k => {
    fetch(url(k)).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(b => { bufs[k] = b; }).catch(() => {});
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

  /* ---- Bienvenida: una vez cada vez que se abre la página (no al volver al menú dentro de la misma visita) ---- */
  let welcomed = false;
  function welcomeToday() { if (welcomed) return; welcomed = true; playOnce('welcome', VOL.welcome); }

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

  /* ---- Combate y cartas: el juego avisa desde fx() y play() ([SOUND-HOOK 3] y [SOUND-HOOK 4]) ---- */
  let dmgMax = 0, dmgT = 0, healT = 0, lastSwipe = 0;
  function onFx(txt, cls) {
    txt = String(txt);
    if (cls === 'dmg') {
      const n = parseInt(txt.replace(/\D/g, ''), 10) || 1; dmgMax = Math.max(dmgMax, n);
      if (!dmgT) dmgT = setTimeout(() => { const n2 = dmgMax; dmgMax = 0; dmgT = 0; playOnce(n2 >= 5 ? 'attack3' : n2 >= 3 ? 'attack2' : 'attack1', n2 >= 5 ? VOL.attack3 : n2 >= 3 ? VOL.attack2 : VOL.attack1); }, 70);
    } else if (cls === 'buf' && /^\+\d+$/.test(txt)) {          // "+N" a secas = curación (las mejoras salen como +A/+V)
      if (!healT) healT = setTimeout(() => { healT = 0; playOnce('heal', VOL.heal); }, 40);
    }
  }
  function onCard(side, tipo) {
    if (side === 'p') playOnce('click', VOL.click);
    if (tipo === 'Hechizo' || tipo === 'Mejora') setTimeout(() => playOnce('magic', VOL.magic), side === 'p' ? 120 : 0);
  }
  /* Pasar el cursor de una carta de la mano a otra */
  const hand = document.getElementById('gH');
  if (hand) hand.addEventListener('mouseover', e => {
    const c = e.target.closest && e.target.closest('.gu'); if (!c || !hand.contains(c)) return;
    const from = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.gu') : null;
    if (from === c) return;
    const now = Date.now(); if (now - lastSwipe < 90) return; lastSwipe = now;
    playOnce('swipe', VOL.swipe);
  });

  /* Botón TERMINAR TURNO (y el "Sí" del aviso de turno sin jugadas) */
  [['gEnd', true], ['epYes', false]].forEach(([id, chk]) => {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', () => { if (chk && b.disabled) return; playOnce('button', VOL.button); }, true);
  });

  window.GameSound = {
    fx: onFx, card: onCard,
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
