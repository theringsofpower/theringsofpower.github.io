/* ---------- La Senda de los Anillos (campaña) ----------
   Dos sendas de ocho duelos, cada uno con su regla; la segunda se abre al terminar la primera. Se juegan con tu mazo y tu personaje, siempre con poderes de líder.
   Tres estrellas por capítulo: vencer · acabar con 10 de vida o más · vencer dentro del límite de turnos. */
let reto = null;
const SENDA = [
  {id:1, n:'La torre caída', riv:'sauron', quien:'Hueste uruk', img:'uruk', pw:'uruk', fondo:'fondo_arondir', hp:15, turnos:7, pts:150,
    txt:'Los túneles llegan ya bajo las aldeas del sur. Alguien cava en la oscuridad, y la vieja torre élfica ha dejado de responder.',
    regla:'El rival empieza con 15 de VIDA.', mazo:[[14,4],[15,4],[16,4],[17,3],[18,3],[19,4],[20,3]]},
  {id:2, n:'Las puertas de Khazad-dûm', riv:'durin', quien:'Durin IV', pw:'durin', fondo:'fondo_khazad', hp:12, turnos:8, pts:150,
    txt:'Los enanos no abren a cualquiera. Quien quiera su alianza tendrá que demostrar antes que sabe golpear la piedra.',
    regla:'El rival empieza con 12 de VIDA y un Enano Guardián en el campo.', mazo:[[27,2],[30,2],[31,4],[32,2],[33,4],[34,3],[35,4],[38,4]], prep:g => g.e.board.push(ficha(byId(30), 1, 5))},
  {id:3, n:'El padre de los orcos', riv:'sauron', quien:'Adar', img:'adar', pw:'adar', fondo:'fondo_valle', turnos:8, pts:200,
    txt:'No pelea por un trono, sino por un hogar sin sol para sus hijos. Y sus hijos no dejan de llegar.',
    regla:'Cada 3 turnos del rival acude un Orco de Mordor 2/2 con Guardia a su lado.',
    turno:(g, k) => { if (k === 'e' && g.nE % 3 === 0 && g.e.board.length < MAXB){ g.e.board.push(ficha(ORCO_ADAR, 2, 2)); lg('Adar llama a los suyos: acude un Orco de Mordor 2/2 con Guardia'); snd('summon'); } }},
  {id:4, n:'Velas en el horizonte', riv:'pharazon', quien:'Ar-Pharazôn', pw:'pharazon', fondo:'fondo_numenor', turnos:8, pts:200, dif:true,
    txt:'La flota más grande que vieron los hombres zarpa hacia el este. Nadie en la orilla sabe si viene a salvar o a conquistar.',
    regla:'El Puerto de Armenelos del rival está activo toda la partida: sus barcos cuestan 1 menos. IA difícil.', prep:g => g.e.lugares.push({...byId(48), n:99})},
  {id:5, n:'Fuego bajo la montaña', riv:'sauron', quien:'Balrog', img:'balrog', pw:'balrog', fondo:'fondo_khazad', turnos:8, pts:250, dif:true,
    txt:'Cavaron demasiado hondo buscando mithril. Algo que dormía desde los Días Antiguos ha abierto los ojos.',
    regla:'Desde el 4.º turno del rival, al empezar cada uno de sus turnos el fuego hace 1 de daño a tus unidades. IA difícil.',
    turno:(g, k) => { if (k === 'e' && g.nE >= 4 && g.p.board.length){ g.p.board.forEach(u => { u.dmg += 1; fx(u, '-1', 'dmg'); }); lg('El fuego del Balrog abrasa tus unidades: 1 de daño a cada una'); } }},
  {id:6, n:'El asedio de Eregion', riv:'sauron', quien:'Sauron', pw:'sauron', fondo:'fondo_sauron', hp:26, turnos:6, pts:250, dif:true,
    txt:'El herrero comprende tarde quién sostenía el fuelle. Fuera, las catapultas ya apuntan a los muros.',
    regla:'Batalla abierta: los dos líderes empiezan con 4 de maná y Sauron tiene 26 de VIDA. IA difícil.', prep:g => { g.p.max = 3; g.e.max = 3; }},
  {id:7, n:'La isla que se hunde', riv:'pharazon', quien:'Ar-Pharazôn', img:'ola', pw:'pharazon', fondo:'fondo_numenor', turnos:9, pts:300, dif:true,
    txt:'El mar se ha retirado de la bahía y los pájaros no cantan. Lo que viene no distingue entre fieles y hombres del rey.',
    regla:'La Gran Ola ya está en camino: en 6 turnos del rival arrasará el campo entero. IA difícil.', prep:g => g.e.olas.push({n:6})},
  {id:8, n:'El Señor de los Anillos', riv:'sauron', quien:'Sauron', pw:'sauron', fondo:'fondo_sauron', hp:28, turnos:8, pts:500, dif:true,
    txt:'Todos los caminos llevaban aquí. Un anillo para gobernarlos, y solo tu mazo entre él y la Tierra Media.',
    regla:'Sauron empieza con 28 de VIDA y un Orco de Mordor 2/2. IA difícil. Premio: una carta Legendaria.', prep:g => g.e.board.push(ficha(ORCO, 2, 2)), legendaria:true},

  /* ---- Segunda senda: se abre al vencer el capítulo 8 ---- */
  {id:9, n:'El centinela del bosque', riv:'galadriel', quien:'Arondir', img:'arondir', pw:'arondir', fondo:'fondo_arboles', hp:22, turnos:7, pts:250, dif:true,
    txt:'La guerra ha terminado, dicen. Pero en la linde del bosque alguien sigue de guardia, y no distingue a los amigos de los que solo lo parecen.',
    regla:'El rival empieza con 22 de VIDA. Al empezar cada turno del rival, una flecha hace 1 de daño a tu unidad con más ATQ. IA difícil.',
    turno:(g, k) => { const t = k === 'e' && visibles(g.p).sort((a, b) => curAtk(b, g.p) - curAtk(a, g.p))[0]; if (t){ t.dmg += 1; fx(t, '-1', 'dmg'); lg(`Una flecha de Arondir alcanza a ${t.c.nombre}: 1 de daño`); } }},
  {id:10, n:'Huellas en la hierba', riv:'extrano', quien:'El Extraño', img:'stranger', pw:'extrano', fondo:'fondo_harfoots', hp:23, turnos:7, pts:250, dif:true,
    txt:'La caravana ha pasado por aquí: ceniza tibia, una manzana mordida. Y la sensación de que la hierba te está mirando.',
    regla:'El rival empieza con 23 de VIDA. La Caravana acompaña al rival toda la partida: sus unidades entran con Escondida. IA difícil.', prep:g => g.e.lugares.push({...byId(107), n:99})},
  {id:11, n:'La casa del sanador', riv:'galadriel', quien:'Elrond', img:'elrond', pw:'elrond', fondo:'fondo_valinor', hp:25, turnos:8, pts:300, dif:true,
    txt:'En el valle escondido ninguna herida es para siempre. Vencer a quien puede curarlo todo exige algo más que fuerza.',
    regla:'El rival empieza con 25 de VIDA. Al empezar cada turno del rival, sus unidades se curan del todo. IA difícil.',
    turno:(g, k) => { if (k === 'e' && g.e.board.filter(u => curaU(u, 99)).length) lg('Elrond sana a los suyos: sus unidades se curan del todo'); }},
  {id:12, n:'La lanza y la estrella', riv:'galadriel', quien:'Gil-galad', img:'gilgalad', pw:'gilgalad', fondo:'fondo_valinor', hp:29, turnos:7, pts:300, dif:true,
    txt:'El último Rey Supremo de los Noldor no pide rendición ni la ofrece. Solo pregunta, lanza en mano, si has venido preparado.',
    regla:'El rival empieza con 29 de VIDA. Duelo de reyes: los dos líderes roban 1 carta más en cada turno. IA difícil.',
    turno:(g, k) => { if (g[k].deck.length) drawC(g[k]); }},
  {id:13, n:'Los Nueve cabalgan', riv:'brujo', quien:'Nazganol', img:'nazgul', pw:'brujo', fondo:'fondo_gundabad', hp:27, turnos:8, pts:350, dif:true,
    txt:'Cascos en el camino, y ningún aliento en el frío. Matarlos una vez no basta: en Gundabad siempre queda otra silla vacía.',
    regla:'El rival empieza con 27 de VIDA. La Fortaleza de Gundabad del rival está activa toda la partida: cada turno recupera a su último Nazgûl caído. IA difícil.', prep:g => g.e.lugares.push({...byId(79), n:99})},
  {id:14, n:'El rey que no quiso morir', riv:'pharazon', quien:'Ar-Pharazôn', pw:'pharazon', fondo:'fondo_numenor', hp:32, turnos:10, pts:350, dif:true,
    txt:'Le prometieron que quien pisara las Tierras Imperecederas viviría para siempre. Aún no sabe qué clase de promesa era.',
    regla:'El rival empieza con 32 de VIDA. La primera vez que el rival empiece un turno con menos de 10 de VIDA, recupera 15. IA difícil.',
    turno:(g, k) => { if (k === 'e' && !g.renace && g.e.hp > 0 && g.e.hp < 10){ g.renace = true; g.e.hp += 15; fx('e', '+15', 'buf'); lg('Ar-Pharazôn se niega a morir: recupera 15 de VIDA'); snd('heal'); } }},
  {id:15, n:'Llama y sombra', riv:'sauron', quien:'Balrog', img:'balrog', pw:'balrog', fondo:'fondo_khazad', hp:22, turnos:7, pts:400, dif:true,
    txt:'Esta vez no duerme. Las columnas arden una tras otra y el suelo tiembla con cada paso. Cuanto más tardes, peor será.',
    regla:'El rival empieza con 22 de VIDA. Desde el 3.er turno del rival, al empezar cada uno de sus turnos el fuego da +1 ATQ a todas sus unidades. IA difícil.',
    turno:(g, k) => { if (k === 'e' && g.nE >= 3 && g.e.board.length){ g.e.board.forEach(u => { u.atk++; fx(u, '+1 ATQ', 'buf'); }); lg('El fuego del Balrog crece: sus unidades ganan +1 ATQ'); } }},
  {id:16, n:'La Última Alianza', riv:'sauron', quien:'Sauron', pw:'sauron', fondo:'fondo_sauron', hp:40, turnos:7, pts:800, dif:true,
    txt:'Elfos y hombres marchan juntos por última vez. En la ladera de la montaña de fuego espera el que forjó el Anillo, y no espera solo.',
    regla:'Los dos líderes empiezan con 4 de maná, Sauron tiene 40 de VIDA y cada 3 turnos del rival acude un Caballero Nazgûl. IA difícil. Premio: una carta Legendaria.', prep:g => { g.p.max = 3; g.e.max = 3; },
    turno:(g, k) => { if (k === 'e' && g.nE % 3 === 0 && g.e.board.length < MAXB){ const c = byId(62); g.e.board.push(ficha(c, +c.atk, +c.vid)); lg('Sauron llama a los Nueve: acude un Caballero Nazgûl'); snd('summon'); } }, legendaria:true}
];
const PTS_ESTRELLA = 50;
const estrellas = id => +Progreso.lee('senda' + id) || 0;                     // máscara de bits: 1 vencer · 2 vida · 4 turnos
const nEst = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
const abierto = i => i === 0 || (estrellas(SENDA[i - 1].id) & 1) > 0;
const FILA = 8, filas = () => Math.ceil(SENDA.length / FILA), filaDe = i => Math.floor(i / FILA), estFila = f => SENDA.slice(f * FILA, f * FILA + FILA).reduce((n, c) => n + nEst(estrellas(c.id)), 0);
const totalEst = () => SENDA.reduce((n, c) => n + nEst(estrellas(c.id)), 0);
const imgReto = c => c.img ? PFP + c.img + '.webp' : ({sauron:SAURON, durin:DURIN, pharazon:PHARAZON, galadriel:GALADRIEL})[c.riv];
let capSel = 0;

