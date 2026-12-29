---
name: layerling-cansat
description: Diseña en el editor de layerling abierto piezas imprimibles para un CanSat (desafío ESERO/ESA) y carcasas de electrónica, con las reglas del concurso, holguras de impresión FDM y explicación para el alumnado. Úsala cuando pidan una lata CanSat, su tapa o cierre (rosca, clic, bayoneta, tornillos), bandejas internas, anclaje de paracaídas, un anillo de prueba del cierre o una caja para una placa.
---

# CanSat y carcasas en layerling

Tú propones y manejas las herramientas; la geometría la calcula layerling. Lee también la skill `layerling-mcp-skill` para el manejo general (ejes, ids, capturas). Aquí están las reglas del CanSat y lo ya comprobado en este editor.

Responde en el idioma de quien pregunta. No escribas JSON con el diseño: constrúyelo con las herramientas `layerling_*`, así queda editable y en el historial.

## Antes de construir

1. `layerling_list_editors` y `layerling_list_objects`: comprueba el proyecto y no toques lo que ya había.
2. `layerling_printer_play` sin argumentos: si hay una holgura medida, úsala. Si es `null`, usa los valores de abajo y ofrece la pieza de prueba (`makeFitTest: true`).
3. Si falta un dato, elige un valor seguro y dilo. Pregunta solo si cambia el diseño entero (por ejemplo, qué placa va dentro).

## Reglas del concurso (Bases 2026/2027, apartado 4)

La fuente en el código es `apps/web/src/lib/cansat/cansatRules.ts`; si no coincide con esto, vale el código.

| Requisito | Valor |
|---|---|
| Envolvente | Ø 66 mm × 115 mm, **con las tapas puestas** |
| Salientes | Antenas y paracaídas plegado: hasta 45 mm por arriba o por abajo. Nunca por los lados |
| Masa total | 300 a 350 g, con el sistema de recuperación |
| Unión con el paracaídas | Aguantar al menos 50 N |
| Descenso | 8 a 12 m/s recomendado |
| Vuelo | 120 s como máximo recomendado (170 s con aterrizaje controlado) |
| Lanzamiento | Soportar 20 g |
| Batería | 4 horas encendido y pilas accesibles. **LiPo no permitidas**, ni materiales inflamables |
| Interruptor | General, accesible sin desmontar; la radio se puede encender y apagar |

Si algo se pasa, avisa con claridad y propón el arreglo, pero no te niegues a construirlo. Di siempre dos medidas: la exterior y la interior útil.

## Valores de partida para FDM (boquilla de 0,4 mm)

- Pared: 2 mm; nunca menos de 1,6 mm en piezas estructurales.
- Holgura de tapas y encajes, **por lado**: 0,2 mm (la de la herramienta) si la impresora va fina; 0,25 a 0,40 mm si no se conoce. Más en PETG y ABS que en PLA.
- Taladro vertical para tornillo pasante: diámetro nominal + 0,4 mm (M3 → 3,4 mm).
- Agujero horizontal: usa `kind: "teardrop"`, que se imprime sin soportes.
- Voladizos de hasta 45°. Los agujeros de una lata perforada son puentes cortos: `check_print` los marca y suelen salir bien.
- Son puntos de partida, no garantías. Lo que decide es la prueba impresa.

## Elegir el cierre

Todos salen de `layerling_make_lid`. No dibujes roscas ni pestañas a mano.

| Cierre | Ajustes | Cuándo | Cuidado |
|---|---|---|---|
| Rosca | `type: "screwIn"`, `threadPitch: 3`, `threadTurns: 2` | Firme y sencillo. Buena opción por defecto | Al girar retuerce los cables: que no estén sujetos a la tapa |
| Bayoneta | `type: "bayonet"`, `bayonetLugs: 3` | Cierra rápido y con poco giro | **La tapa va por fuera**: lata de Ø 59 mm como máximo. En una de 64 mm la tapa mide 70,8 mm y no cumple |
| Clic | `type: "plug"`, `clickBumps: true` | Rápido en el campo | Son salientes redondos, no pestañas flexibles. No lo uses solo si la tapa lleva el paracaídas |
| Tornillos | `type: "plug"`, `cornerScrews: true`, `cornerScrewSize: "M3"`, `thickness: 3` | La opción más segura para la tapa del paracaídas | Los cuatro postes quitan sitio dentro; pesa más. `insert` necesita insertos en caliente |
| A presión | `type: "plug"` | Maquetas y pruebas en tierra | No para volar |

No uses `type: "screw"` ni `"cap"` en una lata de 64 mm: van por fuera, como la bayoneta.

## Receta de la lata

Medidas que caben: lata de Ø 64 mm y 111 mm de alto, más una tapa de 4 mm: 115 mm montada.

