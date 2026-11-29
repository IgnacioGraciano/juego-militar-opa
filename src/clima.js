// Clima: cada territorio tiene una franja (tropical, templado, frío, montaña) y cada día un
// estado del tiempo según la estación. El tiempo frena las marchas, debilita los ataques y
// le complica la vida a la aviación. Reglas en data/reglas/clima.json.

import { datos } from './datos.js';
import { aLonLat } from './geo.js';
import { fechaLocal } from './tiempo.js';

export const clima = {
  estado: [], // índice de territorio -> clave del estado del tiempo
};
const RC = () => datos.reglas.clima;
let franjas = []; // índice -> franja (no se guarda: sale del mapa)

export function iniciarClima() {
  franjas = datos.provincias.map((p) => {
    if (p.terreno === 'montaña') return 'montana';
    const lat = Math.abs(aLonLat(p.centroPos.x, p.centroPos.y).lat);
    const f = RC().franjas;
    return lat <= f.tropical.latitud_maxima ? 'tropical' : lat <= f.templado.latitud_maxima ? 'templado' : 'frio';
  });
  clima.estado = datos.provincias.map(() => 'despejado');
  for (let k = 0; k < 3; k++) actualizarDiaClima();
}

export function estacion(fecha = fechaLocal()) {
  const m = fecha.getUTCMonth();
  return m === 11 || m <= 1 ? 'verano' : m <= 4 ? 'otono' : m <= 7 ? 'invierno' : 'primavera';
}
export const NOMBRE_ESTACION = { verano: 'verano', otono: 'otoño', invierno: 'invierno', primavera: 'primavera' };

export function actualizarDiaClima() {
  const r = RC();
  const est = estacion();
  clima.estado = datos.provincias.map((p, i) => {
    const antes = clima.estado[i] ?? 'despejado';
    if (Math.random() < r.persistencia) return antes;
    const probs = r.probabilidades[franjas[i]]?.[est] ?? {};
    let x = Math.random();
    for (const [clave, pr] of Object.entries(probs)) {
      if (x < pr) return clave;
      x -= pr;
    }
    return 'despejado';
  });
}

export const climaEn = (i) => clima.estado[i] ?? 'despejado';
export const datosClima = (i) => RC().estados[climaEn(i)] ?? RC().estados.despejado;
export const factorMovimiento = (i) => datosClima(i).movimiento;
export const factorAtaque = (i) => datosClima(i).ataque;
export const factorAire = (i) => datosClima(i).aire;
export const franjaDe = (i) => RC().franjas[franjas[i]]?.nombre ?? '';

// Texto para la ficha: "Nieve: marchas −45 %, ataque −20 %, aviación −40 %".
export function textoClima(i) {
  const d = datosClima(i);
  if (climaEn(i) === 'despejado') return `${d.nombre} (${franjaDe(i).toLowerCase()}, ${NOMBRE_ESTACION[estacion()]})`;
  const pct = (v) => `−${Math.round((1 - v) * 100)} %`;
  const partes = [d.movimiento < 1 ? `marchas ${pct(d.movimiento)}` : null, d.ataque < 1 ? `ataque ${pct(d.ataque)}` : null, d.aire < 1 ? `aviación ${pct(d.aire)}` : null].filter(Boolean);
  return `${d.nombre}: ${partes.join(', ')}`;
}
