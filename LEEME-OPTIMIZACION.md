# La Forja de los Anillos: versión optimizada

## Cómo publicarla
1. Haz una copia o una rama del repositorio actual.
2. Sube el contenido del ZIP a la raíz de `theringsofpower.github.io`, sustituyendo lo que coincida.
3. No borres nada todavía. `banners/` sigue en uso (imagen al compartir el enlace). Las carpetas antiguas de PNG/JPG ya no las usa el juego.
4. Abre la web, entra con tu cuenta y juega una partida para comprobar que se guarda.

Para probar en tu ordenador: `python3 -m http.server` dentro de la carpeta y abre `http://localhost:8000`.

## Dónde está cada cosa
| Quiero cambiar | Archivo |
|---|---|
| Cartas, textos, estadísticas, imágenes | `js/juego/cartas.js` |
| Reglas e IA | `js/juego/partida.js` |
| Cómo se dibuja el tablero | `js/juego/tablero.js` |
| Mazos / sobres / álbum / visor | `mazos.js`, `sobres.js`, `album.js`, `visor.js` |
| Menú de la forja | `js/juego/forja.js` |
| Móvil | `js/juego/movil.js` |
| Mejoras añadidas | `js/juego/mejoras.js` y `css/mejoras.css` |
| Estilos | `css/game.css` |

## Al hacer cambios
- **Imágenes nuevas:** en WebP, dentro de `img/`, y su nombre en la tabla `RETRATOS` de `cartas.js`.
- **Código o estilos:** cambia el número `?v=` en `index.html` para que todos reciban la versión nueva.
- **Quitar las mejoras:** borra de `index.html` las líneas de `mejoras.js` y `mejoras.css`. El juego funciona igual.
- **Textos nuevos:** añade su par en `js/lang/ca.js` y `js/lang/en.js`.

## La expansión
| Qué | Archivo |
|---|---|
| Poderes de líder y modos de duelo | `js/juego/poderes.js` |
| IA difícil | `js/juego/ia.js` |
| La Senda (capítulos, reglas, premios, límites de turnos) | `js/juego/senda.js` |
| Gestas y encargos del día | `js/juego/gestas.js` |
| Arrastrar, flecha, previsión y resumen | `js/juego/duelo.js` |
| Curva de maná y completar mazo | `js/juego/taller.js` |
| IA difícil del duelo rápido (ensaya jugadas) | `js/juego/estratega.js` |
| Forja de cartas (costes, mithril) | `js/juego/yunque.js` |
| Probabilidades de los sobres (`PESO`) | `js/juego/sobres.js` |
| Cartas neutrales (reglas, IA, frecuencia en sobres) | `js/juego/neutrales.js` |
| Frases del líder (emotes) | `js/juego/emotes.js` |
| Expedición y selector de modos | `js/juego/expedicion.js` |
| Personaje y mazo desde la Senda, fundido entre modos | `js/juego/equipo.js` |
| Tableros (precio, nombres) | `js/juego/tableros.js`, imágenes en `img/tableros/` |
| Amigos, solicitudes y marcador de duelos | `js/juego/amigos.js` + `supabase/migration_004_amigos.sql` y `migration_005_solicitudes.sql` |
| Temporada: niveles, premios y precio del pase | `js/juego/pase.js` (`TEMP`, `FILAS`, `PRECIO`) |
| Fundas · portadas de mazo (marcos y fotos) · celebraciones | `js/juego/fundas.js` · `js/juego/marcos.js` · `js/juego/fiesta.js` |
| Cartas que solo da el pase | `DEL_PASE` en `cartas.js`, reglas en `premios.js` |
| Personajes por desbloquear (precio y retos) | `js/juego/personajes.js` |
| Menús de Modos y Cartas | `css/menus.css`, imágenes en `img/salas/` |
| Losa entre la forja y las salas | `losa()` en `js/juego/pantallas.js`, `#losaI/#losaD` en `css/salas.css` |
| Perfil, títulos, cartas favoritas, sala de Cartas y presentación del duelo | `js/juego/perfil.js` |
| Tutorial (pasos y textos) | `js/juego/tutorial.js` |
| Estilos | `css/expansion.css` |

