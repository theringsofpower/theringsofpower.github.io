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
 54:'mazo_numenor/barco_explorador.webp',
 55:'mazo_nazgul/nazganol_exploradores.webp',
 56:'mazo_nazgul/nazganol-messenger.webp',
 57:'mazo_nazgul/nazganol-hunter.webp',
 58:'mazo_nazgul/nazganol_caballero.webp',
 59:'mazo_nazgul/nazganol-rogue.webp',
 60:'mazo_nazgul/nazganol-threat.webp',
 61:'mazo_nazgul/nazganol_bruto.webp',
 62:'mazo_nazgul/nazganol-knight.webp',
 63:'mazo_nazgul/nazganol_lord_seeker.webp',
 64:'mazo_nazgul/naznagol_killer.webp',
 65:'mazo_nazgul/nazganol_sword_master.webp',
 66:'mazo_nazgul/nazganol_group.webp',
 67:'mazo_nazgul/masked.webp',
 68:'mazo_nazgul/fell_beast.webp',
 69:'mazo_nazgul/nazganol_trio.webp',
 70:'mazo_nazgul/naznanol_mask_1.webp',
 71:'mazo_nazgul/naznanol_mask_2.webp',
 72:'mazo_nazgul/naznanol_mask_3.webp',
 73:'mazo_nazgul/naznanol_mask_4.webp',
 74:'mazo_nazgul/nine_ring_1.webp',
 75:'mazo_nazgul/regeneracion_anillo.webp',
 76:'mazo_nazgul/sacrifice.webp',
 77:'mazo_nazgul/nazganol_visita.webp',
 78:'mazo_nazgul/the_trial.webp',
 79:'mazo_nazgul/gundabad-fortress.webp',
 80:'mazo_harfoots/polilla_de_luz.webp',
 81:'mazo_harfoots/poppy_1.webp',
 82:'mazo_harfoots/largo_brandyfoot.webp',
 83:'mazo_harfoots/marigold_brandyfoot.webp',
 84:'mazo_harfoots/sadoc_1.webp',
 85:'mazo_harfoots/nori_1.webp',
 86:'mazo_harfoots/familia_harfoot.webp',
 87:'mazo_harfoots/the_stranger.webp',
 89:'mazo_harfoots/tom_bombadil.webp',
 90:'mazo_harfoots/baston_gandalf.webp',
 91:'mazo_harfoots/gandalf_sombrero.webp',
 92:'mazo_harfoots/comida_harfoots_caracoles.webp',
 93:'mazo_harfoots/esconderse_harfoots.webp',
 94:'mazo_harfoots/nadie_se_queda_atras.webp',
 95:'mazo_harfoots/apple_the_stranger.webp',
 96:'mazo_harfoots/comida_para_el_camino.webp',
 97:'mazo_harfoots/harfoots_recolecta.webp',
 98:'mazo_harfoots/mensaje_iluvatar.webp',
 99:'mazo_harfoots/stranger_poder_arbol.webp',
 100:'mazo_harfoots/gandalf_amansar_bestias.webp',
 101:'mazo_harfoots/meteorito.webp',
 102:'mazo_harfoots/stranger_caido.webp',
 103:'mazo_harfoots/gandalf_servidor_del_fuego_secreto.webp',
 104:'mazo_harfoots/gandalf_poder_magico.webp',
 105:'mazo_harfoots/vendaval.webp',
 106:'mazo_harfoots/cinco_magos.webp',
 107:'mazo_harfoots/caravana.webp',
 108:'mazo_harfoots/comunidad.webp',
 109:'mazo_harfoots/casa_tom_bombadil.webp',
 110:'premios/anillo_unico.webp',
 111:'premios/earendil.webp',
 112:'premios/regreso_a_valinor.webp',
 113:'neutrales/semillas_alfirin.webp',
 114:'neutrales/sick_cow.webp',
 115:'neutrales/warg.webp',
 116:'neutrales/the_eagle.webp',
 117:'neutrales/estrid.webp',
 118:'neutrales/bronwyn.webp',
 119:'neutrales/cazadores.webp',
 120:'neutrales/easterling.webp',
 121:'neutrales/tumularis.webp',
 122:'neutrales/mystics_wraiths.webp',
 123:'neutrales/the_mystics.webp',
 124:'neutrales/snow_troll.webp',
 125:'neutrales/ent.webp',
 126:'neutrales/mumak.webp',
 127:'neutrales/feanor_hammer.webp',
 128:'neutrales/marca_sauron.webp',
 129:'neutrales/ostirith.webp',
 130:'neutrales/orodruin.webp',
 131:'mazo_sauron/senor_anillos.webp',
 132:'mazo_sauron/fuego_orodruin.webp',
 133:'mazo_sauron/senor_oscuro.webp',
 134:'mazo_sauron/hacedor.webp'
};
// Marcos (carpeta frames): uno por rareza, delante y detrás
const RAREZA = {'Común':'comun','Rara':'rara','Élite':'elite','Legendaria':'legendaria'};
RETRATOS['dwarf-token'] = RETRATOS[36];
RETRATOS['sombra'] = RETRATOS[66];
RETRATOS['harfoot'] = RETRATOS[97]; RETRATOS['gandalf'] = 'mazo_harfoots/gandalf_full_equip.webp';
RETRATOS['marinero'] = 'mazo_numenor/marinero_invoc.webp';   // Token Marinero 1/2 (solo aparece al ser invocado; no está en la colección)
/* Carta lenticular: tres imágenes que se mezclan según el ángulo (arrastrando en la vista ampliada) o solas, en bucle lento. */
const LENTICULAR = {53:[1,2,3].map(n => IMG_DIR + 'mazo_numenor/gran_ola_lenticular_' + n + '.webp')};
const IMG = {
  retrato: id => RETRATOS[id] ? IMG_DIR + RETRATOS[id] : '',
  efecto:  IMG_DIR + 'effects/guard_effect.webp',
  embestida: IMG_DIR + 'effects/effect_embestida.webp',
  marco:   r => `${IMG_DIR}frames/marco_carta_${RAREZA[r]}.webp`,
  dorso:   r => `${IMG_DIR}frames/posterior_${RAREZA[r]}.webp`,
  marcoCarta: c => c.bando === NT ? IMG_DIR + 'frames/marco_neutral.webp' : c.bando === TM ? IMG_DIR + 'frames/marco_carta_premio.webp' : c.especial ? IMG_DIR + 'frames/marco_carta_especial_numenor.webp' : IMG.marco(c.rareza),
  dorsoCarta: c => c.bando === NT ? IMG_DIR + 'frames/posterior_neutral.webp' : c.bando === TM ? IMG_DIR + 'frames/posterior_premio.webp' : c.especial ? IMG_DIR + 'frames/posterior_especial_numenor.webp' : IMG.dorso(c.rareza),
  sobre:              IMG_DIR + 'sobres/sobre_cerrado.webp',
  sobreAbierto:       IMG_DIR + 'sobres/sobre_abierto.webp',
  sobreOscuro:        IMG_DIR + 'sobres/sobre_cerrado_oscuro.webp',
  sobreAbiertoOscuro: IMG_DIR + 'sobres/sobre_abierto_oscuro.webp',
  sobreEnanos:        IMG_DIR + 'sobres/sobre_cerrado_enanos.webp',
  sobreAbiertoEnanos: IMG_DIR + 'sobres/sobre_abierto_enanos.webp',
  sobreNumenor:       IMG_DIR + 'sobres/sobre_cerrado_numenor_2.webp',
  sobreAbiertoNumenor:IMG_DIR + 'sobres/sobre_abierto_numenor.webp',
  sobreNazgul:        IMG_DIR + 'sobres/sobre_cerrado_nueve.webp',
  sobreAbiertoNazgul: IMG_DIR + 'sobres/sobre_abierto_nueve.webp',
  sobreHarfoot:        IMG_DIR + 'sobres/sobre_cerrado_pelosos.webp',
  sobreAbiertoHarfoot: IMG_DIR + 'sobres/sobre_abierto_pelosos.webp'
};

