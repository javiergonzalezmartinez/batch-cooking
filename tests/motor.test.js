const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const ctx = vm.createContext({ module: { exports: {} }, console, Math, Set, Date });
for (const f of ['js/datos.js', 'js/motor.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx, { filename: f });
}
const M = ctx.module.exports;
const D = vm.runInContext('({CONFIG,INGREDIENTES,PLATOS,AVISOS,AVISO_LLANO,ESCENARIOS,MEDALLAS,SECCIONES,CONDICIONES})', ctx);

const nueva = (semilla) => M.nuevaPartida({ semilla: semilla || 'prueba' });

/* Compra una cesta concreta y cocina los platos en el mejor orden posible. */
function cocinarTodo(e, platos) {
  let s = e;
  for (const id of platos) {
    const r = M.alternar(s, id);
    assert.ok(r.ok, 'no deja elegir ' + id + ': ' + r.motivo);
    s = r.estado;
  }
  const c = M.cerrarCompra(s);
  assert.ok(c.ok, c.motivo);
  s = c.estado;
  const minDe = id => D.PLATOS.find(p => p.id === id).min;
  while (s.pendientes.length) {
    const orden = s.pendientes.slice().sort((a, b) => minDe(b) - minDe(a));
    let hecho = false;
    // el plato más largo, con el más largo que pueda compartir tanda
    for (let i = 1; i < orden.length && !hecho; i++) {
      const v = M.puedeTanda(s, orden[0], orden[i]);
      if (v.ok) { s = M.tanda(s, orden[0], orden[i]).estado; hecho = true; }
    }
    if (!hecho) {
      const v = M.puedeTanda(s, orden[0], null);
      if (!v.ok) break;
      s = M.tanda(s, orden[0], null).estado;
    }
  }
  return M.terminarCocina(s);
}

/* La opción pedida o, si el agobio la bloquea, la primera que se pueda. */
function jugarAzar(s, i) {
  for (const k of [i, 0, 1, 2]) { const r = M.jugarDia(s, k); if (r.ok) return r.estado; }
  assert.fail('ninguna opción disponible');
}

function semana(estado, decide) {
  let s = estado, vueltas = 0;
  while (!s.terminada) {
    assert.ok(vueltas++ < 20, 'la semana no termina');
    const ops = M.opcionesDia(s);
    let i = decide(s, ops);
    if (i < 0 || i >= ops.length) i = 0;
    s = M.siguienteDia(jugarAzar(s, i));
  }
  return s;
}

test('el contenido está completo y bien formado', () => {
  assert.strictEqual(new Set(D.PLATOS.map(p => p.id)).size, D.PLATOS.length, 'platos repetidos');
  assert.strictEqual(new Set(D.INGREDIENTES.map(i => i.id)).size, D.INGREDIENTES.length, 'ingredientes repetidos');
  assert.strictEqual(new Set(D.AVISOS.map(a => a.id)).size, D.AVISOS.length, 'avisos repetidos');
  assert.ok(D.PLATOS.length >= 30, 'pocos platos');
  assert.ok(D.AVISOS.length >= 30, 'pocos avisos');
  for (const p of D.PLATOS) {
    assert.ok(['horno', 'fuego', 'frio'].includes(p.equipo), p.id + ' equipo');
    assert.ok(p.raciones >= 3 && p.raciones <= 5, p.id + ' raciones');
    assert.ok(p.min >= 20 && p.min <= 90, p.id + ' minutos');
    assert.ok(p.caduca >= 2 && p.caduca <= 4, p.id + ' caducidad');
    assert.ok(p.ing.length >= 3, p.id + ' ingredientes');
    assert.ok(p.nota && p.nota.length > 20, p.id + ' nota');
    for (const [id, cant] of p.ing) {
      assert.ok(D.INGREDIENTES.some(i => i.id === id), p.id + ' usa ingrediente que no existe: ' + id);
      assert.ok(cant > 0 && cant <= 1, p.id + ' cantidad rara en ' + id);
    }
  }
  for (const a of [...D.AVISOS, { ...D.AVISO_LLANO, dias: [1] }]) {
    assert.ok(a.dias.length >= 1 && a.dias.every(d => d >= 1 && d <= 7), a.id + ' días');
    assert.strictEqual(a.opciones.length, 3, a.id + ' opciones');
    assert.ok(a.texto.length > 30, a.id + ' texto');
    for (const o of a.opciones) {
      assert.ok(o.t && o.d, a.id + ' opción sin título o descripción');
      const claves = Object.keys(o.e);
      for (const k of claves) {
        assert.ok(['eur', 'agobio', 'min', 'raciones', 'caduca', 'tira', 'congela', 'potito', 'salta', 'por', 'casera', 'invita', 'peque', 'regalo', 'riesgo', 'bebe', 'nombre'].includes(k), a.id + ' efecto raro: ' + k);
      }
    }
    // siempre hay una salida sin fogones, para cuando el agobio no deja cocinar
    assert.ok(a.opciones.some(o => !o.e.min), a.id + ' sin salida sin cocinar');
    for (const o of a.opciones) if (o.e.salta) assert.ok(o.e.por, a.id + ' salta sin decir dónde se come');
    // cada aviso tiene al menos una salida que no cuesta dinero
    assert.ok(a.opciones.some(o => !(o.e.eur < 0)), a.id + ' sin salida gratis');
  }
  for (const m of D.MEDALLAS) assert.strictEqual(typeof D.CONDICIONES[m.id], 'function', m.id);
  for (const s of D.SECCIONES) assert.ok(D.INGREDIENTES.some(i => i.seccion === s.id), 'sección vacía: ' + s.id);
});

test('la cesta compra paquetes enteros y los comparte entre platos', () => {
  const c = M.cestaDe(['lentejas', 'garbanzos'], null);
  for (const k in c.packs) assert.strictEqual(c.packs[k], Math.ceil(D.PLATOS.filter(p => ['lentejas', 'garbanzos'].includes(p.id)).reduce((s, p) => s + (p.ing.find(x => x[0] === k) || [0, 0])[1], 0) - 1e-9), k);
  const suma = Object.keys(c.packs).reduce((s, k) => s + c.packs[k] * D.INGREDIENTES.find(i => i.id === k).precio, 0);
  assert.ok(Math.abs(suma - c.total) < 0.011, 'el total no cuadra con los paquetes');

  // dos platos que comparten cebolla y tomate salen más baratos juntos que por separado
  const juntos = M.cestaDe(['boloñesa', 'albondigas'], null).total;
  const porSeparado = M.precioPlato(D.PLATOS.find(p => p.id === 'boloñesa'), null) + M.precioPlato(D.PLATOS.find(p => p.id === 'albondigas'), null);
  assert.ok(juntos < porSeparado, 'compartir ingredientes debería abaratar: ' + juntos + ' vs ' + porSeparado);
});

test('la lista de la compra cuadra con la cesta y va por secciones', () => {
  const l = M.listaCompra(['lentejas', 'salmon', 'tortilla'], null);
  const suma = l.secciones.reduce((s, x) => s + x.subtotal, 0);
  assert.ok(Math.abs(suma - l.total) < 0.02, 'los subtotales no suman el total');
  assert.ok(l.secciones.length >= 3, 'pocas secciones');
  for (const s of l.secciones) for (const it of s.items) {
    assert.ok(it.nombre && it.formato && it.packs >= 1 && it.precio > 0);
  }
});

test('la oferta de la semana es la misma para la misma semilla y descuenta', () => {
  const a = M.ofertaDe('semana-2026-53'), b = M.ofertaDe('semana-2026-53'), c = M.ofertaDe('otra');
  assert.strictEqual(a.plato, b.plato);
  const p = D.PLATOS.find(x => x.id === a.plato);
  assert.ok(M.precioPlato(p, a) < M.precioPlato(p, null), 'la oferta no descuenta');
  assert.ok(typeof c.plato === 'string');
});

test('comprar descuenta del presupuesto y no deja pasarse', () => {
  let e = nueva();
  const caros = D.PLATOS.slice().sort((x, y) => M.precioPlato(y, e.oferta) - M.precioPlato(x, e.oferta));
  for (const p of caros) { const r = M.alternar(e, p.id); if (r.ok) e = r.estado; }
  assert.ok(M.cestaDe(e.platos, e.oferta).total <= D.CONFIG.presupuesto, 'la cesta se pasa del presupuesto');
  assert.ok(e.platos.length <= D.CONFIG.huecos, 'más platos que huecos');
  const c = M.cerrarCompra(e);
  assert.ok(c.ok);
  assert.ok(Math.abs(c.estado.euros - (D.CONFIG.presupuesto - c.estado.compraTotal)) < 0.011);
  assert.strictEqual(c.estado.fase, 'cocina');
  assert.strictEqual(c.estado.pendientes.length, e.platos.length);
});

test('una tanda cuesta el montaje más el plato más lento', () => {
  const e = { pendientes: ['pollo_asado', 'crema'], minutos: 200, nevera: [] };
  assert.strictEqual(M.costeTanda('pollo_asado', 'crema'), D.CONFIG.montaje + 75);
  assert.strictEqual(M.costeTanda('crema', null), D.CONFIG.montaje + 30);
  assert.strictEqual(M.costeTanda(null, null), 0);
  const v = M.puedeTanda(e, 'pollo_asado', 'crema');
  assert.ok(v.ok);
  assert.strictEqual(v.min, 80);
  assert.ok(!M.puedeTanda({ pendientes: ['pollo_asado'], minutos: 200, nevera: [] }, 'pollo_asado', null).ok === false);
  assert.ok(!M.puedeTanda({ pendientes: ['crema'], minutos: 200, nevera: [] }, 'crema', 'crema').ok);
  assert.ok(!M.puedeTanda({ pendientes: ['crema'], minutos: 20, nevera: [] }, 'crema', null).ok, 'no debería caber en 20 minutos');
  assert.ok(!M.puedeTanda({ pendientes: ['crema'], minutos: 200, nevera: Array(D.CONFIG.huecos).fill({}) }, 'crema', null).ok, 'nevera llena');
});

test('cocinar llena la nevera y gasta el tiempo justo', () => {
  const { estado: e } = cocinarTodo(nueva(), ['pollo_asado', 'crema', 'lentejas', 'tortilla']);
  assert.strictEqual(e.pendientes.length, 0);
  assert.strictEqual(e.nevera.length, 4);
  assert.strictEqual(e.stats.minutosCocina, (5 + 75) + (5 + 35));
  assert.strictEqual(e.minutos, D.CONFIG.minutosCocina - 120);
  assert.ok(e.nevera.every(t => t.raciones >= 3 && t.caduca >= 2));
});

test('los minutos con dos cacharros nunca pasan de la suma ni bajan de la mitad', () => {
  for (const cesta of [['lentejas', 'pollo_asado'], ['lentejas', 'pollo_asado', 'crema', 'tortilla'], D.PLATOS.map(p => p.id).slice(0, 6)]) {
    const suma = M.minutosPlatos(cesta);
    const opt = M.minutosOptimos(cesta);
    assert.ok(opt <= suma, 'no puede tardar más que uno detrás de otro');
    assert.ok(opt >= suma / 2, 'tampoco la mitad de la mitad');
  }
  // dos platos de horno no se emparejan: 75 + 65 + dos montajes
  assert.strictEqual(M.minutosOptimos(['pollo_asado', 'lasana']), 5 + 75 + 5 + 65);
  // horno y fuego sí
  assert.strictEqual(M.minutosOptimos(['pollo_asado', 'lentejas']), 5 + 75);
  // el horno manda: empareja el fuego más largo y el otro va solo
  assert.strictEqual(M.minutosOptimos(['pollo_asado', 'tortilla', 'crema']), 5 + 75 + 5 + 30);
});

test('lo que no se cocina se pierde', () => {
  let e = nueva();
  e = M.alternar(e, 'lentejas').estado;
  e = M.alternar(e, 'estofado').estado;
  e = M.cerrarCompra(e).estado;
  const r = M.terminarCocina(e);
  assert.strictEqual(r.sobran.length, 2);
  assert.strictEqual(r.estado.stats.sinCocinar, 2);
  assert.ok(r.estado.agobio > e.agobio);
});

test('la semana son siete días, catorce comidas y termina', () => {
  const { estado } = cocinarTodo(nueva(), ['lentejas', 'pollo_asado', 'crema', 'tortilla', 'boloñesa', 'arroz_verduras']);
  const fin = semana(estado, () => 0);
  assert.ok(fin.terminada);
  assert.strictEqual(fin.dias.length, 7);
  assert.strictEqual(fin.stats.caseras + fin.stats.improvisadas + fin.stats.saltadas, 14);
  assert.strictEqual(fin.dia, 8);
});

test('las raciones cuadran: cocinadas = comidas + tiradas + las que quedan', () => {
  const { estado } = cocinarTodo(nueva('cuadre'), ['lentejas', 'pollo_asado', 'crema', 'tortilla', 'pisto', 'merluza']);
  const cocinadasInicial = estado.stats.racionesCocidas;
  let s = estado, comidas = 0;
  while (!s.terminada) {
    const r = M.jugarDia(s, 0);
    comidas += r.estado.stats.caseras - s.stats.caseras;
    assert.ok(r.estado.nevera.every(t => t.raciones > 0), 'táper vacío en la nevera');
    assert.ok(r.estado.nevera.length <= D.CONFIG.huecos, 'nevera por encima de los huecos');
    s = M.siguienteDia(r.estado);
  }
  const quedan = s.nevera.reduce((a, t) => a + t.raciones, 0);
  const comidasRaciones = s.stats.racionesComidas;
  const cocinadas = s.stats.racionesCocidas;
  const cuadro = comidasRaciones + s.stats.racionesTiradas + quedan;
  assert.ok(cocinadas >= cocinadasInicial, 'las raciones cocinadas no pueden bajar');
  assert.ok(cuadro <= cocinadas, 'salen más raciones de las que se cocinaron: ' + cuadro + ' > ' + cocinadas);
  assert.ok(cuadro >= cocinadas - 2, 'se pierden raciones por el camino: ' + cuadro + ' < ' + cocinadas);
});

test('un táper caducado no se come: se tira', () => {
  const { estado } = cocinarTodo(nueva('caduca'), ['merluza', 'lentejas']);
  // la merluza aguanta 2 días; si el lunes y el martes no se come, el miércoles huele
  let s = { ...estado, nevera: [{ id: 'x', plato: 'merluza', nombre: 'Merluza', raciones: 4, caduca: 1, bebe: true, gusta: 2 }], dia: 3 };
  const r = M.tirarCaducados(s);
  assert.strictEqual(r.estado.nevera.length, 0);
  assert.strictEqual(r.estado.stats.tiradas, 1);
  assert.strictEqual(r.estado.stats.racionesTiradas, 4);
  assert.ok(r.estado.agobio > s.agobio);
});

test('el peque come potito salvo que haya un plato suyo', () => {
  const conBebe = { nevera: [{ id: 'a', plato: 'lentejas', nombre: 'Lentejas', raciones: 4, caduca: 5, bebe: true, gusta: 2 }], potitos: 3, euros: 50, agobio: 10, stats: { caseras: 0, improvisadas: 0, diasBebe: 0, potitosGastados: 0, extras: 0 } };
  const r1 = M.comer(conBebe);
  assert.strictEqual(r1.estado.potitos, 3);
  assert.strictEqual(r1.estado.stats.diasBebe, 1);
  const sinBebe = { nevera: [{ id: 'a', plato: 'albondigas', nombre: 'Albóndigas', raciones: 4, caduca: 5, bebe: false, gusta: 3 }], potitos: 3, euros: 50, agobio: 10, stats: { caseras: 0, improvisadas: 0, diasBebe: 0, potitosGastados: 0, extras: 0 } };
  const r2 = M.comer(sinBebe);
  assert.strictEqual(r2.estado.potitos, 2);
  assert.strictEqual(r2.estado.stats.diasBebe, 0);
  const sinNada = { nevera: [], potitos: 0, euros: 50, agobio: 10, stats: { caseras: 0, improvisadas: 0, diasBebe: 0, potitosGastados: 0, extras: 0 } };
  const r3 = M.comer(sinNada);
  assert.ok(r3.estado.euros < 50, 'debería haber comprado el potito');
});

test('sin táper se improvisa y se paga', () => {
  const e = { nevera: [], potitos: 2, euros: 40, agobio: 10, stats: { caseras: 0, improvisadas: 0, diasBebe: 0, potitosGastados: 0, extras: 0 } };
  const r = M.comer(e);
  assert.strictEqual(r.estado.stats.improvisadas, 2);
  assert.ok(r.estado.euros < 40);
  assert.ok(r.estado.agobio > 10);
  const sinDinero = { ...e, euros: 0, agobio: 50 };
  const r2 = M.comer(sinDinero);
  assert.ok(r2.estado.agobio > 50, 'sin dinero el agobio sube más');
});

test('la misma semilla da la misma semana', () => {
  const jugar = () => {
    const { estado } = cocinarTodo(nueva('igual'), ['lentejas', 'pollo_asado', 'crema', 'tortilla']);
    let s = estado;
    while (!s.terminada) {
      const a = M.avisoDe(s).id;
      s = M.siguienteDia(M.jugarDia(s, 1).estado);
      if (!s.terminada) assert.ok(typeof a === 'string');
    }
    return { puntos: M.puntos(s), gastado: s.gastado, agobio: s.agobio, avisos: s.dias.map(d => d.aviso) };
  };
  const a = jugar(), b = jugar();
  assert.deepStrictEqual(a, b);
  assert.ok(new Set(a.avisos).size >= 3, 'los avisos se repiten demasiado');
});

test('el informe cuadra consigo mismo', () => {
  const { estado } = cocinarTodo(nueva('informe'), ['lentejas', 'pollo_asado', 'crema', 'tortilla', 'boloñesa']);
  const fin = semana(estado, () => 0);
  const inf = M.informe(fin);
  assert.strictEqual(inf.caseras + inf.improvisadas + inf.saltadas, 14);
  assert.ok(Math.abs(inf.gastado - (inf.compra + inf.extras)) < 0.02, 'gastado = compra + extras');
  assert.ok(Math.abs(inf.horasAhorradas - (inf.caseras * D.CONFIG.minPorComida - inf.horasCocina * 60) / 60) < 0.15);
  assert.ok(inf.puntos >= 0 && inf.puntos <= 1000);
  assert.ok(inf.medallas.every(id => D.MEDALLAS.some(m => m.id === id)));
  assert.ok(inf.porComida > 0);
});

test('jugando con cabeza se llega lejos; eligiendo al azar, menos', () => {
  let bien = 0, azar = 0;
  const N = 200;
  for (let k = 0; k < N; k++) {
    const sem = 'duro-' + k;
    const { estado } = cocinarTodo(nueva(sem), ['lentejas', 'pollo_asado', 'crema', 'tortilla', 'pisto', 'arroz_verduras', 'garbanzos', 'merluza']);
    // con cabeza: siempre la primera opción (la que no gasta)
    const a = M.informe(semana(estado, () => 0));
    bien += a.caseras;
    // al azar
    let s = estado, kk = 0;
    const rnd = (n) => { kk = (kk * 9301 + 49297 + sem.length) % 233280; return kk % n; };
    while (!s.terminada) s = M.siguienteDia(jugarAzar(s, rnd(3)));
    azar += M.informe(s).caseras;
  }
  assert.ok(bien / N > 9, 'jugando bien deberían salir más de 9 comidas caseras de media: ' + bien / N);
  assert.ok(bien > azar, 'jugar bien debería servir de algo');
});

test('300 semanas al azar no rompen nada', () => {
  for (let k = 0; k < 300; k++) {
    const sem = 'azar-' + k;
    let s = nueva(sem);
    // cesta al azar dentro de lo que deja el juego
    let guard = 0;
    while (guard++ < 30) {
      const p = D.PLATOS[Math.floor(Math.random() * D.PLATOS.length)];
      const r = M.alternar(s, p.id);
      if (r.ok) s = r.estado;
      if (s.platos.length >= 4 && Math.random() < 0.35) break;
    }
    const c = M.cerrarCompra(s);
    if (!c.ok) continue;
    s = c.estado;
    let vueltas = 0;
    while (s.pendientes.length && vueltas++ < 30) {
      const h = s.pendientes.find(id => D.PLATOS.find(p => p.id === id).equipo === 'horno');
      const f = s.pendientes.find(id => D.PLATOS.find(p => p.id === id).equipo !== 'horno');
      const v = M.puedeTanda(s, h || null, f || null);
      if (!v.ok) { const uno = s.pendientes.find(id => M.puedeTanda(s, null, id).ok); if (!uno) break; s = M.tanda(s, null, uno).estado; }
      else s = M.tanda(s, h || null, f || null).estado;
    }
    s = M.terminarCocina(s).estado;
    let vueltas2 = 0;
    while (!s.terminada && vueltas2++ < 20) {
      const n = M.opcionesDia(s).length;
      s = M.siguienteDia(jugarAzar(s, Math.floor(Math.random() * n)));
      for (const k2 of ['euros', 'agobio', 'potitos', 'minutos']) {
        assert.ok(Number.isFinite(s[k2]) && s[k2] >= 0, k2 + ' roto: ' + s[k2]);
      }
      assert.ok(s.agobio <= 100);
      assert.ok(s.nevera.every(t => t.raciones > 0 && t.caduca >= 1), 'táper raro en la nevera');
      assert.ok(s.nevera.length <= D.CONFIG.huecos, 'nevera por encima de los huecos');
      assert.ok(s.potitos >= 0);
    }
    assert.ok(s.terminada, 'la partida no termina');
    const inf = M.informe(s);
    assert.ok(inf.puntos >= 0 && inf.puntos <= 1000);
    assert.ok(Number.isFinite(inf.horasAhorradas));
  }
});

/* ---------- reglas de la segunda versión ---------- */
const taper = (id, extra) => ({ id, plato: id, nombre: id, raciones: 4, caduca: 4, bebe: true, gusta: 2, congela: true, mejora: false, ...extra });
const enSemana = (nevera, extra) => ({ ...M.nuevaPartida({ semilla: 'x' }), fase: 'semana', dia: 1, agenda: {}, nevera, ...extra });

test('el congelador para el reloj, tiene tope y no se recongela', () => {
  let s = enSemana([taper('a'), taper('b', { congela: false })]);
  assert.ok(!M.congelar(s, 'b').ok, 'b no se congela');
  s = M.congelar(s, 'a').estado;
  assert.strictEqual(s.congelador.length, 1);
  s = { ...s, dia: 6 };
  s = M.tirarCaducados(s).estado;
  assert.strictEqual(s.congelador.length, 1, 'lo congelado no caduca');
  s = M.descongelar(s, 'a').estado;
  assert.strictEqual(s.nevera[0].caduca, 7);
  assert.ok(!M.congelar(s, 'a').ok, 'no se recongela');
  const lleno = enSemana([taper('z')], { congelador: [1, 2, 3, 4].map(n => taper('c' + n)) });
  assert.ok(!M.congelar(lleno, 'z').ok);
});

test('se come el táper elegido, y repetir plato agobia', () => {
  const s = enSemana([taper('a', { caduca: 1 }), taper('b'), taper('c')]);
  const r = M.comer(s, { comida: 'c', cena: 'b' });
  assert.deepStrictEqual(Array.from(r.detalle, d => d.que).slice(0, 2), ['c', 'b']);
  const rep = M.comer(s, { comida: 'b', cena: 'b' }).estado;
  assert.ok(rep.agobio > r.estado.agobio);
  assert.strictEqual(rep.stats.repetidas, 1);
});

test('comer fuera no gasta el táper de esa comida', () => {
  const s = enSemana([taper('a')]);
  const r = M.comer(s, {}, { cena: { por: 'pizza' } });
  assert.strictEqual(r.estado.nevera[0].raciones, 2);
  assert.strictEqual(r.estado.stats.pagadasFuera, 1);
});

test('lo que prevé la pantalla es lo que pasa', () => {
  for (let k = 0; k < 60; k++) {
    let s = cocinarTodo(nueva('prev-' + k), ['lentejas', 'pollo_asado', 'crema', 'tortilla', 'chili']).estado;
    while (!s.terminada) {
      const i = k % 3, v = M.prever(s, i);
      const r = M.jugarDia(s, i, v.menu);
      if (r.ok) assert.deepStrictEqual(JSON.stringify(r.estado.resultado.detalle), JSON.stringify(v.detalle));
      s = M.siguienteDia(r.ok ? r.estado : jugarAzar(s, 0));
    }
  }
});

test('la agenda se cumple y los avisos no se repiten', () => {
  for (let k = 0; k < 80; k++) {
    const e0 = nueva('agenda-' + k);
    assert.strictEqual(Object.keys(e0.agenda).length, 2);
    const fin = semana(cocinarTodo(e0, ['lentejas', 'crema', 'chili']).estado, () => 0);
    for (const d in e0.agenda) assert.strictEqual(fin.dias[d - 1].aviso, e0.agenda[d]);
    assert.strictEqual(new Set(fin.dias.map(d => d.aviso)).size >= 6, true, 'avisos repetidos');
  }
});

test('todos los tipos de semana se pueden jugar y todas las medallas se pueden ganar', () => {
  const ganadas = new Set();
  for (const esc of D.ESCENARIOS) {
    let mejor = 0;
    for (let k = 0; k < 150; k++) {
      const s = jugarBien(M.nuevaPartida({ semilla: 'esc-' + k, escenario: esc.id }), k);
      M.informe(s).medallas.forEach(m => ganadas.add(m));
      mejor = Math.max(mejor, M.puntos(s));
    }
    assert.ok(mejor >= 700, esc.id + ' no pasa de ' + mejor);
  }
  const vivo = { ...enSemana([]), agobio: 85 };
  M.medallasDe(vivo).forEach(m => ganadas.add(m.id));
  assert.strictEqual(D.MEDALLAS.map(m => m.id).filter(id => !ganadas.has(id)).join(), '');
});

/* Alguien que juega con cabeza: mira los días cubiertos al comprar, congela y no gasta de más. */
function jugarBien(e, k) {
  const rnd = M.dado('bien' + k);
  let s = e;
  const topeMin = M.reglas(s).minutosCocina;
  for (let v = 0; v < 8; v++) {
    const base = M.costeTotal(s.platos, s.oferta);
    const cand = M.platosDe(s).filter(p => !s.platos.includes(p.id) && M.puedeElegir(s, p.id).ok && M.minutosOptimos(s.platos.concat(p.id)) <= topeMin)
      .map(p => ({ p, v: (M.cobertura(s, s.platos.concat(p.id)).reduce((a, b) => a + b, 0)) * 3 - (M.costeTotal(s.platos.concat(p.id), s.oferta) - base) + p.gusta + rnd() * 4 }))
      .sort((a, b) => b.v - a.v);
    if (!cand.length) break;
    s = M.alternar(s, cand[0].p.id).estado;
  }
  s = M.cerrarCompra(s).estado;
  let g = 0;
  while (s.pendientes.length && g++ < 20) {
    if (s.nevera.length > M.reglas(s).huecos - 2) { const t = s.nevera.find(x => M.congelar(s, x.id).ok); if (t) s = M.congelar(s, t.id).estado; }
    const o = s.pendientes.slice().sort((a, b) => M.platoDe(b).min - M.platoDe(a).min);
    const par = o.find((x, i) => i && M.puedeTanda(s, o[0], x).ok);
    const uno = o.find(x => M.puedeTanda(s, x, null).ok);
    if (!par && !uno) break;
    s = (par ? M.tanda(s, o[0], par) : M.tanda(s, uno, null)).estado;
  }
  for (const t of s.nevera.slice().sort((a, b) => b.raciones - a.raciones)) {
    if (s.nevera.length <= 4) break;
    const r = M.congelar(s, t.id); if (r.ok) s = r.estado;
  }
  s = M.terminarCocina(s).estado;
  while (!s.terminada) {
    if (M.raciones(s) < 5 && s.congelador.length) s = M.descongelar(s, s.congelador[0].id).estado;
    let mejor = null;
    M.opcionesDia(s).forEach((o, i) => {
      const r = M.jugarDia(s, i); if (!r.ok) return;
      const x = r.estado, val = x.stats.caseras * 40 + x.stats.invitadas * 30 - x.agobio * 1.6 + Math.min(28, x.euros) * 5 + M.raciones(x) * 6 - x.stats.improvisadas * 30;
      if (!mejor || val > mejor.val) mejor = { val, x };
    });
    s = M.siguienteDia(mejor.x);
  }
  return s;
}
module.exports = { jugarBien, cocinarTodo };
