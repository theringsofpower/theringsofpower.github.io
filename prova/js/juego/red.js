/* ---------- Duelo con un amigo ----------
   Dos navegadores unidos por un código de sala, sobre un canal de Supabase Realtime (no usa tablas ni guarda nada en la base de datos).
   Quien tiene el turno calcula la jugada con las reglas de siempre y envía el estado completo de la partida, visto desde el otro lado,
   junto con lo que ha pasado (golpes, cartas, muertes…) para que el rival lo vea animado. Cada jugada se confirma y, si se pierde, se repite hasta que llega.
   Es amistoso: no da puntos, ni gestas, ni cuenta como victoria. */
const Red = (() => {
  const PROTO = '10.' + CARDS.length, LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', TOK = [ORCO, ORCO_ADAR, DWARF_TOKEN, MARINERO, SOMBRA, HARFOOT, GANDALF, GANDALF_MANO];
  const yoId = Math.floor(performance.now() * 1000 % 1e6).toString(36) + [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(36)).join('');
  const LATIDO = 4000, PERDIDO = 13000;
  let R = null;   // sala actual

  /* ---- Estado <-> mensaje. Las cartas viajan como número; del otro lado nunca se aceptan textos de carta, solo números ---- */
  const EXTRA = ['lockedUntil', 'bonusAtk', 'bonusVid', '_galadrielReturned', 'extra'];
  const encC = c => { const t = TOK.indexOf(c); if (t >= 0) return 't' + t; if (byId(c.id) === c) return c.id; const o = {i:c.id}; EXTRA.forEach(k => { if (c[k] !== undefined) o[k] = c[k]; }); return o; };
  const decC = x => { if (typeof x === 'string') return TOK[+x.slice(1)] || ORCO; if (typeof x === 'number') return byId(x); const o = {...(x.i === 'gandalf' ? GANDALF : byId(+x.i))}; EXTRA.forEach(k => { if (x[k] !== undefined) o[k] = k[0] === '_' ? !!x[k] : +x[k]; }); return o; };
  const encS = s => ({hp:s.hp, f:s.f, max:s.max, mana:s.mana, pw:s.pw, pwT:s.pwT, hz:s.hz || 0, hand:s.hand.map(encC), deck:s.deck.map(encC), lugares:s.lugares.map(x => [x.id, x.n]), olas:s.olas.map(o => o.n), cem:s.cem || [],
    board:s.board.map(u => ({i:u.id, c:encC(u.c), a:u.atk, v:u.vid, d:u.dmg, r:+!!u.rdy, e:+!!u.emb, m:u.mej, s:+!!u.shield, l:u.lockedUntil, t:u.tmp || 0, sp:+!!u.esp, fa:+!!u.fan, es:+!!u.esc, sg:+!!u.sinG}))});
  const encG = () => ({p:encS(G.p), e:encS(G.e), turn:G.turn, tn:G.tn, over:G.over, uid, log:G.log.slice(0, 80)});
  const gira = k => k === 'p' ? 'e' : k === 'e' ? 'p' : k;
  const decS = (x, s, viejas) => {
    ['hp', 'f', 'max', 'mana'].forEach(k => { s[k] = +x[k] || 0; }); s.pw = PODERES[x.pw] ? x.pw : undefined; s.pwT = x.pwT; s.hz = +x.hz || 0; s.cem = (x.cem || []).map(Number).filter(byId).slice(-200);
    s.hand = x.hand.map(decC).filter(Boolean); s.deck = x.deck.map(decC).filter(Boolean);
    s.lugares = x.lugares.map(([id, n]) => { const o = s.lugares.find(y => y.id === id) || {...byId(id)}; o.n = +n; return o; });
    const libres = s.olas.slice(); s.olas = x.olas.map(n => { const j = libres.findIndex(o => o.n === n || o.n === n + 1), o = j >= 0 ? libres.splice(j, 1)[0] : {}; o.n = +n; return o; });
    s.board = x.board.map(u => { const o = viejas.get(+u.i) || {id:+u.i, c:decC(u.c), nw:true};   // la misma unidad conserva su objeto (y su carta en pantalla)
      return Object.assign(o, {atk:+u.a, vid:+u.v, dmg:+u.d, rdy:!!u.r, emb:!!u.e, mej:(u.m || []).map(Number), shield:!!u.s, lockedUntil:u.l == null ? undefined : +u.l, tmp:+u.t || 0, esp:!!u.sp, fan:!!u.fa, esc:!!u.es, sinG:!!u.sg}); });
  };
  const pon = x => {   // el mensaje viene desde el punto de vista del rival: se le da la vuelta
    const viejas = new Map([...G.p.board, ...G.e.board].map(u => [u.id, u]));
    decS(x.e, G.p, viejas); decS(x.p, G.e, viejas); G.turn = gira(x.turn); G.tn = +x.tn; G.over = x.over ? gira(x.over) : null; uid = Math.max(uid, +x.uid || 0); G.log = x.log.map(t => String(t).slice(0, 200)); return viejas;
  };

  /* ---- Lo que pasa en mi turno se va apuntando para enseñárselo al rival ---- */
  let pistas = [];
  const viva = () => !!(R && R.j && R.gid === gid && G && G.red);
  const graba = () => viva() && R.mando && !R.aplica;
  const _fx = fx, _snd = snd, SONIDOS = new Set(['death', 'summon', 'waveHit', 'shield', 'magic']);
  fx = (t, x, c) => { if (graba()) pistas.push({t:'fx', g:typeof t === 'string' ? t : t.id, x, c}); _fx(t, x, c); };
  snd = k => { if (SONIDOS.has(k) && graba()) pistas.push({t:'snd', k}); _snd(k); };
  oyentes.push((t, x) => {
    if (!graba()) return;
    if (t === 'juega'){ const u = x.c.tipo === 'Unidad' && G[x.k].board.find(u => u.c === x.c && u.nw); pistas.push({t, k:x.k, c:encC(x.c), u:u ? u.id : x.tgt ? x.tgt.id : 0}); }
    else if (t === 'ataca') pistas.push({t, k:x.k, u:x.u.id, o:x.t === 'L' ? 'L' : x.t.id, tot:x.tot});
    else if (t === 'muere') pistas.push({t, k:x.k, u:x.u.id});
    else if (t === 'poder' || t === 'ola' || t === 'turno') pistas.push({t, k:x.k});
  });
  const cuenta = (q, viejas) => {
    const U = new Map([...viejas, ...[...G.p.board, ...G.e.board].map(u => [u.id, u])]);
    q.forEach(x => {
      const k = gira(x.k), u = U.get(+x.u);
      if (x.t === 'fx') _fx(typeof x.g === 'string' ? gira(x.g) : {id:+x.g}, String(x.x).slice(0, 12), x.c === 'dmg' ? 'dmg' : 'buf');
      else if (x.t === 'snd'){ if (SONIDOS.has(x.k)) _snd(x.k); }
      else if (x.t === 'juega'){ const c = decC(x.c); if (!c) return; window.GameSound && GameSound.card && GameSound.card(k, c.tipo, c.rareza); if (c.tipo !== 'Unidad') showPlayed(c); suceso('juega', {k, c, tgt:u}); }
      else if (x.t === 'ataca'){ const o = x.o === 'L' ? 'L' : U.get(+x.o); if (u && o) suceso('ataca', {k, u, t:o, tot:+x.tot}); }
      else if (x.t === 'muere'){ if (u) suceso('muere', {k, u}); }
      else if (x.t === 'ola'){ showPlayed(byId(53)); ow('hit'); suceso('ola', {k}); }
      else if (x.t === 'poder' || x.t === 'turno') suceso(x.t, {k});
    });
  };

  /* ---- Envío ---- */
  const manda = o => { if (R && R.ch) try { Promise.resolve(R.ch.send({type:'broadcast', event:'d', payload:{...o, de:yoId}})).catch(() => {}); } catch (e) {} };
  const lat = r => manda({t:'lat', j:R.j, n:R.n, m:+!!R.mullEl, o:+!!R.otraYo, y:R.otraYo ? R.yo : undefined, r:+!!r});
  const emite = () => {
    if (!viva() || R.aplica || !R.mando || G.mull || !R.mullYo || !R.mullEl) return;
    const s = encG(), str = JSON.stringify(s); if (str === R.str && !pistas.length) return;
    R.str = str; R.n++; R.ult = {t:'est', j:R.j, n:R.n, s, q:pistas}; pistas = []; manda(R.ult);
    if (G.turn !== 'p') R.mando = false;
  };
  uiHooks.push(() => {
    document.body.classList.toggle('en-red', !!(G && G.red));
    if (!viva()) return;
    if (!G.mull && !R.mullYo){   // ya he elegido mi mano inicial
      R.mullYo = {t:'mull', j:R.j, hand:G.p.hand.map(encC), deck:G.p.deck.map(encC)}; manda(R.mullYo);
      if (!R.mullEl){ G.busy = true; $('gEnd').disabled = true; $('endpop').classList.remove('show'); }
    }
    emite(); pildora();
    $('rShop').hidden = true; $('rAgain').disabled = !!R.fuera;
    $('rAgain').textContent = R.fuera ? 'Tu amigo ha salido' : R.otraYo ? 'Esperando a tu amigo…' : R.otraEl ? 'Revancha: tu amigo está listo' : 'Revancha';
    if (G.over && R.fuera && R.abandono) $('rSub').textContent = 'Tu rival ha salido del duelo.';
  });

  /* ---- Recepción: las jugadas del rival se ven de una en una ---- */
  const espera = (f, ms) => { const g = gid; setTimeout(() => { if (g === gid && R) f(); }, ms); };
  const aplica = (m, pinta = true) => { R.aplica = true; try { cuenta(m.q || [], pon(m.s)); if (pinta) ui(); } finally { R.aplica = false; } };
  const asienta = () => { R.str = JSON.stringify(encG()); pistas = []; R.mando = G.turn === 'p' && !G.over; R.ocupa = false; procesa(); };
  const procesa = () => {
    if (!R || R.ocupa || !R.cola.length || !viva()) return;
    R.ocupa = true; const m = R.cola.shift(), q = m.q || [], at = q.find(x => x.t === 'ataca'), prisa = R.cola.length > 2 || document.hidden;
    const a = at && document.querySelector(`#fE [data-uid="${+at.u}"]`), tg = at && (at.o === 'L' ? $('oP') : document.querySelector(`#fP [data-uid="${+at.o}"]`));
    if (a && tg && !prisa){
      lunge(a, tg); beam(a, tg); a.classList.add('atk-src'); tg.classList.add('atk-tgt'); document.body.classList.add('fighting'); G.busy = true;
      espera(() => aplica(m, false), 560);
      espera(() => { document.body.classList.remove('fighting'); G.busy = false; R.aplica = true; try { ui(); } finally { R.aplica = false; } asienta(); }, 1150);
    } else { aplica(m); if (prisa) asienta(); else espera(asienta, q.some(x => x.t === 'juega' || x.t === 'poder') ? 650 : 60); }
  };

  /* ---- Preparar la partida (la monta quien crea la sala) ---- */
  const miFicha = () => { const h = hero(), on = window.GameBridge && GameBridge.online, nk = on && $('ropNick') ? $('ropNick').textContent.trim() : ''; return {...Perfil.ficha(), n:(nk || h.n).slice(0, 20), h:h.id, c:activeDeck().cartas.map(([a, b]) => [a, b])}; };
  const limpia = y => { const h = HEROES.find(q => q.id === (y && y.h)) || HEROES[0]; return {...Perfil.limpia(y), n:String((y && y.n) || h.n).slice(0, 20), h:h.id, c:((y && y.c) || []).map(([a, b]) => [+a, Math.min(5, +b || 0)]).filter(([a, b]) => byId(a) && b > 0)}; };
  const lado = (y, otro) => ({n:y.n === otro.n && y === R.el ? y.n + ' (rival)' : y.n, hp:20, f:0, max:0, mana:0, board:[], hand:[], lugares:[], olas:[], deck:[]});
  const tablero = () => {
    dlg.close(); $('magePick').classList.remove('show'); $('result').className = ''; $('endpop').classList.remove('show'); document.body.classList.remove('fighting');
    const z = activeDeck().clase; $('game').classList.toggle('dark-zone', z === 'dark'); $('game').classList.toggle('dwarf-zone', z === 'dwarf'); $('game').classList.toggle('numenor-zone', z === 'numenor'); $('game').classList.toggle('nazgul-zone', z === 'nazgul'); $('game').classList.toggle('harfoot-zone', z === 'harfoot');
    gid++; sel = pend = null; note = ''; ow('reset'); reto = null; tuto = null; pistas = [];
    G = {p:lado(R.yo, R.el), e:lado(R.el, R.yo), turn:'p', over:null, log:[], mull:true, red:true}; show('game'); suceso('prepara', {opponent:'red'});
    if (!R.j || R.j === 1 || R.presenta !== R.elId){ R.presenta = R.elId; Perfil.versus(R.yo, R.el); }   // quién contra quién, al empezar el primer duelo con cada rival
    G.dif = false; G.bonus = 0; G.p.pw = G.e.pw = undefined; G.rivalImg = HEROES.find(h => h.id === R.el.h).img; G.rivalFunda = R.el.u;
    Object.assign(R, {gid, n:0, visN:0, visM:false, str:'', ult:null, mullYo:null, mullEl:false, cola:[], ocupa:false, aplica:false, revan:false, otraYo:false, otraEl:false, mando:false, abandono:false});
  };
  const mano = primero => { R.mando = primero; $('mullReto').textContent = primero ? 'Empiezas tú.' : 'Empieza tu rival: a cambio tienes 1 carta más.'; ui(); openMull(); lat(); };
  const monta = () => {
    const j = R.j + 1; R.j = j; R.yo = miFicha(); tablero(); R.aplica = true;
    const baraja = y => mezcla(y.c.flatMap(([id, q]) => Array(q).fill(byId(id)))), k = Math.random() < .5 ? 'p' : 'e';
    G.p.deck = baraja(R.yo); G.e.deck = baraja(R.el); if (MODO.pod){ G.p.pw = R.yo.h; G.e.pw = R.el.h; }
    for (let i = 0; i < 3; i++){ drawC(G.p); drawC(G.e); } drawC(G[foe(k)]);   // quien va segundo empieza con una carta más
    startTurn(k); R.aplica = false;
    R.ini = {t:'ini', j, para:R.elId, y:R.yo, s:encG()}; manda(R.ini); mano(k === 'p');
  };
  const entra = m => { R.j = m.j; R.el = limpia(m.y); R.elId = m.de; R.yo = miFicha(); tablero(); R.aplica = true; pon(m.s); suceso('turno', {k:G.turn}); R.aplica = false; mano(G.turn === 'p'); };
  const ambos = () => { if (R.rol === 'h' && R.otraYo && R.otraEl) monta(); };

  const recibe = m => {
    if (!R || !m || m.de === yoId) return;
    if (m.t === 'hola'){
      if (R.rol !== 'h') return;
      if (m.v !== PROTO) return manda({t:'no', para:m.de, q:'version'});
      if (R.elId && R.elId !== m.de){   // ya hay alguien; si aún no se ha empezado y ese no da señales (recargó la página), el sitio queda libre
        const t0 = R.otros[m.de] = R.otros[m.de] || Date.now();
        if (R.j || (Date.now() - R.visto < 6000 && Date.now() - t0 > 8000)) return manda({t:'no', para:m.de, q:'llena'});
        if (Date.now() - R.visto < 6000) return;
        R.otraEl = false;
      }
      R.visto = Date.now(); if (R.j){ if (viva() && R.n === 0) manda(R.ini); return; }
      const y = limpia(m.y); if (!y.c.length) return; const nuevo = R.elId !== m.de; R.elId = m.de; R.el = y; if (nuevo){ _snd('click'); pinta(); } return prepara();
    }
    if (m.para && m.para !== yoId) return;
    if (m.t === 'no') return R.rol === 'g' && !R.j ? falla(m.q === 'llena' ? 'Ese duelo ya está completo.' : 'Tenéis versiones distintas del juego. Recargad la página los dos y volved a probar.') : 0;
    if (m.t === 'sala'){   // los dos dentro, eligiendo personaje y mazo antes del primer duelo
      if (R.j){ if (R.rol === 'h' && m.de === R.elId && viva() && R.n === 0) manda(R.ini); return; }
      if (R.rol === 'g' && !R.elId){ R.elId = m.de; _snd('click'); }
      if (m.de !== R.elId) return;
      const y = limpia(m.y); if (!y.c.length) return; const antes = !!R.el; R.visto = Date.now(); if (!R.otraEl || m.o) R.el = y; if (m.o && !R.otraEl){ R.otraEl = true; _snd('click'); } if (m.p !== undefined) R.pod = !!m.p;
      if (!antes){ pinta(); prepara(); } else estado(); return ambos();
    }
    if (m.t === 'ini'){ if (R.rol === 'g' && m.j > R.j && (!R.elId || R.elId === m.de)){ entra(m); R.visto = Date.now(); } return; }
    if (m.de !== R.elId) return;
    R.visto = Date.now(); if (m.t !== 'adios') pildora();
    if (m.t === 'adios' && !R.j){ if (R.rol === 'g') return falla('Tu amigo ha cerrado el duelo.'); R.elId = R.el = null; R.otraYo = R.otraEl = false; R.otros = {}; return pinta(); }
    if (m.t === 'adios'){ R.fuera = true; if (R.revan && dlg.open) dlg.close(); if (viva() && !G.over){ R.abandono = true; R.cola = []; R.mando = false; $('mull').classList.remove('show'); $('magePick').classList.remove('show'); G.mull = false; G.pendG = 0; G.pendP = null; G.pendM = false; G.over = 'p'; R.aplica = true; try { ui(); } finally { R.aplica = false; } } else if (viva()) ui(); pildora(); return; }
    if (m.t === 'lat'){
      if (m.r) lat();
      if (m.j < R.j){ if (R.rol === 'h' && R.ini) manda(R.ini); return; }
      if (m.j > R.j) return;
      R.visN = Math.max(R.visN, +m.n || 0); if (m.m) R.visM = true;   // hasta dónde ha llegado el rival; lo que falte se repite solo
      if (m.o && !R.otraEl){ R.otraEl = true; if (m.y) R.el = limpia(m.y); if (viva()) ui(); estado(); ambos(); }
      return;
    }
    if (m.j !== R.j || !viva()) return;
    if (m.t === 'emo') return Emotes.recibe(m.i);
    if (m.t === 'mull'){
      if (R.mullEl) return lat(); R.mullEl = true; if (!R.n){ G.e.hand = m.hand.map(decC).filter(Boolean); G.e.deck = m.deck.map(decC).filter(Boolean); }
      lat(); if (R.mullYo) G.busy = false; if (!G.mull) ui(); pildora();
    } else if (m.t === 'est'){ if (m.n <= R.n) return lat(); R.n = m.n; R.visM = true; lat(); R.ult = null; if (!R.mullEl){ R.mullEl = true; G.busy = false; } R.cola.push(m); procesa(); }
  };

  /* ---- Sala ---- */
  /* Los duelos (crear y unirse) son solo para jugadores con la sesión iniciada; el invitado ve el candado */
  const conCuenta = () => !!(window.GameBridge && GameBridge.online);
  const abre = async (rol, code) => {
    if (!conCuenta()) return pinta();
    sal(); const S = R = {rol, code, j:0, n:0, cola:[], visto:Date.now(), yo:miFicha(), el:null, elId:null, gid:-1, otros:{}, otraYo:false, otraEl:false, pod:MODO.pod}; pinta();
    try {
      const {supabase} = await import('../auth.js'); if (R !== S) return;
      const ch = supabase.channel('duelo-' + code, {config:{broadcast:{self:false, ack:false}}}); S.sb = supabase; S.ch = ch;
      ch.on('broadcast', {event:'d'}, ({payload}) => { if (R === S) recibe(payload); });
      ch.subscribe(st => {
        if (R !== S) return;
        if (st === 'SUBSCRIBED'){ S.lista = true; S.error = ''; if (S.j) lat(true); else if (rol === 'g') hola(); pinta(); }
        else if ((st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') && !S.lista) falla('No se ha podido conectar. Comprueba tu conexión y vuelve a probar.');
      });
      setTimeout(() => { if (R === S && !S.lista && !S.error) falla('No se ha podido conectar. Comprueba tu conexión y vuelve a probar.'); }, 15000);
    } catch (e) { console.warn('[red]', e); if (R === S) falla('No se ha podido conectar. Comprueba tu conexión y vuelve a probar.'); }
  };
  const prepara = () => { if (R && R.elId && !R.j && !R.error){ if (!R.otraYo) R.yo = miFicha(); manda({t:'sala', para:R.elId, y:R.yo, o:+!!R.otraYo, p:R.rol === 'h' ? +!!MODO.pod : undefined}); } };
  const hola = () => { if (R && R.rol === 'g' && !R.j && !R.elId && !R.error){ R.yo = miFicha(); manda({t:'hola', v:PROTO, y:R.yo}); R.intentos = (R.intentos || 0) + 1; if (R.intentos === 5) pinta(); } };
  const sal = () => { if (!R) return; const S = R; if (S.j && S.el && !S.fuera && G && G.red === true && !G.over && !G.mull && S.gid >= 0 && Date.now() - S.visto < PERDIDO) Amigos.anota(S.el.n, false);   // irse a medias cuenta como derrota
    if (S.elId && !S.fuera) manda({t:'adios'}); R = null; if (S.ch) setTimeout(() => { try { S.sb.removeChannel(S.ch); } catch (e) {} }, 400); if (G) G.red = G.red && 'fin'; document.body.classList.remove('en-red'); pildora(); };
  const falla = t => { const S = R; S.error = t; if (S.ch) try { S.sb.removeChannel(S.ch); } catch (e) {} S.ch = null; pinta(); };
  let tic = 0;
  setInterval(() => {
    if (!R) return;
    if (R.j && R.gid !== gid) return sal();   // ha vuelto al menú o ha empezado otra partida
    if (!R.ch) return; tic++;
    if (!R.j){ if (R.elId){ if (tic % 3 === 0){ prepara(); estado(); } } else if (R.rol === 'g' && R.lista && tic % 4 === 0) hola(); }
    else { if (!R.fuera){ if (tic % (LATIDO / 500) === 0) lat(); if (tic % 3 === 0 && viva()){ if (R.ult && R.visN < R.n) manda(R.ult); else if (R.mullYo && !R.visM) manda(R.mullYo); } } pildora(); }
  }, 500);
  const vuelve = () => { if (R && R.j && !document.hidden && !R.fuera) lat(true); };
  document.addEventListener('visibilitychange', vuelve); addEventListener('online', vuelve); addEventListener('pageshow', vuelve);
  addEventListener('pagehide', () => { if (R && !R.j && R.elId) manda({t:'adios'}); });

  /* Aviso pequeño: esperando la mano del rival, conexión perdida… */
  const pil = document.createElement('div'); pil.id = 'redPil'; pil.setAttribute('role', 'status'); pil.hidden = true; document.body.appendChild(pil);
  const pildora = () => {
    const t = !viva() || G.over ? '' : R.fuera ? 'Tu amigo ha salido' : Date.now() - R.visto > PERDIDO ? 'Tu amigo se ha desconectado. Esperando a que vuelva…' : !G.mull && !R.mullEl ? 'Tu rival está eligiendo su mano…' : '';
    if (pil._t !== t){ pil._t = t; pil.textContent = t; } pil.hidden = !t;
  };

  /* ---- Ventana de la sala ---- */
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'salaRed'; dlg.setAttribute('aria-label', 'Duelo con un amigo'); document.body.appendChild(dlg);
  const enlace = () => location.origin + location.pathname + '?duelo=' + R.code;
  let previo = '';
  /* Antes de cada duelo (el primero y cada revancha) los dos eligen personaje y mazo; cuando los dos dan a «Listo», empieza */
  const enPrep = () => R && !R.error && ((!R.j && R.elId && R.el) || (R.j && R.revan));
  const estado = () => {
    const e = dlg.querySelector('.sr-vs'); if (!e || !enPrep()) return; const h = HEROES.find(x => x.id === R.el.h), solo = !R.j && Date.now() - R.visto > PERDIDO;
    const t = solo ? 'Se ha desconectado. Esperando a que vuelva…' : R.otraEl ? '✓ Listo' : R.j ? 'Aún no ha pedido la revancha' : 'Está eligiendo…', f = R.el.h + R.el.n + t; if (e._f === f) return; e._f = f;
    e.classList.toggle('ok', R.otraEl && !solo); e.innerHTML = `<img src="${h.img}" alt=""><span><b translate="no">${esc(R.el.n)}</b>${Perfil.titulo(R.el.t) ? `<em>${esc(Perfil.titulo(R.el.t).n)}</em>` : ''}<small>${t}</small></span>`;
  };
  const pintaPrep = () => {
    const ya = !!R.otraYo, act = activeDeck().id, P = PODERES[heroId], pos = [...dlg.querySelectorAll('.sr-hs,.sr-ds')].map(x => x.scrollTop);
    dlg.classList.add('prep');
    dlg.innerHTML = `<h2>${R.j ? 'Revancha' : 'Prepara tu duelo'}</h2><div class="sr-prep${ya ? ' ya' : ''}">
      <section><h3>Tu personaje</h3><div class="sr-hs">${HEROES.map(h => `<button type="button"${Personajes.cls(h.id)} data-h="${h.id}" aria-pressed="${h.id === heroId}" title="${esc(h.n)}"${ya ? ' disabled' : ''}><img src="${h.img}" alt=""><span>${esc(h.n)}</span>${Personajes.can(h.id)}</button>`).join('')}</div>${R.pod ? `<p class="sr-pw"><b>${esc(P.n)}</b> <span>${esc(P.d)}</span></p>` : '<p class="sr-pw">Jugaréis sin poderes de líder.</p>'}</section>
      <section><h3>Tu mazo</h3><div class="sr-ds">${allDecks().map(d => `<button type="button" data-d="${esc(d.id)}" aria-pressed="${d.id === act}"${ya ? ' disabled' : ''}><img src="${DECK_IMG[d.clase] || DECK_IMG.mixed}" alt=""><span>${esc(d.nombre)}</span></button>`).join('')}</div></section></div>
      <div class="sr-fin"><div class="sr-vs"></div><button type="button" class="sr-ok" data-s="listo"${ya ? ' disabled' : ''}>${ya ? 'Esperando a tu amigo…' : '¡Listo!'}</button><button type="button" data-s="${R.j ? 'cierra' : 'vuelve'}">${R.j ? 'Cerrar' : 'Salir'}</button></div>`;
    dlg.querySelectorAll('.sr-hs,.sr-ds').forEach((x, i) => { if (pos[i] !== undefined) x.scrollTop = pos[i]; else { const s = x.querySelector('[aria-pressed="true"]'); if (s) x.scrollTop = s.offsetTop - x.offsetTop - 20; } }); estado();
  };
  const listo = () => { if (!enPrep() || R.otraYo || R.fuera) return; R.otraYo = true; R.yo = miFicha(); if (R.j){ lat(); ui(); } else prepara(); pinta(); ambos(); };
  const pinta = () => {
    if (enPrep()){ pintaPrep(); if (!dlg.open) dlg.showModal(); return; } dlg.classList.remove('prep');
    if (!R && !conCuenta()){
      dlg.innerHTML = `<h2>Duelo con un amigo</h2><div class="sr-cand"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></div><p>Los duelos con amigos son solo para jugadores registrados.</p><p class="sr-nota">${previo ? 'Inicia sesión y entrarás al duelo con tu código.' : 'Inicia sesión con tu cuenta para crear un duelo o unirte a uno.'}</p><div class="fd-btns"><button type="button" data-s="entra">Iniciar sesión</button><button type="button" data-s="alta">Registrarme</button><button type="button" data-s="cierra">Cerrar</button></div>`;
      if (!dlg.open) dlg.showModal(); return;
    }
    const h = hero(), d = activeDeck(), pie = `<p class="sr-yo"><img src="${h.img}" alt=""><span><b>${esc(h.n)}</b><small>${esc(d.nombre || '')}</small></span></p>`;
    dlg.innerHTML = '<h2>Duelo con un amigo</h2>' + (!R ? `${pie}<div class="sr-dos"><div><p>Crea la sala y pásale el enlace a tu amigo.</p><button type="button" data-s="crea">Crear duelo</button></div><form><p>¿Te han pasado un código?</p><input name="c" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CÓDIGO" aria-label="Código del duelo" value="${esc(previo)}"><button>Unirme</button></form></div><p class="sr-nota">Elegiréis personaje y mazo cuando estéis los dos. Es amistoso: no da puntos.</p><div class="fd-btns"><button type="button" data-s="cierra">Cerrar</button></div>`
      : R.error ? `<p class="sr-mal">${esc(R.error)}</p><div class="fd-btns"><button type="button" data-s="vuelve">Volver</button></div>`
      : R.rol === 'h' ? `<p>Código del duelo</p><div class="sr-cod">${R.code}</div><p class="sr-esp">${R.lista ? 'Esperando a tu amigo…' : 'Abriendo la sala…'}</p><div class="fd-btns"><button type="button" data-s="comparte">${navigator.share ? 'Compartir enlace' : 'Copiar enlace'}</button><button type="button" data-s="vuelve">Cancelar</button></div><p class="sr-nota">No cierres esta ventana. ${MODO.pod ? 'Jugaréis con poderes de líder.' : 'Jugaréis sin poderes de líder.'}</p>`
      : `<p>Buscando el duelo</p><div class="sr-cod">${esc(R.code)}</div><p class="sr-esp">${(R.intentos || 0) >= 5 ? 'Todavía no lo encuentro. Comprueba el código y que tu amigo tenga la sala abierta.' : 'Conectando…'}</p><div class="fd-btns"><button type="button" data-s="vuelve">Cancelar</button></div>`);
    if (!dlg.open) dlg.showModal();
  };
  const norma = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  dlg.addEventListener('click', e => {
    const h = e.target.closest('[data-h]'), d = e.target.closest('[data-d]'); if (!(h || d) || !enPrep() || R.otraYo) return; _snd('click');
    if (h && !Personajes.libre(h.dataset.h)) return Personajes.abre(h.dataset.h, () => { if (!enPrep() || R.otraYo) return; pinta(); prepara(); });
    if (h) usaHeroe(h.dataset.h); else usaMazo(d.dataset.d); pinta(); prepara();
  });
  dlg.addEventListener('click', async e => {
    const k = e.target.dataset && e.target.dataset.s; if (!k) return; _snd('click');
    if (k === 'crea') abre('h', [...crypto.getRandomValues(new Uint8Array(5))].map(x => LETRAS[x % LETRAS.length]).join(''));
    else if (k === 'entra' || k === 'alta'){ dlg.close(); $(k === 'entra' ? 'btnLogin' : 'btnRegister').click(); }
    else if (k === 'listo') listo();
    else if (k === 'vuelve'){ sal(); pinta(); }
    else if (k === 'cierra') dlg.close();
    else if (k === 'comparte'){
      const url = enlace(), b = e.target;
      try { if (navigator.share) await navigator.share({title:'La Forja de los Anillos', text:'⚔️ ' + R.code, url}); else { await navigator.clipboard.writeText(url); b.textContent = '✓ Copiado'; } } catch (x) { if (x.name !== 'AbortError') prompt('Copia este enlace:', url); }
    }
  });
  dlg.addEventListener('input', e => { if (e.target.name === 'c') e.target.value = previo = norma(e.target.value); });
  dlg.addEventListener('submit', e => { e.preventDefault(); const c = norma(e.target.c.value); if (c.length < 5) return e.target.c.focus(); previo = c; abre('g', c); });
  dlg.addEventListener('close', () => { if (R && !R.j) sal(); });

  const b = document.createElement('button'); b.type = 'button'; b.id = 'btnRed'; b.textContent = '⚔ Duelo con un amigo'; b.onclick = () => { _snd('click'); pinta(); };
  document.querySelector('.modos').prepend(b);

  /* Revancha: hay que quererla los dos */
  const otra = $('rAgain').onclick;
  $('rAgain').onclick = () => { if (!viva()) return otra(); if (R.fuera) return; R.revan = true; pinta(); };
  uiHooks.push(() => { if (!viva() && $('rAgain')._red !== 0){ $('rAgain').disabled = false; $('rAgain').textContent = 'Jugar de nuevo'; } $('rAgain')._red = viva() ? 1 : 0; });

  /* Enlace de invitación (?duelo=CODIGO): al llegar al menú se abre la ventana con el código puesto. Al invitado se le avisa una vez y, si inicia sesión, se abre entonces */
  const inv = norma(new URLSearchParams((window.__ropInitialUrl || location).search).get('duelo'));
  if (inv.length === 5){
    previo = inv; let avisado = false, listoDesde = 0;
    const reloj = setInterval(() => {
      if (!$('menu').classList.contains('show') || R || dlg.open){ listoDesde = 0; return; } if (++listoDesde < 4) return;   // ~1 s en el menú, tranquilo
      if (conCuenta()){ clearInterval(reloj); pinta(); } else if (!avisado){ avisado = true; pinta(); }
    }, 300);
  }
  return {get sala(){ return R; }, get nick(){ return R && R.el ? R.el.n : ''; }, get rival(){ return R && R.el ? R.el.h : ''; }, emote(i){ if (viva() && !R.fuera) manda({t:'emo', j:R.j, i}); }, ventana: pinta, abre, sal, encG, recibe};
})();
