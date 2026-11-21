// Íconos para el árbol nacional y las decisiones (grilla de 24 x 24). Los que tienen
// 'trazo' se dibujan con línea; el resto, rellenos. También sirven los pictogramas de
// unidades (infanteria, montana, mecanizada, blindada, avion, barco).

import { PICTOGRAMAS } from './simbolos.js';

const ICONOS = {
  estrella: { d: 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z' },
  libro: { d: 'M2.5 4.5h7a2.5 2.5 0 0 1 2.5 2.5v13a2.5 2.5 0 0 0-2.5-2.5h-7zM21.5 4.5h-7A2.5 2.5 0 0 0 12 7v13a2.5 2.5 0 0 1 2.5-2.5h7z' },
  engranaje: { d: 'M10 2h4l.6 2.6 2.3 1 2.3-1.4 2.8 2.8-1.4 2.3 1 2.3L22 10v4l-2.6.6-1 2.3 1.4 2.3-2.8 2.8-2.3-1.4-2.3 1L14 22h-4l-.6-2.6-2.3-1-2.3 1.4-2.8-2.8 1.4-2.3-1-2.3L2 14v-4l2.6-.6 1-2.3-1.4-2.3 2.8-2.8 2.3 1.4 2.3-1zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', parImpar: true },
  fabrica: { d: 'M2 21V10l6 3.5V10l6 3.5V4h3v4h1V4h3v17z' },
  ancla: { d: 'M12 2.5a2.5 2.5 0 0 1 1 4.8V9h3.5v2H13v8.9c2.5-.4 4.5-2.4 4.9-4.9H16l3-4 3 4h-2.1c-.5 4.1-3.9 7-7.9 7s-7.4-2.9-7.9-7H2l3-4 3 4H6.1c.4 2.5 2.4 4.5 4.9 4.9V11H7.5V9H11V7.3a2.5 2.5 0 0 1 1-4.8zM12 4a1 1 0 1 0 0 2 1 1 0 0 0 0-2z', parImpar: true },
  atomo: { trazo: true, d: 'M12 10.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM12 3c-2 0-3.5 4-3.5 9s1.5 9 3.5 9 3.5-4 3.5-9-1.5-9-3.5-9zM4.2 7.5c-1 1.7 1.7 5 6 7.5s8.6 3.2 9.6 1.5-1.7-5-6-7.5-8.6-3.2-9.6-1.5zM4.2 16.5c1 1.7 5.3 1 9.6-1.5s7-5.8 6-7.5-5.3-1-9.6 1.5-7 5.8-6 7.5z' },
  globo: { trazo: true, d: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zM2.5 12h19M12 2.5c3.2 3 3.2 16 0 19M12 2.5c-3.2 3-3.2 16 0 19M4 7h16M4 17h16' },
  apreton: { d: 'M1.5 9.5l4-3.5 4 1.5 2.5-1 2.5 1 4-1.5 4 3.5-4.5 5.5-1.6-1-3 3.2-1.6-1-1.2 1.2-1.8-1.6-1.2 1.2-1.9-1.8-1.2 1.1-1.9-1.9z' },
  bandera: { d: 'M4 2h2v20H4zM7 3c3-1.6 5.5 1.4 9 0 1.3-.5 2.6-.6 4-.3v9.6c-1.4-.3-2.7-.2-4 .3-3.5 1.4-6-1.6-9 0z' },
  dinero: { trazo: true, d: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zM15 8.5c-.5-1-1.6-1.5-3-1.5-1.8 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.2 2.2-3 2.2-1.5 0-2.6-.6-3.1-1.6M12 5.5v13' },
  acero: { d: 'M3 4h18v3.5h-7.3v9H21V20H3v-3.5h7.3v-9H3z' },
  tren: { d: 'M6 2h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3l2 3.5h-2.5l-2-3.5h-7l-2 3.5H4L6 18a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zM6 5v5h12V5zM7.5 12.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM16.5 12.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z', parImpar: true },
  isla: { d: 'M1.5 19c3-1.2 5.5-1.2 8.5 0s5.5 1.2 8.5 0c1.5-.6 2.6-.6 4 0v2c-1.4-.6-2.5-.6-4 0-3 1.2-5.5 1.2-8.5 0s-5.5-1.2-8.5 0zM5 17c.7-3.4 3.6-5.5 7.5-5.5S19.3 13.6 20 17zM11.7 4.5c1.7-1.5 4.6-1.4 6.3.3-2.1-.4-3.6.1-4.6 1.2 2.4-.5 4.4.5 5.3 2.3-2.1-1-4.2-1-5.6 0l-.3 3.2h-1.6l.4-3.5c-1.7-.6-3.7-.2-5.1 1.1.7-2 2.7-3.2 4.9-3.1-.5-.8-1.5-1.3-2.8-1.3 1-.6 2.3-.7 3.1-.2z' },
  hielo: { d: 'M1.5 20.5L8.5 8l3 5 2.2-3.5L22.5 20.5zM8.5 8l1.6 2.9-1.6-.9-1.5.9z' },
  granos: { d: 'M11 22V10h2v12zM12 1.8c1.6 1.6 1.6 3.7 0 5.3-1.6-1.6-1.6-3.7 0-5.3zM7.7 5.7c2.2.2 3.6 1.7 3.8 3.8-2.1-.2-3.6-1.7-3.8-3.8zM16.3 5.7c-.2 2.1-1.7 3.6-3.8 3.8.2-2.1 1.7-3.6 3.8-3.8zM7.7 10.4c2.2.2 3.6 1.7 3.8 3.8-2.1-.2-3.6-1.7-3.8-3.8zM16.3 10.4c-.2 2.1-1.7 3.6-3.8 3.8.2-2.1 1.7-3.6 3.8-3.8z' },
  escuela: { d: 'M12 3L1 9l11 6 9-4.9V17h2V9zM5 13.2V17c2 2 4.5 3 7 3s5-1 7-3v-3.8l-7 3.8z' },
  misil: { d: 'M12 1l3 5v11l2.5 3v3L14 21h-4l-3.5 2v-3L9 17V6z' },
  submarino: { d: 'M1.5 14c0-2.2 3.4-3.5 10.5-3.5s10.5 1.3 10.5 3.5-3.4 3.5-10.5 3.5S1.5 16.2 1.5 14zM9 7h4.5v3.5H9zM11 3.5h1v3.5h-1z' },
  portaaviones: { d: 'M1 12.5h22l-3.2 5.5H4.2zM15 7h3v5.5h-3zM2.5 11h12v1.5h-12z' },
  paloma: { d: 'M21.5 4c-3 .3-5.3 1.9-6.8 4.3L12 6.5C9 4.6 5.3 4.8 3 7.2c2.8-.3 5.2.6 7 2.3L8 12.5c-2.4.2-4.3 1.3-5.5 3 2.2-.6 4.2-.4 6 .5L7 20l2 1 3.2-4.3c3.6.4 6.5-1.6 7.6-5l2.7-1-2.4-1.5c.4-1.8.9-3.5 1.4-5.2z' },
};

const NS = 'http://www.w3.org/2000/svg';

export function svgIcono(clave, titulo = '') {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'icono');
  svg.setAttribute('aria-hidden', titulo ? 'false' : 'true');
  if (titulo) {
    const t = document.createElementNS(NS, 'title');
    t.textContent = titulo;
    svg.append(t);
  }
  const p = document.createElementNS(NS, 'path');
  if (PICTOGRAMAS[clave] && !ICONOS[clave]) {
    svg.setAttribute('viewBox', '0 -3.5 24 24');
    p.setAttribute('d', PICTOGRAMAS[clave]);
  } else {
    const i = ICONOS[clave] ?? ICONOS.estrella;
    svg.setAttribute('viewBox', '0 0 24 24');
    p.setAttribute('d', i.d);
    if (i.trazo) svg.classList.add('trazo');
    if (i.parImpar) p.setAttribute('fill-rule', 'evenodd');
  }
  svg.append(p);
  return svg;
}
