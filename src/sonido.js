// Sonido y música, generados en el momento con Web Audio (no hay archivos de audio).
//   Efectos: clic, orden, ataque, artillería, alarma de guerra, imprenta del diario,
//   aviones, victoria y derrota.
//   Música: acordes lentos en re menor con una melodía suelta; en guerra se oscurece y
//   entra un redoblante de marcha. Volúmenes guardados en el navegador.
// El navegador solo deja sonar después de que el jugador toca algo: se arranca en el
// primer clic o tecla.

let ctx = null;
let maestro = null;
let busMusica = null;
let busEfectos = null;
let ruido = null; // un segundo de ruido blanco para golpes y redoblantes
const prefs = { musica: 0.45, efectos: 0.7, silencio: false };
const musica = { modo: 'paz', siguiente: 0, compas: 0, temporizador: null };

try { Object.assign(prefs, JSON.parse(localStorage.getItem('sonido') ?? '{}')); } catch { /* sin almacenamiento */ }

function guardar() {
  try { localStorage.setItem('sonido', JSON.stringify(prefs)); } catch { /* nada */ }
}

export const preferencias = () => ({ ...prefs });

export function iniciarSonido() {
  const arrancar = () => {
    if (!ctx) crear();
    if (ctx.state === 'suspended') ctx.resume();
  };
  window.addEventListener('pointerdown', arrancar, { capture: true });
  window.addEventListener('keydown', arrancar, { capture: true });
}

function crear() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  maestro = ctx.createGain();
  maestro.connect(ctx.destination);
  busMusica = ctx.createGain();
  busEfectos = ctx.createGain();
  busMusica.connect(maestro);
  busEfectos.connect(maestro);
  aplicarVolumenes();
  ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  musica.siguiente = ctx.currentTime + 0.3;
  musica.temporizador = setInterval(programarMusica, 250);
}

function aplicarVolumenes() {
  if (!ctx) return;
  const t = ctx.currentTime;
  maestro.gain.setTargetAtTime(prefs.silencio ? 0 : 1, t, 0.05);
  busMusica.gain.setTargetAtTime(prefs.musica * 0.5, t, 0.2);
  busEfectos.gain.setTargetAtTime(prefs.efectos, t, 0.05);
}

export function fijarVolumen(cual, valor) {
  prefs[cual] = valor;
  guardar();
  aplicarVolumenes();
}

export function alternarSilencio() {
  prefs.silencio = !prefs.silencio;
  guardar();
  aplicarVolumenes();
  return prefs.silencio;
}

// ------------------------------------------------------------------ piezas

function tono(frec, t0, dur, { tipo = 'sine', vol = 0.2, ataque = 0.01, filtro = null, destino = busEfectos, desliz = null, pan = 0 } = {}) {
  const o = ctx.createOscillator();
  o.type = tipo;
  o.frequency.setValueAtTime(frec, t0);
  if (desliz) o.frequency.exponentialRampToValueAtTime(desliz, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let nodo = o;
  if (filtro) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filtro;
    o.connect(f);
    nodo = f;
  }
  nodo.connect(g);
  conPaneo(g, pan, destino);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function golpe(t0, dur, { vol = 0.4, filtro = 800, tipo = 'lowpass', pan = 0, destino = busEfectos } = {}) {
  const s = ctx.createBufferSource();
  s.buffer = ruido;
  const f = ctx.createBiquadFilter();
  f.type = tipo;
  f.frequency.value = filtro;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f);
  f.connect(g);
  conPaneo(g, pan, destino);
  s.start(t0, Math.random() * 0.5);
  s.stop(t0 + dur + 0.05);
}

function conPaneo(nodo, pan, destino) {
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    nodo.connect(p);
    p.connect(destino);
  } else nodo.connect(destino);
}

const listo = () => ctx && ctx.state === 'running' && !prefs.silencio;
const ahora = () => ctx.currentTime + 0.01;

// ------------------------------------------------------------------ efectos

