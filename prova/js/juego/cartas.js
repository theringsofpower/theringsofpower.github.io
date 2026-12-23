/* ---------- Imágenes ----------
   Todas las imágenes viven en la carpeta img/ (WebP), con la misma estructura de siempre:
   img/mazo_elfos/…, img/frames/…, img/fondos/… Para cambiar un retrato o añadir una carta
   basta con editar esta tabla (id -> archivo dentro de img/).
   Las cartas sin entrada aquí aparecen como hueco vacío en el álbum. */
const IMG_DIR = 'img/';
const RETRATOS = {
  1:'mazo_elfos/mirdania_1.webp',          2:'mazo_elfos/anillos_elficos.webp',
  3:'mazo_elfos/arbol_lindon_1.webp',      4:'mazo_elfos/guardia_lindon.webp',
  5:'mazo_elfos/arquero_eregion_1.webp',   6:'mazo_elfos/daga_finrod.webp',
  7:'mazo_elfos/arondir_1.webp',           8:'mazo_elfos/celeborn_1.webp',
  9:'mazo_elfos/cirdan_1.webp',           10:'mazo_elfos/celebrimbor_1.webp',
 11:'mazo_elfos/Elrond_comun.webp',       12:'mazo_elfos/galadriel_comun.webp',
 13:'mazo_elfos/gil_galad_1.webp',
 14:'Mazo_Oscuro/Explorador_uruk.webp',    15:'Mazo_Oscuro/waldreg_1.webp',
 16:'Mazo_Oscuro/emboscador_uruk.webp',   17:'Mazo_Oscuro/glug_1.webp',
 18:'Mazo_Oscuro/marnukh_1.webp',         19:'Mazo_Oscuro/bruto_orco.webp',
 20:'Mazo_Oscuro/hoja_oscura_1.webp',     21:'Mazo_Oscuro/balrog_1.webp',
 22:'Mazo_Oscuro/damrod_1.webp',          23:'Mazo_Oscuro/khamul.webp',
 24:'Mazo_Oscuro/adar_1.webp',            25:'Mazo_Oscuro/dark_mage_1.webp',
 26:'Mazo_Oscuro/sauron_1.webp',
 'orco':'Mazo_Oscuro/bruto_orco.webp', // Retrato provisional para el token Orco de Mordor invocado por Adar/Sauron.
 27:'mazo_enanos/Canto_a_la_montana_1.webp',
 28:'mazo_enanos/Durin_III_1.webp',
 29:'mazo_enanos/Durin_IV_1.webp',
 30:'mazo_enanos/Enano_Guardian_1.webp',
 31:'mazo_enanos/Gerda_1.webp',
 32:'mazo_enanos/Lady_Freyja_1.webp',
 33:'mazo_enanos/bruto_enano.webp',
 34:'mazo_enanos/disa_1.webp',
 35:'mazo_enanos/gamli_1.webp',
 36:'mazo_enanos/guerreras_enanas.webp',
 37:'mazo_enanos/khazad_dum_1.webp',
 38:'mazo_enanos/narvi_1.webp',
 39:'mazo_enanos/thrain_1.webp',
 40:'mazo_numenor/miriel_1.webp',
 41:'mazo_numenor/pharazon_1.webp',
 42:'mazo_numenor/isildur_1.webp',
 43:'mazo_numenor/anarion_1.webp',
 44:'mazo_numenor/barcos_combate_1.webp',
 45:'mazo_numenor/galera_numenoreana.webp',
 46:'mazo_numenor/guardia_numenor.webp',
 47:'mazo_numenor/gusano_marino.webp',
 48:'mazo_numenor/puerto_armenelos.webp',
 49:'mazo_numenor/palantir.webp',
 50:'mazo_numenor/Narsil_1.webp',
 51:'mazo_numenor/favor_earendil.webp',
 52:'mazo_numenor/gran_expedicion.webp',
 53:'mazo_numenor/gran_ola_lenticular_1.webp',
 54:'mazo_numenor/barco_explorador.webp'
};
// Marcos (carpeta frames): uno por rareza, delante y detrás
const RAREZA = {'Común':'comun','Rara':'rara','Élite':'elite','Legendaria':'legendaria'};
RETRATOS['dwarf-token'] = RETRATOS[36];
RETRATOS['marinero'] = 'mazo_numenor/marinero_invoc.webp';   // Token Marinero 1/2 (solo aparece al ser invocado; no está en la colección)
/* Carta lenticular: tres imágenes que se mezclan según el ángulo (arrastrando en la vista ampliada) o solas, en bucle lento. */
const LENTICULAR = {53:[1,2,3].map(n => IMG_DIR + 'mazo_numenor/gran_ola_lenticular_' + n + '.webp')};
const IMG = {
  retrato: id => RETRATOS[id] ? IMG_DIR + RETRATOS[id] : '',
  efecto:  IMG_DIR + 'effects/guard_effect.webp',
  embestida: IMG_DIR + 'effects/effect_embestida.webp',
  marco:   r => `${IMG_DIR}frames/marco_carta_${RAREZA[r]}.webp`,
  dorso:   r => `${IMG_DIR}frames/posterior_${RAREZA[r]}.webp`,
  marcoCarta: c => c.especial ? IMG_DIR + 'frames/marco_carta_especial_numenor.webp' : IMG.marco(c.rareza),
  dorsoCarta: c => c.especial ? IMG_DIR + 'frames/posterior_especial_numenor.webp' : IMG.dorso(c.rareza),
  sobre:              IMG_DIR + 'sobres/sobre_cerrado.webp',
  sobreAbierto:       IMG_DIR + 'sobres/sobre_abierto.webp',
  sobreOscuro:        IMG_DIR + 'sobres/sobre_cerrado_oscuro.webp',
  sobreAbiertoOscuro: IMG_DIR + 'sobres/sobre_abierto_oscuro.webp',
  sobreEnanos:        IMG_DIR + 'sobres/sobre_cerrado_enanos.webp',
  sobreAbiertoEnanos: IMG_DIR + 'sobres/sobre_abierto_enanos.webp',
  sobreNumenor:       IMG_DIR + 'sobres/sobre_cerrado_numenor.webp',
  sobreAbiertoNumenor:IMG_DIR + 'sobres/sobre_abierto_numenor.webp'
};

