/* Reglas puras del juego. No toca la pantalla: se puede ejecutar en Node.
   Todo lo que pasa sale del estado y de la semilla, así que la misma semana
   con las mismas decisiones da siempre el mismo resultado. */

const VERSION = 2;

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
const escenarioDe = id => ESCENARIOS.find(x => x.id === id) || ESCENARIOS[0];
/* Las reglas de esta partida: CONFIG con los cambios del tipo de semana. */
const reglas = e => ({ ...CONFIG, ...escenarioDe(e && e.escenario).reglas });
function platosDe(e) {
  const s = escenarioDe(e && e.escenario);
  return s.solo ? PLATOS.filter(s.solo) : PLATOS;
}

/* La oferta de la semana sale de la semilla: el mismo plato para todos los que
   jueguen esa semana, con un 25% en sus ingredientes. */
function ofertaDe(semilla, escenario) {
  const lista = platosDe({ escenario });
  return { plato: lista[Math.floor(dado(semilla + '|oferta')() * lista.length)].id, desc: 0.25 };
}

/* Dos compromisos que se conocen desde el domingo, en días distintos. */
function agendaDe(semilla) {
  const rnd = dado(semilla + '|agenda');
  const bolsa = AVISOS.filter(a => a.agenda);
  const agenda = {};
  while (Object.keys(agenda).length < 2) {
    const a = bolsa.splice(Math.floor(rnd() * bolsa.length), 1)[0];
    const libres = a.dias.filter(d => !agenda[d]);
    if (libres.length) agenda[libres[Math.floor(rnd() * libres.length)]] = a.id;
  }
  return agenda;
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
    if (items.length) out.push({ id: s.id, nombre: s.nombre, items, subtotal: redondear(items.reduce((a, b) => a + b.precio, 0), 2) });
  }
  return { secciones: out, total: c.total, packs: c.packs };
}

/* ---------- partida ---------- */
function nuevaPartida(op) {
  op = op || {};
  const semilla = String(op.semilla || Math.random().toString(36).slice(2, 10));
  const escenario = escenarioDe(op.escenario).id;
  const r = reglas({ escenario });
  return {
    version: VERSION, semilla, escenario, reto: op.reto || null,
    oferta: ofertaDe(semilla, escenario), agenda: agendaDe(semilla),
    fase: 'compra', dia: 0,
    euros: r.presupuesto, gastado: 0, agobio: r.agobioInicial,
    potitos: r.potitos, minutos: r.minutosCocina,
    platos: [], compraTotal: 0,
    pendientes: [], tandas: [], nevera: [], congelador: [], sec: 0,
    dias: [], ultimo: null, tiradosHoy: [], resultado: null, terminada: false,
    stats: { caseras: 0, improvisadas: 0, saltadas: 0, invitadas: 0, pagadasFuera: 0, repetidas: 0,
      racionesComidas: 0, racionesTiradas: 0, racionesCocidas: 0, racionesRegaladas: 0, tiradas: 0, sinCocinar: 0,
      potitosGastados: 0, minutosCocina: 0, diasBebe: 0, platosCocinados: [], tirados: [], barrigas: 0,
      congelados: 0, congeladosComidos: 0, extras: 0, deudas: 0 }
  };
}

