/* ---------- Portada: las puertas de la forja ----------
   Lava al fondo, dos hojas de verja, el muro de piedra delante, y colgados de él los botones y los dos papeles.
   Al entrar (invitado o con cuenta) las hojas se deslizan detrás del muro y se cruza el arco hacia la forja. */
(() => {
  const ph = document.getElementById('prehome'), esc = document.getElementById('portEsc'); if (!ph || !esc) return;
  const r = Math.random, brasas = (n, cls, f) => { const b = document.createElement('div'); b.className = 'embers ' + cls; b.setAttribute('aria-hidden', 'true'); for (let i = 0; i < n; i++){ const e = document.createElement('i'); e.style.cssText = f(); b.appendChild(e); } return b; };
  esc.querySelector('.pLava').appendChild(brasas(34, 'lejos', () => `--x:${(r() * 100).toFixed(1)}%;--s:${(2 + r() * 4).toFixed(1)}px;--d:${(5 + r() * 7).toFixed(1)}s;--dl:${(-r() * 12).toFixed(1)}s;--dx:${((r() - .5) * 120).toFixed(0)}px`));
  const fuego = esc.querySelector('.pChispas');   // entre la verja y el muro: nada pasa por encima de la piedra
  fuego.appendChild(brasas(8, 'near', () => `--x:${(20 + r() * 60).toFixed(1)}%;--s:${(7 + r() * 11).toFixed(1)}px;--b:${(1.5 + r() * 2.5).toFixed(1)}px;--d:${(13 + r() * 12).toFixed(1)}s;--dl:${(-r() * 22).toFixed(1)}s;--dx:${((r() - .5) * 260).toFixed(0)}px`));
  fuego.appendChild(brasas(22, 'chispa', () => { const dx = (r() - .5) * 260; return `--x:${(r() * 100).toFixed(1)}%;--s:${(1.6 + r() * 2.2).toFixed(1)}px;--d:${(1.8 + r() * 2.6).toFixed(1)}s;--dl:${(-r() * 5).toFixed(1)}s;--dx:${dx.toFixed(0)}px;--r:${(dx / 8).toFixed(0)}deg`; }));

  /* Los dos papeles */
  const dlg = document.createElement('dialog'); dlg.className = 'pergamino'; dlg.id = 'pergamino'; document.body.appendChild(dlg);
  const lang = () => window.GameI18n ? GameI18n.lang() : 'es', VISTO = 'rop_novedad', clave = n => n.f + n.es.t + n.es.l.length;
  const abre = (titulo, html) => { dlg.setAttribute('aria-label', titulo); dlg.innerHTML = `<div class="pgTexto" tabindex="0"><h2>${titulo}</h2>${html}</div><button type="button" class="pgX">Cerrar</button>`; dlg.showModal(); dlg.firstChild.scrollTop = 0; snd('flip'); };
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.pgX')) dlg.close(); });
  document.getElementById('papelInfo').onclick = () => abre('Un juego hecho por fans', `
    <p>Creado por pasión a <em>Los Anillos de Poder</em> y al universo de <em>El Señor de los Anillos</em>.</p>
    <h3>Sin ánimo de lucro</h3><p>No se recauda dinero ni se realizan compras con dinero real. Todos los puntos y monedas son ficticios y se consiguen jugando.</p>
    <h3>No es oficial</h3><p>Es un proyecto de fans, sin finalidad comercial. No está afiliado ni respaldado por los titulares de los derechos, a quienes pertenecen los nombres, personajes e imágenes.</p>
    <p class="pgPie"><a href="legal/privacidad.html" target="_blank" rel="noopener">Privacidad</a> · <a href="legal/cookies.html" target="_blank" rel="noopener">Cookies</a> · <a href="legal/terminos.html" target="_blank" rel="noopener">Términos</a></p>`);
  const pn = document.getElementById('papelNovedades');
  let visto = ''; try { visto = localStorage.getItem(VISTO) || ''; } catch (e) {}
  pn.classList.toggle('nuevo', visto !== clave(NOVEDADES[0]));
  pn.onclick = () => {
    const l = lang(), f = new Intl.DateTimeFormat(l, {day:'numeric', month:'long', year:'numeric'});
    abre('Novedades', NOVEDADES.map(n => { const x = n[l] || n.es, [a, m, d] = n.f.split('-').map(Number); return `<article data-no-i18n><h3>${x.t}</h3><time datetime="${n.f}">${f.format(new Date(a, m - 1, d))}</time><ul>${x.l.map(i => `<li>${i}</li>`).join('')}</ul></article>`; }).join(''));
    pn.classList.remove('nuevo'); try { localStorage.setItem(VISTO, clave(NOVEDADES[0])); } catch (e) {}
  };
})();