/* id, nombre, bando, tipo, rareza, coste, atk, vid, etiquetas, detalle */
const E = 'Elfos', O = 'Fuerzas Oscuras', D = 'Enanos', N = 'Númenor';
const SHIPS = new Set([44, 45, 54]);   // Barcos: Barcos de Combate, Galera Númenóreana y Barco Explorador
const CARDS = [
[1,'Mirdania',E,'Unidad','Común',1,1,2,['ENTRADA'],'[Entrada: tus Guardias aliados obtienen +2 ATQ (+2/0).'],
[2,'Los Tres Anillos Élficos',E,'Mejora','Élite',3,'','',['SINERGIA'],'[Sinergia: si los lleva Galadriel, Gil-galad o Círdan, +2/+2. Si los lleva otro Elfo, +0/+1.]'],
[3,'El Gran Árbol de Lindon',E,'Hechizo','Rara',3,'','',[],'Cura 1 VIDA a tus aliados Elfos y roba 1 carta.'],
[4,'Guardia de Lindon',E,'Unidad','Rara',3,2,6,['GUARDIA','SINERGIA'],'+0/+1 por cada otro Elfo aliado.'],
[5,'Arquero élfico de Eregion',E,'Unidad','Rara',3,2,4,[],'Al atacar a una unidad, inflige 1 de daño a las dos enemigas adyacentes.'],
[6,'La daga de Finrod',E,'Mejora','Élite',2,'','',['SINERGIA'],'[Sinergia: si la lleva Galadriel, +2/+1. Si la lleva otro Elfo, +0/+1.]'],
[7,'Arondir',E,'Unidad','Élite',4,4,4,['EMBESTIR'],'[Embestir: puede atacar el turno en que entra.]'],
[8,'Celeborn',E,'Unidad','Élite',4,3,5,['ENTRADA','SINERGIA'],'[Entrada: tus otros Elfos obtienen +1/+1.] [Sinergia: +1/+1 si Galadriel está en el campo.]'],
[9,'Círdan',E,'Unidad','Élite',4,3,5,['ENTRADA'],'[Entrada: roba 2 cartas.]'],
[10,'Celebrimbor',E,'Unidad','Élite',5,3,6,['ENTRADA','SINERGIA'],'[Sinergia: obtiene +2/+2 si Mirdania está en tu campo cuando entra.]'],
[11,'Elrond',E,'Unidad','Legendaria',5,3,7,[],'Al final de tu turno, cura 1 VIDA a tus demás aliados.'],
[12,'Galadriel',E,'Unidad','Legendaria',6,4,7,['ENTRADA','ULTIMO_ALIENTO'],'[Entrada: tus otros Elfos en el campo obtienen +1/+1.] [Último aliento: vuelve a tu mano una vez por partida.]'],
[13,'Gil-galad',E,'Unidad','Legendaria',6,5,8,['GUARDIA','REPRESALIA'],'[Guardia] [Represalia: hace 1 de daño al atacante si sobrevive al golpe.]'],
[14,'Explorador Uruk',O,'Unidad','Común',1,2,2,['ENTRADA'],'[Entrada: hace 1 de daño a un enemigo.]'],
[15,'Waldreg',O,'Unidad','Común',2,2,3,['SINERGIA'],'[Sinergia: +1 DEF si controlas otro aliado oscuro.]'],
[16,'Emboscador Uruk',O,'Unidad','Común',2,2,2,['ENTRADA'],'[Entrada: hace 1 de daño a un enemigo.]'],
[17,'Glûg',O,'Unidad','Rara',3,3,4,['SINERGIA'],'[Sinergia: +2 DEF si Adar u otro aliado oscuro está en el campo.]'],
[18,'Marnûkh',O,'Unidad','Rara',3,3,4,['SINERGIA'],'[Sinergia: +2 DEF si hay otro Orco o una carta herida en el campo.]'],
[19,'Bruto orco',O,'Unidad','Rara',3,3,4,['SINERGIA'],'[Sinergia: +1 DEF si controlas al menos otros dos Orcos.]'],
[20,'Hoja negra',O,'Mejora','Rara',2,'','',[],'Mejora: concede +1 ATQ y +1 VIDA. El daño sobrante al destruir una unidad se hace al líder enemigo.'],
[21,'Balrog',O,'Unidad','Élite',5,5,6,['ENTRADA'],'[Entrada: hace 2 de daño a un enemigo.]'],
[22,'Damrod',O,'Unidad','Élite',5,4,7,['GUARDIA','REPRESALIA'],'[Guardia] [Represalia: hace 1 de daño al atacante si sobrevive al golpe.]'],
[23,'Khamûl',O,'Unidad','Élite',5,5,5,['SINERGIA'],'[Sinergia: +1 DEF si el rival tiene alguna carta herida.]'],
[24,'Adar',O,'Unidad','Élite',6,5,7,['ENTRADA'],'[Entrada: invoca dos Orcos de Mordor 2/2 con Guardia.]'],
[25,'El Mago Oscuro',O,'Unidad','Legendaria',6,5,6,['ENTRADA'],'[Entrada: elige una carta del tablero rival. Queda cansada y no puede atacar durante su próximo turno.]'],
[26,'Sauron',O,'Unidad','Legendaria',7,7,9,['ULTIMO_ALIENTO'],'[Último aliento: invoca un Orco de Mordor 2/2.]']
 ,[27,'Canto a la Montaña',D,'Unidad','Rara',2,1,4,['ENTRADA'],'[Entrada: tus otros Enanos obtienen +0/+1.]'],
[28,'Durin III',D,'Unidad','Legendaria',6,5,8,['GUARDIA','SINERGIA'],'[Guardia] [Sinergia: +1 DEF por cada otro Enano aliado.]'],
[29,'Durin IV',D,'Unidad','Legendaria',6,6,7,['ENTRADA'],'[Entrada: tus otros Enanos obtienen +1/+1.]'],
[30,'Enano Guardián',D,'Unidad','Común',2,1,5,['GUARDIA','SINERGIA'],'[Guardia] [Sinergia: +0/+1 por cada otro Enano aliado, sin límite.]'],
[31,'Gerda',D,'Unidad','Común',2,2,3,['ENTRADA'],'[Entrada: cura 2 VIDA a otro aliado.]'],
[32,'Lady Freyja',D,'Unidad','Élite',4,3,5,['SINERGIA'],'[Sinergia: +1/+1 si tienes otro Enano en el campo.]'],
[33,'Bruto enano',D,'Unidad','Rara',3,4,4,['SINERGIA'],'[Sinergia: +2 DEF si tienes otro Enano herido.]'],
[34,'Disa',D,'Unidad','Élite',4,2,5,['ENTRADA'],'[Entrada: roba 1 carta.]'],
[35,'Gamli',D,'Unidad','Rara',4,4,4,['EMBESTIR'],'[Embestir: puede atacar el turno en que entra.]'],
[36,'Guerreras enanas',D,'Unidad','Élite',3,3,4,['ENTRADA'],'[Entrada: invoca dos Guerreras 1/1.]'],
[37,'Khazad-dûm',D,'Unidad','Legendaria',5,0,9,['GUARDIA','SINERGIA'],'[Guardia] [Sinergia: tus otros Enanos obtienen +0/+1.]'],
[38,'Narvi',D,'Unidad','Rara',3,2,4,['ENTRADA'],'[Entrada: concede +1/+1 a otro Enano aliado.]'],
[39,'Thráin',D,'Unidad','Élite',5,5,6,['ULTIMO_ALIENTO'],'[Último aliento: roba 1 carta y tus otros Enanos obtienen +0/+1.]'],
[40,'Míriel',N,'Unidad','Legendaria',5,2,6,['ENTRADA','SINERGIA'],'[Entrada: cura 2 VIDA a tus unidades.] [Sinergia: tus barcos tienen +0/+1.]'],
[41,'Pharazôn',N,'Unidad','Legendaria',5,4,5,['SINERGIA'],'[Sinergia: tus barcos cuestan 1 menos. Cuando invocas un barco, Pharazôn gana +1 ATQ hasta el final del turno.]'],
[42,'Isildur',N,'Unidad','Legendaria',4,4,4,[],'Cuando muere un barco aliado, Isildur gana +2 ATQ de forma permanente.'],
[43,'Anárion',N,'Unidad','Élite',3,3,4,['ENTRADA','SINERGIA'],'[Entrada: si controlas un barco, robas 1 carta.] [Sinergia]'],
[44,'Barcos de Combate',N,'Unidad','Élite',4,3,5,['ENTRADA'],'[Entrada: inflige 2 de daño a una unidad enemiga.]'],
[45,'Galera Númenóreana',N,'Unidad','Legendaria',6,5,7,['ENTRADA'],'[Entrada: invoca un Marinero 1/2 si hay espacio.]'],
[46,'Guardia Númenóreana',N,'Unidad','Común',2,2,4,['SINERGIA','GUARDIA'],'[Sinergia: gana +1 ATQ si controlas un barco.] [Guardia]'],
[47,'Gusano Marino',N,'Unidad','Élite',5,5,4,['ENTRADA','EMBESTIR'],'[Entrada: inflige 2 de daño a una unidad enemiga.] [Embestir: puede atacar al entrar. Inflige doble daño a los barcos.]'],
[48,'Puerto de Armenelos',N,'Lugar','Élite',3,'','',['SINERGIA'],'[Sinergia: tus barcos cuestan 1 menos durante 4 turnos.]'],
[49,'Palantír',N,'Hechizo','Élite',2,'','',[],'Mira las 3 primeras cartas de tu mazo, elige una y coloca las otras dos al fondo.'],
[50,'Narsil',N,'Equipamiento','Legendaria',3,'','',[],'Equipa a Isildur: +3 ATQ y +1 VIDA.'],
[51,'Favor de Eärendil',N,'Hechizo','Rara',2,'','',[],'Cura 3 VIDA a una unidad aliada, o 5 si es un barco.'],
[52,'Gran Expedición',N,'Hechizo','Legendaria',5,'','',[],'Invoca 2 Marineros 1/2, o 3 si controlas un barco.'],
[54,'Barco Explorador',N,'Unidad','Común',2,1,3,['ENTRADA'],'[Entrada: busca un barco en tu mazo y añádelo a tu mano.]'],
[53,'La Gran Ola',N,'Cataclismo','Legendaria',6,'','',['SINERGIA'],'[Sinergia: cuenta atrás de 5 turnos. Después, destruye todas las unidades del campo, pero todos los barcos se quedan con 1 VIDA.]']
].map(([id,nombre,bando,tipo,rareza,coste,atk,vid,tags,detalle]) => ({id,nombre,bando,tipo,rareza,coste,atk,vid,tags,detalle}));
CARDS.find(c => c.id === 53).especial = true;   // La Gran Ola: marco delantero/posterior especial de Númenor y retrato lenticular

