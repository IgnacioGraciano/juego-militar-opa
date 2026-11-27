// Árbol nacional en pantalla completa (como los focos de Hearts of Iron IV): ramas en
// columnas, cada cosa con su ícono, líneas de requisitos y un panel con el detalle.
// Se hace una cosa a la vez; lo que tiene fecha anterior al inicio de la partida ya viene hecho.

import { datos, nombrePais } from './datos.js';
import { $, h, miles, plata, medidor } from './dom.js';
import { svgIcono } from './iconos.js';
import { mensaje } from './ejercito.js';
import { modelo } from './aviacion.js';
import { diplomacia, estadoNodo, empezarNodo } from './diplomacia.js';

let acc = {};
let elegido = null;
const COL = 186; // ancho de columna de la grilla
const FILA = 150; // alto de fila
const MARGEN_X = 30;
const MARGEN_Y = 78;
const ANCHO_NODO = 160;
const ALTO_NODO = 104;
const ESTADO = { hecho: 'Hecho', curso: 'En curso', disponible: 'Disponible', bloqueado: 'Falta lo anterior', cerrado: 'Cerrado por otra elección', futuro: 'Todavía no' };
const SEPARACION_RAMAS = 0.7; // columnas vacías entre una rama y otra
const fechaCorta = (iso) => iso.split('-').reverse().join('/');

export function iniciarArbol(acciones) {
  acc = acciones;
  $('arbol-cerrar').addEventListener('click', cerrarArbol);
  // Arrastrar el fondo para mover el árbol.
  const escena = $('arbol-escena');
  let arrastre = null;
  escena.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    arrastre = { x: e.clientX, y: e.clientY, l: escena.scrollLeft, t: escena.scrollTop };
    escena.setPointerCapture(e.pointerId);
  });
  escena.addEventListener('pointermove', (e) => {
    if (!arrastre) return;
    escena.scrollLeft = arrastre.l - (e.clientX - arrastre.x);
    escena.scrollTop = arrastre.t - (e.clientY - arrastre.y);
  });
  escena.addEventListener('pointerup', () => { arrastre = null; });
}

export const arbolAbierto = () => !$('arbol').hidden;

export function abrirArbol() {
  if (!datos.arbol) return;
  $('arbol').hidden = false;
  if (!elegido) elegido = diplomacia.arbol.enCurso?.id ?? datos.arbol.nodos.find((n) => estadoNodo(n) === 'disponible')?.id ?? datos.arbol.nodos[0].id;
  renderArbol();
  document.querySelector(`#arbol-plano .foco[data-nodo="${elegido}"]`)?.scrollIntoView({ block: 'center', inline: 'center' });
  acc.alCambiarPanel?.();
}

export function cerrarArbol() {
  $('arbol').hidden = true;
  acc.alCambiarPanel?.();
}

export function refrescarArbol() {
  if (arbolAbierto()) renderArbol();
}

