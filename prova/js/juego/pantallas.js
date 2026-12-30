/* ---------- Pantallas ---------- */
const $ = id => document.getElementById(id);
const WING_SIDE = {chars:'left',decks:'left',deckPick:'left',builder:'left',perfil:'left',cartas:'left',coll:'left',yunque:'left',modos:'right',senda:'right',expedicion:'right',gestas:'right',shop:'right'};
/* La losa: el fondo de la sala y su contenido se deslizan juntos por encima de la forja, que sigue quieta debajo (nunca hay un momento en negro).
   Arranca deprisa, frena y asienta con un golpecito. Dura lo mismo que su sonido. */
for (const x of ['losaI', 'losaD']){ const d = document.createElement('div'); d.id = x; d.setAttribute('aria-hidden', 'true'); document.body.prepend(d); }
const losaLista = () => document.body.classList.add('losas');
addEventListener('load', () => setTimeout(losaLista, 1500));   // se dibujan con calma cuando la forja ya se ve
const LOSA_MS = 620; let losaAnim = [];
function losa(el, side, entra, fin){
  losaAnim.forEach(a => a.cancel()); losaAnim = [];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return fin && fin();
  const s = side === 'left' ? -1 : 1, x = v => ({transform:`translate3d(${v}%,0,0)`});
  const K = entra ? [{...x(100 * s), easing:'cubic-bezier(.3,.32,.2,1)'}, {...x(0), offset:.82, easing:'ease-out'}, {...x(.35 * s), offset:.9, easing:'ease-in'}, x(0)] : [{...x(0), easing:'cubic-bezier(.45,.05,.35,1)'}, x(108 * s)];
  losaAnim = [el, $(side === 'left' ? 'losaI' : 'losaD')].map(n => n.animate(K, {duration:entra ? LOSA_MS : 520, fill:entra ? 'none' : 'forwards'}));
  if (fin) losaAnim[0].onfinish = fin;
}
let forgeReturnRunning = false;
function returnToForge(){
  if(forgeReturnRunning) return;
  const active = [...document.querySelectorAll('.screen')].find(el => el.classList.contains('show') && WING_SIDE[el.id]);
  if(!active){ show('menu'); return; }
  forgeReturnRunning = true; snd('slide');
  resetForgeMenu(); $('menu').classList.add('bajo');
  losa(active, WING_SIDE[active.id], false, () => { show('menu'); losaAnim.forEach(a => a.cancel()); losaAnim = []; forgeReturnRunning = false; });
}
const show = id => {
  const antes = document.querySelector('.screen.show'), side = WING_SIDE[id] || '', suave = !!(side && antes && antes.id !== id && antes.id !== 'menu'), corre = !!(side && antes && antes.id === 'menu');   // la losa solo corre entre la forja y las salas; de una sala a otra (o al volver de un combate) hay un fundido
  if(id === 'menu'){ const fv = document.getElementById('forgeViewport'); if(fv) fv.classList.add('ready'); }
  if(id === 'menu' && !forgeReturnRunning && typeof resetForgeMenu === 'function') resetForgeMenu();
  if (side) losaLista(); if (corre) snd('slide');
  document.body.classList.toggle('wing-mode', !!side);
  document.body.classList.toggle('wing-left', side === 'left');
  document.body.classList.toggle('wing-right', side === 'right');
  document.querySelectorAll('.screen').forEach(el => {
    const active = el.id === id;
    el.classList.toggle('show', active);
    el.classList.toggle('wing-screen', active && !!side);
    el.classList.toggle('modo-entra', !!(active && suave));
  });
  $('menu').classList.toggle('bajo', corre);
  if (corre){ $(id).classList.add('corre'); losa($(id), side, true, () => { $('menu').classList.remove('bajo'); $(id).classList.remove('corre'); }); }
  if (id === 'menu') forgeWake();   // la forja solo se dibuja mientras se ve
};

