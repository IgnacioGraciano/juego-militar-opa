// Interfaz sobre el mapa: reloj, resumen del país, ficha de provincia, panel de tropas,
// planificador de Operaciones y batallas en curso.
// Usa los elementos de index.html. Las acciones las resuelve principal.js.

import { datos, nombrePais } from './datos.js';
import {
  tiempo, SEGUNDOS_POR_DIA, alternarPausa, acelerar, frenar, fijarVelocidad,
  textoFecha, textoFechaCorta, textoHora, textoZona,
} from './tiempo.js';
import {
  ejercito, tipos, enGuerra, enemigosDe, brigadaPorId, cuerpoPorId, costoBrigada, puedeReclutar, brigadasDeCuerpo, cuerposDe,
  leyDe, horasRestantes, relevarGeneral, calcularRuta,
} from './ejercito.js';
import {
  operacionesActivas, ejesPosibles, brigadasDisponibles, calcularCalidad, predecir,
  reconocida, anchoFrente, POSTURAS, batallaEn, atacantesEnPosicion, defensoresDe, objetivoActual,
} from './operaciones.js';
import { $, h, miles, dec, pct, chipPais, iconoUnidad } from './dom.js';
import { suministroEn, zona, NOMBRE_ZONA, provinciaApta, depositosDe, describirDeposito, capitalDe } from './suministro.js';
import { escuadronesDe, disponibles as avionesListos, enAlcance, modelo, blancosEn } from './aviacion.js';
import { actualizarBarra } from './panel_pais.js';
import { textoClima } from './clima.js';

const TERRENO = { llanura: 'Llanura', ciudad: 'Ciudad', selva: 'Selva', 'montaña': 'Montaña' };

let acc = {}; // acciones de principal.js

export function iniciarInterfaz(acciones) {
  acc = acciones;
  $('escenario').textContent = datos.escenario.nombre;

  const barras = $('barras');
  SEGUNDOS_POR_DIA.forEach((seg, i) => {
    barras.append(h('button', {
      class: 'pip', type: 'button', style: `--alto:${6 + i * 3}px`,
      title: `Velocidad ${i + 1}: un día cada ${String(seg).replace('.', ',')} s`, 'aria-label': `Velocidad ${i + 1}`,
      onclick: () => fijarVelocidad(i + 1),
    }));
  });
  $('pausa').addEventListener('click', alternarPausa);
  $('mas').addEventListener('click', acelerar);
  $('menos').addEventListener('click', frenar);

  tiempo.eventos.addEventListener('hora', actualizarReloj);
  tiempo.eventos.addEventListener('estado', actualizarReloj);
  actualizarReloj();
  actualizarResumen();
}

const ICONO_SEGUIR = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z"/></svg>';
const ICONO_PAUSA = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1.5h2.6v9H2.5zM6.9 1.5h2.6v9H6.9z"/></svg>';

export function actualizarReloj() {
  $('fecha').textContent = textoFechaCorta();
  $('fecha').title = textoFecha();
  $('hora').textContent = `${textoHora()} · ${textoZona()}`;
  const p = $('pausa');
  p.innerHTML = tiempo.pausado ? ICONO_SEGUIR : ICONO_PAUSA;
  p.setAttribute('aria-label', tiempo.pausado ? 'Seguir' : 'Pausa');
  p.title = `${tiempo.pausado ? 'Seguir' : 'Pausa'} (Espacio)`;
  $('reloj').classList.toggle('en-pausa', tiempo.pausado);
  [...$('barras').children].forEach((b, i) => b.classList.toggle('activa', i < tiempo.velocidad));
  $('velocidad').textContent = `Vel. ${tiempo.velocidad}`;
}

// ------------------------------------------------------------------ resumen del país

export function actualizarResumen() {
  const jugador = datos.escenario.pais_jugador;
  actualizarBarra();
  const ops = operacionesActivas(jugador);
  const lista = $('lista-operaciones');
  lista.hidden = !ops.length;
  lista.replaceChildren(...ops.map((op) => h('div', { class: `op ${op.estado}` },
    h('button', { type: 'button', class: 'op-ir', title: 'Ir a la batalla', onclick: () => acc.verBatalla(objetivoActual(op)) },
      h('b', {}, datos.provincias[objetivoActual(op)].nombre),
      h('span', {}, estadoOperacion(op)),
      op.estado === 'combate' && !op.horasBombardeo ? barraBatalla(op) : null),
    h('button', { type: 'button', class: 'mini', title: 'Suspender el ataque', 'aria-label': 'Suspender el ataque', onclick: () => acc.cancelarOperacion(op) }, '×'))));
}

