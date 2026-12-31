# Cadence: análisis y plan de migración a React

## Contexto

Cadence es un lector rápido RSVP: muestra una palabra a la vez, con una letra de foco en rojo. Hoy es un único `index.html` de 415 líneas (CSS, HTML y JS minimizado a mano), subido por la web de GitHub y publicado con Pages en https://lockhartstudios.github.io/cadence/. El `<meta name="claude:search">` sugiere que nació como artifact de Claude.

La idea y varias soluciones son buenas, pero el código es difícil de mantener y le falta lo básico para usarse como app en el celular. Se quiere migrar a React + Tailwind como web app compartida por enlace e instalable desde Chrome, sin tiendas. El rediseño visual queda para otra iteración.

Las reglas de trabajo están en `CLAUDE.md`. Las referencias `L123` apuntan a `legacy/index.html` (el original del commit `5780897`).

## Análisis de la app actual

**Conservar:** letra de foco (`show`, L292), ritmo con pausas por puntuación (`delay`, L305), reloj sin deriva (`tick`, L311), limpieza de notas y citas (`isNote`/`noCites`, L97-107), parser EPUB 2/3 (`epub`, L211), PDF con índice (`pdf`, L259), resaltados (`setHl`, L349), tiempo restante (`eta`, L130), tema oscuro y safe areas.

**Errores encontrados** (✓ = reproducido en Chrome con la app original). Todos corregidos en la versión nueva

| Prioridad | Problema | Dónde |
|---|---|---|
| Alta ✓ | Importar otro libro con el mismo nombre de archivo borra el anterior y le traspasa su progreso | `add`, L196-203 |
| Alta ✓ | Dos textos pegados con igual cantidad de palabras comparten id y se sobrescriben | `open`, L282 |
| Alta ✓ | Con un libro abierto, la barra espaciadora en el buscador inicia la lectura en vez de escribir | L401, falta excluir `INPUT` |
| Alta | No hay Wake Lock: la pantalla puede apagarse mientras se lee | no existe |
| Media ✓ | El mensaje de DRM nunca se muestra al importar; solo dice "Couldn't open" | `add`, L205 |
| Media | El PDF se procesa en el hilo principal y congela la interfaz | L91 |
| Media | Un `<span>` por palabra del capítulo, y se recorren todos al seleccionar o pintar | `render`, `paint`, L356 |
| Media | Mover el control de velocidad recalcula los tiempos de todo el libro | `eta`, L131 |
| Media | Claves genéricas (`font`, `pos`, `read`) en un origen compartido con otros sitios de lockhartstudios | todo `localStorage` |
| Baja | Abreviaturas solo en inglés (`Sr.`, `Sra.` pausan como fin de frase) | L307 |
| Baja ✓ | Al quitar citas como `[12]` queda la puntuación suelta como palabra (`survey ,`) | `noCites`, L102 |
| Baja ✓ | En diálogos en español, la raya inicial y la coma tras `—` quedan como palabras sueltas | `split`, L95 |
| Baja | Función `sentence` sin uso y CSS que se pisa a sí mismo | L321, L53-64 |

**Carencias para celular:** sin manifest ni service worker (no funciona offline y depende de CDNs y Google Fonts), el botón Atrás de Android no navega entre vistas, altura en `vh` en vez de `dvh`, no hay respaldo de datos. Tampoco hay tests, lint ni compilación.

## Decisiones

