/* ---------- Aviso: los mazos ahora son de 30 cartas ----------
   Punto rojo en «Mis mazos» y, al entrar, un cartel que solo ven las cuentas creadas antes del cambio. Al pulsar OK queda anotado en la cuenta
   ('x:mazos30', como la Senda y las gestas) y no vuelve a salir en ningún dispositivo. */
const Aviso30 = (() => {
  const CAMBIO = Date.parse('2026-12-28T01:50:00+01:00');
  const B = () => window.GameBridge, pide = () => !!(B() && B().online && B().alta && Date.parse(B().alta) < CAMBIO && !Progreso.lee('mazos30'));
  const dlg = document.createElement('dialog'); dlg.className = 'pergamino'; dlg.id = 'aviso30'; dlg.setAttribute('aria-labelledby', 'av30t'); document.body.appendChild(dlg);
  const punto = () => ['forgeCartas', 'forgeDecks'].forEach(id => $(id).classList.toggle('con-aviso', pide()));
  const abre = () => {
    if (!pide() || dlg.open) return;
    dlg.innerHTML = `<div class="pgTexto"><h2 id="av30t">Los mazos ahora son de 30 cartas</h2><p>Los mazos iniciales ya están actualizados.</p><p>Si has creado mazos tuyos, pulsa «Actualizar» en cada uno y añade las cartas que le faltan. El botón «Completar mazo» puede hacerlo por ti.</p><p>Hasta que lo hagas, se completarán solos en cada partida.</p></div><button type="button" class="pgX">OK</button>`;
    dlg.querySelector('.pgX').onclick = () => { Progreso.pon('mazos30', '1'); saveGame(); dlg.close(); punto(); };
    dlg.showModal();
  };
  dlg.addEventListener('cancel', e => e.preventDefault());   // solo se cierra con OK
  $('forgeDecks').addEventListener('click', () => setTimeout(abre, 900));
  return {punto, abre, pide};
})();
