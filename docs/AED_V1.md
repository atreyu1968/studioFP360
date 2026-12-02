# AED v1.4 · Diseños declarativos de AulaFP360 Studio

## Procedimiento docente
1. Plantillas y ejemplos → Diseñar tipo de ejercicio con IA (también en el centro IA).
2. Describe las secciones, los datos de consulta, las respuestas esperadas y el contexto profesional.
3. Preparar prompt AED. En HTML copia a una IA externa y pega el JSON; en escritorio usa el proveedor configurado.
4. Validar definición, revisar el ejemplo y comprobar la solución. El esquema valida estructura y coherencia de las respuestas declaradas, no la verdad matemática o normativa del supuesto.
5. Incorporar al catálogo. Desde el banco, elige módulo, RA y CE y el tipo Ejercicio compuesto AED; aplica el diseño importado.
6. Para crear variantes, entra en Centro de creación con IA, elige el criterio, tipo AED y Diseño AED de referencia. Se conservan el identificador, la versión, los títulos de bloques, las columnas, los índices, la clase y etiqueta de cada campo, los ID de secuencias y la forma de las fórmulas. Cambian los datos, el enunciado y las soluciones. La IA no puede alterar la estructura fijada.
7. En el asistente de programación modular, la pantalla de revisión permite seleccionar un diseño AED para cada unidad que contenga filas de tipo AED. Se aplica a todas las filas AED de esa unidad. Si no se selecciona ninguno, la composición queda libre. Studio incorpora la referencia al borrador y rechaza actividades generadas que cambien su estructura.

## Intercambio
JSON individual: plantilla de tipo aed conforme al estándar de plantillas 1.0, con versión de definición AED 1.0, 1.1, 1.2, 1.3 o 1.4.
ZIP: aed-definition.json (única fuente de datos autorizada), manifest.json, tests.json, guia.txt, prompt.txt y DERECHOS.txt.
Importar AED ZIP aplica límites de 1 MB comprimido, 4 MB de contenido declarado y 12 entradas; verifica el CRC de la definición, la valida y vuelve a calcular sus casos de prueba. No ejecuta archivos adicionales ni confía en tests.json.
No se sobrescriben identificadores. Utiliza un identificador de plantilla distinto para publicar una revisión. Las actividades conservan su propia copia.

## Estructura de data
- definition: id (letras minúsculas, dígitos, guiones, máximo 64), version (1.0 o 1.0.0), name.
- fields: 1–100 campos con label único. number: correct y tolerance; text: accepted; select: options y accepted; order: items con id/text y correct con todos los ID en la secuencia esperada.
- blocks: 1–30 bloques ordenados. text: title y text; table: title, columns y rows; form/grid: title e indices de fields desde 0; document: title, cabecera opcional, columns, rows e indices de campos que se cumplimentan sobre un documento visual; scenario: steps secuenciales con title, text, index de campo select, correctFeedback e incorrectFeedback; formula: title, label, unit opcional, decimals 0–4 y expression AST segura. Cada campo aparece una sola vez en form, grid, document o scenario. No se admiten otras claves.
- AST de fórmula: hojas {value:n} o {field:i}; operaciones add/sub/mul/div con left y right; min/max con args; round con value y decimals. Profundidad máxima 8 y 64 nodos. Las referencias solo pueden apuntar a campos number. No se admite código, eval ni funciones arbitrarias.
- Los campos order se reorganizan por arrastre o mediante flechas accesibles. Los bloques scenario desbloquean las decisiones de una en una y muestran retroalimentación; si se borra una decisión anterior, se limpian y ocultan las posteriores. La fórmula se actualiza al cambiar los valores introducidos y sirve de calculadora de comprobación, no de respuesta puntuable.
- partial: fuera de data, en la actividad. true asigna igual peso a cada campo si no se especifica data.weights. weights es una lista de porcentajes enteros positivos, uno por campo en su orden original, con suma exactamente 100. false exige todos correctos, sin ponderación parcial. El diseño de referencia conserva los pesos.
- La corrección se realiza con el mismo motor en el HTML y en Studio; los informes se recalifican con la configuración del instrumento original.

Ejemplo integrado: conciliación bancaria visual, con tabla de consulta, formulario de ajustes y rejilla de comprobación. El saldo inicial es 1.000 €, se suma un ingreso de 100 € y se resta una comisión de 15 €, obteniendo 1.085 €.

## Alcance de v1.4
Es un motor de composición, no un sistema de plugins. Incluye fórmulas aritméticas declarativas, secuencias ordenables, documentos visuales cumplimentables y simulaciones secuenciales por decisiones. El componente scenario es un flujo lineal; todavía no admite bifurcaciones de estados, variables de negocio persistentes, rúbricas mixtas. La ponderación automática por campo ya está disponible. Las fórmulas y la retroalimentación inmediata de los simuladores se ocultan durante las fases evaluables; se mantienen en entrenamiento, práctica guiada y la demostración del catálogo. La fórmula sirve de calculadora de comprobación, no se puntúa como respuesta. Los documentos visuales son plantillas didácticas HTML imprimibles; no generan facturas con validez fiscal ni sustituyen la documentación oficial. Las pruebas automáticas verifican estructura y comportamiento del motor, no certifican las respuestas pedagógicas, los cálculos propuestos por la IA ni el uso de APIs externas.