| Tema | Decisión |
|---|---|
| Stack | React 19, TypeScript, Vite, Tailwind 4, Zustand; Vitest y Playwright para tests |
| Node | 24 LTS fijado en `.nvmrc`. El 20.19.3 instalado no sirve para las versiones actuales de Vitest y pdfjs-dist |
| Guardado | Mixto y 100% local. `localStorage`: ajustes, progreso, recientes, resaltados, con prefijo `cadence:` y versión. IndexedDB: libros y portadas. Un libro de 120.000 palabras cortas ocupa ~1,1 MB como JSON y el límite de localStorage es ~5 MB |
| Id de libro | Hash del contenido. Los libros migrados conservan su id antiguo |
| Idioma | Inglés, con los textos en `src/strings.ts` |
| Navegación | Hash (`#/library`), compatible con Pages y con el botón Atrás |
| Despliegue | GitHub Actions en el mismo repo, `base: '/cadence/'`. **Conservar la URL es obligatorio**: los datos de los usuarios están atados al origen |
| Motor de lectura | Clase TypeScript fuera de React; solo el componente de la palabra se actualiza en cada tick |

**Estructura:** `src/core/` (tokenizer, timing, engine), `src/parsers/` (epub, pdf, txt), `src/storage/` (db, settings, migrateLegacy), `src/features/` (library, reader, highlights, settings), `src/components/`, `scripts/make-fixtures.ts`, `tests/`.

## Objetivo: iPhone

El uso principal es en **iPhone**: el enlace se comparte, se abre en Safari y se agrega a la pantalla de inicio. No pasa por la App Store. Android y Chrome deben seguir funcionando, pero ante un conflicto gana iPhone.

Límites de iOS que condicionan el diseño:
- No hay botón de instalar: solo se pueden mostrar instrucciones (Compartir → Agregar a inicio).
- Safari y la app de inicio guardan datos por separado. Hay que agregarla a inicio **antes** de importar libros.
- Safari puede borrar los datos de un sitio no instalado tras unos 7 días de uso sin visitarlo.
- Cadence no puede aparecer en "Abrir con" ni recibir archivos desde Compartir.

Para probar en un iPhone real, antes de publicar:
- [ ] Agregar a inicio: ícono, nombre, pantalla completa, notch y barra inferior
- [ ] Seleccionar texto con el dedo y resaltar, con el menú de iOS a la vista
- [ ] Agregar libros desde Archivos e iCloud
- [ ] Modo avión: abrir la app, leer y agregar un PDF
- [ ] La pantalla no se apaga leyendo
- [ ] Guardar y restaurar el respaldo
- [ ] Usuario actual con ícono antiguo: dónde quedan sus datos al publicar la versión nueva

## Fases

Cada casilla es aproximadamente un commit.

**Fase 0: plan**
- [x] Rama, `docs/PLAN.md`, `CLAUDE.md`, configuración sin coautoría

**Fase 1: base**
- [x] `.nvmrc`, Vite + React + TS; mover el HTML actual a `legacy/index.html` como referencia
- [x] Tailwind con los colores actuales como tokens (claro/oscuro)
- [x] ESLint, Vitest, Playwright con viewport móvil

**Fase 2: mocks**
- [x] Script que genera: EPUB 3 con `nav`, portada, cursivas y notas; EPUB 2 con NCX; EPUB en español; EPUB largo (~120.000 palabras); EPUB con marca de DRM; EPUB dañado; PDF con índice; TXT
- [x] Botón "Load sample book" visible solo en desarrollo

**Fase 3: núcleo sin interfaz**
- [x] Tokenizer y ritmo con tests
- [x] Parsers EPUB, PDF (con worker real) y TXT, con errores claros (DRM, vacío, dañado)
- [x] Test de paridad: mismas palabras y capítulos que `legacy/`, porque progreso y resaltados se guardan por índice de palabra
- [x] Motor de lectura: play, pausa, saltos, cambio de velocidad

**Fase 4: guardado**
- [x] IndexedDB y ajustes versionados, con aviso si falta espacio
- [x] Migración desde la base `reader` y las claves antiguas: copia, se puede repetir y no borra los originales
- [x] Exportar e importar respaldo (progreso, resaltados, ajustes)

**Fase 5: interfaz con paridad funcional**
- [x] Navegación y vistas Home, Library, Search
- [x] Importar archivos, carpeta (si el navegador lo permite) y texto pegado
- [x] Lector: palabra, controles, capítulos, progreso, pantalla completa
- [x] Texto del libro por bloques y elección de palabra inicial
- [x] Resaltados y ajustes
- [x] Correcciones de la tabla de errores, con test para las de prioridad alta

