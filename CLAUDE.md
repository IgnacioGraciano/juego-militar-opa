# Notas para Claude

- Diseño completo: `docs/guion_de_diseno.pdf`. Seguir su "Orden de construcción" y la tabla
  "Alcance de la primera versión". El estado de cada paso está en `README.md`: actualizarlo.
- Ignacio no programa: prueba y reporta. Todo lo que ve el jugador va en español
  rioplatense; comentarios del código, claves de los .json y nombres de funciones y
  variables también en español.
- El juego es web: `index.html` + módulos ES en `src/`, sin paso de compilación ni
  dependencias. Dibujo en Canvas 2D; la interfaz es HTML encima del lienzo.
- `index.html` es un fragmento (sin `<!doctype>`, `<head>` ni `<body>`): así lo publica
  el Artifact de claude.ai, que agrega esa envoltura. `tools/servidor_local.py` hace lo
  mismo para probar en local.
- Antes de entregar, probarlo en Chromium con Playwright (está preinstalado): cargar,
  hacer clic en una provincia, zoom, correr el tiempo, y revisar errores de consola.
  `window.juego` expone el estado para las pruebas.
- Entrega: publicar con la herramienta Artifact (`index.html` + `files` con todo `src/`,
  `data/` y `assets/`) al mismo enlace de siempre, y pasarle el enlace a Ignacio.
- Datos separados del código: todo lo que sea contenido va en `data/*.json`, con un campo
  `"fuente"`. Lo generado (`data/mapa/*`, `assets/mapa/relieve.jpg`) sale de
  `tools/construir_mapa.py` + `tools/config_mapa.json`: no editarlo a mano.
- Coordenadas del mapa: Miller, `escala` unidades por grado (ver `src/geo.js`). Las
  provincias se identifican por índice (orden de `provincias.json`) en tiempo de
  ejecución y por `id` (código ISO 3166-2) en los archivos.
- Ejércitos: en el prototipo salen de la fórmula de `data/reglas/ejercito.json` con
  Correlates of War (`data/historico/poder_militar.json`). Decisión de Ignacio para el
  juego completo: usar los registros reales de cada país; sin registro de ese año,
  estimar con años anteriores; sin ningún dato, por tamaño y poder militar del país.
- Todo número de reglas (combate, movimiento, reclutamiento) va en `data/reglas/*.json`,
  no en el código.
- Módulos: `ejercito.js` (brigadas), `operaciones.js` (combate continuo, sin pausas entre fases),
  `suministro.js`, `aviacion.js`, `economia.js`; interfaz en `interfaz.js` (ficha, tropas, plan,
  batallas), `panel_pais.js` (barra y panel de país: Resumen con árbol, Diplomacia, Economía,
  Suministro), `panel_ejercito.js` (pestaña Ejército: fuerzas, producir y comprar, diseño),
  `panel_aereo.js` (paquetes de ataque), `noticias.js` (diario que pausa y avisos breves),
  `dom.js` (ayudas, globos), `simbolos.js` (pictogramas de unidades, mismo dibujo en Canvas y SVG).
- Mensajes: `mensaje(texto, tono, pais, importancia)`. Sin importancia no se muestra; `'aviso'`
  es un renglón breve; un objeto `{titular, seccion, bajada}` sale como noticia del diario y pausa.
  Solo lo que amerite pausar va al diario.
- Pasos 8 a 12: `disenador.js`, `marina.js`, `diplomacia.js` (relaciones, acuerdos, árbol
  nacional, decisiones, eventos, paz), `ia.js`, `partida.js` (guardar y cargar). Paneles:
  `panel_marina.js` (flota y diálogos), `panel_arbol.js` (árbol en pantalla completa),
  `iconos.js` (íconos del árbol y las decisiones). Estado nuevo que haya que guardar tiene que
  sumarse en `partida.js`.
- Árbol nacional vs. decisiones (decisión de Ignacio): el árbol (`data/arboles/<PAIS>.json`) es
  uno por país para todas las épocas, con `hecho_antes_de` para lo que ya viene hecho; se hace
  una cosa a la vez y tarda días. Las decisiones (`data/decisiones/<escenario>.json`) son de lo
  que pasa en ese momento y se toman al instante.
- Cuerpos: `formarCuerpo`, `pasarACuerpo`, `disolverCuerpo` y zona de defensa (`c.zona`, se
  reparte sola cada día) en `ejercito.js`. Las marchas van solo por territorio propio.
  `barra_ejercito.js`: barra de cuerpos abajo del mapa.
- Territorios: `datos.provincias` son territorios (las provincias grandes partidas por el
  generador, `subdivision` en `tools/config_mapa.json`). Cada uno tiene `provincia` (id de la
  provincia madre) y `provincia_nombre`; `datos.territoriosDe` y `datos.madres` agrupan.
  `datos.indiceProvincia` también acepta el id de la provincia madre (da su primer territorio).
- Dibujo: la base del mapa (relieve, colores, bordes, nombres) se guarda en un lienzo aparte y
  solo se rehace si cambia la cámara o `mapa.claveBase()` (sube `mapa.version` al cambiar un
  dueño). Lo que cambia con el tiempo va en `mapa.dibujarEncima` o en `unidades.js`.
- Para jugar sin internet: `python3 tools/empaquetar.py` arma `build/sudamerica1978.html`.
- Órdenes: `ordenes.js` (barra de órdenes al elegir tropas; el panel `#tropas` solo con
  "Detalles"). Atajos en `ATAJOS` de `principal.js` (WASD mueve el mapa: no usarlas).
  Las órdenes a mano llaman `sacarDeZona` (la zona de defensa es temporal). Zona de ataque de
  un cuerpo: `c.ataque`, la maneja `actualizarOfensivas` en `operaciones.js`.
- Clima: `clima.js` + `data/reglas/clima.json` (se guarda en `partida.js`). Siempre de día:
  no hay sombra de noche ni penalidad nocturna en el combate (sí en los paquetes aéreos, que
  eligen horario).
- Sonido: `sonido.js` (Web Audio, todo generado; arranca con el primer clic). Volúmenes en
  localStorage.
- Árbol: la ubicación de cada cosa se calcula sola (`disponer` en `panel_arbol.js`); `desde`
  bloquea hasta esa fecha. Modelos de avión/tanque con `desde` no aparecen antes de ese año.
