/* i18n.js — Traducción (Castellano = original, Català, English)
   El juego está escrito en castellano. Este módulo traduce en vivo el texto que aparece en pantalla
   (nodos de texto + placeholder/title/aria-label/alt) usando los diccionarios js/lang/ca.js y js/lang/en.js.
   - Idioma: ?lang=xx > localStorage 'rop_lang' > idioma del navegador > castellano.
   - Selector en la pantalla PERSONAJE. Si algo no está en el diccionario, se queda en castellano.
   - Para añadir/corregir una traducción: editar js/lang/ca.js o en.js (par ["castellano","traducción"]). */
(function () {
  'use strict';
  var LANGS = { es: 'Castellano', ca: 'Català', en: 'English' };
  var KEY = 'rop_lang';
  function detect() {
    try { var q = new URLSearchParams(location.search).get('lang'); if (LANGS[q]) return q; } catch (e) {}
    try { var s = localStorage.getItem(KEY); if (LANGS[s]) return s; } catch (e) {}
    var l = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'es']);
    for (var i = 0; i < l.length; i++) { var c = String(l[i]).toLowerCase().slice(0, 2); if (LANGS[c]) return c; }
    return 'es';
  }
  var lang = detect();
  var DICT = { ca: null, en: null }, loading = {};
  var re = null, entries = null, cache = new Map(), res = [], depth = 0;

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }
  function compile(list) {
    var sorted = list.slice().sort(function (a, b) { return b[0].length - a[0].length; });
    var groups = 1, parts = [], ents = [];
    sorted.forEach(function (p) {
      var n = 0, tmp = p[0].replace(/\{[nx]\}/g, '\u0001');
      var src = esc(tmp).replace(/\u0001/g, function () { return '@@'; });
      /* reconstruir respetando el tipo de cada hueco */
      var kinds = (p[0].match(/\{[nx]\}/g) || []);
      var k = 0;
      src = src.replace(/@@/g, function () { n++; var last = (k === kinds.length - 1) && /\{x\}$/.test(p[0]); return kinds[k++] === '{n}' ? '(\\d[\\d.,]*)' : (last ? '(.+)' : '(.+?)'); });
      ents.push({ idx: groups, n: n, to: p[1], caps: p[0] === p[0].toUpperCase() && /\p{L}{2}/u.test(p[0]) });
      var lb = /^[\p{L}\p{N}_]/u.test(p[0]) ? '(?<![\\p{L}\\p{N}_])' : '', la = /[\p{L}\p{N}_]$/u.test(p[0]) ? '(?![\\p{L}\\p{N}_])' : '';
      parts.push('(' + lb + src + la + ')');
      groups += 1 + n;
    });
    entries = ents;
    re = new RegExp('(?:' + parts.join('|') + ')', 'giu');
    res = [re]; cache.clear();
  }
  function fixCase(orig, out) {
    var letters = orig.replace(/[^\p{L}]/gu, '');
    if (letters.length > 1 && letters === letters.toUpperCase()) return out.toUpperCase();
    return out;
  }
  function tr(s) {
    if (!re || !s) return s;
    if (!/\p{L}/u.test(s)) return s;
    var c = cache.get(s); if (c !== undefined) return c;
    var rx = res[depth] || (res[depth] = new RegExp(re.source, 'giu'));
    depth++;
    var out;
    try { out = s.replace(rx, function () {
      var a = arguments, m = a[0], e = null;
      for (var i = 0; i < entries.length; i++) { if (a[entries[i].idx] !== undefined) { e = entries[i]; break; } }
      if (!e) return m;
      var r = e.to.replace(/\{(\d)\}/g, function (_, d) { var v = a[e.idx + Number(d)]; return v === undefined ? '' : tr(v); });
      /* primera letra en minúscula si el original empezaba en minúscula (p. ej. frases dentro de una línea) */
      if (/^\p{Ll}/u.test(m) && /^\p{Lu}/u.test(r) && !/^\p{Lu}\p{Lu}/u.test(r)) r = r.charAt(0).toLowerCase() + r.slice(1);
      if (e.caps && m === m.toLowerCase()) return r.toLowerCase();
      return fixCase(m, r);
    }); } finally { depth--; }
    if (cache.size > 6000) cache.clear();
    cache.set(s, out);
    return out;
  }

  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1 };
  var doneAttr = new WeakMap(), original = new WeakMap(); /* nodo -> último texto traducido por nosotros */
  function doText(n) {
    if (n.parentNode && (SKIP[n.parentNode.nodeName] || n.parentNode.closest && n.parentNode.closest('[translate=no]'))) return;   // ya viene traducido
    var v = n.nodeValue; if (!v || original.get(n) === v) return;
    var t = tr(v); if (t !== v) { original.set(n, t); n.nodeValue = t; }
  }
  function doAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (el.hasAttribute && el.hasAttribute(a)) {
        var v = el.getAttribute(a), mine = doneAttr.get(el);
        if (mine && mine[a] === v) continue; /* ya traducido por nosotros: no volver a procesarlo */
        var t = tr(v);
        if (t !== v) { if (!mine) doneAttr.set(el, mine = {}); mine[a] = t; el.setAttribute(a, t); }
      }
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    var n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else if (!SKIP[n.nodeName]) doAttrs(n); }
  }
  var obs = null;
  function startObs() {
    if (obs || !window.MutationObserver) return;
    obs = new MutationObserver(function (ml) {
      for (var i = 0; i < ml.length; i++) {
        var m = ml[i];
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    });
    obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  /* alert() y título */
  var nativeAlert = window.alert;
  window.alert = function (m) { return nativeAlert.call(window, tr(String(m))); };

  /* Original en castellano del título, para poder volver */
  var TITLE_ES = 'La Forja De Los Anillos | FAN TCG';

  function apply() {
    document.documentElement.lang = lang;
    if (lang !== 'es') { var cs = document.createElement('style'); cs.textContent = '.thumb.inactive::after{content:"' + tr('EN SOBRES') + '"}'; document.head.appendChild(cs); }
    document.title = lang === 'es' ? TITLE_ES : tr(TITLE_ES);
    if (lang !== 'es' && document.body) { walk(document.body); startObs(); }
  }

  var VER = ((document.querySelector('script[src*="js/i18n.js"]') || {}).src || '').split('v=')[1] || '1';   // la misma versión que lleva la página
  function load(code, cb) {
    if (code === 'es') return cb();
    if (DICT[code]) return cb();
    if (loading[code]) { loading[code].push(cb); return; }
    loading[code] = [cb];
    var s = document.createElement('script');
    s.src = 'js/lang/' + code + '.js?v=' + VER;
    s.onload = s.onerror = function () {
      DICT[code] = (window.ROP_LANG && window.ROP_LANG[code]) || [];
      var l = loading[code]; delete loading[code]; l.forEach(function (f) { f(); });
    };
    document.head.appendChild(s);
  }

  function setLang(code, reload) {
    if (!LANGS[code]) return;
    try { localStorage.setItem(KEY, code); } catch (e) {}
    /* Cambiar de idioma con la partida/pantallas ya pintadas: lo más fiable es recargar la página */
    if (reload !== false) { location.reload(); return; }
  }

  /* Selector en PERSONAJE (barra compartida con el botón de códigos, en el flujo normal de la página) */
  function ropTools(chars){
    var t = document.getElementById('ropTools');
    if (!t) {
      var st = document.getElementById('ropToolsCss');
      if (!st) { st = document.createElement('style'); st.id = 'ropToolsCss'; st.textContent = '#ropTools{position:relative;z-index:5;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 12px;margin:-10px auto -8px;max-width:100%}'; document.head.appendChild(st); }
      t = document.createElement('div'); t.id = 'ropTools';
      var h2 = chars.querySelector('h2');
      chars.insertBefore(t, h2 ? h2.nextSibling : chars.firstChild);
    }
    return t;
  }

  function addSelector() {
    var chars = document.getElementById('chars');
    if (!chars || document.getElementById('ropLangRow')) return;
    var st = document.createElement('style');
    st.textContent = '#ropLangRow{display:flex}'
      + '#ropLangRow .rl{display:flex;gap:6px;align-items:center;font:12.5px Georgia,serif;color:#e8d9b0;background:rgba(10,8,5,.55);border:1px solid rgba(214,177,92,.45);border-radius:8px;padding:3px 8px}'
      + '#ropLangRow button{all:unset;cursor:pointer;padding:2px 8px;border-radius:5px;color:#e8d9b0;font:12.5px Georgia,serif}'
      + '#ropLangRow button[aria-pressed="true"]{background:rgba(214,177,92,.35);color:#fff;font-weight:bold}'
      + '#ropLangRow button:hover{background:rgba(214,177,92,.2)}';
    document.head.appendChild(st);
    var row = document.createElement('div'); row.id = 'ropLangRow';
    var box = document.createElement('div'); box.className = 'rl'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Idioma');
    var lab = document.createElement('span'); lab.textContent = '🌐'; box.appendChild(lab);
    Object.keys(LANGS).forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = LANGS[c];
      b.setAttribute('data-lang', c); b.setAttribute('lang', c); b.setAttribute('aria-pressed', String(c === lang));
      b.onclick = function () { if (c !== lang) setLang(c); };
      box.appendChild(b);
    });
    row.appendChild(box);
    ropTools(chars).appendChild(row);
  }

  window.GameI18n = { lang: function () { return lang; }, set: setLang, t: function (s) { return lang === 'es' ? s : tr(s); }, langs: LANGS };

  function boot() {
    addSelector();
    if (lang === 'es') { return; }
    load(lang, function () { compile(DICT[lang]); apply(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