export function estadoOperacion(op) {
  if (op.estado === 'reuniendo') return 'reuniendo tropas';
  if (op.estado === 'preparando') return `preparación (${Math.ceil(op.horasPreparacion / 24)} d)`;
  if (op.horasBombardeo > 0) return `bombardeo (${op.horasBombardeo} h)`;
  return `en combate · ${Math.ceil(op.horasBatalla / 24)}.º día`;
}

// Barra de la batalla: la parte propia (verde) contra la enemiga (roja).
export function barraBatalla(op, propio = true) {
  const p = Math.round((propio ? op.balance : 1 - op.balance) * 100);
  return h('span', { class: 'barra-batalla', title: `Ventaja ${p} %` }, h('i', { style: `width:${p}%` }));
}

// ------------------------------------------------------------------ cursor

export function mostrarCursor(i, texto = null) {
  const el = $('cursor');
  if (i < 0 && !texto) { el.hidden = true; return; }
  el.textContent = texto ?? `${datos.provincias[i].nombre} · ${nombrePais(datos.duenos[i])}`;
  el.hidden = false;
}

export function mostrarModo(texto) {
  const el = $('modo');
  el.hidden = !texto;
  el.textContent = texto ?? '';
}

// ------------------------------------------------------------------ ficha de provincia

