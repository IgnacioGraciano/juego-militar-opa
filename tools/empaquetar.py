#!/usr/bin/env python3
"""
Arma un solo archivo HTML con todo el juego adentro (código, datos e imagen del mapa),
para jugar sin internet ni servidor: se abre con doble clic en cualquier navegador.

El código se junta con esbuild (se baja solo con npx la primera vez). Los .json de data/
quedan guardados dentro del HTML y un reemplazo de fetch() los entrega como si vinieran
de archivos. La imagen del relieve va como data: URL.

Uso: python3 tools/empaquetar.py   ->  build/sudamerica1978.html
"""
import base64
import json
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "tools"))
from servidor_local import ENVOLTURA  # noqa: E402

SALIDA = RAIZ / "build" / "sudamerica1978.html"
ESBUILD = "esbuild@0.24.0"


def juntar_codigo():
    r = subprocess.run(
        ["npx", "--yes", ESBUILD, "src/principal.js", "--bundle", "--format=esm", "--minify", "--log-level=warning"],
        cwd=RAIZ, capture_output=True, text=True,
    )
    if r.returncode != 0:
        sys.exit(f"esbuild falló:\n{r.stderr}")
    return r.stdout


def juntar_datos():
    imagenes = {}
    for img in (RAIZ / "assets").rglob("*.jpg"):
        ruta = img.relative_to(RAIZ).as_posix()
        imagenes[ruta] = "data:image/jpeg;base64," + base64.b64encode(img.read_bytes()).decode()
    archivos = {}
    for js in sorted((RAIZ / "data").rglob("*.json")):
        texto = js.read_text(encoding="utf-8")
        for ruta, url in imagenes.items():
            texto = texto.replace(f'"{ruta}"', f'"{url}"')
        archivos[js.relative_to(RAIZ).as_posix()] = texto
    return archivos


# Reemplazo de fetch: los datos del juego salen de lo guardado en la página.
PRELUDIO = """
const archivos = __ARCHIVOS__;
const fetchOriginal = window.fetch.bind(window);
window.fetch = (url, ...resto) => {
  const ruta = String(url).replace(/^\\.?\\//, '').split('?')[0];
  if (ruta in archivos) return Promise.resolve(new Response(archivos[ruta], { headers: { 'Content-Type': 'application/json' } }));
  return fetchOriginal(url, ...resto);
};
"""


def main():
    codigo = juntar_codigo()
    datos = json.dumps(juntar_datos(), ensure_ascii=False)
    preludio = PRELUDIO.replace("__ARCHIVOS__", datos)
    script = (preludio + "\n" + codigo).replace("</script", "<\\/script")
    pagina = (RAIZ / "index.html").read_text(encoding="utf-8")
    etiqueta = '<script type="module" src="src/principal.js"></script>'
    if etiqueta not in pagina:
        sys.exit("No encontré el <script> de principal.js en index.html")
    pagina = pagina.replace(etiqueta, f'<script type="module">\n{script}\n</script>')
    SALIDA.parent.mkdir(exist_ok=True)
    SALIDA.write_text(ENVOLTURA.replace("{}", pagina), encoding="utf-8")
    print(f"Listo: {SALIDA.relative_to(RAIZ)} ({SALIDA.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
