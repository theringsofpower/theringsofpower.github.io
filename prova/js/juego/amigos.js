/* ---------- Amigos ----------
   Se añaden por su nickname, sin confirmación. En la cuenta: Progreso 'ami' = JSON de nicknames y 'due' = JSON {nick:[ganados, perdidos]} con los duelos contra cada rival.
   El perfil de cada amigo se lee con la función public_profiles (supabase/migration_004_amigos.sql), que solo enseña lo que se ve en el perfil. */
const Amigos = (() => {
  const MAX = 50, NICK = /^[A-Za-z0-9_ -]{3,20}$/, bajo = s => String(s).trim().toLowerCase(), json = (k, d) => { try { return JSON.parse(Progreso.lee(k) || '') || d; } catch (e) { return d; } };
  const lista = () => { const l = json('ami', []); return Array.isArray(l) ? l.filter(n => typeof n === 'string' && NICK.test(n)).slice(0, MAX) : []; };
  const duelos = n => { const d = json('due', {})[bajo(n)] || [0, 0]; return [+d[0] || 0, +d[1] || 0]; };
  const conCuenta = () => !!(window.GameBridge && GameBridge.online), yo = () => $('ropNick') ? $('ropNick').textContent.trim() : '';
  const guarda = l => { Progreso.pon('ami', JSON.stringify(l)); saveGame(); };
  function anota(nick, gana){   // un duelo terminado con un amigo
    if (!conCuenta() || !NICK.test(nick)) return; const d = json('due', {}), k = bajo(nick), x = duelos(nick); x[gana ? 0 : 1]++; delete d[k]; d[k] = x;
    const mios = lista().map(bajo); Object.keys(d).filter(n => !mios.includes(n)).slice(0, -40).forEach(n => delete d[n]); Progreso.pon('due', JSON.stringify(d)); saveGame();
  }
  oyentes.push((t, x) => { if (t === 'fin' && G && G.red && x.r !== 'draw' && Red.nick) anota(Red.nick, x.r === 'p'); });

  /* ---- Perfiles ---- */
  const P = new Map(); let estado = '';
  const deCodigos = L => { const o = {}; (L || []).forEach(c => { const m = /^x:(\w+)=(.*)$/.exec(String(c)); if (m) o[m[1]] = m[2]; }); return o; };
  const limpia = r => {   // todo lo que llega se comprueba: ids y números, nunca texto libre salvo los nombres
    const c = deCodigos(r.marks), [m, v] = String(c.expR || '').split('-').map(Number), F = [E, O, D, N, Z, H];
    return {n:String(r.nickname).slice(0, 20), h:HEROES.some(h => h.id === c.her) ? c.her : 'galadriel', t:Perfil.titulo(c.tit) ? c.tit : 'viajero', f:String(c.fav || '').split(',').map(Number).filter(id => byId(id)).slice(0, 4),
      w:r.wins | 0, l:r.losses | 0, col:Math.min(CARTAS_ALBUM, r.cards | 0), senda:SENDA.filter(s => +c['senda' + s.id] & 1).length, exp:{mejor:Math.min(8, m || 0), veces:v || 0}, ges:String(c.gestas || '').split(',').filter(g => GESTAS.some(q => q.id === g)).length,
      maz:r.deck_name ? {n:String(r.deck_name).slice(0, 40), f:F.includes(r.deck_faction) ? r.deck_faction : ''} : null};
  };
  async function pide(nicks){
    const {supabase} = await import('../auth.js'), {data, error} = await supabase.rpc('public_profiles', {p_nicks:nicks});
    if (error) throw error; (data || []).forEach(r => { if (NICK.test(r.nickname)) P.set(bajo(r.nickname), limpia(r)); }); return data || [];
  }

  /* ---- Ventana ---- */
  const dlg = document.createElement('dialog'); dlg.className = 'forja-dlg'; dlg.id = 'amDlg'; dlg.setAttribute('aria-label', 'Amigos'); document.body.appendChild(dlg);
  const cara = n => { const p = P.get(bajo(n)), h = HEROES.find(x => x.id === (p ? p.h : '')); return h ? h.img : IMG_DIR + 'expedicion/aro.webp'; };
  const marca = n => { const [g, p] = duelos(n), T = g + p; return T ? `<span>${T === 1 ? '1 duelo' : `${T} duelos`}</span> · <span class="gan">${g === 1 ? '1 ganado' : `${g} ganados`}</span> · <span class="per">${p === 1 ? '1 perdido' : `${p} perdidos`}</span>` : '<span>Aún no habéis jugado</span>'; };
  function pinta(foco){
    const L = lista(), txt = dlg.querySelector('input'), v = txt ? txt.value : '';
    dlg.innerHTML = `<h2>Amigos</h2>${conCuenta() ? `<form class="amF"><input name="n" maxlength="20" autocomplete="off" spellcheck="false" placeholder="Nombre de la cuenta" aria-label="Nombre de la cuenta" value="${esc(v)}"><button>Añadir</button></form><p class="amE" role="status">${estado}</p>
      <div class="amL">${L.map((n, i) => { const p = P.get(bajo(n)), t = p && Perfil.titulo(p.t); return `<div class="amI"><button type="button" class="amV" data-v="${i}"><img draggable="false" src="${cara(n)}" alt=""><span><b translate="no">${esc(p ? p.n : n)}</b>${t ? `<em>${esc(t.n)}</em>` : ''}<small>${marca(n)}</small></span></button><button type="button" class="amQ" data-q="${i}" aria-label="Quitar">×</button></div>`; }).join('') || '<p class="amN">Añade a tus amigos con el nombre de su cuenta. Podrás ver su perfil y cuántos duelos habéis jugado.</p>'}</div>` : '<p class="amN">Inicia sesión para añadir amigos.</p>'}
      <div class="fd-btns"><button type="button" data-x>Cerrar</button></div>`;
    if (!dlg.open) dlg.showModal(); if (foco) dlg.querySelector('input').focus();
  }
  function abre(){ estado = ''; pinta(); const L = lista(); if (conCuenta() && L.length) pide(L).then(() => { if (dlg.open && dlg.querySelector('.amL')) pinta(); }).catch(e => console.warn('[amigos]', e)); }
  const LISTO = 'No se ha podido buscar ahora. Vuelve a probarlo dentro de un rato.';
  async function agrega(n){
    n = n.trim().replace(/\s+/g, ' '); const L = lista(), di = t => { estado = t; pinta(true); };
    if (!NICK.test(n)) return di('Escribe el nombre de la cuenta (3-20 caracteres).'); if (bajo(n) === bajo(yo())) return di('¡Ese eres tú!'); if (L.some(x => bajo(x) === bajo(n))) return di('Ya está en tu lista.'); if (L.length >= MAX) return di('Tu lista de amigos está llena.');
    di('Buscando…'); let r; try { r = await pide([n]); } catch (e) { console.warn('[amigos]', e); return di(LISTO); }
    if (!r.length) return di('No hay ninguna cuenta con ese nombre.');
    guarda([...lista(), r[0].nickname]); estado = ''; snd('summon'); dlg.querySelector('input').value = ''; pinta();
  }
  dlg.addEventListener('submit', e => { e.preventDefault(); agrega(e.target.n.value); });
  dlg.addEventListener('click', e => {
    if (e.target === dlg || e.target.closest('[data-x]')) return dlg.close();
    const v = e.target.closest('[data-v]'), q = e.target.closest('[data-q]'), b = e.target.closest('[data-atras]'); if (!v && !q && !b) return; snd('click');
    if (b){ dlg.classList.remove('ficha'); return pinta(); } const n = lista()[+(v || q).dataset[v ? 'v' : 'q']]; if (!n) return;
    if (q){ guarda(lista().filter(x => x !== n)); estado = ''; return pinta(); } ver(n);
  });
  dlg.addEventListener('close', () => { dlg.classList.remove('ficha'); dlg.innerHTML = ''; });
  async function ver(n){
    let p = P.get(bajo(n)); if (!p){ try { await pide([n]); } catch (e) { console.warn('[amigos]', e); } p = P.get(bajo(n)); if (!dlg.open) return; if (!p){ estado = LISTO; return pinta(); } }
    const h = HEROES.find(x => x.id === p.h), M = p.maz; dlg.classList.add('ficha');
    dlg.innerHTML = `<div class="pfSala"><div class="pfYo marcoP"><div class="pfCara"><img draggable="false" src="${h.img}" alt=""></div><h3 translate="no">${esc(p.n)}</h3><p class="amT">${esc(Perfil.titulo(p.t).n)}</p><p class="pfPod"><b>${esc(h.n)}</b><span>${esc(PODERES[h.id].n)}</span></p></div>
      <div class="pfDcha"><h4>Cartas favoritas</h4><div class="amFila"><div class="pfFavs">${p.f.map(id => `<span>${cardHTML(byId(id))}</span>`).join('') || '<p class="amN">Aún no ha elegido sus cartas favoritas.</p>'}</div><div class="amM"><small>Mazo en uso</small><img draggable="false" src="${DECK_IMG[M ? (M.f ? factionClass(M.f) : 'mixed') : 'elf'] || DECK_IMG.mixed}" alt=""><b${M ? ' translate="no"' : ''}>${esc(M ? M.n : 'Mazo inicial: Elfos')}</b></div></div>
      <div class="pfDatos">${Perfil.datos(p)}</div><p class="amC">${marca(n)}</p><div class="fd-btns"><button type="button" data-atras>Volver</button><button type="button" data-x>Cerrar</button></div></div></div>`; enteras(dlg);
  }
  $('pfAmigos').onclick = () => { snd('click'); abre(); };
  return {abre, lista, duelos, anota, ver};
})();