/* ---------- compra ---------- */
function costeTotal(ids, oferta) { return redondear(cestaDe(ids, oferta).total + CONFIG.fondo, 2); }
function puedeElegir(e, id) {
  const p = platoDe(id), r = reglas(e);
  if (!p || !platosDe(e).includes(p)) return { ok: false, motivo: 'Ese plato no está esta semana' };
  if (e.platos.includes(id)) return { ok: true };
  if (e.platos.length >= r.maxPlatos) return { ok: false, motivo: 'Ocho platos es el tope de un domingo' };
  if (costeTotal(e.platos.concat(id), e.oferta) > r.presupuesto) return { ok: false, motivo: 'Te pasas del presupuesto' };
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
function minutosPlatos(ids) { return ids.reduce((s, id) => s + platoDe(id).min, 0); }
const chocan = (a, b) => platoDe(a).equipo === 'horno' && platoDe(b).equipo === 'horno';
/* Lo que se tarda con dos cacharros: el plato más largo de cada tanda manda, y en el
   horno no caben dos a la vez. Se empareja de más largo a más corto. */
function minutosOptimos(ids) {
  const cola = ids.slice().sort((a, b) => platoDe(b).min - platoDe(a).min);
  let total = 0;
  while (cola.length) {
    const uno = cola.shift();
    const i = cola.findIndex(x => !chocan(uno, x));
    if (i >= 0) cola.splice(i, 1);
    total += CONFIG.montaje + platoDe(uno).min;
  }
  return total;
}
/* Qué comidas de la semana cubre una cesta, comiendo siempre lo que caduca antes y
   congelando lo que se deja hasta llenar el congelador. Devuelve 0, 1 o 2 por día. */
function cobertura(e, ids) {
  const r = reglas(e);
  const t = ids.map(id => { const p = platoDe(id); return { r: p.raciones, c: p.caduca, f: p.congela }; });
  t.filter(x => x.f).sort((a, b) => b.r - a.r).slice(0, Math.min(r.congelador, Math.max(0, t.length - 3))).forEach(x => { x.c = 8; });
  const dias = [];
  for (let d = 1; d <= 7; d++) {
    let n = 0;
    for (let k = 0; k < r.comidasPorDia; k++) {
      let falta = r.racionesComida;
      for (const x of t.filter(y => y.r > 0 && y.c >= d).sort((a, b) => a.c - b.c)) {
        const q = Math.min(falta, x.r); x.r -= q; falta -= q;
        if (!falta) break;
      }
      if (!falta) n++;
    }
    dias.push(n);
  }
  return dias;
}
function cerrarCompra(estado) {
  const e = copia(estado);
  if (!e.platos.length) return { ok: false, motivo: 'No has cogido ni un plato', estado };
  const total = costeTotal(e.platos, e.oferta);
  if (total > reglas(e).presupuesto) return { ok: false, motivo: 'Te pasas del presupuesto', estado };
  e.compraTotal = total;
  e.euros = redondear(e.euros - total, 2);
  e.gastado = redondear(e.gastado + total, 2);
  e.pendientes = e.platos.slice();
  e.fase = 'cocina';
  return { ok: true, estado: e };
}

/* ---------- cocina del domingo ---------- */
/* Una tanda son uno o dos platos a la vez. Cuesta el montaje más lo que tarde el
   más lento: por eso emparejar bien ahorra tiempo de verdad. */
function costeTanda(a, b) {
  const ids = [a, b].filter(Boolean);
  return ids.length ? CONFIG.montaje + Math.max(...ids.map(id => platoDe(id).min)) : 0;
}
function puedeTanda(e, uno, otro) {
  const ids = [uno, otro].filter(Boolean);
  if (!ids.length) return { ok: false, motivo: 'Elige un plato' };
  if (uno === otro) return { ok: false, motivo: 'El mismo plato no puede ir en dos cacharros' };
  for (const id of ids) if (!e.pendientes.includes(id)) return { ok: false, motivo: 'Ese plato ya está cocinado' };
  if (ids.length === 2 && chocan(uno, otro)) return { ok: false, motivo: 'En el horno no caben dos platos a la vez' };
  const min = costeTanda(uno, otro);
  if (min > e.minutos) return { ok: false, motivo: 'No te da la tarde: faltan ' + (min - e.minutos) + ' minutos' };
  if (e.nevera.length + ids.length > reglas(e).huecos) return { ok: false, motivo: 'No caben más táperes: pasa alguno al congelador' };
  return { ok: true, min };
}
function tanda(estado, uno, otro) {
  const v = puedeTanda(estado, uno, otro);
  if (!v.ok) return { ok: false, motivo: v.motivo, estado };
  const e = copia(estado);
  const ids = [uno, otro].filter(Boolean);
  const mins = ids.map(id => platoDe(id).min);
  e.tandas.push({ ids, desde: reglas(e).minutosCocina - e.minutos, min: v.min, parado: ids.length === 2 ? Math.abs(mins[0] - mins[1]) : mins[0] });
  e.minutos -= v.min;
  e.stats.minutosCocina += v.min;
  for (const id of ids) {
    const p = platoDe(id);
    e.pendientes = e.pendientes.filter(x => x !== id);
    e.nevera.push({ id: 't' + (++e.sec), plato: id, nombre: p.nombre, raciones: p.raciones,
      caduca: p.caduca, bebe: p.bebe, gusta: p.gusta, congela: p.congela, mejora: !!p.mejora });
    e.stats.racionesCocidas += p.raciones;
    e.stats.platosCocinados.push(id);
  }
  return { ok: true, estado: e, min: v.min, platos: ids };
}
/* Lo que se queda sin cocinar se pierde: los ingredientes ya están comprados. */
function terminarCocina(estado) {
  const e = copia(estado);
  const sobran = e.pendientes.slice();
  e.agobio = limitar(e.agobio + 4 * sobran.length, 0, 100);
  e.stats.sinCocinar += sobran.length;
  e.pendientes = [];
  e.fase = 'semana';
  e.dia = 1;
  return { estado: e, sobran };
}

/* ---------- congelador ---------- */
/* Congelar para el reloj. Al sacarlo, el táper aguanta hoy y mañana, y ya no se vuelve a congelar. */
function congelar(estado, id) {
  const e = copia(estado);
  const t = e.nevera.find(x => x.id === id);
  if (!t) return { ok: false, motivo: 'Ese táper no está en la nevera', estado };
  if (!t.congela) return { ok: false, motivo: t.descongelado ? 'Lo descongelado no se vuelve a congelar' : t.nombre + ' no aguanta el congelador', estado };
  if (e.congelador.length >= reglas(e).congelador) return { ok: false, motivo: 'El congelador está lleno', estado };
  e.nevera = e.nevera.filter(x => x.id !== id);
  e.congelador.push(t);
  e.stats.congelados++;
  return { ok: true, estado: e, taper: t };
}
function descongelar(estado, id) {
  const e = copia(estado);
  const t = e.congelador.find(x => x.id === id);
  if (!t) return { ok: false, motivo: 'Ese táper no está en el congelador', estado };
  if (e.nevera.length >= reglas(e).huecos) return { ok: false, motivo: 'La nevera está llena', estado };
  e.congelador = e.congelador.filter(x => x.id !== id);
  if (e.fase === 'semana') { t.caduca = e.dia + 1; t.descongelado = true; t.congela = false; }
  else e.stats.congelados--;           // el domingo es solo cambiar de idea
  e.nevera.push(t);
  return { ok: true, estado: e, taper: t };
}

/* ---------- la semana ---------- */
const avisoPorId = id => AVISOS.find(a => a.id === id) || AVISO_LLANO;
/* Lo apuntado en la agenda manda. Si no, sale un aviso que venga a cuento y no se repita. */
function avisoDe(e) {
  if (e.agenda && e.agenda[e.dia]) return avisoPorId(e.agenda[e.dia]);
  const vistos = e.dias.map(d => d.aviso).concat(Object.values(e.agenda || {}));
  const posibles = AVISOS.filter(a => a.dias.includes(e.dia) && !vistos.includes(a.id) && (!a.cuando || a.cuando(e)));
  const n = resumen(e.semilla + '|aviso|' + e.dia);
  if (!posibles.length || (n % 9 === 0 && !vistos.includes('dia_llano'))) return AVISO_LLANO;
  return posibles[Math.floor(dado(e.semilla + '|cual|' + e.dia)() * posibles.length)];
}
function opcionesDia(e) { return avisoDe(e).opciones; }
/* Con el agobio por las nubes no hay cuerpo para encender los fogones. */
function puedeOpcion(e, op) {
  if (op.e.min && e.agobio >= CONFIG.agobioTope) return { ok: false, motivo: 'Con este agobio no hay cuerpo para cocinar' };
  return { ok: true };
}

function raciones(e) { return e.nevera.reduce((s, t) => s + t.raciones, 0); }
function gustoDe(t, dia) { return Math.min(3, t.gusta + (t.mejora && dia >= 2 ? 1 : 0)); }

/* El táper que toca: el que caduca antes y, si se puede, distinto del último plato. */
function elegirTaper(e, evitar) {
  const vivos = e.nevera.filter(t => t.raciones > 0).sort((a, b) => a.caduca - b.caduca || gustoDe(b, e.dia) - gustoDe(a, e.dia));
  if (!vivos.length) return null;
  const primero = vivos[0];
  if (primero.plato !== evitar || primero.caduca <= e.dia) return primero;
  return vivos.find(t => t.plato !== evitar) || primero;
}

function pagar(e, cuanto) {
  e.euros = redondear(e.euros - cuanto, 2);
  e.gastado = redondear(e.gastado + cuanto, 2);
  e.stats.extras = redondear(e.stats.extras + cuanto, 2);
}
const agobiar = (e, n) => { e.agobio = limitar(e.agobio + n, 0, 100); };

function comerDe(e, t) {
  const n = Math.min(t.raciones, CONFIG.racionesComida);
  t.raciones -= n;
  e.stats.racionesComidas += n;
  if (t.descongelado && !t.contado) { t.contado = true; e.stats.congeladosComidos++; }
  if (t.raciones <= 0) e.nevera = e.nevera.filter(x => x.id !== t.id);
  return n;
}

/* Las dos comidas del día. `menu` dice qué táper va en cada una; lo que falte se elige solo. */
function comer(estado, menu, salta) {
  const e = copia(estado);
  const detalle = [];
  let bebe = false;
  menu = menu || {}; salta = salta || {};
  for (const tipo of ['comida', 'cena']) {
    if (salta[tipo]) {
      const s = salta[tipo];
      if (s.casera) e.stats.caseras++;
      else { e.stats.saltadas++; if (s.invita) e.stats.invitadas++; else e.stats.pagadasFuera++; }
      e.ultimo = null;
      detalle.push({ tipo, que: s.por, clase: s.casera ? 'casera' : s.invita ? 'invita' : 'fuera' });
      continue;
    }
    const t = e.nevera.find(x => x.id === menu[tipo]) || elegirTaper(e, e.ultimo);
    if (!t) {
      e.stats.improvisadas++;
      e.ultimo = null;
      if (e.euros >= CONFIG.apañoPrecio) {
        pagar(e, CONFIG.apañoPrecio); agobiar(e, 5);
        detalle.push({ tipo, que: 'algo del súper de abajo', clase: 'apaño', eur: CONFIG.apañoPrecio, agobio: 5 });
      } else {
        agobiar(e, 12);
        detalle.push({ tipo, que: 'lo que había en el armario', clase: 'apaño', agobio: 12 });
      }
      continue;
    }
    const d = { tipo, que: t.nombre, plato: t.plato, clase: 'taper', agobio: 0 };
    if (e.ultimo === t.plato) { d.agobio += 3; d.repite = true; e.stats.repetidas++; }
    else if (gustoDe(t, e.dia) >= 3) { d.agobio -= 2; d.gusta = true; }
    if (t.bebe) bebe = true;
    e.ultimo = t.plato;
    let falta = CONFIG.racionesComida - comerDe(e, t);
    if (falta > 0) {
      const otro = elegirTaper(e, null);
      if (otro) {
        // media comida de cada: solo se gasta la ración que falta
        otro.raciones -= falta; e.stats.racionesComidas += falta;
        if (otro.bebe) bebe = true;
        if (otro.raciones <= 0) e.nevera = e.nevera.filter(x => x.id !== otro.id);
        d.con = otro.nombre;
      } else { d.agobio += 2; d.corta = true; }
    }
    agobiar(e, d.agobio);
    e.stats.caseras++;
    detalle.push(d);
  }
  /* el peque come de lo que haya hoy en la mesa; si nada le vale, potito */
  const precio = reglas(e).potitoPrecio;
  if (bebe || salta.peque) {
    e.stats.diasBebe++;
    detalle.push({ tipo: 'peque', que: bebe ? 'come de tu táper' : 'come con vosotros', clase: 'taper' });
  } else if (e.potitos > 0) {
    e.potitos--; e.stats.potitosGastados++;
    detalle.push({ tipo: 'peque', que: e.potitos ? 'potito (quedan ' + e.potitos + ')' : 'el último potito', clase: 'potito' });
  } else if (e.euros >= precio) {
    pagar(e, precio); agobiar(e, 2); e.stats.potitosGastados++;
    detalle.push({ tipo: 'peque', que: 'potito comprado a última hora', clase: 'apaño', eur: precio, agobio: 2 });
  } else {
    agobiar(e, 8);
    detalle.push({ tipo: 'peque', que: 'arroz blanco y plátano', clase: 'apaño', agobio: 8 });
  }
  return { estado: e, detalle };
}

function tirar(e, t) {
  e.nevera = e.nevera.filter(x => x.id !== t.id);
  e.stats.tiradas++;
  e.stats.racionesTiradas += t.raciones;
  e.stats.tirados.push({ plato: t.plato, nombre: t.nombre, raciones: t.raciones, dia: e.dia, congela: !!t.congela });
}
function tirarCaducados(estado) {
  const e = copia(estado);
  const malos = e.nevera.filter(t => t.caduca < e.dia);
  malos.forEach(t => { tirar(e, t); agobiar(e, 2); });
  return { estado: e, malos };
}

const enEuros = n => n.toFixed(2).replace('.', ',') + ' €';
function aplicarEfecto(estado, ef, dia) {
  const e = copia(estado);
  const notas = [];
  if (ef.eur < 0) {
    const puede = Math.min(-ef.eur, e.euros);
    if (puede < -ef.eur) {
      agobiar(e, 6); e.stats.deudas++;
      notas.push('No te llegaba: has pedido prestados ' + enEuros(-ef.eur - puede));
    }
    pagar(e, puede);
    notas.push('Has gastado ' + enEuros(puede));
  } else if (ef.eur) {
    e.euros = redondear(e.euros + ef.eur, 2);
    notas.push('Has ingresado ' + enEuros(ef.eur));
  }
  if (ef.agobio) agobiar(e, ef.agobio);
  if (ef.min) { e.stats.minutosCocina += ef.min; notas.push(ef.min + ' minutos de fogones'); }
  if (ef.tira) {
    for (let k = 0; k < ef.tira; k++) {
      const t = elegirTaper(e);
      if (!t) break;
      if (ef.regalo) {
        e.nevera = e.nevera.filter(x => x.id !== t.id);
        e.stats.racionesRegaladas += t.raciones;
        notas.push('Regalas ' + t.nombre);
      } else { tirar(e, t); notas.push('Tiras ' + t.nombre); }
    }
  }
  if (ef.congela) {
    const orden = e.nevera.filter(t => t.congela).sort((a, b) => a.caduca - b.caduca);
    let n = 0;
    for (const t of orden) {
      if (n >= ef.congela || e.congelador.length >= reglas(e).congelador) break;
      e.nevera = e.nevera.filter(x => x.id !== t.id);
      e.congelador.push(t); e.stats.congelados++; n++;
      notas.push('Al congelador: ' + t.nombre);
    }
    if (!n) notas.push('No había nada que congelar o no cabía');
  }
  if (ef.raciones) {
    e.stats.racionesCocidas += ef.raciones;
    const nuevo = { id: 't' + (++e.sec), plato: 'extra-' + dia, nombre: ef.nombre || 'Tanda rápida del ' + CONFIG.dias[dia - 1],
      raciones: ef.raciones, caduca: dia + (ef.caduca || 2) - 1, bebe: ef.bebe !== false, gusta: 2, congela: true, mejora: false };
    if (e.nevera.length < reglas(e).huecos) { e.nevera.push(nuevo); notas.push('Entra un táper: ' + nuevo.nombre); }
    else { e.stats.racionesRegaladas += ef.raciones; notas.push('No cabía en la nevera: ' + nuevo.nombre + ' se va con la vecina'); }
  }
  if (ef.potito) { e.potitos += ef.potito; notas.push('Entran ' + ef.potito + ' potitos'); }
  if (ef.riesgo === 'barriga' && dado(e.semilla + '|barriga|' + dia)() < 0.4) {
    agobiar(e, 14); e.stats.barrigas++;
    notas.push('Te ha sentado mal y lo has pagado por la noche');
  }
  return { estado: e, notas };
}
/* Qué comidas del día quedan resueltas por la opción elegida. */
function saltaDe(ef) {
  const s = { peque: !!ef.peque };
  if (ef.salta) s[ef.salta] = { por: ef.por, casera: !!ef.casera, invita: !!ef.invita };
  return s;
}
/* Cómo queda la mesa si eliges esa opción: táperes disponibles y menú propuesto. */
function prever(estado, indice, menu) {
  const op = opcionesDia(estado)[indice];
  const e = op ? aplicarEfecto(estado, op.e, estado.dia).estado : copia(estado);
  const salta = op ? saltaDe(op.e) : {};
  const c = comer(e, menu, salta);
  const propuesto = {};
  const tras = copia(e);
  for (const tipo of ['comida', 'cena']) {
    if (salta[tipo]) { tras.ultimo = null; continue; }
    const t = tras.nevera.find(x => x.id === (menu || {})[tipo]) || elegirTaper(tras, tras.ultimo);
    if (!t) continue;
    propuesto[tipo] = t.id;
    tras.ultimo = t.plato;
    t.raciones -= CONFIG.racionesComida;
    if (t.raciones <= 0) tras.nevera = tras.nevera.filter(x => x.id !== t.id);
  }
  return { nevera: e.nevera, salta, menu: propuesto, detalle: c.detalle };
}

/* Juega el día entero: se aplica la opción y se come. */
function jugarDia(estado, indice, menu) {
  const base = tirarCaducados(estado).estado;
  const aviso = avisoDe(base);
  const op = aviso.opciones[indice];
  if (!op) return { ok: false, motivo: 'Esa opción no existe', estado };
  const v = puedeOpcion(base, op);
  if (!v.ok) return { ok: false, motivo: v.motivo, estado };
  const ap = aplicarEfecto(base, op.e, base.dia);
  const c = comer(ap.estado, menu, saltaDe(op.e));
  const e = c.estado;
  e.resultado = { aviso: aviso.id, opcion: op.t, notas: ap.notas, detalle: c.detalle, agobio: e.agobio - estado.agobio, euros: redondear(e.euros - estado.euros, 2) };
  e.dias.push({ dia: e.dia, aviso: aviso.id, opcion: indice, detalle: c.detalle, agobio: e.agobio });
  return { ok: true, estado: e };
}

function siguienteDia(estado) {
  let e = copia(estado);
  e.dia++;
  e.resultado = null;
  e.tiradosHoy = [];
  if (e.dia > 7) { e.fase = 'fin'; e.terminada = true; return e; }
  const t = tirarCaducados(e);
  e = t.estado;
  e.tiradosHoy = t.malos.map(x => x.nombre);
  return e;
}

/* ---------- informe ---------- */
function desglose(e) {
  return {
    mesa: Math.min(560, e.stats.caseras * 40 + e.stats.invitadas * 30),
    calma: Math.round((100 - e.agobio) * 1.6),
    bolsillo: Math.round(limitar(e.euros, 0, 40) * 3.5),
    // sin comida casera no hay mérito en no tirar nada
    aprovechar: Math.round(Math.max(0, 140 - e.stats.racionesTiradas * 12 - e.stats.sinCocinar * 25) * Math.min(1, e.stats.caseras / 10))
  };
}
function puntos(e) { return limitar(Object.values(desglose(e)).reduce((a, b) => a + b, 0), 0, 1000); }
const RANGOS = [
  [880, 'Leyenda del táper', 'Tu nevera debería salir en una revista de logística.'],
  [800, 'Jefatura de cocina', 'La semana ha ido sobre raíles y encima habéis cenado bien.'],
  [680, 'Domingo bien aprovechado', 'La nevera ha cumplido. Queda margen en la cartera y en la calma.'],
  [520, 'Superviviente', 'Nadie ha pasado hambre. No preguntéis más.'],
  [0, 'La nevera ha ganado', 'Ha sido una semana. Eso no os lo quita nadie.']
];
function rango(p) { const r = RANGOS.find(x => p >= x[0]); return { nombre: r[1], texto: r[2] }; }

/* Dos o tres pistas concretas para la próxima semana, de lo más caro a lo menos. */
function consejos(e) {
  const s = e.stats, out = [];
  const peor = s.tirados.slice().sort((a, b) => b.raciones - a.raciones)[0];
  if (peor) out.push('Has tirado ' + peor.raciones + (peor.raciones === 1 ? ' ración' : ' raciones') + ' de ' + peor.nombre + '. ' + (peor.congela ? 'Al congelador el domingo y habría llegado al fin de semana.' : 'No se congela: mejor para lunes y martes, o menos cantidad.'));
  if (s.sinCocinar) out.push('Se quedaron ' + s.sinCocinar + ' platos sin cocinar. Empareja platos de duración parecida, uno de horno y otro de fuego.');
  if (s.improvisadas >= 2) out.push(s.improvisadas + ' comidas improvisadas. Hacen falta 28 raciones para no abrir la cartera: mira la tira de días al comprar.');
  const parado = e.tandas.reduce((a, t) => a + t.parado, 0);
  if (parado >= 60) out.push('Un cacharro estuvo parado ' + parado + ' minutos el domingo. Es tiempo que ya habías pagado.');
  if (s.repetidas >= 3) out.push('Has repetido plato ' + s.repetidas + ' veces seguidas. Alternar táperes baja el agobio gratis.');
  if (s.potitosGastados >= 4) out.push(s.potitosGastados + ' potitos. Pon en la mesa cada día un plato que valga para el peque.');
  if (!s.congelados && s.caseras < 14) out.push('No has usado el congelador, y es lo que hace que haya viernes, sábado y domingo.');
  if (!out.length) out.push('Nada que corregir. Prueba con otro tipo de semana, que esta ya te la sabes.');
  return out.slice(0, 3);
}
function informe(e) {
  const comidas = CONFIG.comidasPorDia * 7;
  const s = e.stats, p = puntos(e);
  return {
    puntos: p, desglose: desglose(e), rango: rango(p), consejos: consejos(e),
    caseras: s.caseras, comidas, improvisadas: s.improvisadas, saltadas: s.saltadas,
    sinCocinar: s.sinCocinar,
    horasCocina: redondear(s.minutosCocina / 60, 1),
    horasAhorradas: redondear((s.caseras * CONFIG.minPorComida - s.minutosCocina) / 60, 1),
    porComida: s.caseras ? redondear(e.gastado / s.caseras, 2) : 0,
    gastado: redondear(e.gastado, 2), compra: redondear(e.compraTotal, 2), extras: redondear(s.extras, 2),
    euros: redondear(e.euros, 2), agobio: e.agobio,
    tiradas: s.tiradas, racionesTiradas: s.racionesTiradas,
    potitos: s.potitosGastados, diasBebe: s.diasBebe,
    platos: new Set(s.platosCocinados).size, congelados: s.congelados,
    medallas: medallasDe(e).map(m => m.id)
  };
}
function medallasDe(e) { return MEDALLAS.filter(m => CONDICIONES[m.id](e)); }
/* Un cuadrado por día: verde si todo salió de casa o invitaron, amarillo a medias, rojo si no. */
function cuadros(e) {
  return e.dias.map(d => {
    const n = d.detalle.filter(x => x.tipo !== 'peque' && ['taper', 'casera', 'invita'].includes(x.clase)).length;
    return n === 2 ? 'bien' : n === 1 ? 'medio' : 'mal';
  });
}

/* El reto de la semana: misma semilla y mismo tipo de semana para todo el mundo. */
function retoDe(fecha) {
  const d = fecha || new Date();
  const inicio = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const semana = Math.floor((d - inicio) / 86400000 / 7) + 1;
  const semilla = 'semana-' + d.getUTCFullYear() + '-' + semana;
  return { semilla, semana, escenario: ESCENARIOS[resumen(semilla) % ESCENARIOS.length].id };
}

const Motor = {
  VERSION, nuevaPartida, reglas, escenarioDe, platosDe, ofertaDe, agendaDe, precioPlato, cestaDe, costeTotal, listaCompra,
  puedeElegir, alternar, minutosPlatos, minutosOptimos, cobertura, cerrarCompra, puedeTanda, costeTanda, tanda, terminarCocina,
  congelar, descongelar, avisoPorId, avisoDe, opcionesDia, puedeOpcion, prever, jugarDia, siguienteDia, comer, tirarCaducados,
  raciones, gustoDe, puntos, desglose, rango, informe, medallasDe, cuadros, retoDe, resumen, dado, platoDe, ingDe, CONFIG
};
if (typeof module !== 'undefined' && module.exports) module.exports = Motor;
if (typeof window !== 'undefined') window.M = Motor;
