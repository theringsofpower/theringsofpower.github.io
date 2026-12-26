/* =====================================================================
   auth-ui.js  ·  Ventanas de cuenta (registro, login, recuperar contraseña,
   cerrar sesión) y orquestación: sesión ⇄ guardado en Supabase ⇄ juego.

   Habla con el juego SOLO a través de window.GameBridge.
   Habla con Supabase a través de js/auth.js (sin modificar) y js/persistence.js.
   Si Supabase no carga (red bloqueada, etc.) el juego sigue funcionando en modo prueba.
   ===================================================================== */
const bridge = window.GameBridge;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

if (!bridge) {
  console.error('[auth-ui] Falta js/game-bridge.js: el sistema de cuentas no puede arrancar.');
} else {
  let auth = null, supabase = null, persistence = null;
  let currentUser = null, entering = false, recoveryMode = false;
  let resolveReady; const ready = new Promise(r => resolveReady = r);

  /* ======================= Utilidades de interfaz ======================= */
  const overlay = document.createElement('div');
  overlay.id = 'ropOverlay'; overlay.hidden = true;
  overlay.innerHTML = '<div class="rop-box" role="dialog" aria-modal="true" aria-labelledby="ropTitle"></div>';
  document.body.appendChild(overlay);
  const box = overlay.firstElementChild;
  let closable = true, lastFocus = null;

  function openModal(html, { dismissible = true } = {}) {
    lastFocus = document.activeElement; closable = dismissible;
    box.innerHTML = html; overlay.hidden = false;
    const f = box.querySelector('input,button.rop-primary'); if (f) setTimeout(() => f.focus(), 30);
    return box;
  }
  function closeModal() { overlay.hidden = true; box.innerHTML = ''; if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} }
  overlay.addEventListener('mousedown', e => { if (e.target === overlay && closable) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !overlay.hidden && closable) closeModal(); });

  const toastEl = document.createElement('div'); toastEl.id = 'ropToast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl);
  let toastT; function toast(text) { toastEl.textContent = text; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 4200); }

  const busy = text => openModal(`<h2 id="ropTitle">${esc(text)}</h2><div class="rop-spin" aria-hidden="true"></div>`, { dismissible: false });
  const showErr = (msg, extraHtml = '') => { const el = box.querySelector('.rop-err'); if (el) { el.innerHTML = esc(msg) + extraHtml; el.hidden = false; } };

  function dialog(title, text, buttons, { dismissible = true } = {}) {
    return new Promise(res => {
      openModal(`<h2 id="ropTitle">${esc(title)}</h2><p class="rop-text">${text}</p><div class="rop-actions">${buttons.map((b, i) => `<button type="button" data-i="${i}" class="${b.primary ? 'rop-primary' : ''}">${esc(b.label)}</button>`).join('')}</div>`, { dismissible });
      box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { closeModal(); res(buttons[+b.dataset.i].value); });
    });
  }

  /* Traduce los errores de Supabase a mensajes claros */
  function friendly(e) {
    const m = (e && e.message) || String(e), code = e && (e.code || e.error_code);
    if (/Invalid login credentials/i.test(m)) return { text: 'Correo o contraseña incorrectos.' };
    if (/Email not confirmed/i.test(m)) return { text: 'Tu correo aún no está verificado y, con la configuración actual de Supabase, no se puede entrar sin verificarlo.', resend: true };
    if (/already registered|already been registered/i.test(m)) return { text: 'Ese correo ya tiene una cuenta. Prueba a iniciar sesión.' };
    if (/invite/i.test(m)) return { text: 'Ese código de invitación no es válido o ya se ha usado.' };
    if (/Database error saving new user/i.test(m) || /nickname/i.test(m) && /(duplicate|unique|exists)/i.test(m)) return { text: 'Ese nickname ya está en uso o no es válido. Elige otro (3-20 caracteres: letras, números, espacios, _ y -).' };
    if (/rate limit|too many|over_email_send_rate_limit|over_request_rate_limit/i.test(m + ' ' + code)) return { text: 'Demasiados intentos seguidos. Espera unos minutos e inténtalo de nuevo.' };
    if (/Password should be|weak_password/i.test(m + ' ' + code)) return { text: 'La contraseña es demasiado débil. Usa al menos 8 caracteres.' };
    if (/Failed to fetch|NetworkError|network/i.test(m)) return { text: 'No hay conexión con el servidor. Comprueba tu internet e inténtalo de nuevo.' };
    if (/same.*password|different from the old/i.test(m)) return { text: 'La nueva contraseña debe ser distinta de la anterior.' };
    return { text: m };
  }

  /* ======================= Insignia de cuenta (menú) ======================= */
  const badge = document.createElement('div');
  badge.id = 'ropBadge'; badge.hidden = true;
  badge.innerHTML = '<span class="rop-dot" id="ropDot" title=""></span><span class="rop-nick" id="ropNick"></span><button type="button" id="ropVerify" class="rop-mini" hidden title="Tu correo no está verificado. Pulsa para reenviar el enlace.">✉ Verificar</button><button type="button" id="ropTaller" class="rop-mini" hidden>⚒ Taller</button><button type="button" id="ropLogout" class="rop-mini">Cerrar sesión</button>';
  const menuEl = $('menu'); (menuEl || document.body).appendChild(badge);

  /* ---- Perfil (pantalla PERSONAJE): nombre de cuenta + borrar cuenta ---- */
  const prof = document.createElement('div');
  prof.id = 'ropProfile'; prof.hidden = true;
  prof.innerHTML = '<div class="rop-prof-row"><span class="rop-prof-label">Perfil</span><b id="ropProfNick"></b><small id="ropProfMail"></small></div><button type="button" id="ropDelete" class="rop-danger">Borrar cuenta</button>';
  const charsEl = $('chars');
  if (charsEl) { ($('chPie') || charsEl).appendChild(prof); }

  function updateBadge(player) {
    $('ropProfNick').textContent = player.profile.nickname;
    $('ropProfMail').textContent = (currentUser && currentUser.email) || '';
    prof.hidden = false;
    $('ropNick').textContent = player.profile.nickname;
    $('ropVerify').hidden = !!player.emailVerified;
    const admin = player.profile.nickname.trim().toLowerCase() === 'markie';   // el creador: taller de cartas y crear duelos con amigos
    $('ropTaller').hidden = !admin; document.body.classList.toggle('es-admin', admin); if (admin && bridge.restoreAdminDeck) bridge.restoreAdminDeck();
    $('ropTaller').onclick = () => { location.href = 'taller/'; };
    badge.hidden = false;
  }
  function setDot(state, detail) {
    const d = $('ropDot'); if (!d) return;
    d.dataset.state = state;
    d.title = state === 'saved' ? 'Progreso guardado' : state === 'error' ? 'No se pudo guardar (se reintenta solo): ' + (detail || '') : 'Guardando…';
  }

  /* ======================= Ventanas ======================= */
  function loginModal(prefill = '') {
    const b = openModal(`
      <h2 id="ropTitle">Iniciar sesión</h2>
      <form class="rop-form" novalidate>
        <label>Correo<input name="email" type="email" autocomplete="email" required value="${esc(prefill)}"></label>
        <label>Contraseña<input name="password" type="password" autocomplete="current-password" required></label>
        <p class="rop-err" role="alert" hidden></p>
        <div class="rop-actions"><button type="submit" class="rop-primary">Entrar</button><button type="button" data-close>Cancelar</button></div>
        <p class="rop-links"><button type="button" class="rop-link" data-forgot>¿Olvidaste tu contraseña?</button> · <button type="button" class="rop-link" data-reg>Crear cuenta</button></p>
      </form>`);
    b.querySelector('[data-close]').onclick = closeModal;
    b.querySelector('[data-forgot]').onclick = () => forgotModal(b.querySelector('[name=email]').value);
    b.querySelector('[data-reg]').onclick = registerModal;
    b.querySelector('form').onsubmit = async ev => {
      ev.preventDefault(); const f = ev.target, email = f.email.value.trim(), password = f.password.value;
      if (!email || !password) return showErr('Escribe tu correo y tu contraseña.');
      const btn = f.querySelector('.rop-primary'); btn.disabled = true;
      try { await ready; const { user } = await auth.loginPlayer({ email, password }); await startOnlineSession(user, { note: 'Sesión iniciada.' }); }
      catch (e) {
        const fe = friendly(e); btn.disabled = false;
        showErr(fe.text, fe.resend ? ' <button type="button" class="rop-link" data-resend>Reenviar correo</button>' : '');
        const rs = box.querySelector('[data-resend]'); if (rs) rs.onclick = async () => { try { await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: location.origin } }); toast('Correo de verificación reenviado.'); } catch (er) { showErr(friendly(er).text); } };
      }
    };
  }

  function registerModal() {
    const b = openModal(`
      <h2 id="ropTitle">Crear cuenta</h2>
      <form class="rop-form" novalidate>
        <label class="rop-invite">Código de invitación<input name="invite" type="text" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>
        <label>Nickname<input name="nickname" type="text" maxlength="20" autocomplete="nickname" required placeholder="3-20 caracteres"></label>
        <label>Correo<input name="email" type="email" autocomplete="email" required></label>
        <label>Contraseña<input name="password" type="password" autocomplete="new-password" minlength="8" required placeholder="Mínimo 8 caracteres"></label>
        <label>Repite la contraseña<input name="password2" type="password" autocomplete="new-password" required></label>
        <p class="rop-err" role="alert" hidden></p>
        <p class="rop-legal">Al registrarte confirmas que tienes 14 años o más y aceptas los <a href="legal/terminos.html" target="_blank" rel="noopener">términos</a> y la <a href="legal/privacidad.html" target="_blank" rel="noopener">política de privacidad</a>.</p>
        <div class="rop-actions"><button type="submit" class="rop-primary">Registrarme</button><button type="button" data-close>Cancelar</button></div>
        <p class="rop-links">¿Ya tienes cuenta? <button type="button" class="rop-link" data-login>Iniciar sesión</button></p>
      </form>`);
    b.querySelector('[data-close]').onclick = closeModal;
    b.querySelector('[data-login]').onclick = () => loginModal();
    b.querySelector('form').onsubmit = async ev => {
      ev.preventDefault(); const f = ev.target;
      const nickname = f.nickname.value.trim(), email = f.email.value.trim(), password = f.password.value;
      const invite = f.invite.value.trim();
      if (!invite) return showErr('Introduce tu código de invitación.');
      if (!/^[A-Za-z0-9_ -]{3,20}$/.test(nickname)) return showErr('El nickname debe tener entre 3 y 20 caracteres: letras, números, espacios, _ y -.');
      if (!email.includes('@')) return showErr('Introduce un correo válido.');
      if (password.length < 8) return showErr('La contraseña debe tener al menos 8 caracteres.');
      if (password !== f.password2.value) return showErr('Las contraseñas no coinciden.');
      const btn = f.querySelector('.rop-primary'); btn.disabled = true;
      try {
        await ready;
        if (!(await auth.checkInviteCode(invite))) { btn.disabled = false; return showErr('Ese código de invitación no es válido o ya se ha usado.'); }
        const res = await auth.registerPlayer({ nickname, email, password, inviteCode: invite });
        if (res.user && Array.isArray(res.user.identities) && res.user.identities.length === 0) { btn.disabled = false; return showErr('Ese correo ya tiene una cuenta. Prueba a iniciar sesión.'); }
        if (res.session) {
          await startOnlineSession(res.user, { note: res.emailVerificationPending ? '¡Cuenta creada! Ya puedes jugar. Verifica tu correo cuando quieras (te hemos enviado un enlace).' : '¡Cuenta creada!' });
        } else {
          // Supabase exige verificar el correo antes de dar sesión (ajuste "Confirm email" sin "Allow unverified email sign-ins")
          const act = await dialog('Revisa tu correo', `Te hemos enviado un enlace de confirmación a <b>${esc(email)}</b>.<br>Con la configuración actual de Supabase no se puede guardar progreso hasta confirmarlo. Mientras tanto puedes probar el juego en <b>modo prueba</b> (sin guardado).`, [{ label: 'Entrar en modo prueba', value: 'guest', primary: true }, { label: 'Entendido', value: 'ok' }]);
          if (act === 'guest') $('btnGuest').click(); else bridge.setNote('Confirma tu correo y luego inicia sesión para jugar con tu cuenta.');
        }
      } catch (e) { btn.disabled = false; showErr(friendly(e).text); }
    };
  }

  function forgotModal(prefill = '') {
    const b = openModal(`
      <h2 id="ropTitle">Recuperar contraseña</h2>
      <form class="rop-form" novalidate>
        <p class="rop-text">Te enviaremos un enlace para elegir una contraseña nueva.</p>
        <label>Correo<input name="email" type="email" autocomplete="email" required value="${esc(prefill)}"></label>
        <p class="rop-err" role="alert" hidden></p>
        <div class="rop-actions"><button type="submit" class="rop-primary">Enviar enlace</button><button type="button" data-back>Volver</button></div>
      </form>`);
    b.querySelector('[data-back]').onclick = () => loginModal(b.querySelector('[name=email]').value);
    b.querySelector('form').onsubmit = async ev => {
      ev.preventDefault(); const email = ev.target.email.value.trim();
      if (!email.includes('@')) return showErr('Introduce un correo válido.');
      const btn = ev.target.querySelector('.rop-primary'); btn.disabled = true;
      try { await ready; await auth.sendPasswordRecovery(email); await dialog('Enlace enviado', 'Si ese correo tiene una cuenta, recibirás un enlace para cambiar la contraseña. Revisa también la carpeta de spam.', [{ label: 'Vale', value: 1, primary: true }]); }
      catch (e) { btn.disabled = false; showErr(friendly(e).text); }
    };
  }

  function newPasswordModal() {
    const b = openModal(`
      <h2 id="ropTitle">Nueva contraseña</h2>
      <form class="rop-form" novalidate>
        <label>Contraseña nueva<input name="password" type="password" autocomplete="new-password" minlength="8" required placeholder="Mínimo 8 caracteres"></label>
        <label>Repítela<input name="password2" type="password" autocomplete="new-password" required></label>
        <p class="rop-err" role="alert" hidden></p>
        <div class="rop-actions"><button type="submit" class="rop-primary">Guardar contraseña</button></div>
      </form>`, { dismissible: false });
    b.querySelector('form').onsubmit = async ev => {
      ev.preventDefault(); const f = ev.target;
      if (f.password.value.length < 8) return showErr('La contraseña debe tener al menos 8 caracteres.');
      if (f.password.value !== f.password2.value) return showErr('Las contraseñas no coinciden.');
      const btn = f.querySelector('.rop-primary'); btn.disabled = true;
      try {
        await auth.changePlayerPassword(f.password.value);
        recoveryMode = false; history.replaceState(null, '', location.pathname);
        const { data: { user } } = await supabase.auth.getUser();
        await startOnlineSession(user, { note: 'Contraseña actualizada.' });
      } catch (e) { btn.disabled = false; showErr(friendly(e).text); }
    };
  }

  /* ======================= Migración del guardado local antiguo ======================= */
  async function askMigration(legacy, cloud) {
    const s = legacy.summary, resumen = `<b>${s.pts}</b> puntos, <b>${s.cards}</b> cartas y <b>${s.decks}</b> mazo(s)`;
    if (cloud.isEmpty) {
      return dialog('Progreso de este navegador', `Hemos encontrado un progreso guardado en este navegador (${resumen}). ¿Quieres subirlo a tu cuenta? Se hará una copia de seguridad y no se borrará nada de este navegador.`,
        [{ label: 'Subir a mi cuenta', value: 'upload', primary: true }, { label: 'No subirlo', value: 'skip' }], { dismissible: false });
    }
    const c = cloud.save, rc = `<b>${c.pts}</b> puntos, <b>${Object.values(c.inv).reduce((a, b) => a + b, 0)}</b> cartas y <b>${c.decks.length}</b> mazo(s)`;
    const pick = await dialog('Dos progresos distintos', `Tu cuenta ya tiene datos (${rc}) y este navegador también (${resumen}). No se mezclan: elige cuál conservar.`,
      [{ label: 'Conservar mi cuenta', value: 'skip', primary: true }, { label: 'Usar el de este navegador', value: 'replace' }], { dismissible: false });
    if (pick !== 'replace') return 'skip';
    const sure = await dialog('¿Reemplazar tu cuenta?', 'Los datos actuales de tu cuenta se sustituirán por los de este navegador. Esto no se puede deshacer.', [{ label: 'Sí, reemplazar', value: 'replace' }, { label: 'Cancelar', value: 'skip', primary: true }], { dismissible: false });
    return sure;
  }

  /* ======================= Sesión ⇄ juego ======================= */
  async function startOnlineSession(user, { note } = {}) {
    if (entering) return; entering = true;
    try {
      busy('Cargando tu cuenta…');
      let player, cloud;
      for (;;) {
        try { player = await auth.getCurrentPlayer(); if (!player) throw new Error('No hay sesión.'); cloud = await persistence.loadAll(user.id); break; }
        catch (e) {
          const retry = await dialog('No se pudo cargar tu cuenta', esc(friendly(e).text), [{ label: 'Reintentar', value: 'retry', primary: true }, { label: 'Cancelar', value: 'cancel' }], { dismissible: false });
          if (retry !== 'retry') { closeModal(); bridge.setNote('No se pudo cargar tu cuenta. Puedes reintentarlo o jugar en modo prueba.'); return; }
          busy('Cargando tu cuenta…');
        }
      }
      // Migración del guardado local antiguo (nunca se borra)
      if (!persistence.migrationDone(user.id)) {
        const legacy = persistence.readLegacy();
        if (legacy && legacy.hasProgress) {
          const choice = await askMigration(legacy, cloud);
          if (choice === 'upload' || choice === 'replace') {
            busy('Subiendo tu progreso…');
            try { await persistence.uploadSave(user.id, legacy.save, { replace: choice === 'replace' }); cloud = await persistence.loadAll(user.id); note = 'Progreso del navegador subido a tu cuenta (copia de seguridad guardada).'; }
            catch (e) { await dialog('No se pudo subir el progreso', esc(friendly(e).text) + '<br>No se ha perdido nada: seguirá en este navegador y podrás reintentarlo al volver a entrar.', [{ label: 'Vale', value: 1, primary: true }]); }
          } else persistence.markMigrationDone(user.id, 'omitido');
        }
      }
      currentUser = user;
      bridge.online = true;
      persistence.attach(user.id, cloud.save, cloud.stats);
      bridge.applySave(cloud.save);
      updateBadge(player); setDot('saved');
      closeModal();
      bridge.enterMenu(note || 'Sesión iniciada.');
    } finally { entering = false; }
  }

  function goOffline(note) {
    persistence && persistence.detach(); currentUser = null;
    bridge.online = false; bridge.stats = { wins: 0, losses: 0 };
    bridge.applySave(bridge.defaultSave());
    badge.hidden = true; prof.hidden = true; document.body.classList.remove('es-admin'); closeModal();
    bridge.returnToStart(note);
  }

  async function deleteAccount() {
    const nick = $('ropProfNick').textContent;
    const ok = await dialog('¿Borrar tu cuenta?', 'Se eliminarán para siempre tu cuenta, tus cartas, tus mazos y tus puntos. <b>No se puede deshacer.</b>', [{ label: 'Cancelar', value: false, primary: true }, { label: 'Continuar', value: true }]);
    if (!ok) return;
    openModal(`<h2 id="ropTitle">Confirmar borrado</h2><form class="rop-form" novalidate><p class="rop-text">Escribe tu nickname <b>${esc(nick)}</b> para confirmar:</p><label><input name="c" type="text" autocomplete="off"></label><p class="rop-err" role="alert" hidden></p><div class="rop-actions"><button type="submit" class="rop-primary rop-danger-solid">Borrar mi cuenta</button><button type="button" data-close>Cancelar</button></div></form>`);
    box.querySelector('[data-close]').onclick = closeModal;
    box.querySelector('form').onsubmit = async ev => {
      ev.preventDefault();
      if (ev.target.c.value.trim() !== nick) return showErr('El nickname no coincide.');
      busy('Borrando cuenta…');
      try {
        const { error } = await supabase.rpc('delete_my_account');
        if (error) throw error;
      } catch (e) {
        await dialog('No se pudo borrar la cuenta', esc(friendly(e).text) + '<br>Tu cuenta sigue intacta. Si el problema continúa, escribe al contacto de la política de privacidad.', [{ label: 'Vale', value: 1, primary: true }]);
        return;
      }
      try { await auth.logoutPlayer(); } catch (e) {}
      goOffline('Tu cuenta ha sido borrada. El progreso guardado en este navegador, si lo había, no se ha tocado.');
    };
  }
  $('ropDelete').onclick = deleteAccount;

  async function doLogout() {
    busy('Guardando y cerrando sesión…');
    try { await persistence.flush(); } catch (e) {}
    if (persistence.hasPending()) {
      const go = await dialog('Cambios sin guardar', 'No se han podido guardar los últimos cambios (¿sin conexión?). Si cierras sesión ahora se perderán.', [{ label: 'Quedarme', value: 'stay', primary: true }, { label: 'Cerrar sesión igualmente', value: 'out' }], { dismissible: false });
      if (go === 'stay') return;
      busy('Cerrando sesión…');
    }
    try { await auth.logoutPlayer(); } catch (e) { console.warn(e); }
    goOffline('Sesión cerrada. Inicia sesión de nuevo o entra en modo prueba.');
  }

  /* ======================= Arranque ======================= */
  const hasSupabase = () => !!(auth && persistence);
  async function needReady(fn) { if (!hasSupabase()) { return; } fn(); }
  $('btnLogin').onclick = () => needReady(() => loginModal());
  $('btnRegister').onclick = () => needReady(registerModal);
  $('ropLogout').onclick = doLogout;
  $('ropVerify').onclick = async () => { try { await auth.resendVerificationEmail(); toast('Te hemos reenviado el correo de verificación.'); } catch (e) { toast(friendly(e).text); } };
  window.addEventListener('beforeunload', e => { if (bridge.online && persistence && persistence.hasPending()) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && bridge.online && persistence) persistence.flush().catch(() => {}); });

  (function legalFooter() {
    const ph = document.getElementById('prehome'); if (!ph || document.getElementById('ropLegal')) return;
    const d = document.createElement('div'); d.id = 'ropLegal';
    d.innerHTML = '<a href="legal/privacidad.html" target="_blank" rel="noopener">Privacidad</a> · <a href="legal/cookies.html" target="_blank" rel="noopener">Cookies</a> · <a href="legal/terminos.html" target="_blank" rel="noopener">Términos</a> · Proyecto fan no oficial';
    ph.appendChild(d);
  })();

  (async function boot() {
    try {
      auth = await import('./auth.js');
      supabase = auth.supabase;
      const { createPersistence } = await import('./persistence.js');
      persistence = createPersistence(supabase, bridge);
    } catch (e) {
      console.error('[auth-ui] No se pudo cargar Supabase:', e);
      bridge.setNote('No se pudo cargar el sistema de cuentas (¿red bloqueada?). Puedes jugar en modo prueba.');
      resolveReady(); return;
    }
    persistence.onStatus(setDot);
    bridge.on('save', () => persistence.schedule());
    resolveReady();

    const hp = new URLSearchParams((window.__ropInitialUrl.hash || '').replace(/^#/, ''));
    recoveryMode = hp.get('type') === 'recovery';
    const urlError = hp.get('error_description');
    const verifiedNow = ['signup', 'email', 'email_change'].includes(hp.get('type'));

    auth.onPlayerAuthChange(async ({ event, session }) => {
      if (event === 'PASSWORD_RECOVERY') { recoveryMode = true; newPasswordModal(); }
      else if (event === 'SIGNED_OUT' && bridge.online) goOffline('Tu sesión se cerró en otra pestaña.');
      else if ((event === 'USER_UPDATED' || event === 'SIGNED_IN') && bridge.online && session && !badge.hidden) {
        try { const p = await auth.getCurrentPlayer(); if (p) updateBadge(p); } catch (e) {}
      }
    });

    if (urlError) { bridge.setNote('El enlace no es válido o ha caducado. Solicita uno nuevo desde "Iniciar sesión".'); history.replaceState(null, '', location.pathname); }
    if (recoveryMode) { newPasswordModal(); return; }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && session.user) {
        if (verifiedNow) history.replaceState(null, '', location.pathname);
        await startOnlineSession(session.user, { note: verifiedNow ? '¡Correo verificado! Gracias.' : 'Sesión restaurada.' });
      }
    } catch (e) { console.warn('[auth-ui] no se pudo restaurar la sesión', e); }
  })();
}
