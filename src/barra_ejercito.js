// Barra del ejército (abajo, como en Hearts of Iron IV): una tarjeta por cuerpo con sus
// brigadas, su organización y qué está haciendo. Clic: elegir el cuerpo entero (Mayús suma);
// doble clic: ir hasta él. La tarjeta "+" forma un cuerpo con las brigadas elegidas.

import { datos } from './datos.js';
import { $, h, miles, conGlobo, iconoUnidad } from './dom.js';
import { ejercito, tipos, cuerposDe } from './ejercito.js';
import { operaciones } from './operaciones.js';

let acc = {};
let abierta = true;

export function iniciarBarraEjercito(acciones) {
  acc = acciones;
  try { abierta = localStorage.getItem('barra_ejercito') !== 'cerrada'; } catch { /* sin almacenamiento */ }
}

function estadoCuerpo(lista, c) {
  const enOperacion = lista.filter((b) => b.operacion);
  const combate = enOperacion.some((b) => operaciones.lista.find((o) => o.id === b.operacion)?.estado === 'combate');
  if (combate) return ['combate', 'En combate'];
  if (enOperacion.length) return ['operacion', 'En operación'];
  if (lista.some((b) => b.formacion)) return ['formacion', 'Formándose'];
  if (lista.some((b) => b.mov)) return ['marcha', 'En marcha'];
  if (c?.zona?.length) return ['zona', `Defiende ${c.zona.length} terr.`];
  return ['libre', 'Libre'];
}

export function actualizarBarraEjercito(seleccion) {
  const barra = $('barra-ejercito');
  if (!barra) return;
  const jugador = datos.escenario.pais_jugador;
  const brigadas = ejercito.brigadas.filter((b) => b.pais === jugador);
  const grupos = cuerposDe(jugador).map((c) => ({ c, lista: brigadas.filter((b) => b.cuerpo === c.id) })).filter((g) => g.lista.length);
  const sueltas = brigadas.filter((b) => b.cuerpo == null || !ejercito.cuerpos.some((c) => c.id === b.cuerpo));
  if (sueltas.length) grupos.push({ c: null, lista: sueltas });

  const tarjeta = ({ c, lista }) => {
    const org = lista.reduce((s, b) => s + b.organizacion, 0) / lista.length;
    const [clase, texto] = estadoCuerpo(lista, c);
    const elegida = lista.every((b) => seleccion.has(b.id));
    const porTipo = Object.keys(tipos()).map((t) => [t, lista.filter((b) => b.tipo === t).length]).filter(([, n]) => n);
    const nombre = c ? c.nombre.replace(' de Ejército', '') : 'Sin cuerpo';
    const boton = h('button', {
      type: 'button', class: `cuerpo-tarjeta ${clase}${elegida ? ' elegida' : ''}`,
      'aria-label': `${nombre}: ${lista.length} brigadas, ${texto}`,
      onclick: (ev) => acc.elegirBrigadas(lista.map((b) => b.id), ev.shiftKey),
      ondblclick: () => acc.centrarEn(lista[0].provincia),
    },
    h('span', { class: 'ct-cabeza' }, h('b', {}, nombre), c ? h('span', { class: 'estrellas' }, '★'.repeat(c.general.experiencia)) : null),
    h('span', { class: 'ct-tipos' }, ...porTipo.map(([t, n]) => h('span', { class: 'ct-tipo' }, iconoUnidad(t, jugador), h('i', {}, String(n))))),
    h('span', { class: 'ct-org' }, h('i', { style: `width:${Math.round(org * 100)}%` })),
    h('small', { class: 'ct-estado' }, texto));
    return conGlobo(boton, () => ({
      titulo: c ? c.nombre : 'Brigadas sin cuerpo',
      filas: [
        c ? ['General', `${c.general.nombre} (${c.general.experiencia}/5)`] : null,
        ['Brigadas', String(lista.length)],
        ['Hombres', miles(lista.reduce((s, b) => s + b.efectivos, 0))],
        ['Organización', `${Math.round(org * 100)} %`],
        c?.zona?.length ? ['Zona', c.zona.map((p) => datos.provincias[p].nombre).slice(0, 4).join(', ') + (c.zona.length > 4 ? '…' : '')] : null,
      ],
      nota: 'Clic: elegirlo (Mayús suma) · doble clic: ir hasta él',
    }));
  };

  const formar = seleccion.size
    ? h('button', { type: 'button', class: 'cuerpo-tarjeta nuevo', title: 'Formar un cuerpo nuevo con las brigadas elegidas', onclick: () => acc.formarCuerpo([...seleccion]) },
      h('b', {}, '+'), h('small', {}, 'Cuerpo con lo elegido'))
    : null;

  barra.replaceChildren(
    h('button', {
      type: 'button', class: 'barra-ejercito-asa', 'aria-expanded': String(abierta), title: abierta ? 'Esconder la barra del ejército' : 'Mostrar la barra del ejército',
      onclick: () => { abierta = !abierta; try { localStorage.setItem('barra_ejercito', abierta ? 'abierta' : 'cerrada'); } catch { /* nada */ } actualizarBarraEjercito(seleccion); },
    }, abierta ? 'Ejército ▾' : 'Ejército ▸'),
    abierta ? h('div', { class: 'barra-ejercito-tarjetas' }, ...grupos.map(tarjeta), formar) : null,
  );
}
