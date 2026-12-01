# Validación de AulaFP360 Studio v0.3

## Comprobaciones efectivamente realizadas

- Generación del HTML autocontenido y sintaxis JavaScript de Studio y del motor con Node.
- Chromium en memoria: carga de Studio, banco de 28 actividades y cinco documentos; dos expedientes; validación del instrumento de muestra.
- 35 tipos: las plantillas con metadatos cumplimentados superan la validación. Los 28 ejemplos tienen solución comprobada por el motor. Esto no equivale a certificar contenidos curriculares ni a probar todos los flujos de interfaz de los 35 tipos.
- Exportación real de HTML, configuración JSON y ZIP SCORM. ZIP comprobado y manifiesto XML analizado. Los tres archivos de ejemplo corresponden a la misma edición.
- Recorrido completo del expediente de compra: dos asientos y conciliación; nota 10/10; descarga de informe y recálculo independiente en Studio; detección de duplicado.
- Prueba objetiva separada: una respuesta correcta y una errónea, penalización 0,5, puntuación 2,5/10. Con API SCORM simulada se comunicó score.raw=25 y estado failed.
- Importación de los dos instrumentos y combinación de sus resultados por criterio, con pesos 60/40. Resultado completo en el ejemplo: 8/10. Rechazo de un resumen manipulado y de un documento con ID en conflicto.
- XLSX y DOCX ficticios preparados para ensayo: extracción de valor guardado y fórmula, y verificación de texto. Resolución y descarga de informe; recálculo e importación correctos. La huella SHA-256 no estaba disponible en el contexto de prueba en memoria.
- Sin errores JavaScript de página durante los recorridos ensayados. Revisión visual de la pantalla inicial y del expediente contable.

## Pendiente antes de utilizar con alumnado

- El navegador del entorno de ensayo impide navegar a file:// y a direcciones locales; los recorridos se ejecutaron con el contenido cargado en memoria. El guardado local persistente, recuperación tras cerrar y reabrir el navegador y utilización desde el archivo real deben probarse en el equipo del docente. En el ensayo se mostró correctamente la advertencia y se descargaron los informes.
- Subir el ZIP SCORM a un Campus de pruebas, comprobar reanudación, calificación, identidad LMS, permisos y comportamiento con bancos extensos. La API de Campus no se ha probado en producción. El límite SCORM 1.2 de 4096 caracteres puede impedir conservar todo el estado en el LMS.
- Validar el funcionamiento de SHA-256 en un contexto seguro, las entregas ofimáticas creadas por alumnos en Word/Excel/LibreOffice, todos los tipos de ejercicio, accesibilidad y rendimiento con muchos documentos.
- Validar contenidos, normativa y clasificación RA/CE antes de introducir ejercicios oficiales o reales. Los ejemplos no son contenidos docentes definitivos.
- Los tipos profesionales son plantillas de interacción; faltan simuladores especializados completos, propagación de resultados, ejercicios parametrizados, importación de XLS antiguo, revisión automática de formato y conexión con CoordinaFP. No se admiten respuestas abiertas extensas sin corrección objetiva.
- El HTML autónomo contiene las soluciones; la consistencia de un informe no acredita que el estudiante no lo haya alterado. No usarlo como examen seguro sin supervisión y controles independientes.
- La conectividad directa del entorno de construcción con GitHub está bloqueada. El paquete fuente se prepara para la publicación; no se ha realizado push del código al repositorio remoto desde este entorno.


## Regresión 0.3: programación, recuperación, IA y escritorio

Comprobaciones ejecutadas satisfactoriamente con `python build.py`, los tres scripts Playwright y `node --test desktop/bridge.test.cjs`:

- Regresiones del expediente, exportación HTML/SCORM, penalización de prueba, recálculo y detección de duplicados, XLSX y DOCX: superadas.
- Programación ficticia con 2 RA, 3 CE, dos UD (una mezcla RA), dos alumnos y lista independiente de entregas. Rechazo de instrumento sin cobertura total de la UD. Cien semillas verificaron la selección de un ejercicio por cada CE exigido.
- Alumno A: nota ordinaria 0 en CE1.a, 10 en los demás; recuperación individual con resultado bruto 10, tope 7. Nota vigente 7, media del módulo 9, registro original conservado. El alumno B, sin entregas, conserva nota pendiente.
- Rechazo de informe de recuperación cuyo identificador no coincide con su destinatario. Prueba final de B: rechazo si falta un CE; escala sobre 6, tres CE correctos, nota 6 y evaluación completa. No modifica la nota de A.
- Asistente IA: generación de prompt, validación de respuesta JSON sintética, separación del borrador y publicación en el banco tras confirmación humana. No se ha llamado a un proveedor real.
- Escritorio: tres pruebas unitarias del puente Node (guardado atómico/copia/rechazo de JSON no válido; validación de proveedor y endpoint; solicitud y respuesta simuladas). No son una prueba de Electron ejecutándose, ni del almacenamiento del navegador.

Pendiente: compilar y probar instaladores Windows/macOS/Linux; firmar/notarizar cuando corresponda; comprobar red, persistencia, recuperación de copias, vista previa, descarga y API reales dentro de Electron; probar SCORM en Campus; validar currículos oficiales y contenidos antes de utilizarlos en evaluación real. El programa no sustituye las reglas de la programación aprobada ni el juicio del docente. En HTML/SCORM offline los datos y las soluciones pueden ser manipulados. El tope o escala no equivale automáticamente a una regla administrativa de calificación.

## Regresión 0.3.1: regla de superación del RA

- RA1 con dos CE de igual peso (0 y 10): media 5 en ambos modos. Con compensación, superado; sin compensación, no superado, media 5,00 en rojo y CE suspenso identificado en la ficha. La regla queda almacenada en la programación.
- Un RA incompleto con una nota de 10 en una UD se mantiene provisional y señala el CE sin evidencia. Un alumno sin entregas no recibe ceros ni suspensos ficticios.
- Tras recuperar el CE suspenso con tope de 7, se recalcula el estado del RA como superado, conservando el historial. CSV con estado y CE pendientes; se mantienen las regresiones de HTML, SCORM, ofimática, informes y puente de escritorio.
- Continúan pendientes las pruebas de Campus real, proveedores IA reales e instaladores de escritorio.

## Regresión 0.3.2

- Catálogo importado: 72 fichas válidas, 2.833 CE. Banco de ejemplo TEB: 28 recursos importados; pendientes de revisión y conformidad del docente.
- Pruebas de ponderación de CE repetidos, media de unidades, equivalencia explícita con evidencia completa y rechazo sin evidencia suficiente; ZIP de módulo con dos UD e importación en otro grupo conservando la equivalencia, ZIP de UD aislada.
- Pruebas de configuración, almacenamiento simulado, PIN correcto/incorrecto, copias, actividad abierta, informe provisional y corrección docente a 8/10. Chromium cargado con set_content: almacenamiento, pantalla completa y, cuando necesario, PBKDF2 mediante dobles de prueba. No prueba la persistencia real file:// ni el sistema operativo.
- Node: cuatro pruebas del puente y almacén seguro simulado, rechazo de almacenamiento básico, eliminación de clave al cambiar destino. No se ha ejecutado Electron ni una API real.
- Regresiones del expediente, SCORM simulado, XLSX/DOCX, recuperación y evaluación individual pasadas. Pendientes: ejecución real en navegador, Campus, proveedores de IA e instaladores.