/* ---------- Descripción de efectos ---------- */
const EFECTOS = {
  ENTRADA:'Se activa una sola vez cuando la criatura o personaje entra en el campo.',
  'ULTIMO ALIENTO':'Se activa cuando la criatura o personaje es destruido.',
  ULTIMO_ALIENTO:'Se activa cuando la criatura o personaje es destruido.',
  REPRESALIA:'Se activa cuando recibe daño de un ataque y sobrevive.',
  SINERGIA:'Mejora los valores si se cumple la condición indicada de aliados u objetos clave.',
  GUARDIA:'Mientras esté activa, los enemigos deben atacar primero a esta unidad.',
  EMBESTIR:'Puede atacar el mismo turno en que entra en el campo; no entra cansada.'
};

/* ---------- Render de carta ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const TAG_LABEL = {ENTRADA:'Entrada', ULTIMO_ALIENTO:'Último aliento', REPRESALIA:'Represalia', SINERGIA:'Sinergia', GUARDIA:'Guardia', EMBESTIR:'Embestir'};
/* El HTML de una carta solo depende de su id y de los valores que se pintan: se calcula una vez y se reutiliza. */
const cardCache = new Map();
function cardHTML(c){
  const k = [c.id, c.coste, c.atk, c.vid, c._c || '', c._a || '', c._h || ''].join('|');
  let h = cardCache.get(k);
  if (h === undefined){ if (cardCache.size > 1500) cardCache.clear(); cardCache.set(k, h = buildCardHTML(c)); }
  return h;
}
function buildCardHTML(c){
  const nameSize = Math.min(5.6, 72 / (c.nombre.length * 0.85));
  const effectNames = {Entrada:'ENTRADA', 'Último aliento':'ULTIMO_ALIENTO', Represalia:'REPRESALIA', Sinergia:'SINERGIA', Guardia:'GUARDIA', Embestir:'EMBESTIR'};
  const parsed = [...c.detalle.matchAll(/\[(Entrada|Último aliento|Represalia|Sinergia|Guardia|Embestir)(?::\s*([^\]]*))?\]/gi)];
  let sections = [];
  if (parsed.length) {
    for (const m of parsed) sections.push({tag:effectNames[m[1][0].toUpperCase()+m[1].slice(1)] || effectNames[m[1]], body:(m[2]||'').trim()});
    for (const tag of c.tags) if (!sections.some(x=>x.tag===tag)) sections.push({tag,body:''});
    sections.sort((a,b)=>c.tags.indexOf(a.tag)-c.tags.indexOf(b.tag));
  } else if (c.tags.length) {
    sections = c.tags.map((tag,i)=>({tag,body:i===c.tags.length-1?c.detalle.trim():''}));
  } else {
    sections = [{tag:'',body:c.detalle.trim()}];
  }
  const totalText = sections.reduce((n,x)=>n+x.body.length,0);
  const abSize = sections.length > 1 ? (totalText > 105 ? 3.45 : totalText > 65 ? 3.8 : 4.15) : (totalText > 105 ? 3.7 : totalText > 65 ? 4.0 : 4.35);
  const abilityHTML = sections.map(x => `<div class="ability-section">${x.tag ? `<strong class="tag" data-tag="${esc(x.tag)}" role="button" tabindex="0" aria-label="Explicación de ${esc(TAG_LABEL[x.tag] || x.tag)}">[${esc(TAG_LABEL[x.tag] || x.tag)}]</strong>` : ''}${x.body ? `<span>${esc(x.body)}</span>` : ''}</div>`).join('');
  const bando = c.bando === E ? 'ELFOS' : c.bando === D ? 'ENANOS' : c.bando === N ? 'NÚMENOR' : 'FUERZAS OSCURAS';
  const cls = (c.bando === E ? '' : c.bando === D ? 'dwarf' : c.bando === N ? 'numenor' : 'dark') + (c.especial ? ' especial' : '');
  const arte = LENTICULAR[c.id] ? `<div class="len">${LENTICULAR[c.id].map((u, n) => `<img class="l${n + 1}" draggable="false" src="${u}" alt="">`).join('')}</div>`
    : `<img class="portrait" draggable="false" src="${IMG.retrato(c.id)}" alt="" onerror="this.style.display='none';this.closest('.card').classList.add('noportrait')">`;
  return `<div class="card ${cls}"><div class="flip">
    <div class="face front">
      <div class="ph">${esc(c.nombre[0])}</div>
      ${arte}
      <img class="frame" draggable="false" src="${IMG.marcoCarta(c)}" alt="" onload="this.closest('.front').classList.add('fr')" onerror="this.style.display='none';this.closest('.card').classList.add('noframe');this.closest('.front').classList.add('fr')">
      <div class="name" style="font-size:${nameSize.toFixed(2)}cqw">${esc(c.nombre.toUpperCase())}</div>
      <div class="stat cost${c._c ? ' ' + c._c : ''}">${esc(c.coste)}</div>
      ${c.atk === '' ? '' : `<div class="stat attack${c._a ? ' ' + c._a : ''}">${esc(c.atk)}</div>`}
      ${c.vid === '' ? '' : `<div class="stat health${c._h ? ' ' + c._h : ''}">${esc(c.vid)}</div>`}
      <div class="meta">${bando} · ${esc(c.tipo.toUpperCase())}${SHIPS.has(c.id) ? ' · BARCO' : ''}</div>
      <div class="holo"></div>
      <div class="ability" style="font-size:${abSize}cqw">${abilityHTML}</div>
    </div>
    <div class="face back">
      <div class="bt">Los Anillos de Poder</div>
      <div class="holo"></div>
      <img draggable="false" src="${IMG.dorsoCarta(c)}" alt="" onerror="this.style.display='none'">
    </div>
  </div></div>`;
}
