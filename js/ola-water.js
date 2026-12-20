/* La Gran Ola — agua que sube con la cuenta atrás y arrasa el campo.
   Archivo independiente: si no está, el juego funciona igual (index.html lo llama con try/catch).
   API:  OlaWater.set(nivel)  nivel 0 (nada) … 0.74 (casi llena); se llama desde ui() en cada turno
         OlaWater.hit()       la ola llega: el agua cubre todo, flash y sacudida, luego se retira
         OlaWater.reset()     quita todo al instante (nueva partida / salir)
   Imagen: landing/waves_1.png (1920×1080, repetible en horizontal).
   El agua cubre SIEMPRE toda la ventana (también los lados si la pantalla no es 16:9): se calcula en píxeles
   y se repite la imagen las veces que haga falta, sin cortes. */
(function () {
  'use strict';
  var IMG = 'https://github.com/theringsofpower/theringsofpower.github.io/blob/main/landing/waves_1.png?raw=true';
  var TILES = 3;        // cuántas veces se repite la imagen a lo ancho del tablero (más = olas más pequeñas)
  var STEP = 0.62;      // separación entre hileras de olas (1 = una imagen entera de alto; menos = más hileras)
  var FILL = '#00636c'; // color del agua profunda (borde inferior de la imagen)
  var R = 1080 / 1920;  // alto/ancho de la imagen

  var css = [
    '#game.show .game-layer.ow-vis{overflow:visible!important}',
    '.ow-wrap{position:absolute;pointer-events:none;overflow:hidden}',
    '.ow-w-back{z-index:2}.ow-w-front{z-index:15}',
    '.ow-layer{position:absolute;left:0;top:0;width:100%;height:100%;display:none;translate:0 var(--y,100vh);',
    '  transition:translate 1.6s cubic-bezier(.45,.05,.35,1);will-change:translate,transform}',
    '.ow-layer.on{display:block}',
    '.ow-back{animation:owBob 5.2s ease-in-out infinite alternate;filter:brightness(.82) saturate(1.05)}',
    '.ow-front{opacity:.6;animation:owBob2 4.1s ease-in-out infinite alternate;',
    '  -webkit-mask-image:linear-gradient(#000 0,#000 calc(var(--th) * .3),rgba(0,0,0,.5) calc(var(--th) * .48),transparent calc(var(--th) * .66));',
    '  mask-image:linear-gradient(#000 0,#000 calc(var(--th) * .3),rgba(0,0,0,.5) calc(var(--th) * .48),transparent calc(var(--th) * .66))}',
    '.ow-strip{position:absolute;top:0;left:calc(var(--tw) * -1);will-change:transform}',
    '.ow-back .ow-strip{scale:-1 1;animation:owDriftF 17s linear infinite}',
    '.ow-front .ow-strip{animation:owDrift 10s linear infinite reverse}',
    '.ow-layer.ow-rush{transition-duration:.8s;transition-timing-function:cubic-bezier(.5,.02,.85,.4)}',
    '.ow-layer.ow-drain{transition-duration:3.2s;transition-timing-function:cubic-bezier(.4,0,.25,1)}',
    '@keyframes owDrift{from{transform:translateX(0)}to{transform:translateX(calc(var(--tw) * -1))}}',
    '@keyframes owDriftF{from{transform:translateX(0)}to{transform:translateX(var(--tw))}}',
    '@keyframes owBob{from{transform:translateY(0)}to{transform:translateY(-1.1vh)}}',
    '@keyframes owBob2{from{transform:translateY(-.5vh)}to{transform:translateY(.9vh)}}',
    '.ow-flash{position:absolute;z-index:60;pointer-events:none;opacity:0;',
    '  background:radial-gradient(ellipse at 50% 70%,rgba(220,255,250,.85),rgba(120,215,205,.35) 45%,rgba(20,90,100,0) 75%)}',
    '.ow-flash.go{animation:owFlash 1.1s ease-out}',
    '@keyframes owFlash{0%{opacity:0}12%{opacity:1}100%{opacity:0}}',
    '.ow-shake>.side{animation:owShake .6s linear}',
    '@keyframes owShake{0%,100%{translate:0 0}10%{translate:-7px 4px}25%{translate:6px -5px}40%{translate:-5px 3px}55%{translate:4px -3px}70%{translate:-2px 2px}85%{translate:1px -1px}}',
    '@media (prefers-reduced-motion:reduce){.ow-strip,.ow-layer{animation:none!important}.ow-layer{transition-duration:.3s!important}.ow-shake>.side{animation:none}}'
  ].join('\n');

  var W = {
    mounted: false, host: null, back: null, front: null, flash: null, wraps: [],
    want: 0, busy: false, cur: -1, timers: [], lv: 0, geo: null,
    mount: function (host) {
      if (this.mounted || !host) return;
      var st = document.createElement('style'); st.id = 'ola-water-css'; st.textContent = css; document.head.appendChild(st);
      var s = this;
      function mk(cls) {
        var w = document.createElement('div'); w.className = 'ow-wrap ow-w-' + cls; w.setAttribute('aria-hidden', 'true');
        var l = document.createElement('div'); l.className = 'ow-layer ow-' + cls; l.innerHTML = '<div class="ow-strip"></div>';
        w.appendChild(l); host.appendChild(w); s.wraps.push(w); return l;
      }
      this.back = mk('back'); this.front = mk('front');
      this.flash = document.createElement('div'); this.flash.className = 'ow-flash'; host.appendChild(this.flash);
      this.host = host; this.mounted = true;
      try { var i = new Image(); i.src = IMG; } catch (e) {}
      window.addEventListener('resize', function () { s._geo(); });
      this._geo();
    },
    /* Medidas en píxeles: tablero (host), ventana, tamaño de cada repetición y hileras de olas */
    _geo: function () {
      if (!this.mounted) return;
      var h = this.host.getBoundingClientRect(), lw = h.width, lh = h.height;
      if (!lw || !lh) return;
      var vw = Math.max(window.innerWidth || 0, lw), vh = Math.max(window.innerHeight || 0, lh);
      var ox = (vw - lw) / 2, oy = (vh - lh) / 2;                   // cuánto sobresale la ventana por cada lado del tablero
      var tw = lw / TILES, th = tw * R;
      this.geo = { vw: vw, vh: vh, tw: tw, th: th };
      var stripW = tw * (Math.ceil(vw / tw) + 2), stripH = vh * 1.3 + th, rows = Math.ceil(stripH / (th * STEP)) + 1;
      var bg = [], k;
      for (k = rows - 1; k >= 0; k--)                               // las hileras de abajo se pintan encima de las de arriba
        bg.push('url("' + IMG + '") ' + ((k % 2) ? tw * 0.5 : 0).toFixed(1) + 'px ' + (k * th * STEP).toFixed(1) + 'px/' + tw.toFixed(1) + 'px ' + th.toFixed(1) + 'px repeat-x');
      bg.push('linear-gradient(' + FILL + ',' + FILL + ') 0 ' + (th * 0.45).toFixed(1) + 'px/100% 100% no-repeat');
      var bgs = bg.join(',');
      var holes = 'radial-gradient(ellipse ' + (lw * .10) + 'px ' + (lh * .095) + 'px at ' + (ox + lw * .215) + 'px ' + (oy + lh * .10) + 'px,transparent 62%,#000 100%),'
                + 'radial-gradient(ellipse ' + (lw * .105) + 'px ' + (lh * .09) + 'px at ' + (ox + lw * .792) + 'px ' + (oy + lh * .895) + 'px,transparent 62%,#000 100%)';
      this.wraps.forEach(function (w) {
        w.style.left = -ox + 'px'; w.style.top = -oy + 'px'; w.style.width = vw + 'px'; w.style.height = vh + 'px';
        w.style.setProperty('--tw', tw + 'px'); w.style.setProperty('--th', th + 'px');
        w.style.webkitMaskImage = w.style.maskImage = holes; w.style.webkitMaskComposite = 'source-in'; w.style.maskComposite = 'intersect';
        var st = w.firstChild.firstChild; st.style.width = stripW + 'px'; st.style.height = stripH + 'px'; st.style.background = bgs;
      });
      this.flash.style.left = -ox + 'px'; this.flash.style.top = -oy + 'px'; this.flash.style.width = vw + 'px'; this.flash.style.height = vh + 'px';
      this._lv(this.lv, true);
    },
    _lv: function (v, now) {
      this.lv = v; var g = this.geo; if (!g) return;
      var b = this.back, f = this.front;
      function y(x) { return (g.vh * (1 - x * 1.05)).toFixed(1) + 'px'; }
      if (now) { b.style.transition = f.style.transition = 'none'; }
      b.style.setProperty('--y', y(v - 0.035)); f.style.setProperty('--y', y(v + 0.012));
      if (now) { void b.offsetWidth; b.style.transition = f.style.transition = ''; }
    },
    _cls: function (a, b) { var s = this; [s.back, s.front].forEach(function (l) { if (a) l.classList.add(a); if (b) l.classList.remove(b); }); },
    _later: function (f, ms) { this.timers.push(setTimeout(f, ms)); },
    _show: function (on) {
      this.back.classList.toggle('on', on); this.front.classList.toggle('on', on);
      this.host.classList.toggle('ow-vis', on);                      // mientras hay agua, el tablero deja ver el agua más allá de sus bordes
    },
    set: function (v) {
      this.want = v || 0;
      if (!this.mounted || this.busy || v === this.cur) return;
      this.cur = v;
      if (v > 0) { this._geo(); this._show(true); var s = this; requestAnimationFrame(function () { s._lv(v); }); }
      else { this._lv(0); var s2 = this; this._later(function () { if (!s2.busy && s2.want === 0) s2._show(false); }, 1700); }
    },
    hit: function () {
      if (!this.mounted) return; var s = this;
      this.timers.forEach(clearTimeout); this.timers = []; this.busy = true;
      this._geo(); this._show(true); this._cls(null, 'ow-drain'); this._cls('ow-rush');
      requestAnimationFrame(function () { s._lv(1.18); });                     // la ola sube de golpe y lo cubre todo
      this._later(function () {                                                // impacto
        s.flash.classList.remove('go'); void s.flash.offsetWidth; s.flash.classList.add('go');
        s.host.classList.add('ow-shake'); setTimeout(function () { s.host.classList.remove('ow-shake'); }, 650);
      }, 760);
      this._later(function () { s._cls('ow-drain', 'ow-rush'); s._lv(0); }, 1900);   // se retira despacio
      this._later(function () {
        s._cls(null, 'ow-drain'); s.busy = false; s.cur = -1; s._show(false); s.set(s.want);
      }, 1900 + 3400);
    },
    reset: function () {
      if (!this.mounted) return;
      this.timers.forEach(clearTimeout); this.timers = []; this.busy = false; this.cur = -1; this.want = 0;
      this._cls(null, 'ow-rush'); this._cls(null, 'ow-drain');
      this._lv(0, true); this._show(false);
    }
  };
  window.OlaWater = W;
})();
