# Producción de un módulo completo

En Inicio, selecciona **Preparar portafolios y pruebas del módulo**. Elige la programación (o crea una por defecto, con una unidad por RA y pulsa Panel del módulo). El panel muestra los borradores y bancos validados de cada unidad. No modifica la distribución curricular ni sustituye las ediciones existentes.

1. Pulsa Preparar unidades pendientes. Indica autoría, dificultad, contexto, duración y penalización comunes. Para cada fase indica banco total y número a resolver; aplica cantidades comunes a las unidades marcadas y personalízalas. Cada fase activa cubre todos los CE; máximo 500 actividades por unidad.
2. Crear borradores seleccionados valida todas las unidades antes de guardar. No llama a IA, no duplica unidades y conserva las aprobaciones anteriores. Si una unidad tiene un borrador de otra revisión o un banco no válido, revisa las versiones desde su fila.
3. Continúa por una unidad, genera por API o prompt externo, guarda y aprueba según el procedimiento existente. Vuelve al panel del módulo desde los pasos de revisión y descarga. Las actividades de examen no se comparten con el portafolio.
4. Descarga los pares validados en un ZIP, con carpeta por unidad. Selecciona HTML, SCORM o configuraciones docentes JSON. Para HTML supervisado configura el PIN docente. Límite 160 MB. Las unidades pendientes no se incluyen. Se archivan las ediciones al preparar la descarga, no se distribuyen automáticamente.

La reutilización de Biblioteca desde este asistente se mantiene como próximo desarrollo. La aprobación sigue siendo docente. No se declara versión estable.

## Generar varias unidades por API

En Studio de escritorio, pulsa **Generar unidades pendientes por IA** desde el panel del módulo. Selecciona borradores incompletos, revisa el cálculo de peticiones máximas y autoriza el envío al proveedor. La cola procesa una unidad cada vez, guarda los lotes, conserva aprobaciones y permite detenerse después del lote actual. Al reabrir el panel se pueden seleccionar los borradores restantes. Tras tres peticiones consecutivas sin actividades válidas, o ante un fallo de persistencia, la cola se detiene. No se aprueba ni publica automáticamente. En HTML se mantienen los prompts externos por unidad. Pruebas con proveedor simulado; coste y funcionamiento con proveedores reales pendientes de comprobar.
