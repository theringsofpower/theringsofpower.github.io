/* =====================================================================
   persistence.js  ·  Guardado en Supabase del progreso del jugador.

   Qué guarda (traducción exacta del objeto SAVE del juego):
     SAVE.pts            →  player_progress.points
     SAVE.sel            →  player_progress.selected_deck   ('elfos' o el uuid de un mazo)
     SAVE.inv {id:n}     →  player_cards       (card_code = String(id de carta), quantity = n)
     SAVE.decks [...]    →  player_decks       (id uuid, deck_name = nombre, faction = faccion)
                            player_deck_cards  (card_code = String(id), quantity)
     victorias/derrotas  →  player_progress.wins / losses   (GameBridge.stats)

   No toca nada del juego: recibe el cliente de Supabase y el GameBridge.
   Requiere supabase/migration_001.sql (columnas points y selected_deck).
   ===================================================================== */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = v => typeof v === 'string' && UUID_RE.test(v);
const newUuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
const clone = o => JSON.parse(JSON.stringify(o));

export function createPersistence(supabase, bridge) {
  let uid = null;
  let synced = null;              // última foto confirmada en la nube
  let knownDeckIds = new Set();   // mazos de la nube que el juego conoce (solo esos se pueden borrar)
  let timer = null, running = false, again = false, failures = 0;
  const statusListeners = [];
  const setStatus = (s, detail) => statusListeners.forEach(fn => { try { fn(s, detail); } catch (e) {} });

  /* ---------- SAVE  <->  foto comparable ---------- */
  let codesSupported = false;   // true si la tabla tiene la columna redeemed_codes (migration_003.sql)
  function snapshotOf(save, stats) {
    const inv = {};
    Object.entries(save.inv || {}).forEach(([id, q]) => { if (bridge.isValidCard(id) && +q > 0) inv[String(id)] = +q; });
    const decks = {};
    (save.decks || []).forEach(d => {
      decks[d.id] = { nombre: String(d.nombre || '').slice(0, 40), faccion: d.faccion || null, cartas: (d.cartas || []).map(([id, q]) => [String(id), +q]).sort((a, b) => a[0] < b[0] ? -1 : 1) };
    });
    return { points: Math.max(0, Math.floor(+save.pts || 0)), sel: /^inv-/.test(save.sel) ? 'elfos' : String(save.sel || 'elfos'), wins: stats.wins | 0, losses: stats.losses | 0, codes: [...new Set((save.codes || []).map(String))].sort(), inv, decks };
  }

  /* Garantiza que todo mazo tenga id uuid (los mazos creados en modo prueba usaban 'u123…'). */
  function normalizeDeckIds(save) {
    const map = {};
    (save.decks || []).forEach(d => { if (!isUuid(d.id)) { map[d.id] = newUuid(); d.id = map[d.id]; } });
    if (map[save.sel]) save.sel = map[save.sel];
    return save;
  }

  /* ---------- Carga ---------- */
  async function loadAll(userId) {
    const [pr, cr, dr, dcr] = await Promise.all([
      supabase.from('player_progress').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('player_cards').select('card_code,quantity').eq('user_id', userId),
      supabase.from('player_decks').select('id,deck_name,faction').eq('user_id', userId),
      supabase.from('player_deck_cards').select('deck_id,card_code,quantity').eq('user_id', userId)
    ]);
    for (const r of [pr, cr, dr, dcr]) if (r.error) throw r.error;
    if (!pr.data) throw new Error('Tu cuenta no tiene fila de progreso. Ejecuta supabase/migration_001.sql (incluye el relleno) y vuelve a entrar.');
    if (typeof pr.data.points !== 'number') throw new Error('Falta la columna player_progress.points. Ejecuta supabase/migration_001.sql en el SQL Editor de Supabase.');

    codesSupported = Array.isArray(pr.data.redeemed_codes);
    const inv = {};
    cr.data.forEach(r => { if (bridge.isValidCard(r.card_code) && r.quantity > 0) inv[+r.card_code] = r.quantity; });

    const cardsByDeck = {};
    dcr.data.forEach(r => { (cardsByDeck[r.deck_id] = cardsByDeck[r.deck_id] || []).push([+r.card_code, r.quantity]); });
    const decks = [];
    knownDeckIds = new Set();
    dr.data.forEach(d => {
      const deck = { id: d.id, nombre: d.deck_name, cartas: (cardsByDeck[d.id] || []).sort((a, b) => a[0] - b[0]), faccion: d.faction || undefined };
      knownDeckIds.add(d.id);
      if (bridge.isValidDeck(deck)) decks.push(deck);
      else knownDeckIds.delete(d.id);          // mazo con cartas que ya no existen: se deja intacto en la nube
    });
    let sel = pr.data.selected_deck || 'elfos';
    if (sel !== 'elfos' && !decks.some(d => d.id === sel)) sel = 'elfos';

    const save = { pts: pr.data.points, inv, decks, sel, codes: codesSupported ? pr.data.redeemed_codes.slice() : [], starterGrantV1: true };
    const stats = { wins: pr.data.wins || 0, losses: pr.data.losses || 0 };
    const isEmpty = !Object.keys(inv).length && !decks.length && pr.data.points === 2200 && !stats.wins && !stats.losses;
    return { save, stats, isEmpty };
  }

  /* ---------- Escritura ---------- */
  async function writeDiff(userId, next, prev) {
    const fail = (what, r) => { if (r && r.error) { const e = r.error; e.message = what + ': ' + e.message; throw e; } };

    const codesChanged = codesSupported && (!prev || JSON.stringify(prev.codes) !== JSON.stringify(next.codes));
    if (!prev || prev.points !== next.points || prev.sel !== next.sel || prev.wins !== next.wins || prev.losses !== next.losses || codesChanged) {
      const upd = { points: next.points, selected_deck: next.sel, wins: next.wins, losses: next.losses };
      if (codesSupported) upd.redeemed_codes = next.codes;
      fail('progreso', await supabase.from('player_progress').update(upd).eq('user_id', userId));
    }
    // Cartas: solo se suben las nuevas o modificadas. Nunca se borran (ver INTEGRACION.md).
    const rows = Object.entries(next.inv).filter(([c, q]) => !prev || prev.inv[c] !== q).map(([c, q]) => ({ user_id: userId, card_code: c, quantity: q }));
    if (rows.length) fail('cartas', await supabase.from('player_cards').upsert(rows, { onConflict: 'user_id,card_code' }));

    // Mazos nuevos o modificados
    for (const [id, d] of Object.entries(next.decks)) {
      if (prev && JSON.stringify(prev.decks[id]) === JSON.stringify(d)) continue;
      fail('mazo', await supabase.from('player_decks').upsert({ id, user_id: userId, deck_name: d.nombre || 'Mazo', faction: d.faccion }, { onConflict: 'id' }));
      fail('cartas del mazo', await supabase.from('player_deck_cards').delete().eq('deck_id', id));
      if (d.cartas.length) fail('cartas del mazo', await supabase.from('player_deck_cards').insert(d.cartas.map(([c, q]) => ({ deck_id: id, user_id: userId, card_code: c, quantity: q }))));
      knownDeckIds.add(id);
    }
    // Mazos borrados en el juego (solo los que el juego había cargado)
    for (const id of [...knownDeckIds]) {
      if (!next.decks[id]) { fail('borrar mazo', await supabase.from('player_decks').delete().eq('id', id)); knownDeckIds.delete(id); }
    }
  }

  async function runSync() {
    if (!uid) return;
    if (running) { again = true; return; }
    running = true; setStatus('saving');
    try {
      normalizeDeckIds(bridge.getSave());
      const next = snapshotOf(bridge.getSave(), bridge.stats);
      await writeDiff(uid, next, synced);
      synced = clone(next); failures = 0; setStatus('saved');
    } catch (e) {
      failures++; console.error('[persistence] error al guardar', e); setStatus('error', e.message || String(e));
      clearTimeout(timer); timer = setTimeout(runSync, Math.min(30000, 2000 * 2 ** Math.min(failures, 4)));
    } finally {
      running = false;
      if (again) { again = false; schedule(); }
    }
  }
  function schedule() { if (!uid) return; clearTimeout(timer); timer = setTimeout(runSync, 700); setStatus('pending'); }
  async function flush() { clearTimeout(timer); if (uid) { await runSync(); while (running) await new Promise(r => setTimeout(r, 50)); } }
  function hasPending() { if (!uid || !synced) return false; return JSON.stringify(snapshotOf(bridge.getSave(), bridge.stats)) !== JSON.stringify(synced); }

  function attach(userId, save, stats) {
    uid = userId; bridge.stats = { ...stats };
    synced = snapshotOf(save, bridge.stats); failures = 0;
  }
  function detach() { clearTimeout(timer); uid = null; synced = null; knownDeckIds = new Set(); }

  /* ---------- Guardado antiguo de localStorage (migración) ---------- */
  function readLegacy() {
    try {
      const raw = localStorage.getItem(bridge.legacyKey()); if (!raw) return null;
      const save = bridge.sanitizeLegacy(JSON.parse(raw)); if (!save) return null;
      const cards = Object.values(save.inv).reduce((a, b) => a + b, 0);
      const hasProgress = cards > 0 || save.decks.length > 0 || save.pts !== 2200;
      return { raw, save, hasProgress, summary: { pts: save.pts, cards, decks: save.decks.length } };
    } catch (e) { return null; }
  }
  const backupKey = () => bridge.legacyKey() + '_backup_' + Date.now();
  const doneKey = userId => 'rop_migracion_' + userId;
  const migrationDone = userId => { try { return !!localStorage.getItem(doneKey(userId)); } catch (e) { return false; } };
  function markMigrationDone(userId, how) { try { localStorage.setItem(doneKey(userId), how); } catch (e) {} }

  /* Sube un guardado completo a la cuenta. replace=true borra antes lo que hubiera en la nube. */
  async function uploadSave(userId, save, { replace = false } = {}) {
    try { const raw = localStorage.getItem(bridge.legacyKey()); if (raw) localStorage.setItem(backupKey(), raw); } catch (e) {}
    const s = normalizeDeckIds(clone(save));
    if (replace) {
      let r = await supabase.from('player_decks').delete().eq('user_id', userId); if (r.error) throw r.error;
      r = await supabase.from('player_cards').delete().eq('user_id', userId); if (r.error) throw r.error;
    }
    knownDeckIds = new Set();
    await writeDiff(userId, snapshotOf(s, bridge.stats.wins !== undefined ? bridge.stats : { wins: 0, losses: 0 }), null);
    markMigrationDone(userId, replace ? 'reemplazado' : 'subido');
    return s;
  }

  return { loadAll, attach, detach, schedule, flush, hasPending, readLegacy, uploadSave, migrationDone, markMigrationDone, onStatus: fn => statusListeners.push(fn), isUuid };
}