export const efectos = {
  clic() {
    if (!listo()) return;
    tono(1200, ahora(), 0.05, { vol: 0.05, tipo: 'triangle' });
  },
  orden() {
    if (!listo()) return;
    const t = ahora();
    tono(660, t, 0.09, { vol: 0.08, tipo: 'square', filtro: 2200 });
    tono(990, t + 0.09, 0.12, { vol: 0.07, tipo: 'square', filtro: 2200 });
  },
  ataque() {
    if (!listo()) return;
    const t = ahora();
    golpe(t, 0.5, { vol: 0.5, filtro: 160 });
    tono(110, t, 0.45, { vol: 0.25, tipo: 'sawtooth', filtro: 700 });
    tono(165, t + 0.12, 0.5, { vol: 0.18, tipo: 'sawtooth', filtro: 900 });
  },
  artilleria(lejos = 1) {
    if (!listo()) return;
    const t = ahora();
    const pan = Math.random() * 1.6 - 0.8;
    golpe(t, 1.4, { vol: 0.35 * lejos, filtro: 220, pan });
    tono(55, t, 0.9, { vol: 0.25 * lejos, tipo: 'sine', desliz: 35, pan });
  },
  guerra() {
    if (!listo()) return;
    const t = ahora();
    for (let k = 0; k < 3; k++) tono(420, t + k * 0.9, 0.85, { vol: 0.12, tipo: 'sawtooth', filtro: 1600, desliz: 880, ataque: 0.2 });
    golpe(t, 1.2, { vol: 0.5, filtro: 140 });
  },
  noticia() {
    if (!listo()) return;
    const t = ahora();
    for (let k = 0; k < 6; k++) golpe(t + k * 0.07, 0.04, { vol: 0.18, filtro: 3000, tipo: 'bandpass' });
    tono(1568, t + 0.5, 1.2, { vol: 0.08, tipo: 'sine' });
    tono(2093, t + 0.5, 0.9, { vol: 0.04, tipo: 'sine' });
  },
  avion() {
    if (!listo()) return;
    const t = ahora();
    const s = ctx.createBufferSource();
    s.buffer = ruido;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(2400, t + 1.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    s.connect(f);
    f.connect(g);
    g.connect(busEfectos);
    s.start(t);
    s.stop(t + 2.3);
  },
  victoria() {
    if (!listo()) return;
    const t = ahora();
    [293.66, 369.99, 440, 587.33].forEach((f, k) => tono(f, t + k * 0.13, 0.6, { vol: 0.12, tipo: 'sawtooth', filtro: 1800 }));
  },
  derrota() {
    if (!listo()) return;
    const t = ahora();
    [440, 349.23, 293.66].forEach((f, k) => tono(f, t + k * 0.22, 0.7, { vol: 0.1, tipo: 'triangle', filtro: 1200 }));
  },
};

// ------------------------------------------------------------------ música

// Re menor. Cada acorde dura un compás de 4 tiempos.
const PROGRESIONES = {
  paz: [[146.83, 174.61, 220], [116.54, 146.83, 174.61], [174.61, 220, 261.63], [130.81, 164.81, 196]],
  guerra: [[146.83, 174.61, 220], [98, 116.54, 146.83], [110, 138.59, 164.81], [146.83, 174.61, 220]],
};
const ESCALA = [293.66, 349.23, 392, 440, 523.25, 587.33]; // pentatónica de re menor

export function modoMusica(modo) {
  musica.modo = modo;
}

function programarMusica() {
  if (!ctx || ctx.state !== 'running') return;
  const guerra = musica.modo === 'guerra';
  const negra = guerra ? 0.6 : 0.95; // segundos por tiempo
  while (musica.siguiente < ctx.currentTime + 1.2) {
    const t = musica.siguiente;
    const acorde = PROGRESIONES[musica.modo][musica.compas % 4];
    const largo = negra * 4;
    // Colchón de acordes
    for (const f of acorde) {
      tono(f, t, largo * 1.05, { vol: 0.05, tipo: 'triangle', ataque: largo * 0.3, filtro: guerra ? 700 : 900, destino: busMusica });
      tono(f * 1.003, t, largo * 1.05, { vol: 0.03, tipo: 'sine', ataque: largo * 0.4, destino: busMusica });
    }
    tono(acorde[0] / 2, t, largo, { vol: 0.06, tipo: 'sine', ataque: 0.3, destino: busMusica });
    // Melodía suelta
    for (let k = 0; k < 4; k++) {
      if (Math.random() < (guerra ? 0.35 : 0.45)) {
        const nota = ESCALA[Math.floor(Math.random() * ESCALA.length)];
        tono(nota, t + k * negra, negra * 1.6, { vol: 0.035, tipo: 'sine', ataque: 0.02, destino: busMusica });
      }
    }
    // En guerra: redoblante de marcha y timbal en el primer tiempo
    if (guerra) {
      golpe(t, 0.5, { vol: 0.16, filtro: 110, destino: busMusica });
      const patron = [0, 2, 2.5, 3, 3.25, 3.5];
      for (const p of patron) golpe(t + p * negra, 0.09, { vol: 0.05, filtro: 1800, tipo: 'highpass', destino: busMusica });
    }
    musica.siguiente += largo;
    musica.compas++;
  }
}

// Para las pruebas: estado del audio ('running' si está sonando).
export const estadoAudio = () => ctx?.state ?? 'sin iniciar';
