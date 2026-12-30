/* =====================================================================
   game-bridge.js  ·  Interfaz ESTABLE entre el juego (index.html) y el
   sistema de cuentas (auth-ui.js + persistence.js).

   Es un script CLÁSICO (no módulo) para poder ver las variables globales
   del juego: SAVE, byId, PUNTOS_INICIO, E, updateBal, show, ...
   Si algún día el juego renombra alguna, solo hay que tocar ESTE archivo.

   El resto del sistema (auth-ui.js, persistence.js) NUNCA toca variables
   del juego: solo usa window.GameBridge.
   ===================================================================== */
(function () {
  'use strict';

  // Se guarda la URL original antes de que Supabase limpie el hash
  // (enlaces de confirmación de correo y de recuperar contraseña).
  window.__ropInitialUrl = { hash: location.hash || '', search: location.search || '' };

  const handlers = {};
  const emit = (evt, payload) => (handlers[evt] || []).forEach(fn => { try { fn(payload); } catch (e) { console.error('[GameBridge]', evt, e); } });
  const byIdSafe = id => { try { return byId(+id); } catch (e) { return null; } };
  const $id = id => document.getElementById(id);

  const Bridge = {
    version: 1,
    online: false,                       // true mientras una cuenta gobierna el SAVE
    stats: { wins: 0, losses: 0 },       // victorias/derrotas de la cuenta (fuera de SAVE)

    /* ---- Estado del juego ---- */
    getSave() { return SAVE; },
    defaultSave() { return { pts: PUNTOS_INICIO, inv: {}, decks: [], sel: 'elfos', codes: [], starterGrantV1: true }; },
    applySave(next) { SAVE = next; this.restoreAdminDeck(); this.refreshUI(); },
    restoreAdminDeck() { try { recuperaMazoAdmin(); coleccionAdmin(); puntoSenda(); Aviso30.punto(); Mixtos.avisa(); Personajes.revisa(); Tableros.devuelve(); Tableros.prepara(); } catch (e) {} },
    refreshUI() { try { updateBal(); } catch (e) { console.warn('[GameBridge] updateBal', e); } },
    isValidCard(id) { return !!byIdSafe(id); },
    /* Misma regla que usaba el cargador original del juego. */
    isValidDeck(d) {
      return !!d && Array.isArray(d.cartas) && d.cartas.every(([id]) => {
        const c = byIdSafe(id);
        return !!c && (d.faccion === 'Mixto' || c.bando === (d.faccion || E) || c.bando === TM || c.bando === NT);
      });
    },
    /* Convierte un guardado antiguo de localStorage al formato actual (misma lógica que el cargador original). */
    sanitizeLegacy(j) {
      if (!j || typeof j.pts !== 'number') return null;
      const pts = j.starterGrantV1 ? j.pts : Math.max(j.pts, PUNTOS_INICIO);
      const inv = Object.fromEntries(Object.entries(j.inv || {}).filter(([id, q]) => !!byIdSafe(id) && +q > 0).map(([id, q]) => [id, +q]));
      const decks = Array.isArray(j.decks) ? j.decks.filter(d => this.isValidDeck(d)) : [];
      return { pts, inv, decks, sel: 'elfos', codes: ['legacy-base-v1'], starterGrantV1: true };
    },
    legacyKey() { return (typeof SAVE_KEY !== 'undefined') ? SAVE_KEY : 'anillos_guardado'; },

    /* ---- Navegación ---- */
    enterMenu(note) { enterMenuCinematic(note); },
    returnToStart(note) {
      try { show('prehome'); } catch (e) { console.warn(e); }
      this.setNote(note);
    },
    setNote(text) { const el = $id('welcomeNote'); if (el && text) el.textContent = text; },
    newDeckId() { return (this.online && window.crypto && crypto.randomUUID) ? crypto.randomUUID() : null; },

    /* ---- Eventos (el juego llama a estos métodos desde sus HOOKS) ---- */
    notifySave() { if (this.online) emit('save'); },
    onGameEnd(result) {
      if (!this.online) return;
      if (result === 'p') this.stats.wins++; else if (result === 'e') this.stats.losses++;
      emit('gameend', result); emit('save');
    },
    on(evt, fn) { (handlers[evt] = handlers[evt] || []).push(fn); },

    /* ---- Comprobación de que los HOOKS siguen en el HTML tras actualizarlo ---- */
    selfCheck() {
      const problems = [];
      const need = ['SAVE', 'saveGame', 'updateBal', 'show', 'byId', 'PUNTOS_INICIO', 'E', 'enterMenuCinematic', 'startGuestGame'];
      need.forEach(n => { try { if (typeof eval(n) === 'undefined') problems.push('falta la variable/función global: ' + n); } catch (e) { problems.push('falta la variable/función global: ' + n); } });
      try { if (!/GameBridge/.test(saveGame.toString())) problems.push('HOOK 1: saveGame() ya no llama a GameBridge.notifySave()'); } catch (e) {}
      try { if (!/GameBridge/.test(ui.toString())) problems.push('HOOK 2: ui() ya no llama a GameBridge.onGameEnd() al terminar la partida'); } catch (e) {}
      if (!document.getElementById('btnLogin') || !document.getElementById('btnRegister')) problems.push('faltan los botones #btnLogin / #btnRegister');
      if (problems.length) console.warn('[GameBridge] La integración con Supabase está incompleta:\n - ' + problems.join('\n - '));
      else console.info('[GameBridge] integración OK (v' + this.version + ')');
      return problems;
    }
  };

  window.GameBridge = Bridge;
  window.addEventListener('load', () => setTimeout(() => Bridge.selfCheck(), 0));
})();
