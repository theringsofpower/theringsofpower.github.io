/* La Forja de los Anillos — sonido del juego (script clásico, independiente de Supabase).
   Interfaz estable: window.GameSound = { hammer(kind), mute(bool), isMuted() }
   El resto se engancha solo observando el HTML (menú visible, clic en la forja, popup de resultado). */
(function () {
  'use strict';
  const BASE = 'sounds/';
        const CANCIONES = [   // música de fondo: una al azar al entrar a jugar; para añadir otra basta con otra línea
    { n: 'Galad e-Valinor', url: BASE + 'Galad%20e-Valinor.mp3' },
    { n: 'The Shadow of Barad-dûr', url: BASE + 'the_shadow_of_barad_dur.mp3' },
    { n: 'Crafting of Eregion', url: BASE + 'crafting_of_eregion.mp3' },
    { n: 'The Dorian Waltz', url: BASE + 'the_dorian_waltz.mp3' },
    { n: 'Eregion Dawn', url: BASE + 'eregion_dawn.mp3' },
    { n: 'Through the Darkness', url: BASE + 'through_the_darkness.mp3' },
    { n: 'Suilad na Galad', url: BASE + 'suilad_na_galad.mp3' }
  ];
    const url = k => SRC[k].startsWith(BASE) ? SRC[k] : BASE + SRC[k];
  const SRC = {
    welcome: 'welcome_to_the_game.mp3', forge: 'forge_sound.mp3', play: 'play.mp3', whispers: 'dark_whispers.mp3',
    lose: 'game_over.mp3', win: 'you_Are_the_winner.mp3',
    cling1: 'hammer_cling_1.mp3', cling2: 'hammer_cling_2.mp3', final: 'oh_hammer.mp3',
    attack1: BASE + 'attack_1.mp3', attack2: BASE + 'attack_2.mp3', attack3: BASE + 'attack_3.mp3', heal: BASE + 'heal.mp3',
    button: BASE + 'button_on.mp3',
    click: BASE + 'click_card.mp3', swipe: BASE + 'swipe%20card.mp3', magic: BASE + 'effect_magic.mp3',
    waveCast: BASE + 'great_Wave_loop.mp3', waveHit: BASE + 'grat_wave_hit.mp3', sell: BASE + 'sell_duplicate_cards.mp3', buy: BASE + 'buy_with_coins.mp3',
    shield: BASE + 'hit_shield.mp3', legend: BASE + 'legendary_Card_entrance.mp3', summon: BASE + 'fantasy_summon_spell.mp3', leader: BASE + 'hit_on_leader.mp3',
    death: BASE + 'death_unit.mp3', flip: BASE + 'carp_flip_whoosh.mp3', legendReveal: BASE + 'legendary_card_reveal.mp3', packOpen: BASE + 'opening_trading_card.mp3',
    slide: BASE + 'losa.mp3', verja: BASE + 'verja.mp3'
  };
  const VOL = { welcome: .6, forge: .35, play: .7, whispers: .6, lose: .8, win: .8, cling: .3, final: .3, attack1: .35, attack2: .3, attack3: .38, heal: .5, click: .5, swipe: .35, magic: .5, button: .5, music: .3, waveCast: .7, waveHit: .8, sell: .5, buy: .5, shield: .5, legend: .6, summon: .5, leader: .6, death: .5, flip: .4, legendReveal: .6, packOpen: .6, slide: .8, verja: .8 };

  let muted = false;
  const lv = { music: .13, fx: 1 };   // niveles que elige el jugador (0-1)
  try { const o = JSON.parse(localStorage.getItem('rop_vol3') || '{}'); if (o.music >= 0 && o.music <= 1) lv.music = o.music; if (o.fx >= 0 && o.fx <= 1) lv.fx = o.fx; } catch (e) {}
  const pool = {};
  const get = k => pool[k] || (pool[k] = Object.assign(new Audio(url(k)), { preload: 'auto' }));

  /* Sonidos precargados y decodificados en memoria (WebAudio): suenan al instante, sin esperar descarga.
     Si algo falla se usa el reproductor normal (<audio>) como respaldo. */
  const dbg = { buf: 0, el: 0 };
  let ctx = null; const bufs = {};
  try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC({ latencyHint: 'interactive' }); } catch (e) {}
  /* Los efectos se traen de uno en uno y sin competir con las imágenes: primero los del menú, luego los de la partida.
     La música (4 MB) NO se decodifica en memoria: ocuparía más de 80 MB de RAM. Se reproduce en streaming con <audio>. */
  const ORDEN = ['verja', 'forge', 'welcome', 'slide', 'play', 'whispers', 'click', 'swipe', 'button', 'attack1', 'attack2', 'attack3'];
  let cargando = false;
  const inicio = {};   // segundos de silencio con los que empieza cada archivo: se saltan, para que el golpe suene al momento
  /* Prepara un sonido que se repite: el final se funde con el principio dentro del propio bucle, así no se nota la costura */
  function sinCostura(b, f) {
    const sr = b.sampleRate, n = Math.floor(Math.min(f, b.duration / 3) * sr), L = b.length - n, o = ctx.createBuffer(b.numberOfChannels, L, sr);
    for (let c = 0; c < b.numberOfChannels; c++) {
      const x = b.getChannelData(c), y = o.getChannelData(c); y.set(x.subarray(0, L));
      for (let i = 0; i < n; i++) { const t = i / n * Math.PI / 2; y[i] = x[i] * Math.sin(t) + x[L + i] * Math.cos(t); }
    }
    return o;
  }
  const silencio = b => { const x = b.getChannelData(0), m = Math.min(x.length, b.sampleRate * .7); let i = 0; while (i < m && Math.abs(x[i]) < .012) i++; return i >= m ? 0 : Math.max(0, i / b.sampleRate - .004); };
  const cargas = {};
  const carga = k => cargas[k] || (cargas[k] = (async () => {
    try { const r = await fetch(url(k)); if (!r.ok) throw 0; const b = await r.arrayBuffer(), d = await new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)); if (k === 'forge' || k === 'waveCast') bufs[k] = sinCostura(d, k === 'forge' ? 3 : 1.5); else { inicio[k] = silencio(d); bufs[k] = d; } } catch (e) { delete cargas[k]; }
  })());
  async function cargarSonidos() {
    if (!ctx || cargando) return; cargando = true;
    const cola = [...ORDEN, ...Object.keys(SRC).filter(k => !ORDEN.includes(k))];
    await Promise.all([0, 1, 2].map(async () => { while (cola.length) await carga(cola.shift()); }));
    if (!muted && lv.music > 0) bajaMusica(cur);
  }
  if (document.readyState === 'complete') setTimeout(cargarSonidos, 1500); else window.addEventListener('load', () => setTimeout(cargarSonidos, 1500));
  const ready = k => !!(ctx && bufs[k] && ctx.state === 'running');

  /* Los navegadores no dejan sonar nada hasta el primer toque del jugador: lo pendiente espera a ese momento */
  let unlocked = false; const waiting = [];
  const unlock = () => { if (unlocked) return; unlocked = true; cargarSonidos(); const run = () => waiting.splice(0).forEach(f => f()); if (ctx && ctx.state !== 'running') { let d = false; const once = () => { if (!d) { d = true; run(); } }; ctx.resume().then(once, once); setTimeout(once, 200); } else run(); };
  ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'keydown', 'touchstart', 'touchend'].forEach(e => window.addEventListener(e, unlock, { capture: true, passive: true }));
  const whenAllowed = f => { if (unlocked) f(); else waiting.push(f); };

  /* Un efecto suena AHORA o no suena: si el audio está dormido o el archivo aún no ha llegado, se espera un instante como mucho.
     Así nunca se acumulan sonidos atrasados. `espera` = retraso a propósito, en ms (lo lleva el reloj del audio, no el de la página). */
  const LARGOS = { welcome: 1, win: 1, lose: 1, play: 1 };   // estos sí pueden llegar un poco tarde
  const voces = new Set(), MAX_VOCES = 9, ultima = {};
  function playOnce(k, vol, onOk, espera, tono) {
    if (muted) return;
    vol = vol * lv.fx; if (vol <= 0) return;
    const t0 = performance.now(), tope = k === 'welcome' ? Infinity : LARGOS[k] ? 6000 : 220;
    const go = () => {
      const tarde = performance.now() - t0; if (muted || document.hidden || tarde > tope) return;
      if (ctx) {
        if (!bufs[k]) { carga(k).then(() => { if (bufs[k]) go(); }); return; }
        if (ctx.state !== 'running') { ctx.resume().then(() => { if (ctx.state === 'running') go(); }, () => {}); return; }
        if (t0 - (ultima[k] || -1e9) < 45) return; ultima[k] = t0;   // el mismo sonido dos veces a la vez solo suma ruido
        try {
          if (voces.size >= MAX_VOCES) { const v = voces.values().next().value; voces.delete(v); try { v.stop(); } catch (e) {} }
          const sr = ctx.createBufferSource(), g = ctx.createGain(); sr.buffer = bufs[k]; if (tono) sr.playbackRate.value = tono; g.gain.value = vol; sr.connect(g); g.connect(ctx.destination);
          voces.add(sr); sr.onended = () => { voces.delete(sr); g.disconnect(); };
          sr.start(ctx.currentTime + Math.max(0, (espera || 0) - tarde) / 1000, inicio[k] || 0); dbg.buf++; onOk && onOk();
        } catch (e) {}
        return;
      }
      try { dbg.el++; const a = new Audio(get(k).src); a.volume = Math.min(1, vol); const p = a.play(); if (p && p.then) p.then(() => onOk && onOk()).catch(() => {}); } catch (e) {}
    };
    if (ctx && ctx.state === 'running') go(); else whenAllowed(go);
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
        if (loopNode) { loopNode.g.gain.cancelScheduledValues(t); loopNode.g.gain.setValueAtTime(loopNode.g.gain.value, t); loopNode.g.gain.linearRampToValueAtTime(VOL.forge * lv.fx, t + .5); return; }
        const sr = ctx.createBufferSource(), g = ctx.createGain(); sr.buffer = bufs.forge; sr.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(VOL.forge * lv.fx, t + .9);
        sr.connect(g); g.connect(ctx.destination); sr.start(); loopNode = { sr, g }; dbg.buf++; return;
      }
      const a = get('forge'); a.loop = true;
      if (!a.paused) { fade(a, VOL.forge * lv.fx, 500); return; }
      a.volume = 0;
      const p = a.play();
      const ok = () => fade(a, VOL.forge * lv.fx, 900);
      if (p && p.then) p.then(ok).catch(() => { unlocked = false; waiting.push(startLoop); }); else ok();
    });
  }
  function stopLoop() {
    loopWanted = false;
    if (loopNode) { const n = loopNode, t = ctx.currentTime; loopNode = null; n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(n.g.gain.value, t); n.g.gain.linearRampToValueAtTime(0, t + 1.8); try { n.sr.stop(t + 1.85); } catch (e) {} return; }
    const a = pool.forge; if (!a || a.paused) return;
    fade(a, 0, 1800, () => { if (!loopWanted) a.pause(); });
  }

  /* ---- Bienvenida: una vez cada vez que se abre la página (no al volver al menú dentro de la misma visita) ---- */
  let welcomed = false;
  function welcomeToday() { if (welcomed) return; welcomed = true; playOnce('welcome', VOL.welcome); }

  /* ---- Menú visible / oculto ---- */
  const menu = document.getElementById('menu');
  /* El fuego de la forja suena en el menú y en sus salas (personaje, mazos, colección, sobres); solo se apaga al ir a JUGAR */
  const forgeEls = ['menu', 'chars', 'decks', 'builder', 'coll', 'shop', 'senda', 'cartas', 'perfil', 'modos', 'expedicion', 'gestas', 'yunque'].map(id => document.getElementById(id)).filter(Boolean);
  const inForge = () => forgeEls.some(el => el.classList.contains('show'));
  if (menu) {
    let on = inForge(), menuOn = menu.classList.contains('show');
    const sync = () => {
      const now = inForge(), m = menu.classList.contains('show');
      if (m && !menuOn) welcomeToday();
      menuOn = m;
      if (now === on) return; on = now;
      if (now) startLoop(); else stopLoop();
    };
    forgeEls.forEach(el => new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ['class'] }));
    if (on) { startLoop(); if (menuOn) welcomeToday(); }
  }

  /* ---- JUGAR: clic en la forja -> transición ---- */
  let lastPlay = 0;
  const transition = () => {
    if (Date.now() - lastPlay < 1500) return; lastPlay = Date.now();
    playOnce('play', VOL.play); playOnce('whispers', VOL.whispers, null, 400);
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
  let menuBtn = null;
  if (menu) {
    const st = document.createElement('style');
    st.textContent = '#ropSound{position:absolute;top:10px;right:12px;z-index:61;width:32px;height:32px;display:flex;align-items:center;justify-content:center;padding:0;border:1px solid rgba(169,133,80,.55);border-radius:50%;background:rgba(14,10,7,.62);color:#f1dfba;cursor:pointer;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}#ropSound:hover{background:rgba(60,42,20,.8)}#ropSound:focus-visible{outline:2px solid #f1dfba}#ropSound svg{width:17px;height:17px;display:block}#ropBadge{right:52px!important}#forgeNav.leaving~#ropSound,body:has(#forgeNav.leaving) #ropSound{opacity:0;pointer-events:none}';
    document.head.appendChild(st);
    const b = document.createElement('button'); b.type = 'button'; b.id = 'ropSound';
    menu.appendChild(b); menuBtn = b;
  }

  /* ---- Combate y cartas: el juego avisa desde fx() y play() ([SOUND-HOOK 3] y [SOUND-HOOK 4]) ---- */
  /* El golpe suena según el daño: más fuerte y más grave cuanto más duele, con un retumbo por debajo a partir de 4 */
  function retumbo(vol, hz, dur, t0) {
    if (!ctx || muted || ctx.state !== 'running' || document.hidden || lv.fx <= 0) return;
    try {
      const t = ctx.currentTime + (t0 || 0), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * .36, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol * lv.fx), t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + .02); o.onended = () => g.disconnect();
    } catch (e) {}
  }
  function golpe(n) {
    const k = n >= 5 ? 'attack3' : n >= 3 ? 'attack2' : 'attack1', m = Math.min(12, n);
    playOnce(k, VOL[k] * (.78 + m * .065), null, 0, 1.12 - m * .025);
    if (n >= 4) retumbo(.12 + m * .035, 125 - m * 4, .22 + m * .03);
  }
  /* El golpe que gana la partida: el aire se contiene (dos latidos) y estalla en el impacto, a los `ms` */
  function remate(ms) { retumbo(.3, 70, .22, ms / 1000 * .22); retumbo(.38, 70, .24, ms / 1000 * .58); retumbo(.7, 120, 1.1, ms / 1000 + .01); }
  let dmgMax = 0, dmgT = 0, healT = 0, lastSwipe = 0;
  function onFx(txt, cls, leader) {
    txt = String(txt);
    if (cls === 'dmg') {
      if (leader) once('leader', 120);
      const n = parseInt(txt.replace(/\D/g, ''), 10) || 1; dmgMax = Math.max(dmgMax, n);
      if (!dmgT) dmgT = setTimeout(() => { const n2 = dmgMax; dmgMax = 0; dmgT = 0; golpe(n2); }, 70);
    } else if (cls === 'buf' && /^\+\d+$/.test(txt)) {          // "+N" a secas = curación (las mejoras salen como +A/+V)
      if (!healT) healT = setTimeout(() => { healT = 0; playOnce('heal', VOL.heal); }, 40);
    }
  }
  /* Sonidos sueltos con antirrebote (varias muertes/golpes a la vez suenan una sola vez) */
  const lastAt = {};
  function once(k, delay) { const now = Date.now(); if (now - (lastAt[k] || 0) < 180) return; lastAt[k] = now; playOnce(k, VOL[k], null, delay || 0); }
  function onCard(side, tipo, rareza) {
    if (rareza === 'Legendaria' && tipo !== 'Cataclismo') once('legend', 200);
    if (side === 'p') playOnce('click', VOL.click);
    if (tipo === 'Hechizo' || tipo === 'Mejora') playOnce('magic', VOL.magic, null, side === 'p' ? 120 : 0);
  }
  /* Bucle de La Gran Ola: suena mientras dura la cuenta atrás y se apaga (fundido) cuando llega la ola */
  let waveNode = null, waveEl = null, waveWanted = false;
  function waveLoop(on) {
    on = !!on && !muted;
    if (on === waveWanted && (on === !!(waveNode || (waveEl && !waveEl.paused)) || !on)) return;
    waveWanted = on;
    if (on) {
      whenAllowed(() => {
        if (!waveWanted || muted || waveNode || (waveEl && !waveEl.paused)) return;
        const v = VOL.waveCast * lv.fx;
        if (ready('waveCast')) { const t = ctx.currentTime, sr = ctx.createBufferSource(), g = ctx.createGain(); sr.buffer = bufs.waveCast; sr.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .6); sr.connect(g); g.connect(ctx.destination); sr.start(); waveNode = { sr, g }; return; }
        try { waveEl = waveEl || Object.assign(new Audio(url('waveCast')), { loop: true }); waveEl.volume = Math.min(1, v); waveEl.play().catch(() => {}); } catch (e) {}
      });
    } else {
      if (waveNode) { const n = waveNode, t = ctx.currentTime; waveNode = null; n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(n.g.gain.value, t); n.g.gain.linearRampToValueAtTime(0, t + .5); try { n.sr.stop(t + .6); } catch (e) {} }
      if (waveEl && !waveEl.paused) { const a = waveEl; a.pause(); a.currentTime = 0; }
    }
  }

  const gameElW = document.getElementById('game');
  if (gameElW) new MutationObserver(() => { if (!gameElW.classList.contains('show')) waveLoop(false); }).observe(gameElW, { attributes: true, attributeFilter: ['class'] });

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

  /* ---- Música de fondo: desde la elección de rival hasta salir al menú (se baja al terminar la partida para oír la fanfarria) ---- */
  let music = null, musicTimer = 0;
  const musicVol = () => VOL.music * lv.music;
  const pickEl = document.getElementById('opponentPick'), gameEl = document.getElementById('game'), resEl = document.getElementById('result');
  const musicDesired = () => !muted && lv.music > 0 && !!((pickEl && pickEl.classList.contains('show')) || (gameEl && gameEl.classList.contains('show'))) && !(resEl && resEl.classList.contains('show'));
  function fadeMusic(a, to, ms, done) {
    clearInterval(musicTimer); const from = a.volume, t0 = performance.now();
    musicTimer = setInterval(() => { const t = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, from + (to - from) * t)); if (t >= 1) { clearInterval(musicTimer); done && done(); } }, 40);
  }
  /* Lista de canciones. Cada una se descarga entera (4-5 MB) y suena desde ahí: en streaming, algunos móviles se quedaban parados.
     cur = la que toca; puesta = la que está cargada en el reproductor. Al acabar una empieza la siguiente; al salir al menú se sortea otra.
     Además se vigila: si el teléfono la para por su cuenta (una llamada, un aviso, ahorro de batería), se reanuda sola. */
  const ULTIMA = 'rop_cancion', blobs = [], bajando = [], oyeCancion = [];
  let puesta = -1, sonada = false, turno = 0, antesT = -1, quieta = 0;
  const sortea = no => { let i; do i = Math.floor(Math.random() * CANCIONES.length); while (CANCIONES.length > 1 && i === no); return i; };
  let cur = sortea((() => { try { return +(localStorage.getItem(ULTIMA) || -1); } catch (e) { return -1; } })());   // nunca la misma que la última vez
  const elige = i => { cur = i; oyeCancion.forEach(f => f()); };
  const bajaMusica = i => bajando[i] || (bajando[i] = fetch(CANCIONES[i].url).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { blobs[i] = URL.createObjectURL(b.type.startsWith('audio') ? b : new Blob([b], { type: 'audio/mpeg' })); }).catch(() => { blobs[i] = CANCIONES[i].url; }));
  const proxima = () => (cur + 1) % CANCIONES.length;
  function creaMusica() {
    music = new Audio(); music.preload = 'auto';
    music.addEventListener('ended', () => { elige(proxima()); syncMusic(); });
  }
  function pasaCancion() { elige(proxima()); if (musicDesired() && music && !music.paused) fadeMusic(music, 0, 350, () => { music.pause(); syncMusic(); }); else syncMusic(); }
  setInterval(() => {
    if (!music || puesta !== cur || document.hidden || !unlocked || !musicDesired()) { antesT = -1; quieta = 0; return; }
    if (music.duration - music.currentTime < 30) bajaMusica(proxima());   // la siguiente, a punto
    quieta = music.paused || music.currentTime === antesT ? quieta + 1 : 0; antesT = music.currentTime;
    if (quieta < 2) return; quieta = 0;
    if (!music.paused) { const t = music.currentTime; music.src = blobs[puesta]; try { music.currentTime = t; } catch (e) {} }   // atascada: se vuelve a cargar donde iba
    music.volume = Math.min(1, musicVol()); music.play().catch(() => { unlocked = false; });
  }, 2500);
  function startMusic() {
    whenAllowed(() => {
      if (!musicDesired()) return;
      if (!blobs[cur]) { const n = ++turno; bajaMusica(cur).then(() => { if (n === turno) syncMusic(); }); return; }
      if (!music) creaMusica();
      if (puesta !== cur) { clearInterval(musicTimer); music.src = blobs[cur]; puesta = cur; antesT = -1; }
      sonada = true; try { localStorage.setItem(ULTIMA, cur); } catch (e) {}
      if (!music.paused) { fadeMusic(music, Math.min(1, musicVol()), 600); return; }
      music.volume = 0;
      const p = music.play(), ok = () => fadeMusic(music, Math.min(1, musicVol()), 2000);
      if (p && p.then) p.then(ok).catch(e => { if (e && e.name === 'AbortError') return; unlocked = false; waiting.push(syncMusic); }); else ok();
    });
  }
  function stopMusic(keep) {
    if (!keep && sonada) { sonada = false; elige(sortea(cur)); }   // se sale al menú: la próxima partida empieza con otra
    if (music && !music.paused) fadeMusic(music, 0, 900, () => { if (!musicDesired()) music.pause(); });
  }
  const inGame = () => !!((pickEl && pickEl.classList.contains('show')) || (gameEl && gameEl.classList.contains('show')));
  function syncMusic() { if (musicDesired()) startMusic(); else stopMusic(inGame()); }   // en pantalla de partida solo se pausa; al salir al menú se cambia de canción
  [pickEl, gameEl, resEl].forEach(el => { if (el) new MutationObserver(syncMusic).observe(el, { attributes: true, attributeFilter: ['class'] }); });
  syncMusic();

  /* Al cambiar de pestaña o bloquear el móvil, el juego se calla; al volver, sigue donde estaba */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (music && !music.paused) music.pause(); if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }
    else { if (unlocked && ctx) ctx.resume().catch(() => {}); syncMusic(); }
  });
  /* iOS deja el audio «interrumpido» tras una llamada o al cambiar de app: el siguiente toque lo despierta */
  addEventListener('pointerdown', () => { if (unlocked && ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); }, { capture: true, passive: true });

  /* Aplica los niveles elegidos a lo que ya está sonando */
  function applyLevels() {
    if (loopNode) { const t = ctx.currentTime; loopNode.g.gain.cancelScheduledValues(t); loopNode.g.gain.setValueAtTime(loopNode.g.gain.value, t); loopNode.g.gain.linearRampToValueAtTime(VOL.forge * lv.fx, t + .1); }
    else if (pool.forge && !pool.forge.paused) pool.forge.volume = Math.min(1, VOL.forge * lv.fx);
    if (music && !music.paused) { clearInterval(musicTimer); music.volume = Math.min(1, musicVol()); }
    syncMusic();
    try { localStorage.setItem('rop_vol3', JSON.stringify(lv)); } catch (e) {}
  }

  /* ---- Botones de sonido: clic = silenciar/activar; mantener pulsado = niveles de música y efectos ---- */
  const css = document.createElement('style');
  css.textContent = '#ropVol{position:fixed;z-index:100000;width:230px;padding:12px 14px 14px;border:1px solid rgba(201,162,92,.7);border-radius:14px;background:rgba(14,10,7,.96);color:#f1dfba;font:14px Georgia,serif;box-shadow:0 10px 30px rgba(0,0,0,.6)}#ropVol[hidden]{display:none}#ropVol h4{margin:0 0 8px;font-weight:normal;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#c8b99c}#ropVol label{display:block;margin:8px 0 0}#ropVol input[type=range]{width:100%;accent-color:#d9a85a}#ropVol .rv{display:flex;justify-content:space-between}#ropVol small{color:#9c8f77}#ropVol .rv-mute{display:flex;align-items:center;gap:8px;margin:0 0 4px;cursor:pointer}#ropVol .rv-mute input{accent-color:#d9a85a;width:16px;height:16px}#ropVol .rv-emo{margin:12px 0 0}#ropVol .rv-can{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:4px 0 12px}#rvCan{min-width:0;font-size:12.5px;font-style:italic;color:#c8b99c;line-height:1.2}#rvPasa{flex:none;display:flex;align-items:center;gap:5px;padding:6px 10px;border:1px solid rgba(201,162,92,.7);border-radius:999px;background:rgba(90,62,28,.55);color:#f1dfba;font:12.5px Georgia,serif;cursor:pointer}#rvPasa:hover{background:rgba(130,90,40,.7)}#rvPasa svg{width:13px;height:13px}'
    + '#game.show #gameLayer>.bar #ropMusic{width:3.1cqw!important;height:3.1cqw!important;min-width:0!important;padding:0!important;display:flex!important;align-items:center;justify-content:center;border-radius:50%!important;flex:none}#ropMusic svg{width:62%;height:62%}#ropSoundPick{position:fixed;top:12px;right:12px;z-index:70;width:38px;height:38px;display:flex;align-items:center;justify-content:center;padding:0;border:1px solid rgba(169,133,80,.7);border-radius:50%;background:rgba(14,10,7,.7);color:#f1dfba;cursor:pointer}#ropSoundPick:hover{background:rgba(60,42,20,.85)}#ropSoundPick svg{width:20px;height:20px}#game.show #gameLayer>div.bar{flex-direction:row!important;align-items:center!important;gap:.6cqw!important}';
  document.head.appendChild(css);
  const panel = document.createElement('div'); panel.id = 'ropVol'; panel.hidden = true;
  panel.innerHTML = '<h4>Sonido</h4><label class="rv-mute"><input type="checkbox" id="rvMute"> <span>Silenciar todo</span></label><label><span class="rv"><span>Música</span><small id="rvM"></small></span><input type="range" id="rvMusic" min="0" max="100"></label><div class="rv-can"><span id="rvCan" translate="no"></span><button type="button" id="rvPasa"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 5v14l10-7zM16.5 5h2.5v14h-2.5z"/></svg><span>Pasar canción</span></button></div><label><span class="rv"><span>Efectos</span><small id="rvF"></small></span><input type="range" id="rvFx" min="0" max="100"></label><label class="rv-mute rv-emo"><input type="checkbox" id="rvEmo"> <span>Ocultar las frases del rival</span></label>';
  document.body.appendChild(panel);
  const sM = panel.querySelector('#rvMusic'), sF = panel.querySelector('#rvFx');
  const mu = panel.querySelector('#rvMute');
  mu.onchange = () => { window.GameSound.mute(mu.checked); try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (x) {} paintButtons(); };
  const emo = panel.querySelector('#rvEmo'), hayEmo = () => typeof Emotes !== 'undefined';
  emo.onchange = () => { if (hayEmo()) Emotes.calla = emo.checked; };
  const paintPanel = () => { mu.checked = muted; emo.checked = hayEmo() && Emotes.calla; sM.value = Math.round(lv.music * 100); sF.value = Math.round(lv.fx * 100); panel.querySelector('#rvM').textContent = sM.value + '%'; panel.querySelector('#rvF').textContent = sF.value + '%'; };
  const paintCan = () => { panel.querySelector('#rvCan').textContent = CANCIONES[cur].n; }; oyeCancion.push(paintCan); paintCan();
  panel.querySelector('#rvPasa').onclick = pasaCancion;
  sM.oninput = () => { lv.music = sM.value / 100; paintPanel(); applyLevels(); };
  sF.oninput = () => { lv.fx = sF.value / 100; paintPanel(); applyLevels(); };
  const closePanel = () => { panel.hidden = true; };
  document.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && !e.target.closest('.rop-snd')) closePanel(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
  function openPanel(btn) {
    paintPanel(); panel.hidden = false; panel._for = btn;
    const r = btn.getBoundingClientRect(), w = 230;
    panel.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
    panel.style.top = Math.min(innerHeight - panel.offsetHeight - 8, r.bottom + 8) + 'px';
  }
  const icoSpeaker = m => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/>' + (m ? '<path d="m16 9 5 6M21 9l-5 6"/>' : '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>') + '</svg>';
  const icoNote = m => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="17" cy="16" r="3" fill="currentColor"/>' + (m ? '<path d="M3 3l18 18" stroke-width="2.4"/>' : '') + '</svg>';
  const sndButtons = [];
  const paintButtons = () => sndButtons.forEach(({ b, ico }) => { b.innerHTML = ico(muted); b.title = 'Sonido y volumen'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(muted)); });
  function wireSoundButton(b, ico) {
    b.classList.add('rop-snd'); sndButtons.push({ b, ico });
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', e => { e.stopPropagation(); if (!panel.hidden && panel._for === b) closePanel(); else openPanel(b); });
  }
  if (menuBtn) wireSoundButton(menuBtn, icoSpeaker);
  const gameBar = document.querySelector('#gameLayer > .bar');
  if (gameBar) { const gb = document.createElement('button'); gb.type = 'button'; gb.id = 'ropMusic'; gameBar.insertBefore(gb, gameBar.firstChild); wireSoundButton(gb, icoNote); }
  if (pickEl) {
    const pb = document.createElement('button'); pb.type = 'button'; pb.id = 'ropSoundPick'; pickEl.appendChild(pb); wireSoundButton(pb, icoNote);
  }
  paintButtons();

  /* Coger una carta del campo para atacar: mismo "slide" que al cambiar de carta en la mano */
  const myField = document.getElementById('fP');
  if (myField) myField.addEventListener('click', e => { const c = e.target.closest && e.target.closest('.gu.rdy'); if (c && myField.contains(c)) playOnce('swipe', VOL.swipe); }, true);

  window.GameSound = {
    remate,
    fx: onFx, card: onCard, play(k) { if (SRC[k]) once(k, 0); }, waveLoop,
    hammer(kind) {
      if (kind === 'final') return playOnce('final', VOL.final);
      lastCling = lastCling === 1 ? 2 : lastCling === 2 ? 1 : (Math.random() < .5 ? 1 : 2);
      if (Math.random() < .35) lastCling = lastCling === 1 ? 2 : 1;
      playOnce('cling' + lastCling, VOL.cling);
    },
    mute(m) { muted = !!m; if (muted) { stopLoop(); waveLoop(false); } else if (inForge()) startLoop(); syncMusic(); },
    isMuted: () => muted,
    _dbg: dbg, _music: () => !!(music && !music.paused), _can: () => ({ cur, puesta, t: music ? music.currentTime : 0, v: music ? music.volume : 0, music })
  };
})();
