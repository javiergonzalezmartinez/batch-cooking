/* Contenido del juego: despensa, platos, avisos de la semana, tipos de semana y medallas.
   Todo inventado: ningún súper, marca ni persona real. Los precios son de mentira
   pero del orden de lo que cuesta la compra de una semana para tres. */

const CONFIG = {
  presupuesto: 100,      // € para la semana
  fondo: 30,             // la compra de fondo: leche, pan, fruta, aceite, limpieza
  minutosCocina: 240,    // lo que dura el domingo de batch cooking (4 horas)
  horaInicio: 16,        // el domingo se empieza a cocinar a las 16:00
  huecos: 8,             // táperes que caben en la nevera
  congelador: 4,         // táperes que caben en el congelador
  maxPlatos: 8,          // platos que se pueden meter en la cesta
  agobioInicial: 15,
  agobioTope: 80,        // a partir de aquí no hay cuerpo para cocinar entre semana
  potitos: 4,            // potitos en el armario
  potitoPrecio: 2.10,
  apañoPrecio: 7.50,     // lo que cuesta improvisar una comida
  montaje: 5,            // minutos de fregar y envasar por tanda
  racionesComida: 2,     // adultos por comida
  comidasPorDia: 2,      // comida y cena
  minPorComida: 45,      // lo que se tarda en cocinar cada comida desde cero
  dias: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'],
  diasCortos: ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM']
};

/* Tipos de semana: cambian los números de CONFIG y, si llevan `solo`, los platos que hay. */
const ESCENARIOS = [
  { id: 'normal', nombre: 'Semana normal', texto: '100 €, cuatro horas de cocina y la nevera entera. Para aprender.', reglas: {} },
  { id: 'fin_de_mes', nombre: 'Fin de mes', texto: 'Solo 82 € para todo. Las legumbres son tus amigas.', reglas: { presupuesto: 82 } },
  { id: 'domingo_corto', nombre: 'Cumpleaños a las siete', texto: 'El domingo se queda en 150 minutos. O emparejas bien o no llegas.', reglas: { minutosCocina: 150 } },
  { id: 'piso', nombre: 'Nevera de piso', texto: 'Caben 5 táperes y 3 en el congelador. Hay que elegir muy bien.', reglas: { huecos: 5, congelador: 3 } },
  { id: 'sin_carne', nombre: 'Semana sin carne', texto: 'Ni carne ni pescado: solo platos de verdura, huevo y legumbre.', reglas: {}, solo: p => !!p.veg },
  { id: 'sin_potitos', nombre: 'Huelga de potitos', texto: 'El armario está vacío y cada potito cuesta 3,50 €. Cocina para el peque.', reglas: { potitos: 0, potitoPrecio: 3.5 } }
];

const SECCIONES = [
  { id: 'fruta', nombre: 'Frutería y verdura' },
  { id: 'carne', nombre: 'Carnicería' },
  { id: 'pescado', nombre: 'Pescadería y congelados' },
  { id: 'despensa', nombre: 'Despensa' },
  { id: 'fresco', nombre: 'Refrigerados' }
];

/* cantidad: en "packs" (0.5 = medio paquete). Se redondea hacia arriba al comprar,
   así que dos platos que comparten ingrediente aprovechan el mismo paquete. */
const INGREDIENTES = [
  { id: 'pollo',     nombre: 'Pollo entero',              seccion: 'carne',    precio: 5.20, formato: '1,6 kg' },
  { id: 'muslo',     nombre: 'Muslos de pollo',           seccion: 'carne',    precio: 4.10, formato: '1 kg' },
  { id: 'ternera',   nombre: 'Ternera, picada o en tacos', seccion: 'carne',   precio: 7.80, formato: '800 g' },
  { id: 'pavo',      nombre: 'Pechuga de pavo',           seccion: 'carne',    precio: 5.60, formato: '700 g' },
  { id: 'merluza',   nombre: 'Merluza congelada',         seccion: 'pescado',  precio: 6.40, formato: '800 g' },
  { id: 'salmon',    nombre: 'Lomos de salmón',           seccion: 'pescado',  precio: 8.90, formato: '500 g' },
  { id: 'bacalao',   nombre: 'Bacalao desalado',          seccion: 'pescado',  precio: 7.90, formato: '500 g' },
  { id: 'espinaca',  nombre: 'Espinacas congeladas',      seccion: 'pescado',  precio: 3.20, formato: '1 kg' },
  { id: 'guisantes', nombre: 'Guisantes congelados',      seccion: 'pescado',  precio: 1.90, formato: '1 kg' },
  { id: 'lentejas',  nombre: 'Lentejas secas',            seccion: 'despensa', precio: 2.10, formato: '1 kg' },
  { id: 'garbanzos', nombre: 'Garbanzos secos',           seccion: 'despensa', precio: 2.20, formato: '1 kg' },
  { id: 'alubias',   nombre: 'Alubias blancas',           seccion: 'despensa', precio: 2.60, formato: '1 kg' },
  { id: 'arroz',     nombre: 'Arroz de grano redondo',    seccion: 'despensa', precio: 1.70, formato: '1 kg' },
  { id: 'pasta',     nombre: 'Pasta corta',               seccion: 'despensa', precio: 1.10, formato: '500 g' },
  { id: 'tomate',    nombre: 'Tomate triturado',          seccion: 'despensa', precio: 1.60, formato: 'bote 700 g' },
  { id: 'atun',      nombre: 'Atún en conserva',          seccion: 'despensa', precio: 3.30, formato: 'pack 6 latas' },
  { id: 'coco',      nombre: 'Leche de coco',             seccion: 'despensa', precio: 1.80, formato: 'lata 400 ml' },
  { id: 'patata',    nombre: 'Patatas',                   seccion: 'fruta',    precio: 3.40, formato: 'malla 3 kg' },
  { id: 'cebolla',   nombre: 'Cebollas',                  seccion: 'fruta',    precio: 2.30, formato: 'malla 2 kg' },
  { id: 'zanahoria', nombre: 'Zanahorias',                seccion: 'fruta',    precio: 1.40, formato: '1 kg' },
  { id: 'calabacin', nombre: 'Calabacines',               seccion: 'fruta',    precio: 2.20, formato: '1 kg' },
  { id: 'berenjenas', nombre: 'Berenjenas',               seccion: 'fruta',    precio: 2.40, formato: '1 kg' },
  { id: 'calabaza',  nombre: 'Calabaza',                  seccion: 'fruta',    precio: 2.60, formato: 'media pieza' },
  { id: 'brocoli',   nombre: 'Brócoli',                   seccion: 'fruta',    precio: 1.90, formato: '500 g' },
  { id: 'setas',     nombre: 'Champiñones',               seccion: 'fruta',    precio: 2.10, formato: '400 g' },
  { id: 'pimiento',  nombre: 'Pimientos rojos',           seccion: 'fruta',    precio: 2.10, formato: '500 g' },
  { id: 'puerro',    nombre: 'Puerros',                   seccion: 'fruta',    precio: 1.80, formato: 'mazo' },
  { id: 'limon',     nombre: 'Limones',                   seccion: 'fruta',    precio: 1.60, formato: 'malla' },
  { id: 'huevos',    nombre: 'Huevos',                    seccion: 'fresco',   precio: 3.20, formato: 'docena' },
  { id: 'queso',     nombre: 'Queso rallado',             seccion: 'fresco',   precio: 2.90, formato: '250 g' },
  { id: 'nata',      nombre: 'Leche evaporada',           seccion: 'fresco',   precio: 1.50, formato: 'brik 500 ml' }
];

