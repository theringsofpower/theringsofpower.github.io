/* La Forja de los Anillos — aviso de pantalla horizontal (script clásico).
   En móviles/tabletas con la pantalla en vertical se tapa el juego con un aviso: solo se juega en horizontal.
   En ordenador (ratón) nunca aparece. */
(function () {
  'use strict';
  const st = document.createElement('style');
  st.textContent = '#ropRotate{position:fixed;inset:0;z-index:2147483000;display:none;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:24px;text-align:center;background:radial-gradient(circle at 50% 40%,#2a1d10,#0b0806 70%);color:#f1dfba;font-family:Georgia,serif}'
    + '#ropRotate.on{display:flex}#ropRotate svg{width:96px;height:96px;animation:ropTurn 2.6s ease-in-out infinite}'
    + '#ropRotate h2{margin:0;font-weight:normal;font-size:24px;letter-spacing:.03em}#ropRotate p{margin:0;max-width:300px;font-size:16px;line-height:1.45;color:#c8b99c}'
    + '@keyframes ropTurn{0%,18%{transform:rotate(0)}55%,82%{transform:rotate(-90deg)}100%{transform:rotate(0)}}'
    + '@media (prefers-reduced-motion:reduce){#ropRotate svg{animation:none}}';
  document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'ropRotate'; ov.setAttribute('role', 'alert');
  ov.innerHTML = '<svg viewBox="0 0 64 64" fill="none" stroke="#e5c783" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="19" y="6" width="26" height="46" rx="4"/><path d="M29 46h6"/><path d="M52 24c4 3 6 7 6 11M52 24l-1 5M52 24l5 0" stroke-width="2.4"/></svg>'
    + '<h2>Gira tu teléfono</h2><p>La Forja de los Anillos solo se juega en horizontal. Pon el teléfono tumbado para continuar.</p>';
  document.body.appendChild(ov);
  /* El aviso solo se pone en las pantallas de PARTIDA (elegir rival y tablero), que necesitan pantalla horizontal.
     El menú de la forja, tienda, álbum, mazos, etc. se pueden usar con el móvil en vertical. */
  const mq = matchMedia('(orientation: portrait) and (max-width: 700px), (orientation: portrait) and (pointer: coarse) and (max-width: 1100px)');
  const needsLandscape = () => ['game', 'opponentPick'].some(id => { const e = document.getElementById(id); return e && e.classList.contains('show'); });
  const upd = () => ov.classList.toggle('on', mq.matches && needsLandscape());
  (mq.addEventListener ? mq.addEventListener('change', upd) : mq.addListener(upd));
  window.addEventListener('resize', upd); window.addEventListener('orientationchange', upd);
  ['game', 'opponentPick'].forEach(id => { const e = document.getElementById(id); if (e) new MutationObserver(upd).observe(e, { attributes: true, attributeFilter: ['class'] }); });
  upd();
  /* Si el navegador lo permite (Android, tras un toque), se intenta fijar la pantalla en horizontal */
  try { if (screen.orientation && screen.orientation.lock) window.addEventListener('pointerdown', () => { screen.orientation.lock('landscape').catch(() => {}); }, { once: true, capture: true }); } catch (e) {}
})();
