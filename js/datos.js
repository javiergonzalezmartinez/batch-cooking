/* Contenido del juego: despensa, platos, avisos de la semana y medallas.
   Todo inventado: ningún súper, marca ni persona real. Los precios son de mentira
   pero del orden de lo que cuesta la compra de una semana para tres. */

const CONFIG = {
  presupuesto: 110,      // € para la semana
  fondo: 30,             // la compra de fondo: leche, pan, fruta, aceite, limpieza
  minutosCocina: 240,    // lo que dura el domingo de batch cooking (4 horas)
  huecos: 8,             // tuppers que caben en la nevera
  agobioInicial: 15,
  potitos: 5,            // potitos en el armario
  potitoPrecio: 2.10,
  apañoPrecio: 7.50,     // lo que cuesta improvisar una comida
  montaje: 5,            // minutos de fregar y envasar por tanda
  racionesComida: 2,     // adultos por comida
  comidasPorDia: 2,      // comida y cena
  minPorComida: 45,      // lo que se tarda en cocinar cada comida desde cero
  dias: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'],
  diasCortos: ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM']
};

const SECCIONES = [
  { id: 'fruta', nombre: 'Frutería y verdura', icono: '🥕' },
  { id: 'carne', nombre: 'Carnicería', icono: '🍗' },
  { id: 'pescado', nombre: 'Pescadería y congelados', icono: '🐟' },
  { id: 'despensa', nombre: 'Despensa', icono: '🫙' },
  { id: 'fresco', nombre: 'Refrigerados', icono: '🥚' }
];

/* cantidad: en "packs" (0.5 = medio paquete). Se redondea hacia arriba al comprar,
   así que dos platos que comparten ingrediente aprovechan el mismo paquete. */
const INGREDIENTES = [
  { id: 'pollo',     nombre: 'Pollo entero',              seccion: 'carne',    precio: 5.20, formato: '1,6 kg' },
  { id: 'muslo',     nombre: 'Muslos de pollo',           seccion: 'carne',    precio: 4.10, formato: '1 kg' },
  { id: 'ternera',   nombre: 'Ternera para guisar',       seccion: 'carne',    precio: 7.80, formato: '800 g' },
  { id: 'merluza',   nombre: 'Merluza congelada',         seccion: 'pescado',  precio: 6.40, formato: '800 g' },
  { id: 'salmon',    nombre: 'Lomos de salmón',           seccion: 'pescado',  precio: 8.90, formato: '500 g' },
  { id: 'lentejas',  nombre: 'Lentejas secas',            seccion: 'despensa', precio: 2.10, formato: '1 kg' },
  { id: 'garbanzos', nombre: 'Garbanzos secos',           seccion: 'despensa', precio: 2.20, formato: '1 kg' },
  { id: 'arroz',     nombre: 'Arroz de grano redondo',    seccion: 'despensa', precio: 1.70, formato: '1 kg' },
  { id: 'pasta',     nombre: 'Pasta corta',               seccion: 'despensa', precio: 1.10, formato: '500 g' },
  { id: 'tomate',    nombre: 'Tomate triturado',          seccion: 'despensa', precio: 1.60, formato: 'bote 700 g' },
  { id: 'patata',    nombre: 'Patatas',                   seccion: 'fruta',    precio: 3.40, formato: 'malla 3 kg' },
  { id: 'cebolla',   nombre: 'Cebollas',                  seccion: 'fruta',    precio: 2.30, formato: 'malla 2 kg' },
  { id: 'zanahoria', nombre: 'Zanahorias',                seccion: 'fruta',    precio: 1.40, formato: '1 kg' },
  { id: 'calabacin', nombre: 'Calabacines',               seccion: 'fruta',    precio: 2.20, formato: '1 kg' },
  { id: 'pimiento',  nombre: 'Pimientos rojos',           seccion: 'fruta',    precio: 2.10, formato: '500 g' },
  { id: 'puerro',    nombre: 'Puerros',                   seccion: 'fruta',    precio: 1.80, formato: 'mazo' },
  { id: 'espinaca',  nombre: 'Espinacas congeladas',      seccion: 'pescado',  precio: 3.20, formato: '1 kg' },
  { id: 'huevos',    nombre: 'Huevos',                    seccion: 'fresco',   precio: 3.20, formato: 'docena' },
  { id: 'queso',     nombre: 'Queso rallado',             seccion: 'fresco',   precio: 2.90, formato: '250 g' },
  { id: 'yogur',     nombre: 'Yogur natural',             seccion: 'fresco',   precio: 3.10, formato: 'pack 8' },
  { id: 'platano',   nombre: 'Plátanos',                  seccion: 'fruta',    precio: 1.90, formato: '1 kg' },
  { id: 'limon',     nombre: 'Limones',                   seccion: 'fruta',    precio: 1.60, formato: 'malla' }
];

