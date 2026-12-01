# Validación de AulaFP360 Studio v0.2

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
