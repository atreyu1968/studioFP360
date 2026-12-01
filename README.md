# AulaFP360 Studio · 0.2 (versión inicial de pruebas)

Motor didáctico común de Administración y Gestión: elaboración, selección, distribución y evaluación de recursos digitales. Proyecto autónomo, sin dependencia de CoordinaFP, servidor, API ni claves. La integración con CoordinaFP se reserva para una fase posterior.

## Inicio rápido

1. Abre `index.html` con Chrome o Edge actualizado. No requiere instalar software ni conexión. Es el entorno **del profesorado**, no debe distribuirse al alumnado junto con bancos que contengan soluciones.
2. En Inicio, pulsa **Cargar ejemplos de prueba**. Hay 28 actividades ficticias, cinco documentos y dos expedientes. Son ejemplos técnicos, no un banco curricular validado.
3. En Banco de actividades, crea una actividad o importa un JSON individual, varios archivos o un banco. En Estándar y ayuda puedes descargar plantillas por tipo. Cada actividad debe disponer de solución verificable y asociación RA/CE.
4. En Documentos, incorpora facturas, extractos, plantillas DOCX/XLSX, imágenes, PDF, CSV o TXT. Los documentos se referencian por ID y se incluyen en el instrumento. No introduzcas documentos con datos reales de terceros.
5. En Constructor, configura un portafolio (entrenamiento, práctica guiada, parte evaluable) o una prueba objetiva independiente. Elige módulo, fases, actividades, orden, intentos, puntuación, duración de examen, ayudas y pesos. Los expedientes se incorporan completos y en orden. Los identificadores de actividad no se repiten entre fases.
6. En Exportación, genera HTML autónomo o ZIP SCORM 1.2. Descarga también la **configuración JSON del instrumento** y conserva el proyecto docente. Los formatos del mismo instrumento, sin cambios, comparten identificador. Editar el instrumento genera una edición nueva.
7. El alumnado abre solo el HTML exportado, o la actividad SCORM del Campus. Introduce nombre, identificador estable asignado por el docente (no DNI) y grupo. Resuelve los ejercicios, conserva copias de progreso y, al finalizar, entrega el **Informe para Studio (JSON)**. Puede imprimir/guardar el informe legible en PDF y descargar CSV.
8. En Evaluación e informes, importa el JSON original del instrumento si todavía no está registrado; importa los informes del alumnado de uno en uno o en lote. Selecciona módulo, grupo e instrumentos. Configura ponderaciones (p. ej. 60/40), pesos de CE, criterio de superación y criterios esperados. Revisa las evidencias y descarga el CSV de calificaciones. Los resultados incompletos se identifican como provisionales.
9. Guarda una copia JSON de todo el proyecto docente, incluidos instrumentos, banco, documentación e informes. El almacenamiento del navegador puede estar limitado o ser borrado. Utiliza un dispositivo y carpeta protegidos y no subas copias con datos de alumnado a GitHub.

## Funcionalidades

35 tipos seleccionables: preguntas, cálculo, selección, ordenación, clasificación, matrices, asientos y libros contables, conciliación, tesorería, viabilidad, caja, inventarios, valoración de existencias, impuestos, nómina, Seguridad Social, financiación, balances, cuentas anuales, presupuestos, CRM, documentación y entregas DOCX/XLSX. Varios tipos profesionales comparten un motor de campos y tablas verificables; no constituyen una réplica completa de un ERP, Excel o Word. Consulta `docs/FORMATO_ACTIVIDADES.md`.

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
```

La aplicación no necesita Python ni Node para utilizarse; solo se emplean para construirla y probarla.

## Publicación en GitHub

Repositorio previsto: https://github.com/atreyu1968/studioFP360

Descomprime el paquete en una carpeta local y sube su contenido a `main`. Desde la web de GitHub, Add file → Upload files. El `index.html` debe quedar en la raíz. Alternativamente, desde la carpeta descomprimida, en un repositorio remoto vacío y con Git autenticado:

```bash
git init -b main
git add .
git commit -m "AulaFP360 Studio: primera versión funcional v0.2"
git remote add origin https://github.com/atreyu1968/studioFP360.git
git push -u origin main
```

Si el remoto ya contiene commits, clónalo antes y copia los archivos encima; revisa diferencias y no uses push --force. La publicación mediante GitHub Pages es opcional: Settings → Pages → Deploy from a branch → main / (root). No publiques proyectos o informes personales.

Consulta `docs/VALIDACION.md` para el alcance real de los ensayos y las limitaciones. Versión de pruebas, no producción certificada.