/* equipo: horno (largo y sin vigilar), fuego (olla o sartén) o frio (se monta y ya).
   caduca: días que aguanta en la nevera contando desde el domingo.
   bebe: el peque de 16 meses come de ahí sin adaptar nada. */
const PLATOS = [
  { id: 'lentejas', nombre: 'Lentejas con verduras', cat: 'legumbre', equipo: 'fuego', raciones: 4, min: 50, caduca: 6, bebe: true, gusta: 2,
    ing: [['lentejas', .5], ['cebolla', .25], ['zanahoria', .3], ['patata', .2], ['tomate', .4], ['pimiento', .3]],
    nota: 'El clásico. Aguanta toda la semana y mejora al tercer día.' },
  { id: 'garbanzos', nombre: 'Garbanzos con espinacas', cat: 'legumbre', equipo: 'fuego', raciones: 4, min: 50, caduca: 5, bebe: true, gusta: 2,
    ing: [['garbanzos', .5], ['espinaca', .5], ['cebolla', .2], ['tomate', .4], ['pimiento', .2]],
    nota: 'Barato, llena y el peque lo come con cuchara.' },
  { id: 'pollo_asado', nombre: 'Pollo asado con patatas', cat: 'carne', equipo: 'horno', raciones: 5, min: 75, caduca: 5, bebe: true, gusta: 3,
    ing: [['pollo', 1], ['patata', .5], ['cebolla', .2], ['limon', .3]],
    nota: 'Un pollo entero da para dos comidas y una sopa. El horno trabaja solo.' },
  { id: 'pollo_guisado', nombre: 'Pollo guisado con tomate', cat: 'carne', equipo: 'fuego', raciones: 4, min: 55, caduca: 5, bebe: true, gusta: 2,
    ing: [['muslo', .8], ['tomate', .5], ['cebolla', .25], ['pimiento', .3], ['zanahoria', .2]],
    nota: 'Se hace solo mientras haces otra cosa. Ojo con la sal del peque.' },
  { id: 'merluza', nombre: 'Merluza en salsa verde', cat: 'pescado', equipo: 'fuego', raciones: 4, min: 35, caduca: 2, bebe: true, gusta: 2,
    ing: [['merluza', .8], ['patata', .2], ['puerro', .5], ['limon', .3]],
    nota: 'Rápida y buena, pero el pescado no llega al miércoles.' },
  { id: 'salmon', nombre: 'Salmón al horno con calabacín', cat: 'pescado', equipo: 'horno', raciones: 3, min: 30, caduca: 2, bebe: true, gusta: 3,
    ing: [['salmon', 1], ['calabacin', .5], ['cebolla', .2], ['limon', .3]],
    nota: 'Caro por ración. Riquísimo. Caduca antes de que te acuerdes.' },
  { id: 'albondigas', nombre: 'Albóndigas en salsa', cat: 'carne', equipo: 'fuego', raciones: 5, min: 60, caduca: 5, bebe: false, gusta: 3,
    ing: [['ternera', 1], ['huevos', .15], ['tomate', .5], ['cebolla', .2], ['zanahoria', .2]],
    nota: 'La salsa lleva sal: el peque come potito ese día.' },
  { id: 'arroz_pollo', nombre: 'Arroz con pollo y verduras', cat: 'arroz', equipo: 'fuego', raciones: 4, min: 40, caduca: 3, bebe: true, gusta: 2,
    ing: [['arroz', .4], ['muslo', .4], ['pimiento', .3], ['zanahoria', .3], ['cebolla', .2]],
    nota: 'El arroz cocido no aguanta más de tres días. Ni se te ocurra el viernes.' },
  { id: 'boloñesa', nombre: 'Pasta con boloñesa', cat: 'pasta', equipo: 'fuego', raciones: 4, min: 45, caduca: 3, bebe: true, gusta: 3,
    ing: [['pasta', 1], ['ternera', .5], ['tomate', .6], ['cebolla', .2], ['zanahoria', .2]],
    nota: 'Si la pasta se mezcla con la salsa aguanta menos. Mejor en táper aparte.' },
  { id: 'lasana', nombre: 'Lasaña de calabacín', cat: 'horno', equipo: 'horno', raciones: 4, min: 65, caduca: 3, bebe: true, gusta: 3,
    ing: [['calabacin', 1], ['ternera', .4], ['tomate', .5], ['queso', .6], ['cebolla', .2]],
    nota: 'El plato que hace que parezca que te has esforzado.' },
  { id: 'tortilla', nombre: 'Tortilla de patata y cebolla', cat: 'huevo', equipo: 'fuego', raciones: 4, min: 35, caduca: 2, bebe: true, gusta: 3,
    ing: [['huevos', .6], ['patata', .5], ['cebolla', .3]],
    nota: 'Barata, rápida y no aguanta más de dos días.' },
  { id: 'crema', nombre: 'Crema de calabacín y puerro', cat: 'verdura', equipo: 'fuego', raciones: 4, min: 30, caduca: 3, bebe: true, gusta: 2,
    ing: [['calabacin', .6], ['puerro', .5], ['patata', .2], ['cebolla', .15]],
    nota: 'Cena de domingo noche y dos táperes más. Congela de lujo.' },
  { id: 'estofado', nombre: 'Estofado de ternera', cat: 'carne', equipo: 'fuego', raciones: 5, min: 85, caduca: 5, bebe: false, gusta: 3,
    ing: [['ternera', 1], ['patata', .5], ['zanahoria', .4], ['cebolla', .3], ['tomate', .4]],
    nota: 'Hora y media de olla. Mientras, haces otras tres cosas.' },
  { id: 'pisto', nombre: 'Pisto con huevo', cat: 'verdura', equipo: 'fuego', raciones: 4, min: 45, caduca: 3, bebe: true, gusta: 2,
    ing: [['calabacin', .5], ['pimiento', .5], ['tomate', .6], ['cebolla', .25], ['huevos', .25]],
    nota: 'Con huevo encima o al lado, como quieras. Se come frío.' },
  { id: 'berenjena', nombre: 'Berenjenas rellenas de carne', cat: 'horno', equipo: 'horno', raciones: 4, min: 55, caduca: 3, bebe: false, gusta: 3,
    ing: [['calabacin', .5], ['ternera', .5], ['tomate', .4], ['queso', .4], ['cebolla', .2]],
    nota: 'Se hace en el horno mientras tú fregás. Lleva sal: potito para el peque.' },
  { id: 'arroz_verduras', nombre: 'Arroz de verduras al horno', cat: 'arroz', equipo: 'horno', raciones: 4, min: 50, caduca: 3, bebe: true, gusta: 2,
    ing: [['arroz', .4], ['calabacin', .4], ['pimiento', .3], ['zanahoria', .3], ['tomate', .3]],
    nota: 'Todo en una bandeja. Poco esfuerzo, resultado de señor.' },
  { id: 'pescado_horno', nombre: 'Merluza a la plancha con pisto', cat: 'pescado', equipo: 'fuego', raciones: 3, min: 25, caduca: 2, bebe: true, gusta: 2,
    ing: [['merluza', .5], ['calabacin', .3], ['pimiento', .3], ['tomate', .3]],
    nota: 'Veinticinco minutos. Se come el lunes o no se come.' },
  { id: 'pollo_limon', nombre: 'Pollo al limón en bandeja', cat: 'carne', equipo: 'horno', raciones: 4, min: 45, caduca: 3, bebe: true, gusta: 3,
    ing: [['muslo', .8], ['limon', .5], ['cebolla', .2], ['patata', .3]],
    nota: 'Horno a tope, cero vigilancia. El olor hace que lleguen todos a la cocina.' },
  { id: 'ensalada_pasta', nombre: 'Ensalada de pasta y atún', cat: 'pasta', equipo: 'frio', raciones: 3, min: 20, caduca: 2, bebe: false, gusta: 2,
    ing: [['pasta', .6], ['tomate', .3], ['huevos', .25], ['pimiento', .2]],
    nota: 'Se monta en veinte minutos y se come fría. Dos días como mucho.' }
];