- Añadir un capítulo: copia una línea de la tabla `SENDA`, con un `id` nuevo.
- Las reglas de siempre siguen en `partida.js`. Los módulos nuevos solo escuchan sus avisos (`suceso(...)`).
- El progreso se guarda como etiquetas `x:...` dentro de `SAVE.codes` (columna `redeemed_codes`). No hace falta cambiar la base de datos si ya tienes esa columna.

## Salas sin scroll
Todas las secciones caben enteras en la pantalla. `css/salas.css` da la estructura común y `js/juego/salas.js` reparte el contenido:
`crearPaginas(caja, opciones, ficha, tras)` busca el tamaño más grande con el que cabe todo y, si quedaría ilegible, lo parte en páginas (flechas, puntos, rueda, teclas ← → o deslizar). Al añadir cartas nuevas no hay que tocar nada.

## Móvil
`css/movil.css` y `js/juego/movil.js`: la mano está siempre a la vista bajo el tablero (tocar = ver en grande, arrastrar al tablero = jugar). Las reglas siguen en un solo sitio: la mano del móvil solo pulsa la carta de `#gH`.

## Espectáculo
`js/juego/epica.js` y `css/epica.css`: entradas de legendarias, golpes, muertes y final. Solo adorno: si se quitan, el juego funciona igual. Una legendaria nueva ya tiene su entrada; para darle un título propio, añade su número en `EPITETO` (y la traducción en `js/lang/`).

## Duelo con un amigo
`js/juego/red.js` y `css/red.css`. Une dos navegadores con un código sobre un canal público de Supabase Realtime (Realtime › Settings › «Allow public access», activado de serie). No usa tablas. Quien tiene el turno calcula y envía el estado; cada jugada se confirma y se repite hasta que llega. No da puntos, gestas ni victorias.
Si se añade una carta que invoque una ficha nueva, hay que añadir la ficha a `TOK`.

## Portada nueva (25-12-2026)
- Imágenes en `img/portada/`, estilo en `css/portada.css`, comportamiento en `js/juego/portada.js`; la entrada animada está en `enterMenuCinematic()` (`js/juego/sobres.js`).
- Las novedades del papel derecho se editan en `js/novedades.js` (la más nueva arriba, en los tres idiomas).
- Duelo con un amigo: solo para jugadores con sesión iniciada (crear y unirse); el otro se une con el enlace o el código (`js/juego/red.js`).

## Nazgûl (26-12-2026)
- Cartas 55-79 en `js/juego/cartas.js`; reglas, objetivos e IA de la facción en `js/juego/nazgul.js`; efectos visuales en `css/nazgul.css`.
- Sobres (`img/sobres/sobre_*_nueve.webp`) y retrato (`img/pfps/pfp_nazgul.webp`): del autor. Montados con sus cartas: `img/creamazo/mazo_nueve.webp`, `img/fondos/fondo_gundabad.webp`.

## Apertura de sobres (26-12-2026)
- `js/juego/apertura.js` y `css/apertura.css`. La línea por donde se rasga (`RASGADO`) es la misma en todos los sobres de 740×1141: si uno nuevo se rasga por otro sitio, hay que ajustarla.

## Harfoots (26-12-2026)
- Cartas 80-109 (la 88, Gandalf, no es de la colección: es una ficha en la que se convierte El Extraño). Reglas e IA en `js/juego/harfoots.js`; efectos en `css/harfoots.css`.
- Magia necesaria para despertar a Gandalf (hechizos y poder de El Extraño): `HECHIZOS_GANDALF` (si se cambia, cambiar también el texto de la carta 87 y sus traducciones). `mezcla()` baraja dejando a El Extraño en la mano inicial.
- Sobres y retrato: del autor. Montados con sus cartas: `img/creamazo/mazo_harfoots.webp`, `img/fondos/fondo_harfoots.webp`.

## Premios de la Senda (27-12-2026)
- Cartas 110-112, facción `TM` («Tierra Media»): reglas y entrega en `js/juego/premios.js`; marco y dorso propios en `img/frames/*_premio.webp`. Una por cada 8 capítulos de `SENDA`. Caben en cualquier mazo (1 copia), no salen en sobres ni se forjan y no cuentan para la gesta de tener todas.
- El administrador recibe al entrar todas las cartas al máximo (`coleccionAdmin`).