// Texto de los efectos (árbol, decisiones y eventos).
export function textoEfectos(ef = {}) {
  const t = [];
  const signo = (v) => `${v > 0 ? '+' : ''}${v}`;
  if (ef.justificacion) t.push(`Justificación de guerra contra ${nombrePais(ef.justificacion)}`);
  for (const [p, d] of Object.entries(ef.relacion ?? {})) t.push(`Relación con ${nombrePais(p)} ${signo(d)}`);
  if (ef.tension) t.push(`Tensión mundial ${signo(ef.tension)}`);
  if (ef.voluntad) t.push(`Voluntad nacional ${signo(ef.voluntad)}`);
  if (ef.estabilidad) t.push(`Estabilidad ${signo(ef.estabilidad)}`);
  if (ef.entrenamiento) t.push(`Entrenamiento de todas las brigadas +${Math.round(ef.entrenamiento * 100)} %`);
  if (ef.equipo) t.push(`${signo(ef.equipo)} juegos de equipo`);
  if (ef.fondos) t.push(`Fondos militares ${ef.fondos > 0 ? '+' : '−'}${plata(Math.abs(ef.fondos))}`);
  if (ef.divisas) t.push(`Divisas ${ef.divisas > 0 ? '+' : '−'}${plata(Math.abs(ef.divisas))}`);
  if (ef.repuestos) t.push(`+${miles(ef.repuestos)} lotes de repuestos`);
  if (ef.pilotos) t.push(`+${ef.pilotos} pilotos en reserva`);
  if (ef.mano_de_obra) t.push(`Mano de obra +${miles(ef.mano_de_obra)}`);
  if (ef.puntos_diseno) t.push(`+${ef.puntos_diseno} puntos de diseño`);
  if (ef.aviones) t.push(`Llegan ${ef.aviones.cantidad} ${modelo(ef.aviones.modelo).nombre}`);
  if (ef.barcos) t.push(`Se suman ${ef.barcos.cantidad} ${(datos.barcos.clases[ef.barcos.clase]?.nombre ?? ef.barcos.clase).toLowerCase()}`);
  if (ef.tanque) t.push(`Tanque nuevo en producción: ${datos.tanques.modelos[ef.tanque]?.nombre ?? ef.tanque}`);
  for (const [k, d] of Object.entries(ef.sector ?? {})) t.push(`${datos.reglas.economia.sectores[k]?.nombre ?? k} ${signo(d)} nivel`);
  if (ef.acuerdo) t.push(`${{ alianza: 'Alianza defensiva', comercio: 'Acuerdo comercial', no_agresion: 'Pacto de no agresión' }[ef.acuerdo.tipo]} con ${nombrePais(ef.acuerdo.con)}`);
  if (ef.fin_reclamo) t.push(`Se cierra el reclamo con ${nombrePais(ef.fin_reclamo)}`);
  if (ef.pbi) t.push(`PBI ${ef.pbi > 0 ? '+' : ''}${(ef.pbi * 100).toLocaleString('es-AR')} %`);
  if (ef.crecimiento) t.push(`Crecimiento ${ef.crecimiento > 0 ? '+' : ''}${(ef.crecimiento * 100).toLocaleString('es-AR')} % por año, para siempre`);
  if (ef.reclutamiento) t.push(`Reclutamiento: ${datos.reglas.ejercito.reclutamiento[ef.reclutamiento]?.nombre ?? ef.reclutamiento}`);
  return t;
}

// Lugar de cada cosa en la pantalla: cada rama en su bloque de columnas; dentro de la rama,
// una fila por profundidad (lo que pide otra cosa de la misma rama va más abajo) y, en cada
// fila, ordenado según dónde quedaron sus requisitos para que se crucen menos líneas.
function disponer(arbol) {
  if (arbol._lugar) return arbol._lugar;
  const porId = new Map(arbol.nodos.map((n) => [n.id, n]));
  const padresEnRama = (n) => [...(n.requiere ?? []), ...(n.requiere_alguno ?? [])].map((id) => porId.get(id)).filter((p) => p && p.rama === n.rama);
  const prof = new Map();
  const profundidad = (n) => {
    if (prof.has(n.id)) return prof.get(n.id);
    prof.set(n.id, 0);
    const ps = padresEnRama(n);
    const p = ps.length ? 1 + Math.max(...ps.map(profundidad)) : 0;
    prof.set(n.id, p);
    return p;
  };
  arbol.nodos.forEach(profundidad);
  const lugar = new Map();
  const ramas = [];
  let x0 = 0;
  for (const clave of Object.keys(arbol.ramas)) {
    const nodos = arbol.nodos.filter((n) => n.rama === clave);
    const niveles = [];
    for (const n of nodos) (niveles[prof.get(n.id)] ??= []).push(n);
    const ancho = Math.max(...niveles.map((l) => l?.length ?? 0));
    const relativo = new Map();
    niveles.forEach((lista, y) => {
      if (!lista) return;
      const medio = (n) => {
        const ps = padresEnRama(n).filter((p) => relativo.has(p.id));
        return ps.length ? ps.reduce((s, p) => s + relativo.get(p.id), 0) / ps.length : lista.indexOf(n);
      };
      lista.sort((a, b) => medio(a) - medio(b));
      const corrimiento = (ancho - lista.length) / 2;
      lista.forEach((n, k) => {
        relativo.set(n.id, corrimiento + k);
        lugar.set(n.id, { x: x0 + corrimiento + k, y });
      });
    });
    ramas.push({ clave, x0, ancho });
    x0 += ancho + SEPARACION_RAMAS;
  }
  arbol._lugar = { lugar, ramas, columnas: x0 - SEPARACION_RAMAS, filas: Math.max(...[...lugar.values()].map((p) => p.y)) + 1 };
  return arbol._lugar;
}