**Fase 6: web app para iPhone** (ver "Objetivo: iPhone")
- [x] Pruebas también en WebKit, el motor de Safari
- [x] Manifest, iconos y fuentes locales
- [x] Service worker: uso sin conexión, incluidos EPUB y PDF, y aviso de versión nueva
- [x] Pantalla encendida al leer, notch y zonas seguras, áreas táctiles de 44 px
- [x] Guía para agregar a inicio, respaldo por el menú Compartir y botón para compartir Cadence

**Fase 7: publicación**
- [x] Workflow: tests en cada subida y despliegue al entrar a `main`
- [x] El dueño del repo cambia Pages a "GitHub Actions" (requiere admin)
- [x] README
- [x] Prueba en un iPhone real, hecha por el dueño del repo
- [x] Merge a `main`, que publica la versión nueva

**Fase 8: rediseño visual** (rama `visual-redisign`)

Referencia: https://claude.ai/artifact/QCDWy2zxMQW5y89hKwTHbS. Estilo Noche, acento ámbar `#FFB340`, interfaz en inglés y español.
- [x] Rama y reglas
- [x] Clásicos de dominio público y script que los prepara
- [x] Idiomas y ajustes nuevos
- [x] Portadas ilustradas y generadas
- [x] Base visual, barra flotante y barra lateral en computador
- [x] Inicio, biblioteca, búsqueda, catálogo y ficha del libro
- [x] Lector silencioso, texto bajo la palabra, página completa y porcentaje al tocar
- [x] Apariencia y ajustes en hojas
- [x] Resaltados como tarjetas
- [x] Meta diaria
- [x] Computador: ancho completo, palabra grande y libro abierto en dos páginas
- [x] Flechas de capítulo, guías del visor, significado de los colores con filtro y vista de metas
- [x] Barra inferior fija, luz roja nocturna y edición de título, autor y portada
- [x] Prueba en un iPhone real y merge a `main` (lo decide el usuario)

**Después:** botón de instalar en Android, imágenes dentro del EPUB.

## Riesgos

- **Pérdida de datos al publicar:** se cubre con la misma URL, la migración no destructiva y su test.
- **iPhone:** ver "Objetivo: iPhone". Un usuario actual cuyo ícono abre Safari puede ver la biblioteca vacía al volver a agregarla como app; el respaldo recupera el progreso, no los libros.
- **Pruebas en el celular:** service worker, hash y Wake Lock exigen HTTPS o `localhost`. En Android, usar reenvío de puertos de Chrome; una IP local por HTTP no basta.

## Verificación

En cada fase, según lo que ya exista: `npm run lint`, `npm test`, `npm run build` y Playwright en viewport móvil: importar un mock, leer, pausar, recargar y conservar la posición; resaltar; repetir sin conexión. Para la migración, sembrar datos con `legacy/index.html` en el mismo origen y abrir la app nueva. Antes del merge, prueba manual en Android e iPhone.

## Bitácora

Anotar aquí, con fecha, avances, decisiones nuevas y desvíos del plan. Lo más reciente arriba.

### 2026-12-31: Fase 8