/* id, nombre, bando, tipo, rareza, coste, atk, vid, etiquetas, detalle */
const E = 'Elfos', O = 'Fuerzas Oscuras', D = 'Enanos', N = 'Númenor', Z = 'Nazgûl', H = 'Harfoots', TM = 'Tierra Media', NT = 'Neutrales';   // TM: premios de la Senda, valen para cualquier mazo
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
[28,'Durin III',D,'Unidad','Legendaria',6,5,7,['GUARDIA','SINERGIA'],'[Guardia] [Sinergia: +1 DEF por cada otro Enano aliado.]'],
[29,'Durin IV',D,'Unidad','Legendaria',6,5,6,['ENTRADA'],'[Entrada: tus otros Enanos obtienen +1/+1.]'],
[30,'Enano Guardián',D,'Unidad','Común',2,1,4,['GUARDIA','SINERGIA'],'[Guardia] [Sinergia: +0/+1 por cada otro Enano aliado, sin límite.]'],
[31,'Gerda',D,'Unidad','Común',2,2,3,['ENTRADA'],'[Entrada: cura 2 VIDA a otro aliado.]'],
[32,'Lady Freyja',D,'Unidad','Élite',4,3,5,['SINERGIA'],'[Sinergia: +1/+1 si tienes otro Enano en el campo.]'],
[33,'Bruto enano',D,'Unidad','Rara',3,3,4,['SINERGIA'],'[Sinergia: +2 DEF si tienes otro Enano herido.]'],
[34,'Disa',D,'Unidad','Élite',4,2,5,['ENTRADA'],'[Entrada: roba 1 carta.]'],
[35,'Gamli',D,'Unidad','Rara',4,4,4,['EMBESTIR'],'[Embestir: puede atacar el turno en que entra.]'],
[36,'Guerreras enanas',D,'Unidad','Élite',3,3,4,['ENTRADA'],'[Entrada: invoca dos Guerreras 1/1.]'],
[37,'Khazad-dûm',D,'Unidad','Legendaria',5,0,8,['GUARDIA','SINERGIA'],'[Guardia] [Sinergia: tus otros Enanos obtienen +0/+1.]'],
[38,'Narvi',D,'Unidad','Rara',3,2,4,['ENTRADA'],'[Entrada: concede +1/+1 a otro Enano aliado.]'],
[39,'Thráin',D,'Unidad','Élite',5,4,6,['ULTIMO_ALIENTO'],'[Último aliento: roba 1 carta y tus otros Enanos obtienen +0/+1.]'],
[40,'Míriel',N,'Unidad','Legendaria',4,3,5,['ENTRADA','SINERGIA'],'[Entrada: cura 2 VIDA a tus unidades.] [Sinergia: tus barcos tienen +0/+1.]'],
[41,'Pharazôn',N,'Unidad','Legendaria',5,5,6,['SINERGIA'],'[Sinergia: tus barcos cuestan 1 menos. Cuando invocas un barco, Pharazôn gana +1 ATQ hasta el final del turno.]'],
[42,'Isildur',N,'Unidad','Legendaria',4,4,5,[],'Cuando muere un barco aliado, Isildur gana +2 ATQ de forma permanente.'],
[43,'Anárion',N,'Unidad','Élite',3,3,4,['ENTRADA','SINERGIA'],'[Entrada: si controlas un barco, robas 1 carta.] [Sinergia]'],
[44,'Barcos de Combate',N,'Unidad','Élite',4,3,5,['ENTRADA'],'[Entrada: inflige 2 de daño a una unidad enemiga.]'],
[45,'Galera Númenóreana',N,'Unidad','Legendaria',5,5,6,['ENTRADA'],'[Entrada: invoca un Marinero 2/2 si hay espacio.]'],
[46,'Guardia Númenóreana',N,'Unidad','Común',2,2,4,['SINERGIA','GUARDIA'],'[Sinergia: gana +1 ATQ si controlas un barco.] [Guardia]'],
[47,'Gusano Marino',N,'Unidad','Élite',5,5,4,['ENTRADA','EMBESTIR'],'[Entrada: inflige 2 de daño a una unidad enemiga.] [Embestir: puede atacar al entrar. Inflige doble daño a los barcos.]'],
[48,'Puerto de Armenelos',N,'Lugar','Élite',2,'','',['SINERGIA'],'[Sinergia: tus barcos cuestan 1 menos durante 4 turnos.]'],
[49,'Palantír',N,'Hechizo','Élite',1,'','',[],'Mira las 3 primeras cartas de tu mazo, elige una y coloca las otras dos al fondo.'],
[50,'Narsil',N,'Equipamiento','Legendaria',2,'','',[],'Equipa a una unidad aliada: +2/+1. Si es Isildur, +4/+2.'],
[51,'Favor de Eärendil',N,'Hechizo','Rara',1,'','',[],'Cura 3 VIDA a una unidad aliada, o 5 si es un barco.'],
[52,'Gran Expedición',N,'Hechizo','Legendaria',4,'','',[],'Invoca 3 Marineros 2/2, o 4 si controlas un barco.'],
[54,'Barco Explorador',N,'Unidad','Común',2,2,3,['ENTRADA'],'[Entrada: busca un barco en tu mazo y añádelo a tu mano.]'],
[53,'La Gran Ola',N,'Cataclismo','Legendaria',6,'','',['SINERGIA'],'[Sinergia: cuenta atrás de 3 turnos. Después, destruye todas las unidades del campo, pero todos los barcos se quedan con 1 VIDA.]'],
[55,"Exploradores Nazgûl",Z,"Unidad","Común",2,3,2,["ESPECTRO"],"[Espectro]"],
[56,"Mensajero Nazgûl",Z,"Unidad","Común",2,2,3,["ULTIMO_ALIENTO"],"[Último aliento: si hay otro Nazgûl en tu cementerio, roba 1 carta.]"],
[57,"Cazador Nazgûl",Z,"Unidad","Común",3,3,4,[],"Hace 2 de daño más a las unidades heridas."],
[58,"Jinete Nazgûl",Z,"Unidad","Común",3,3,2,["EMBESTIR"],"[Embestir]"],
[59,"Pícaro Nazgûl",Z,"Unidad","Rara",3,4,2,[],"Cuando ataca a una unidad, no recibe daño."],
[60,"Amenaza Nazgûl",Z,"Unidad","Rara",3,3,4,["TERROR"],"[Terror]"],
[61,"Bruto Nazgûl",Z,"Unidad","Rara",4,3,6,["GUARDIA"],"[Guardia]"],
[62,"Caballero Nazgûl",Z,"Unidad","Rara",4,4,3,["EMBESTIR", "TERROR"],"[Embestir] [Terror]"],
[63,"Señor Buscador",Z,"Unidad","Élite",4,4,4,["ENTRADA"],"[Entrada: elige un Nazgûl de tu cementerio y devuélvelo a tu mano.]"],
[64,"Asesino Nazgûl",Z,"Unidad","Élite",5,5,4,["ENTRADA"],"[Entrada: destruye una unidad enemiga con 2 de ATQ o menos.]"],
[65,"Maestro de la Espada",Z,"Unidad","Élite",5,4,4,["REPRESALIA", "ESPECTRO"],"[Represalia: hace 2 de daño al atacante si sobrevive al golpe.] [Espectro]"],
[66,"Grupo Nazgûl",Z,"Unidad","Élite",5,4,4,["ENTRADA"],"[Entrada: invoca dos Sombras 1/1 con Espectro.]"],
[67,"El Enmascarado",Z,"Unidad","Legendaria",5,5,5,["SINERGIA", "ESPECTRO"],"[Sinergia: con una máscara puesta gana +2/+2 y Terror.] [Espectro]"],
[68,"Bestia alada",Z,"Unidad","Legendaria",6,5,5,["EMBESTIR", "ENTRADA"],"[Embestir] [Entrada: hace 1 de daño a todas las unidades enemigas.]"],
[69,"Trío Nazgûl",Z,"Unidad","Legendaria",7,5,6,["ENTRADA"],"[Entrada: revive a tus dos últimos Nazgûl caídos que cuesten 3 o menos.]"],
[70,"Máscara Nazgûl I",Z,"Mejora","Común",2,"","",["GUARDIA"],"Solo para un Nazgûl: +0/+2 y gana Guardia."],
[71,"Máscara Nazgûl II",Z,"Mejora","Común",2,"","",["EMBESTIR"],"Solo para un Nazgûl: +2/+0 y gana Embestir."],
[72,"Máscara Nazgûl III",Z,"Mejora","Rara",2,"","",["TERROR"],"Solo para un Nazgûl: +1/+1 y gana Terror."],
[73,"Máscara Nazgûl IV",Z,"Mejora","Rara",2,"","",["REPRESALIA"],"Solo para un Nazgûl: +1/+1 y gana Represalia."],
[74,"Anillo de los Nueve",Z,"Mejora","Legendaria",3,"","",[],"+2/+2. Cuando muere quien lo lleva, el Anillo vuelve a tu mano."],
[75,"Regeneración del Anillo",Z,"Hechizo","Común",2,"","",[],"Cura toda la VIDA de un Nazgûl aliado. Si no tiene Espectro, lo gana."],
[76,"Sacrificio",Z,"Hechizo","Rara",1,"","",[],"Destruye una unidad aliada y roba 2 cartas."],
[77,"Visita Nazgûl",Z,"Hechizo","Rara",2,"","",[],"La carta más cara de la mano rival cuesta 2 más."],
[78,"La Prueba",Z,"Hechizo","Élite",3,"","",[],"Baja a 1 la VIDA de una unidad enemiga."],
[79,"Fortaleza de Gundabad",Z,"Lugar","Élite",4,"","",[],"Durante 3 turnos, al empezar tu turno vuelve a tu mano el último Nazgûl caído."],
[80,"Polilla de luz",H,"Unidad","Común",1,1,1,["ESCONDIDA"],"[Escondida]"],
[81,"Poppy",H,"Unidad","Común",2,1,1,["ENTRADA"],"[Entrada: roba 1 carta.]"],
[82,"Largo Brandyfoot",H,"Unidad","Común",3,2,6,["GUARDIA"],"[Guardia]"],
[83,"Marigold Brandyfoot",H,"Unidad","Rara",3,2,4,[],"Al empezar tu turno, cura 1 VIDA a tus otras unidades."],
[84,"Sadoc",H,"Unidad","Rara",3,2,4,["ENTRADA"],"[Entrada: mira las 3 cartas de arriba de tu mazo y quédate una.]"],
[85,"Nori",H,"Unidad","Élite",2,3,2,["ESCONDIDA", "ENTRADA"],"[Escondida] [Entrada: cura 2 VIDA a tu unidad más herida. Si tienes al Extraño, roba 1 carta.]"],
[86,"Familia Harfoot",H,"Unidad","Élite",4,3,4,["ENTRADA"],"[Entrada: invoca dos Harfoots 1/1 con Escondida.]"],
[87,"El Extraño",H,"Unidad","Legendaria",4,1,4,["ESCONDIDA"],"[Escondida] Empieza siempre en tu mano. Con 3 de magia se convierte en Gandalf: suman cada hechizo, Magia sin control, y el bastón y el sombrero si los lleva."],
[89,"Tom Bombadil",H,"Unidad","Legendaria",4,0,7,[],"No ataca y nada puede hacerle daño. Al aparecer y al empezar tu turno, cura del todo a tus otras unidades y 2 VIDA a tu líder."],
[90,"Bastón de Gandalf",H,"Mejora","Élite",3,"","",[],"+2/+1. Mientras esté en juego, tus hechizos hacen 1 de daño más."],
[91,"Sombrero de Gandalf",H,"Mejora","Rara",2,"","",[],"+1/+2. Mientras esté en juego, tu primer hechizo de cada turno cuesta 1 menos."],
[92,"Caracoles",H,"Mejora","Común",1,"","",[],"+1/+1."],
[93,"Esconderse",H,"Hechizo","Común",1,"","",[],"Una unidad aliada que no sea Guardia gana Escondida. Roba 1 carta."],
[94,"Nadie se queda atrás",H,"Hechizo","Común",1,"","",[],"Una unidad aliada vuelve a tu mano y cuesta 2 menos."],
[95,"La manzana del Extraño",H,"Hechizo","Común",1,"","",[],"Cura 3 VIDA a una unidad aliada. Si es El Extraño, gana además +1/+1."],
[96,"Comida para el camino",H,"Hechizo","Común",2,"","",[],"Cura 2 VIDA a todas tus unidades y a tu líder."],
[97,"Recolecta Harfoot",H,"Hechizo","Rara",2,"","",[],"Roba 1 carta. Si tienes 3 unidades o más, roba otra."],
[98,"Fuego eterno",H,"Hechizo","Rara",3,"","",[],"Roba 2 cartas."],
[99,"Poder del Árbol",H,"Hechizo","Rara",3,"","",[],"Cura del todo a una unidad aliada y le da +2/+2."],
[100,"Amansar bestias",H,"Hechizo","Rara",2,"","",[],"Baja a 1 el ATQ de una unidad enemiga."],
[101,"Meteorito",H,"Hechizo","Rara",4,"","",[],"Hace 4 de daño a una unidad enemiga."],
[102,"El Extraño caído",H,"Hechizo","Élite",2,"","",[],"Devuelve a El Extraño o a Gandalf de tu cementerio a tu mano. Si no ha caído, roba 1 carta."],
[103,"Servidor del Fuego Secreto",H,"Hechizo","Élite",3,"","",[],"Hace 2 de daño a una unidad enemiga, que no puede atacar en su próximo turno."],
[104,"Poder mágico",H,"Hechizo","Élite",4,"","",[],"Hace 2 de daño a todas las unidades enemigas."],
[105,"Vendaval",H,"Hechizo","Élite",3,"","",[],"Devuelve una unidad enemiga a la mano del rival."],
[106,"Los cinco magos",H,"Hechizo","Legendaria",6,"","",[],"Hace 2 de daño a todas las unidades enemigas y roba 2 cartas."],
[107,"La Caravana",H,"Lugar","Rara",3,"","",[],"Durante 3 turnos, las unidades que lleguen a tu campo ganan +1/+1."],
[108,"Comunidad",H,"Lugar","Élite",4,"","",[],"Durante 3 turnos, al empezar tu turno invoca un Harfoot 1/1 con Escondida."],
[109,"Casa de Tom Bombadil",H,"Lugar","Élite",3,"","",[],"Durante 3 turnos, al empezar tu turno cura 2 VIDA a tu líder y 1 a tus unidades."],
[110,"El Anillo Único",TM,"Mejora","Legendaria",3,"","",[],"+4/+4. Al empezar tu turno, tu líder pierde 1 VIDA."],
[111,"Eärendil",TM,"Unidad","Legendaria",6,5,6,["ENTRADA"],"[Entrada: tus otras unidades se curan del todo y ganan +1/+1. Descubre a las enemigas escondidas.]"],
[112,"Regreso a Valinor",TM,"Hechizo","Legendaria",3,"","",[],"Todas tus unidades vuelven a tu mano, curadas, y cuestan 1 menos. Tu líder cura 2 VIDA por cada una."],
[113,"Semillas de alfirin",NT,"Hechizo","Común",1,"","",[],"Cura 2 VIDA a una unidad aliada y roba 1 carta."],
[114,"Vaca enferma",NT,"Unidad","Común",2,1,3,["ULTIMO_ALIENTO"],"[Último aliento: hace 2 de daño a todas las unidades enemigas.]"],
[115,"Warg",NT,"Unidad","Común",2,3,1,["EMBESTIR"],"[Embestir]"],
[116,"Gran Águila",NT,"Unidad","Común",2,2,3,["ENTRADA"],"[Entrada: descubre a las unidades enemigas escondidas.]"],
[117,"Estrid",NT,"Unidad","Común",2,2,3,["ENTRADA"],"[Entrada: quita la última mejora a la unidad enemiga que más lleve.]"],
[118,"Bronwyn",NT,"Unidad","Común",3,2,4,["ENTRADA"],"[Entrada: cura 3 VIDA a tu líder.]"],
[119,"Cazadores",NT,"Unidad","Común",3,3,3,[],"Hacen 2 de daño más a las unidades con Guardia."],
[120,"Jinete oriental",NT,"Unidad","Común",3,3,3,[],"Hace 2 de daño más al atacar a un líder."],
[121,"Tumularios",NT,"Unidad","Común",3,3,3,["ESPECTRO"],"[Espectro]"],
[122,"Espectros místicos",NT,"Unidad","Común",5,4,4,["ESPECTRO", "TERROR"],"[Espectro] [Terror]"],
[123,"Las Místicas",NT,"Unidad","Común",4,3,4,["ULTIMO_ALIENTO"],"[Último aliento: los Espectros místicos llegan a tu mano.]"],
[124,"Trol de las nieves",NT,"Unidad","Común",4,5,5,[],"Después de atacar, descansa un turno."],
[125,"Ent",NT,"Unidad","Común",5,3,7,["GUARDIA"],"[Guardia]"],
[126,"Mûmak",NT,"Unidad","Común",6,5,7,[],"Al atacar a una unidad, hace 2 de daño a las dos de al lado."],
[127,"Martillo de Fëanor",NT,"Mejora","Común",2,"","",[],"+1/+1, y otro +1/+1 por cada mejora que ya lleve."],
[128,"Marca de Sauron",NT,"Hechizo","Común",1,"","",[],"Una unidad enemiga pierde Guardia y sufre 1 de daño."],
[129,"Torre de Ostirith",NT,"Lugar","Común",2,"","",[],"Durante 3 turnos, al empezar tu turno hace 1 de daño a la unidad enemiga con más ATQ."],
[130,"Orodruin",NT,"Hechizo","Común",4,"","",[],"Hace 2 de daño a todas las unidades, también a las tuyas."],
[131,"El Señor de los Anillos",O,"Unidad","Legendaria",8,7,8,["ENTRADA","TERROR"],"[Entrada: todas las unidades enemigas pierden 2 de ataque.] [Terror]"],
[132,"Fuego del Orodruin",O,"Hechizo","Legendaria",2,"","",[],"Hace 3 de daño a una unidad enemiga. Si la destruye, hace 2 de daño al líder rival."],
[133,"El Señor Oscuro",O,"Unidad","Legendaria",7,5,6,["ENTRADA"],"[Entrada: invoca tres Sombras 1/1 con Espectro.]"],
[134,"El Hacedor de Anillos",O,"Unidad","Legendaria",6,4,6,["ENTRADA"],"[Entrada: tus otras unidades ganan +1/+1 y robas 1 carta.]"]
].map(([id,nombre,bando,tipo,rareza,coste,atk,vid,tags,detalle]) => ({id,nombre,bando,tipo,rareza,coste,atk,vid,tags,detalle}));
const DEL_PASE = [131, 132, 133, 134]; CARDS.forEach(c => { if (DEL_PASE.includes(c.id)) c.pase = true; });   // solo se consiguen en el pase: ni sobres, ni forja, ni IA de facción
const noSale = c => c.bando === TM || !!c.pase;   // premios: no salen en sobres ni se forjan, y solo cabe una copia
CARDS.find(c => c.id === 53).especial = true;   // La Gran Ola: marco delantero/posterior especial de Númenor y retrato lenticular

