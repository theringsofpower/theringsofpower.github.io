/* La Forja de los Anillos — códigos regalo (script clásico).
   Los códigos NO aparecen en claro: se guardan como huella SHA-256 con sal. Esto evita que se lean a simple vista en el código,
   pero NO es seguridad real: todo el juego corre en el navegador del jugador. */
(function () {
  'use strict';
  const SALT = 'forja-regalo-v1:';
  const REWARDS = {
    '4f521d1a8518def337538beed7a3fcd15dad382cb1ba9df85cee3564c919836b': { t: 'coins', n: 2000 },
    'f76e249373b4aabbc54d1439047610555fdba5c0538ac4499ca5487eaac38f78': { t: 'coins', n: 2000 },
    'c9155de2b91a8462e10ec41e367f79cfc54ab745e202c9d464d714b316c35302': { t: 'coins', n: 2000 },
    '7d0158fd4e14a002a8bef3e3d35e5b9757d89971f6e48cb40cfefab141b02191': { t: 'coins', n: 5000 },
    '94a19ba9240aa5bad43fa4b427f460c1dc8f07fa467a47e2dd673145e496fd05': { t: 'max' },
    '45f01cf891ade72de9cc364bfdecaedca659dabba1f1fd0cdeb40051c71468aa': { t: 'all' },
    '2cfe2be8a3e52cf92bd7cff129b61ddf44fcce0c693b3a2f590a91ebabaf921e': { t: 'coins', n: 6000 },
    '19060ef8a8455ea807986591a776abb9f3d533b6679cfa97f750709b901b2a76': { t: 'admin', n: 1000 }
  };

  /* SHA-256 en JavaScript puro (no depende de HTTPS ni de crypto.subtle) */
  function sha256(str) {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const b = Array.from(unescape(encodeURIComponent(str)), c => c.charCodeAt(0));
    const l = b.length * 8; b.push(0x80); while (b.length % 64 !== 56) b.push(0);
    for (let i = 7; i >= 0; i--) b.push(i >= 4 ? 0 : (l >>> (i * 8)) & 255);
    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const rr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < b.length; o += 64) {
      const w = new Array(64);
      for (let i = 0; i < 16; i++) w[i] = (b[o+i*4] << 24) | (b[o+i*4+1] << 16) | (b[o+i*4+2] << 8) | b[o+i*4+3];
      for (let i = 16; i < 64; i++) { const s0 = rr(w[i-15],7) ^ rr(w[i-15],18) ^ (w[i-15] >>> 3), s1 = rr(w[i-2],17) ^ rr(w[i-2],19) ^ (w[i-2] >>> 10); w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0; }
      let [a, b2, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rr(e,6) ^ rr(e,11) ^ rr(e,25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rr(a,2) ^ rr(a,13) ^ rr(a,22)) + ((a & b2) ^ (a & c) ^ (b2 & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b2; b2 = a; a = (t1 + t2) | 0;
      }
      H = [H[0]+a|0, H[1]+b2|0, H[2]+c|0, H[3]+d|0, H[4]+e|0, H[5]+f|0, H[6]+g|0, H[7]+h|0];
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  const hashOf = code => sha256(SALT + String(code).trim().toLowerCase());

  /* Aplica el premio al guardado actual (SAVE global del juego) y lo guarda */
  function redeem(code) {
    const h = hashOf(code), r = REWARDS[h];
    if (!r || r.t === 'admin' && !esAdmin()) return { ok: false, msg: 'Inválido' };   // 'admin': solo la cuenta del creador, y las veces que quiera
    const siempre = r.t === 'all' || r.t === 'admin';
    SAVE.codes = Array.isArray(SAVE.codes) ? SAVE.codes : [];
    if (!siempre && SAVE.codes.includes(h)) return { ok: false, msg: 'Código ya canjeado' };
    let msg;
    if (r.t === 'coins' || r.t === 'admin') { SAVE.pts += r.n; msg = '¡Canjeado! +' + r.n.toLocaleString('es-ES') + ' créditos'; }
    else if (r.t === 'all') { /* admin: todas las cartas al máximo; se puede canjear siempre */
      CARDS.forEach(c => { const max = maxCopiesFor(c.id); if ((SAVE.inv[c.id] || 0) < max) SAVE.inv[c.id] = max; });
      msg = '¡Canjeado! Todas las cartas al máximo.';
    }
    else if (r.t === 'max') {
      let n = 0;
      CARDS.forEach(c => { if ((c.bando === O || c.bando === D) && !c.pase) { const max = maxCopiesFor(c.id); if ((SAVE.inv[c.id] || 0) < max) { SAVE.inv[c.id] = max; n++; } } });
      msg = '¡Canjeado! Sobres de Oscuridad y Enanos desbloqueados: tienes el máximo de cada carta.';
    }
    if (!siempre) SAVE.codes.push(h);
    try { updateBal(); } catch (e) {}
    try { saveGame(); } catch (e) {}
    return { ok: true, msg };
  }

  /* ---- Ventana emergente ---- */
  const st = document.createElement('style');
  st.textContent = '#ropCodesBtn{all:unset;cursor:pointer;font:12.5px Georgia,serif;color:#f1dfba;border:1px solid rgba(201,162,92,.6);border-radius:999px;padding:4px 12px;background:rgba(15,11,7,.6)}#ropProfile #ropCodesBtn{font-size:12.5px}#ropCodesBtn:hover{background:rgba(70,50,25,.8)}#ropCodesBtn:focus-visible{outline:2px solid #f1dfba}'
    + '#ropCodesOv{position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;background:rgba(5,3,2,.72)}#ropCodesOv[hidden]{display:none}#ropCodesBox{width:min(92vw,380px);padding:20px 22px;border:1px solid rgba(201,162,92,.75);border-radius:16px;background:linear-gradient(#2a1f14,#15100b);color:#f1dfba;font:16px Georgia,serif;box-shadow:0 18px 50px rgba(0,0,0,.7)}#ropCodesBox h3{margin:0 0 12px;font-weight:normal;font-size:22px;text-align:center}#ropCodesBox input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid rgba(169,133,80,.7);background:#0e0a07;color:#f1dfba;font:17px Georgia,serif;text-align:center;letter-spacing:.06em}#ropCodesBox input:focus{outline:2px solid #e5c783}#ropCodesMsg{min-height:22px;margin:10px 0 0;text-align:center;font-size:15px}#ropCodesMsg.bad{color:#ff9a8f}#ropCodesMsg.good{color:#9fe0a1}#ropCodesBox .rc-actions{display:flex;gap:10px;justify-content:center;margin-top:12px}#ropCodesBox button{all:unset;cursor:pointer;padding:7px 18px;border-radius:999px;border:1px solid rgba(201,162,92,.6);font:15px Georgia,serif;color:#f1dfba;background:rgba(40,29,17,.9)}#ropCodesBox button.rc-go{background:linear-gradient(#8a6a34,#5a4220)}#ropCodesBox button:hover{filter:brightness(1.15)}';
  document.head.appendChild(st);

  const ov = document.createElement('div'); ov.id = 'ropCodesOv'; ov.hidden = true;
  ov.innerHTML = '<form id="ropCodesBox" autocomplete="off" role="dialog" aria-modal="true" aria-labelledby="ropCodesT"><h3 id="ropCodesT">Códigos Regalo</h3><input id="ropCodesIn" type="text" maxlength="40" placeholder="Escribe tu código" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Código regalo"><p id="ropCodesMsg" role="status"></p><div class="rc-actions"><button type="submit" class="rc-go">Canjear</button><button type="button" id="ropCodesX">Cerrar</button></div></form>';
  document.body.appendChild(ov);
  const input = ov.querySelector('#ropCodesIn'), msg = ov.querySelector('#ropCodesMsg');
  const close = () => { ov.hidden = true; };
  ov.querySelector('#ropCodesX').onclick = close;
  ov.addEventListener('pointerdown', e => { if (e.target === ov) close(); });
  document.addEventListener('keydown', e => { if (!ov.hidden && e.key === 'Escape') close(); });
  ov.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const v = input.value.trim(); if (!v) return;
    const r = redeem(v);
    msg.textContent = r.msg; msg.className = r.ok ? 'good' : 'bad';
    input.value = ''; input.focus();
  };
  function open() { msg.textContent = ''; msg.className = ''; input.value = ''; ov.hidden = false; setTimeout(() => input.focus(), 30); }

  /* Botón en la pantalla PERSONAJE: dentro de la barra de tu cuenta si has iniciado sesión; suelto abajo si juegas en modo prueba */
  function ropTools(chars){
    var t = document.getElementById('ropTools');
    if (!t) {
      var st = document.getElementById('ropToolsCss');
      if (!st) { st = document.createElement('style'); st.id = 'ropToolsCss'; st.textContent = '#ropTools{position:relative;z-index:5;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 12px;margin:-10px auto -8px;max-width:100%}'; document.head.appendChild(st); }
      t = document.createElement('div'); t.id = 'ropTools';
      var h2 = chars.querySelector('h2');
      chars.insertBefore(t, h2 ? h2.nextSibling : chars.firstChild);
    }
    return t;
  }
  function addButton() {
    const chars = document.getElementById('chars'); if (!chars || document.getElementById('ropCodesBtn')) return;
    const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'ropCodesBtn'; btn.textContent = 'Códigos Regalo'; btn.onclick = open;
    ropTools(chars).appendChild(btn);
  }
  if (document.readyState === 'complete') addButton(); else window.addEventListener('load', addButton);
  window.GameCodes = { redeem };
})();