- **Cierre:** el usuario probó la rama en un iPhone real, confirmó que la barra inferior ya no se mueve y pidió fusionar y publicar.
- **Teclado del lector:** se escucha en `useLayoutEffect`, antes de pintar. Con `useEffect`, en equipos lentos (GitHub Actions con WebKit) se perdía una tecla pulsada apenas aparecía la palabra.
- **Cuarta ronda, tras probar el usuario en un iPhone real:** encontró todo bien salvo la barra inferior, que subía en la biblioteca con pocos libros.
  - **Barra:** en la app instalada, iOS achica la ventana si la página es más corta que la pantalla. `body` mide siempre un poco más que la pantalla. No se puede reproducir en Playwright: hay que confirmarlo en el iPhone.
  - **Luz roja nocturna** (ajuste `nightLight`, en Aa y en Ajustes): una capa roja con `multiply` sobre toda la app, repetida en cada hoja porque el navegador las dibuja por encima. Como solo queda el brillo para distinguir, la palabra se atenúa y la letra de foco va al máximo; al resaltar se muestran los nombres de los colores. Elegir un tema la apaga.
  - **Editar libro** (`EditSheet.tsx`): título, autor y portada, entre las ilustraciones de los clásicos, patrones o una imagen propia. `cover` conserva la original; lo elegido va en `design` y `photo`. Los nombres de `DESIGNS` quedan guardados en los libros: no cambiarlos. No se incluye en el respaldo, que no lleva libros.
- **Tercera ronda de cambios del usuario:** sin la barra costaba moverse por el libro.
  - **Capítulos:** flechas anterior y siguiente sobre la velocidad; al medio, "Chapter 2 of 17", que abre la lista con el tiempo de cada uno. Cambiar de capítulo no detiene la lectura. Con el teléfono acostado se ocultan por espacio; queda el título de arriba.
  - **Guías del visor**, como en la app original: líneas arriba y abajo, y marcas que apuntan a la letra de foco. Las marcas cuelgan de la celda de esa letra, porque Safari no ubica bien un elemento absoluto dentro de una columna de la cuadrícula. El alto depende del tamaño elegido, no de la palabra, para que no salten.
  - **Colores:** el ajuste `meanings` da un significado a cada color. Los colores mismos no cambian. Se ve al resaltar, en las tarjetas y en el filtro de Resaltados.
  - **Metas** (`#/goals`, al tocar la tarjeta de Inicio): día, semana, mes y libros al año. El ritmo se compara con los días ya pasados, sin contar hoy. Mientras no se elijan, semana y mes salen de la meta diaria.
  - **Libros terminados:** lista aparte en `cadence:finished`, para que eliminar o releer un libro no cambie el año. Cada libro cuenta una vez por año. Los terminados antes de existir la lista cuentan el último día que se abrieron. Va en el respaldo como campo opcional.
- **Segunda ronda de cambios del usuario:** en computador, usar todo el ancho; palabra mucho más grande; texto en dos páginas que se dan vuelta al terminarlas; sin barra para recorrer el capítulo (quedan solo los textos de avance); botón de leer verde claro (`--go`) para distinguirlo de "Add to library". No volver a poner esa barra.
- **Libro abierto** (`PagedText.tsx`, `src/core/spread.ts`): desde 900 × 560 px (variante `wide:` y `useWide.ts`, deben coincidir). Son dos columnas CSS; al dibujarlas se mide qué palabra ya no cabe y ahí empieza la vuelta siguiente. Flechas del teclado o de los bordes pasan páginas y **mueven la lectura** a la primera palabra. En pantallas menores el texto sigue bajando como antes.
- **Dar vuelta la hoja:** la hoja lleva copias sin `data-block`, para que nada se seleccione en ellas. Las caras se cambian a la mitad con `visibility`, porque Safari mostraba el reverso en espejo con `backface-visibility`. La lectura no se detiene. Con "reducir movimiento" las páginas cambian sin animación.
- El usuario votó las 12 ideas del artifact. Cambios pedidos: biblioteca con botón ••• visible, título, autor, avance y dos portadas por fila, sin colecciones; barra flotante **sin** mini reproductor; lector con un botón que muestra el texto bajo la palabra para subrayar mientras se lee; al tocar el visor aparece un momento el porcentaje del libro.
- **Clásicos dentro del sitio** (`public/catalog/`): Gutenberg no deja que otra web descargue sus libros (sin CORS) y Standard Ebooks pide verificación humana.
- *Metamorphosis* se cambió por *Jekyll & Hyde* porque su traducción al inglés tiene derechos, y *Martín Rivas* por *Marianela* porque no hay copia libre en Gutenberg.

