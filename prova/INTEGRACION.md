# Integración con Supabase — La Forja de los Anillos

> Desde diciembre de 2026 el juego está repartido en `css/` y `js/juego/` (ver `LEEME-OPTIMIZACION.md`). Los ganchos siguen siendo los mismos; abajo se indica dónde están ahora.

Base: `index-prototipo-tablero-v40`. Diseño, mecánicas, cartas y tablero sin cambios.

## 1. Estructura del repositorio (GitHub Pages)
```
index.html            <- el juego (v40 + 7 ganchos [SUPABASE-HOOK])
css/auth.css          <- estilos de ventanas/insignia (solo auth)
js/auth.js            <- tu archivo, SIN modificar (solo clave publishable)
js/game-bridge.js     <- interfaz estable window.GameBridge (script clásico)
js/persistence.js     <- SAVE <-> tablas de Supabase
js/auth-ui.js         <- registro, login, logout, recuperación, migración
supabase/schema.sql   <- tu esquema
supabase/migration_001.sql
```
Las imágenes del juego siguen donde estaban (mismas rutas que en v40).

## 2. Puesta en marcha
1. Supabase → SQL Editor: ejecuta `schema.sql` y después `migration_001.sql` (idempotente; añade `points` y `selected_deck`, restringe qué columnas puede actualizar el cliente e impide nicknames duplicados sin distinguir mayúsculas).
2. Authentication → URL Configuration: Site URL `https://theringsofpower.github.io` y añade la misma URL en Redirect URLs.
3. Authentication → Providers → Email: deja **Confirm email activado**. Para jugar nada más registrarse activa **"Allow unverified email sign-ins"**: el usuario recibe sesión pero `email_confirmed_at` sigue vacío hasta que pulse el enlace. Si lo dejas desactivado, tras registrarse se muestra "Revisa tu correo" y puede jugar en modo prueba mientras tanto.
4. Sube todo al repo y activa GitHub Pages. Nunca pongas la clave `service_role`/secret en el repo.

## 3. Cómo se comporta
- **Modo prueba (invitado):** no se guarda NADA en el navegador. Empieza con 2.200 puntos cada vez.
- **Con cuenta:** puntos, cartas, mazos, mazo activo y victorias/derrotas se guardan en Supabase (con 0,7 s de retardo, reintento automático si falla la red, y aviso al cerrar si hay cambios pendientes). El punto de la insignia indica: verde guardado, ámbar guardando, rojo error.
- **Migración:** si había progreso en `anillos_guardado`, al entrar se ofrece subirlo a la cuenta (si ya hay datos en la nube, se elige cuál conservar con doble confirmación). Se crea copia `anillos_guardado_backup_<fecha>` y **el guardado antiguo nunca se borra**. Cartas con ids inexistentes se descartan.
- Cartas nunca se borran de la nube desde el cliente; mazos con cartas desconocidas se dejan intactos.
- Varios dispositivos a la vez: gana el último que guarda.

## 4. Qué puede modificar el cliente (importante)
Gracias a RLS cada jugador solo accede a **sus** filas, pero dentro de ellas el navegador puede escribir: sus puntos, sus cartas, sus mazos, victorias/derrotas y su nickname. **Esto NO es un sistema anti-trampas**: un jugador con conocimientos podría darse puntos o cartas. Es aceptable para esta primera versión; la validación en servidor (funciones/Edge Functions que decidan resultado de partida, compras y recompensas) llegará con las partidas online competitivas.

