// Cola de prioridad (montículo binario) para los caminos más cortos (Dijkstra).
// Guarda pares (prioridad, valor) y saca siempre el de menor prioridad.

export class ColaMinima {
  constructor() {
    this.p = [];
    this.v = [];
  }

  get vacia() {
    return this.p.length === 0;
  }

  poner(prioridad, valor) {
    const p = this.p;
    const v = this.v;
    let i = p.length;
    p.push(prioridad);
    v.push(valor);
    while (i > 0) {
      const padre = (i - 1) >> 1;
      if (p[padre] <= prioridad) break;
      p[i] = p[padre];
      v[i] = v[padre];
      i = padre;
    }
    p[i] = prioridad;
    v[i] = valor;
  }

  // Devuelve [prioridad, valor] del mínimo y lo saca.
  sacar() {
    const p = this.p;
    const v = this.v;
    const top = [p[0], v[0]];
    const ultP = p.pop();
    const ultV = v.pop();
    const n = p.length;
    if (n) {
      let i = 0;
      for (;;) {
        let h = 2 * i + 1;
        if (h >= n) break;
        if (h + 1 < n && p[h + 1] < p[h]) h++;
        if (p[h] >= ultP) break;
        p[i] = p[h];
        v[i] = v[h];
        i = h;
      }
      p[i] = ultP;
      v[i] = ultV;
    }
    return top;
  }
}