/* equipo: horno (largo y sin vigilar), fuego (olla o sartén) o frio (se monta y ya).
   caduca: días que aguanta en la nevera contando desde el domingo (4 como mucho).
   congela: aguanta el congelador sin arruinarse. mejora: a partir del martes está mejor.
   bebe: el peque de 16 meses come de ahí. veg: sin carne ni pescado.
   arte: color de fondo y trozos que se dibujan encima (ver dibujo.js). */
const PLATOS = [
  { id: 'lentejas', nombre: 'Lentejas con verduras', cat: 'legumbre', equipo: 'fuego', raciones: 4, min: 50, caduca: 4, congela: true, mejora: true, bebe: true, veg: true, gusta: 2,
    ing: [['lentejas', .5], ['cebolla', .25], ['zanahoria', .3], ['patata', .2], ['tomate', .4], ['pimiento', .3]],
    nota: 'El clásico. El martes están mejor que el domingo, y al congelador van de lujo.',
    arte: { f: '#8a4b22', p: [['grano', '#5c2f14', 34], ['disco', '#f08a24', 7], ['cubo', '#f1d27a', 4], ['hoja', '#4d8b3a', 3]] } },
  { id: 'garbanzos', nombre: 'Garbanzos con espinacas', cat: 'legumbre', equipo: 'fuego', raciones: 4, min: 50, caduca: 4, congela: true, mejora: true, bebe: true, veg: true, gusta: 2,
    ing: [['garbanzos', .5], ['espinaca', .5], ['cebolla', .2], ['tomate', .4], ['pimiento', .2]],
    nota: 'Barato, llena y el peque lo coge con los dedos si los aplastas un poco.',
    arte: { f: '#c4622a', p: [['hoja', '#2f6b34', 12], ['bolita', '#edc47c', 18]] } },
  { id: 'alubias', nombre: 'Alubias blancas estofadas', cat: 'legumbre', equipo: 'fuego', raciones: 5, min: 70, caduca: 4, congela: true, mejora: true, bebe: true, veg: true, gusta: 2,
    ing: [['alubias', .5], ['puerro', .4], ['zanahoria', .3], ['pimiento', .3], ['cebolla', .2]],
    nota: 'Setenta minutos de olla y cinco raciones por cuatro perras.',
    arte: { f: '#d79a4c', p: [['alubia', '#fbf1d8', 18], ['disco', '#f08a24', 5], ['hoja', '#4d8b3a', 3]] } },
  { id: 'curry_garbanzos', nombre: 'Curry suave de garbanzos', cat: 'legumbre', equipo: 'fuego', raciones: 4, min: 40, caduca: 4, congela: true, mejora: true, bebe: true, veg: true, gusta: 3,
    ing: [['garbanzos', .4], ['coco', 1], ['calabaza', .4], ['tomate', .2], ['cebolla', .2]],
    nota: 'Con leche de coco y sin picante. El plato que hace que te pregunten la receta.',
    arte: { f: '#e8a62c', p: [['bolita', '#f6d792', 14], ['cubo', '#e8702a', 7], ['hoja', '#3f8a45', 5]] } },
  { id: 'hamburguesas', nombre: 'Hamburguesas de lentejas', cat: 'legumbre', equipo: 'horno', raciones: 4, min: 35, caduca: 3, congela: true, bebe: true, veg: true, gusta: 2,
    ing: [['lentejas', .4], ['zanahoria', .3], ['cebolla', .2], ['huevos', .1], ['patata', .2]],
    nota: 'Se congelan separadas con papel y salen de una en una. Un invento.',
    arte: { f: '#dfe7c8', p: [['filetillo', '#7d4a26', 5], ['hoja', '#5a9c45', 8], ['disco', '#e5432f', 4]] } },
  { id: 'pollo_asado', nombre: 'Pollo asado con patatas', cat: 'carne', equipo: 'horno', raciones: 5, min: 75, caduca: 3, congela: false, bebe: true, gusta: 3,
    ing: [['pollo', 1], ['patata', .5], ['cebolla', .2], ['limon', .3]],
    nota: 'El horno trabaja solo setenta y cinco minutos. La patata asada no congela bien.',
    arte: { f: '#d9a24e', p: [['cubo', '#f4d67c', 11], ['muslo', '#b8641f', 3], ['gajo', '#f7dc3c', 2], ['hoja', '#4d8b3a', 3]] } },
  { id: 'pollo_guisado', nombre: 'Pollo guisado con tomate', cat: 'carne', equipo: 'fuego', raciones: 4, min: 55, caduca: 3, congela: true, bebe: true, gusta: 2,
    ing: [['muslo', .8], ['tomate', .5], ['cebolla', .25], ['pimiento', .3], ['zanahoria', .2]],
    nota: 'Se hace solo mientras haces otra cosa. La sal, al final y en tu plato.',
    arte: { f: '#cf3f22', p: [['muslo', '#c87a35', 4], ['tira', '#f05a3c', 6], ['disco', '#f49a35', 5], ['hoja', '#4d8b3a', 3]] } },
  { id: 'pollo_limon', nombre: 'Pollo al limón en bandeja', cat: 'carne', equipo: 'horno', raciones: 4, min: 45, caduca: 3, congela: true, bebe: true, gusta: 3,
    ing: [['muslo', .8], ['limon', .5], ['cebolla', .2], ['brocoli', .5]],
    nota: 'Horno a tope, cero vigilancia. El olor hace que lleguen todos a la cocina.',
    arte: { f: '#ecd68a', p: [['muslo', '#cf8a34', 4], ['gajo', '#fbe04a', 5], ['arbol', '#3f8a45', 5]] } },
  { id: 'pollo_curry', nombre: 'Pollo al curry con arroz', cat: 'carne', equipo: 'fuego', raciones: 4, min: 40, caduca: 2, congela: true, bebe: true, gusta: 3,
    ing: [['muslo', .7], ['coco', 1], ['arroz', .3], ['cebolla', .2], ['zanahoria', .2]],
    nota: 'El arroz manda: dos días en la nevera o directo al congelador.',
    arte: { f: '#f7f0dc', p: [['arroz', '#ffffff', 26], ['mancha', '#e6a126', 5], ['trozo', '#d98b3a', 6], ['hoja', '#3f8a45', 4]] } },
  { id: 'albondigas', nombre: 'Albóndigas en salsa', cat: 'carne', equipo: 'fuego', raciones: 5, min: 60, caduca: 3, congela: true, mejora: true, bebe: false, gusta: 3,
    ing: [['ternera', 1], ['huevos', .15], ['tomate', .5], ['cebolla', .2], ['zanahoria', .2]],
    nota: 'La salsa lleva sal y vino: el peque, potito. Congelan que da gusto.',
    arte: { f: '#c8391f', p: [['bola', '#7d4226', 9], ['hoja', '#4d8b3a', 5]] } },
  { id: 'estofado', nombre: 'Estofado de ternera', cat: 'carne', equipo: 'fuego', raciones: 5, min: 85, caduca: 3, congela: true, mejora: true, bebe: false, gusta: 3,
    ing: [['ternera', 1], ['patata', .3], ['zanahoria', .4], ['cebolla', .3], ['guisantes', .2]],
    nota: 'Hora y media de olla. Mientras, el horno puede hacer lo suyo.',
    arte: { f: '#7a3a1c', p: [['trozo', '#54240f', 8], ['cubo', '#efcf78', 5], ['disco', '#f08a24', 6], ['bolita', '#6fb344', 8]] } },
  { id: 'boloñesa', nombre: 'Pasta con boloñesa', cat: 'pasta', equipo: 'fuego', raciones: 4, min: 45, caduca: 3, congela: true, bebe: true, gusta: 3,
    ing: [['pasta', 1], ['ternera', .5], ['tomate', .6], ['cebolla', .2], ['zanahoria', .2]],
    nota: 'La salsa congela de maravilla. La pasta, un pelín menos, pero cuela.',
    arte: { f: '#e8bc5a', p: [['macarron', '#f6d98c', 16], ['mancha', '#b5341c', 6], ['hoja', '#4d8b3a', 3]] } },
  { id: 'chili', nombre: 'Chili sin picante', cat: 'carne', equipo: 'fuego', raciones: 5, min: 55, caduca: 4, congela: true, mejora: true, bebe: true, gusta: 3,
    ing: [['ternera', .5], ['alubias', .4], ['tomate', .6], ['pimiento', .4], ['cebolla', .25]],
    nota: 'Cinco raciones de media bandeja de carne. Cunde, congela y mejora.',
    arte: { f: '#a5321b', p: [['alubia', '#6b1f14', 13], ['mancha', '#8a3d1f', 5], ['cubo', '#ee5b38', 5], ['hoja', '#4d8b3a', 4]] } },
  { id: 'pavo_verduras', nombre: 'Salteado de pavo y brócoli', cat: 'carne', equipo: 'fuego', raciones: 4, min: 25, caduca: 3, congela: false, bebe: true, gusta: 2,
    ing: [['pavo', .8], ['brocoli', 1], ['zanahoria', .3], ['pimiento', .3]],
    nota: 'Veinticinco minutos y una sartén. Al congelador no, que el brócoli se queda triste.',
    arte: { f: '#e9e2c4', p: [['arbol', '#3f8a45', 8], ['trozo', '#e7bd86', 7], ['tira', '#e5432f', 5], ['disco', '#f08a24', 4]] } },
  { id: 'pavo_setas', nombre: 'Pavo en salsa de champiñones', cat: 'carne', equipo: 'fuego', raciones: 4, min: 35, caduca: 3, congela: true, bebe: true, gusta: 2,
    ing: [['pavo', .9], ['setas', 1], ['nata', .5], ['cebolla', .2]],
    nota: 'Salsa para mojar pan. Compra pan.',
    arte: { f: '#d9c19a', p: [['trozo', '#f0d3a4', 7], ['seta', '#b88c5e', 9], ['hoja', '#4d8b3a', 4]] } },
  { id: 'lasana', nombre: 'Lasaña de calabacín', cat: 'horno', equipo: 'horno', raciones: 4, min: 65, caduca: 3, congela: true, bebe: true, gusta: 3,
    ing: [['calabacin', 1], ['ternera', .4], ['tomate', .5], ['queso', .6], ['cebolla', .2]],
    nota: 'El plato que hace que parezca que te has esforzado.',
    arte: { f: '#f0b23e', p: [['mancha', '#d2461f', 6], ['rodaja', '#8fbf5a', 6], ['mancha', '#fbe39a', 7], ['hoja', '#4d8b3a', 3]] } },
  { id: 'berenjena', nombre: 'Berenjenas rellenas', cat: 'horno', equipo: 'horno', raciones: 4, min: 55, caduca: 3, congela: true, bebe: false, gusta: 3,
    ing: [['berenjenas', 1], ['ternera', .5], ['tomate', .4], ['queso', .4], ['cebolla', .2]],
    nota: 'El horno las hace mientras tú friegas. Llevan sal: potito para el peque.',
    arte: { f: '#eadfca', p: [['barca', '#4b2352', 4], ['hoja', '#4d8b3a', 4]] } },
  { id: 'musaka', nombre: 'Musaka de lentejas', cat: 'horno', equipo: 'horno', raciones: 5, min: 70, caduca: 3, congela: true, mejora: true, bebe: true, veg: true, gusta: 3,
    ing: [['berenjenas', 1], ['lentejas', .4], ['tomate', .5], ['queso', .5], ['nata', .5]],
    nota: 'Larga de horno, corta de cartera. Nadie echa de menos la carne.',
    arte: { f: '#e9b65a', p: [['mancha', '#8a4b22', 6], ['mancha', '#fbe8b4', 9], ['rodaja', '#5b2d63', 5]] } },
  { id: 'macarrones', nombre: 'Macarrones gratinados', cat: 'pasta', equipo: 'horno', raciones: 5, min: 40, caduca: 3, congela: true, bebe: true, veg: true, gusta: 3,
    ing: [['pasta', 1], ['tomate', .6], ['queso', .6], ['cebolla', .2]],
    nota: 'Baratos y con costra. En casa hay peleas por la esquina.',
    arte: { f: '#d9502a', p: [['macarron', '#f3c969', 17], ['mancha', '#fbdc7a', 6]] } },
  { id: 'arroz_pollo', nombre: 'Arroz con pollo y verduras', cat: 'arroz', equipo: 'fuego', raciones: 4, min: 40, caduca: 2, congela: true, bebe: true, gusta: 2,
    ing: [['arroz', .4], ['muslo', .4], ['pimiento', .3], ['guisantes', .3], ['cebolla', .2]],
    nota: 'El arroz cocido se guarda enseguida y se come pronto: martes como tarde.',
    arte: { f: '#f0c04a', p: [['arroz', '#fbe59a', 26], ['trozo', '#d08a3a', 5], ['bolita', '#6fb344', 9], ['tira', '#e5432f', 5]] } },
  { id: 'arroz_verduras', nombre: 'Arroz de verduras al horno', cat: 'arroz', equipo: 'horno', raciones: 4, min: 50, caduca: 2, congela: true, bebe: true, veg: true, gusta: 2,
    ing: [['arroz', .4], ['calabacin', .4], ['pimiento', .3], ['zanahoria', .3], ['tomate', .3]],
    nota: 'Todo en una bandeja. Poco esfuerzo, resultado de señor.',
    arte: { f: '#e59a3a', p: [['arroz', '#f8d68c', 26], ['rodaja', '#8fbf5a', 5], ['tira', '#e5432f', 5], ['disco', '#f08a24', 4]] } },
  { id: 'risotto', nombre: 'Arroz meloso de setas', cat: 'arroz', equipo: 'fuego', raciones: 3, min: 30, caduca: 2, congela: false, bebe: true, veg: true, gusta: 3,
    ing: [['arroz', .3], ['setas', 1], ['queso', .3], ['cebolla', .2]],
    nota: 'Recién hecho es un diez. El lunes, un ocho. El miércoles no existe.',
    arte: { f: '#e8d5ae', p: [['arroz', '#fdf5df', 26], ['seta', '#a9784a', 9], ['hoja', '#4d8b3a', 4]] } },
  { id: 'merluza', nombre: 'Merluza en salsa verde', cat: 'pescado', equipo: 'fuego', raciones: 4, min: 35, caduca: 2, congela: true, bebe: true, gusta: 2,
    ing: [['merluza', .8], ['guisantes', .3], ['puerro', .5], ['limon', .3]],
    nota: 'Rápida y buena, pero el pescado no llega al miércoles.',
    arte: { f: '#a9c76a', p: [['filete', '#fdfaf0', 4], ['bolita', '#5da23c', 10], ['hoja', '#2f7a3a', 4]] } },
  { id: 'pescado_plancha', nombre: 'Merluza con pisto', cat: 'pescado', equipo: 'fuego', raciones: 3, min: 25, caduca: 2, congela: false, bebe: true, gusta: 2,
    ing: [['merluza', .5], ['calabacin', .3], ['pimiento', .3], ['tomate', .3]],
    nota: 'Veinticinco minutos. Se come el lunes o el martes, no hay más.',
    arte: { f: '#d8502c', p: [['cubo', '#8fbf5a', 7], ['cubo', '#f07a3a', 6], ['filete', '#fdfaf0', 3]] } },
  { id: 'salmon', nombre: 'Salmón al horno con calabacín', cat: 'pescado', equipo: 'horno', raciones: 3, min: 30, caduca: 2, congela: false, bebe: true, gusta: 3,
    ing: [['salmon', 1], ['calabacin', .5], ['cebolla', .2], ['limon', .3]],
    nota: 'Caro por ración. Riquísimo. Caduca antes de que te acuerdes.',
    arte: { f: '#dbe6bd', p: [['rodaja', '#8fbf5a', 9], ['filete', '#f58a62', 3], ['gajo', '#fbe04a', 3]] } },
  { id: 'bacalao', nombre: 'Bacalao con tomate', cat: 'pescado', equipo: 'fuego', raciones: 4, min: 40, caduca: 2, congela: true, bebe: false, gusta: 3,
    ing: [['bacalao', 1], ['tomate', .7], ['pimiento', .4], ['cebolla', .3]],
    nota: 'De domingo bueno. Aun desalado lleva sal, así que el peque pasa.',
    arte: { f: '#cc3418', p: [['filete', '#fff6e6', 4], ['tira', '#ef6a42', 7], ['hoja', '#4d8b3a', 3]] } },
  { id: 'tortilla', nombre: 'Tortilla de patata', cat: 'huevo', equipo: 'fuego', raciones: 4, min: 35, caduca: 2, congela: false, bebe: true, veg: true, gusta: 3,
    ing: [['huevos', .6], ['patata', .5], ['cebolla', .3]],
    nota: 'Con cebolla. No se discute. Bien cuajada si va a la nevera.',
    arte: { f: '#f3e6c4', p: [['tortilla', '#f2b92c', 1]] } },
  { id: 'pisto', nombre: 'Pisto con huevo', cat: 'verdura', equipo: 'fuego', raciones: 4, min: 45, caduca: 3, congela: true, bebe: true, veg: true, gusta: 2,
    ing: [['calabacin', .5], ['pimiento', .5], ['tomate', .6], ['cebolla', .25], ['huevos', .25]],
    nota: 'El pisto se congela; el huevo se hace en el momento.',
    arte: { f: '#cf4a25', p: [['cubo', '#8fbf5a', 9], ['cubo', '#f2a03a', 7], ['huevo', '#ffffff', 2]] } },
  { id: 'crema', nombre: 'Crema de calabacín y puerro', cat: 'verdura', equipo: 'fuego', raciones: 4, min: 30, caduca: 3, congela: true, bebe: true, veg: true, gusta: 2,
    ing: [['calabacin', .6], ['puerro', .5], ['patata', .2], ['cebolla', .15]],
    nota: 'Cena resuelta en media hora. El peque se la pone de sombrero.',
    arte: { f: '#a8c76b', p: [['remolino', '#eef5d2', 1], ['hoja', '#3f7d32', 4]] } },
  { id: 'crema_calabaza', nombre: 'Crema de calabaza', cat: 'verdura', equipo: 'fuego', raciones: 4, min: 30, caduca: 3, congela: true, bebe: true, veg: true, gusta: 3,
    ing: [['calabaza', .6], ['zanahoria', .4], ['puerro', .3], ['nata', .3]],
    nota: 'Dulce, naranja y lisa: la favorita de quien no tiene muelas.',
    arte: { f: '#f0892a', p: [['remolino', '#ffe3b0', 1], ['alubia', '#7a9a4a', 6]] } },
  { id: 'verduras_asadas', nombre: 'Bandeja de verduras asadas', cat: 'verdura', equipo: 'horno', raciones: 4, min: 40, caduca: 4, congela: false, bebe: true, veg: true, gusta: 2,
    ing: [['calabaza', .4], ['berenjenas', .5], ['pimiento', .5], ['cebolla', .3], ['calabacin', .3]],
    nota: 'Cortar, aceite, horno y olvidarse. Valen para acompañar lo que sea.',
    arte: { f: '#efe0c0', p: [['cubo', '#f0892a', 7], ['rodaja', '#5b2d63', 5], ['tira', '#e5432f', 6], ['rodaja', '#8fbf5a', 5]] } },
  { id: 'quiche', nombre: 'Pastel de brócoli y queso', cat: 'huevo', equipo: 'horno', raciones: 4, min: 45, caduca: 3, congela: true, bebe: true, veg: true, gusta: 2,
    ing: [['brocoli', 1], ['huevos', .4], ['queso', .4], ['nata', .5]],
    nota: 'La forma más digna de que en esta casa se coma brócoli.',
    arte: { f: '#f4cf62', p: [['mancha', '#fbe7a4', 7], ['arbol', '#3f8a45', 7], ['mancha', '#d99a2e', 4]] } },
  { id: 'ensalada_pasta', nombre: 'Ensalada de pasta y atún', cat: 'pasta', equipo: 'frio', raciones: 3, min: 20, caduca: 2, congela: false, bebe: false, gusta: 2,
    ing: [['pasta', .6], ['atun', .4], ['huevos', .25], ['pimiento', .2]],
    nota: 'Se monta en veinte minutos y se come fría en la mesa del curro.',
    arte: { f: '#eef0d4', p: [['macarron', '#f4d27c', 12], ['trozo', '#d9a58c', 5], ['tira', '#e5432f', 5], ['huevo', '#ffffff', 2], ['bolita', '#3b4a28', 5]] } },
  { id: 'ensalada_garbanzos', nombre: 'Ensalada de garbanzos', cat: 'legumbre', equipo: 'frio', raciones: 4, min: 20, caduca: 3, congela: false, bebe: true, veg: true, gusta: 2,
    ing: [['garbanzos', .5], ['pimiento', .3], ['huevos', .25], ['limon', .3], ['zanahoria', .2]],
    nota: 'Ni horno ni fuego. Para rellenar el hueco de una tanda larga.',
    arte: { f: '#e8efcf', p: [['bolita', '#e9bd72', 18], ['cubo', '#e5432f', 6], ['hoja', '#4d8b3a', 6], ['huevo', '#ffffff', 1]] } }
];

