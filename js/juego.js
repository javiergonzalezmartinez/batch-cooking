/* Pantallas, controles y guardado. Las reglas están en motor.js. */
(function () {
  const $ = s => document.querySelector(s);
  const vista = $('#vista'), barra = $('#barra'), telon = $('#telon'), carta = $('#carta'), tostada = $('#tostada');
  const CLAVE = 'batch-cooking-v1', CLAVE_RECORD = 'batch-cooking-record';
  let e = null;            // partida en curso
  let slots = { a: null, b: null };
  let trasResultado = false;

  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const eur = n => (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + ' €';
  const sinCero = n => (Math.round(n * 100) / 100).toFixed(2).replace('.', ',').replace(',00', '') + ' €';

  function aviso(txt) {
    tostada.textContent = txt;
    tostada.classList.add('on');
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => tostada.classList.remove('on'), 2600);
  }

  /* ---------- guardado ---------- */
  function guardar() {
    try {
      if (e && !e.terminada) localStorage.setItem(CLAVE, JSON.stringify(e));
      else localStorage.removeItem(CLAVE);
    } catch (err) { /* modo privado: se juega igual, sin guardar */ }
  }
  function cargar() {
    try { const raw = localStorage.getItem(CLAVE); return raw ? JSON.parse(raw) : null; } catch (err) { return null; }
  }
  function record() {
    try { return Number(localStorage.getItem(CLAVE_RECORD) || 0); } catch (err) { return 0; }
  }
  function guardarRecord(p) {
    try { if (p > record()) localStorage.setItem(CLAVE_RECORD, String(p)); } catch (err) { /* nada */ }
  }

  /* ---------- barra ---------- */
  function pintarBarra() {
    if (!e) { barra.hidden = true; return; }
    barra.hidden = false;
    const nev = M.raciones(e);
    $('#v-eur').textContent = eur(e.euros);
    $('#v-nev').textContent = e.nevera.length + '/' + CONFIG.huecos + ' · ' + nev + ' rac.';
    $('#v-ago').textContent = e.agobio;
    const b = $('#b-ago');
    b.style.width = e.agobio + '%';
    b.className = e.agobio >= 70 ? 'alto' : e.agobio >= 40 ? 'medio' : '';
    $('#v-ago').parentElement.classList.toggle('mal', e.agobio >= 70);
    if (e.fase === 'compra') {
      $('#l-eur').textContent = 'Presupuesto';
      $('#l-cuando').textContent = 'Hoy';
      $('#v-cuando').textContent = 'Domingo';
    } else if (e.fase === 'cocina') {
      $('#l-eur').textContent = 'Cartera';
      $('#l-cuando').textContent = 'Quedan';
      $('#v-cuando').textContent = e.minutos + ' min';
    } else {
      $('#l-eur').textContent = 'Cartera';
      $('#l-cuando').textContent = CONFIG.dias[e.dia - 1] || 'finde';
      $('#v-cuando').textContent = 'Día ' + Math.min(e.dia, 7) + '/7';
    }
  }

  /* ---------- portada ---------- */
  function portada() {
    const guardada = cargar();
    const rec = record();
    abrirCarta(`
      <div class="escena" aria-hidden="true">
        <svg viewBox="0 0 200 132" role="presentation">
          <rect x="4" y="8" width="192" height="118" rx="14" fill="#2f2418"/>
          <rect x="14" y="18" width="172" height="98" rx="8" fill="#f6ecd9"/>
          <rect x="14" y="18" width="172" height="10" rx="4" fill="#e3d6bf"/>
          <line x1="20" y1="52" x2="180" y2="52" stroke="#d8c8ad" stroke-width="2"/>
          <line x1="20" y1="86" x2="180" y2="86" stroke="#d8c8ad" stroke-width="2"/>
          <rect x="26" y="30" width="34" height="20" rx="4" fill="#e8a93b"/>
          <rect x="26" y="26" width="34" height="6" rx="3" fill="#c8422e"/>
          <rect x="66" y="32" width="30" height="18" rx="4" fill="#4e7a3f"/>
          <rect x="66" y="28" width="30" height="6" rx="3" fill="#3d6031"/>
          <rect x="102" y="28" width="18" height="22" rx="3" fill="#e3d6bf"/>
          <rect x="126" y="34" width="40" height="16" rx="4" fill="#3a6b8a"/>
          <rect x="26" y="58" width="40" height="26" rx="4" fill="#4e7a3f"/>
          <rect x="26" y="53" width="40" height="7" rx="3" fill="#3d6031"/>
          <rect x="72" y="60" width="34" height="24" rx="4" fill="#e8a93b"/>
          <rect x="72" y="55" width="34" height="7" rx="3" fill="#c8422e"/>
          <rect x="112" y="62" width="52" height="22" rx="4" fill="#f6ecd9" stroke="#d8c8ad" stroke-width="2"/>
          <rect x="26" y="92" width="46" height="22" rx="4" fill="#c8422e"/>
          <rect x="26" y="88" width="46" height="6" rx="3" fill="#a83622"/>
          <rect x="78" y="94" width="30" height="20" rx="4" fill="#e8a93b"/>
          <circle cx="150" cy="102" r="12" fill="#e3d6bf"/><circle cx="150" cy="102" r="6" fill="#f6ecd9"/>
        </svg>
      </div>
      <h1><small>Batch cooking</small>La semana de los táperes</h1>
      <p>Tres en casa: dos adultos y un peque de 16 meses. Un domingo de fogones, siete días de comer, y una nevera que no perdona.</p>
      <div class="destacado"><p><b>Compra, cocina y sobrevive.</b> Elige los platos, monta la cesta, organiza las tandas del domingo y decide cada día qué haces cuando algo se tuerce.</p></div>
      <p class="nota">Todo inventado: ni súpers, ni marcas, ni precios reales. Los números son del orden de lo normal para que las decisiones duelan un poco.</p>
      <div class="botones">
        ${guardada ? '<button class="btn fuerte ancho" data-accion="seguir">Seguir la partida<small>vas por el día ' + guardada.dia + '</small></button>' : ''}
        <button class="btn ${guardada ? 'claro' : 'fuerte'} ancho" data-accion="nueva">${guardada ? 'Empezar otra semana' : 'Empezar la semana'}</button>
      </div>
      <details><summary>Cómo se juega</summary>
        <p><b>1. La compra.</b> Eliges entre 18 platos. Cada uno cuesta ingredientes, minutos y días de nevera. Los platos que comparten ingredientes abaratan la cesta: por eso el batch cooking sale a cuenta.</p>
        <p><b>2. El domingo.</b> Tienes 200 minutos y dos cacharros. Un plato de horno y otro de fuego a la vez, o dos fuegos. La tanda cuesta lo que tarde el más lento.</p>
        <p><b>3. La semana.</b> Cada día hay un aviso y tres salidas. Comes de táper mientras haya; si no, improvisas y se paga. El peque come de lo que cocines si el plato es suyo; si no, potito.</p>
        <p><b>4. El informe.</b> Cuántas comidas caseras, cuántas horas en la cocina y cuánto te ha costado cada hora que te has ahorrado.</p>
      </details>
      <p class="nota">Récord${rec ? ': ' + rec + ' puntos' : ': aún no hay'}. La partida se guarda sola en tu navegador.</p>
    `, 'portada');
  }

  function nuevaPartida() {
    e = M.nuevaPartida({ semilla: M.semillaDelDia() + '-' + Math.random().toString(36).slice(2, 6), diaria: M.semillaDelDia() });
    slots = { a: null, b: null };
    cerrarCarta();
    render();
  }

  /* ---------- compra ---------- */
  function renderCompra() {
    const cesta = M.cestaDe(e.platos, e.oferta);
    const total = M.costeTotal(e.platos, e.oferta);
    const mins = M.minutosOptimos(e.platos);
    const oferta = PLATOS.find(p => p.id === e.oferta.plato);
    const filas = PLATOS.map(p => {
      const dentro = e.platos.includes(p.id);
      const sola = M.precioPlato(p, e.oferta);
      const marginal = M.cestaDe(e.platos.concat(p.id), e.oferta).total - cesta.total;
      const v = M.puedeElegir(e, p.id);
      const desc = (e.oferta.plato === p.id ? '<i class="bien">oferta −25%</i>' : '') + (dentro ? '<i class="bien">✓ en la cesta</i>' : '');
      return `<button class="plato${dentro ? ' on' : ''}" data-plato="${p.id}" ${!dentro && !v.ok ? 'disabled' : ''}>
        <b>${esc(p.nombre)}</b>
        <span>${esc(p.nota)}</span>
        <em><i class="neutro">${p.raciones} raciones</i><i class="neutro">${p.min} min</i><i class="${p.caduca <= 2 ? 'mal' : 'neutro'}">${p.caduca} días</i><i class="${p.bebe ? 'bien' : 'neutro'}">${p.bebe ? 'vale para el peque' : 'potito ese día'}</i>${desc}</em>
        <em>${dentro || !e.platos.length ? `<i class="neutro">${sinCero(sola)} el plato</i>` : `<i class="neutro">+${sinCero(marginal)} al añadirlo</i><i class="neutro">${sinCero(sola)} solo</i>`}</em>
      </button>`;
    }).join('');

    vista.innerHTML = `
      <section class="intro">
        <h2>La compra del domingo</h2>
        <p>Elige los platos de la semana. La cesta se monta sola: si dos platos llevan cebolla, compras una malla y no dos.</p>
        <p class="nota">Oferta de la semana: <b>${esc(oferta.nombre)}</b> con un 25% en sus ingredientes. La misma para todo el mundo, sale de la semana del año. Y la compra de fondo (leche, pan, fruta, aceite, limpieza) son <b>${CONFIG.fondo} €</b> fijos.</p>
      </section>
      <section>
        <p class="titulo-lista">18 platos · ${e.platos.length} en la cesta de ${CONFIG.huecos}</p>
        <div class="platos">${filas}</div>
      </section>
      <div class="fija"><div class="dentro">
        <div class="cuenta">
          <b class="${total > CONFIG.presupuesto ? 'paso' : ''}">${eur(total)}</b>
          de ${CONFIG.presupuesto} € · ${e.platos.length} platos · ~${mins} min con dos cacharros
        </div>
        <button class="btn claro" data-accion="lista" ${e.platos.length ? '' : 'disabled'}>La lista</button>
        <button class="btn fuerte" data-accion="comprar" ${e.platos.length ? '' : 'disabled'}>Comprar</button>
      </div></div>`;
    pintarBarra();
  }

  function verLista() {
    const l = M.listaCompra(e.platos, e.oferta);
    const filas = l.secciones.map(s => `
      <li class="sub">${s.icono} ${esc(s.nombre)} · ${eur(s.subtotal)}</li>
      ${s.items.map(i => `<li><span>${esc(i.nombre)}<small>${esc(i.formato)}${i.packs > 1 ? ' × ' + i.packs : ''}</small></span><b>${eur(i.precio)}</b></li>`).join('')}
    `).join('');
    abrirCarta(`
      <h2>La lista de la compra</h2>
      <p class="nota">${e.platos.length} platos. Los paquetes se redondean: lo que sobre se queda en la despensa.</p>
      <ul class="lista-compra">${filas}</ul>
      <p class="destacado">Ingredientes: <b>${eur(l.total)}</b> + ${CONFIG.fondo} € de compra de fondo = <b>${eur(l.total + CONFIG.fondo)}</b> de ${CONFIG.presupuesto} €. Te quedan ${eur(CONFIG.presupuesto - l.total - CONFIG.fondo)} para imprevistos de la semana.</p>
      <div class="cerrar"><button class="btn ancho" data-accion="cerrar">Volver a la compra</button></div>
    `);
  }

  /* ---------- cocina ---------- */
  function renderCocina() {
    const pend = e.pendientes;
    const plato = id => PLATOS.find(p => p.id === id);
    const slot = (id, etiqueta) => {
      const p = slots[id] ? plato(slots[id]) : null;
      return `<button class="hueco${p ? ' lleno' : ''}" data-slot="${id}">
        <small>${etiqueta}</small>
        ${p ? `<b>${esc(p.nombre)}</b><span>${p.min} min · ${p.raciones} raciones</span>` : '<b>Vacío</b><span>toca un plato de abajo</span>'}
      </button>`;
    };
    const coste = M.costeTanda(slots.a, slots.b);
    const cabe = M.puedeTanda(e, slots.a, slots.b);
    const lista = pend.length ? pend.map(id => {
      const p = plato(id);
      const dentro = slots.a === id || slots.b === id;
      const equipo = p.equipo === 'horno' ? 'horno' : p.equipo === 'frio' ? 'sin fuego' : 'fuego';
      return `<button class="plato${dentro ? ' on' : ''}" data-cocinar="${id}">
        <b>${esc(p.nombre)}</b>
        <em><i class="neutro">${equipo}</i><i class="neutro">${p.min} min</i><i class="neutro">${p.raciones} raciones</i><i class="${p.caduca <= 2 ? 'mal' : 'neutro'}">${p.caduca} días</i></em>
      </button>`;
    }).join('') : '<p class="nota">No queda nada por cocinar. Los ingredientes que sobran se pierden.</p>';

    const tuppers = e.nevera.length ? e.nevera.map(t => `<span class="tup${t.caduca <= e.dia + 1 ? ' urgente' : ''}">${esc(t.nombre)}<small>${t.raciones} rac. · hasta el ${CONFIG.dias[t.caduca - 1]}</small></span>`).join('') : '<span class="vacia">La nevera está vacía.</span>';

    vista.innerHTML = `
      <section class="intro">
        <h2>El domingo de fogones</h2>
        <p>Dos cacharros a la vez: horno y fuego, o dos fuegos. Cada tanda cuesta ${CONFIG.montaje} minutos de montaje más lo que tarde el plato más lento. Si se acaba el tiempo, lo que no hayas cocinado se pierde.</p>
      </section>
      <section>
        <div class="tiempo">
          <b>${e.minutos}</b>
          <span>minutos de cocina<small>quedan de ${CONFIG.minutosCocina}</small></span>
          <i class="barra"><i style="width:${Math.round(e.minutos / CONFIG.minutosCocina * 100)}%"></i></i>
        </div>
        <div class="tanda">${slot('a', 'Cacharro 1')}${slot('b', 'Cacharro 2')}</div>
        <p class="nota">${slots.a || slots.b ? (cabe.ok ? 'Esta tanda: ' + coste + ' minutos.' : '<b>' + esc(cabe.motivo) + '</b>') : 'Toca un plato para meterlo en un cacharro.'}</p>
        <button class="btn fuerte ancho" data-accion="tanda" ${cabe.ok ? '' : 'disabled'}>Empezar tanda${cabe.ok ? ' · ' + coste + ' min' : ''}</button>
        <p class="titulo-lista">Por cocinar · ${pend.length}</p>
        <div class="platos">${lista}</div>
        <p class="titulo-lista">En la nevera · ${e.nevera.length}/${CONFIG.huecos}</p>
        <div class="nevera">${tuppers}</div>
      </section>
      <div class="fija"><div class="dentro">
        <div class="cuenta"><b>${e.minutos} min</b>${e.nevera.length} táperes · ${M.raciones(e)} raciones</div>
        <button class="btn" data-accion="terminar">${pend.length ? 'Dejar el resto' : 'A la semana'}</button>
      </div></div>`;
    pintarBarra();
  }

  /* ---------- el día ---------- */
  function renderDia() {
    const aviso = M.avisoDe(e);
    const ops = aviso.opciones;
    const tuppers = e.nevera.length
      ? e.nevera.slice().sort((a, b) => a.caduca - b.caduca).map(t => `<span class="tup${t.caduca <= e.dia ? ' urgente' : ''}">${esc(t.nombre)}<small>${t.raciones} rac. · hasta el ${CONFIG.dias[t.caduca - 1]}</small></span>`).join('')
      : '<span class="vacia">Vacía. Hoy toca improvisar.</span>';

    const coste = ef => {
      const trozos = [];
      if (ef.eur) trozos.push(`<i class="${ef.eur < 0 ? 'malo' : 'bueno'}">${ef.eur < 0 ? '−' : '+'}${eur(Math.abs(ef.eur))}</i>`);
      if (ef.min) trozos.push(`<i class="malo">${ef.min} min de fogones</i>`);
      if (ef.agobio) trozos.push(`<i class="${ef.agobio > 0 ? 'malo' : 'bueno'}">agobio ${ef.agobio > 0 ? '+' : ''}${ef.agobio}</i>`);
      if (ef.raciones) trozos.push(`<i class="bueno">+${ef.raciones} raciones</i>`);
      if (ef.tira) trozos.push(`<i class="malo">tiras ${ef.tira} táper${ef.tira > 1 ? 'es' : ''}</i>`);
      if (ef.congela) trozos.push(`<i class="bueno">congelas ${ef.congela} raciones</i>`);
      if (ef.potito) trozos.push(`<i class="${ef.potito > 0 ? 'bueno' : 'malo'}">${ef.potito > 0 ? '+' : ''}${ef.potito} potitos</i>`);
      if (ef.sinComida) trozos.push(`<i class="bueno">te ahorras ${ef.sinComida} comida${ef.sinComida > 1 ? 's' : ''}</i>`);
      if (ef.riesgo) trozos.push(`<i class="neutro">puede sentar mal</i>`);
      return trozos.length ? `<em>${trozos.join('')}</em>` : '';
    };

    vista.innerHTML = `
      <section>
        <div class="dia-cab"><b>${CONFIG.dias[e.dia - 1]}</b><span>día ${e.dia} de 7 · quedan ${M.raciones(e)} raciones</span></div>
        <div class="aviso"><p>${esc(aviso.texto)}</p></div>
        <div class="opciones">
          ${ops.map((o, i) => `<button class="op" data-opcion="${i}">
            <b>${esc(o.t)}</b><span>${esc(o.d)}</span>${coste(o.e)}
          </button>`).join('')}
        </div>
        <p class="titulo-lista">En la nevera</p>
        <div class="nevera">${tuppers}</div>
        <p class="nota">Cada día se comen dos comidas de ${CONFIG.racionesComida} raciones. Lo que caduque antes de comerse se tira.</p>
      </section>`;
    pintarBarra();
  }

  function renderResultado() {
    const r = e.resultado;
    const linea = d => {
      if (d.tipo === 'peque') return `<li class="${d.que.indexOf('come de tu') === 0 ? 'bien' : ''}"><small>El peque:</small> ${esc(d.que)}</li>`;
      return `<li class="${d.raciones ? 'bien' : 'mal'}"><small>${d.tipo === 'comida' ? 'Comida' : 'Cena'}:</small> ${esc(d.que)}${d.raciones ? ' (' + d.raciones + ' raciones)' : ''}</li>`;
    };
    vista.innerHTML = `
      <section>
        <div class="dia-cab"><b>${CONFIG.dias[e.dia - 1]}</b><span>día ${e.dia} de 7</span></div>
        <div class="resultado">
          <h3>${esc(r.opcion)}</h3>
          ${r.notas.length ? '<p class="nota">' + r.notas.map(esc).join(' · ') + '</p>' : ''}
          ${r.tirados.length ? '<p class="nota">Se ha ido a la basura: ' + r.tirados.map(esc).join(', ') + '.</p>' : ''}
          <ul class="detalle">${r.detalle.map(linea).join('')}</ul>
        </div>
        <p class="titulo-lista">En la nevera ahora</p>
        <div class="nevera">${e.nevera.length ? e.nevera.slice().sort((a, b) => a.caduca - b.caduca).map(t => `<span class="tup${t.caduca <= e.dia + 1 ? ' urgente' : ''}">${esc(t.nombre)}<small>${t.raciones} rac. · hasta el ${CONFIG.dias[t.caduca - 1]}</small></span>`).join('') : '<span class="vacia">Vacía. Mañana toca improvisar.</span>'}</div>
        <p class="nota">${e.dia < 7 ? 'Mañana, ' + CONFIG.dias[e.dia] + '.' : 'Último día: después, el informe.'}</p>
        <div class="fija"><div class="dentro">
          <div class="cuenta"><b>${M.raciones(e)} rac.</b>en la nevera · agobio ${e.agobio}</div>
          <button class="btn fuerte" data-accion="siguiente">${e.dia >= 7 ? 'Ver el informe' : 'Siguiente día'}</button>
        </div></div>
      </section>`;
    pintarBarra();
  }

  /* ---------- informe ---------- */
  function renderInforme() {
    const inf = M.informe(e);
    const nuevoRecord = inf.puntos > record();
    guardarRecord(inf.puntos);
    const medallas = MEDALLAS.map(m => {
      const tiene = inf.medallas.includes(m.id);
      return `<li class="${tiene ? '' : 'falta'}"><i>${m.icono}</i><b>${esc(m.nombre)}</b>${esc(m.texto)}</li>`;
    }).join('');
    const horas = inf.horasAhorradas >= 0
      ? `Has ahorrado <b>${inf.horasAhorradas} horas</b> de cocina`
      : `Has cocinado <b>${Math.abs(inf.horasAhorradas)} horas más</b> que cocinando cada día`;
    abrirCarta(`
      <h1 style="font-size:30px"><small>Informe de la semana</small>${inf.puntos} puntos</h1>
      <p>${horas} frente a cocinar todos los días desde cero. Lo que no dice la cuenta de la compra es lo que ha costado: ${inf.costeHora > 0 ? eur(inf.costeHora) + ' por cada hora ahorrada en comida de fuera y potitos' : 'nada, esta semana has tirado de táper'}, y el agobio se ha quedado en ${inf.agobio}.</p>
      <div class="puntos"><b>${inf.caseras}</b><span>comidas caseras de ${inf.comidas}. ${inf.fuera} improvisadas y ${inf.saltadas} fuera de casa.<br>${inf.puntos >= 700 ? 'Semana de relojero.' : inf.puntos >= 450 ? 'Se ha sobrevivido.' : 'La nevera ha ganado.'}</span></div>
      <table class="cuentas">
        <tr><td>La compra</td><td>${eur(inf.compra)}</td></tr>
        <tr><td>Extras y apaños</td><td class="malo">${eur(inf.extras)}</td></tr>
        <tr class="total"><td>Total gastado</td><td>${eur(inf.gastado)}</td></tr>
        <tr><td>Te queda en la cartera</td><td class="${inf.euros >= 0 ? 'bueno' : 'malo'}">${eur(inf.euros)}</td></tr>
        <tr><td>Cada comida casera te ha salido a</td><td>${eur(inf.porComida)}</td></tr>
      </table>
      <table class="cuentas">
        <tr><td>Horas en la cocina</td><td>${inf.horasCocina} h</td></tr>
        <tr><td>Platos distintos cocinados</td><td>${inf.platos}</td></tr>
        <tr><td>Táperes tirados</td><td class="${inf.tiradas ? 'malo' : 'bueno'}">${inf.tiradas} (${inf.racionesTiradas} raciones)</td></tr>
        <tr><td>Días que el peque ha comido de lo tuyo</td><td>${inf.diasBebe} de 7</td></tr>
        <tr><td>Raciones al congelador</td><td>${inf.congeladas}</td></tr>
      </table>
      <p class="titulo-lista">Medallas · ${inf.medallas.length} de ${MEDALLAS.length}</p>
      <ul class="medallas">${medallas}</ul>
      <p class="nota">${nuevoRecord ? '<b>Récord nuevo.</b> ' : ''}La semana del día la juega todo el mundo igual: la oferta y los avisos salen de la semana del año.</p>
      <p class="nota">${COSAS_QUE_NO_HACE.map(x => '· ' + esc(x)).join('<br>')}</p>
      <div class="cerrar"><button class="btn ancho" data-accion="nueva">Otra semana</button></div>
    `);
    e.terminada = true;
    guardar();
  }

  /* ---------- telón ---------- */
  function abrirCarta(html, clase) {
    carta.className = clase || '';
    carta.innerHTML = html;
    telon.classList.add('on');
    carta.scrollTop = 0;
  }
  function cerrarCarta() { telon.classList.remove('on'); carta.innerHTML = ''; }

  /* ---------- render ---------- */
  function render() {
    if (!e) { barra.hidden = true; vista.innerHTML = ''; portada(); return; }
    pintarBarra();
    if (e.fase === 'compra') renderCompra();
    else if (e.fase === 'cocina') renderCocina();
    else if (e.fase === 'semana') { if (trasResultado && e.resultado) renderResultado(); else renderDia(); }
    else if (e.fase === 'fin') renderInforme();
    guardar();
  }

  /* ---------- acciones ---------- */
  document.addEventListener('click', ev => {
    const t = ev.target.closest('[data-plato],[data-accion],[data-opcion],[data-slot],[data-cocinar]');
    if (!t) return;
    if (t.dataset.plato) {
      const r = M.alternar(e, t.dataset.plato);
      if (!r.ok) { aviso(r.motivo); return; }
      e = r.estado; render();
      return;
    }
    if (t.dataset.cocinar !== undefined && t.dataset.cocinar !== '') {
      const id = t.dataset.cocinar;
      if (slots.a === id) { slots.a = null; }
      else if (slots.b === id) { slots.b = null; }
      else if (!slots.a) slots.a = id;
      else if (!slots.b) slots.b = id;
      else { aviso('Los dos cacharros están ocupados. Quita uno.'); return; }
      renderCocina();
      return;
    }
    if (t.dataset.slot) {
      slots[t.dataset.slot] = null;
      renderCocina();
      return;
    }
    if (t.dataset.opcion !== undefined) {
      const r = M.jugarDia(e, Number(t.dataset.opcion));
      if (!r.ok) { aviso(r.motivo); return; }
      e = r.estado; trasResultado = true; render();
      return;
    }
    const a = t.dataset.accion;
    if (a === 'nueva') { cerrarCarta(); nuevaPartida(); }
    else if (a === 'seguir') { const g = cargar(); if (g) { e = g; cerrarCarta(); render(); } else { aviso('No hay partida guardada'); } }
    else if (a === 'lista') verLista();
    else if (a === 'cerrar') cerrarCarta();
    else if (a === 'comprar') {
      const r = M.cerrarCompra(e);
      if (!r.ok) { aviso(r.motivo); return; }
      e = r.estado; slots = { a: null, b: null }; render();
      aviso('Compra hecha: ' + eur(e.compraTotal) + '. Ahora, a los fogones.');
    } else if (a === 'tanda') {
      const r = M.tanda(e, slots.a, slots.b);
      if (!r.ok) { aviso(r.motivo); return; }
      e = r.estado; slots = { a: null, b: null }; render();
      aviso(r.platos.length === 2 ? 'Dos platos a la vez: ' + r.min + ' minutos.' : 'Una tanda de ' + r.min + ' minutos.');
    } else if (a === 'terminar') {
      const r = M.terminarCocina(e);
      e = r.estado; trasResultado = false; render();
      if (r.sobran.length) aviso('Se han quedado ' + r.sobran.length + ' platos sin cocinar. Ingredientes perdidos.');
    } else if (a === 'siguiente') {
      e = M.siguienteDia(e); trasResultado = false; render();
    }
  });

  /* teclado: 1, 2, 3 para las opciones */
  document.addEventListener('keydown', ev => {
    if (!e || e.fase !== 'semana' || trasResultado) return;
    if (['1', '2', '3'].includes(ev.key)) {
      const b = vista.querySelector('[data-opcion="' + (Number(ev.key) - 1) + '"]');
      if (b) b.click();
    }
  });

  telon.addEventListener('click', ev => { if (ev.target === telon) cerrarCarta(); });

  /* ---------- arranque ---------- */
  const guardada = cargar();
  if (guardada && guardada.fase && guardada.fase !== 'fin') {
    e = guardada;
    if (e.fase === 'semana') trasResultado = false;
    render();
  } else {
    portada();
  }
  window.Juego = { get estado() { return e; }, render, nuevaPartida };
})();
