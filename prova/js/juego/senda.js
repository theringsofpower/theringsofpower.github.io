/* ---------- La Senda de los Anillos (campaña) ----------
   Ocho duelos con regla propia. Se juegan con tu mazo y tu personaje, siempre con poderes de líder.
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
    regla:'Sauron empieza con 28 de VIDA y un Orco de Mordor 2/2. IA difícil. Premio: una carta Legendaria.', prep:g => g.e.board.push(ficha(ORCO, 2, 2)), legendaria:true}
];
const PTS_ESTRELLA = 50;
const estrellas = id => +Progreso.lee('senda' + id) || 0;                     // máscara de bits: 1 vencer · 2 vida · 4 turnos
const nEst = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
const abierto = i => i === 0 || (estrellas(SENDA[i - 1].id) & 1) > 0;
const totalEst = () => SENDA.reduce((n, c) => n + nEst(estrellas(c.id)), 0);
const imgReto = c => c.img ? PFP + c.img + '.webp' : ({sauron:SAURON, durin:DURIN, pharazon:PHARAZON, galadriel:GALADRIEL})[c.riv];
let capSel = 0;

function renderSenda(){
  const P = SENDA.map((_, i) => [6.5 + i * 12.43, i % 2 ? 66 : 34]);
  const trazo = pts => pts.map(([x, y], i) => i ? `C${(P[i-1][0] + x) / 2} ${P[i-1][1]} ${(P[i-1][0] + x) / 2} ${y} ${x} ${y}` : `M${x} ${y}`).join(' '), d = trazo(P);
  const hechos = SENDA.filter(c => estrellas(c.id) & 1).length;
  $('sendaTot').textContent = `★ ${totalEst()} / ${SENDA.length * 3}`;
  $('sendaMapa').innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="s0" d="${d}"/>${hechos ? `<path class="s1" d="${trazo(P.slice(0, hechos + 1))}"/>` : ''}</svg>` + SENDA.map((c, i) => {
    const m = estrellas(c.id), ab = abierto(i);
    return `<button type="button" class="hito${ab ? '' : ' cerrado'}${i === capSel ? ' sel' : ''}${ab && !(m & 1) ? ' sig' : ''}" style="left:${P[i][0]}%;top:${P[i][1]}%" data-c="${i}" aria-label="Capítulo ${c.id}: ${esc(c.n)}"><img draggable="false" src="${imgReto(c)}" alt=""><b>${c.id}</b><span class="est">${[1, 2, 4].map(b => `<i class="${m & b ? 'on' : ''}">★</i>`).join('')}</span></button>`;
  }).join('');
  const c = SENDA[capSel], m = estrellas(c.id), ab = abierto(capSel);
  $('sendaFicha').innerHTML = `<div class="sf-img" style="background-image:url('${IMG_DIR}fondos/${c.fondo}.webp')"><img draggable="false" src="${imgReto(c)}" alt=""><span>${esc(c.quien)}</span></div>
    <div class="sf-txt"><small>Capítulo ${c.id}</small><h3>${esc(c.n)}</h3><p>${esc(c.txt)}</p><p class="regla"><b>Regla especial</b> <span>${esc(c.regla)}</span></p>
    <ul>${[[1, 'Vence al rival'], [2, 'Acaba con 10 de VIDA o más'], [4, `Vence en ${c.turnos} turnos tuyos o menos`]].map(([b, t]) => `<li class="${m & b ? 'on' : ''}"><i>★</i> <span>${t}</span></li>`).join('')}</ul>
    <div class="sf-pie"><span>${m & 1 ? 'Superado' : `Premio: ${c.pts} 🪙`} · ${PTS_ESTRELLA} 🪙 por estrella nueva</span><button type="button" id="sendaIr"${ab ? '' : ' disabled'}>${ab ? (m & 1 ? 'Repetir duelo' : 'Combatir') : 'Supera el capítulo anterior'}</button></div></div>`;
}
function abrirSenda(i){ reto = null; const s = SENDA.findIndex((c, j) => abierto(j) && !(estrellas(c.id) & 1)); capSel = i !== undefined ? i : s < 0 ? SENDA.length - 1 : s; renderSenda(); show('senda'); window.scrollTo(0, 0); }
function jugarReto(i){ capSel = i; reto = SENDA[i]; selectedOpponent = reto.riv; show('game'); newGame(reto.riv); }
$('sendaMapa').onclick = e => { const b = e.target.closest('[data-c]'); if (b){ capSel = +b.dataset.c; renderSenda(); snd('click'); } };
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