/* Avisos de la semana. `cuando` mira el estado; `dias` limita el día.
   Cada opción lleva lo que cuesta en la tarjeta: € y minutos y agobio. */
const AVISOS = [
  { id: 'noche_mala', dias: [1, 2, 3], cuando: e => e.agobio > 25,
    texto: 'El peque se ha despertado a las 5:40 y no ha vuelto a dormir. Hoy el cerebro va a pedales.',
    opciones: [
      { t: 'Tirar de táper y no pensar', d: 'Cena y comida ya hechas. A las 21:00, a la cama.', e: { agobio: 4 } },
      { t: 'Pedir algo a domicilio', d: 'Hoy no hay cuerpo para nada.', e: { eur: -22, agobio: -6 } },
      { t: 'Cocinar algo rápido esta noche', d: 'Una tortilla y una crema para mañana.', e: { min: 40, agobio: 8, raciones: 4, caduca: 2 } }
    ] },
  { id: 'tupper_olvidado', dias: [2, 3, 4],
    texto: 'Te has dejado el táper en casa. Está en la encimera, a temperatura ambiente, desde las 7:00.',
    opciones: [
      { t: 'Tirarlo y comer de menú', d: 'Menú del día con los del curro.', e: { eur: -13, agobio: 3, sinComida: 1 } },
      { t: 'Comerlo igual', d: 'Estaba bueno. Un poco caliente no mata a nadie.', e: { agobio: 9, riesgo: 'barriga' } },
      { t: 'Bajar a por un bocata', d: 'Barato y rápido.', e: { eur: -5, agobio: 2, sinComida: 1 } }
    ] },
  { id: 'comida_empresa', dias: [2, 3, 4, 5],
    texto: 'Comida de equipo en el trabajo. Pagan ellos y sobra comida. Tu táper se queda para mañana.',
    opciones: [
      { t: 'Ir y guardar el táper', d: 'Comes gratis y el táper aguanta un día más.', e: { sinComida: 1, agobio: -4 } },
      { t: 'Ir y traerte dos raciones', d: 'Para cenar en casa. Nadie se va a enfadar.', e: { sinComida: 1, agobio: -2, raciones: 2, caduca: 1, nombre: 'Sobras de la comida de equipo' } },
      { t: 'Quedarte con tu táper', d: 'Ya tenías comida. Y ya tenías ganas de no hablar de curro.', e: { agobio: 3 } }
    ] },
  { id: 'abuela', dias: [4, 5, 6],
    texto: 'La abuela se presenta a cenar con una olla de croquetas. Trae para tres cenas.',
    opciones: [
      { t: 'Cenar croquetas y guardar el táper', d: 'Se cena lo que trae y el táper pasa a mañana.', e: { sinComida: 1, agobio: -5 } },
      { t: 'Croquetas de primero y táper de segundo', d: 'Así no se acumula nada en la nevera.', e: { agobio: -2 } },
      { t: 'Congelar la mitad de las croquetas', d: 'Para otro día que venga mal.', e: { agobio: -3, raciones: 2, caduca: 2, nombre: 'Croquetas de la abuela' } }
    ] },
  { id: 'nevera_llena', dias: [3, 4, 5], cuando: e => e.nevera.length >= CONFIG.huecos,
    texto: 'La nevera está a reventar y no entra ni el yogur. Hay que hacer sitio.',
    opciones: [
      { t: 'Comerte el plato que caduca antes', d: 'Hoy toca el que peor aguanta. Mañana, otro.', e: { agobio: 2 } },
      { t: 'Tirar el tupper más viejo', d: 'Ya no te apetece y lo sabes.', e: { tira: 1, agobio: 5 } },
      { t: 'Congelar dos raciones', d: 'Al congelador y a la semana que viene.', e: { congela: 2, agobio: -2 } }
    ] },
  { id: 'se_estropea', dias: [3, 4, 5], cuando: e => e.nevera.length >= 2,
    texto: 'Abres el táper del miércoles y huele raro. Toca decidir si te arriesgas.',
    opciones: [
      { t: 'Tirarlo sin dramas', d: 'Cocinar mal también es saber parar.', e: { tira: 1, agobio: 4 } },
      { t: 'Comértelo con la nariz tapada', d: 'Está bien. Seguro. Casi seguro.', e: { agobio: 8 } },
      { t: 'Recalentarlo muy fuerte', d: 'Si hierve, se arregla. Eso dicen.', e: { agobio: 5, tira: 0 } }
    ] },
  { id: 'horario_loco', dias: [2, 3, 4],
    texto: 'Reunión a las 18:30 y el peque recogido a las 19:00. Llegas a casa a las 20:15 con hambre y prisa.',
    opciones: [
      { t: 'Táper calentado en dos minutos', d: 'Sin cocinar, sin fregar. Directo.', e: { agobio: 2 } },
      { t: 'Cena de huevos revueltos y pan', d: 'Rápido y sin gastar.', e: { agobio: 4, eur: -2 } },
      { t: 'Pedir pizza', d: 'El peque se duerme tarde y tú también.', e: { eur: -19, agobio: -3 } }
    ] },
  { id: 'sabado_cocina', dias: [6, 7], cuando: e => e.nevera.reduce((s, t) => s + t.raciones, 0) < 6,
    texto: 'Sábado. La nevera está casi vacía y hay que volver a cocinar. Otra vez.',
    opciones: [
      { t: 'Tanda rápida de dos platos', d: 'Una hora y la nevera llena otra vez.', e: { min: 60, agobio: 6, raciones: 8, caduca: 2 } },
      { t: 'Comer fuera toda la familia', d: 'Menú del sábado, sin fregar.', e: { eur: -32, sinComida: 1, agobio: -8 } },
      { t: 'Compra rápida y cena de picoteo', d: 'Queso, hummus, fruta y a la cama.', e: { eur: -14, agobio: 1 } }
    ] },
  { id: 'sueldo', dias: [1, 2, 3, 4, 5, 6, 7], cuando: e => e.euros < 12,
    texto: 'La cuenta se ha quedado corta y aún queda semana. Toca apretarse.',
    opciones: [
      { t: 'Vivir de lo que hay en la nevera', d: 'Lentejas y lo que quede. Sin comprar nada.', e: { agobio: 7 } },
      { t: 'Compra mínima: arroz, huevos, leche', d: 'Lo justo para llegar al domingo.', e: { eur: -9, agobio: 2, raciones: 2, caduca: 2 } },
      { t: 'Tirar de congelado y armario', d: 'Hay más fondo de lo que parece.', e: { agobio: 4 } }
    ] },
  { id: 'oferta_pescado', dias: [1, 2],
    texto: 'El pescadero tiene merluza a mitad de precio porque cierra por vacaciones. Hoy o nunca.',
    opciones: [
      { t: 'Comprar dos bandejas', d: 'Se congela y da dos comidas.', e: { eur: -6, raciones: 4, caduca: 3, agobio: -2, nombre: 'Merluza del pescadero' } },
      { t: 'Comprar una y cocinarla ya', d: 'Cena de hoy y táper de mañana.', e: { eur: -3, min: 25, raciones: 3, caduca: 2, agobio: 2 } },
      { t: 'Pasar. Ya tienes nevera', d: 'No se puede comprar por comprar.', e: { agobio: 1 } }
    ] },
  { id: 'peque_no_come', dias: [1, 2, 3, 4, 5, 6, 7], cuando: e => e.potitos <= 1,
    texto: 'Se han acabado los potitos y el peque ha decidido que hoy no le gusta nada que lleve verde.',
    opciones: [
      { t: 'Bajar a por potitos al súper de abajo', d: 'Caros, pero abiertos hasta las 22:00.', e: { eur: -8.4, agobio: 2, potito: 4 } },
      { t: 'Adaptar tu táper: machacado sin sal', d: 'Cinco minutos y come lo mismo que vosotros.', e: { min: 10, agobio: 4, potito: 2 } },
      { t: 'Arroz blanco y plátano', d: 'El plan B de todas las casas.', e: { agobio: 3 } }
    ] },
  { id: 'planes_amigos', dias: [5, 6],
    texto: 'Los del grupo proponen cenar fuera el viernes. Con niños, a las 19:30, en el sitio de siempre.',
    opciones: [
      { t: 'Ir y dejar los táperes para el sábado', d: 'Una cena sin fregar compensa.', e: { eur: -28, sinComida: 1, agobio: -10 } },
      { t: 'Ir solo a la primera y volver a casa', d: 'Un rato de adultos y cena en casa.', e: { eur: -9, agobio: -4 } },
      { t: 'Decir que no y cenar en casa', d: 'Mañana hay que madrugar igual.', e: { agobio: 3 } }
    ] },
  { id: 'nevera_rota', dias: [3, 4, 5], cuando: e => e.nevera.length >= 3,
    texto: 'La puerta de la nevera se ha quedado abierta toda la mañana. Dentro hace 14 grados.',
    opciones: [
      { t: 'Salvar lo que esté frío y tirar el resto', d: 'Se pierde la mitad de lo cocinado.', e: { tira: 2, agobio: 10 } },
      { t: 'Recalentar todo y volver a enfriar', d: 'Una hora de fogones un jueves.', e: { min: 50, agobio: 6 } },
      { t: 'Congelar lo que aguante y rezar', d: 'Igual sale bien.', e: { congela: 3, agobio: 4 } }
    ] },
  { id: 'viene_gente', dias: [5, 6],
    texto: 'Se apuntan dos amigos a comer el domingo. Eres tú quien cocina, cómo no.',
    opciones: [
      { t: 'Estirar los táperes con una ensalada', d: 'Cuatro raciones se convierten en seis. Sin gastar un euro.', e: { agobio: 6 } },
      { t: 'Cocinar un plato grande para todos', d: 'Otra vez a los fogones el domingo.', e: { min: 70, eur: -12, agobio: 8, raciones: 6, caduca: 3 } },
      { t: 'Comprar comida hecha', d: 'Un pollo asado y ensaladas y a comer.', e: { eur: -26, agobio: -4 } }
    ] },
  { id: 'dieta', dias: [2, 3, 4, 5],
    texto: 'Te has propuesto comer verdura todos los días. La nevera dice otra cosa.',
    opciones: [
      { t: 'Añadir una crema de verduras a la semana', d: 'Media hora y tres cenas resueltas.', e: { min: 35, raciones: 4, caduca: 3, agobio: 3, nombre: 'Crema de verduras de entre semana' } },
      { t: 'Comprar verdura ya cortada', d: 'Paga la pereza y ahorra tiempo.', e: { eur: -9, raciones: 3, caduca: 2, agobio: -3, nombre: 'Verdura ya cortada' } },
      { t: 'Que la verdura sea el postre: fruta', d: 'Cumplido y sin cocinar.', e: { eur: -4, agobio: 1 } }
    ] },
  { id: 'trabajo_extra', dias: [2, 3, 4],
    texto: 'Te piden quedarte hasta las 20:00. Pagan la cena, pero llegas cuando el peque ya duerme.',
    opciones: [
      { t: 'Quedarte y cenar lo que pongan', d: 'Cobras y no gastas.', e: { eur: 18, sinComida: 1, agobio: 6 } },
      { t: 'Quedarte y llevarte el táper', d: 'Cenas lo tuyo a las 20:30.', e: { eur: 18, agobio: 3 } },
      { t: 'Decir que no puedes', d: 'Ya hay uno en casa que no negocia.', e: { agobio: -3 } }
    ] },
  { id: 'invitados_nevera', dias: [1, 2, 3, 4, 5, 6, 7], cuando: e => e.nevera.length === 0,
    texto: 'La nevera está vacía. Ni un táper, ni un huevo, ni una idea.',
    opciones: [
      { t: 'Compra exprés y cocinar dos platos', d: 'Dos horas que no tenías.', e: { eur: -22, min: 90, agobio: 12, raciones: 8, caduca: 3 } },
      { t: 'Comer de menú todo el día', d: 'Dinero a cambio de no pensar.', e: { eur: -26, agobio: 2, sinComida: 1 } },
      { t: 'Tostadas, fruta y a dormir', d: 'Hay días que se sobrevive.', e: { agobio: 10 } }
    ] },
  { id: 'fiesta_cole', dias: [5, 6],
    texto: 'Fiesta en la guardería: cada familia lleva algo. Te toca a ti.',
    opciones: [
      { t: 'Bizcocho casero', d: 'Una hora de horno un jueves por la noche.', e: { min: 60, eur: -6, agobio: 7 } },
      { t: 'Comprar una bandeja de pasteles', d: 'Nadie va a mirar mal una bandeja.', e: { eur: -12, agobio: -2 } },
      { t: 'Llevar fruta cortada de casa', d: 'Sano, gratis y nadie te lo agradece.', e: { min: 15, agobio: 3 } }
    ] }
];