/* Avisos de la semana. `cuando` mira el estado; `dias` limita el día; `de` dice quién escribe.
   Los que llevan `agenda` se saben desde el domingo y salen en el calendario al comprar.
   Efectos: eur, min, agobio, raciones (con caduca = días que aguantan), tira, congela (táperes),
   potito, salta ('comida' o 'cena', no gasta táper) con por = dónde se come, casera (lo cocinas tú),
   invita (paga otro), peque (el peque ya ha comido) y riesgo. */
const AVISOS = [
  { id: 'noche_mala', dias: [1, 2, 3, 4], de: 'peque', titulo: 'Las 5:40',
    texto: 'El peque se ha despertado a las 5:40 y no ha vuelto a dormir. Hoy el cerebro va a pedales.',
    opciones: [
      { t: 'Táper y a la cama a las nueve', d: 'Comida y cena ya hechas. Hoy te das las gracias a ti.', e: { agobio: 5 } },
      { t: 'Pedir la cena a domicilio', d: 'Hoy no hay cuerpo ni para el microondas.', e: { eur: -22, agobio: -6, salta: 'cena', por: 'a domicilio' } },
      { t: 'Cocinar algo rápido esta noche', d: 'Una tortilla y una crema que cunden para mañana.', e: { min: 40, agobio: 8, raciones: 4, caduca: 2 } }
    ] },
  { id: 'tupper_olvidado', dias: [2, 3, 4], de: 'casa', titulo: 'El táper, en la encimera',
    texto: 'Te has dejado la comida en casa. Lleva en la encimera, a temperatura ambiente, desde las 7:00.',
    opciones: [
      { t: 'Menú del día con los del curro', d: 'Y a la vuelta, ese táper a la basura.', e: { eur: -13, agobio: 2, salta: 'comida', por: 'de menú', tira: 1 } },
      { t: 'Comértelo igual por la noche', d: 'Está bueno. Seguro. Casi seguro.', e: { agobio: 5, riesgo: 'barriga' } },
      { t: 'Volver a por él en la pausa', d: 'Cuarenta minutos de coche por unas lentejas.', e: { agobio: 9 } }
    ] },
  { id: 'comida_empresa', dias: [2, 3, 4, 5], agenda: 'Comida de equipo', de: 'jefa', titulo: 'Comida de equipo',
    texto: 'Comida de equipo en el trabajo. Pagan ellos y sobra comida. Tu táper se queda para mañana.',
    opciones: [
      { t: 'Ir y dejar el táper en casa', d: 'Comes gratis y guardas dos raciones.', e: { salta: 'comida', por: 'invita la empresa', invita: true, agobio: -3 } },
      { t: 'Ir y traerte lo que sobre', d: 'Dos raciones envueltas en papel de plata. Sin vergüenza.', e: { salta: 'comida', por: 'invita la empresa', invita: true, agobio: 2, raciones: 2, caduca: 2, bebe: false, nombre: 'Sobras de la comida de equipo' } },
      { t: 'Quedarte con tu táper', d: 'Hoy no te apetece hablar de curro mientras masticas.', e: { agobio: 1 } }
    ] },
  { id: 'abuela', dias: [4, 5, 6], agenda: 'Cena la abuela', de: 'abuela', titulo: 'Croquetas a la vista',
    texto: 'La abuela se presenta a cenar con una fuente de croquetas. Dice que ha hecho "cuatro". Hay cuarenta.',
    opciones: [
      { t: 'Cenar croquetas todos', d: 'El peque también. No se pregunta cuántas.', e: { salta: 'cena', por: 'croquetas de la abuela', invita: true, peque: true, agobio: -6 } },
      { t: 'Cenar táper y guardar las croquetas', d: 'Un táper de cuatro raciones para la semana.', e: { agobio: 1, raciones: 4, caduca: 3, nombre: 'Croquetas de la abuela' } },
      { t: 'Que se lleve ella un táper tuyo', d: 'Prueba lo tuyo. Le falta sal, claro.', e: { tira: 1, regalo: true, agobio: -5 } }
    ] },
  { id: 'nevera_llena', dias: [1, 2, 3], cuando: e => e.nevera.length >= 7, de: 'nevera', titulo: 'No cierra la puerta',
    texto: 'La nevera está a reventar y no entra ni el yogur. Si no circula el aire, no enfría.',
    opciones: [
      { t: 'Reordenar con paciencia', d: 'Tetris de táperes a las once de la noche.', e: { agobio: 5 } },
      { t: 'Pasar uno al congelador', d: 'El que caduque antes, si se deja y si cabe.', e: { congela: 1, agobio: 1 } },
      { t: 'Regalar un táper a la vecina', d: 'El que caduca antes. Te lo devuelve con bizcocho.', e: { tira: 1, regalo: true, agobio: -4 } }
    ] },
  { id: 'huele_raro', dias: [3, 4, 5], cuando: e => e.nevera.length >= 2, de: 'nevera', titulo: 'Huele raro',
    texto: 'Abres el táper que caduca antes y huele raro. No mucho. Lo justo para dudar.',
    opciones: [
      { t: 'Tirarlo sin dramas', d: 'Cocinar bien también es saber parar.', e: { tira: 1, agobio: 2 } },
      { t: 'Comértelo con la nariz tapada', d: 'Hervirlo no lo arregla, pero tú verás.', e: { agobio: 3, riesgo: 'barriga' } },
      { t: 'Preguntar en el grupo de la familia', d: 'Once respuestas, once opiniones. Era el queso.', e: { agobio: 6 } }
    ] },
  { id: 'horario_loco', dias: [2, 3, 4], de: 'jefa', titulo: 'Reunión a las 18:30',
    texto: 'Reunión a las 18:30 y al peque se le recoge a las 19:00. Llegas a casa a las 20:15 con hambre y prisa.',
    opciones: [
      { t: 'Táper, dos minutos de micro y listo', d: 'Exactamente para esto cocinaste el domingo.', e: { agobio: 2 } },
      { t: 'Huevos revueltos con pan', d: 'Diez minutos y guardas el táper.', e: { min: 10, eur: -2, agobio: 4, salta: 'cena', por: 'huevos revueltos', casera: true, peque: true } },
      { t: 'Pedir pizza', d: 'Fría, tarde y maravillosa.', e: { eur: -19, agobio: -4, salta: 'cena', por: 'pizza' } }
    ] },
  { id: 'segunda_vuelta', dias: [5, 6], cuando: e => e.nevera.concat(e.congelador || []).reduce((s, t) => s + t.raciones, 0) < 8, de: 'casa', titulo: 'La nevera hace eco',
    texto: 'Queda semana y apenas quedan táperes. Hay que volver a encender los fogones. Otra vez.',
    opciones: [
      { t: 'Tanda rápida de dos platos', d: 'Una hora y la nevera vuelve a tener color.', e: { min: 60, eur: -9, agobio: 6, raciones: 8, caduca: 3 } },
      { t: 'Comer fuera toda la familia', d: 'Menú del día, trona y crayones.', e: { eur: -32, salta: 'comida', por: 'en un restaurante', peque: true, agobio: -8 } },
      { t: 'Picoteo: latas, queso y fruta', d: 'Cena de adultos cansados. También cuenta.', e: { agobio: 4, salta: 'cena', por: 'picoteo en casa', casera: true } }
    ] },
  { id: 'sueldo', dias: [2, 3, 4, 5, 6, 7], cuando: e => e.euros < 12, de: 'banco', titulo: 'Saldo disponible',
    texto: 'La cuenta se ha quedado corta y aún queda semana. Toca apretarse.',
    opciones: [
      { t: 'Vivir de lo que hay', d: 'Ni un euro más hasta el domingo.', e: { agobio: 6 } },
      { t: 'Vender el robot de cocina parado', d: 'Lo usaste dos veces. Una era para ver si funcionaba.', e: { eur: 20, agobio: 4 } },
      { t: 'Arroz con huevo y a correr', d: 'Lo más barato que existe y a nadie le disgusta.', e: { eur: -2, min: 25, agobio: 2, salta: 'cena', por: 'arroz con huevo', casera: true, peque: true } }
    ] },
  { id: 'oferta_pescado', dias: [1, 2, 3], de: 'pescadero', titulo: 'Merluza a mitad de precio',
    texto: 'El pescadero tiene merluza a mitad de precio porque cierra por vacaciones. Hoy o nunca.',
    opciones: [
      { t: 'Comprar dos bandejas y cocinarlas', d: 'Media hora y un táper de cuatro raciones.', e: { eur: -6, min: 30, raciones: 4, caduca: 2, agobio: 2, nombre: 'Merluza del pescadero' } },
      { t: 'Cenarla hoy a la plancha', d: 'Fresca, rápida, y el táper se queda para mañana.', e: { eur: -4, min: 15, agobio: -1, salta: 'cena', por: 'merluza a la plancha', casera: true, peque: true } },
      { t: 'Pasar. Ya tienes nevera', d: 'No se puede comprar por comprar.', e: { agobio: 0 } }
    ] },
  { id: 'peque_no_come', dias: [2, 3, 4, 5, 6, 7], cuando: e => e.potitos <= 1, de: 'peque', titulo: 'Nada verde',
    texto: 'Quedan los potitos justos y el peque ha decidido que hoy no le gusta nada que lleve verde.',
    opciones: [
      { t: 'Bajar a por potitos', d: 'Cuatro. Caros, pero abren hasta las diez.', e: { eur: -8.4, agobio: 1, potito: 4 } },
      { t: 'Negociar con una cuchara avión', d: 'Veinte minutos de aterrizajes. Come.', e: { agobio: 5, peque: true } },
      { t: 'Hacer potitos tú', d: 'Zanahoria, patata y batidora. Salen tres.', e: { min: 25, agobio: 3, potito: 3 } }
    ] },
  { id: 'planes_amigos', dias: [5, 6], agenda: 'Cena con amigos', de: 'amigos', titulo: '¿Cenamos fuera?',
    texto: 'Los del grupo proponen cenar fuera. Con niños, a las 19:30, en el sitio de siempre.',
    opciones: [
      { t: 'Ir y dejar los táperes para mañana', d: 'Una cena sin fregar compensa.', e: { eur: -28, salta: 'cena', por: 'con los amigos', peque: true, agobio: -12 } },
      { t: 'Ir solo a la primera', d: 'Un rato de adultos y cena en casa.', e: { eur: -9, agobio: -5 } },
      { t: 'Decir que no', d: 'Mañana hay que madrugar. Mañana es sábado, pero igual.', e: { agobio: 3 } }
    ] },
  { id: 'nevera_rota', dias: [3, 4, 5], cuando: e => e.nevera.length >= 3, de: 'nevera', titulo: 'La puerta abierta',
    texto: 'La puerta de la nevera se ha quedado abierta toda la mañana. Dentro hay 14 grados.',
    opciones: [
      { t: 'Tirar lo más delicado', d: 'Se va el táper que caducaba antes. Lo demás se salva.', e: { tira: 1, agobio: 5 } },
      { t: 'Cocinar otra vez lo dudoso', d: 'Cincuenta minutos de fogones un día de diario.', e: { min: 50, agobio: 7 } },
      { t: 'Hacer como si nada', d: 'Nadie lo ha visto. Tu estómago sí.', e: { agobio: 2, riesgo: 'barriga' } }
    ] },
  { id: 'viene_gente', dias: [6, 7], agenda: 'Vienen a comer', de: 'amigos', titulo: 'Somos dos más',
    texto: 'Se apuntan dos amigos a comer. Cocinas tú, cómo no.',
    opciones: [
      { t: 'Estirar los táperes con ensalada', d: 'Donde comen dos comen cuatro, apretando.', e: { agobio: 8 } },
      { t: 'Un plato grande para todos', d: 'Comen todos y queda un táper para la cena.', e: { min: 70, eur: -12, agobio: 6, salta: 'comida', por: 'arroz para seis', casera: true, peque: true, raciones: 2, caduca: 2, nombre: 'Lo que sobró del arroz' } },
      { t: 'Pollo asado de encargo', d: 'Y ensaladas de bolsa. Nadie se queja.', e: { eur: -26, agobio: -4, salta: 'comida', por: 'pollo de encargo', peque: true } }
    ] },
  { id: 'dieta', dias: [2, 3, 4, 5], de: 'casa', titulo: 'Más verdura',
    texto: 'Te has propuesto comer verdura todos los días. La nevera opina otra cosa.',
    opciones: [
      { t: 'Hacer una crema esta noche', d: 'Media hora y dos cenas más.', e: { min: 35, eur: -4, raciones: 4, caduca: 3, agobio: 3, nombre: 'Crema de entre semana' } },
      { t: 'Comprar verdura ya cortada', d: 'Pagas la pereza y te ahorras el cuchillo.', e: { eur: -9, raciones: 2, caduca: 2, agobio: -3, nombre: 'Verdura ya cortada' } },
      { t: 'Empezar el lunes que viene', d: 'Un clásico. Tan clásico como las lentejas.', e: { agobio: 1 } }
    ] },
  { id: 'trabajo_extra', dias: [2, 3, 4], de: 'jefa', titulo: 'Quedarse hasta las ocho',
    texto: 'Te piden quedarte hasta las 20:00. Pagan la cena, pero llegas cuando el peque ya duerme.',
    opciones: [
      { t: 'Quedarte y cenar lo que pongan', d: 'Cobras las horas y no gastas táper.', e: { eur: 18, salta: 'cena', por: 'en la oficina', invita: true, agobio: 9 } },
      { t: 'Quedarte y cenar tu táper', d: 'Frente a la pantalla, pero tuyo.', e: { eur: 18, agobio: 7 } },
      { t: 'Decir que no puedes', d: 'Ya hay uno en casa que no negocia.', e: { agobio: -3 } }
    ] },
  { id: 'nevera_vacia', dias: [2, 3, 4, 5, 6, 7], cuando: e => e.nevera.length === 0 && !(e.congelador || []).length, de: 'nevera', titulo: 'Solo queda la luz',
    texto: 'La nevera está vacía. Ni un táper, ni un huevo, ni una idea.',
    opciones: [
      { t: 'Compra exprés y dos platos', d: 'Hora y media que no tenías.', e: { eur: -16, min: 75, agobio: 10, raciones: 8, caduca: 3 } },
      { t: 'Bocadillos para todos', d: 'De tortilla francesa. Dignos.', e: { eur: -5, agobio: 4, salta: 'cena', por: 'bocadillos en casa', casera: true, peque: true } },
      { t: 'Tostadas, fruta y a dormir', d: 'Hay días en los que se sobrevive.', e: { agobio: 9, salta: 'cena', por: 'tostadas y fruta', casera: true, peque: true } }
    ] },
  { id: 'fiesta_cole', dias: [4, 5], agenda: 'Fiesta en la guardería', de: 'guarde', titulo: 'Cada familia trae algo',
    texto: 'Fiesta en la guardería: cada familia lleva algo. En la lista pone tu nombre junto a "bizcocho".',
    opciones: [
      { t: 'Bizcocho casero', d: 'Una hora de horno por la noche. Sube torcido.', e: { min: 60, eur: -5, agobio: 5, peque: true } },
      { t: 'Bandeja de pasteles', d: 'Le quitas la etiqueta y arreglado.', e: { eur: -12, agobio: -2, peque: true } },
      { t: 'Llevar fruta cortada', d: 'Sano, barato y el único plato que vuelve lleno.', e: { agobio: 4 } }
    ] },
  { id: 'fiebre', dias: [2, 3, 4, 5], de: 'guarde', titulo: 'Ha llamado la guarde',
    texto: '37,8. Hay que ir a recogerlo ya. El resto del día es una manta, un sofá y un peque encima.',
    opciones: [
      { t: 'Teletrabajar con el peque encima', d: 'Escribes con una mano. Con la otra, mocos.', e: { agobio: 10 } },
      { t: 'Pedir el día', d: 'Pierdes unas horas, pero ganáis una siesta.', e: { eur: -15, agobio: -2 } },
      { t: 'Llamar a la abuela', d: 'Llega en veinte minutos con caldo para dos cenas.', e: { agobio: 3, peque: true, raciones: 2, caduca: 2, nombre: 'Caldo de la abuela' } }
    ] },
  { id: 'vecina', dias: [1, 2, 3, 4, 5], de: 'vecina', titulo: 'Trueque en el rellano',
    texto: 'La vecina ha hecho empanada para un regimiento y propone un cambio: empanada por un táper tuyo.',
    opciones: [
      { t: 'Trato hecho', d: 'Le das el que caduca antes y te quedas tres raciones de empanada.', e: { tira: 1, regalo: true, raciones: 3, caduca: 3, bebe: false, agobio: -4, nombre: 'Empanada de la vecina' } },
      { t: 'Probarla en la escalera', d: 'Un trozo y diez minutos de cotilleo.', e: { agobio: -2 } },
      { t: 'Decir que estáis a dieta', d: 'Te oye reír por el patio.', e: { agobio: 2 } }
    ] },
  { id: 'micro_roto', dias: [2, 3, 4, 5], de: 'casa', titulo: 'El micro ha hecho "clonc"',
    texto: 'El microondas ha hecho "clonc" y ya no gira. Hay que calentar todo en cazo, como en 1985.',
    opciones: [
      { t: 'Calentar en cazo', d: 'Diez minutos más y un cacharro más que fregar.', e: { min: 10, agobio: 4 } },
      { t: 'Comprar uno de segunda mano', d: 'Viene con una pegatina de un delfín.', e: { eur: -20, agobio: -2 } },
      { t: 'Comer frío y llamarlo ensalada', d: 'Técnicamente correcto.', e: { agobio: 6 } }
    ] },
  { id: 'corte_luz', dias: [3, 4, 5, 6], cuando: e => (e.congelador || []).length >= 1, de: 'nevera', titulo: 'Se ha ido la luz',
    texto: 'Tres horas sin luz por obras en la calle. El congelador aguanta, si nadie lo abre.',
    opciones: [
      { t: 'No abrir la puerta bajo ningún concepto', d: 'Celo y un cartel con calavera.', e: { agobio: 4 } },
      { t: 'Cenar fuera y no mirar', d: 'Ojos que no ven, táper que no llora.', e: { eur: -24, agobio: -5, salta: 'cena', por: 'fuera, sin luz en casa', peque: true } },
      { t: 'Bolsa de hielo de la gasolinera', d: 'La solución de camping.', e: { eur: -4, agobio: 1 } }
    ] },
  { id: 'sin_tapas', dias: [1, 2, 3, 4, 5], de: 'casa', titulo: 'Doce táperes, siete tapas',
    texto: 'Nadie sabe dónde van las tapas. La física tampoco. Hoy no hay ninguna que cierre.',
    opciones: [
      { t: 'Papel de plata y fe', d: 'Se vuelca en la mochila. Un poco.', e: { agobio: 5 } },
      { t: 'Comprar un juego nuevo', d: 'Esta vez los vas a guardar emparejados. Claro.', e: { eur: -11, agobio: -5 } },
      { t: 'Vaciar el armario y emparejar', d: 'Media hora de terapia. Aparecen dos tapas de 2014.', e: { agobio: 2 } }
    ] },
  { id: 'gimnasio', dias: [1, 2, 3], de: 'amigos', titulo: 'Te has apuntado al gimnasio',
    texto: 'Primer día. O entrenas a mediodía y comes a las cuatro, o lo dejas para otro lunes.',
    opciones: [
      { t: 'Ir a mediodía', d: 'Vuelves nuevo y con un hambre de lobo.', e: { agobio: -6, eur: -5 } },
      { t: 'Ir por la noche', d: 'Con el peque ya dormido. Tú también, en la bici.', e: { agobio: -1 } },
      { t: 'Pagar la cuota y no ir', d: 'Lo llaman mecenazgo.', e: { agobio: 3 } }
    ] },
  { id: 'cupon', dias: [2, 3, 4, 5], de: 'banco', titulo: 'Cupón que caduca hoy',
    texto: 'Un cupón de 10 € que solo vale si gastas 25 € y solo hoy. Alguien ha estudiado para esto.',
    opciones: [
      { t: 'Usarlo en cosas que harían falta', d: 'Pagas 15 € y traes para un táper grande y potitos.', e: { eur: -15, min: 20, raciones: 4, caduca: 3, potito: 2, agobio: 1, nombre: 'Guiso del cupón' } },
      { t: 'Dejarlo caducar', d: 'La oferta más barata es la que no compras.', e: { agobio: -1 } },
      { t: 'Regalárselo a la vecina', d: 'Lo celebra más de lo que esperabas.', e: { agobio: -2 } }
    ] },
  { id: 'lluvia', dias: [5, 6, 7], de: 'peque', titulo: 'Llueve y no hay parque',
    texto: 'Lleva lloviendo desde las ocho. El peque ha vaciado el cajón de los táperes y toca la batería.',
    opciones: [
      { t: 'Cocinar juntos', d: 'Él amasa. Tú limpias. Sale una pizza rara y muy buena.', e: { min: 45, eur: -4, agobio: -3, salta: 'cena', por: 'pizza casera', casera: true, peque: true } },
      { t: 'Centro de bolas', d: 'Cuarenta minutos de paz a precio de oro.', e: { eur: -14, agobio: -6 } },
      { t: 'Concierto de táperes', d: 'Dos horas. Sin bises, por favor.', e: { agobio: 6 } }
    ] },
  { id: 'huerto', dias: [4, 5, 6], de: 'abuela', titulo: 'Una caja de calabacines',
    texto: 'El huerto del pueblo ha dado calabacines. Todos. A la vez. Y están en tu puerta.',
    opciones: [
      { t: 'Hacer crema para media semana', d: 'Cuarenta minutos y dos comidas gratis.', e: { min: 40, agobio: 4, raciones: 4, caduca: 3, nombre: 'Crema del huerto' } },
      { t: 'Repartirlos por el portal', d: 'Timbras y corres.', e: { agobio: -2 } },
      { t: 'Dejarlos en la encimera, mirándote', d: 'Cada día parecen más.', e: { agobio: 5 } }
    ] },
  { id: 'visita_medico', dias: [2, 3, 4], agenda: 'Revisión del peque', de: 'medica', titulo: 'Revisión de los 16 meses',
    texto: 'Revisión del peque a la una y media. Está estupendo. La sala de espera, menos.',
    opciones: [
      { t: 'Llevar el táper y comer en el coche', d: 'Con cuchara de helado, que era lo que había.', e: { agobio: 4 } },
      { t: 'Bocadillo en la cafetería', d: 'Tortilla fría y zumo. Todo bien.', e: { eur: -9, agobio: 0, salta: 'comida', por: 'en la cafetería' } },
      { t: 'Pedir cita para otro día', d: 'Te la dan para dentro de cinco semanas.', e: { agobio: 6 } }
    ] },
  { id: 'cunado', dias: [5, 6, 7], de: 'amigos', titulo: 'Tu cuñado y su método',
    texto: 'Tu cuñado explica que él hace batch cooking en una hora, para quince días y por 40 €.',
    opciones: [
      { t: 'Asentir', d: 'Asentir otra vez. Mirar el reloj.', e: { agobio: 5 } },
      { t: 'Enseñarle tu nevera etiquetada', d: 'Silencio. El mejor plato de la semana.', e: { agobio: -5 } },
      { t: 'Pedirle un táper de los suyos', d: 'Trae dos raciones. Están buenas y eso es lo peor.', e: { agobio: 3, raciones: 2, caduca: 2, bebe: false, nombre: 'El táper de tu cuñado' } }
    ] },
  { id: 'reto', dias: [1, 2, 3, 4], de: 'peque', titulo: 'Quiere comer solo',
    texto: 'El peque ha descubierto la cuchara y exige autonomía. El techo también va a cenar.',
    opciones: [
      { t: 'Dejarle y fregar luego', d: 'Come el doble. La mitad.', e: { agobio: 3, peque: true } },
      { t: 'Plástico en el suelo, estilo crimen', d: 'Cinco minutos de montaje y cero dramas.', e: { eur: -3, agobio: -1, peque: true } },
      { t: 'Dárselo tú', d: 'Protesta formal por escrito.', e: { agobio: 4 } }
    ] },
  { id: 'antojo', dias: [3, 4, 5, 6], de: 'casa', titulo: 'Antojo de algo que no sea táper',
    texto: 'Hoy el cuerpo pide algo crujiente. Nada de lo que hay en la nevera cruje.',
    opciones: [
      { t: 'Resistir', d: 'El táper no juzga. Tú, un poco.', e: { agobio: 4 } },
      { t: 'Freír unas patatas', d: 'Con huevos. Veinte minutos de felicidad.', e: { eur: -3, min: 20, agobio: -3, salta: 'cena', por: 'huevos con patatas', casera: true, peque: true } },
      { t: 'Hamburguesa por el camino', d: 'Se come en el coche y no se habla de ello.', e: { eur: -16, agobio: -6, salta: 'cena', por: 'hamburguesa' } }
    ] },
  { id: 'mercadillo', dias: [6, 7], de: 'pescadero', titulo: 'Fin de mercado',
    texto: 'Los puestos recogen y rebajan. Por cinco euros te llevas media huerta y un pan.',
    opciones: [
      { t: 'Cargar y cocinar', d: 'Media hora y dos comidas de colores.', e: { eur: -5, min: 35, raciones: 4, caduca: 3, agobio: 2, nombre: 'Salteado del mercado' } },
      { t: 'Solo el pan y un paseo', d: 'Llega a casa sin la punta.', e: { eur: -2, agobio: -4 } },
      { t: 'Seguir de largo', d: 'La nevera ya tiene planes.', e: { agobio: 0 } }
    ] }
];

