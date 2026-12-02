# AED v1 · Diseños declarativos de AulaFP360 Studio

## Procedimiento docente
1. Plantillas y ejemplos → Diseñar tipo de ejercicio con IA (también en el centro IA).
2. Describe las secciones, los datos de consulta, las respuestas esperadas y el contexto profesional.
3. Preparar prompt AED. En HTML copia a una IA externa y pega el JSON; en escritorio usa el proveedor configurado.
4. Validar definición, revisar el ejemplo y comprobar la solución. El esquema valida estructura y coherencia de las respuestas declaradas, no la verdad matemática o normativa del supuesto.
5. Incorporar al catálogo. Desde el banco, elige módulo, RA y CE y el tipo Ejercicio compuesto AED; aplica el diseño importado.
6. Para crear variantes, entra en Centro de creación con IA, elige el criterio, tipo AED y Diseño AED de referencia. Se conservan el identificador, la versión, los títulos de bloques, las columnas, los índices y la clase y etiqueta de cada campo. Cambian los datos, el enunciado y las soluciones. La IA no puede alterar la estructura fijada.

## Intercambio
JSON individual: plantilla de tipo aed conforme al estándar de plantillas 1.0.
ZIP: aed-definition.json (única fuente de datos autorizada), manifest.json, tests.json, guia.txt, prompt.txt y DERECHOS.txt.
Importar AED ZIP aplica límites de 1 MB comprimido, 4 MB de contenido declarado y 12 entradas; verifica el CRC de la definición, la valida y vuelve a calcular sus casos de prueba. No ejecuta archivos adicionales ni confía en tests.json.
No se sobrescriben identificadores. Utiliza un identificador de plantilla distinto para publicar una revisión. Las actividades conservan su propia copia.

## Estructura de data
- definition: id (letras minúsculas, dígitos, guiones, máximo 64), version (1.0 o 1.0.0), name.
- fields: 1–100 campos con label único. number: correct y tolerance; text: accepted; select: options y accepted.
- blocks: 1–30 bloques ordenados. text: title y text; table: title, columns y rows de textos; form/grid: title e indices de campos (base cero). Cada campo aparece una sola vez. No se admiten otras claves.
- partial: fuera de data, en la actividad. true asigna igual peso a cada campo; false exige todos correctos.
- La corrección se realiza con el mismo motor en el HTML y en Studio; los informes se recalifican con la configuración del instrumento original.

Ejemplo integrado: conciliación bancaria visual, con tabla de consulta, formulario de ajustes y rejilla de comprobación. El saldo inicial es 1.000 €, se suma un ingreso de 100 € y se resta una comisión de 15 €, obteniendo 1.085 €.

## Alcance de v1
Es un motor de composición, no un sistema de plugins. No admite ejecución de código, fórmulas dinámicas, arrastrar y soltar, estados de simulación, rúbricas mixtas o pesos específicos por campo. Los tipos AED se pueden generar genéricamente en los asistentes curriculares; la selección de una definición concreta queda disponible en el generador individual. La asignación de diseños concretos por criterio en el asistente modular está pendiente. Las pruebas automáticas verifican estructura y comportamiento del motor, no certifican las respuestas pedagógicas ni el uso de APIs externas.