const PFP = IMG_DIR + 'pfps/pfp_';
const SAURON = PFP + 'sauron_1.webp', DURIN = PFP + 'durin_1.webp', GALADRIEL = PFP + 'galadriel.webp', PHARAZON = PFP + 'pharazon.webp', BRUJO = PFP + 'nazgul.webp', EXTRANO = PFP + 'stranger.webp';
const opponentPortrait = () => selectedOpponent === 'extrano' ? EXTRANO : selectedOpponent === 'brujo' ? BRUJO : selectedOpponent === 'pharazon' ? PHARAZON : selectedOpponent === 'durin' ? DURIN : selectedOpponent === 'galadriel' ? GALADRIEL : SAURON;
const HEROES = [
  {id:'arondir',  n:'Arondir',   img:PFP + 'arondir.webp'},
  {id:'elrond',   n:'Elrond',    img:PFP + 'elrond.webp'},
  {id:'galadriel',n:'Galadriel', img:GALADRIEL},
  {id:'gilgalad', n:'Gil-galad', img:PFP + 'gilgalad.webp'},
  {id:'sauron', n:'Sauron', img:SAURON},
  {id:'durin', n:'Durin', img:DURIN},
  {id:'pharazon', n:'Ar-Pharazôn', img:PHARAZON},
  {id:'brujo', n:'Nazganol', img:BRUJO},
  {id:'extrano', n:'El Extraño', img:EXTRANO},
  {id:'mago', n:'El Mago Oscuro', img:PFP + 'mago.webp'},
  {id:'halbrand', n:'Halbrand', img:PFP + 'halbrand.webp'},
  {id:'annatar', n:'Annatar', img:PFP + 'annatar.webp'}
];
let heroId = 'galadriel';
const miLider = () => typeof reto !== 'undefined' && reto && reto.heroe && $('game').classList.contains('show') ? reto.heroe : heroId;   // la Expedición tiene su propio personaje, sin cambiar el tuyo
try { const h = localStorage.getItem('heroe'); if (HEROES.some(x => x.id === h)) heroId = h; } catch (e) {}
const hero = () => HEROES.find(x => x.id === miLider());
function renderChar(){
  $('btnChar').innerHTML = `<img src="${hero().img}" alt=""><span>Personaje: ${esc(hero().n)}</span>`;
}
function renderChars(){
  const selected = hero();
  const P = PODERES[selected.id];
  $('heroSelectionStatus').innerHTML = `<img src="${selected.img}" alt=""><div><small>PERSONAJE ACTUAL</small><strong>${esc(selected.n)}</strong><p class="chPw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P.ico}</svg><span><b>${esc(P.n)}</b> <em>${esc(P.d)}</em></span></p></div>`;
  $('chgrid').innerHTML = HEROES.map(h => `<button type="button" class="chopt${h.id === heroId ? ' sel' : ''}${Personajes.libre(h.id) ? '' : ' cerr'}" data-h="${h.id}" aria-pressed="${h.id === heroId}" aria-label="${esc(h.n)}${h.id === heroId ? ', personaje seleccionado' : ', seleccionar personaje'}"><span class="hero-picked">✓ SELECCIONADO</span><img src="${h.img}" alt="Retrato de ${esc(h.n)}"><span class="hero-name">${esc(h.n)}</span><small class="hero-pw">${esc(PODERES[h.id].n)}</small><small class="hero-ef">${esc(PODERES[h.id].d)}</small>${Personajes.libre(h.id) ? '' : `${Personajes.candado}<small class="pjPie">${Personajes.pie(h.id)}</small>`}</button>`).join('');
}
const usaHeroe = id => { if (!Personajes.libre(id)) return; heroId = id; try { localStorage.setItem('heroe', heroId); } catch (e) {} if (Progreso.lee('her') !== id){ Progreso.pon('her', id); saveGame(); } renderChar(); renderChars(); };
$('chgrid').onclick = e => {
  const b = e.target.closest('.chopt'); if (!b) return;
  if (!Personajes.libre(b.dataset.h)){ snd('click'); return Personajes.abre(b.dataset.h); }
  usaHeroe(b.dataset.h); snd('click');
};
$('btnChar').onclick = () => { renderChars(); show('chars'); };
$('btnBack4').onclick = returnToForge;
renderChar();

$('btnPlay').onclick = () => show('opponentPick');
$('btnOpponentBack').onclick = returnToForge;
$('opponentPick').onclick = e => { const b = e.target.closest('[data-opponent]'); if (!b) return; reto = null; selectedOpponent = b.dataset.opponent; show('game'); newGame(selectedOpponent); };
$('btnColl').onclick = () => { show('coll'); render(); };
$('btnBack').onclick = returnToForge;
$('btnBack2').onclick = returnToForge;
$('btnDecks').onclick = () => { show('decks'); renderDecks(); };
