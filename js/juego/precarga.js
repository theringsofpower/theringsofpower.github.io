/* Una imagen grande no se enseña a medias: espera a estar descodificada del todo y aparece de golpe con un fundido corto */
const imgEnteras = new Set();
function enteras(caja){
  caja.querySelectorAll('img').forEach(i => {
    if (imgEnteras.has(i.src) || !i.decode) return;
    i.style.opacity = 0; const ver = () => { imgEnteras.add(i.src); i.style.transition = 'opacity .2s'; i.style.opacity = ''; setTimeout(() => { i.style.transition = ''; }, 250); };
    const tope = setTimeout(ver, 4000); i.decode().catch(() => {}).then(() => { clearTimeout(tope); ver(); });
  });
}
/* ---------- Precarga inteligente ----------
   Adelanta imágenes en segundo plano, de dos en dos y con prioridad baja, en el orden en que el jugador las va a necesitar.
   Con "ahorro de datos" activado en el móvil solo se carga lo que se ve. */
const Precarga = (() => {
  const ahorro = !!(navigator.connection && navigator.connection.saveData);
  const pedidas = new Set();
  let cola = [], activas = 0;
  const enDuelo = () => $('game').classList.contains('show');
  const siguiente = () => {
    while (cola.length && activas < (cola[0].ya ? 3 : enDuelo() ? 0 : cola.length > 60 ? 1 : 2)){
      const {url, id} = cola.shift(), im = new Image();
      activas++; im.decoding = 'async'; im.fetchPriority = 'low';
      const fin = ok => { activas--; if (!ok && id !== undefined) retratoFallido(id); siguiente(); };
      im.onload = () => fin(true); im.onerror = () => fin(false);
      im.src = url;
    }
  };
  const pedir = (lista, urgente) => {
    const nuevas = lista.map(x => ({...(typeof x === 'string' ? {url:x} : x), ya:urgente})).filter(x => {
      if (!x.url) return false;
      if (!pedidas.has(x.url)){ pedidas.add(x.url); return true; }
      if (!urgente) return false;                                  // ya estaba en cola: si ahora corre prisa, se adelanta
      const i = cola.findIndex(y => y.url === x.url); if (i < 0) return false; cola.splice(i, 1); return true;
    });
    cola = urgente ? [...nuevas, ...cola] : [...cola, ...nuevas]; siguiente();
  };
  const retratos = ids => ids.map(id => ({url:IMG.retrato(id), id})), rarezas = Object.keys(RAREZA);
  const F = IMG_DIR + 'fondos/', L = IMG_DIR + 'landing/', T = IMG_DIR + 'paneljugar/';

  /* Con el menú a la vista: marcos, dorsos, tablero, rivales, salas laterales y, por último, todos los retratos */
  const menu = () => {
    if (ahorro) return;
    pedir([...rarezas.map(IMG.marco), ...HEROES.map(h => h.img), ...['uruk', 'adar', 'balrog', 'ola'].map(n => PFP + n + '.webp'), ...['pergamino', 'pergamino_marco'].map(n => IMG_DIR + 'marcos/' + n + '.webp'), ...['../salas/arco', '../salas/mesa', '../salas/pedestal', '../salas/llibre_cos', '../salas/llibre_tapa', '../salas/barra_piedra', '../salas/barra_marco', '../salas/barra_bronce', '../salas/martell_taula', 'modo_senda', 'modo_expedicion', innerHeight <= 520 ? 'mapa_p' : 'mapa_g', 'aro'].map(n => IMG_DIR + 'expedicion/' + n + '.webp'),
      T + 'tablero_imagenes_2.webp', T + 'fondo-tablero.webp', T + 'turno_on.webp', T + 'turno_off.webp', ...rarezas.map(IMG.dorso), IMG_DIR + 'hammer/hammer-feanor_nd.webp', IMG.efecto, ...retratos(activeDeck().cartas.map(([id]) => id))]);
    /* Segunda tanda: más tarde, de una en una y solo mientras no se juega. Primero lo que tienes; con datos móviles o conexión lenta se carga al verlo */
    const red = navigator.connection || {}; if (red.type === 'cellular' || /2g|3g/.test(red.effectiveType || '')) return;
    const mias = CARDS.filter(c => copiesOf(c.id) > 0).map(c => c.id);
    setTimeout(() => pedir([...retratos(mias), IMG.sobre, IMG.sobreOscuro, IMG.sobreEnanos, IMG.sobreNumenor, IMG.sobreNazgul, IMG.sobreHarfoot,
      ...['valinor', 'sauron', 'khazad', 'numenor', 'gundabad', 'harfoots'].map(n => F + 'fondo_' + n + '.webp'), ...['humo_espectro', 'velo_espectro'].map(n => IMG_DIR + 'effects/' + n + '.webp'),
      ...retratos(CARDS.map(c => c.id)), ...retratos(['marinero', 'orco', 'dwarf-token']), IMG.embestida, IMG.marcoCarta({especial:true}), IMG.dorsoCarta({especial:true}), IMG.marcoCarta({bando:TM}), IMG.dorsoCarta({bando:TM}), IMG.marcoCarta({bando:NT}), IMG.dorsoCarta({bando:NT}), ...Object.values(DECK_IMG)]), 9000);
  };
  /* Al empezar un duelo: primero las cartas de los dos mazos */
  const duelo = () => { if (G) pedir([...(tuto ? [PFP + 'uruk.webp'] : []), ...(G.p.pw ? [T + 'poder.webp', T + 'poder_tapa.webp'] : []), ...retratos([...new Set([...G.p.hand, ...G.p.deck, ...G.e.deck, ...G.e.hand].map(c => c.id))]), IMG.efecto, IMG.embestida], true); };

  let g = -1; uiHooks.push(() => { if (g !== gid){ g = gid; duelo(); } });
  const m = $('menu'); let hecho = false;
  const ver = () => { if (!m.classList.contains('show')) return; if (!hecho){ hecho = true; setTimeout(menu, 1500); } else siguiente(); };   // al volver de un duelo sigue donde iba
  const ob = new MutationObserver(ver); ob.observe(m, {attributes:true, attributeFilter:['class']}); ver();
  return {pedir, duelo};
})();