/* ---------- Descripción de efectos ---------- */
const EFECTOS = {
  ENTRADA:'Se activa una sola vez cuando la criatura o personaje entra en el campo.',
  'ULTIMO ALIENTO':'Se activa cuando la criatura o personaje es destruido.',
  ULTIMO_ALIENTO:'Se activa cuando la criatura o personaje es destruido.',
  REPRESALIA:'Se activa cuando recibe daño de un ataque y sobrevive.',
  SINERGIA:'Mejora los valores si se cumple la condición indicada de aliados u objetos clave.',
  GUARDIA:'Mientras esté activa, los enemigos deben atacar primero a esta unidad.',
  ESPECTRO:'La primera vez que muere, vuelve al campo con 1 VIDA.',
  TERROR:'Las unidades enemigas con 2 de ATQ o menos no pueden atacarla.',
  ESCONDIDA:'El rival no puede atacarla ni elegirla con hechizos o poderes hasta que ella ataque. Ese ataque por sorpresa hace 2 de daño más.',
  EMBESTIR:'Puede atacar el mismo turno en que entra en el campo; no entra cansada.'
};

/* ---------- Render de carta ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const TAG_LABEL = {ENTRADA:'Entrada', ULTIMO_ALIENTO:'Último aliento', REPRESALIA:'Represalia', SINERGIA:'Sinergia', GUARDIA:'Guardia', EMBESTIR:'Embestir', ESPECTRO:'Espectro', TERROR:'Terror', ESCONDIDA:'Escondida'};
/* El HTML de una carta solo depende de su id y de los valores que se pintan: se calcula una vez y se reutiliza. */
const cardCache = new Map();
function cardHTML(c){
  const k = [enIdioma('Guardia'), c.id, c.coste, c.atk, c.vid, c._c || '', c._a || '', c._h || '', c._f || '', c._p || ''].join('|');
  let h = cardCache.get(k);
  if (h === undefined){ if (cardCache.size > 1500) cardCache.clear(); cardCache.set(k, h = buildCardHTML(c)); }
  return h;
}
/* El texto se mide con la letra y el idioma de verdad, para que el nombre quepa en su placa y el efecto en su recuadro.
   Todo en % del ancho de la carta (cqw). */
