/* ---------- Pantalla completa en el móvil: esconder la barra del navegador ----------
   · Android: un botón pone el juego a pantalla completa (y en horizontal). Quien lo usa una vez ya entra así las siguientes, al primer toque.
   · iPhone: Safari no deja hacerlo a las webs; se explica cómo añadir el juego a la pantalla de inicio, que lo abre sin barra.
   Abierto desde el icono de inicio no hace falta nada y el botón no sale. */
const Completa = (() => {
  const raiz = document.documentElement, K = 'rop_completa', puede = !!(document.fullscreenEnabled && raiz.requestFullscreen);
  const app = ['fullscreen', 'standalone'].some(m => matchMedia(`(display-mode:${m})`).matches && !document.fullscreenElement) || navigator.standalone === true;
  const guarda = v => { try { v ? localStorage.setItem(K, '1') : localStorage.removeItem(K); } catch (e) {} };
  const entra = () => raiz.requestFullscreen({navigationUI:'hide'}).then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} });
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'fullDlg'; dlg.setAttribute('aria-label', 'Jugar sin la barra del navegador');
  dlg.innerHTML = '<h2>Jugar sin la barra del navegador</h2><ol><li>Pulsa <b>Compartir</b>, el cuadrado con la flecha hacia arriba.</li><li>Elige <b>Añadir a pantalla de inicio</b>.</li><li>Abre el juego desde ese icono nuevo.</li></ol><p>Si no ves «Compartir», pon el teléfono en vertical un momento o abre el menú del navegador.</p><div class="fd-btns"><button type="button">Entendido</button></div>';
  document.body.appendChild(dlg); dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('button')) dlg.close(); });
  const alterna = () => {
    if (!puede) return dlg.showModal();
    if (document.fullscreenElement){ guarda(false); return document.exitFullscreen().catch(() => {}); }
    entra().then(() => guarda(true)).catch(() => {});
  };
  if (!app && matchMedia('(pointer:coarse)').matches){
    const b = document.createElement('button'); b.type = 'button'; b.id = 'btnFull'; b.setAttribute('aria-label', 'Pantalla completa');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg><span>Pantalla completa</span>';
    b.onclick = e => { e.stopPropagation(); alterna(); }; document.body.appendChild(b);
    const pinta = () => raiz.classList.toggle('en-full', !!document.fullscreenElement); document.addEventListener('fullscreenchange', pinta);
    let quiere = false; try { quiere = localStorage.getItem(K) === '1'; } catch (e) {}
    if (puede && quiere) addEventListener('click', e => { if (!document.fullscreenElement && !e.target.closest('#btnFull')) entra().catch(() => {}); }, {once:true, capture:true});
  }
  return {alterna, puede, app};
})();