function renderSenda(){
  const trazo = pts => pts.map(([x, y], i) => i ? `C${(P[i-1][0] + x) / 2} ${P[i-1][1]} ${(P[i-1][0] + x) / 2} ${y} ${x} ${y}` : `M${x} ${y}`).join(' ');
  const P = Array.from({length:FILA}, (_, i) => [6.5 + i * 12.43, i % 2 ? 62 : 38]), d = trazo(P), act = filaDe(capSel);
  $('sendaTot').textContent = `★ ${totalEst()} / ${SENDA.length * 3}`;
  $('sendaMapa').innerHTML = Array.from({length:filas()}, (_, f) => {
    const L = SENDA.slice(f * FILA, f * FILA + FILA), hechos = L.filter(c => estrellas(c.id) & 1).length;
    return `<div class="fila${f === act ? ' act' : ''}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="s0" d="${d}"/>${hechos ? `<path class="s1" d="${trazo(P.slice(0, hechos + 1))}"/>` : ''}</svg>` + L.map((c, j) => {
      const i = f * FILA + j, m = estrellas(c.id), ab = abierto(i);
      return `<button type="button" class="hito${ab ? '' : ' cerrado'}${i === capSel ? ' sel' : ''}${ab && !(m & 1) ? ' sig' : ''}" style="left:${P[j][0]}%;top:${P[j][1]}%" data-c="${i}" aria-label="Capítulo ${c.id}: ${esc(c.n)}"><img draggable="false" src="${imgReto(c)}" alt=""><b>${c.id}</b><span class="est">${[1, 2, 4].map(b => `<i class="${m & b ? 'on' : ''}">★</i>`).join('')}</span></button>`;
    }).join('') + '</div>';
  }).join('') + `<button type="button" class="sendaOtra" data-fila="${act ? 0 : 1}" aria-label="${act ? 'Primera senda' : 'Segunda senda'}">${act ? '▲ I' : '▼ II'}</button>`;   // en el móvil se ve una senda cada vez
  const c = SENDA[capSel], m = estrellas(c.id), ab = abierto(capSel);
  $('sendaFicha').innerHTML = `<div class="sf-img" style="background-image:url('${IMG_DIR}fondos/${c.fondo}.webp')"><img draggable="false" src="${imgReto(c)}" alt=""><span>${esc(c.quien)}</span></div>
    <div class="sf-txt"><small>Capítulo ${c.id}</small><h3>${esc(c.n)}</h3><p>${esc(c.txt)}</p><p class="regla"><b>Regla especial</b> <span>${esc(c.regla)}</span></p>
    <ul>${[[1, 'Vence al rival'], [2, 'Acaba con 10 de VIDA o más'], [4, `Vence en ${c.turnos} turnos tuyos o menos`]].map(([b, t]) => `<li class="${m & b ? 'on' : ''}"><i>★</i> <span>${t}</span></li>`).join('')}</ul>
    <div class="sf-pie"><span>${m & 1 ? 'Superado' : `Premio: ${c.pts} 🪙`} · ${PTS_ESTRELLA} 🪙 por estrella nueva</span><button type="button" id="sendaIr"${ab ? '' : ' disabled'}>${ab ? (m & 1 ? 'Repetir duelo' : 'Combatir') : 'Supera el capítulo anterior'}</button></div></div>`;
}
function abrirSenda(i){ reto = null; const s = SENDA.findIndex((c, j) => abierto(j) && !(estrellas(c.id) & 1)); capSel = i !== undefined ? i : s < 0 ? SENDA.length - 1 : s; renderSenda(); show('senda'); window.scrollTo(0, 0); }
function jugarReto(i){ capSel = i; reto = SENDA[i]; selectedOpponent = reto.riv; show('game'); newGame(reto.riv); }
$('sendaMapa').onclick = e => { const o = e.target.closest('[data-fila]'); if (o){ const f = +o.dataset.fila, s = SENDA.findIndex((c, i) => filaDe(i) === f && abierto(i) && !(estrellas(c.id) & 1)); capSel = s < 0 ? f * FILA : s; renderSenda(); return snd('click'); } const b = e.target.closest('[data-c]'); if (b){ capSel = +b.dataset.c; renderSenda(); snd('click'); } };
$('sendaFicha').onclick = e => { if (e.target.closest('#sendaIr') && abierto(capSel)) jugarReto(capSel); };
$('sendaBack').onclick = returnToForge;
$('forgeSenda').onclick = () => abrirSenda();