- **Ficha antes de leer:** tocar un libro en la biblioteca abre su ficha; el botón "Continue" del inicio va directo al lector.
- **Texto bajo la palabra:** es el ajuste `follow`. Ahora parte apagado para lectores nuevos. Quien ya tenía ajustes guardados, o viene de la app original, conserva lo que tenía.
- **Atrás:** `watchDepth` anota la profundidad en `history.state` para que el botón nunca saque de la app.
- **Textos:** leer `strings` siempre al dibujar, nunca copiarlo en una constante de módulo, porque cambia con el idioma.
- **Portadas:** `src/features/covers/art.ts`. Las generadas dependen solo del título y no se guardan. Cambiar paletas o patrones cambia las portadas de todos.
- **Vidrio:** se imita con desenfoque. No animarlo.
- **Barra de estado** `black-translucent`: el reloj es blanco siempre, por eso el lector deja negra esa franja también en los temas claros.
- **Respaldo:** `days` es opcional y la versión sigue en 1. Uno antiguo no pisa los ajustes nuevos.
- **Clásicos:** `npm run catalog` los vuelve a generar. No están en la precarga del service worker (3,5 MB). Si cambia un EPUB hay que actualizar `words` en `src/catalog/books.ts`; el test avisa. Cambiar un archivo ya publicado cambia su id.
- **Por probar en iPhone real:** vidrio, selección con el dedo bajo la palabra, arrastrar las hojas para cerrarlas, mantener presionada una portada y compartir la tarjeta.

### 2026-12-30: Fase 7

- `.github/workflows/ci.yml`: lint, unitarios y e2e en los dos motores con cada subida. **Lo que entra a `main` se publica solo** si todo pasa.
- Pages ya figura en modo GitHub Actions (verificado con la API). Mientras no haya un despliegue nuevo, sigue publicada la versión original. Consecuencia: subir un `index.html` suelto a `main` ya no lo publica.
- La primera corrida en GitHub destapó que el texto del libro se abría detrás de la barra inferior en iPhone; ahora la página baja hasta él.
- El usuario descartó crear un fork para una versión de prueba.
- Para volver atrás tras publicar: revertir el merge en `main` no basta, porque la versión original no tiene workflow. Hay que publicar `legacy/index.html` o corregir hacia adelante. Los datos originales de los usuarios siguen intactos.
- **Prueba en iPhone:** la hizo el dueño del repo con un enlace temporal (`cloudflared` sobre la versión compilada) y encontró todo bien. No hay detalle punto por punto, así que la lista de "Objetivo: iPhone" queda como guía para próximas pruebas.
- **Pedido del dueño:** se quitaron el botón "Share Cadence" y el aviso de inicio sobre libros de Apple Books o Kindle. No volver a agregarlos sin consultarle. El motivo sigue apareciendo solo si alguien intenta abrir un libro bloqueado.
- **Siguiente paso:** rediseño visual.

### 2026-12-30: Fase 6

- **Cambio de prioridad:** el usuario aclaró que Cadence es para iPhone, abierta desde la pantalla de inicio. Ver "Objetivo: iPhone".
- Los e2e corren en dos motores: `iphone-safari` (WebKit, instalar con `npx playwright install webkit`) y `android-chrome`. WebKit de Playwright **no es** un iPhone: no cubre el menú de selección de iOS, el teclado ni la app instalada.
- **Sin conexión:** se guarda todo, incluido el lector de PDF (~2,7 MB sin comprimir), para que agregar un libro nunca dependa de internet. Fuentes incluidas: Literata, EB Garamond, Merriweather y Atkinson; las demás vienen con iOS.
- **Versión nueva:** se busca al volver a la app y se aplica solo si el lector toca "Update now". `update.spec.ts` lo prueba completo; no quitarla, porque un fallo ahí deja a los usuarios atrapados en una versión vieja.
- **Pantalla encendida:** Wake Lock solo mientras se lee. En apps de inicio con iOS anterior a 18.4 puede no funcionar; no se agregó el truco del video silencioso.
- **Respaldo:** en teléfono abre el menú Compartir ("Guardar en Archivos"), en computador se descarga.
- **Guía de instalación:** solo en iPhone o iPad, fuera de la app instalada y hasta tocar "Not now". Si ya hay libros, avisa que la app parte vacía.
- Safari ignora la altura de los `<select>`, así que la flecha se dibuja en `index.css`. Tampoco da foco a los botones al hacer clic: los atajos se escuchan en `document`.
- `vite-plugin-pwa` arrastra avisos moderados de `npm audit` (`glob`, `minimatch`). Solo se usan al compilar; las dependencias que llegan al usuario no tienen avisos.
- En tests, no usar puertos bloqueados por los navegadores, como el 4190.