const AVISO_LLANO = {
  id: 'dia_llano', de: 'casa', titulo: 'Un día normal',
  texto: 'Suena el despertador, el peque come, tú trabajas y a las 19:00 hay que resolver la cena. No pasa nada raro. Sospechoso.',
  opciones: [
    { t: 'Táper, como estaba previsto', d: 'Para eso lo cocinaste el domingo.', e: { agobio: -2 } },
    { t: 'Improvisar una cena con lo que haya', d: 'Pasta o huevos, y el táper aguanta un día más.', e: { eur: -4, min: 20, agobio: 3, salta: 'cena', por: 'pasta improvisada', casera: true, peque: true } },
    { t: 'Cenar fuera', d: 'Un día es un día.', e: { eur: -20, agobio: -6, salta: 'cena', por: 'fuera', peque: true } }
  ]
};

const MEDALLAS = [
  { id: 'catorce', nombre: 'Catorce de catorce', texto: 'Las catorce comidas de la semana, caseras.', icono: '🏆' },
  { id: 'nunca_improvisar', nombre: 'Nevera de relojero', texto: 'Diez comidas caseras y ninguna improvisada.', icono: '🧊' },
  { id: 'cero_apaños', nombre: 'Ni un pedido', texto: 'Ni una comida pagada fuera en toda la semana.', icono: '🏅' },
  { id: 'sin_tirar', nombre: 'Cero desperdicio', texto: 'Seis platos cocinados y nada a la basura.', icono: '♻️' },
  { id: 'cocina_ligera', nombre: 'Tres horas justas', texto: 'Diez comidas caseras con 180 minutos de cocina o menos.', icono: '⏱️' },
  { id: 'tanda_perfecta', nombre: 'Tanda perfecta', texto: 'Dos platos a la vez que acaban con 5 minutos o menos de diferencia.', icono: '🎯' },
  { id: 'bajo_presupuesto', nombre: 'Cinturón apretado', texto: 'Acabas la semana con 20 € o más.', icono: '💰' },
  { id: 'bebe_contento', nombre: 'El peque come de todo', texto: 'Seis días sin abrir un potito.', icono: '🍼' },
  { id: 'agobio_bajo', nombre: 'Semana tranquila', texto: 'Terminas con el agobio en 15 o menos.', icono: '😌' },
  { id: 'variedad', nombre: 'Nadie se aburre', texto: 'Ocho platos distintos cocinados.', icono: '🎨' },
  { id: 'sin_repetir', nombre: 'Menú de restaurante', texto: 'Nunca comes lo mismo dos veces seguidas.', icono: '📋' },
  { id: 'polo_norte', nombre: 'Polo Norte', texto: 'Comes tres táperes que pasaron por el congelador.', icono: '🐧' },
  { id: 'legumbre', nombre: 'Poder de la legumbre', texto: 'Tres platos de legumbre en la misma semana.', icono: '🫘' },
  { id: 'verde', nombre: 'Brote verde', texto: 'Seis platos y ninguno lleva carne ni pescado.', icono: '🌱' },
  { id: 'dificil', nombre: 'Cuesta arriba', texto: '700 puntos en una semana que no sea la normal.', icono: '⛰️' },
  { id: 'al_borde', nombre: 'Sigue vivo', texto: 'Llegas al domingo con el agobio en 80 o más.', icono: '🫠' }
];

