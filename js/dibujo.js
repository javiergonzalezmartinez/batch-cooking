/* Todos los dibujos, en SVG y a mano: la comida vista desde arriba, los táperes de lado,
   quién te escribe, la cocina y la portada. No sabe nada de reglas. */
const Dibujo = (function () {
  const n = x => Math.round(x * 10) / 10;
  const mezcla = (hex, con, k) => {
    const a = parseInt(hex.slice(1), 16), b = parseInt(con.slice(1), 16);
    const c = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
    return '#' + [16, 8, 0].map(s => c(s).toString(16).padStart(2, '0')).join('');
  };
  const osc = (c, k) => mezcla(c, '#1a0d05', k || .25), cla = (c, k) => mezcla(c, '#ffffff', k || .35);

  /* Trozos de comida, centrados en 0,0. `t` es un número al azar entre 0 y 1. */
  const TROZOS = {
    grano: { r: 5, d: c => `<ellipse rx="4.2" ry="3" fill="${c}"/><ellipse cx="-1" cy="-1" rx="1.6" ry=".9" fill="${cla(c, .3)}"/>` },
    arroz: { r: 5, d: c => `<ellipse rx="4.6" ry="1.9" fill="${c}"/>` },
    bolita: { r: 6, d: c => `<circle r="5" fill="${osc(c, .15)}"/><circle cx="-.6" cy="-.7" r="4.1" fill="${c}"/><circle cx="-1.8" cy="-1.9" r="1.2" fill="${cla(c, .6)}"/>` },
    alubia: { r: 7, d: c => `<path d="M-6 0C-6-5 4-6 6-1 7 3 3 4 1 2-1 1-2 5-5 3-6 2-6 1-6 0Z" fill="${c}"/><path d="M-4-1C-3-3 1-4 3-2" stroke="${cla(c, .6)}" fill="none" stroke-linecap="round"/>` },
    disco: { r: 9, d: c => `<circle r="7.5" fill="${osc(c, .14)}"/><circle r="6.4" fill="${c}"/><circle r="2.6" fill="${cla(c, .28)}"/>` },
    rodaja: { r: 11, d: c => `<ellipse rx="10" ry="9" fill="${osc(c, .3)}"/><ellipse rx="8.4" ry="7.5" fill="#f3f0c9"/><g fill="${cla(c, .2)}"><circle cx="-3" cy="-2" r="1.1"/><circle cx="3" cy="-2" r="1.1"/><circle cy="3" r="1.1"/><circle cx="-3.6" cy="2" r=".9"/><circle cx="3.6" cy="2" r=".9"/></g>` },
    cubo: { r: 9, d: c => `<rect x="-6.5" y="-5.5" width="13" height="12" rx="2.4" fill="${osc(c, .2)}"/><rect x="-6.5" y="-6.5" width="13" height="10.5" rx="2.4" fill="${c}"/><path d="M-4-4.4H2" stroke="${cla(c, .5)}" stroke-width="1.3" stroke-linecap="round"/>` },
    hoja: { r: 7, d: c => `<path d="M-6 0C-3-5 4-5 7 0 4 4-3 5-6 0Z" fill="${c}"/><path d="M-5 0H5" stroke="${cla(c, .35)}" stroke-width=".8"/>` },
    gajo: { r: 11, d: c => `<circle r="10" fill="${osc(c, .1)}"/><circle r="8.6" fill="#fffbe0"/><g fill="${c}">${[0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a})" d="M0-1.2 3.4-6.6A7.6 7.6 0 0 0-3.4-6.6Z"/>`).join('')}</g>` },
    bola: { r: 13, d: c => `<ellipse cx="1" cy="3" rx="12" ry="11" fill="#000" opacity=".2"/><circle r="11.5" fill="${c}"/><circle cx="-1" cy="-2" r="9" fill="${cla(c, .14)}"/><ellipse cx="-4" cy="-5.5" rx="3.4" ry="2" fill="${cla(c, .5)}"/><g fill="${osc(c, .3)}"><circle cx="4" cy="2" r="1"/><circle cx="-3" cy="5" r="1.1"/><circle cx="3" cy="-5" r=".8"/></g>` },
    trozo: { r: 11, d: c => `<path d="M-9 2C-11-5-3-9 3-8 10-7 11 0 8 5 4 10-7 9-9 2Z" fill="${osc(c, .22)}"/><path d="M-8 0C-9-5-3-8.5 3-7.6 8-6.6 9-1 7 2.6 3 7-6 6-8 0Z" fill="${c}"/><path d="M-4-3 3-4M-3 1 4 0" stroke="${osc(c, .3)}" stroke-width="1" stroke-linecap="round" opacity=".6"/>` },
    muslo: { r: 20, d: c => `<ellipse cx="0" cy="4" rx="19" ry="12" fill="#000" opacity=".18"/><path d="M12 6 24 13" stroke="#f7ecd6" stroke-width="5" stroke-linecap="round"/><circle cx="24.5" cy="11" r="3.4" fill="#f7ecd6"/><circle cx="22.5" cy="15.5" r="3.4" fill="#f7ecd6"/><path d="M-18-2C-18-13-4-15 5-10 13-6 18 3 15 8 10 14-17 12-18-2Z" fill="${osc(c, .12)}"/><path d="M-16-3C-15-11-4-12 4-8 10-5 13 1 11 4 6 9-16 8-16-3Z" fill="${cla(c, .12)}"/><path d="M-11-4C-9-8-3-8 1-6" stroke="${cla(c, .5)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` },
    filete: { r: 22, d: c => `<rect x="-20" y="-9" width="41" height="22" rx="8" fill="#000" opacity=".16"/><path d="M-20-4C-20-11-12-12 0-11 14-11 21-8 21-1 21 8 12 10 0 10-13 10-20 7-20-4Z" fill="${c}"/><path d="M-13-8C-9-3-9 3-13 7M-4-10C0-4 0 4-4 9M6-10C10-4 10 4 6 9M15-8C18-3 18 3 15 6" stroke="${osc(c, .16)}" stroke-width="1.5" fill="none"/>` },
    filetillo: { r: 19, d: c => `<ellipse cy="3" rx="17" ry="14" fill="#000" opacity=".18"/><ellipse rx="16.5" ry="13.5" fill="${c}"/><ellipse cy="-1" rx="13.5" ry="10.5" fill="${cla(c, .14)}"/><path d="M-9-3 5-9M-9 3 9-5M-4 7 10 1" stroke="${osc(c, .4)}" stroke-width="2" stroke-linecap="round"/>` },
    macarron: { r: 9, d: c => `<rect x="-9" y="-4" width="18" height="8.4" rx="3" fill="${osc(c, .2)}"/><rect x="-9" y="-4.6" width="18" height="7.2" rx="3" fill="${c}"/><ellipse cx="8" cy="-1" rx="1.7" ry="3" fill="${osc(c, .5)}"/><path d="M-6-2.6H4M-6 .2H4" stroke="${osc(c, .16)}" stroke-width=".8"/>` },
    tira: { r: 9, d: c => `<path d="M-9 2C-5-5 4-6 9-1" stroke="${osc(c, .2)}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-9 1.2C-5-5.6 4-6.6 9-1.8" stroke="${c}" stroke-width="3.6" fill="none" stroke-linecap="round"/>` },
    seta: { r: 10, d: c => `<path d="M-9 1C-9-9 9-9 9 1 9 3 4 3 3 2V7C3 9-3 9-3 7V2C-4 3-9 3-9 1Z" fill="${c}"/><path d="M-6.5-.6C-6-6 6-6 6.500-.6Z" fill="${cla(c, .45)}"/>` },
    arbol: { r: 11, d: c => `<path d="M-2 2V10H3V2Z" fill="${cla(c, .5)}"/><g fill="${osc(c, .2)}"><circle cx="-6" cy="0" r="5.4"/><circle cx="6" cy="0" r="5.4"/><circle cy="-4" r="6.6"/></g><g fill="${c}"><circle cx="-6" cy="-1.4" r="4.4"/><circle cx="6" cy="-1.4" r="4.4"/><circle cy="-5.4" r="5.4"/></g><g fill="${cla(c, .4)}"><circle cx="-2" cy="-7" r="1.1"/><circle cx="2" cy="-4" r="1"/><circle cx="-7" cy="-2" r="1"/><circle cx="6.5" cy="-3" r="1"/></g>` },
    mancha: { r: 13, d: c => `<path d="M-13 1C-14-7-5-7-1-10 6-13 9-5 13-3 17 2 9 7 4 7 0 13-7 9-9 7-12 6-13 4-13 1Z" fill="${c}"/><path d="M-7-2C-5-5-1-4 1-6" stroke="${cla(c, .4)}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` },
    huevo: { r: 19, fijo: true, d: () => `<path d="M-17 2C-19-9-6-16 5-14 17-12 20-1 15 8 9 17-15 14-17 2Z" fill="#fff"/><path d="M-13 9C-6 14 8 13 13 7" stroke="#dfe3dd" stroke-width="2" fill="none"/><circle cx="0" cy="-1" r="7" fill="#f6a81c"/><ellipse cx="-2.4" cy="-3.6" rx="2.3" ry="1.5" fill="#ffe08a"/>` },
    barca: { r: 25, d: c => `<ellipse cy="3" rx="25" ry="13" fill="#000" opacity=".18"/><ellipse rx="25" ry="13" fill="${c}"/><ellipse rx="21" ry="9.5" fill="#b4431f"/><ellipse cx="-7" cy="-1" rx="10" ry="5.5" fill="#fbd873"/><ellipse cx="8" cy="1" rx="9" ry="5" fill="#f4c04a"/><path d="M25 0 31-3" stroke="#5a7a35" stroke-width="5" stroke-linecap="round"/>` }
  };
  const FIJOS = {
    tortilla: c => `<ellipse cx="60" cy="48" rx="43" ry="35" fill="#000" opacity=".16"/><ellipse cx="60" cy="45" rx="43" ry="35" fill="${osc(c, .2)}"/><ellipse cx="60" cy="43" rx="42" ry="33" fill="${c}"/><g fill="${osc(c, .28)}" opacity=".55"><ellipse cx="42" cy="32" rx="10" ry="5"/><ellipse cx="74" cy="28" rx="8" ry="4"/><ellipse cx="80" cy="50" rx="9" ry="6"/><ellipse cx="48" cy="58" rx="12" ry="5"/></g><path d="M60 43 100 52 90 66 70 76Z" fill="#f3e6c4"/><path d="M60 43 70 76" stroke="#fff0b8" stroke-width="4"/><path d="M60 43 100 53" stroke="#d9971c" stroke-width="3"/>`,
    remolino: c => `<path d="M60 45C64 40 70 46 65 52 57 60 44 52 47 40 52 26 76 26 82 42 88 62 62 76 44 66" stroke="${c}" stroke-width="5.5" fill="none" stroke-linecap="round" opacity=".9"/><circle cx="92" cy="28" r="3" fill="${c}"/><circle cx="28" cy="58" r="3.5" fill="${c}"/>`
  };
  const cache = {};
  /* La comida de un plato vista desde arriba. Mismo plato, mismo dibujo siempre. */
  function comida(id) {
    if (cache[id]) return cache[id];
    const p = M.platoDe(id), a = p ? p.arte : { f: '#d98f3e', p: [['cubo', '#f0c04a', 6], ['bolita', '#6fb344', 9], ['tira', '#e5432f', 5]] };
    const rnd = M.dado('arte|' + id);
    let s = `<rect width="120" height="90" fill="${a.f}"/><path d="M0 62C30 50 70 78 120 58V90H0Z" fill="${osc(a.f, .1)}"/>`;
    const puestos = [];
    for (const [tipo, color, cuantos] of a.p) {
      if (FIJOS[tipo]) { s += FIJOS[tipo](color); continue; }
      const T = TROZOS[tipo];
      for (let i = 0; i < cuantos; i++) {
        let mejor = null;
        for (let k = 0; k < 9; k++) {
          const x = 6 + rnd() * 108, y = 6 + rnd() * 78;
          const d = Math.min(200, ...puestos.map(q => Math.hypot(q.x - x, q.y - y) - q.r - T.r));
          if (!mejor || d > mejor.d) mejor = { x, y, d };
        }
        puestos.push({ x: mejor.x, y: mejor.y, r: T.r });
        s += `<g transform="translate(${n(mejor.x)} ${n(mejor.y)}) rotate(${T.fijo ? 0 : Math.round(rnd() * 360)}) scale(1.12)">${T.d(color)}</g>`;
      }
    }
    return (cache[id] = `<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}<path d="M0 0H120V7C80 3 40 3 0 9Z" fill="#fff" opacity=".18"/></svg>`);
  }

  /* Un táper de lado: cristal, comida y tapa. `estado`: hoy, pronto, bien o hielo. */
  function taper(t, estado) {
    const p = M.platoDe(t.plato), c = p ? p.arte.f : '#d98f3e', c2 = p && p.arte.p[0] ? p.arte.p[0][1] : '#f0c04a';
    const alto = 9 + Math.min(5, t.raciones) * 5.4, y = 50 - alto;
    const tapa = { hoy: '#d9331f', pronto: '#f2b21b', bien: '#1f7a5c', hielo: '#2f79ad' }[estado];
    let trozos = '';
    const rnd = M.dado('lado|' + t.plato);
    for (let i = 0; i < 9; i++) trozos += `<circle cx="${n(14 + i * 9 + rnd() * 4)}" cy="${n(y + 5 + rnd() * Math.max(1, alto - 10))}" r="${n(2.4 + rnd() * 2)}" fill="${c2 === '#ffffff' ? '#f5efe0' : c2}"/>`;
    return `<svg viewBox="0 0 100 60" aria-hidden="true"><ellipse cx="50" cy="56" rx="42" ry="3" fill="#0b2b33" opacity=".16"/>
      <path d="M8 14H92L87 51Q86 55 82 55H18Q14 55 13 51Z" fill="#ffffff" opacity=".78"/>
      <path d="M${n(8 + (y - 14) * .125 + 2)} ${n(y)}H${n(92 - (y - 14) * .125 - 2)}L85 49Q84 52 81 52H19Q16 52 15 49Z" fill="${c}"/>${trozos}
      <path d="M8 14H92L87 51Q86 55 82 55H18Q14 55 13 51Z" fill="none" stroke="#8fb4bd" stroke-width="1.6"/>
      <path d="M17 20 20 45" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".75"/>
      <rect x="4" y="6" width="92" height="10" rx="4" fill="${tapa}"/><rect x="8" y="8" width="60" height="2.4" rx="1.2" fill="#fff" opacity=".4"/>
      ${estado === 'hielo' ? '<g stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M76 26V42M69 30 83 38M83 30 69 38"/></g>' : ''}</svg>`;
  }

  /* Quién te escribe. Personas con cuatro rasgos y tres cosas con cara de cosa. */
  const persona = o => `<circle cx="32" cy="32" r="32" fill="${o.fondo}"/><path d="M8 64C9 49 20 45 32 45S55 49 56 64Z" fill="${o.ropa}"/>${o.atras || ''}
    <rect x="27" y="38" width="10" height="11" rx="5" fill="${osc(o.piel, .14)}"/><ellipse cx="32" cy="29" rx="12.5" ry="14" fill="${o.piel}"/>${o.pelo || ''}
    <circle cx="27.5" cy="30" r="1.7" fill="#241509"/><circle cx="36.5" cy="30" r="1.7" fill="#241509"/>
    <path d="M27.5 36.500Q32 40 36.5 36.5" stroke="#8a3420" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="24" cy="34.5" r="2.4" fill="#f0755a" opacity=".4"/><circle cx="40" cy="34.5" r="2.4" fill="#f0755a" opacity=".4"/>${o.extra || ''}`;
  const CARAS = {
    peque: persona({ fondo: '#ffd95e', ropa: '#4aa3c7', piel: '#f8cfa8', pelo: '<path d="M30 15C28 9 36 8 34 13 40 10 40 16 35 17Z" fill="#8a5526"/>', extra: '<path d="M22 47H42L38 58H26Z" fill="#fff"/><circle cx="32" cy="52" r="2.5" fill="#e2432b"/><circle cx="39" cy="38" r="2.6" fill="#e8892a"/>' }),
    abuela: persona({ fondo: '#d9b7e0', ropa: '#6f3d7d', piel: '#f3c9a5', atras: '<circle cx="32" cy="11" r="7" fill="#e9e6ea"/>', pelo: '<path d="M18 30C16 14 25 11 32 11S48 14 46 30C44 22 39 19 32 19S20 22 18 30Z" fill="#f4f1f5"/>', extra: '<g fill="none" stroke="#3a2a4a" stroke-width="1.5"><circle cx="27" cy="30" r="4.6"/><circle cx="37" cy="30" r="4.6"/></g>' }),
    jefa: persona({ fondo: '#b9d3e6', ropa: '#21384f', piel: '#e2a878', atras: '<path d="M16 28C14 8 50 8 48 28L49 44H15Z" fill="#2c1a10"/>', pelo: '<path d="M19 28C19 14 30 13 40 16 45 18 46 24 45 29 41 26 38 21 36 19 32 24 24 25 19 28Z" fill="#2c1a10"/>', extra: '<path d="M27 46 32 53 37 46 41 48 32 60 23 48Z" fill="#fff"/>' }),
    amigos: persona({ fondo: '#ffb38a', ropa: '#1f7a5c', piel: '#c98a5c', pelo: '<path d="M18 27C14 12 26 8 32 10 40 6 50 14 46 27 44 21 40 18 32 18S21 20 18 27Z" fill="#1d120b"/><path d="M21 34C22 46 42 46 43 34 41 41 37 40 32 40S23 41 21 34Z" fill="#1d120b"/>' }),
    pescadero: persona({ fondo: '#a9dbe0', ropa: '#fff', piel: '#f0bd94', pelo: '<path d="M18 22C18 8 46 8 46 22Z" fill="#1d5f8a"/><rect x="16" y="20" width="32" height="4" rx="2" fill="#16486a"/>', extra: '<path d="M20 48H44V64H20Z" fill="#1d5f8a"/><path d="M25 34.500C28 32.5 36 32.5 39 34.5 36 36.5 28 36.5 25 34.500Z" fill="#5a3a20"/>' }),
    guarde: persona({ fondo: '#c9e08a', ropa: '#e2432b', piel: '#f6cdaa', atras: '<circle cx="17" cy="24" r="7" fill="#b5562a"/><circle cx="47" cy="24" r="7" fill="#b5562a"/>', pelo: '<path d="M19 28C18 13 46 13 45 28 41 20 36 19 32 19S23 20 19 28Z" fill="#c9652f"/>' }),
    vecina: persona({ fondo: '#f7b9c4', ropa: '#e8892a', piel: '#eab88c', atras: '<path d="M17 26C15 10 49 10 47 26L50 40H14Z" fill="#7a2f1c"/>', pelo: '<path d="M19 27C20 15 44 15 45 27 38 24 34 20 32 18 29 23 24 25 19 27Z" fill="#7a2f1c"/>', extra: '<circle cx="19" cy="37" r="2.2" fill="#ffd02e"/><circle cx="45" cy="37" r="2.2" fill="#ffd02e"/>' }),
    medica: persona({ fondo: '#bfe3d3', ropa: '#fff', piel: '#a96f47', pelo: '<path d="M18 29C15 11 49 11 46 29 43 20 38 18 32 18S21 20 18 29Z" fill="#20130b"/>', extra: '<path d="M24 47C24 58 38 58 38 47" stroke="#2f79ad" stroke-width="2.4" fill="none"/><circle cx="38" cy="57" r="3" fill="#2f79ad"/>' }),
    casa: '<circle cx="32" cy="32" r="32" fill="#ffd02e"/><path d="M12 32 32 14 52 32V34H47V50H17V34H12Z" fill="#fff"/><path d="M10 33 32 13 54 33" stroke="#e2432b" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="28" y="38" width="9" height="12" rx="1.5" fill="#123c36"/>',
    nevera: '<circle cx="32" cy="32" r="32" fill="#8fd0c4"/><rect x="19" y="11" width="26" height="43" rx="5" fill="#fff"/><path d="M19 27H45" stroke="#123c36" stroke-width="2"/><path d="M24 17V22M24 32V41" stroke="#123c36" stroke-width="2.6" stroke-linecap="round"/><circle cx="37" cy="19" r="2.6" fill="#e2432b"/><rect x="33" y="33" width="8" height="8" rx="1" fill="#ffd02e" transform="rotate(6 37 37)"/>',
    banco: '<circle cx="32" cy="32" r="32" fill="#c5ccd6"/><rect x="11" y="19" width="42" height="27" rx="5" fill="#21384f"/><rect x="11" y="25" width="42" height="6" fill="#0e1b28"/><rect x="16" y="36" width="14" height="4" rx="2" fill="#ffd02e"/><circle cx="46" cy="39" r="3.5" fill="#e2432b"/>'
  };
  const REMITE = { peque: 'El peque', abuela: 'La abuela', jefa: 'Trabajo', amigos: 'Los amigos', pescadero: 'El mercado', guarde: 'La guardería', vecina: 'La vecina', medica: 'El centro de salud', casa: 'En casa', nevera: 'La nevera', banco: 'El banco' };
  const cara = tipo => `<svg class="cara" viewBox="0 0 64 64" aria-hidden="true">${CARAS[tipo] || CARAS.casa}</svg>`;

  const vapor = (x, y) => `<g class="vapor" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".75"><path d="M${x} ${y}c-6-8 6-12 0-20"/><path d="M${x + 16} ${y - 3}c-6-8 6-12 0-20"/><path d="M${x - 16} ${y - 3}c-6-8 6-12 0-20"/></g>`;
  /* El cacharro de una tanda: vacío, olla en el fuego, horno encendido o bol en frío. */
  function cacharro(id) {
    const p = id && M.platoDe(id), c = p && p.arte.f;
    if (p && p.equipo === 'horno') return `<svg viewBox="0 0 160 110" aria-hidden="true"><rect x="14" y="8" width="132" height="98" rx="9" fill="#26343a"/><rect x="14" y="8" width="132" height="20" rx="9" fill="#dfe7e8"/><circle cx="32" cy="18" r="5" fill="#26343a"/><circle cx="128" cy="18" r="5" fill="#26343a"/><rect x="62" y="13" width="36" height="10" rx="3" fill="#123c36"/><rect x="70" y="16" width="20" height="4" rx="1" fill="#ff7a3c"/><rect x="24" y="40" width="112" height="56" rx="7" fill="#ffb03a"/><rect x="24" y="40" width="112" height="56" rx="7" fill="#e2572b" opacity=".35"/><path d="M24 78H136" stroke="#8a4a1a" stroke-width="2.5"/><path d="M42 62H118L112 78H48Z" fill="#7d8f94"/><ellipse cx="80" cy="62" rx="36" ry="8" fill="${c}"/><rect x="36" y="32" width="88" height="5" rx="2.5" fill="#dfe7e8"/></svg>`;
    if (p && p.equipo === 'frio') return `<svg viewBox="0 0 160 110" aria-hidden="true"><rect x="22" y="88" width="116" height="10" rx="4" fill="#c98f52"/><path d="M36 50H124C124 76 106 90 80 90S36 76 36 50Z" fill="#fff" stroke="#b7cfd2" stroke-width="2"/><ellipse cx="80" cy="50" rx="44" ry="11" fill="${c}"/><g fill="${p.arte.p[0][1]}"><circle cx="60" cy="49" r="5"/><circle cx="78" cy="53" r="5"/><circle cx="96" cy="48" r="5"/></g><path d="M100 46 128 16" stroke="#c98f52" stroke-width="6" stroke-linecap="round"/></svg>`;
    const fuego = p ? '<g class="llama" fill="#3f9bd8"><path d="M50 97q4-12 8 0ZM66 97q4-12 8 0ZM82 97q4-12 8 0ZM98 97q4-12 8 0Z"/></g>' : '';
    return `<svg viewBox="0 0 160 110" aria-hidden="true">${p ? vapor(80, 32) : ''}${p ? `<path d="M40 48H120V80Q120 91 109 91H51Q40 91 40 80Z" fill="#e2432b"/><path d="M40 48H54V91H51Q40 91 40 80Z" fill="#fff" opacity=".18"/><ellipse cx="80" cy="48" rx="40" ry="9" fill="#a82c18"/><ellipse cx="80" cy="48" rx="35" ry="6.5" fill="${c}"/><path d="M40 60H29M120 60H131" stroke="#a82c18" stroke-width="8" stroke-linecap="round"/>` : ''}${fuego}<path d="M34 97H126" stroke="#26343a" stroke-width="6" stroke-linecap="round"/><path d="M44 97V104M116 97V104M80 97V104" stroke="#26343a" stroke-width="5"/></svg>`;
  }

  /* Reloj de cocina con la hora del domingo. */
  function reloj(min) {
    const h = (min / 720) * 360, m = (min % 60) * 6;
    return `<svg class="reloj" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="#ffd02e"/><circle cx="30" cy="30" r="23" fill="#fff"/>${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 30 30)" d="M30 9.500V${i % 3 ? 12 : 14.500}" stroke="#123c36" stroke-width="${i % 3 ? 1.2 : 2.400}"/>`).join('')}<path transform="rotate(${h} 30 30)" d="M30 31V18" stroke="#123c36" stroke-width="4" stroke-linecap="round"/><path transform="rotate(${m} 30 30)" d="M30 32V12.5" stroke="#e2432b" stroke-width="2.6" stroke-linecap="round"/><circle cx="30" cy="30" r="2.8" fill="#123c36"/></svg>`;
  }

  /* La portada: cocina con azulejo, nevera abierta y un peque con opiniones. */
  function portada() {
    const t = (x, y, w, plato, r, est) => `<svg x="${x}" y="${y}" width="${w}" height="${w * .6}" viewBox="0 0 100 60">${taper({ plato, raciones: r }, est).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
    return `<svg viewBox="0 0 420 340" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs><pattern id="azulejo" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="#2a8f7a"/><path d="M25 10l15 15-15 15-15-15zM75 60l15 15-15 15-15-15z" fill="#fff" opacity=".1"/><path d="M0 0H100M0 50H100M0 0V100M50 0V100" stroke="#1f7a67" stroke-width="2.5"/></pattern></defs>
      <rect x="-1000" y="-1200" width="2400" height="1500" fill="url(#azulejo)"/><rect x="-1000" y="296" width="2400" height="1200" fill="#0f332e"/>
      <g transform="translate(14 0)"><path d="M196 22H262V300H196Z" fill="#dfe9ea"/><path d="M200 26H262V296H200Z" fill="#c4d6d9"/><g fill="#eef5f6"><rect x="206" y="60" width="50" height="8" rx="3"/><rect x="206" y="128" width="50" height="8" rx="3"/><rect x="206" y="200" width="50" height="8" rx="3"/></g>
        <rect x="212" y="32" width="13" height="28" rx="4" fill="#fff"/><rect x="212" y="42" width="13" height="8" fill="#2f79ad"/><rect x="232" y="38" width="16" height="22" rx="4" fill="#e2432b"/><rect x="235" y="32" width="10" height="7" rx="2" fill="#fff"/><g fill="#f3dcc0"><ellipse cx="216" cy="123" rx="6" ry="7"/><ellipse cx="230" cy="123" rx="6" ry="7"/><ellipse cx="244" cy="123" rx="6" ry="7"/></g><rect x="210" y="164" width="14" height="36" rx="4" fill="#ffd02e"/><rect x="230" y="172" width="20" height="28" rx="3" fill="#8fbf5a"/></g>
      <g transform="translate(14 0)"><rect x="22" y="14" width="180" height="290" rx="16" fill="#f7fbfb"/><rect x="34" y="26" width="156" height="266" rx="9" fill="#d5ebf0"/><rect x="34" y="26" width="156" height="60" rx="9" fill="#f4fcff"/>
      <circle cx="112" cy="33" r="4" fill="#fff7c7"/><path d="M112 33 50 292H174Z" fill="#fff" opacity=".28"/>
      <g fill="#9cc3cc"><rect x="34" y="94" width="156" height="4"/><rect x="34" y="152" width="156" height="4"/><rect x="34" y="210" width="156" height="4"/></g>
      ${t(38, 51, 72, 'lentejas', 4, 'bien')}${t(114, 51, 72, 'crema_calabaza', 4, 'bien')}
      ${t(38, 109, 72, 'albondigas', 5, 'pronto')}${t(114, 109, 72, 'merluza', 3, 'hoy')}
      ${t(38, 167, 72, 'curry_garbanzos', 4, 'bien')}${t(114, 167, 72, 'pisto', 2, 'pronto')}
      <rect x="42" y="220" width="140" height="64" rx="7" fill="#eaf6fa" stroke="#9cc3cc" stroke-width="2"/>${t(46, 236, 64, 'chili', 5, 'hielo')}${t(114, 236, 64, 'macarrones', 4, 'hielo')}</g>
      <g transform="translate(254 118)"><path d="M22 190 34 96M112 190 100 96" stroke="#e8b46a" stroke-width="9" stroke-linecap="round"/><path d="M27 150H107" stroke="#e8b46a" stroke-width="7"/>
        <rect x="30" y="18" width="74" height="86" rx="20" fill="#ffd02e"/>
        <path d="M38 104C38 76 50 70 67 70S96 76 96 104Z" fill="#4aa3c7"/><path d="M52 71H82L77 92H57Z" fill="#fff"/><circle cx="67" cy="80" r="4" fill="#e2432b"/>
        <circle cx="67" cy="42" r="29" fill="#f8cfa8"/><circle cx="38" cy="44" r="6" fill="#f3bf94"/><circle cx="96" cy="44" r="6" fill="#f3bf94"/>
        <path d="M62 15C56 3 76 1 72 11 84 5 84 17 74 18Z" fill="#8a5526"/>
        <circle cx="57" cy="42" r="3.4" fill="#241509"/><circle cx="78" cy="42" r="3.4" fill="#241509"/><circle cx="58" cy="41" r="1" fill="#fff"/><circle cx="79" cy="41" r="1" fill="#fff"/>
        <path d="M57 53Q67 66 78 53Z" fill="#8a2a1a"/><path d="M62 54H67V58H62Z" fill="#fff"/><circle cx="48" cy="51" r="5" fill="#f0755a" opacity=".45"/><circle cx="87" cy="51" r="5" fill="#f0755a" opacity=".45"/><circle cx="84" cy="60" r="4" fill="#e8702a"/><circle cx="60" cy="24" r="4.5" fill="#e8702a"/>
        <g class="cuchara"><path d="M97 84 122 44" stroke="#f8cfa8" stroke-width="13" stroke-linecap="round"/><path d="M122 46 132 14" stroke="#dfe7e8" stroke-width="5" stroke-linecap="round"/><ellipse cx="134" cy="8" rx="8" ry="11" fill="#dfe7e8" transform="rotate(16 134 8)"/></g>
        <rect x="8" y="98" width="118" height="13" rx="6" fill="#fff"/><ellipse cx="60" cy="97" rx="26" ry="6" fill="#e2432b"/><ellipse cx="60" cy="95" rx="21" ry="4" fill="#f0892a"/><circle cx="102" cy="96" r="4" fill="#6fb344"/><circle cx="111" cy="95" r="3.5" fill="#6fb344"/></g>
    </svg>`;
  }
  return { comida, taper, cara, REMITE, cacharro, reloj, portada };
})();
