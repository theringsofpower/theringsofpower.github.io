/* La Gran Ola — agua que sube con la cuenta atrás y arrasa el campo.
   Archivo independiente: si no está, el juego funciona igual (index.html lo llama con try/catch).
   API:  OlaWater.set(nivel)  nivel 0 (nada) … 0.74 (casi llena); se llama desde ui() en cada turno
         OlaWater.hit()       la ola llega: el agua cubre todo, flash y sacudida, luego se retira
         OlaWater.reset()     quita todo al instante (nueva partida / salir)
   Imagen: landing/waves_1.png (1920×1080, repetible en horizontal). */
(function () {
  'use strict';
  var IMG = 'https://github.com/theringsofpower/theringsofpower.github.io/blob/main/landing/waves_1.png?raw=true';
  var TILES = 3;                                   // cuántas veces se repite la imagen a lo ancho de la pantalla (3 = olas más pequeñas)
  var TH = (1080 / 1920) / 0.55 / TILES;           // alto de una repetición, en fracción del alto del tablero (16:9.7)
  var FILL = '#00636c';                            // color del fondo del agua (borde inferior de la imagen)
  var css = [
    '.ow-layer{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;display:none;',
    '  --lv:0;translate:0 calc(100% - var(--lv) * (100% + 5%));',
    '  transition:translate 1.6s cubic-bezier(.45,.05,.35,1);will-change:translate,transform}',
    '.ow-layer.on{display:block}',
    '.ow-wrap{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;',
    '  /* el agua no tapa los marcadores de vida y maná del tablero (esquina de arriba a la izquierda y abajo a la derecha) */',
    '  -webkit-mask-image:radial-gradient(ellipse 10% 9.5% at 21.5% 10%,transparent 62%,#000 100%),radial-gradient(ellipse 10.5% 9% at 79.2% 89.5%,transparent 62%,#000 100%);',
    '  mask-image:radial-gradient(ellipse 10% 9.5% at 21.5% 10%,transparent 62%,#000 100%),radial-gradient(ellipse 10.5% 9% at 79.2% 89.5%,transparent 62%,#000 100%);',
    '  -webkit-mask-composite:source-in;mask-composite:intersect}',
    '.ow-w-back{z-index:2}.ow-w-front{z-index:15}',
    '.ow-back{animation:owBob 5.2s ease-in-out infinite alternate;filter:brightness(.82) saturate(1.05)}',
    '.ow-front{opacity:.6;animation:owBob2 4.1s ease-in-out infinite alternate;',
    '  -webkit-mask-image:linear-gradient(#000 0,#000 11%,rgba(0,0,0,.55) 16%,transparent 22%);mask-image:linear-gradient(#000 0,#000 11%,rgba(0,0,0,.55) 16%,transparent 22%)}',
    '.ow-strip{position:absolute;left:0;top:0;height:100%;width:200%;background:url("' + IMG + '") 0 0/' + (50 / TILES) + '% ' + (TH * 100).toFixed(2) + '% repeat-x,linear-gradient(' + FILL + ',' + FILL + ') 0 100%/100% ' + ((1 - TH) * 100 + 0.4).toFixed(2) + '% no-repeat}',
    '.ow-back .ow-strip{scale:-1 1;animation:owDriftF 52s linear infinite}',
    '.ow-front .ow-strip{animation:owDrift 30s linear infinite reverse}',
    '.ow-layer.ow-rush{transition-duration:.8s;transition-timing-function:cubic-bezier(.5,.02,.85,.4)}',
    '.ow-layer.ow-drain{transition-duration:3.2s;transition-timing-function:cubic-bezier(.4,0,.25,1)}',
    '@keyframes owDrift{from{transform:translateX(0)}to{transform:translateX(-50%)}}',
    '@keyframes owDriftF{from{transform:translateX(0)}to{transform:translateX(50%)}}',
    '@keyframes owBob{from{transform:translateY(0)}to{transform:translateY(-1.1%)}}',
    '@keyframes owBob2{from{transform:translateY(-.5%)}to{transform:translateY(.9%)}}',
    '.ow-flash{position:absolute;inset:0;z-index:60;pointer-events:none;opacity:0;',
    '  background:radial-gradient(ellipse at 50% 70%,rgba(220,255,250,.85),rgba(120,215,205,.35) 45%,rgba(20,90,100,0) 75%)}',
    '.ow-flash.go{animation:owFlash 1.1s ease-out}',
    '@keyframes owFlash{0%{opacity:0}12%{opacity:1}100%{opacity:0}}',
    '.ow-shake>.side{animation:owShake .6s linear}',
    '@keyframes owShake{0%,100%{translate:0 0}10%{translate:-7px 4px}25%{translate:6px -5px}40%{translate:-5px 3px}55%{translate:4px -3px}70%{translate:-2px 2px}85%{translate:1px -1px}}',
    '@media (prefers-reduced-motion:reduce){.ow-strip,.ow-layer{animation:none!important}.ow-layer{transition-duration:.3s!important}.ow-shake>.side{animation:none}}'
  ].join('\n');

  var W = {
    mounted: false, host: null, back: null, front: null, flash: null,
    want: 0, busy: false, cur: -1, timers: [],
    mount: function (host) {
      if (this.mounted || !host) return;
      var st = document.createElement('style'); st.id = 'ola-water-css'; st.textContent = css; document.head.appendChild(st);
      function mk(cls) { var w = document.createElement('div'); w.className = 'ow-wrap ow-w-' + cls; w.setAttribute('aria-hidden', 'true'); var l = document.createElement('div'); l.className = 'ow-layer ow-' + cls; l.innerHTML = '<div class="ow-strip"></div>'; w.appendChild(l); host.appendChild(w); return l; }
      this.back = mk('back'); this.front = mk('front');
      this.flash = document.createElement('div'); this.flash.className = 'ow-flash'; host.appendChild(this.flash);
      this.host = host; this.mounted = true;
      try { var i = new Image(); i.src = IMG; } catch (e) {}
    },
    _lv: function (v) { this.back.style.setProperty('--lv', v - 0.035); this.front.style.setProperty('--lv', v + 0.012); },
    _cls: function (a, b) { var s = this; [s.back, s.front].forEach(function (l) { if (a) l.classList.add(a); if (b) l.classList.remove(b); }); },
    _later: function (f, ms) { this.timers.push(setTimeout(f, ms)); },
    _show: function (on) { this.back.classList.toggle('on', on); this.front.classList.toggle('on', on); },
    set: function (v) {
      this.want = v || 0;
      if (!this.mounted || this.busy || v === this.cur) return;
      this.cur = v;
      if (v > 0) { this._show(true); var s = this; requestAnimationFrame(function () { s._lv(v); }); }
      else { this._lv(0); var s2 = this; this._later(function () { if (!s2.busy && s2.want === 0) s2._show(false); }, 1700); }
    },
    hit: function () {
      if (!this.mounted) return; var s = this;
      this.timers.forEach(clearTimeout); this.timers = []; this.busy = true;
      this._show(true); this._cls(null, 'ow-drain'); this._cls('ow-rush');
      requestAnimationFrame(function () { s._lv(1.18); });                     // la ola sube de golpe y lo cubre todo
      this._later(function () {                                                // impacto
        s.flash.classList.remove('go'); void s.flash.offsetWidth; s.flash.classList.add('go');
        s.host.classList.add('ow-shake'); setTimeout(function () { s.host.classList.remove('ow-shake'); }, 650);
      }, 760);
      this._later(function () { s._cls('ow-drain', 'ow-rush'); s._lv(0); }, 1900);   // se retira despacio
      this._later(function () {
        s.back.classList.remove('ow-drain'); s.front.classList.remove('ow-drain');
        s.busy = false; s.cur = -1; s._show(false); s.set(s.want);
      }, 1900 + 3400);
    },
    reset: function () {
      if (!this.mounted) return;
      this.timers.forEach(clearTimeout); this.timers = []; this.busy = false; this.cur = -1; this.want = 0;
      this._cls(null, 'ow-rush'); this._cls(null, 'ow-drain');
      var s = this; [this.back, this.front].forEach(function (l) { l.style.transition = 'none'; l.style.setProperty('--lv', 0); });
      this._show(false); void this.back.offsetWidth; [this.back, this.front].forEach(function (l) { l.style.transition = ''; });
    }
  };
  window.OlaWater = W;
})();