const lapiz = document.createElement('canvas').getContext('2d'), LETRA = 'Georgia,"Palatino Linotype",serif';
const enIdioma = s => window.GameI18n ? GameI18n.t(s) : s;
const ancho = (s, neg) => { lapiz.font = `${neg ? 'bold ' : ''}100px ${LETRA}`; return lapiz.measureText(s).width / 100; };
function tallaNombre(n){ const s = enIdioma(n.toUpperCase()).toUpperCase(); return Math.min(5.6, 66 / (ancho(s, true) + s.length * .13)); }
function tallaEfecto(secciones, tope){
  for (let t = tope; t > 2.6; t -= .1){
    let alto = 2;
    for (const x of secciones){
      if (x.tag) alto += t * 1.08 * 1.12 + .25; if (secciones.length > 1) alto += 1.1;
      if (x.body){ const e = ancho(' '); let l = 1, w = 0; for (const p of conCorchetes(enIdioma(x.body), (_, w) => '[' + w + ']').split(/\s+/)){ const a = ancho(p); if (w && (w + e + a) * t > 66.5){ l++; w = a; } else w += (w ? e : 0) + a; } alto += l * t * 1.16; }
    }
    if (alto <= 31) return t;
  }
  return 2.6;
}
/* Habilidades nombradas dentro de una frase («con Escondida»): van entre corchetes y se pueden tocar, como las del principio */
const claveEn = () => ['GUARDIA', 'EMBESTIR', 'REPRESALIA', 'ESPECTRO', 'TERROR', 'ESCONDIDA'].map(t => [t, enIdioma(TAG_LABEL[t])]);
const conCorchetes = (s, f) => claveEn().reduce((x, [t, w]) => x.replace(new RegExp('(^|[^\\p{L}\\[])(' + w + ')(?![\\p{L}\\]])', 'gu'), (_, a, b) => a + f(t, b)), s);
const cuerpoHTML = s => conCorchetes(esc(enIdioma(s)), (t, w) => `<strong class="tag" data-tag="${t}" role="button" tabindex="0">[${w}]</strong>`);
function buildCardHTML(c){
  const nameSize = tallaNombre(c.nombre);
  const effectNames = {Entrada:'ENTRADA', 'Último aliento':'ULTIMO_ALIENTO', Represalia:'REPRESALIA', Sinergia:'SINERGIA', Guardia:'GUARDIA', Embestir:'EMBESTIR', Espectro:'ESPECTRO', Terror:'TERROR', Escondida:'ESCONDIDA'};
  const parsed = [...c.detalle.matchAll(/\[(Entrada|Último aliento|Represalia|Sinergia|Guardia|Embestir|Espectro|Terror|Escondida)(?::\s*([^\]]*))?\]/gi)];
  let sections = [];
  if (parsed.length) {
    for (const m of parsed) sections.push({tag:effectNames[m[1][0].toUpperCase()+m[1].slice(1)] || effectNames[m[1]], body:(m[2]||'').trim()});
    for (const tag of c.tags) if (!sections.some(x=>x.tag===tag)) sections.push({tag,body:''});
    sections.sort((a,b)=>c.tags.indexOf(a.tag)-c.tags.indexOf(b.tag));
    const suelto = parsed.reduce((t,m)=>t.replace(m[0],''),c.detalle).trim(); if (suelto) sections.push({tag:'',body:suelto});   // el texto que va fuera de los corchetes
  } else if (c.tags.length) {
    sections = c.tags.map((tag,i)=>({tag,body:i===c.tags.length-1?c.detalle.trim():''}));
  } else {
    sections = [{tag:'',body:c.detalle.trim()}];
  }
  const totalText = sections.reduce((n,x)=>n+x.body.length,0);
  const abSize = tallaEfecto(sections, sections.length > 1 ? (totalText > 105 ? 3.45 : totalText > 65 ? 3.8 : 4.15) : (totalText > 105 ? 3.7 : totalText > 65 ? 4.0 : 4.35)).toFixed(2);
  const abilityHTML = sections.map(x => `<div class="ability-section">${x.tag ? `<strong class="tag" data-tag="${esc(x.tag)}" role="button" tabindex="0" aria-label="Explicación de ${esc(TAG_LABEL[x.tag] || x.tag)}">[${esc(TAG_LABEL[x.tag] || x.tag)}]</strong>` : ''}${x.body ? `<span translate="no">${c._p ? cuerpoHTML(x.body).replace(/\d+/, n => `<b class="subido">${+n + c._p}</b>`) : cuerpoHTML(x.body)}</span>` : ''}</div>`).join('');
  const bando = c.bando === E ? 'ELFOS' : c.bando === D ? 'ENANOS' : c.bando === N ? 'NÚMENOR' : c.bando === Z ? 'NAZGÛL' : c.bando === H ? 'PELOSOS' : c.bando === TM ? 'TIERRA MEDIA' : c.bando === NT ? 'NEUTRAL' : 'FUERZAS OSCURAS';
  const cls = (c.bando === E ? '' : c.bando === D ? 'dwarf' : c.bando === N ? 'numenor' : c.bando === Z ? 'nazgul' : c.bando === H ? 'harfoot' : c.bando === TM ? 'premio' : c.bando === NT ? 'neutral' : 'dark') + (c.especial ? ' especial' : '') + (c._f ? ' espectral' : '') + (c.id === 'gandalf' ? ' es-gandalf' : '');
  const arte = LENTICULAR[c.id] ? `<div class="len">${LENTICULAR[c.id].map((u, n) => `<img class="l${n + 1}" draggable="false" src="${u}" alt="">`).join('')}</div>`
    : `<img class="portrait" draggable="false" src="${IMG.retrato(c.id)}" alt="" onerror="this.style.display='none';this.closest('.card').classList.add('noportrait')">`;
  return `<div class="card ${cls}"><div class="flip">
    <div class="face front">
      <div class="ph">${esc(c.nombre[0])}</div>
      ${arte}
      <img class="frame" draggable="false" src="${IMG.marcoCarta(c)}" alt="" onload="this.closest('.front').classList.add('fr')" onerror="this.style.display='none';this.closest('.card').classList.add('noframe');this.closest('.front').classList.add('fr')">
      ${c.bando === TM ? '<i class="lamina"></i>' : ''}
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
      <img draggable="false" src="${IMG.dorsoCarta(c)}" alt="" onerror="this.style.display='none'">${c.bando === TM ? '<i class="lamina tras"></i>' : ''}
    </div>
  </div></div>`;
}