const pos = (n) => {
  const l = disponer(datos.arbol).lugar.get(n.id);
  return { x: MARGEN_X + l.x * COL, y: MARGEN_Y + l.y * FILA };
};

function renderArbol() {
  const arbol = datos.arbol;
  const nodos = arbol.nodos;
  const enCurso = diplomacia.arbol.enCurso;
  const nodoCurso = enCurso ? nodos.find((n) => n.id === enCurso.id) : null;
  const hechos = nodos.filter((n) => estadoNodo(n) === 'hecho').length;

  $('arbol-titulo').textContent = `Árbol nacional de ${nombrePais(arbol.pais)}`;
  $('arbol-estado').replaceChildren(nodoCurso
    ? h('div', { class: 'arbol-curso' }, h('span', { class: 'arbol-curso-icono' }, svgIcono(nodoCurso.icono)),
      h('div', {}, h('b', {}, nodoCurso.nombre), medidor(1 - enCurso.horas / enCurso.total), h('small', {}, `Faltan ${Math.ceil(enCurso.horas / 24)} días`)))
    : h('div', { class: 'arbol-curso libre' }, h('b', {}, 'Nada en curso'), h('small', {}, 'Elegí lo siguiente')),
  h('small', { class: 'tenue' }, `${hechos} de ${nodos.length} hechos`));

  const dispo = disponer(arbol);
  const ancho = MARGEN_X * 2 + dispo.columnas * COL;
  const alto = MARGEN_Y + dispo.filas * FILA + 20;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'arbol-conexiones');
  svg.setAttribute('width', ancho);
  svg.setAttribute('height', alto);
  const linea = (d, clase) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    p.setAttribute('class', clase);
    svg.append(p);
  };
  const porId = new Map(nodos.map((n) => [n.id, n]));
  for (const n of nodos) {
    const b = pos(n);
    const padres = [...(n.requiere ?? []).map((id) => [id, false]), ...(n.requiere_alguno ?? []).map((id) => [id, true])];
    for (const [id, alguno] of padres) {
      const padre = porId.get(id);
      if (!padre) continue;
      const a = pos(padre);
      const x1 = a.x + ANCHO_NODO / 2;
      const y1 = a.y + ALTO_NODO;
      const x2 = b.x + ANCHO_NODO / 2;
      const y2 = b.y;
      const medio = (y1 + y2) / 2;
      linea(`M${x1} ${y1} V${medio} H${x2} V${y2}`, `${alguno ? 'alguno' : ''} ${estadoNodo(padre) === 'hecho' ? 'hecha' : ''}`);
    }
    for (const id of n.excluye ?? []) {
      const otro = porId.get(id);
      if (!otro || pos(otro).x < pos(n).x) continue; // una sola línea por par
      const a = pos(n);
      const c = pos(otro);
      if (a.y === c.y) linea(`M${a.x + ANCHO_NODO} ${a.y + ALTO_NODO / 2} H${c.x}`, 'excluye');
      else linea(`M${a.x + ANCHO_NODO} ${a.y + ALTO_NODO / 2} L${c.x} ${c.y + ALTO_NODO / 2}`, 'excluye');
    }
  }
  const cabeceras = dispo.ramas.map(({ clave, x0, ancho: a }) => {
    const r = arbol.ramas[clave];
    const izq = MARGEN_X + x0 * COL;
    return h('div', { class: 'arbol-rama', 'data-rama': clave, style: `left:${izq}px;width:${(a - 1) * COL + ANCHO_NODO}px` }, svgIcono(r.icono), h('span', {}, r.nombre));
  });
  // Atajos a cada rama, con cuántas cosas se pueden empezar ya.
  $('arbol-ramas').replaceChildren(...dispo.ramas.map(({ clave, x0 }) => {
    const r = arbol.ramas[clave];
    const listos = nodos.filter((n) => n.rama === clave && estadoNodo(n) === 'disponible').length;
    return h('button', {
      type: 'button', onclick: () => { $('arbol-escena').scrollTo({ left: Math.max(0, MARGEN_X + x0 * COL - 20), top: 0, behavior: 'smooth' }); },
    }, svgIcono(r.icono), h('span', {}, r.nombre), listos ? h('b', {}, String(listos)) : null);
  }));
  const fichas = nodos.map((n) => {
    const est = estadoNodo(n);
    const p = pos(n);
    const curso = est === 'curso' ? enCurso : null;
    return h('button', {
      type: 'button', class: `foco ${est}${elegido === n.id ? ' elegido' : ''}`, 'data-nodo': n.id, title: n.nombre,
      style: `left:${p.x}px;top:${p.y}px;width:${ANCHO_NODO}px;height:${ALTO_NODO}px`,
      onclick: () => { elegido = n.id; renderArbol(); },
    },
    h('span', { class: 'foco-icono' }, svgIcono(n.icono)),
    h('b', {}, n.nombre),
    h('small', {}, curso ? `${Math.ceil(curso.horas / 24)} días` : est === 'hecho' ? 'Hecho' : est === 'futuro' ? `Desde ${n.desde.slice(0, 4)}` : `${n.dias} días`),
    curso ? h('i', { class: 'foco-avance', style: `width:${Math.round((1 - curso.horas / curso.total) * 100)}%` }) : null);
  });
  $('arbol-plano').style.width = `${ancho}px`;
  $('arbol-plano').style.height = `${alto}px`;
  $('arbol-plano').replaceChildren(svg, ...cabeceras, ...fichas);
  $('arbol-detalle').replaceChildren(...detalle(porId.get(elegido) ?? nodos[0]));
}