const MEDALLAS = [
  { id: 'cero_apaños', nombre: 'Ni un pedido', texto: 'Toda la semana comiendo de casa.', icono: '🏅' },
  { id: 'cocina_ligera', nombre: 'Dos horas y media', texto: 'Cocinas toda la semana en menos de 150 minutos.', icono: '⏱️' },
  { id: 'sin_tirar', nombre: 'Cero desperdicio', texto: 'No has tirado ni un táper en toda la semana.', icono: '🗑️' },
  { id: 'bajo_presupuesto', nombre: 'Cinturón apretado', texto: 'Acabas la semana con dinero en el bolsillo.', icono: '💰' },
  { id: 'nunca_improvisar', nombre: 'Nevera de relojero', texto: 'Ninguna comida improvisada: siempre había táper.', icono: '🧊' },
  { id: 'bebe_contento', nombre: 'El peque come de todo', texto: 'Cinco días o más comiendo de lo que cocinas.', icono: '🍼' },
  { id: 'agobio_bajo', nombre: 'Semana tranquila', texto: 'Terminas con el agobio por debajo de 25.', icono: '😌' },
  { id: 'variedad', nombre: 'Nadie se aburre', texto: 'Seis platos distintos o más en la nevera.', icono: '🎨' }
];

const CONDICIONES = {
  cero_apaños: e => e.stats.fuera === 0 && e.stats.improvisadas === 0,
  cocina_ligera: e => e.stats.minutosCocina <= 150,
  sin_tirar: e => e.stats.tiradas === 0,
  bajo_presupuesto: e => e.euros >= 10,
  nunca_improvisar: e => e.stats.improvisadas === 0,
  bebe_contento: e => e.stats.diasBebe >= 5,
  agobio_bajo: e => e.agobio <= 25,
  variedad: e => new Set(e.nevera.map(t => t.plato).concat(e.stats.platosCocinados)).size >= 6
};

const COSAS_QUE_NO_HACE = [
  'No lleva la compra a ninguna tienda ni mira precios de verdad: los del juego son inventados y del orden de lo normal.',
  'No cuenta calorías, ni proteínas, ni si el peque come lo suficiente. Solo cuenta táperes y potitos.',
  'No sabe si algo está en oferta en tu súper ni si hay que ir andando o en coche.',
  'No guarda nada en ningún sitio: la partida vive en tu navegador y no se envía a ningún servidor.'
];