1. **Cuerpo.**
   - Lisa: `create_shape` con `kind: "cylinder"` y luego `hollow_object` con `thickness: 2` y `openings: "top"`.
   - Perforada: `create_shape` con `kind: "vase"`, `width`, `depth`, `height` y
     `settings: { vase: { purpose: "vase", profile: "zylinder", body: "hohl", innerShape: "folgt", wall: 2, bottom: 2, diameter: 64, height: 111, effect: "keine", lidMode: "keiner", printView: "nein", rimEdge: "gerade", cutout: "waben", cutoutSize: 8, cutoutWeb: 3, cutoutFrom: 15, cutoutTo: 80 } }`.
     `cutout`: `kreise` (círculos), `waben` (hexágonos), `voronoi` o `rauten` (rombos). Deja sin perforar la zona de la rosca: por eso acaba en el 80 %.
   - Con tapa también por abajo: un tubo abierto por los dos extremos (`openings: "top-bottom"`).
2. **Tapa.** `make_lid` con `ids: [cuerpo]`, `thickness: 4`, `centreOnPlate: false` y el cierre elegido. Con la mayoría de cierres el cuerpo cambia de id: usa el de `body` en la respuesta. La tapa aparece al lado, boca arriba, ya orientada para imprimir.
3. **Paso de las cuerdas del paracaídas.** Cuatro agujeros de Ø 4 mm a 20 mm del centro **en la tapa**, repetidos con `array_objects` en círculo. Su `centerY` es la `z` de la tapa con el signo cambiado. Agrúpalos con la tapa. Las cuerdas se anudan por dentro sobre una arandela grande: así tira de toda la tapa y no de una argolla impresa. Los 50 N hay que comprobarlos colgando 5,1 kg de la pieza real; el diseño por sí solo no lo demuestra.
4. **Interruptor y carga.** Pregunta dónde van. Deja una ventana en la zona lisa o en la base, para no abrir la lata en el campo.

## Interior: bandejas y varillas

- Interior útil = exterior − 2 × pared − 0,6 mm de juego. Con Ø 64 y pared de 2, bandejas de Ø 59,4 mm. Si la tapa rosca por dentro, la bandeja tiene que pasar además por la boca de la rosca: resta 2 mm más y compruébalo en la sección.
- Chasis: bandejas de 2 mm unidas por dos o tres varillas M3 (agujeros de 3,4 mm) y un paso de cables. Así la electrónica se monta fuera y entra de una pieza.
- Placas a tamaño real con `create_sbc_board` (`pico`, `picoW`, `arduinoNano`, `esp32DevKitV1`, `xiaoEsp32c6` y otras). Son una referencia: ocúltalas o bórralas antes de exportar.
- Baterías y lastre abajo y centrados, para que baje estable.

## Primero, el anillo de prueba

Antes de imprimir una lata entera, ofrece probar el cierre: un tubo de 12 mm de alto con el mismo diámetro exterior y la misma pared (`openings: "top-bottom"`) y su tapa con los mismos ajustes. Llámalos «Prueba cierre». Si aprieta o baila, cambia `gap` en pasos de 0,05 a 0,1 mm y repite; después usa ese valor en la lata.

La pestaña CanSat tiene botones para esto mismo («Anillo de prueba del cierre» y «Pasos de cuerda del paracaídas»): menciónalos si la persona prefiere hacerlo a mano.

## Comprobar siempre

- `check_print`, `estimate_print` y `check_clearance` con los `ids` de **todas** las piezas. Sin `ids` miran solo lo seleccionado, que tras crear una tapa es solo la tapa.
- Encaje: gira la tapa con `rotationX: 180`, ponla sobre la lata (`elevation` = alto total montado − alto de la tapa) y mira `check_clearance` y la sección (`set_section_view` con `axis: "z"`). La lista `overlaps` debe estar vacía; que el borde toque es normal. Después devuelve la tapa a su sitio.
- Altura y diámetro del conjunto montado frente a 115 y 66 mm.
- Masa: la estimación es solo del plástico. Suma electrónica, batería y paracaídas, y di cuánto lastre falta para 300 g.
- Una captura (`capture_image`, `face: "front-right-top"`) antes de darlo por terminado.

## Exportar

Un archivo por pieza: cuerpo, tapa y prueba de cierre, con nombres claros. Orientación: la lata de pie y la tapa con la cara exterior sobre la cama. Pregunta antes de sobrescribir un archivo.

## Cómo contarlo

Breve y para alumnado:

1. Qué has hecho, con medidas exteriores e interiores en mm.
2. Qué has supuesto.
3. Hasta tres avisos, sacados de las comprobaciones y no de tu opinión.
4. Una frase de aprendizaje: por qué funciona ese encaje o esa forma.
5. El siguiente paso, normalmente imprimir el anillo de prueba.
