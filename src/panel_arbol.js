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
const ESTADO = { hecho: 'Hecho', curso: 'En curso', disponible: 'Disponible', bloqueado: 'Falta lo anterior', cerrado: 'Cerrado por otra elección' };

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
  return t;
}

const pos = (n) => ({ x: MARGEN_X + n.x * COL, y: MARGEN_Y + n.y * FILA });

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

  const ancho = MARGEN_X * 2 + (Math.max(...nodos.map((n) => n.x)) + 1) * COL;
  const alto = MARGEN_Y + (Math.max(...nodos.map((n) => n.y)) + 1) * FILA + 20;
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
      if (!otro || otro.x < n.x) continue; // una sola línea por par
      const a = pos(n);
      const c = pos(otro);
      linea(`M${a.x + ANCHO_NODO} ${a.y + ALTO_NODO / 2} H${c.x}`, 'excluye');
    }
  }
  const cabeceras = Object.entries(arbol.ramas).map(([clave, r]) => {
    const xs = nodos.filter((n) => n.rama === clave).map((n) => n.x);
    const izq = MARGEN_X + Math.min(...xs) * COL;
    const der = MARGEN_X + Math.max(...xs) * COL + ANCHO_NODO;
    return h('div', { class: 'arbol-rama', style: `left:${izq}px;width:${der - izq}px` }, svgIcono(r.icono), h('span', {}, r.nombre));
  });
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
    h('small', {}, curso ? `${Math.ceil(curso.horas / 24)} días` : est === 'hecho' ? 'Hecho' : `${n.dias} días`),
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
