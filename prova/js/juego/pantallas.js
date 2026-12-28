/* ---------- Pantallas ---------- */
const $ = id => document.getElementById(id);
const WING_SIDE = {chars:'left',decks:'left',deckPick:'left',builder:'left',perfil:'left',cartas:'left',coll:'left',yunque:'left',modos:'right',senda:'right',expedicion:'right',gestas:'right',shop:'right'};
let forgeReturnRunning = false;
function returnToForge(){
  if(forgeReturnRunning) return;
  const active = [...document.querySelectorAll('.screen')].find(el => el.classList.contains('show') && WING_SIDE[el.id]);
  if(!active){ show('menu'); return; }
  forgeReturnRunning = true; snd('slide');   // sonido de la losa deslizándose (ida y vuelta)
  const side = WING_SIDE[active.id];
  active.classList.remove('wing-enter-left','wing-enter-right');
  active.classList.add(side === 'left' ? 'wing-leave-left' : 'wing-leave-right');
  document.body.classList.add('wing-return');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finish = () => {
    active.classList.remove('wing-leave-left','wing-leave-right');
    document.body.classList.remove('wing-return');
    show('menu');
    const menu = $('menu');
    menu.classList.add(side === 'left' ? 'returning-from-left' : 'returning-from-right');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      menu.classList.remove('returning-from-left','returning-from-right');
      forgeReturnRunning = false;
    }));
  };
  setTimeout(finish, reduced ? 0 : 600);
}
const show = id => {
  const antes = document.querySelector('.screen.show'), suave = !!(WING_SIDE[id] && antes && antes.id !== id && (WING_SIDE[antes.id] || antes.id === 'game'));   // la losa solo corre entre la forja y las salas; de una sala a otra (o al volver de un combate) hay un fundido
  const wasWing = document.body.classList.contains('wing-mode');
  if(id === 'menu'){ const fv = document.getElementById('forgeViewport'); if(fv) fv.classList.add('ready'); }
  if(id === 'menu' && typeof resetForgeMenu === 'function') resetForgeMenu();
  const side = WING_SIDE[id] || '';
  if (side && !wasWing && !suave) snd('slide');
  document.body.classList.toggle('wing-mode', !!side);
  document.body.classList.toggle('wing-left', side === 'left');
  document.body.classList.toggle('wing-right', side === 'right');
  document.querySelectorAll('.screen').forEach(el => {
    const active = el.id === id;
    el.classList.toggle('show', active);
    el.classList.toggle('wing-screen', active && !!side);
    el.classList.toggle('modo-entra', !!(active && suave));
    if(active && side && !suave) {
      el.classList.remove('wing-enter-left','wing-enter-right');
      el.classList.add(side === 'left' ? 'wing-enter-left' : 'wing-enter-right');
    } else {
      el.classList.remove('wing-enter-left','wing-enter-right');
    }
  });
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
  {id:'extrano', n:'El Extraño', img:EXTRANO}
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
  $('chgrid').innerHTML = HEROES.map(h => `<button type="button" class="chopt${h.id === heroId ? ' sel' : ''}" data-h="${h.id}" aria-pressed="${h.id === heroId}" aria-label="${esc(h.n)}${h.id === heroId ? ', personaje seleccionado' : ', seleccionar personaje'}"><span class="hero-picked">✓ SELECCIONADO</span><img src="${h.img}" alt="Retrato de ${esc(h.n)}"><span class="hero-name">${esc(h.n)}</span><small class="hero-pw">${esc(PODERES[h.id].n)}</small><small class="hero-ef">${esc(PODERES[h.id].d)}</small></button>`).join('');
}
const usaHeroe = id => { heroId = id; try { localStorage.setItem('heroe', heroId); } catch (e) {} renderChar(); renderChars(); };
$('chgrid').onclick = e => {
  const b = e.target.closest('.chopt'); if (!b) return;
  usaHeroe(b.dataset.h);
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
