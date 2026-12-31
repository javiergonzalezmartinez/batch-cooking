/* Reglas puras del juego. No toca la pantalla: se puede ejecutar en Node.
   Todo lo que pasa sale del estado y de la semilla, así que la misma semana
   con las mismas decisiones da siempre el mismo resultado. */

const VERSION = 1;

/* ---------- utilidades ---------- */
function resumen(txt) {
  let h = 2166136261;
  for (let i = 0; i < String(txt).length; i++) { h ^= String(txt).charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function dado(txt) {
  let a = resumen(txt);
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const redondear = (n, d) => { const f = Math.pow(10, d || 0); return Math.round(n * f) / f; };
const limitar = (n, a, b) => Math.max(a, Math.min(b, n));
const copia = e => JSON.parse(JSON.stringify(e));

/* ---------- catálogo ---------- */
const ingDe = id => INGREDIENTES.find(i => i.id === id);
const platoDe = id => PLATOS.find(p => p.id === id);
const seccionDe = id => SECCIONES.find(s => s.id === id);

/* La oferta de la semana sale de la semilla: el mismo plato para todos los que
   jueguen esa semana, con un 25% en sus ingredientes. */
function ofertaDe(semilla) {
  const rnd = dado(semilla + '|oferta');
  const p = PLATOS[Math.floor(rnd() * PLATOS.length)];
  return { plato: p.id, desc: 0.25 };
}

/* Precio de un plato suelto: lo que costaría comprar solo sus ingredientes. */
function precioPlato(plato, oferta) {
  let total = 0;
  for (const [id, cant] of plato.ing) {
    const ing = ingDe(id);
    if (!ing) continue;
    const packs = Math.ceil(cant - 1e-9);
    const desc = oferta && oferta.plato === plato.id ? oferta.desc : 0;
    total += packs * ing.precio * (1 - desc);
  }
  return redondear(total, 2);
}

/* La cesta de verdad: se suma lo que piden todos los platos y se compra por
   paquetes enteros, así que dos platos que comparten cebolla pagan una sola malla. */
function cestaDe(ids, oferta) {
  const packs = {}, desc = {};
  for (const id of ids) {
    const p = platoDe(id);
    if (!p) continue;
    const d = oferta && oferta.plato === id ? oferta.desc : 0;
    for (const [ing, cant] of p.ing) {
      packs[ing] = (packs[ing] || 0) + cant;
      desc[ing] = Math.max(desc[ing] || 0, d);
    }
  }
  const total = {};
  let suma = 0;
  for (const k in packs) {
    const n = Math.ceil(packs[k] - 1e-9);
    total[k] = n;
    suma += n * ingDe(k).precio * (1 - (desc[k] || 0));
  }
  return { packs: total, total: redondear(suma, 2) };
}

/* La lista de la compra, agrupada por donde está cada cosa en el súper. */
function listaCompra(ids, oferta) {
  const c = cestaDe(ids, oferta);
  const out = [];
  for (const s of SECCIONES) {
    const items = [];
    for (const k in c.packs) {
      const ing = ingDe(k);
      if (!ing || ing.seccion !== s.id) continue;
      const d = oferta && oferta.plato && platoDe(oferta.plato) && platoDe(oferta.plato).ing.some(x => x[0] === k) ? oferta.desc : 0;
      items.push({ id: k, nombre: ing.nombre, formato: ing.formato, packs: c.packs[k], precio: redondear(c.packs[k] * ing.precio * (1 - d), 2) });
    }
    if (items.length) out.push({ id: s.id, nombre: s.nombre, icono: s.icono, items, subtotal: redondear(items.reduce((a, b) => a + b.precio, 0), 2) });
  }
  return { secciones: out, total: c.total, packs: c.packs };
}

/* ---------- partida ---------- */
function nuevaPartida(op) {
  op = op || {};
  const semilla = String(op.semilla || Math.random().toString(36).slice(2, 10));
  return {
    version: VERSION, semilla, diaria: op.diaria || null,
    oferta: ofertaDe(semilla),
    fase: 'compra', dia: 0,
    euros: CONFIG.presupuesto, gastado: 0, agobio: CONFIG.agobioInicial,
    potitos: CONFIG.potitos, minutos: CONFIG.minutosCocina,
    platos: [], cesta: null, compraTotal: 0,
    pendientes: [], nevera: [], dias: [],
    avisoHoy: null, resultado: null, terminada: false,
    stats: { caseras: 0, fuera: 0, improvisionadas: 0, saltadas: 0, racionesComidas: 0, tiradas: 0, sinCocinar: 0, racionesTiradas: 0, racionesCocidas: 0,
             potitosGastados: 0, minutosCocina: 0, diasBebe: 0, platosCocinados: [], barrigas: 0, congeladas: 0, extras: 0, deudas: 0 }
  };
}

/* ---------- compra ---------- */
function costeTotal(ids, oferta) { return redondear(cestaDe(ids, oferta).total + CONFIG.fondo, 2); }
function puedeElegir(e, id) {
  const p = platoDe(id);
  if (!p) return { ok: false, motivo: 'Ese plato no existe' };
  if (e.platos.includes(id)) return { ok: true };
  if (e.platos.length >= CONFIG.huecos) return { ok: false, motivo: 'En la nevera no caben más de ' + CONFIG.huecos + ' táperes' };
  if (costeTotal(e.platos.concat(id), e.oferta) > CONFIG.presupuesto) return { ok: false, motivo: 'Te pasas del presupuesto' };
  return { ok: true };
}
function alternar(estado, id) {
  const e = copia(estado);
  if (e.platos.includes(id)) { e.platos = e.platos.filter(x => x !== id); return { ok: true, estado: e }; }
  const v = puedeElegir(e, id);
  if (!v.ok) return { ok: false, motivo: v.motivo, estado };
  e.platos.push(id);
  return { ok: true, estado: e };
}
function minutosPlatos(ids) {
  return ids.reduce((s, id) => s + platoDe(id).min, 0);
}
/* Lo que se tarda de verdad con dos cacharros: el plato más largo de cada tanda
   manda, y en el horno no caben dos a la vez. Ordenar de más largo a más corto y
   emparejar en ese orden es la mejor forma simple de repartir. */
function minutosOptimos(ids) {
  const cola = ids.slice().sort((a, b) => platoDe(b).min - platoDe(a).min);
  let total = 0;
  while (cola.length) {
    const uno = cola.shift();
    const i = cola.findIndex(x => platoDe(x).equipo !== 'horno' || platoDe(uno).equipo !== 'horno');
    let pareja = null;
    if (i >= 0) pareja = cola.splice(i, 1)[0];
    total += CONFIG.montaje + Math.max(platoDe(uno).min, pareja ? platoDe(pareja).min : 0);
  }
  return total;
}
function cerrarCompra(estado) {
  const e = copia(estado);
  if (!e.platos.length) return { ok: false, motivo: 'No has cogido ni un plato', estado };
  const c = cestaDe(e.platos, e.oferta);
  if (c.total + CONFIG.fondo > CONFIG.presupuesto) return { ok: false, motivo: 'Te pasas del presupuesto', estado };
  e.cesta = c;
  e.compraTotal = redondear(c.total + CONFIG.fondo, 2);
  e.cestaTotal = c.total;
  e.euros = redondear(e.euros - e.compraTotal, 2);
  e.gastado = redondear(e.gastado + e.compraTotal, 2);
  e.pendientes = e.platos.slice();
  e.fase = 'cocina';
  return { ok: true, estado: e };
}

/* ---------- cocina del domingo ---------- */
/* Una tanda es un plato de horno y/o uno de fuego a la vez. Cuesta el montaje
   más lo que tarde el más lento: por eso emparejar bien ahorra tiempo de verdad. */
function puedeTanda(e, uno, otro) {
  const ids = [uno, otro].filter(Boolean);
  if (!ids.length) return { ok: false, motivo: 'Elige un plato' };
  if (uno && otro && uno === otro) return { ok: false, motivo: 'El mismo plato no puede ir en dos cacharros' };
  for (const id of ids) if (!e.pendientes.includes(id)) return { ok: false, motivo: 'Ese plato ya está cocinado' };
  // un solo horno: dos platos de horno a la vez no caben
  if (ids.length === 2 && ids.every(id => platoDe(id).equipo === 'horno')) return { ok: false, motivo: 'En el horno no caben dos platos a la vez' };
  const min = costeTanda(uno, otro);
  if (min > e.minutos) return { ok: false, motivo: 'No te da la tarde: te faltan ' + (min - e.minutos) + ' minutos' };
  if (e.nevera.length + ids.length > CONFIG.huecos) return { ok: false, motivo: 'No caben más táperes en la nevera' };
  return { ok: true, min };
}
function costeTanda(a, b) {
  const ids = [a, b].filter(Boolean);
  if (!ids.length) return 0;
  return CONFIG.montaje + Math.max(...ids.map(id => platoDe(id).min));
}
function tanda(estado, horno, fuego) {
  const v = puedeTanda(estado, horno, fuego);
  if (!v.ok) return { ok: false, motivo: v.motivo, estado };
  const e = copia(estado);
  const ids = [horno, fuego].filter(Boolean);
  e.minutos -= v.min;
  e.stats.minutosCocina += v.min;
  for (const id of ids) {
    const p = platoDe(id);
    e.pendientes = e.pendientes.filter(x => x !== id);
    e.nevera.push({ id: e.semilla + '-' + id + '-' + e.nevera.length, plato: id, nombre: p.nombre, raciones: p.raciones,
      caduca: p.caduca, bebe: p.bebe, gusta: p.gusta });
    e.stats.racionesCocidas += p.raciones;
    e.stats.platosCocinados.push(id);
  }
  return { ok: true, estado: e, min: v.min, platos: ids };
}
/* Lo que se queda sin cocinar se pierde: los ingredientes ya están comprados. */
function terminarCocina(estado) {
  const e = copia(estado);
  const sobran = e.pendientes.slice();
  e.stats.minutosCocina += 0;
  if (sobran.length) {
    e.agobio = limitar(e.agobio + 4 * sobran.length, 0, 100);
    e.stats.sinCocinar += sobran.length;
  }
  e.pendientes = [];
  e.fase = 'semana';
  e.dia = 1;
  return { estado: e, sobran };
}

/* ---------- la semana ---------- */
const AVISO_LLANO = {
  id: 'dia_llano',
  texto: 'Un día normal. Suena el despertador, el peque come, tú trabajas y a las 19:00 hay que resolver la cena.',
  opciones: [
    { t: 'Táper de la nevera, como estaba previsto', d: 'Para eso lo cocinaste el domingo.', e: { agobio: -1 } },
    { t: 'Improvisar algo con lo que haya', d: 'Pasta o huevos, lo que caiga.', e: { eur: -4, min: 20, agobio: 4 } },
    { t: 'Cenar fuera de casa', d: 'Un día es un día.', e: { eur: -18, agobio: -3 } }
  ]
};

function avisoDe(e) {
  const posibles = AVISOS.filter(a => a.dias.includes(e.dia) && (!a.cuando || a.cuando(e)));
  if (!posibles.length) return AVISO_LLANO;
  const i = resumen(e.semilla + '|aviso|' + e.dia) % posibles.length;
  return posibles[i];
}
function opcionesDia(e) { return (e.avisoHoy ? AVISOS.find(a => a.id === e.avisoHoy) || AVISO_LLANO : avisoDe(e)).opciones; }

function raciones(e) { return e.nevera.reduce((s, t) => s + t.raciones, 0); }
function hayBebe(e) { return e.nevera.some(t => t.bebe && t.raciones > 0); }

/* Elige el táper que se va a comer: por defecto el que caduca antes (para no tirar nada).
   Con `fondo` se come el que más aguanta, que es como se tira la comida sin querer. */
function elegirTaper(e, orden) {
  const vivos = e.nevera.filter(t => t.raciones > 0);
  if (!vivos.length) return null;
  vivos.sort((a, b) => orden === 'fondo' ? (b.caduca - a.caduca) || (b.gusta - a.gusta) : (a.caduca - b.caduca) || (b.gusta - a.gusta));
  return vivos[0];
}

function comer(estado) {
  const e = copia(estado);
  const detalle = [];
  const bebeHoy = hayBebe(e);
  const saltar = e.saltarComidas || 0;
  for (let k = 0; k < CONFIG.comidasPorDia; k++) {
    if (k < saltar) { detalle.push({ tipo: k ? 'cena' : 'comida', que: 'fuera de casa', raciones: 0 }); e.stats.saltadas++; continue; }
    const t = elegirTaper(e, e.ordenComida);
    if (t) {
      const n = Math.min(t.raciones, CONFIG.racionesComida);
      t.raciones -= n;
      e.stats.caseras++;
      e.stats.racionesComidas += n;
      detalle.push({ tipo: k ? 'cena' : 'comida', que: t.nombre, raciones: n });
      if (t.raciones <= 0) e.nevera = e.nevera.filter(x => x.id !== t.id);
    } else {
      e.stats.improvisionadas++;
      if (e.euros >= CONFIG.apañoPrecio) {
        e.euros = redondear(e.euros - CONFIG.apañoPrecio, 2);
        e.gastado = redondear(e.gastado + CONFIG.apañoPrecio, 2);
        e.stats.extras = redondear(e.stats.extras + CONFIG.apañoPrecio, 2);
        e.agobio = limitar(e.agobio + 5, 0, 100);
        detalle.push({ tipo: k ? 'cena' : 'comida', que: 'improvisado en el súper de abajo', raciones: 0 });
      } else {
        e.agobio = limitar(e.agobio + 12, 0, 100);
        detalle.push({ tipo: k ? 'cena' : 'comida', que: 'lo que hubiera en el armario', raciones: 0 });
      }
    }
  }
  e.saltarComidas = 0;
  e.ordenComida = null;
  /* el peque: si hay un plato que puede comer, se ahorra el potito del día */
  if (bebeHoy) {
    e.stats.diasBebe++;
    detalle.push({ tipo: 'peque', que: 'come de tu táper', raciones: 0 });
  } else if (e.potitos > 0) {
    e.potitos--;
    e.stats.potitosGastados++;
    detalle.push({ tipo: 'peque', que: 'potito', raciones: 0 });
  } else if (e.euros >= CONFIG.potitoPrecio) {
    e.euros = redondear(e.euros - CONFIG.potitoPrecio, 2);
    e.gastado = redondear(e.gastado + CONFIG.potitoPrecio, 2);
    e.stats.extras = redondear(e.stats.extras + CONFIG.potitoPrecio, 2);
    e.stats.potitosGastados++;
    e.agobio = limitar(e.agobio + 2, 0, 100);
    detalle.push({ tipo: 'peque', que: 'potito comprado a última hora', raciones: 0 });
  } else {
    e.agobio = limitar(e.agobio + 8, 0, 100);
    detalle.push({ tipo: 'peque', que: 'sin potito: arroz y plátano', raciones: 0 });
  }
  return { estado: e, detalle };
}

function tirarCaducados(estado) {
  const e = copia(estado);
  const malos = e.nevera.filter(t => t.caduca < e.dia);
  if (malos.length) {
    e.nevera = e.nevera.filter(t => t.caduca >= e.dia);
    e.stats.tiradas += malos.length;
    e.stats.racionesTiradas += malos.reduce((s, t) => s + t.raciones, 0);
    e.agobio = limitar(e.agobio + 2 * malos.length, 0, 100);
  }
  return { estado: e, malos };
}

function aplicarEfecto(estado, ef, dia) {
  const e = copia(estado);
  const notas = [];
  if (ef.eur) {
    if (ef.eur < 0 && e.euros + ef.eur < 0) {
      const falta = redondear(-(e.euros + ef.eur), 2);
      ef = { ...ef, eur: -e.euros };
      e.agobio = limitar(e.agobio + 6, 0, 100);
      notas.push('No te llegaba el dinero: faltaban ' + falta.toFixed(2).replace('.', ',') + ' €');
      e.stats.deudas++;
    }
    e.euros = redondear(e.euros + ef.eur, 2);
    if (ef.eur < 0) { e.gastado = redondear(e.gastado - ef.eur, 2); e.stats.extras = redondear(e.stats.extras - ef.eur, 2); }
    notas.push((ef.eur < 0 ? 'Has gastado ' : 'Has ingresado ') + Math.abs(ef.eur).toFixed(2).replace('.', ',') + ' €');
  }
  if (ef.agobio) {
    e.agobio = limitar(e.agobio + ef.agobio, 0, 100);
  }
  if (ef.min) {
    e.stats.minutosCocina += ef.min;
    notas.push(ef.min + ' minutos de fogones');
  }
  if (ef.raciones) {
    const caduca = Math.min(ef.caduca || 2, 7);
    const extra = { id: e.semilla + '-extra-' + dia + '-' + e.nevera.length, plato: 'tanda', nombre: ef.nombre || 'Tanda rápida de ' + (CONFIG.dias[dia - 1] || 'hoy'),
      raciones: ef.raciones, caduca: Math.max(caduca, dia), bebe: ef.bebe !== false, gusta: 2 };
    e.stats.racionesCocidas += ef.raciones;
    if (e.nevera.length < CONFIG.huecos) e.nevera.push(extra);
    else {
      const t = elegirTaper(e, 'fondo');
      if (t) { t.raciones += ef.raciones; t.caduca = Math.max(t.caduca, extra.caduca); }
    }
  }
  if (ef.tira) {
    for (let k = 0; k < ef.tira; k++) {
      const t = elegirTaper(e);
      if (!t) break;
      e.nevera = e.nevera.filter(x => x.id !== t.id);
      e.stats.tiradas++;
      e.stats.racionesTiradas += t.raciones;
      notas.push('Tiras ' + t.nombre);
    }
  }
  if (ef.congela) {
    let queda = ef.congela;
    const orden = e.nevera.slice().sort((a, b) => a.caduca - b.caduca);
    for (const t of orden) {
      if (queda <= 0) break;
      const n = Math.min(t.raciones, queda);
      t.raciones -= n; queda -= n; e.stats.congeladas += n;
      notas.push('Al congelador ' + n + ' raciones de ' + t.nombre);
    }
    e.nevera = e.nevera.filter(t => t.raciones > 0);
  }
  if (ef.potito) { e.potitos = Math.max(0, e.potitos + ef.potito); notas.push(ef.potito > 0 ? 'Compras ' + ef.potito + ' potitos' : 'Gastas potitos'); }
  if (ef.sinComida) e.saltarComidas = ef.sinComida;
  if (ef.orden) e.ordenComida = ef.orden;
  if (ef.riesgo === 'barriga') {
    const rnd = dado(e.semilla + '|barriga|' + dia);
    if (rnd() < 0.3) { e.agobio = limitar(e.agobio + 14, 0, 100); e.stats.barrigas++; notas.push('Te ha sentado mal y lo has pagado por la noche'); }
  }
  return { estado: e, notas };
}

/* Juega el día entero: se tiran los caducados, se aplica la opción y se come. */
function jugarDia(estado, indice) {
  const base = copia(estado);
  base.avisoHoy = avisoDe(base).id;
  const aviso = AVISOS.find(a => a.id === base.avisoHoy) || AVISO_LLANO;
  const op = aviso.opciones[indice];
  if (!op) return { ok: false, motivo: 'Esa opción no existe', estado };
  const t = tirarCaducados(base);
  let e = t.estado;
  const ap = aplicarEfecto(e, op.e, e.dia);
  e = ap.estado;
  const c = comer(e);
  e = c.estado;
  e.resultado = { aviso: aviso.id, titulo: aviso.texto, opcion: op.t, notas: ap.notas, detalle: c.detalle, tirados: t.malos.map(x => x.nombre) };
  e.dias.push({ dia: e.dia, aviso: aviso.id, opcion: indice, notas: ap.notas, detalle: c.detalle });
  return { ok: true, estado: e };
}

function siguienteDia(estado) {
  const e = copia(estado);
  e.dia++;
  e.resultado = null;
  e.avisoHoy = null;
  if (e.dia > 7) { e.fase = 'fin'; e.terminada = true; }
  return e;
}

/* ---------- informe ---------- */
function puntos(e) {
  const caseras = Math.round(e.stats.caseras * 40);
  const calma = Math.round((100 - e.agobio) * 2);
  const bolsillo = Math.round(limitar(e.euros, 0, 30) * 8);
  return limitar(caseras + calma + bolsillo, 0, 1000);
}
function informe(e) {
  const comidas = CONFIG.comidasPorDia * 7;
  const horasCocina = e.stats.minutosCocina / 60;
  const horasAhorradas = (comidas * CONFIG.minPorComida - e.stats.minutosCocina) / 60;
  const extras = e.stats.extras;
  const costeHora = horasAhorradas > 0.2 ? extras / horasAhorradas : 0;
  const porComida = e.stats.caseras ? e.gastado / e.stats.caseras : 0;
  return {
    puntos: puntos(e),
    caseras: e.stats.caseras, comidas, fuera: e.stats.improvisionadas, saltadas: e.stats.saltadas,
    racionesComidas: e.stats.racionesComidas,
    sinCocinar: e.stats.sinCocinar,
    horasCocina: redondear(horasCocina, 1),
    horasAhorradas: redondear(horasAhorradas, 1),
    costeHora: redondear(costeHora, 2),
    porComida: redondear(porComida, 2),
    gastado: redondear(e.gastado, 2), compra: redondear(e.compraTotal, 2), extras: redondear(extras, 2),
    euros: redondear(e.euros, 2), agobio: e.agobio,
    tiradas: e.stats.tiradas, racionesTiradas: e.stats.racionesTiradas,
    potitos: e.stats.potitosGastados, diasBebe: e.stats.diasBebe,
    platos: new Set(e.stats.platosCocinados).size,
    congeladas: e.stats.congeladas,
    medallas: MEDALLAS.filter(m => CONDICIONES[m.id](e)).map(m => m.id)
  };
}
function medallasDe(e) { return MEDALLAS.filter(m => CONDICIONES[m.id](e)); }

/* La semana del día: misma semilla para todo el que juegue hoy. */
function semillaDelDia(fecha) {
  const d = fecha || new Date();
  const inicio = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const semana = Math.floor((d - inicio) / 86400000 / 7) + 1;
  return 'semana-' + d.getUTCFullYear() + '-' + semana;
}

const Motor = {
  VERSION, nuevaPartida, ofertaDe, precioPlato, cestaDe, costeTotal, listaCompra, puedeElegir, alternar,
  minutosPlatos, minutosOptimos, cerrarCompra, puedeTanda, costeTanda, tanda, terminarCocina,
  avisoDe, opcionesDia, jugarDia, siguienteDia, comer, tirarCaducados, raciones, hayBebe,
  puntos, informe, medallasDe, semillaDelDia, redondear, CONFIG
};
if (typeof module !== 'undefined' && module.exports) module.exports = Motor;
if (typeof window !== 'undefined') window.M = Motor;
