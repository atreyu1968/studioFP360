# AulaFP360 Studio · 0.4.0-rc.4 (candidata en validación)

Motor didáctico común de Administración y Gestión: elaboración, selección, distribución y evaluación de recursos digitales. Proyecto autónomo, sin dependencia de CoordinaFP ni servidor. La IA es opcional: prompts en HTML y conexión API mediante el puente de escritorio. La integración con CoordinaFP se reserva para una fase posterior.

## Novedades 0.4.0-rc.4

- Motor AED: ponderación de campos, fórmulas declarativas, maquetación documental interactiva y ejercicios con corrección mixta automática y rúbrica.
- Expedientes comerciales con documentos relacionados, liquidación IGIC y ciclo contable; previsualización independiente y protección frente a referencias rotas.
- Asistente de generación: controles de cantidades, fases y cobertura curricular, revisión de soluciones automáticas y rechazo de enunciados duplicados.
- Intercambio ZIP: reasignación de expedientes a la programación de destino, conservación de soluciones y documentos, comprobación de integridad y reimportación sin duplicados en el caso probado.
- Supervisión: copias inicial y final, pantalla completa, registro de interrupciones y recuperación mediante PIN sin diálogo modal de error.
- SCORM 1.2: pruebas con API LMS simulada de recuperación del progreso, envío de nota automática y entrega con rúbrica pendiente sin comunicar una nota definitiva.
- Windows x64: compilación Electron, persistencia, protección de credenciales mediante safeStorage, instalación NSIS y arranque del portable. Las compilaciones previas de esta rama (identificadas todavía como RC3) superaron las auditorías indicadas abajo.
- Migración: prueba con compilación auténtica de RC3, conservación del banco, documentos, programación, instrumentos y evidencias; recálculo de la calificación original.
- Evidencias previas: [136 pruebas y migración RC3](https://github.com/atreyu1968/studioFP360/actions/runs/46988242280), [distribución Windows](https://github.com/atreyu1968/studioFP360/actions/runs/46987959909).

**Estado:** candidata, no versión estable. La numeración RC4 requiere su propia compilación y auditoría. Pendientes: verificación de actualización sobre una instalación anterior de Windows, prueba de CAMPUS real, prueba de proveedores IA reales y comprobaciones de aceptación por docentes. Los ejecutables experimentales no disponen de firma de código de producción verificada. Realizar una copia de seguridad antes de actualizar y utilizar datos ficticios en las pruebas. El modo supervisado offline es disuasorio: no impide completamente el acceso a la IA ni a las soluciones.

## Novedades 0.4.0-rc.1

- Generación curricular de bancos con cantidades exactas, edición y sustitución de actividades, revisión previa y control de duplicados.
- Simulación empresarial intermodular con documentación, contabilidad en céntimos, diario, mayores, balances, regularización y cierre; conversión en expedientes guiados o evaluables.
- Gestión de plazos, entregas pendientes, incidencias, recuperación y expediente justificativo de evaluación.
- Corrección por lotes de respuestas abiertas mediante propuestas de IA revisables.
- Interfaz compacta para portátiles Full HD de 13 pulgadas: menú contraíble, controles accesibles, calculadora flotante y tablas contables adaptadas. Pruebas a 1920×1080, 1536×864, 1280×720 y 1097×617.
- GitHub Actions compila, ejecuta las pruebas Node y Chromium, conserva evidencias y permite preparar distribuciones candidatas tras superar la validación.
- Consulta [seguridad y privacidad](docs/SEGURIDAD_PRIVACIDAD.md). No se declara una versión estable: quedan comprobaciones de supervisión real, distribución, contenidos de demostración y aceptación en equipos de destino.

## Novedades 0.3.2

- **Configuración permanente**: nombre y correo profesional, proveedor/modelo/endpoint IA, límite de respuesta y PIN de supervisión de 6 a 12 dígitos. Los ajustes se conservan aparte del proyecto. En HTML, el perfil se guarda localmente y la IA funciona por prompts; en escritorio, la clave se cifra mediante Electron safeStorage cuando está disponible un almacén seguro. No se exportan la clave ni el PIN original. El HTML de alumnado supervisado contiene solo el verificador PBKDF2 del PIN vigente al exportarlo; no es una protección infalible.
- **Catálogo ADG**: 72 fichas por ciclo, 414 entradas de RA/competencias y 2.833 CE, procedentes de la revisión de CoordinaFP del 31/10/2026. Fuente y texto precargados, filtro orientativo de formatos y validación docente. Se distinguen competencias específicas y fichas pendientes de completar; no se inventan currículos. No supone una nueva comprobación normativa exhaustiva.
- **Evaluación**: ponderación por CE únicos, distribuyendo los repetidos, o media de unidades; evidencias acumulativas por CE y equivalencias expresamente justificadas entre RA, sin arrastre automático de aprobados.
- **Respuesta abierta**: rúbrica ponderada por indicadores, corrección manual o propuesta de IA revisable, resultado provisional hasta confirmación docente. Un CE por actividad.
- **Intercambio docente ZIP**: recurso con JSON, ficha PDF y documentos; unidad o módulo con programación, banco e instrumentos ordinarios; no se incluyen expedientes, informes ni credenciales. Revisar los datos presentes en textos y documentos. Licencia CC BY-SA 4.0 propuesta, sujeta a conformidad de autoría y condiciones editoriales; no certificación automática.
- **Modo supervisado HTML**: barra fija, pantalla completa, registro de interrupciones, bloqueo por PIN y descarga de copias inicial, periódica y final; calculadora flotante opcional. Se comprueba la solicitud de descarga, no la conservación efectiva del archivo. Las soluciones siguen siendo accesibles en un HTML autónomo: no sustituye la supervisión presencial.

## Novedades 0.3.1

- **Superación de cada RA configurable por programación**: permitir compensar CE suspensos cuando la media ponderada alcanza la nota mínima, o exigir todos sus CE superados. Las nuevas programaciones parten del modo estricto; las anteriores conservan la compensación de 0.3 salvo modificación expresa. El ajuste se guarda en la programación, también si se cambia desde Evaluación.
- Se conserva siempre la media numérica. En modo estricto, un RA completo con un CE suspenso aparece en rojo y no superado incluso si su media es 5 o superior. Las evidencias incompletas permanecen provisionales; no se contabilizan como ceros. El detalle identifica cada CE suspenso y cada CE sin evidencia completa. Los RA superados por compensación se distinguen expresamente.
- La recuperación recalcula el estado a partir de las notas vigentes de cada alumno. La opción de exigir todos los RA para superar el módulo sigue siendo independiente. La tabla y la exportación CSV incorporan la nota, el estado y los CE pendientes de cada RA (CSV sin colores, con estados explícitos).

## Novedades 0.3

- **Programación docente por módulo, grupo y curso**: catálogo completo de RA y CE (registro y confirmación docente de fuente y versión), unidades de una o varias RA, temporalización, matriz de cobertura y pesos. No se presupone que una UD coincida con un RA. Desde 0.3.2 se incluye el catálogo revisado de CoordinaFP, con fuentes y confirmación docente. Los ejemplos técnicos siguen siendo ficticios.
- **Cobertura de cada instrumento**: todos los CE previstos deben figurar en fases evaluables. Se reservan actividades por CE en selecciones aleatorias; si no cabe la cobertura, se impide exportar. Los CE adicionales son evidencias válidas. Las versiones archivadas se conservan.
- **Evaluación individual**: listado opcional de alumnos, identificador estable, calificaciones por CE y RA, ámbito UD / periodo / módulo. Diferencia ausencia de evidencia, nota provisional, CE superado y RA completo. Se puede configurar exigir todos los RA superados y un porcentaje mínimo de CE aprobados.
- **Recuperación a la carta**: desde la ficha de cada alumno, elige CE pendientes o no superados, configura máximo >5 y ≤10, por tope o escala, y política de mejor nota o sustitución. La recuperación no es obligatoria y no suma una ponderación ordinaria. Conserva notas originales y evidencias. Prueba final completa para un alumno o todo el grupo: exige la totalidad del catálogo. La ausencia de una entrega de recuperación no penaliza la nota anterior. Los informes solo se aplican al destinatario, grupo y curso previstos; en offline esto es control de coherencia, no autenticación.
- **Asistente IA**: prompt estructurado por tipo, RA, CE, dificultad y contexto; importar respuesta JSON, detectar duplicados, comprobar esquema y corrección declarada, revisión individual previa. No inventa currículo ni publica automáticamente. API OpenAI, compatible HTTPS u Ollama local mediante Electron. La versión 0.3.2 guarda la clave exclusivamente en el almacén seguro del escritorio; se solicita consentimiento antes de transmitir el prompt. La corrección pedagógica de lo generado debe revisarla el profesor.
- **Escritorio**: estructura Electron, almacenamiento local en archivo de usuario con copia anterior, IPC restringida, configuración de paquetes NSIS, DMG, AppImage y DEB. Aún no se han generado ni ensayado instaladores ni ejecutado el contenedor Electron. Consulta `docs/ESCRITORIO.md`.

## Inicio rápido

1. Abre `index.html` con Chrome o Edge actualizado. No requiere instalar software ni conexión. Es el entorno **del profesorado**, no debe distribuirse al alumnado junto con bancos que contengan soluciones.
2. En Inicio, pulsa **Cargar ejemplos de prueba**. Hay 28 actividades ficticias, cinco documentos y dos expedientes. Son ejemplos técnicos, no un banco curricular validado.
3. En **Programación docente**, registra primero el currículo completo del módulo y crea la programación del grupo. Distribuye todos los CE entre las UD (pueden repetirse o combinar RA), fija horas y periodo. Registra el alumnado con identificadores internos.

   En Banco de actividades, crea una actividad o importa un JSON individual, varios archivos o un banco. En Estándar y ayuda puedes descargar plantillas por tipo. Cada actividad debe disponer de solución verificable y asociación RA/CE.
4. En Documentos, incorpora facturas, extractos, plantillas DOCX/XLSX, imágenes, PDF, CSV o TXT. Los documentos se referencian por ID y se incluyen en el instrumento. No introduzcas documentos con datos reales de terceros.
5. Desde cada unidad de Programación docente, crea un portafolio o prueba, o genera actividades con el asistente de IA. En Constructor, configura un portafolio (entrenamiento, práctica guiada, parte evaluable) o una prueba objetiva independiente. Elige módulo, fases, actividades, orden, intentos, puntuación, duración de examen, ayudas y pesos. Los expedientes se incorporan completos y en orden. Los identificadores de actividad no se repiten entre fases.
6. En Exportación, genera HTML autónomo o ZIP SCORM 1.2. Descarga también la **configuración JSON del instrumento** y conserva el proyecto docente. Los formatos del mismo instrumento, sin cambios, comparten identificador. Editar el instrumento genera una edición nueva.
7. El alumnado abre solo el HTML exportado, o la actividad SCORM del Campus. Introduce nombre, identificador estable asignado por el docente (no DNI) y grupo. Resuelve los ejercicios, conserva copias de progreso y, al finalizar, entrega el **Informe para Studio (JSON)**. Puede imprimir/guardar el informe legible en PDF y descargar CSV.
8. En Evaluación e informes, importa el JSON original del instrumento si todavía no está registrado; importa los informes del alumnado de uno en uno o en lote. Selecciona la programación, el ámbito (UD, periodo o módulo) y los instrumentos ordinarios. Configura ponderaciones (p. ej. 60/40), pesos de CE, criterio de superación y criterios esperados. Revisa las evidencias y descarga el CSV de calificaciones. Los resultados incompletos se identifican como provisionales.
9. Si procede, abre la ficha del alumno y pulsa **Recuperar CE pendientes**. Selecciona los criterios y genera el instrumento individual; impide su exportación si falta alguno. Para una prueba final de todo el currículo, usa **Prueba final completa**. Importa los informes y revisa el detalle de la nota original y la vigente.
10. Guarda una copia JSON de todo el proyecto docente, incluidos instrumentos, banco, documentación e informes. El almacenamiento del navegador puede estar limitado o ser borrado. Utiliza un dispositivo y carpeta protegidos y no subas copias con datos de alumnado a GitHub.

## Funcionalidades

36 tipos seleccionables (incluida la respuesta abierta con rúbrica): preguntas, cálculo, selección, ordenación, clasificación, matrices, asientos y libros contables, conciliación, tesorería, viabilidad, caja, inventarios, valoración de existencias, impuestos, nómina, Seguridad Social, financiación, balances, cuentas anuales, presupuestos, CRM, documentación y entregas DOCX/XLSX. Varios tipos profesionales comparten un motor de campos y tablas verificables; no constituyen una réplica completa de un ERP, Excel o Word. Consulta `docs/FORMATO_ACTIVIDADES.md`.

- Corrección determinista, tolerancias numéricas, soluciones alternativas de asientos, retroalimentación, puntuación parcial configurable y recálculo docente.
- Expedientes secuenciales con documentos compartidos. Cada paso tiene una solución propia: no hay todavía propagación de las respuestas previas ni generación algebraica de variantes.
- XLSX: lectura de valores almacenados y fórmulas concretas. DOCX: texto de párrafos y presencia de frases. No ejecuta macros, no recalcula hojas ni valida diseño visual. No admite el XLS binario antiguo. Los archivos originales se entregan por separado y el informe contiene evidencias extraídas y huella SHA-256 cuando el navegador la permite.
- Exportación HTML autocontenida y SCORM 1.2 con manifiesto, progreso, calificación y finalización. El LMS tiene un límite de 4096 caracteres en suspend_data; para instrumentos grandes se necesita la copia de progreso local. La compatibilidad con el Campus real debe probarse.
- Evaluación local: recalcula desde las respuestas y la edición registrada, detecta incoherencias y duplicados. No autentica criptográficamente al estudiante ni impide manipular un HTML autónomo, que contiene las soluciones. Utilizar supervisión y verificar entregas originales para evaluaciones de alto impacto.
- No se almacenan datos en servicios externos; la publicación web no debe incorporar bancos privados, informes o copias del proyecto. El archivo publicado solo contiene el motor y ejemplos ficticios.

## Demostración exportada

`examples/portfolio.html`, `examples/scorm.zip` y `examples/instrument.json` son un mismo instrumento de prueba. Si se utiliza esta edición de ejemplo, importa primero `examples/instrument.json` a Studio para que pueda reconocer su informe. El banco completo se encuentra en `examples/banco-demo.json`. Todos los códigos RA/CE demo son marcadores ficticios.

## Código y compilación

- `src/studio.template.html`: editor/constructor/evaluación docente.
- `src/runtime.html`: motor de ejecución del alumnado.
- `src/demo.json`: banco de demostración.
- `build.py`: genera `index.html` autocontenido, con comprobación sintáctica si Node está instalado.
- `tests/`: ensayos reproducibles en Chromium mediante Playwright. Ejecutar primero `test_roundtrip.py` y después `test_professional.py`. Instalar Python Playwright y Chromium previamente; se puede seleccionar Chromium con `CHROMIUM_PATH`. Se generan resultados exclusivamente ficticios en `tests/output/`, excluidos de Git.

```bash
python build.py
python tests/test_roundtrip.py
python tests/test_professional.py
python tests/test_programming_recovery.py
node --test desktop/bridge.test.cjs
```

La versión HTML no necesita Python ni Node para utilizarse; solo se emplean para construirla y probarla. Para la aplicación de escritorio consulta `docs/ESCRITORIO.md`.

## Repositorio y seguridad

Repositorio: https://github.com/atreyu1968/studioFP360. La aplicación ejecutable en navegador se distribuye como `index.html`; las fuentes y los ensayos permiten reproducirla. No publiques proyectos o informes personales, bancos privados, credenciales ni datos del alumnado. No utilices push --force para actualizar el repositorio.

Consulta `docs/VALIDACION.md` para el alcance real de los ensayos y las limitaciones. Versión de pruebas, no producción certificada.


### Bandeja de corrección y lotes de IA (rama de desarrollo)

En **Evaluación e informes → Bandeja de correcciones por rúbrica**, filtra por módulo, grupo o alumno y pulsa **Preparar lote IA**. Esta opción requiere la aplicación de escritorio y el proveedor configurado en Configuración. El HTML docente permite seguir corrigiendo manualmente.

- Se pueden seleccionar hasta 20 respuestas pendientes por ejecución. Se envía una petición por respuesta, secuencialmente. Verifica antes los textos y la autorización del proveedor: aunque no se envían los nombres ni identificadores como campos, el texto libre puede contener datos personales.
- El contador muestra peticiones realizadas, propuestas y errores, así como tokens de entrada/salida cuando el proveedor devuelve ambos datos. No calcula euros ni garantiza un coste máximo.
- El botón de detención interrumpe nuevos envíos después de la petición en curso; un error del proveedor también detiene el lote. El reintento es manual.
- Revisa cada propuesta, ajusta niveles u observaciones si procede y guarda. La nota permanece pendiente hasta ese guardado. El historial conserva proveedor y modelo cuando la propuesta procede de un lote. No se modifican los informes originales.
- Las propuestas sin guardar permanecen únicamente durante la sesión. Crear otro lote puede descartarlas, previa confirmación. Las correcciones guardadas se conservan en el espacio de trabajo.

Validación: la prueba de integración `python tests/test_settings_rubrics.py` utiliza una API simulada; la prueba del puente de escritorio `npm run test:desktop` comprueba la lectura de metadatos de consumo. No se requiere contratar una API para estas pruebas.


### Control de entregas y cierres de evaluación

En Programación docente → Reglas de evaluación del grupo → Política de entregas, configura si se admiten entregas tardías, si se autoriza el cero por no entrega y si se admiten evidencias alternativas verificadas. Por defecto no se asigna cero y se exige revisar recepciones fuera de plazo.

En Evaluación e informes → Control de entregas, selecciona una programación, registra el alumnado y selecciona sus instrumentos ordinarios. Establece fechas de apertura y cierre, revisa incidencias y registra extensiones individuales, ausencias justificadas, autorizaciones o rechazos de recepción tardía. El registro usa la fecha de importación en Studio, no una fecha de envío externa; las entregas antiguas sin fecha registrada no se penalizan retrospectivamente. Cada decisión incluye docente, fecha y motivo.

El cero únicamente computa con política habilitada, plazo vencido y confirmación docente expresa, sin ausencia justificada activa. No se contabiliza como evidencia real. La evidencia alternativa exige un informe ordinario verificado del mismo alumno, grupo y programación que cubra todos los CE del instrumento; se conservan los pesos y se documenta su origen. Las recuperaciones y equivalencias curriculares existentes pueden resolver una falta de entrega. Una entrega ordinaria válida aceptada prevalece sobre la resolución sustitutiva.

Los cierres se guardan como instantáneas históricas del ámbito seleccionado, con incidencias, reglas, resultados y trazabilidad. Exigen alumnado registrado y ausencia de calificaciones provisionales e incidencias sin resolver. No bloquean futuras modificaciones ni sustituyen un acta oficial. El historial y el registro pueden exportarse en JSON para custodia segura; no se incluyen en los ZIP de materiales docentes compartidos.

Prueba unitaria: `node --test tests/test_delivery.cjs`. Queda pendiente la validación completa de interfaz en Chromium y la exportación de informes justificativos en PDF.


### Informes justificativos y expedientes de evaluación

En Evaluación e informes, selecciona el módulo, grupo e instrumentos y el alcance (unidad, periodo o módulo). En el detalle de cada alumno puedes descargar un resumen PDF, un informe detallado PDF o su expediente ZIP. También se ofrece el resumen PDF y el ZIP del grupo. En el registro de entregas puedes descargar el PDF del instrumento; en el historial de cierres, un PDF de la instantánea histórica.

El informe detallado recoge calificación vigente y estado provisional/completo, RA, CE, unidades, ponderaciones, incidencias de entrega, recuperaciones, equivalencias, enunciados, respuestas evaluables, soluciones de referencia e historial de correcciones. El expediente ZIP contiene un índice, PDF por alumno, instantánea de cálculo JSON, informes originales, historial de rúbricas y configuraciones archivadas deduplicadas. Las evidencias alternativas vinculadas se incluyen cuando pertenecen al mismo alumno, grupo y programación, aunque su instrumento esté fuera del ámbito seleccionado.

Los documentos se generan localmente. Contienen datos personales y soluciones: deben custodiarse en los sistemas autorizados del centro; no son actas oficiales, no van cifrados y no se incorporan a los paquetes educativos compartidos. No se exportan los ajustes de API ni el espacio de trabajo completo; se eliminan campos reservados de configuración y se rechazan determinados campos de credenciales detectados. No debe introducirse información sensible o credenciales en las respuestas o textos libres. Los PDF emplean fuente WinAnsi y representan los caracteres no compatibles mediante su código Unicode; los JSON mantienen los originales. Límite del ZIP: 100 MiB o 5000 archivos; para expedientes grandes, exporta por alumno o unidad.

El PDF histórico se basa en los datos conservados en el cierre, no en las notas actuales. El cierre histórico no conserva por sí mismo una copia íntegra de todas las respuestas originales: archiva el expediente ZIP en el momento del cierre si necesitas conservarlas.

Prueba unitaria: `node --test tests/test_evaluation_audit.cjs`. La prueba de navegador `python tests/test_settings_rubrics.py` incluye la descarga PDF/ZIP y comprueba la integridad del ZIP, el informe original y la calificación resultante.


### Entorno contable y documentación profesional

El HTML/SCORM de actividades contables incorpora el formato de Técnica Contable: asiento con código y denominación, líneas ampliables, Debe/Haber y cuadratura; catálogo didáctico buscable de 142 cuentas PGC-PYMES, incluyendo 4727/4777 para IGIC; Diario, Mayor, balance de comprobación y resultado didáctico. Las vistas se alimentan de las respuestas del alumno del supuesto actual, sin copiar soluciones. Para actividades evaluables de cálculo de Mayor/balance se restringen las vistas de cálculo automático para no revelar respuestas. No equivale al PGC íntegro ni a un generador completo de cuentas anuales. El motor de corrección de los ejercicios preexistentes conserva su formato.

En Documentos de trabajo → Generar documento contable, el docente puede generar PDF, archivarlo y vincularlo a una actividad existente. Se reutiliza el generador de facturas y justificantes de ContaFP360 Studio; las plantillas auxiliares de pedido, albarán, recibo, cheque, pagaré y extracto individual son simplificadas. La importación de supuestos docentes `contafp360.supuesto.v1` genera los documentos compatibles, sin importar soluciones ni credenciales. Vincúlalos a las actividades correspondientes desde el editor. Revisa los conceptos y datos antes de exportar: deben ser ficticios. El visor PDF del alumno es flotante y desplazable.

La demostración nueva incluye factura y justificante de transferencia en PDF. Los proyectos previamente guardados conservan sus propios documentos y actividades; regenera los instrumentos si deseas utilizar el nuevo formato. Las nuevas actividades de IA reciben instrucciones de cuentas e IGIC del formato TEB. El generador documental no crea automáticamente los asientos ni un expediente íntegro de operaciones enlazadas; estos deben definirse y revisarse por el docente.

Pruebas: `node --test tests/test_accounting_workspace.cjs tests/test_accounting_documents.cjs`. Queda pendiente ejecutar en Chromium el recorrido de navegador, incluyendo visor PDF y recuperación de progreso.


### Entorno contable de Técnica Contable (TEB)

Los instrumentos HTML y SCORM incorporan el formato del simulador de Técnica Contable: Libro Diario con cuenta, denominación, Debe, Haber, líneas ampliables y totales; catálogo didáctico de 142 cuentas consultable por código y denominación; Mayor con movimientos y saldo acumulado; balance de comprobación con sumas y saldos; resultado provisional y progreso por RA/CE. Se utilizan tres dígitos como referencia y las subcuentas didácticas canarias 4727 (IGIC soportado) y 4777 (IGIC repercutido). No es un catálogo normativo exhaustivo. El código de cuenta debe ajustarse al supuesto docente.

Los libros se calculan a partir de las respuestas del alumnado, no de la solución prevista. Se incluyen asientos registrados que cuadren matemáticamente, aunque contengan errores conceptuales. En ejercicios encadenados se conservan los movimientos previos del mismo expediente y fase. Los ejercicios independientes no mezclan sus datos. En fase evaluable, el Mayor, el balance o el resultado calculado se ocultan cuando constituyen el objetivo directo de la actividad. El resultado didáctico no sustituye un cierre contable ni las cuentas anuales oficiales.

En el banco docente, los asientos disponen de editor de líneas y alternativas de solución con totales y catálogo de cuentas. Para actividades nuevas de Mayor, balance de comprobación y cuentas anuales se propone la hoja profesional, usando etiquetas «Cuenta o partida | Columna»: Mayor (Debe, Haber, Saldo deudor, Saldo acreedor); balance (Sumas Debe, Sumas Haber, Saldo deudor, Saldo acreedor); cuentas anuales (Importe). Cada casilla sigue siendo un campo evaluable y se conserva su índice original incluso si se reorganiza visualmente. Las antiguas actividades con etiquetas convencionales conservan el formulario compatible; no se alteran instrumentos ya archivados.

Pruebas: `node --test tests/test_accounting_workspace.cjs tests/test_accounting_worksheets.cjs`. La prueba de navegador `python tests/test_roundtrip.py` incluye el catálogo, las líneas ampliables, el Mayor y el balance. Queda pendiente su ejecución integral en Chromium.


### Ciclo contable configurable (10–100 asientos)

En Expedientes vinculados → Generar ciclo contable, elige el modo básico original o el modo personalizado. En este último, fija un número total de asientos (incluidos apertura, ajustes, regularización y cierre), selecciona familias individualmente o mediante los preajustes básico, intermedio y avanzado. El formulario informa del mínimo necesario. Las hojas de balance de comprobación y estados contables se añaden al número de asientos; si el balance excede 100 campos, se divide en hojas de sumas y saldos.

Familias: descuentos en factura, devoluciones con rectificativa, anticipos a proveedores, efectos a cobrar y pagar, nómina, retención de profesionales, préstamo, periodificación de seguro, deterioro de crédito y adquisición de inmovilizado. Cada familia ocupa un número fijo de asientos relacionados y se genera una vez por supuesto. Los asientos restantes se completan mediante operaciones comerciales o de servicios de importes diferenciados. En el ciclo compacto pueden quedar pendientes el pago o cobro iniciales. La apertura se dimensiona para soportar las operaciones y se controla el signo del resultado solicitado.

El generador produce PDF ficticios de facturas, rectificativas y transferencias, y justificantes simplificados de nómina, factura profesional con retención y aplicación de anticipos. Estos documentos no son modelos fiscales o laborales oficiales. Las cuotas y retenciones son datos expresos del supuesto; no se calculan obligaciones fiscales reales. La periodificación y deterioro se registran en el cierre. El préstamo es a corto plazo y el inmovilizado nuevo no entra en funcionamiento hasta el mes siguiente. El plan de cuentas incorpora 4751 como subcuenta de retenciones.

Las actividades se almacenan como un expediente ordenado, con CE seleccionados por el profesor y opciones de revisión editorial y ZIP docente. No se crean automáticamente instrumentos de alumno. Los casos grandes pueden exceder el límite de suspend_data de SCORM 1.2: conserva las copias de progreso local. La prueba `node --test tests/test_accounting_cycle_custom.cjs` comprueba 4800 variantes con el validador real de actividades y los datos de documentos. El HTML se ha regenerado; queda pendiente la ejecución integral en Chromium, incluida la descarga real del ZIP y la visualización de los PDF nuevos.


### Generador de bancos para portafolios contables revisables

En Expedientes vinculados → Generar portafolio contable (también desde una unidad de la programación), fija el número de actividades de cada uno de los cinco bloques: entrenamiento, práctica guiada, asientos evaluables, caso integrador y prueba objetiva independiente. Cero excluye un bloque. Los bloques individuales admiten 0–100 actividades; los casos admiten cero o 12–103, siempre que la combinación de familias y hojas contables permita alcanzar la cantidad exacta. La cantidad cuenta actividades, no solo asientos. Se exige seleccionar criterios compatibles de la unidad y se permite añadir razonamiento libre en la prueba si se selecciona su CE.

El borrador docente se guarda en el espacio de trabajo sin incorporar actividades al banco. En la revisión se puede aprobar cada actividad o un bloque completo, modificar su redacción, sustituir un asiento individual por una variante determinista de otra operación/importe/dificultad, regenerar un bloque o ajustar la cantidad de un bloque individual conservando las actividades existentes. Los cambios requieren una petición o motivo y revocan la aprobación de las actividades afectadas. En casos encadenados, los cambios de datos exigen regenerar el conjunto para mantener la coherencia. Se comprueba que las soluciones y enunciados contextualizados no se repitan dentro del banco. El nivel de dificultad de los asientos individuales se refleja de momento en el importe y, en descuentos, el porcentaje.

La opción de revisión IA interpreta el encargo y prepara una propuesta de redacción o parámetros de una variante individual; no cambia ni aprueba automáticamente la actividad. El profesor debe comprobar que una redacción nueva conserva los hechos, importes, cuentas y documentos. Los cambios de datos se calculan localmente. Para API directa se usa la configuración permanente de escritorio, previa autorización de envío; en HTML se descarga el prompt y se pega la respuesta JSON. No se envían automáticamente datos del alumnado.

Una vez aprobados todos los borradores, se incorporan al banco con sus referencias de bloque, revisión y cambios, y se generan los documentos solicitados. El ZIP docente incluye JSON de actividades, índice de bloques, instrucciones, soluciones y documentos. La aprobación del borrador no sustituye las tres declaraciones editoriales: se pueden confirmar conjuntamente después de revisar los PDF. Los recursos se seleccionan posteriormente en el constructor; no se crea ni se distribuye automáticamente una aplicación de alumno.

Prueba: `node --test tests/test_accounting_portfolio.cjs` (120 bancos, 17.400 actividades, cantidades exactas, deduplicación, sustitución y regeneración). Pendiente la prueba integral en navegador, incluida la persistencia, las solicitudes IA y la generación/descarga de PDF y ZIP.


### Producción curricular general por RA y CE

Desde una unidad de la programación, selecciona **Planificar generación curricular**. También se puede abrir desde el Banco de actividades o el Asistente de actividades IA. Requiere una programación validada y vinculada al catálogo curricular precargado. El generador contable determinista sigue disponible por separado para los supuestos encadenados.

1. Crea una matriz con tantas filas como combinaciones de RA/CE, tipo de actividad, modalidad (entrenamiento, práctica guiada independiente, portafolio evaluable o prueba objetiva independiente) y dificultad necesites. Cada fila tiene de 1 a 100 actividades; el borrador admite hasta 500. La distribución rápida permite asignar cantidades por modalidad a todos los CE de la unidad. Las filas aún sin actividades se pueden editar. Las cantidades pueden aumentarse conservando las actividades existentes, o reducirse con confirmación cuando implique retirar actividades.
2. Genera en lotes de hasta cinco actividades mediante prompt externo (HTML) o mediante la API configurada (escritorio). La ejecución automática de escritorio realiza como máximo veinte peticiones por tanda, con autorización previa y posibilidad de detenerse después del lote en curso. Se conserva cada lote válido. Las respuestas excesivas se rechazan; los duplicados, errores de esquema y metadatos incompatibles no computan. Los lotes parciales dejan pendientes las cantidades faltantes. Se comprueba el esquema, la compatibilidad curricular y que la solución declarada obtiene puntuación completa en el motor cuando procede, no su exactitud pedagógica o normativa.
3. Revisa cada actividad y su solución, prueba la interacción o solicita una modificación mediante IA. También se puede editar manualmente el JSON. La nueva versión validada conserva el ID y queda pendiente de aprobación; el historial y la versión anterior quedan en el expediente docente. El tipo, CE, modalidad y dificultad de la fila se conservan; para otra combinación crea otra fila. El borrador activo se guarda en el espacio de trabajo y se puede exportar en JSON. Si cambia la revisión de la programación, se debe crear un borrador conforme a la revisión vigente.
4. Solo cuando se hayan generado y aprobado todas las cantidades previstas se pueden incorporar las actividades al banco. Se muestra el aviso de CE sin actividades evaluables. Después confirma las declaraciones editoriales conjuntas y exporta el ZIP docente, que incluye `actividad.json` compatible con el importador, matriz e historial, instrucciones, soluciones y documentos de referencia ya registrados. La exportación contiene soluciones y debe custodiarse como material docente. No se crea ni se distribuye automáticamente una aplicación de alumnado.

El asistente no genera nuevos archivos adjuntos reales: admite referencias autorizadas a documentos ya existentes, cuyos datos pertinentes debe facilitar el docente de forma anonimizada cuando sean necesarios para resolver el ejercicio. No se envían automáticamente documentos ni datos del alumnado a la IA. La generación puede tener coste en el proveedor elegido. El control de repetición es textual normalizado, no una garantía de equivalencia semántica. Las actividades de respuesta libre mantienen su corrección por rúbrica.

Prueba: `node --test tests/test_general_generation.cjs`. Se han comprobado 72 fichas del catálogo mediante respuestas simuladas (504 actividades válidas), cantidades exactas, duplicados, exceso de respuesta, metadatos, historial y derechos. El HTML autocontenido se ha actualizado y su JavaScript se ha analizado sintácticamente. Queda pendiente comprobar la interfaz, persistencia, descarga e importación ZIP y llamadas reales al proveedor en una ejecución integral de navegador/escritorio.


### Generador documental profesional universal

En **Documentos de trabajo → Generar documento profesional** están disponibles 14 modelos de datos ficticios: ficha de condiciones de contrato, datos de nómina, ofertas de proveedores, movimientos de almacén, reclamación, registro de documentos, extracto bancario, presupuesto, pedido, albarán, datos de factura, solicitud administrativa, hoja de cálculo y comunicación profesional. Se mantienen los modelos contables originales por separado.

El formulario permite editar identificación, campos y líneas en una tabla. Los formatos dependen del modelo: PDF, XLSX o DOCX. Los archivos Office son paquetes OOXML editables sin macros ni fórmulas generadas; los textos de Excel se escriben como valores literales. Los PDF se crean localmente, con identificación y advertencia de simulación. No son formularios oficiales. Los modelos de nómina, factura y ofertas aportan datos de partida, no calculan por sí mismos las respuestas que se solicitan al alumnado. Para facturas contables completas sigue disponible el generador contable. Los movimientos bancarios y de almacén se validan estructuralmente y cronológicamente, incluyendo la prohibición de existencias negativas.

En la generación curricular general se puede seleccionar opcionalmente un modelo y formato de documento nuevo por actividad, además de referencias a documentos existentes. La IA devuelve únicamente una propuesta de datos estructurados; Studio verifica el esquema y separa esos datos del objeto evaluable. El profesor revisa los datos, puede modificarlos y descargar una vista previa. La aprobación de la actividad queda bloqueada si el documento solicitado falta o no está revisado. La revisión de la actividad invalida la revisión documental previa; la modificación de datos documentales invalida la aprobación de la actividad. La coherencia pedagógica, numérica y ausencia de pistas indebidas en texto libre deben verificarse por el docente.

Al confirmar el banco, se renderizan los documentos localmente y se vinculan a sus respectivas actividades. El expediente docente conserva los modelos y el historial de cambios. El alumnado recibe los archivos asociados a las actividades seleccionadas, no ese historial docente. En el HTML/SCORM el PDF se consulta en la ventana documental; Word y Excel se descargan para abrirlos en una aplicación compatible. No se crean automáticamente instrumentos de alumno ni se certifican los materiales. El modo supervisado puede registrar el cambio a una aplicación externa: configura la actividad teniendo en cuenta esa limitación.

Pruebas: `node --test tests/test_professional_documents.cjs tests/test_general_generation.cjs`. Se han comprobado las 29 combinaciones modelo/formato (14 PDF, 10 XLSX, 5 DOCX), integridad básica de PDF y ZIP/OOXML, siete entradas inválidas y el bloqueo de aprobación documental con 72 fichas del catálogo curricular. Se ha actualizado y comprobado sintácticamente el HTML autocontenido. Quedan pendientes las pruebas de interfaz en Chromium, la apertura real en Microsoft Office/LibreOffice, la exportación e importación completas de expedientes y la generación mediante una API real.


### Simulador integral de empresa intermodular

En **Expedientes vinculados → Empresa intermodular** se configura una empresa ficticia común, periodo, semilla, IGIC didáctico y 1–12 operaciones comerciales. El motor local crea un artículo/lote independiente, tres ofertas de proveedores, pedido, recepción, factura recibida, factura emitida, movimientos de almacén, ficha de condiciones de trabajo, datos de nómina, extracto bancario parcial, reclamación y registro documental por operación. Se elige el proveedor por menor coste (sin descuentos ni transporte en esta versión), se mantiene el saldo bancario de un extracto parcial al siguiente y se calculan los importes en céntimos.

La matriz permite indicar de 0 a N actividades en cada una de las 12 familias: proveedores, compras y recepción, existencias, facturación, contabilización de compra, venta, pago y cobro, tesorería, nómina, reclamación y registro documental. N es el número de operaciones configurado. Selecciona una programación validada, unidad, RA/CE, tipo compatible y fase por familia. Máximo 144 actividades y 132 modelos documentales potenciales. Cada familia usa las primeras N operaciones solicitadas, y solo se materializan los documentos de las actividades seleccionadas. No se crea un único instrumento con varios módulos: las actividades conservan su propio módulo y se pueden exportar agrupadas por programación, unidad y fase. Los asientos son independientes, no un Diario completo ni un cierre contable integral.

El borrador docente contiene una ficha de control de importes, existencias y saldos, revisión individual y conjunta, descarga de documentos de prueba, edición de enunciado/explicación con motivo registrado y regeneración completa al modificar datos comunes o cantidades. Los cambios requieren nueva aprobación. Antes de incorporar se recalcula el modelo y se verifica su correspondencia con la matriz. Los documentos se generan localmente y cada actividad recibe solo sus referencias; los datos de control globales y las soluciones se conservan en el expediente docente. Los documentos posteriores pueden revelar resultados de una actividad previa (por ejemplo, el proveedor seleccionado): distribuye los instrumentos teniendo esto en cuenta. Los HTML autocorrectivos locales no son una barrera criptográfica contra el acceso a soluciones.

El ZIP docente incluye actividad.json, empresa-docente.json, instrucciones, soluciones y documentos asociados. También hay exportación JSON separada por módulo/unidad/fase. Se exige revisión editorial antes de distribuir. El contrato y nómina son datos de simulación, no documentos oficiales ni cálculos de tipos legales. Esta versión no incorpora ERP compartido, persistencia de decisiones del alumno entre módulos, sincronización multiusuario ni cambios contables propagados desde sus respuestas.

Prueba: `node --test tests/test_enterprise.cjs`. Se han comprobado 540 expedientes deterministas (2.880 operaciones, 31.680 modelos documentales y 34.560 actividades potenciales), coherencia de compras/ventas, stock, nómina, saldos, cronología y cuadratura; también las doce familias con destinos del catálogo real, un borrador de 36 actividades y el rechazo de alteraciones en el modelo o cantidades. El HTML se ha actualizado y comprobado sintácticamente. Queda pendiente la ejecución integral en Chromium y la exportación/importación real del ZIP desde la interfaz.


## Biblioteca FP360

Conector en esta rama de desarrollo: [instrucciones](docs/BIBLIOTECA.md). Pruebas integrales pendientes.


## Producción del módulo completo (desarrollo)

Nuevo panel de producción por unidades: preparación conjunta de borradores, cantidades comunes y personalizadas, continuidad de revisiones y descarga agrupada de pares validados. [Guía de uso](docs/PRODUCCION_MODULO.md). El nuevo modo de escritorio permite generar los borradores seleccionados mediante una cola por API, con límite de peticiones, guardado y pausa. Reutilización automática de Biblioteca pendiente.

La cola de generación conjunta se ha probado con respuestas simuladas, incluidos pausa, reanudación, fallo de proveedor y fallo de persistencia; falta validar con proveedores reales.


### Biblioteca en el asistente de unidad

Reutilización guiada de ejercicios públicos autónomos en las fases del portafolio, con validación curricular y de licencia, atribución, revisión previa y control de duplicados. No se reutiliza el catálogo público para la reserva de examen. [Guía y límites](docs/PRODUCCION_MODULO.md#reutilizar-antes-de-generar). Prueba real de red pendiente.