function detalle(n) {
  const est = estadoNodo(n);
  const enCurso = diplomacia.arbol.enCurso;
  const nombre = (id) => datos.arbol.nodos.find((x) => x.id === id)?.nombre ?? id;
  const out = [
    h('div', { class: 'detalle-cabeza' }, h('span', { class: `foco-icono grande ${est}` }, svgIcono(n.icono)),
      h('div', {}, h('span', { class: 'rotulo' }, datos.arbol.ramas[n.rama]?.nombre ?? ''), h('h3', {}, n.nombre), h('span', { class: `etiqueta ${est}` }, ESTADO[est]))),
    h('p', {}, n.texto),
    h('div', { class: 'rotulo' }, 'Qué da'),
    textoEfectos(n.efectos).length ? h('ul', { class: 'efectos' }, ...textoEfectos(n.efectos).map((t) => h('li', {}, t))) : h('p', { class: 'nota' }, 'Abre el camino a lo que sigue.'),
  ];
  if (n.requiere?.length) out.push(h('small', { class: 'tenue' }, `Pide antes: ${n.requiere.map(nombre).join(' y ')}`));
  if (n.requiere_alguno?.length) out.push(h('small', { class: 'tenue' }, `Pide antes alguno de: ${n.requiere_alguno.map(nombre).join(' o ')}`));
  if (n.excluye?.length) out.push(h('small', { class: 'tenue' }, `Cierra: ${n.excluye.map(nombre).join(', ')}`));
  if (n.desde) out.push(h('small', { class: est === 'futuro' ? 'malo' : 'tenue' }, `Se puede empezar desde el ${fechaCorta(n.desde)}.`));
  if (n.hecho_antes_de) out.push(h('small', { class: 'tenue' }, `En la historia real: ${fechaCorta(n.hecho_antes_de)}.`));
  if (est === 'hecho' && n.hecho_antes_de && n.hecho_antes_de <= (datos.escenario.fecha_inicio ?? '')) out.push(h('small', { class: 'tenue' }, 'Ya estaba hecho al empezar la partida.'));
  if (est === 'curso') out.push(medidor(1 - enCurso.horas / enCurso.total), h('small', { class: 'tenue' }, `Faltan ${Math.ceil(enCurso.horas / 24)} días`));
  if (est === 'disponible') {
    out.push(h('button', {
      type: 'button', class: 'boton principal', disabled: !!enCurso, title: enCurso ? 'Se hace una cosa a la vez' : '',
      onclick: () => { const e = empezarNodo(n.id); if (e) mensaje(e, 'malo', datos.arbol.pais, 'aviso'); renderArbol(); acc.refrescarPais?.(); acc.alCambiarPanel?.(); },
    }, enCurso ? 'Hay otra cosa en curso' : `Empezar · ${n.dias} días`));
  }
  return out;
}
