/* ---------- Frases del líder (emotes) ----------
   Se pulsa el retrato propio, se elige una frase y sale en un bocadillo. En el duelo con un amigo viaja solo su número (0-5), nunca texto.
   Personaje nuevo: basta con añadir aquí sus dos frases (y su traducción en js/lang). Si no tiene, usa solo las comunes. */
const Emotes = (() => {
  const COMUNES = ['Saludos.', 'Bien jugado.', 'Gracias.', '¡Vaya!'];
  const PROPIAS = {
    galadriel:['La luz no se apaga.', 'Ya he visto cómo acaba esto.'], sauron:['Arrodíllate y te perdonaré.', 'Todo esto ya estaba previsto.'],
    durin:['¡Por las barbas de mi padre!', '¡Esto merece una cerveza!'], pharazon:['Númenor no se inclina.', 'El mar es mío.'],
    brujo:['Huelo tu miedo.', 'La oscuridad tiene hambre.'], extrano:['Uy. ¿Eso lo he hecho yo?', '¿Tienes algo de comer?'],
    elrond:['Hay otra manera.', 'Esto lo escribiré.'], gilgalad:['Cuidado con mi lanza.', 'No me impresionas.'], arondir:['Nunca fallo.', 'Te tengo a tiro.'],
    adar:['Mis hijos no retroceden.', 'Nadie nos echará de aquí.'], uruk:['¡Carne fresca!', '¡Romped sus filas!'], balrog:['Arderás.', 'Has cavado demasiado hondo.']
  };
  const ESPERA = 3500, VE = 3200, CLAVE = 'rop_emotes_off';
  const frases = id => [...COMUNES, ...(PROPIAS[id] || [])];
  const rival = () => G.red ? Red.rival : (reto && reto.pw) || selectedOpponent;
  let ultimo = 0, ultimoEl = 0, suyos = 0, calla = false; try { calla = localStorage.getItem(CLAVE) === '1'; } catch (e) {}
  const capa = $('gameLayer'), menu = document.createElement('div'); menu.id = 'emoMenu'; menu.hidden = true; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Frases'); capa.appendChild(menu);
  const boca = {p:null, e:null};
  ['p', 'e'].forEach(k => { const b = boca[k] = document.createElement('div'); b.className = 'emo emo-' + k; b.setAttribute('role', 'status'); capa.appendChild(b); });
  const di = (k, i) => {
    const t = frases(k === 'p' ? heroId : rival())[i], b = boca[k]; if (!t) return;
    b.textContent = t; b.classList.remove('ve'); void b.offsetWidth; b.classList.add('ve'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('ve'), VE); snd('click');
  };
  const cierra = () => { menu.hidden = true; };
  const puede = () => !!(G && !tuto && !G.mull && !sel && !pend && !G.pendG && !G.pendP && !G.pendM);
  const abre = () => {
    const quieto = Date.now() - ultimo < ESPERA;
    menu.innerHTML = frases(heroId).map((t, i) => `<button type="button" role="menuitem" data-i="${i}"${quieto ? ' disabled' : ''}>${esc(t)}</button>`).join(''); menu.hidden = false;
    if (quieto) setTimeout(() => menu.querySelectorAll('button').forEach(b => { b.disabled = false; }), ESPERA - (Date.now() - ultimo));
  };
  /* El rival de la máquina contesta casi siempre y, muy de vez en cuando, habla él primero */
  const habla = (i, ms) => { const g = gid; setTimeout(() => { if (g === gid && G && !G.red && !calla && !tuto && $('game').classList.contains('show')) di('e', i); }, ms); };
  const suya = () => { const n = frases(rival()).length; return n > COMUNES.length ? COMUNES.length + Math.floor(Math.random() * (n - COMUNES.length)) : 0; };
  const elige = i => {
    if (Date.now() - ultimo < ESPERA) return; ultimo = Date.now(); di('p', i);
    if (G.red) Red.emote(i); else if (Math.random() < .75) habla(i === 0 ? 0 : i === 1 ? 2 : suya(), 1100 + Math.random() * 900);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('#emoMenu button'); if (b){ e.stopPropagation(); cierra(); return elige(+b.dataset.i); }
    if (!menu.hidden) return cierra();
    if (e.target.closest('#oP') && puede()) abre();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden){ e.stopImmediatePropagation(); cierra(); } }, true);   // antes que la pausa
  oyentes.push((t, x) => {
    if (t === 'prepara'){ suyos = 0; cierra(); ['p', 'e'].forEach(k => boca[k].classList.remove('ve')); }
    else if (t === 'turno'){ if (!G.red && x.k === 'e' && G.tn > 1 && suyos < 2 && Math.random() < .1){ suyos++; habla(suya(), 900); } }
    else if (t === 'fin'){ cierra(); }
  });
  return {
    recibe(i){ i = +i; if (calla || !Number.isInteger(i) || i < 0 || i > 5 || Date.now() - ultimoEl < 2500) return; ultimoEl = Date.now(); di('e', i); },
    get calla(){ return calla; }, set calla(v){ calla = !!v; try { localStorage.setItem(CLAVE, v ? '1' : '0'); } catch (e) {} if (v) boca.e.classList.remove('ve'); }
  };
})();