export function mostrarProvincia(i) {
  const ficha = $('ficha');
  if (i < 0) { ficha.hidden = true; return; }
  const jugador = datos.escenario.pais_jugador;
  const p = datos.provincias[i];
  const dueno = datos.duenos[i];
  const propia = dueno === jugador;
  const filas = [
    ['Terreno', `${TERRENO[p.terreno]} · frente de ${anchoFrente(i)} brigadas`],
    ['Costa', p.costera ? 'Sí' : 'No'],
    ['Tiempo', textoClima(i)],
  ];
  if (dueno !== p.pais) filas.unshift(['Ocupada', `Era de ${nombrePais(p.pais)}`]);
  const suministroAca = suministroEn(jugador, i);
  if (propia || suministroAca > 0) filas.push(['Tu suministro', `${NOMBRE_ZONA[zona(suministroAca)]} (${pct(suministroAca)})`]);
  if (p.tren) filas.push(['Tren', 'Sí']);
  const deposito = depositosDe(jugador).find((d) => d.provincia === i);
  if (deposito) filas.push(['Depósito', describirDeposito(deposito)]);
  else if (capitalDe(jugador) === i) filas.push(['Depósito', 'Central (capital)']);

  // Tropas en la provincia
  const aqui = ejercito.brigadas.filter((b) => b.provincia === i);
  const propias = aqui.filter((b) => b.pais === jugador);
  const otras = aqui.filter((b) => b.pais !== jugador);
  if (propias.length) filas.push(['Tus tropas', `${propias.length} brigada(s), ${miles(propias.reduce((s, b) => s + b.efectivos, 0))} hombres`]);
  if (otras.length) {
    const visto = !enGuerra(jugador, dueno) || reconocida(jugador, i);
    filas.push([`Tropas de ${nombrePais(otras[0].pais)}`, visto
      ? `${otras.length} brigada(s), ${miles(otras.reduce((s, b) => s + b.efectivos, 0))} hombres`
      : 'Sin reconocer (acercá tropas para verlas)']);
  } else if (!propias.length) filas.push(['Tropas', 'Ninguna']);

  const acciones = [];
  for (const op of batallaEn(i)) acciones.push(seccionBatalla(op, jugador));
  if (propia && !deposito && capitalDe(jugador) !== i) {
    const error = provinciaApta(jugador, i);
    acciones.push(h('button', { type: 'button', class: 'boton', disabled: !!error, title: error ?? '', onclick: () => acc.construirDeposito(i) },
      h('b', {}, 'Armar un depósito'), h('small', {}, error ?? `${datos.reglas.suministro.dias_construccion} días`)));
  }
  if (!propia && enGuerra(jugador, dueno) && escuadronesDe(jugador).some((e) => enAlcance(e, i))) {
    acciones.push(h('button', { type: 'button', class: 'boton', onclick: () => acc.paqueteSobre(i) },
      h('b', {}, 'Ataque aéreo…'), h('small', {}, blancosEn(jugador, i).length ? 'Base, rutas, tropas o depósito' : 'Rutas')));
  }
  if (propia && p.pais === jugador) {
    const mano = ejercito.manoDeObra[jugador] ?? 0;
    acciones.push(h('div', { class: 'rotulo' }, `Reclutar · mano de obra ${miles(mano)}`));
    acciones.push(h('div', { class: 'botones-reclutar' }, ...Object.entries(tipos()).map(([clave, t]) => {
      const c = costoBrigada(jugador, clave);
      const error = puedeReclutar(jugador, clave, i);
      return h('button', {
        type: 'button', class: 'boton', disabled: !!error, title: error ?? `Entrenamiento ${Math.round(c.entrenamiento * 100)} %`,
        onclick: () => acc.reclutar(clave, i),
      }, h('span', { class: 'reclutar-tipo' }, iconoUnidad(clave, jugador), h('b', {}, t.nombre)), h('small', {}, `${miles(c.efectivos)} h · ${c.equipo} equipo · ${c.dias} d`));
    })));
  } else if (!propia && !enGuerra(jugador, dueno)) {
    acciones.push(h('button', { type: 'button', class: 'boton', onclick: () => acc.abrirPais(dueno, 'diplomacia') },
      h('b', {}, `Diplomacia con ${nombrePais(dueno)}…`), h('small', {}, 'Relaciones, acuerdos, justificación de guerra')));
  } else if (enGuerra(jugador, dueno)) {
    const ejes = ejesPosibles(jugador, i);
    acciones.push(h('button', {
      type: 'button', class: 'boton principal', disabled: !ejes.length,
      title: ejes.length ? '' : 'Tiene que estar pegada a una provincia tuya',
      onclick: () => acc.planear(i),
    }, 'Planear una operación acá'));
    if (!ejes.length) acciones.push(h('p', { class: 'nota' }, 'Para atacarla tiene que limitar con una provincia tuya.'));
  }

  $('ficha-nombre').textContent = p.nombre;
  $('ficha-rotulo').textContent = p.partes > 1 ? `Territorio ${p.parte} de ${p.partes} · provincia de ${p.provincia_nombre}` : 'Provincia';
  $('ficha-pais').replaceWith(Object.assign(chipPais(dueno, () => acc.abrirPais(dueno)), { id: 'ficha-pais' }));
  $('ficha-datos').replaceChildren(...filas.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
  $('ficha-acciones').replaceChildren(...acciones);
  ficha.hidden = false;
}

// Batalla en curso sobre la provincia: los dos lados, la barra y las bajas.
function seccionBatalla(op, jugador) {
  const propia = op.pais === jugador;
  const ataca = atacantesEnPosicion(op);
  const defiende = op.estado === 'combate' ? defensoresDe(op) : [];
  const hombres = (l) => miles(l.reduce((s, b) => s + b.efectivos, 0));
  const org = (l) => (l.length ? Math.round((l.reduce((s, b) => s + b.organizacion, 0) / l.length) * 100) : 0);
  const lado = (titulo, pais, l) => h('div', { class: 'lado' },
    h('div', { class: 'rotulo' }, titulo),
    chipPais(pais),
    h('small', {}, `${l.length} ${l.length === 1 ? 'unidad' : 'unidades'} · ${hombres(l)} h · org. ${org(l)} %`));
  const filas = [];
  if (op.estado === 'combate') filas.push(barraBatalla(op, propia));
  const bajas = h('small', { class: 'tenue' }, `Bajas: ${miles(propia ? op.bajas.propias : op.bajas.enemigas)} propias · ${miles(propia ? op.bajas.enemigas : op.bajas.propias)} enemigas`);
  return h('div', { class: 'batalla' },
    h('div', { class: 'batalla-titulo' }, h('span', { class: 'espadas', 'aria-hidden': 'true' }, '⚔'), h('b', {}, propia ? 'Tu ataque' : `Ataque de ${nombrePais(op.pais)}`), h('small', {}, estadoOperacion(op))),
    h('div', { class: 'lados' }, lado('Ataca', op.pais, ataca), lado('Defiende', datos.duenos[objetivoActual(op)], defiende)),
    ...filas,
    bajas,
    op.aire?.texto ? h('small', { class: 'tenue' }, op.aire.texto) : null,
    propia ? h('button', { type: 'button', class: 'boton peligro', onclick: () => acc.cancelarOperacion(op) }, 'Suspender el ataque') : null);
}

// ------------------------------------------------------------------ tropas elegidas

function estadoBrigada(b) {
  if (b.formacion) return `En formación: ${Math.ceil(b.formacion.horas / 24)} días`;
  if (b.operacion) return 'En una operación';
  if (b.mov) {
    const destino = datos.provincias[b.mov.ruta.at(-1)].nombre;
    const hrs = horasRestantes(b);
    return `Marchando a ${destino} (${hrs < 24 ? `${Math.ceil(hrs)} h` : `${dec(hrs / 24, 1)} d`})`;
  }
  return b.atrincheramiento > 0.02 ? `Atrincherada +${Math.round(b.atrincheramiento * 100)} %` : 'Lista';
}

export function mostrarTropas(ids) {
  const panel = $('tropas');
  const lista = [...ids].map(brigadaPorId).filter(Boolean);
  if (!lista.length) { panel.hidden = true; return; }
  const cuerpos = [...new Set(lista.map((b) => b.cuerpo))].map(cuerpoPorId).filter(Boolean);
  $('tropas-titulo').textContent = lista.length === 1 ? lista[0].nombre : `${lista.length} brigadas`;
  $('tropas-lista').replaceChildren(...lista.map((b) => h('li', {
    class: lista.length > 1 ? 'clicable' : '',
    title: lista.length > 1 ? 'Clic: quedarse solo con esta brigada' : null,
    onclick: lista.length > 1 ? () => acc.soloEsta(b.id) : null,
  },
    iconoUnidad(b.tipo, b.pais, tipos()[b.tipo].nombre),
    h('div', { class: 'tropa' },
      h('div', { class: 'tropa-nombre' }, b.nombre),
      h('div', { class: 'tropa-datos' }, `${miles(b.efectivos)} h · entrenamiento ${Math.round(b.entrenamiento * 100)} % · ${datos.provincias[b.provincia].nombre}`),
      h('div', { class: 'tropa-datos' }, `${estadoBrigada(b)} · suministro ${NOMBRE_ZONA[zona(suministroEn(b.pais, b.provincia))].toLowerCase()}`),
      h('div', { class: 'barra-org', title: `Organización ${Math.round(b.organizacion * 100)} %` }, h('i', { style: `width:${Math.round(b.organizacion * 100)}%` }))),
    lista.length > 1 ? h('button', { type: 'button', class: 'quitar', title: 'Sacar de la selección', 'aria-label': 'Sacar de la selección', onclick: (ev) => { ev.stopPropagation(); acc.quitarDeSeleccion(b.id); } }, '×') : null,
  )));
  $('tropas-cuerpos').replaceChildren(seccionCuerpos(lista, cuerpos, ids));
  panel.hidden = false;
}

// Cuerpos de las tropas elegidas: elegir el cuerpo entero, formar uno, pasar, disolver, zona.
function seccionCuerpos(lista, cuerpos, ids) {
  const jugador = datos.escenario.pais_jugador;
  const idsLista = lista.map((b) => b.id);
  const unCuerpo = cuerpos.length === 1 && lista.every((b) => b.cuerpo === cuerpos[0].id) ? cuerpos[0] : null;
  const entero = unCuerpo && brigadasDeCuerpo(unCuerpo.id).length === lista.length;
  const estrellas = (g) => h('span', { class: 'estrellas', title: `Experiencia ${g.experiencia} de 5` }, '★'.repeat(g.experiencia) + '☆'.repeat(5 - g.experiencia));
  const out = h('div', { class: 'cuerpos-elegidos' });
  if (entero) {
    const c = unCuerpo;
    const enZona = acc.modoZona?.();
    out.append(
      h('div', { class: 'cuerpo' }, h('span', {}, h('b', {}, c.nombre), ` · ${c.general.nombre} `, estrellas(c.general)),
        h('button', { type: 'button', class: 'mini', onclick: () => { relevarGeneral(c); mostrarTropas(ids); } }, 'Relevar')),
      h('div', { class: 'rotulo', style: 'margin-top:8px' }, 'Zona de defensa'),
      h('p', { class: 'nota' }, c.zona?.length
        ? `Defiende ${c.zona.length} provincia(s): reparte sus brigadas solo, con más donde hay frontera con el enemigo.`
        : 'Sin zona: las brigadas van adonde las mandes. Con una zona, se reparten solas entre esas provincias.'),
      h('div', { class: 'acciones fila' },
        enZona
          ? h('button', { type: 'button', class: 'boton principal', onclick: () => acc.terminarZona() }, 'Listo')
          : h('button', { type: 'button', class: 'boton', onclick: () => acc.empezarZona(c.id) }, c.zona?.length ? 'Cambiar la zona' : 'Asignar zona…'),
        c.zona?.length && !enZona ? h('button', { type: 'button', class: 'boton', onclick: () => acc.borrarZona(c.id) }, 'Sacar la zona') : null,
        h('button', { type: 'button', class: 'boton peligro', onclick: () => acc.disolverCuerpo(c.id) }, 'Disolver')));
    return out;
  }
  for (const c of cuerpos) {
    out.append(h('div', { class: 'cuerpo' },
      h('span', {}, `${c.nombre} · ${c.general.nombre} `, estrellas(c.general)),
      h('button', { type: 'button', class: 'mini', title: 'Elegir todas las brigadas del cuerpo', onclick: () => acc.elegirCuerpo(c.id) }, `Todo el cuerpo (${brigadasDeCuerpo(c.id).length})`)));
  }
  if (lista.some((b) => b.cuerpo == null)) out.append(h('div', { class: 'cuerpo' }, h('span', {}, `${lista.filter((b) => b.cuerpo == null).length} brigada(s) sin cuerpo`)));
  const otros = cuerposDe(jugador);
  out.append(h('div', { class: 'acciones fila' },
    h('button', { type: 'button', class: 'boton', onclick: () => acc.formarCuerpo(idsLista) }, 'Formar un cuerpo nuevo'),
    otros.length ? h('select', { 'aria-label': 'Pasar a un cuerpo', onchange: (ev) => { if (ev.target.value) acc.pasarACuerpo(idsLista, Number(ev.target.value)); } },
      h('option', { value: '' }, 'Pasar al cuerpo…'),
      ...otros.map((c) => h('option', { value: c.id }, `${c.nombre} (${brigadasDeCuerpo(c.id).length})`))) : null,
    lista.some((b) => b.cuerpo != null) ? h('button', { type: 'button', class: 'mini', onclick: () => acc.sacarDeCuerpo(idsLista) }, 'Sacar del cuerpo') : null));
  return out;
}

// ------------------------------------------------------------------ planificador de Operaciones

let plan = null;
let temporizador = null;

export function abrirPlan(p) {
  plan = p;
  renderPlan();
  $('plan').hidden = false;
}

export function cerrarPlan() {
  plan = null;
  $('plan').hidden = true;
}

export const planActual = () => plan;

export function renderPlan() {
  if (!plan) return;
  const jugador = plan.pais;
  const objetivo = plan.objetivos[0];
  const ejes = ejesPosibles(jugador, objetivo);
  const disponibles = brigadasDisponibles(jugador);
  const enEje = (b) => b.provincia === plan.eje || datos.provincias[objetivo].conexiones.some((c) => c.j === b.provincia && datos.duenos[c.j] === jugador);
  const filas = disponibles
    .map((b) => {
      const r = enEje(b) ? { horas: 0 } : calcularRuta(b, plan.eje);
      return { b, horas: r ? r.horas : Infinity };
    })
    .filter((x) => Number.isFinite(x.horas))
    .sort((x, y) => x.horas - y.horas)
    .slice(0, 24);

  $('plan-titulo').textContent = `Operación sobre ${datos.provincias[objetivo].nombre}`;
  plan.zona ??= [];
  $('plan-objetivos').replaceChildren(
    h('div', { class: 'objetivos' }, h('span', { class: 'objetivo' }, `Primero: ${datos.provincias[objetivo].nombre}`)),
    plan.zona.length ? h('div', { class: 'zona-plan' },
      h('div', { class: 'rotulo' }, `Zona objetivo · ${plan.zona.length} provincia(s)`),
      h('div', { class: 'objetivos' }, ...plan.zona.map((o) => h('span', { class: 'objetivo zona' }, datos.provincias[o].nombre,
        h('button', { type: 'button', class: 'mini', 'aria-label': `Sacar ${datos.provincias[o].nombre}`, onclick: () => { plan.zona = plan.zona.filter((x) => x !== o); cambioPlan(); } }, '×')))),
      h('button', { type: 'button', class: 'mini', onclick: () => { plan.zona = []; cambioPlan(); } }, 'Borrar la zona')) : null);

  const selEje = $('plan-eje');
  selEje.replaceChildren(...ejes.map((j) => h('option', { value: j, selected: j === plan.eje }, `${datos.provincias[j].nombre} (${TERRENO[datos.provincias[j].terreno].toLowerCase()})`)));
  selEje.onchange = () => { plan.eje = Number(selEje.value); cambioPlan(); };

  $('plan-fuerzas').replaceChildren(...filas.map(({ b, horas }) => {
    const rol = plan.fuerzas.includes(b.id) ? 'ataca' : plan.reservas.includes(b.id) ? 'reserva' : 'no';
    const sel = h('select', { 'aria-label': `Rol de ${b.nombre}`, onchange: (e) => {
      plan.fuerzas = plan.fuerzas.filter((id) => id !== b.id);
      plan.reservas = plan.reservas.filter((id) => id !== b.id);
      if (e.target.value === 'ataca') plan.fuerzas.push(b.id);
      if (e.target.value === 'reserva') plan.reservas.push(b.id);
      cambioPlan();
    } }, h('option', { value: 'no', selected: rol === 'no' }, 'No va'), h('option', { value: 'ataca', selected: rol === 'ataca' }, 'Ataca'), h('option', { value: 'reserva', selected: rol === 'reserva' }, 'Reserva'));
    return h('li', { class: rol }, iconoUnidad(b.tipo, b.pais),
      h('div', { class: 'tropa' }, h('div', { class: 'tropa-nombre' }, b.nombre),
        h('div', { class: 'tropa-datos' }, `${miles(b.efectivos)} h · org. ${Math.round(b.organizacion * 100)} % · ${horas === 0 ? 'en el frente' : `llega en ${dec(horas / 24, 1)} d`}`)),
      sel);
  }));
  if (!filas.length) $('plan-fuerzas').replaceChildren(h('li', { class: 'nota' }, 'No hay brigadas disponibles que puedan llegar al eje.'));

  $('plan-posturas').replaceChildren(...Object.entries(POSTURAS()).map(([clave, p]) => h('label', { class: 'postura' },
    h('input', { type: 'radio', name: 'postura', value: clave, checked: plan.postura === clave, onchange: () => { plan.postura = clave; cambioPlan(); } }),
    h('span', {}, h('b', {}, p.nombre), h('small', {}, p.texto)))));

  const dias = $('plan-dias');
  dias.value = plan.diasPreparacion;
  const textoDias = () => `${plan.diasPreparacion} ${plan.diasPreparacion === 1 ? 'día' : 'días'}`;
  $('plan-dias-valor').textContent = textoDias();
  dias.oninput = () => { plan.diasPreparacion = Number(dias.value); $('plan-dias-valor').textContent = textoDias(); cambioPlan(false); };
  for (const fase of ['preparacion', 'ruptura']) {
    const c = $(`plan-art-${fase}`);
    c.checked = plan.artilleria[fase];
    c.onchange = () => { plan.artilleria[fase] = c.checked; cambioPlan(false); };
  }

  // Aviación: escuadrones propios libres que llegan al objetivo
  plan.aviacion ??= [];
  const enAlcanceYa = escuadronesDe(jugador).filter((e) => !e.ocupado && enAlcance(e, objetivo));
  $('plan-aviacion').replaceChildren(
    ...(enAlcanceYa.length ? enAlcanceYa.map((e) => h('label', { class: 'fila-check' },
      h('input', { type: 'checkbox', checked: plan.aviacion.includes(e.id), onchange: (ev) => {
        plan.aviacion = plan.aviacion.filter((id) => id !== e.id);
        if (ev.target.checked) plan.aviacion.push(e.id);
        cambioPlan(false);
      } }),
      iconoUnidad('avion', e.pais),
      h('span', {}, h('b', {}, e.nombre), h('small', {}, `${avionesListos(e)} listos · ${modelo(e.modelo).rol === 'caza' ? 'superioridad aérea' : 'ataque a tierra'}`))))
      : [h('p', { class: 'nota' }, 'Ningún escuadrón libre llega a este objetivo.')]),
  );
  actualizarPrediccion();
}

function cambioPlan(redibujar = true) {
  if (redibujar) renderPlan();
  else actualizarPrediccion();
  acc.planCambio?.();
}

function actualizarPrediccion() {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => {
    if (!plan) return;
    const cal = calcularCalidad(plan);
    $('plan-calidad').textContent = `${cal.total} %`;
    $('plan-factores').replaceChildren(...cal.factores.map((f) => h('li', { title: f.nota },
      h('span', {}, f.nombre), h('span', { class: 'medidor' }, h('i', { style: `width:${Math.round((f.valor / f.max) * 100)}%` })),
      h('small', {}, f.nota))));
    const pr = plan.fuerzas.length && plan.eje >= 0 ? predecir(plan) : null;
    const caja = $('plan-prediccion');
    if (!pr) { caja.replaceChildren(h('p', { class: 'nota' }, 'Elegí tropas para ver la predicción.')); return; }
    const p = Math.round(pr.probGanar * 100);
    const veredicto = p >= 75 ? 'Muy probable' : p >= 55 ? 'Probable' : p >= 35 ? 'Parejo' : 'Difícil';
    caja.replaceChildren(
      h('div', { class: 'pronostico' },
        h('div', { class: 'pronostico-cifra' }, h('b', {}, `${p} %`), h('small', {}, 'de tomar la provincia')),
        h('div', {}, h('b', {}, veredicto), h('small', {}, pr.dias != null ? `Unos ${pr.dias < 1 ? 'menos de 1' : Math.round(pr.dias)} ${Math.round(pr.dias) === 1 || pr.dias < 1 ? 'día' : 'días'} de combate` : 'Las tropas se agotarían antes'))),
      h('span', { class: 'medidor grande' }, h('i', { style: `width:${p}%` })),
      pr.guarnicion ? h('p', { class: 'nota' }, 'Sin brigadas enemigas: defiende la guarnición territorial.') : null,
      pr.superioridad != null ? h('p', { class: 'nota' }, `Superioridad aérea estimada: ${pct(pr.superioridad)}${pr.superioridad >= 0.7 ? ' (dominás el aire)' : pr.superioridad < 0.3 ? ' (el enemigo domina el aire)' : ''}.`) : null,
      h('p', { class: 'nota' }, 'El combate es continuo: sigue hasta que un lado se queda sin organización. ',
        pr.visto ? `Enemigo confirmado: ${pr.defensores} brigada(s).` : 'Fuerza enemiga estimada: sin reconocer, puede haber más o menos tropas.'),
      h('div', { class: 'multiplicadores' },
        h('div', {}, h('div', { class: 'rotulo' }, 'Ataque'), ...pr.multAtaque.map(([k, v]) => h('div', { class: v > 1.001 ? 'sube' : v < 0.999 ? 'baja' : '' }, k, h('b', {}, `×${dec(v)}`)))),
        h('div', {}, h('div', { class: 'rotulo' }, 'Defensa'), ...pr.multDefensa.map(([k, v]) => h('div', { class: v > 1.001 ? 'baja' : '' }, k, h('b', {}, `×${dec(v)}`))))),
    );
  }, 120);
}

