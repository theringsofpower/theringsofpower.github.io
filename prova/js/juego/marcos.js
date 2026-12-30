/* ---------- Portadas de mazo: marco + foto ----------
   Cada mazo puede llevar una portada ya hecha o una combinación propia. En la cuenta: Progreso 'mars' = marcos conseguidos en el pase
   y 'marM' = mazo~marco.foto,… (sin entrada = la portada de su facción).
   Marco nuevo: img/creamazo/marcos/<id>.webp y una línea en MARCOS (con 1 al final si hay que ganarlo). Foto nueva: img/creamazo/fotos/<id>.webp y su id en FOTOS. */
const Marcos = (() => {
  const HECHAS = ['elfos', 'fuerzas_oscuras', 'enanos', 'numenor', 'nueve', 'harfoots', 'mixto'];
  const FOTOS = [...HECHAS, 'elfos2', 'sauron', 'adar', 'enanos2', 'numenor2', 'nagol', 'gandalf', 'reyes', 'mixto2', 'mago', 'halbrand', 'annatar'], DE_PJ = ['mago', 'halbrand', 'annatar'];   // las de DE_PJ se abren al tener ese personaje
  const MARCOS = [['elfos', 'Elfos'], ['fuerzas_oscuras', 'Fuerzas Oscuras'], ['enanos', 'Enanos'], ['numenor', 'Númenor'], ['nueve', 'Nazgûl'], ['harfoots', 'Pelosos'], ['mixto', 'Mixto'], ['bronce', 'Bronce antiguo', 1], ['hierro', 'Hierro de Mordor', 1]].map(([id, n, gana]) => ({id, n, gana}));
  const DIR = IMG_DIR + 'creamazo/', corto = id => String(id).slice(0, 8), marco = id => MARCOS.find(x => x.id === id), mio = id => !marco(id).gana || Progreso.lista('mars').includes(id), nombre = id => marco(id).n, abierta = f => !DE_PJ.includes(f) || Personajes.libre(f);
  const suya = clase => { const z = (DECK_IMG[clase] || DECK_IMG.mixed).match(/mazo_([a-z_]+)/)[1]; return z + '.' + z; };
  const vale = p => { const [m, f] = String(p || '').split('.'); return !!marco(m) && mio(m) && FOTOS.includes(f) && abierta(f); };
  const puestas = () => new Map(Progreso.lista('marM').map(x => x.split('~'))), de = d => { const p = puestas().get(corto(d.id)); return vale(p) ? p : suya(d.clase); };
  /* Atributos para un <img>: el marco es la imagen y la foto va de fondo, así vale en cualquier sitio donde hubiera una portada */
  const pinta = p => { const [m, f] = p.split('.'); return m === f && HECHAS.includes(m) ? `src="${DIR}mazo_${m}.webp"` : `src="${DIR}marcos/${m}.webp" style="background:url(${DIR}fotos/${f}.webp) center/contain no-repeat"`; }, img = d => pinta(de(d));
  function pon(d, p){ const P = puestas(), vivos = new Set(allDecks().map(x => corto(x.id))); P.set(corto(d.id), p); Progreso.pon('marM', [...P].filter(([k, v]) => vivos.has(k) && !(k === corto(d.id) && v === suya(d.clase))).map(x => x.join('~')).join(',')); }
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'mrDlg'; dlg.setAttribute('aria-label', 'Portada del mazo'); document.body.appendChild(dlg);
  let p = '', hecho = null, tab = 'h';
  const mini = (q, k, v, on, n, cerr) => `<button type="button" data-${k}="${v}" class="${on ? 'uso' : ''}${cerr ? ' cerr' : ''}" aria-pressed="${on}" aria-label="${esc(n)}" title="${esc(n)}"><img draggable="false" ${pinta(q)} alt="">${cerr ? Personajes.candado : ''}</button>`;
  function dibuja(){
    const [m, f] = p.split('.'), ok = mio(m) && abierta(f), y = dlg.querySelector('.mrR')?.scrollTop || 0;
    dlg.innerHTML = `<h2>Portada del mazo</h2><div class="mrC"><div class="mrV"><img draggable="false" ${pinta(p)} alt=""><span>${ok ? esc(nombre(m)) : `Pase de batalla · nivel ${mio(m) ? Pase.nivelDePremio('c', f) : Pase.nivelDePremio('r', m)}`}</span></div><div class="mrD"><div class="mrT" role="group"><button type="button" data-t="h" aria-pressed="${tab === 'h'}">Portadas</button><button type="button" data-t="p" aria-pressed="${tab === 'p'}">Personalizada</button></div><div class="mrR">${tab === 'h'
      ? `<div class="mrG">${HECHAS.map(z => mini(z + '.' + z, 'p', z + '.' + z, p === z + '.' + z, nombre(z))).join('')}</div>`
      : `<h3>Marco</h3><div class="mrG">${MARCOS.map(x => mini(x.id + '.' + f, 'm', x.id, m === x.id, x.n, !mio(x.id))).join('')}</div><h3>Foto</h3><div class="mrG">${FOTOS.map((z, i) => mini(m + '.' + z, 'f', z, f === z, DE_PJ.includes(z) ? HEROES.find(h => h.id === z).n : `Foto ${i + 1}`, !abierta(z))).join('')}</div>`}</div></div></div><div class="fd-btns"><button type="button" data-no>Cancelar</button><button type="button" data-ok${ok ? '' : ' disabled'}>Usar esta portada</button></div>`;
    dlg.querySelector('.mrR').scrollTop = y;
  }
  /* inicio = portada con la que se abre; fin(p) recibe la elegida */
  function elige(inicio, fin){ p = inicio; hecho = fin; const [m, f] = p.split('.'); tab = m === f && HECHAS.includes(m) ? 'h' : 'p'; dibuja(); if (!dlg.open) dlg.showModal(); }
  function abre(id){ const d = allDecks().find(x => String(x.id) === String(id)); if (d) elige(de(d), q => { pon(d, q); saveGame(); renderDecks(); }); }
  dlg.addEventListener('click', e => {
    if (e.target === dlg || e.target.closest('[data-no]')) return dlg.close(); const b = e.target.closest('button'); if (!b) return; const D = b.dataset, [m, f] = p.split('.');
    if ('ok' in D){ snd('swipe'); const h = hecho, q = p; dlg.close(); return h && h(q); }
    snd('click'); if (D.t){ tab = D.t; dlg.querySelector('.mrR').scrollTop = 0; } else p = D.p || (D.m ? D.m + '.' + f : m + '.' + D.f); dibuja();
  });
  dlg.addEventListener('close', () => { dlg.innerHTML = ''; hecho = null; });
  return {img, pinta, de, suya, pon, nombre, abre, elige};
})();