### 2026-12-30: Fase 5

- **Texto del libro:** las palabras no son elementos separados. Cada párrafo se dibuja por tramos de igual aspecto y los toques o selecciones se traducen de caracteres a palabras (`src/core/blocks.ts`, `BookText.tsx`). Solo se redibuja el párrafo donde está la palabra actual.
- La selección se pinta con la CSS Custom Highlight API, sin tocar el texto; donde no existe queda la selección normal del navegador.
- **Rutas:** `#/`, `#/library`, `#/search`, `#/read/<id>`. Pausar mantiene la pantalla completa hasta tocar ✕, como en el original.
- **Cambios respecto al original:** la búsqueda ignora tildes; al importar se explica por qué falló cada archivo; el respaldo está en los ajustes del lector.
- Al restaurar un respaldo, un libro abierto pero sin avance no tapa el progreso guardado.
- Cuidado con `useEffect(() => scrollTo(...))`: Chrome reciente devuelve una promesa y React la toma como función de limpieza. Usar llaves.
- **Rendimiento:** con la CPU frenada 6 veces, a 900 palabras por minuto y con el texto visible, el lector mantiene el ritmo (hay test).
- **Por probar en teléfonos reales (Fase 7):** selección con el dedo, porque los tests usan mouse, y el selector de carpetas.

### 2026-12-30: Fase 4

- **Dónde queda cada cosa:** IndexedDB `cadence` (almacenes `books` y `meta`); `localStorage` con `cadence:settings` y una clave por libro, `cadence:book:<id>`, para que guardar sea barato y dos pestañas no se pisen.
- **Id:** SHA-256 del archivo. Además, `textHash` identifica el mismo texto aunque el archivo sea otra copia.
- **Migración** (`src/storage/migrateLegacy.ts`): solo lee la base `reader` y las claves antiguas. Recuerda lo ya copiado en `cadence:migration`: si un libro falla se reintenta al abrir, y uno eliminado no reaparece.
- **Volver a importar un libro migrado:** lo reemplaza y conserva el lugar exacto, comparando letras. Si el texto varía un poco (90 % de palabras en común o más), se ajusta en proporción. Con menos, se trata como otro libro aunque el archivo se llame igual.
- **Respaldo** (`src/storage/backup.ts`): JSON con ajustes, progreso y resaltados, sin los libros. El progreso de un libro ausente queda en espera hasta que se agregue. Al restaurar gana la posición más reciente y se suman los resaltados que no se crucen; los ajustes se reemplazan.
- El título de un texto pegado son sus primeras palabras, para distinguirlos.
- La migración duplica el espacio usado, porque no borra los originales. Decidir más adelante, con la versión nueva estable, si se ofrece liberarlo.
- Conectado en la Fase 5: llamar al iniciar a `migrateLegacy`, `protectStorage` y `watchOtherTabs`; mostrar los avisos de espacio y de guardado fallido (textos ya en `strings.ts`).

### 2026-12-30: Fase 3

