// Barra de órdenes: aparece al elegir tropas (en el mapa o en la barra de cuerpos), en vez
// del panel lateral. Tiene lo que más se usa, con atajos de teclado: mover, atacar ya,
// planear, zona de defensa, zona de ataque, alto y detalles. El clic derecho sigue siendo la
// orden directa (mover a lo propio, atacar lo enemigo).

import { datos } from './datos.js';
import { $, h, iconoUnidad } from './dom.js';
import { tipos, brigadaPorId, cuerpoPorId, brigadasDeCuerpo } from './ejercito.js';

let acc = {};

export const ORDENES = [
  ['mover', 'Mover', 'M', 'Elegí el destino (también: clic derecho en un territorio tuyo)'],
  ['atacar', 'Atacar ya', 'T', 'Elegí el territorio enemigo: atacan ya, desde donde están (también: clic derecho)'],
  ['planear', 'Planear', 'O', 'Elegí el territorio enemigo y armá una operación con preparación, postura y zona objetivo'],
  ['defensa', 'Zona de defensa', 'Z', 'Pintá territorios tuyos: el cuerpo se reparte solo entre ellos'],
  ['ataque', 'Zona de ataque', 'X', 'Pintá territorios enemigos: el cuerpo ataca solo, combate por combate, hasta llegar'],
  ['alto', 'Alto', 'H', 'Frenan donde están: se cancela la marcha, la operación y la zona de ataque'],
  ['detalles', 'Detalles', 'I', 'Lista de brigadas, general y opciones del cuerpo'],
];

export function iniciarOrdenes(acciones) {
  acc = acciones;
}

// Cuerpo de las brigadas elegidas si son todas de uno (aunque no estén todas).
function cuerpoDe(lista) {
  const id = lista[0]?.cuerpo;
  return id != null && lista.every((b) => b.cuerpo === id) ? cuerpoPorId(id) : null;
}

export function mostrarOrdenes(seleccion, modo) {
  const barra = $('ordenes');
  const lista = [...seleccion].map(brigadaPorId).filter(Boolean);
  if (!lista.length) { barra.hidden = true; return; }
  const jugador = datos.escenario.pais_jugador;
  const c = cuerpoDe(lista);
  const entero = c && brigadasDeCuerpo(c.id).length === lista.length;
  const org = lista.reduce((s, b) => s + b.organizacion, 0) / lista.length;
  const porTipo = Object.keys(tipos()).map((t) => [t, lista.filter((b) => b.tipo === t).length]).filter(([, n]) => n);
  const enZona = { defensa: 'zona', ataque: 'zonaAtaque', mover: 'mover', atacar: 'atacar', planear: 'objetivo' };

  const chips = [];
  if (c?.zona?.length) {
    chips.push(h('span', { class: 'chip-orden defensa', title: 'Zona de defensa del cuerpo' }, `Defiende ${c.zona.length} terr.`,
      h('button', { type: 'button', 'aria-label': 'Sacar la zona de defensa', onclick: () => acc.borrarZona(c.id) }, '×')));
  }
  if (c?.ataque?.length) {
    chips.push(h('span', { class: 'chip-orden ataque', title: 'Zona de ataque del cuerpo' }, `Ataca hacia ${c.ataque.length} terr.`,
      h('button', { type: 'button', 'aria-label': 'Sacar la zona de ataque', onclick: () => acc.borrarAtaque(c.id) }, '×')));
    if (c.zona?.length) {
      chips.push(h('button', {
        type: 'button', class: 'chip-orden parte', title: 'Cuántas brigadas salen a atacar; el resto se queda defendiendo',
        onclick: () => acc.parteAtaque(c.id, c.parteAtaque === 'mitad' ? 'todas' : 'mitad'),
      }, c.parteAtaque === 'mitad' ? 'Atacan: la mitad' : 'Atacan: todas'));
    }
  }

  barra.replaceChildren(
    h('div', { class: 'ordenes-resumen' },
      h('b', {}, entero ? c.nombre.replace(' de Ejército', '') : `${lista.length} ${lista.length === 1 ? 'brigada' : 'brigadas'}${c ? ` del ${c.nombre.replace(' de Ejército', '')}` : ''}`),
      h('span', { class: 'ct-tipos' }, ...porTipo.map(([t, n]) => h('span', { class: 'ct-tipo' }, iconoUnidad(t, jugador), h('i', {}, String(n))))),
      h('span', { class: 'ct-org', title: `Organización ${Math.round(org * 100)} %` }, h('i', { style: `width:${Math.round(org * 100)}%` })),
      chips.length ? h('span', { class: 'ordenes-chips' }, ...chips) : null),
    h('div', { class: 'ordenes-botones' }, ...ORDENES.map(([clave, nombre, tecla, ayuda]) => h('button', {
      type: 'button', class: `orden ${clave}${modo && enZona[clave] === modo ? ' activa' : ''}`, title: `${ayuda} (${tecla})`, 'data-orden': clave,
      onclick: () => acc.orden(clave),
    }, h('span', {}, nombre), h('kbd', {}, tecla)))),
    h('button', { type: 'button', class: 'cerrar', 'aria-label': 'Soltar las tropas', title: 'Soltar (Esc)', onclick: () => acc.soltarTropas() }, '×'),
  );
  barra.hidden = false;
}