## 5. Mantener la integración cuando se actualice el juego
Dile a Claude: *"Mantén intactos todos los bloques `[SUPABASE-HOOK n]` y el contrato de `GameBridge`; no uses localStorage para guardar."*
Dónde están los ganchos ahora: 0 y 6 en `index.html`; 1, 2 y 3 en `js/juego/sobres.js`; 4 en `js/juego/mazos.js`; 5 en `js/juego/tablero.js`; SOUND-HOOK 2 en `martillo.js`, 3 en `partida.js` y 4 en `tablero.js`.
Lista original: 0 (head: css + game-bridge.js), 1 (SAVE inicial y `saveGame` → `GameBridge.notifySave`), 2 (`enterMenuCinematic` / `startGuestGame`), 3 (botones LOGIN/REGISTER sin onclick), 4 (id de mazo nuevo), 5 (fin de partida → `GameBridge.onGameEnd`), 6 (módulo `auth-ui.js` antes de `</body>`).
El juego debe seguir exponiendo estos globales: `SAVE`, `saveGame`, `updateBal`, `show`, `byId`, `PUNTOS_INICIO`, `E`, `SAVE_KEY`, `enterMenuCinematic`, `startGuestGame`. Si algo falta, `GameBridge.selfCheck()` lo avisa en la consola del navegador (F12) al cargar.
Si cambia la forma de `SAVE` (campos nuevos), hay que ampliar `persistence.js` y el esquema SQL; si no, esos campos simplemente no se guardan en la nube.

## 6. Limitaciones conocidas
- supabase-js se carga desde esm.sh; si no está disponible el juego sigue funcionando en modo prueba y avisa.
- Probado con un Supabase simulado, no con el real (ver mensaje de entrega).

## 7. Sonido
`js/sound.js` (script clásico, independiente de Supabase) gestiona todos los sonidos y se engancha observando el HTML: bucle de forja y bienvenida diaria al mostrarse `#menu`, transición al pulsar la forja (`#lid`), victoria/derrota al aparecer `#result`. El martillo lo llama el juego con `GameSound.hammer('click'|'final')` ([SOUND-HOOK 2]). Combate y cartas: `fx()` y `play()` avisan a `GameSound.fx` y `GameSound.card` ([SOUND-HOOK 3] y [SOUND-HOOK 4]); el cambio de carta en la mano se detecta solo en `#gH`. El script se carga con [SOUND-HOOK 1]. Los archivos se leen de la carpeta `sounds/` del propio sitio; la música va en streaming.

## 8. Códigos regalo
`js/codes.js` (script clásico, [CODES-HOOK 1]): botón en la pantalla Personaje y ventana para canjear. Los códigos están guardados como huella SHA-256 con sal, no en claro (esto los oculta de una lectura casual, pero no es seguridad real: todo corre en el navegador). Cada código se canjea una vez por cuenta; los ya canjeados se guardan en `player_progress.redeemed_codes` (ejecutar `supabase/migration_003.sql` ANTES de subir `persistence.js`). En modo prueba no se guarda nada, así que se pueden volver a canjear en cada visita.

## 9. Pantalla horizontal
`js/orientation.js` ([ORIENT-HOOK 1]): en móviles/tabletas en vertical (pantalla táctil) tapa el juego con el aviso "Gira tu teléfono". En ordenador no aparece nunca.

## 10. Traducción (castellano / català / English)
`js/i18n.js` ([I18N-HOOK 1]) + `js/lang/ca.js` y `js/lang/en.js`. El juego se queda escrito en castellano; el módulo traduce en vivo el texto que aparece (nodos de texto y placeholder/title/aria-label/alt) con un diccionario de pares `["castellano","traducción"]`. Los huecos `{n}` (número) y `{x}` (texto/nombre) se escriben en la traducción como `{1}`, `{2}`…
- Idioma: `?lang=ca` > `localStorage.rop_lang` > idioma del navegador > castellano. Selector 🌐 en la pantalla PERSONAJE (recarga la página al cambiar).
- Para corregir una traducción: editar el par en `ca.js`/`en.js` (las frases más largas tienen prioridad sobre las cortas). Si falta algo, simplemente se ve en castellano.
- Al añadir textos o cartas nuevas al juego, añade su par a los dos diccionarios.
- Las páginas legales y las imágenes (p. ej. el texto impreso en los sobres) siguen en castellano.
- Traducción automática: pendiente de revisión humana.

## 11. Cuentas antiguas vs nuevas
Las cuentas nuevas y el invitado no tienen cartas de serie (el invitado recibe todas las de Elfos como regalo). Las cuentas que ya existían se marcan con `legacy-base-v1` en `redeemed_codes` (ejecutar `supabase/migration_004.sql` UNA vez) y siguen contando las cartas base de los Elfos como suyas.