- **Paridad:** `npm run golden` guarda en `tests/golden/legacy.json` lo que produce la app original (requiere Chrome e internet). Palabras, capítulos, bloques, estilos, letra de foco y pausas coinciden.
- **Diferencias a propósito con el original:** la puntuación suelta se une a su palabra (`survey,`, `—¿Sale`, `ella—,`); `Sr.`, `Sra.` y similares no pausan como fin de frase. Los tests comprueban que en esos libros solo cambia la agrupación, no el texto.
- **Consecuencia:** al reimportar un libro ya migrado, los índices pueden correrse un poco. En la Fase 4 hay que ajustar progreso y resaltados en proporción, como hacía el original.
- Mejoras del lector de archivos: detecta el formato por contenido, TXT en Windows-1252 y UTF-16, DRM según `encryption.xml` (sin confundirlo con fuentes protegidas), PDF con contraseña y etiquetas `<title/>` que antes podían tragarse un capítulo.
- Errores como `ImportError` con código; los textos están en `strings.ts`.
- `pdfjs-dist` se usa en su variante `legacy` por compatibilidad con teléfonos de algunos años. Su worker pesa ~1,3 MB, así que EPUB y PDF se descargan solo al usarlos. En la Fase 6, decidir si se guardan para uso offline.
- El PDF y las portadas se prueban en Chrome con una página aparte (`tests/e2e/harness`), porque necesitan un navegador real.
- El motor (`src/core/engine.ts`) se detiene al final de cada capítulo, igual que el original.

### 2026-12-30: Fase 2

- Mocks en `tests/fixtures/`, generados con `npm run fixtures` desde `scripts/make-fixtures.ts`. Se suben al repo (~230 KB, texto propio o inventado) y un test avisa si quedan desactualizados.
- Validados abriéndolos en la app original con Chrome. Resultados de referencia para la paridad (palabras / capítulos): `epub3-rich` 158 / 3, `epub2-ncx` 57 / 3, `spanish` 67 / 2, `long` 121109 / 40, `outline.pdf` 56 / 3, `plain.txt` 44 / 0. `drm` y `damaged` se rechazan.
- Panel "Load sample book" en `src/dev/`, solo con `npm run dev`. Lee el archivo y muestra título, palabras y capítulos; en la Fase 5 se conecta a la importación.
- Para ver los mocks ya funcionando: `npm run dev`, abrir `/cadence/legacy/index.html` y agregar los archivos de `tests/fixtures/`.
- Corregir la separación de palabras (puntuación suelta) cambia los índices. Los libros migrados guardan sus propias palabras y no se ven afectados; solo importa al volver a importar un libro.

### 2026-12-30: Fase 1

- Node 24 se instaló con nvm sin cambiar la versión por defecto del usuario (20). En cada terminal: `nvm use`.
- TypeScript queda en 6.0 y no en 7: `typescript-eslint` 8.79 exige `<6.1`.
- `legacy/index.html` es solo referencia: no se edita ni se incluye en la compilación. Los iconos pasaron a `public/`.
- Colores como tokens en `src/index.css`, con los valores del original. `--red` pasó a llamarse `accent` (era morado, no rojo) y el rojo de la letra de foco es `focus`. El tema sigue al sistema y `data-theme` en `<html>` lo fuerza, igual que antes.
- Las fuentes web se agregan en la Fase 6 como archivos locales; mientras tanto se ve Georgia si Literata no está instalada.
- Comandos: `npm run dev`, `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build`. Lint, unitarios y e2e son independientes y se pueden correr en paralelo.
- Playwright usa el Google Chrome instalado (viewport Pixel 7) para no descargar navegadores, y prueba la versión compilada en `/cadence/`.

### 2026-12-30: Fase 0

- Análisis de la app y plan aprobados.
- El usuario eligió: guardado mixto (IndexedDB + localStorage), TypeScript, interfaz en inglés con textos centralizados y despliegue con GitHub Actions en el mismo repo.
- La cuenta de trabajo tiene escritura pero no admin: el cambio de Pages depende del dueño (`lockhartstudios`).
