# Producción de un módulo completo

En Inicio, selecciona **Preparar portafolios y pruebas del módulo**. Elige la programación (o crea una por defecto, con una unidad por RA y pulsa Panel del módulo). El panel muestra los borradores y bancos validados de cada unidad. No modifica la distribución curricular ni sustituye las ediciones existentes.

1. Pulsa Preparar unidades pendientes. Indica autoría, dificultad, contexto, duración y penalización comunes. Para cada fase indica banco total y número a resolver; aplica cantidades comunes a las unidades marcadas y personalízalas. Cada fase activa cubre todos los CE; máximo 500 actividades por unidad.
2. Crear borradores seleccionados valida todas las unidades antes de guardar. No llama a IA, no duplica unidades y conserva las aprobaciones anteriores. Si una unidad tiene un borrador de otra revisión o un banco no válido, revisa las versiones desde su fila.
3. Continúa por una unidad, genera por API o prompt externo, guarda y aprueba según el procedimiento existente. Vuelve al panel del módulo desde los pasos de revisión y descarga. Las actividades de examen no se comparten con el portafolio.
4. Descarga los pares validados en un ZIP, con carpeta por unidad. Selecciona HTML, SCORM o configuraciones docentes JSON. Para HTML supervisado configura el PIN docente. Límite 160 MB. Las unidades pendientes no se incluyen. Se archivan las ediciones al preparar la descarga, no se distribuyen automáticamente.

La reutilización de Biblioteca desde este asistente se mantiene como próximo desarrollo. La aprobación sigue siendo docente. No se declara versión estable.

## Generar varias unidades por API

En Studio de escritorio, pulsa **Generar unidades pendientes por IA** desde el panel del módulo. Selecciona borradores incompletos, revisa el cálculo de peticiones máximas y autoriza el envío al proveedor. La cola procesa una unidad cada vez, guarda los lotes, conserva aprobaciones y permite detenerse después del lote actual. Al reabrir el panel se pueden seleccionar los borradores restantes. Tras tres peticiones consecutivas sin actividades válidas, o ante un fallo de persistencia, la cola se detiene. No se aprueba ni publica automáticamente. En HTML se mantienen los prompts externos por unidad. Pruebas con proveedor simulado; coste y funcionamiento con proveedores reales pendientes de comprobar.

## Reutilizar antes de generar

En el paso 2 de una unidad del asistente, pulsa **Buscar en Biblioteca antes de generar**. Selecciona una fila de entrenamiento, práctica guiada o portafolio evaluable con huecos. Consulta la primera página del catálogo del módulo/RA/CE y descarga expresamente un candidato para revisar enunciado, solución, autoría y licencia. La descarga se contabiliza en Biblioteca, aunque luego se descarte. Se comprueba tipo, dificultad, catálogo curricular exacto, ficha editorial, licencia coincidente y ausencia de duplicados en banco, borradores e instrumentos archivados. No se admiten adjuntos, expedientes, ejercicios ya reutilizados ni origen/destino de examen. La actividad conserva ID, autor y licencia; se registra recurso, versión y unidad original. Se adapta la unidad y se añade la atribución, sin cambiar el enunciado o solución. Queda pendiente de aprobación; se puede retirar desde la matriz avanzada. No se modifica la actividad reutilizada con IA. Los lotes de IA posteriores solicitan únicamente los huecos restantes.

Primera integración guiada, no búsqueda masiva automática. Pendientes: previsualización sin descarga mediante API, reutilización de actividades ya existentes en el banco local, documentos y expedientes, paginación y prueba real con el túnel. Las comprobaciones específicas usan paquetes ficticios. El catálogo puede devolver candidatos incompatibles porque no expone el tipo exacto en los metadatos de protocolo 1.