const diezCaseras = e => e.stats.caseras >= 10;
const CONDICIONES = {
  catorce: e => e.stats.caseras >= 14,
  nunca_improvisar: e => diezCaseras(e) && e.stats.improvisadas === 0,
  cero_apaños: e => e.stats.improvisadas === 0 && e.stats.pagadasFuera === 0,
  sin_tirar: e => e.stats.platosCocinados.length >= 6 && e.stats.tiradas === 0 && e.stats.sinCocinar === 0,
  cocina_ligera: e => diezCaseras(e) && e.stats.minutosCocina <= 180,
  tanda_perfecta: e => e.tandas.some(t => t.ids.length === 2 && t.parado <= 5),
  bajo_presupuesto: e => e.euros >= 20,
  bebe_contento: e => e.stats.diasBebe >= 6,
  agobio_bajo: e => e.agobio <= 15,
  variedad: e => new Set(e.stats.platosCocinados).size >= 8,
  sin_repetir: e => diezCaseras(e) && e.stats.repetidas === 0,
  polo_norte: e => e.stats.congeladosComidos >= 3,
  legumbre: e => e.stats.platosCocinados.filter(id => PLATOS.find(p => p.id === id).cat === 'legumbre').length >= 3,
  verde: e => e.stats.platosCocinados.length >= 6 && e.stats.platosCocinados.every(id => PLATOS.find(p => p.id === id).veg),
  dificil: e => e.escenario !== 'normal' && Motor.puntos(e) >= 700,
  al_borde: e => e.agobio >= 80
};