oyentes.push((t, x) => {
  if (!reto){ if (t === 'prepara') $('mullReto').textContent = ''; return; }
  const c = reto;
  if (t === 'prepara'){
    G.nP = G.nE = 0; G.dif = !!c.dif; G.p.pw = heroId; if (c.pw) G.e.pw = c.pw;
    if (c.hp) G.e.hp = c.hp;
    G.e.n = c.quien + ' (IA)'; G.rivalImg = imgReto(c);
    if (c.mazo) G.e.deck = rnd(c.mazo.flatMap(([id, q]) => Array(q).fill(byId(id))));
    if (c.prep) c.prep(G);
    $('mullReto').textContent = c.regla;
    lg(`La Senda · Capítulo ${c.id}: ${c.n}`); lg(c.regla);
  } else if (t === 'turno'){ x.k === 'p' ? G.nP++ : G.nE++; if (c.turno) c.turno(G, x.k); }
  else if (t === 'fin'){
    if (x.r !== 'p') return;
    const antes = estrellas(c.id), m = antes | 1 | (G.p.hp >= 10 ? 2 : 0) | (G.nP <= c.turnos ? 4 : 0), extra = (antes & 1 ? 0 : c.pts) + (nEst(m) - nEst(antes)) * PTS_ESTRELLA;
    if (m !== antes) Progreso.pon('senda' + c.id, m);
    SAVE.pts += extra; G.gain += extra; G.estrellas = m;
    if (c.legendaria && !(antes & 1)){   // la que menos tengas, sin pasar del máximo de copias
      const L = CARDS.filter(y => y.rareza === 'Legendaria' && (SAVE.inv[y.id] || 0) < maxCopiesFor(y.id)).sort((a, b) => (SAVE.inv[a.id] || 0) - (SAVE.inv[b.id] || 0));
      if (L.length){ const mn = SAVE.inv[L[0].id] || 0, y = rnd(L.filter(z => (SAVE.inv[z.id] || 0) === mn))[0]; SAVE.inv[y.id] = mn + 1; G.premio = y; setTimeout(() => { showPlayed(y); snd('legendReveal'); }, 900); }
    }
    saveGame(); updateBal(); suceso('senda', {c, m});
  }
});
/* Botón de vuelta en la ventana de resultado */
(() => {
  const b = document.createElement('button'); b.type = 'button'; b.id = 'rSenda'; $('rAgain').after(b);
  b.onclick = () => { gid++; ow('reset'); $('result').className = ''; abrirSenda(); };
  uiHooks.push(() => { b.hidden = !reto; $('rShop').hidden = !!reto; if (reto) b.textContent = G.over === 'p' && reto.id < SENDA.length ? 'Siguiente capítulo' : 'Volver a la Senda'; });
})();
