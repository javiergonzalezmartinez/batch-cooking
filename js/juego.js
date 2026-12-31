/* Pantallas, controles y guardado. Las reglas están en motor.js y los dibujos en dibujo.js. */
(function () {
  const $ = s => document.querySelector(s);
  const vista = $('#vista'), barra = $('#barra'), telon = $('#telon'), carta = $('#carta'), tostada = $('#tostada'), app = $('#app');
  const CLAVE = 'batch-cooking-v2', CLAVE_ALBUM = 'batch-cooking-album';
  const D = Dibujo;

  let e = null;                      // partida en curso
  let slots = [null, null];          // los dos cacharros del domingo
  let filtro = 'todos';
  let opcion = -1, menu = {};        // lo elegido hoy
  let cocinando = false, foco = null, logros = null;

  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const eur = x => x.toFixed(2).replace('.', ',') + ' €';
  const num = x => String(x).replace('.', ',');
  const plural = (x, uno, varios) => x + ' ' + (x === 1 ? uno : varios || uno + 's');
  const dia = d => CONFIG.dias[(d - 1) % 7];
  const hora = min => { const t = CONFIG.horaInicio * 60 + min; return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

  function aviso(txt) {
    tostada.textContent = txt;
    tostada.classList.add('on');
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => tostada.classList.remove('on'), 2800);
  }

  /* ---------- guardado ---------- */
  const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (err) { return def; } };
  const escribir = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (err) { /* modo privado: se juega igual, sin guardar */ } };
  const album = { platos: [], medallas: [], records: {}, retos: {}, semanas: 0, sonido: true, ...leer(CLAVE_ALBUM, {}) };
  const guardarAlbum = () => escribir(CLAVE_ALBUM, album);
  const guardar = () => escribir(CLAVE, e && !e.terminada ? e : null);
  function cargar() { const g = leer(CLAVE, null); return g && g.version === M.VERSION && !g.terminada ? g : null; }

  /* ---------- sonido ---------- */
  let audio = null;
  function suena(notas) {
    if (!album.sonido) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      notas.forEach(([f, cuando, dura, tipo]) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + cuando;
        o.type = tipo || 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dura + .02);
      });
    } catch (err) { /* sin sonido */ }
  }
  const SON = {
    toque: () => suena([[520, 0, .06, 'triangle']]),
    quita: () => suena([[300, 0, .07, 'triangle']]),
    horno: () => suena([[1318, 0, .5], [1318, .22, .7]]),
    caja: () => suena([[880, 0, .07, 'square'], [1175, .09, .16, 'square']]),
    hielo: () => suena([[1568, 0, .12], [2093, .07, .2]]),
    dia: () => suena([[392, 0, .12, 'triangle'], [523, .1, .2, 'triangle']]),
    fin: () => suena([[523, 0, .16, 'triangle'], [659, .14, .16, 'triangle'], [784, .28, .16, 'triangle'], [1047, .42, .5, 'triangle']])
  };

  /* ---------- piezas ---------- */
  const fuente = (id, clase) => `<span class="fuente ${clase || ''}">${D.comida(id)}</span>`;
  const estadoTaper = t => { const d = t.caduca - Math.max(1, e.dia); return d <= 0 ? 'hoy' : d === 1 ? 'pronto' : 'bien'; };
  const hasta = t => t.caduca <= e.dia ? 'hoy o nunca' : t.caduca > 7 ? 'sin prisa' : 'hasta ' + CONFIG.diasCortos[t.caduca - 1].toLowerCase();

  function htmlTaper(t, frio) {
    const est = frio ? 'hielo' : estadoTaper(t);
    return `<button class="taper ${est}" data-taper="${t.id}" aria-label="${esc(t.nombre)}, ${plural(t.raciones, 'ración', 'raciones')}, ${frio ? 'congelado' : hasta(t)}">
      ${D.taper(t, est)}<span class="cinta">${esc(t.nombre)}</span><small>${t.raciones} rac.<br>${frio ? 'congelado' : hasta(t)}</small></button>`;
  }
  function htmlNevera(lista) {
    const r = M.reglas(e);
    const orden = (lista || e.nevera).slice().sort((a, b) => a.caduca - b.caduca);
    const hueco = '<span class="hueco-taper" aria-hidden="true"></span>';
    return `<div class="nevera">
      <div class="nevera-cab"><b>Nevera ${orden.length}/${r.huecos}</b><span>${plural(orden.reduce((s, t) => s + t.raciones, 0), 'ración', 'raciones')}</span></div>
      <div class="baldas">${orden.map(t => htmlTaper(t)).join('')}${hueco.repeat(Math.max(0, r.huecos - orden.length))}</div>
      <div class="cajon"><div class="nevera-cab"><b>Congelador ${e.congelador.length}/${r.congelador}</b><span>aquí no pasa el tiempo</span></div>
        <div class="baldas">${e.congelador.map(t => htmlTaper(t, true)).join('')}${hueco.repeat(Math.max(0, r.congelador - e.congelador.length))}</div></div>
    </div>`;
  }

  function pintarBarra() {
    barra.hidden = !e;
    if (!e) return;
    const cuando = e.fase === 'compra' ? ['Domingo', 'La compra'] : e.fase === 'cocina' ? ['Domingo', hora(M.reglas(e).minutosCocina - e.minutos)] : e.fase === 'fin' ? ['Semana', 'Cerrada'] : ['Día ' + e.dia + ' de 7', dia(e.dia)];
    barra.innerHTML = `<div class="dentro">
      <button class="casa" data-accion="menu" aria-label="Menú"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7H20M4 12H20M4 17H20" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg></button>
      <div class="dato"><small>${cuando[0]}</small><b class="cap">${cuando[1]}</b></div>
      <div class="dato"><small>Cartera</small><b>${eur(e.euros)}</b></div>
      <div class="dato"><small>Potitos</small><b>${e.potitos}</b></div>
      <div class="dato agobio ${e.agobio >= CONFIG.agobioTope ? 'mal' : ''}"><small>Agobio</small><b>${e.agobio}</b><i class="medidor"><i class="${e.agobio >= 70 ? 'alto' : e.agobio >= 40 ? 'medio' : ''}" style="width:${e.agobio}%"></i></i></div></div>`;
  }

  /* ---------- portada ---------- */
  function portada() {
    const g = cargar(), reto = M.retoDe(), esc0 = M.escenarioDe(reto.escenario), mejor = album.retos[reto.semilla];
    document.body.dataset.sitio = 'portada';
    vista.innerHTML = `<div class="portada">
      <div class="portada-dibujo">${D.portada()}</div>
      <div class="portada-texto">
        <h1>Batch cooking</h1>
        <p class="lema">La semana de los táperes</p>
        <p>Cocina el domingo para dos adultos y un peque de 16 meses. Luego aguanta hasta el domingo siguiente con lo que haya en la nevera.</p>
        ${g ? `<button class="btn fuerte grande" data-accion="seguir">Seguir la partida<small>${g.fase === 'compra' ? 'estás en la compra' : g.fase === 'cocina' ? 'estás en los fogones' : 'vas por el ' + dia(g.dia)}</small></button>` : ''}
        <button class="btn ${g ? 'claro' : 'fuerte'} grande" data-accion="reto">Reto de la semana ${reto.semana}<small>${esc(esc0.nombre)}${mejor !== undefined ? ' · tu mejor marca: ' + mejor : ' · igual para todo el mundo'}</small></button>
        <button class="btn claro grande" data-accion="elegir">Semana libre<small>seis tipos, siempre distinta</small></button>
        <div class="enlaces"><button data-accion="recetario">Recetario ${album.platos.length}/${PLATOS.length}</button><button data-accion="medallas">Medallas ${album.medallas.length}/${MEDALLAS.length}</button><button data-accion="ayuda">Cómo se juega</button></div>
      </div></div>`;
  }

  function hojaTipos() {
    abrir(`<h2>¿Qué semana toca?</h2><div class="tipos">${ESCENARIOS.map(s => `<button data-tipo="${s.id}"><b>${esc(s.nombre)}</b><span>${esc(s.texto)}</span>${album.records[s.id] !== undefined ? `<em>Récord ${album.records[s.id]}</em>` : ''}</button>`).join('')}</div>`);
  }
  function hojaMenu() {
    abrir(`<h2>${e ? esc(M.escenarioDe(e.escenario).nombre) : 'Menú'}</h2>${e ? `<p>${esc(M.escenarioDe(e.escenario).texto)}</p>` : ''}
      <div class="lista-menu"><button data-accion="ayuda">Cómo se juega</button><button data-accion="recetario">Recetario ${album.platos.length}/${PLATOS.length}</button><button data-accion="medallas">Medallas ${album.medallas.length}/${MEDALLAS.length}</button><button data-accion="sonido">Sonido: ${album.sonido ? 'sí' : 'no'}</button><button data-accion="portada">Salir a la portada<small>la partida se guarda sola</small></button></div>`);
  }
  function hojaAyuda() {
    abrir(`<h2>Cómo se juega</h2><ol class="pasos">
      <li><b>La compra.</b> Elige hasta ocho platos. Se compra por paquetes enteros, así que los que comparten ingredientes abaratan la cesta. Hacen falta 28 raciones: dos por comida, catorce comidas.</li>
      <li><b>El domingo.</b> Dos cacharros a la vez y un solo horno. Cada tanda dura lo que tarde el plato más lento. Empareja platos parecidos.</li>
      <li><b>El congelador.</b> Nada aguanta más de cuatro días en la nevera. Lo que congeles se para, y al sacarlo dura ese día y el siguiente. Hay platos que no se congelan.</li>
      <li><b>La semana.</b> Cada día pasa algo y eliges salida. Luego decides qué táper va a la comida y cuál a la cena. Repetir plato agobia; los platos muy ricos, al revés.</li>
      <li><b>El agobio.</b> Con ${CONFIG.agobioTope} o más no hay cuerpo para cocinar entre semana.</li></ol>
      <p class="nota">Precios y avisos son inventados. Los plazos se parecen a los de verdad, pero esto es un juego y no una guía: para tu nevera, <a href="https://maldita.es/malditaciencia/20231108/batch-cooking-seguridad-alimentaria/" target="_blank" rel="noopener">aquí lo cuentan bien</a>.</p>`);
  }
  function hojaRecetario() {
    abrir(`<h2>Recetario</h2><p>${album.platos.length ? 'Los platos que ya has cocinado alguna vez.' : 'Cocina un plato y aparecerá aquí.'}</p><div class="recetario">${PLATOS.map(p => { const si = album.platos.includes(p.id); return `<div class="${si ? '' : 'falta'}">${fuente(p.id)}<span>${esc(p.nombre)}</span></div>`; }).join('')}</div>`);
  }
  const htmlMedallas = (tiene, nuevas) => `<ul class="medallas">${MEDALLAS.slice().sort((a, b) => tiene.includes(b.id) - tiene.includes(a.id)).map(m => `<li class="${tiene.includes(m.id) ? '' : 'falta'}"><i aria-hidden="true">${m.icono}</i><div><b>${esc(m.nombre)}${nuevas && nuevas.includes(m.id) ? ' <em>nueva</em>' : ''}</b>${esc(m.texto)}</div></li>`).join('')}</ul>`;
  function hojaMedallas() { abrir(`<h2>Medallas</h2>${htmlMedallas(album.medallas)}`); }

  /* ---------- compra ---------- */
  const FILTROS = [
    ['todos', 'Todos', () => true], ['cesta', 'En la cesta', p => e.platos.includes(p.id)], ['aguanta', 'Aguantan 3 días o más', p => p.caduca >= 3], ['congela', 'Se congelan', p => p.congela],
    ['peque', 'Para el peque', p => p.bebe], ['rapido', '35 min o menos', p => p.min <= 35], ['horno', 'Horno', p => p.equipo === 'horno'], ['veg', 'Sin carne', p => p.veg]
  ];
  const anadir = p => M.cestaDe(e.platos.concat(p.id), e.oferta).total - M.cestaDe(e.platos, e.oferta).total;

  function renderCompra() {
    const r = M.reglas(e), total = M.costeTotal(e.platos, e.oferta), mins = M.minutosOptimos(e.platos), cub = M.cobertura(e, e.platos);
    const rac = e.platos.reduce((s, id) => s + M.platoDe(id).raciones, 0);
    const lista = M.platosDe(e).filter(FILTROS.find(f => f[0] === filtro)[2]);
    const tarjetas = lista.map(p => {
      const en = e.platos.includes(p.id), v = M.puedeElegir(e, p.id), oferta = e.oferta.plato === p.id;
      return `<article class="producto${en ? ' on' : ''}${!en && !v.ok ? ' no' : ''}">
        <button class="coger" data-plato="${p.id}" aria-pressed="${en}" aria-label="${esc(p.nombre)}${en ? ', en la cesta' : ''}">
          ${fuente(p.id)}${oferta ? '<span class="oferta">−25 %</span>' : ''}${en ? '<span class="visto" aria-hidden="true">✓</span>' : ''}
          <b>${esc(p.nombre)}</b>
          <span class="datos"><i>${p.raciones} rac.</i><i>${p.min} min</i><i class="${p.caduca <= 2 ? 'mal' : ''}">${p.caduca} días</i></span>
          <span class="etiqueta">${en ? 'En la cesta' : '+' + eur(anadir(p))}</span>
        </button>
        <button class="info" data-ficha="${p.id}" aria-label="Ficha de ${esc(p.nombre)}">i</button></article>`;
    }).join('') || '<p class="vacio">Aún no hay nada en la cesta.</p>';

    vista.innerHTML = `<section class="cabecera"><h2>La compra</h2>
        <p>Llena siete días con ${eur(r.presupuesto).replace(',00', '')}. ${CONFIG.fondo} € se van en leche, pan, fruta y limpieza.</p>
        <div class="agenda"><b>Ya apuntado:</b>${Object.keys(e.agenda).map(d => `<span><i>${CONFIG.diasCortos[d - 1]}</i>${esc(M.avisoPorId(e.agenda[d]).agenda)}</span>`).join('')}</div>
      </section>
      <div class="filtros" role="group" aria-label="Filtrar platos">${FILTROS.map(f => `<button data-filtro="${f[0]}" aria-pressed="${filtro === f[0]}">${f[1]}${f[0] === 'cesta' ? ' (' + e.platos.length + ')' : ''}</button>`).join('')}</div>
      <section class="estante">${tarjetas}</section>
      <div class="fija"><div class="dentro compra">
        <div class="semana-tira" role="img" aria-label="Comidas cubiertas: ${cub.reduce((a, b) => a + b, 0)} de 14">${cub.map((c, i) => `<span class="c${c}">${CONFIG.diasCortos[i][0] === 'M' && i === 2 ? 'X' : CONFIG.diasCortos[i][0]}<i></i><i></i></span>`).join('')}</div>
        <div class="cuenta"><b class="${mins > r.minutosCocina ? 'ojo' : ''}">${eur(total)}</b><span>${rac}/28 rac. · <i class="${mins > r.minutosCocina ? 'ojo' : ''}">${mins}/${r.minutosCocina} min</i></span></div>
        <button class="btn claro" data-accion="lista" ${e.platos.length ? '' : 'disabled'}>Lista</button>
        <button class="btn fuerte" data-accion="comprar" ${e.platos.length ? '' : 'disabled'}>Comprar</button>
      </div></div>`;
  }

  function hojaFicha(id) {
    const p = M.platoDe(id), otros = e.fase === 'compra' ? e.platos.filter(x => x !== id) : [], en = e.platos.includes(id);
    const packs = M.cestaDe(otros, null).packs, con = M.cestaDe(otros.concat(id), null).packs;
    abrir(`<div class="ficha">${fuente(id, 'grande')}<h2>${esc(p.nombre)}</h2><p>${esc(p.nota)}</p>
      <dl><div><dt>Raciones</dt><dd>${p.raciones}</dd></div><div><dt>Tarda</dt><dd>${p.min} min</dd></div><div><dt>Se hace en</dt><dd>${{ horno: 'horno', fuego: 'fuego', frio: 'frío' }[p.equipo]}</dd></div><div><dt>Nevera</dt><dd>${p.caduca} días</dd></div><div><dt>Congelador</dt><dd>${p.congela ? 'sí' : 'no'}</dd></div><div><dt>El peque</dt><dd>${p.bebe ? 'come' : 'potito'}</dd></div></dl>
      <h3>Lleva</h3><ul class="lleva">${p.ing.map(([k]) => { const gratis = packs[k] && con[k] === packs[k]; return `<li class="${gratis ? 'gratis' : ''}">${esc(M.ingDe(k).nombre)}<b>${gratis ? 'ya lo llevas' : eur(M.ingDe(k).precio)}</b></li>`; }).join('')}</ul></div>
      ${e.fase === 'compra' ? `<div class="pie"><button class="btn ${en ? 'claro' : 'fuerte'}" data-plato="${id}" data-cerrar="1">${en ? 'Quitar de la cesta' : 'Añadir por ' + eur(anadir(p))}</button></div>` : ''}`);
  }
  function hojaLista() {
    const l = M.listaCompra(e.platos, e.oferta);
    abrir(`<h2>La lista</h2><div class="ticket">${l.secciones.map(s => `<h3>${esc(s.nombre)}</h3><ul>${s.items.map(i => `<li><span>${esc(i.nombre)}<small>${i.packs} × ${esc(i.formato)}</small></span><b>${eur(i.precio)}</b></li>`).join('')}</ul>`).join('')}
      <ul class="suma"><li><span>Ingredientes</span><b>${eur(l.total)}</b></li><li><span>Compra de fondo</span><b>${eur(CONFIG.fondo)}</b></li><li class="total"><span>Total</span><b>${eur(l.total + CONFIG.fondo)}</b></li></ul></div>
      <div class="pie"><button class="btn claro" data-accion="copiar-lista">Copiar la lista</button><button class="btn fuerte" data-accion="cerrar">Seguir comprando</button></div>`);
  }
  function copiar(txt, ok) {
    const mal = () => aviso('El navegador no deja copiar');
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => aviso(ok), mal); else mal();
  }

  /* ---------- cocina ---------- */
  function gantt() {
    const tot = M.reglas(e).minutosCocina, pct = x => (x / tot * 100).toFixed(2) + '%';
    const fila = k => e.tandas.map(t => t.ids[k] ? `<span style="left:${pct(t.desde)};width:${pct(M.platoDe(t.ids[k]).min + CONFIG.montaje)};--c:${M.platoDe(t.ids[k]).arte.f}" title="${esc(M.platoDe(t.ids[k]).nombre)}"></span>` : '').join('');
    const marcas = []; for (let m = 0; m <= tot; m += 60) marcas.push(`<i style="left:${pct(m)}">${hora(m)}</i>`);
    const parado = e.tandas.reduce((s, t) => s + t.parado, 0);
    return `<div class="tarde"><div class="carriles"><div class="carril">${fila(0)}</div><div class="carril">${fila(1)}</div><b class="ahora" style="left:${pct(tot - e.minutos)}"></b></div><div class="horas">${marcas.join('')}</div>
      <p>${e.tandas.length ? (parado ? 'Llevas ' + parado + ' minutos con un cacharro parado.' : 'Ni un minuto con un cacharro parado.') : 'Aquí se irá dibujando la tarde, un carril por cacharro.'}</p></div>`;
  }
  function renderCocina() {
    const r = M.reglas(e), pend = e.pendientes.map(M.platoDe), coste = M.costeTanda(slots[0], slots[1]), cabe = M.puedeTanda(e, slots[0], slots[1]);
    const hay = slots[0] || slots[1], cabeAlgo = pend.some(p => M.puedeTanda(e, p.id, null).ok || p.min + CONFIG.montaje <= e.minutos && M.reglas(e).congelador > e.congelador.length);
    const slot = k => { const p = slots[k] && M.platoDe(slots[k]); return `<button class="cacharro${p ? ' lleno' : ''}" data-slot="${k}" ${cocinando ? 'disabled' : ''}>${D.cacharro(slots[k])}<b>${p ? esc(p.nombre) : 'Cacharro libre'}</b><span>${p ? p.min + ' min' : 'toca un plato'}</span></button>`; };
    vista.innerHTML = `<div class="cocina${cocinando ? ' cocinando' : ''}">
      <section class="pared">
        <div class="pared-cab">${D.reloj(CONFIG.horaInicio * 60 + r.minutosCocina - e.minutos)}<div><h2>El domingo</h2><p>${e.minutos ? 'Quedan <b>' + e.minutos + ' minutos</b> de cocina' : 'Se acabó la tarde'}</p></div></div>
        <div class="fogones">${slot(0)}${slot(1)}</div>
        ${gantt()}
      </section>
      <section class="lado"><h3>Por cocinar <span>${pend.length}</span></h3>
        <div class="pendientes">${pend.map(p => { const en = slots.includes(p.id); return `<button class="pend${en ? ' on' : ''}" data-cocinar="${p.id}" aria-pressed="${en}" ${cocinando ? 'disabled' : ''}>${fuente(p.id)}<span><b>${esc(p.nombre)}</b><small>${{ horno: 'Horno', fuego: 'Fuego', frio: 'En frío' }[p.equipo]} · ${p.min} min · ${p.raciones} raciones</small></span></button>`; }).join('') || '<p class="vacio">Todo cocinado. Reparte entre nevera y congelador, y a la semana.</p>'}</div>
        <p class="pista">Toca un táper para pasarlo al congelador. En la nevera nada llega al viernes.</p>
        ${htmlNevera()}</section></div>
      <div class="fija"><div class="dentro"><div class="cuenta"><b>${M.raciones(e) + e.congelador.reduce((s, t) => s + t.raciones, 0)}/28 raciones</b><span class="${hay && !cabe.ok ? 'ojo' : ''}">${hay && !cabe.ok ? esc(cabe.motivo) : hay ? 'acaba a las ' + hora(r.minutosCocina - e.minutos + coste) : cabeAlgo ? (e.nevera.length >= r.huecos ? 'nevera llena: congela algo' : 'elige uno o dos platos') : pend.length ? 'ya no cabe nada más hoy' : 'para toda la semana'}</span></div>
        ${hay ? `<button class="btn fuerte" data-accion="tanda" ${cabe.ok && !cocinando ? '' : 'disabled'}>${cocinando ? 'Cocinando…' : 'Encender · ' + coste + ' min'}</button>` : `<button class="btn ${cabeAlgo ? 'claro' : 'fuerte'}" data-accion="terminar">${cabeAlgo ? 'Dejarlo aquí' : 'Empezar la semana'}</button>`}</div></div>`;
  }

  /* ---------- un táper en la mano ---------- */
  function hojaTaper(id) {
    const frio = e.congelador.find(t => t.id === id);
    const previo = e.fase === 'semana' && !e.resultado ? M.prever(e, opcion, menu) : null;
    const t = frio || e.nevera.find(x => x.id === id) || (previo && previo.nevera.find(x => x.id === id));
    if (!t) return;
    const real = e.nevera.includes(t), b = [];
    if (previo && !frio) for (const k of ['comida', 'cena']) if (!previo.salta[k]) b.push(`<button class="btn ${previo.menu[k] === id ? 'claro' : 'fuerte'}" data-servir="${k}" data-id="${id}" ${previo.menu[k] === id ? 'disabled' : ''}>${previo.menu[k] === id ? 'Ya va a la ' + k : 'Para la ' + k}</button>`);
    if (!e.resultado) {
      if (frio) b.push(`<button class="btn fuerte" data-saca="${id}">Pasar a la nevera</button>`);
      else if (real && t.congela) b.push(`<button class="btn frio" data-congela="${id}">Al congelador</button>`);
    }
    abrir(`<div class="ficha">${fuente(t.plato, 'grande')}<h2>${esc(t.nombre)}</h2>
      <p>${plural(t.raciones, 'ración', 'raciones')}. ${frio ? (e.fase === 'semana' ? 'Si lo sacas, aguanta hoy y mañana.' : 'Aquí no caduca.') : 'En la nevera aguanta ' + (t.caduca <= e.dia ? 'solo hoy' : 'hasta el ' + dia(t.caduca)) + '.'} ${t.bebe ? 'El peque come.' : 'El peque, potito.'}</p>
      ${!frio && !t.congela ? `<p class="nota">${t.descongelado ? 'Ya ha pasado por el congelador: no se vuelve a congelar.' : 'Este plato no aguanta el congelador.'}</p>` : ''}</div>
      <div class="pie">${b.join('') || '<button class="btn claro" data-accion="cerrar">Vale</button>'}</div>`);
  }

  /* ---------- el día ---------- */
  function costes(ef) {
    const t = [], pon = (c, x) => t.push(`<i class="${c}">${x}</i>`);
    if (ef.eur) pon(ef.eur < 0 ? 'malo' : 'bueno', (ef.eur < 0 ? '−' : '+') + eur(Math.abs(ef.eur)).replace(',00', ''));
    if (ef.min) pon('malo', ef.min + ' min de fogones');
    if (ef.agobio) pon(ef.agobio > 0 ? 'malo' : 'bueno', 'agobio ' + (ef.agobio > 0 ? '+' : '−') + Math.abs(ef.agobio));
    if (ef.raciones) pon('bueno', '+' + ef.raciones + ' raciones');
    if (ef.tira) pon(ef.regalo ? 'neutro' : 'malo', ef.regalo ? 'regalas un táper' : 'tiras un táper');
    if (ef.congela) pon('bueno', 'congelas un táper');
    if (ef.potito) pon('bueno', '+' + ef.potito + ' potitos');
    if (ef.salta) pon('bueno', (ef.salta === 'cena' ? 'cena' : 'comida') + ' resuelta');
    if (ef.peque) pon('bueno', 'el peque come');
    if (ef.riesgo) pon('malo', 'puede sentar mal');
    return t.length ? `<em>${t.join('')}</em>` : '<em><i class="neutro">sin coste</i></em>';
  }
  function calendario() {
    const c = M.cuadros(e);
    return `<ol class="calendario">${CONFIG.diasCortos.map((d, i) => { const n = i + 1, a = e.agenda[n]; return `<li class="${n === e.dia ? 'hoy' : ''} ${c[i] || ''}" ${n === e.dia ? 'aria-current="date"' : ''}><b>${d}</b><span>${c[i] ? (c[i] === 'bien' ? '✓' : c[i] === 'medio' ? '½' : '✕') : a ? D.cara(M.avisoPorId(a).de) : ''}</span></li>`; }).join('')}</ol>`;
  }
  function plato(d, tipo) {
    const nombre = tipo === 'peque' ? 'El peque' : tipo === 'comida' ? 'Comida' : 'Cena';
    const dib = d.plato ? fuente(d.plato) : d.clase === 'taper' && tipo === 'peque' ? `<span class="fuente redonda">${D.cara('peque')}</span>` : `<span class="fuente vacia" aria-hidden="true">${{ potito: '🫙', apaño: '🏃', fuera: '🍽️', invita: '🎁', casera: '🍳' }[d.clase] || '🍽️'}</span>`;
    const pie = [];
    if (d.con) pie.push('se completa con ' + d.con);
    if (d.corta) pie.push('ración corta');
    if (d.repite) pie.push('repetido');
    if (d.gusta) pie.push('muy rico');
    if (d.eur) pie.push('−' + eur(d.eur));
    if (d.agobio) pie.push('agobio ' + (d.agobio > 0 ? '+' : '−') + Math.abs(d.agobio));
    return `<li>${dib}<div><small>${nombre}</small><b>${esc(d.que)}</b>${pie.length ? `<span class="${(d.agobio || 0) > 0 ? 'malo' : 'bueno'}">${esc(pie.join(' · '))}</span>` : ''}</div></li>`;
  }
  const htmlMesa = det => `<ul class="mesa">${det.map(d => plato(d, d.tipo)).join('')}</ul>`;

  function renderDia() {
    const a = M.avisoDe(e), v = M.prever(e, opcion, menu);
    vista.innerHTML = `<div class="dia">
      <section class="columna">${calendario()}
        ${e.tiradosHoy.length ? `<p class="basura">A la basura esta mañana, por caducado: <b>${e.tiradosHoy.map(esc).join(', ')}</b>.</p>` : ''}
        <div class="mensaje">${D.cara(a.de)}<div class="globo"><small>${D.REMITE[a.de]}</small><h2>${esc(a.titulo)}</h2><p>${esc(a.texto)}</p></div></div>
        <div class="opciones" role="group" aria-label="Qué haces">${a.opciones.map((o, i) => { const p = M.puedeOpcion(e, o); return `<button class="op${opcion === i ? ' on' : ''}" data-opcion="${i}" aria-pressed="${opcion === i}" ${p.ok ? '' : 'disabled'}><b>${esc(o.t)}</b><span>${p.ok ? esc(o.d) : esc(p.motivo)}</span>${costes(o.e)}</button>`; }).join('')}</div>
      </section>
      <section class="columna"><h3>En la mesa hoy</h3>${htmlMesa(v.detalle)}
        <p class="pista">Toca un táper para servirlo en la comida o en la cena, o para congelarlo.</p>
        ${htmlNevera(v.nevera)}</section></div>
      <div class="fija"><div class="dentro"><div class="cuenta"><b class="cap">${dia(e.dia)}</b><span>${opcion < 0 ? 'elige qué haces con el aviso' : esc(a.opciones[opcion].t)}</span></div>
        <button class="btn fuerte" data-accion="jugar" ${opcion < 0 ? 'disabled' : ''}>Pasar el día</button></div></div>`;
  }
  function renderResultado() {
    const r = e.resultado, signo = x => (x > 0 ? '+' : x < 0 ? '−' : '');
    vista.innerHTML = `<div class="dia">
      <section class="columna">${calendario()}
        <div class="cierre"><small>${dia(e.dia)}</small><h2>${esc(r.opcion)}</h2>
          <div class="deltas"><span class="${r.agobio > 0 ? 'malo' : 'bueno'}">Agobio <b>${signo(r.agobio)}${Math.abs(r.agobio)}</b></span><span class="${r.euros < 0 ? 'malo' : 'bueno'}">Cartera <b>${signo(r.euros)}${eur(Math.abs(r.euros))}</b></span></div>
          ${r.notas.length ? `<ul class="notas">${r.notas.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>
        <h3>Se ha comido</h3>${htmlMesa(r.detalle)}</section>
      <section class="columna"><h3>Lo que queda</h3>${htmlNevera()}</section></div>
      <div class="fija"><div class="dentro"><div class="cuenta"><b>${plural(M.raciones(e), 'ración', 'raciones')}</b><span>en la nevera${e.congelador.length ? ' y ' + plural(e.congelador.length, 'táper', 'táperes') + ' en el congelador' : ''}</span></div>
        <button class="btn fuerte" data-accion="siguiente">${e.dia >= 7 ? 'Ver el informe' : 'Al ' + dia(e.dia + 1)}</button></div></div>`;
  }

  /* ---------- informe ---------- */
  function cerrarSemana() {
    const p = M.puntos(e), previo = album.records[e.escenario];
    const medallas = M.medallasDe(e).map(m => m.id);
    logros = { record: previo === undefined || p > previo, medallas: medallas.filter(m => !album.medallas.includes(m)) };
    album.medallas.push(...logros.medallas);
    if (logros.record) album.records[e.escenario] = p;
    if (e.reto) album.retos[e.reto] = Math.max(p, album.retos[e.reto] || 0);
    album.semanas++;
    guardarAlbum();
  }
  const textoCompartir = i => `Batch cooking · ${e.reto ? 'Reto de la semana ' + e.reto.split('-').pop() : M.escenarioDe(e.escenario).nombre}\n${i.puntos} puntos · ${i.rango.nombre}\n${M.cuadros(e).map(c => ({ bien: '🟩', medio: '🟨', mal: '🟥' }[c])).join('')}\nhttps://javiergonzalezmartinez.github.io/batch-cooking/`;
  function renderInforme() {
    const i = M.informe(e), g = i.desglose, medallas = i.medallas;
    const barras = [['Comer de casa', g.mesa, 560], ['Calma', g.calma, 160], ['Bolsillo', g.bolsillo, 140], ['No tirar nada', g.aprovechar, 140]];
    const fila = (a, b, c) => `<li class="${c || ''}"><span>${a}</span><b>${b}</b></li>`;
    vista.innerHTML = `<div class="informe">
      <section class="nota-final"><small>${esc(M.escenarioDe(e.escenario).nombre)}${logros.record ? ' · récord nuevo' : ''}</small><p class="puntazos"><b>${i.puntos}</b> puntos</p><h2>${esc(i.rango.nombre)}</h2><p>${esc(i.rango.texto)}</p>
        <ol class="cuadros" aria-label="Días de la semana">${M.cuadros(e).map((c, k) => `<li class="${c}">${CONFIG.diasCortos[k]}</li>`).join('')}</ol>
        <div class="barras">${barras.map(b => `<div><span>${b[0]}</span><i><i style="width:${Math.round(b[1] / b[2] * 100)}%"></i></i><b>${b[1]}<small>/${b[2]}</small></b></div>`).join('')}</div>
        <div class="botones"><button class="btn fuerte" data-accion="compartir">Compartir</button><button class="btn claro" data-accion="repetir">${e.reto ? 'Repetir el reto' : 'Otra igual'}</button><button class="btn claro" data-accion="portada">Portada</button></div></section>
      <section class="columna"><h3>Para la próxima</h3><ul class="consejos">${i.consejos.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        <div class="ticket"><h3>Cuentas de la semana</h3><ul>${fila('La compra', eur(i.compra))}${fila('Extras y apaños', eur(i.extras))}${fila('Total gastado', eur(i.gastado), 'total')}${fila('Queda en la cartera', eur(i.euros))}${fila('Cada comida casera', eur(i.porComida))}</ul>
          <h3>La semana en números</h3><ul>${fila('Comidas caseras', i.caseras + ' de ' + i.comidas)}${fila('Improvisadas', i.improvisadas)}${fila('Horas de cocina', num(i.horasCocina) + ' h')}${fila(i.horasAhorradas >= 0 ? 'Horas ahorradas' : 'Horas de más', num(Math.abs(i.horasAhorradas)) + ' h')}${fila('Raciones a la basura', i.racionesTiradas)}${fila('Táperes congelados', i.congelados)}${fila('Días que el peque comió con vosotros', i.diasBebe + ' de 7')}${fila('Agobio final', i.agobio)}</ul></div>
        <h3>Medallas de esta semana <span>${medallas.length}</span></h3>${medallas.length ? htmlMedallas(medallas, logros.medallas).replace(/<li class="falta">[\s\S]*?<\/li>/g, '') : '<p class="vacio">Ninguna esta vez. En el menú están todas.</p>'}</section></div>`;
  }

  /* ---------- telón ---------- */
  function abrir(html) {
    if (!telon.classList.contains('on')) foco = document.activeElement;
    carta.innerHTML = `<button class="cerrar" data-accion="cerrar" aria-label="Cerrar">×</button>` + html;
    tostada.classList.remove('on'); telon.classList.add('on'); app.inert = true; carta.scrollTop = 0; carta.focus();
  }
  function cerrar() {
    telon.classList.remove('on'); app.inert = false; carta.innerHTML = '';
    if (foco && foco.isConnected) foco.focus({ preventScroll: true });
  }

  /* ---------- render ---------- */
  function render(arriba) {
    // al volver a pintar, el teclado sigue donde estaba y los filtros no saltan
    const act = document.activeElement, dato = act && vista.contains(act) && [...act.attributes].find(x => x.name.startsWith('data-'));
    const fil = $('.filtros'), scroll = fil ? fil.scrollLeft : 0;
    pintarBarra();
    if (!e) portada();
    else {
      document.body.dataset.sitio = e.fase;
      if (e.fase === 'compra') renderCompra();
      else if (e.fase === 'cocina') renderCocina();
      else if (e.fase === 'semana') e.resultado ? renderResultado() : renderDia();
      else renderInforme();
      guardar();
    }
    if ($('.filtros')) $('.filtros').scrollLeft = scroll;
    if (arriba) { window.scrollTo(0, 0); tostada.classList.remove('on'); }
    else if (dato) { const b = vista.querySelector(`[${dato.name}="${CSS.escape(dato.value)}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  function empezar(op) {
    e = M.nuevaPartida(op); slots = [null, null]; filtro = 'todos'; opcion = -1; menu = {}; logros = null;
    cerrar(); render(true);
  }
  function empezarReto() { const r = M.retoDe(); empezar({ semilla: r.semilla, escenario: r.escenario, reto: r.semilla }); }
  /* Aplica un paso del motor: si dice que no, explica por qué. */
  function paso(r, son) {
    if (!r.ok) { aviso(r.motivo); SON.quita(); return false; }
    e = r.estado; if (son) son(); return true;
  }

  const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  function encender() {
    const v = M.puedeTanda(e, slots[0], slots[1]);
    if (!v.ok) { aviso(v.motivo); return; }
    cocinando = true; render();
    if (innerWidth < 820) window.scrollTo({ top: 0, behavior: quieto.matches ? 'auto' : 'smooth' });
    const partida = e;
    setTimeout(() => {
      cocinando = false;
      if (e !== partida) return;     // se ha salido o ha empezado otra
      const r = M.tanda(e, slots[0], slots[1]);
      slots = [null, null];
      if (paso(r, SON.horno)) {
        r.platos.forEach(id => { if (!album.platos.includes(id)) album.platos.push(id); });
        guardarAlbum();
        aviso(plural(r.platos.length, 'táper listo', 'táperes listos') + ' en ' + r.min + ' minutos');
      }
      render();
    }, quieto.matches ? 50 : 1300);
  }

  const ACCIONES = {
    menu: hojaMenu, ayuda: hojaAyuda, recetario: hojaRecetario, medallas: hojaMedallas, elegir: hojaTipos, lista: hojaLista, cerrar,
    seguir() { e = cargar(); slots = [null, null]; opcion = -1; menu = {}; render(true); },
    reto: empezarReto,
    repetir() { e.reto === M.retoDe().semilla ? empezarReto() : empezar({ escenario: e.escenario }); },
    portada() { cerrar(); e = null; cocinando = false; render(true); },
    sonido() { album.sonido = !album.sonido; guardarAlbum(); hojaMenu(); SON.toque(); },
    comprar() { if (paso(M.cerrarCompra(e), SON.caja)) { render(true); aviso('Compra hecha: ' + eur(e.compraTotal)); } },
    tanda: encender,
    terminar() {
      const r = M.terminarCocina(e); e = r.estado; slots = [null, null]; opcion = -1; menu = {}; SON.dia(); render(true);
      if (r.sobran.length) aviso(plural(r.sobran.length, 'plato') + ' sin cocinar. Ingredientes perdidos.');
    },
    jugar() { if (paso(M.jugarDia(e, opcion, M.prever(e, opcion, menu).menu), SON.dia)) { opcion = -1; menu = {}; render(true); } },
    siguiente() { e = M.siguienteDia(e); opcion = -1; menu = {}; if (e.terminada) { cerrarSemana(); SON.fin(); } render(true); },
    'copiar-lista'() {
      const l = M.listaCompra(e.platos, e.oferta);
      copiar('Lista de la compra\n' + l.secciones.map(s => '\n' + s.nombre + '\n' + s.items.map(i => '- ' + i.nombre + ' (' + i.packs + ' × ' + i.formato + ')').join('\n')).join('\n'), 'Lista copiada');
    },
    compartir() {
      const txt = textoCompartir(M.informe(e));
      if (navigator.share) navigator.share({ text: txt }).catch(err => { if (err.name !== 'AbortError') copiar(txt, 'Resultado copiado'); });
      else copiar(txt, 'Resultado copiado');
    }
  };

  document.addEventListener('click', ev => {
    if (ev.target === telon) { cerrar(); return; }
    const t = ev.target.closest('button');
    if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.accion) ACCIONES[d.accion]();
    else if (d.plato) { const ya = e.platos.includes(d.plato), ok = paso(M.alternar(e, d.plato), ya ? SON.quita : SON.toque); if (d.cerrar) cerrar(); if (ok) render(); }
    else if (d.ficha) hojaFicha(d.ficha);
    else if (d.filtro) { filtro = d.filtro; render(); }
    else if (d.tipo) empezar({ escenario: d.tipo });
    else if (d.cocinar) {
      const k = slots.indexOf(d.cocinar);
      if (k >= 0) slots[k] = null;
      else if (slots.includes(null)) slots[slots.indexOf(null)] = d.cocinar;
      else { aviso('Los dos cacharros están ocupados. Quita uno.'); return; }
      SON.toque(); render();
    } else if (d.slot) { slots[d.slot] = null; render(); }
    else if (d.taper) hojaTaper(d.taper);
    else if (d.congela) { const ok = paso(M.congelar(e, d.congela), SON.hielo); cerrar(); if (ok) render(); }
    else if (d.saca) { const ok = paso(M.descongelar(e, d.saca), SON.toque); cerrar(); if (ok) render(); }
    else if (d.servir) {
      // si el táper cambia de la comida a la cena, se queda lo que había en la otra
      menu = { ...M.prever(e, opcion, menu).menu, [d.servir]: d.id };
      SON.toque(); cerrar(); render();
    } else if (d.opcion) { opcion = Number(d.opcion); SON.toque(); render(); }
  });

  document.addEventListener('keydown', ev => {
    if (telon.classList.contains('on')) { if (ev.key === 'Escape') cerrar(); return; }
    if (e && e.fase === 'semana' && !e.resultado && ['1', '2', '3'].includes(ev.key)) { const b = vista.querySelector(`[data-opcion="${ev.key - 1}"]`); if (b) b.click(); }
  });

  render();
  window.Juego = { get estado() { return e; }, set estado(x) { e = x; render(); }, empezar };
})();
