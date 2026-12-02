# Guía de compatibilidad de plantillas de tipos de ejercicio · AulaFP360 Studio

## Importación

1. Abre **Plantillas y ejemplos**.
2. Pulsa **Importar plantillas JSON** y selecciona un archivo.
3. Studio valida versión, tipo, estructura y solución antes de guardar.
4. Para usar una plantilla: **Banco de actividades → Nueva actividad → módulo, RA, CE y tipo → Aplicar plantilla importada**.

Se admite una plantilla individual o un paquete. Máximo: 1 MB por archivo y 50 plantillas por paquete. Las plantillas se guardan en el espacio local y se incluyen en la copia del proyecto.

## Alcance y compatibilidad

Una plantilla configura una interacción ya implementada. No instala código ni crea un tipo nuevo. Un nuevo tipo de interacción requiere ampliar el editor, el runtime del alumnado, la corrección, la exportación y sus pruebas automatizadas.

Solo se admiten las claves exactas del catálogo de tipos de la galería. Los datos se validan con el mismo validador de actividades de Studio. No se ejecutan scripts ni macros.

## Esquema de plantilla individual

```json
{
  "schemaVersion": "1.0",
  "kind": "aulafp360.type-template",
  "id": "mi-plantilla-calculo",
  "name": "Cálculo de factura",
  "description": "Calcula base, impuesto y total.",
  "type": "numeric",
  "version": "1.0",
  "title": "Cálculo de factura",
  "prompt": "Calcula el IGIC al 7 % de una base de 100 €.",
  "hints": ["Multiplica la base por 0,07."],
  "feedback": "La cuota es 7 €.",
  "difficulty": "baja",
  "partial": false,
  "data": {"correct": 7, "tolerance": 0.01},
  "editorial": {
    "justification": "Practicar el cálculo de una cuota.",
    "objectives": "Calcular porcentajes.",
    "methodology": "Resolución individual.",
    "instructions": "Introduce el resultado en euros.",
    "bibliography": "Supuesto original."
  }
}
```

## Esquema de paquete

```json
{
  "schemaVersion": "1.0",
  "kind": "aulafp360.type-template-pack",
  "templates": [
    { "...": "una plantilla individual completa" }
  ]
}
```

## Reglas de los datos

- **single, truefalse, document_choice:** options (objetos id/text) y correct (un ID).
- **multi, error_detection:** options y correct (lista de IDs).
- **numeric:** correct numérico y tolerance no negativa.
- **text:** accepted (lista no vacía de respuestas).
- **ordering:** items (lista id/text) y correct (lista de IDs en el orden correcto).
- **matching:** left (conceptos), right (opciones id/text) y correct (ID de correspondencia por elemento).
- **open_response:** reference, maxLength y rubric. Los indicadores llevan id, label, weight y levels; los pesos suman 100 y cada indicador tiene niveles 0 y 10. Se corrige mediante rúbrica docente.
- **Tipos de formulario y tabla:** fields, cloze, classification, matrix, document_form, ledger, reconciliation, spreadsheet, numeric_sequence, treasury, viability, cash_flow, inventory, stock_valuation, tax_return, payroll, social_security, finance, trial_balance, annual_accounts, budget, crm y document_register. Cada campo usa kind number (correct/tolerance), text (accepted) o select (options/accepted).
- **Tipos contables ledger, trial_balance y annual_accounts:** etiquetas con formato Cuenta o partida | Columna. Conserva las columnas profesionales del editor.
- **xlsx_submission:** etiquetas de celda como Hoja1!B2; para fórmula exacta, Hoja1!B2 | fórmula. Comprueba valores guardados del XLSX entregado.
- **docx_submission:** etiquetas Párrafo 1, Párrafo 2 o Contiene; todos los campos son text. Comprueba texto extraído, no maquetación.

## Campos generales

schemaVersion siempre "1.0"; kind debe ser el indicado; id único de 1–96 caracteres; name, description, title, prompt y feedback obligatorios; type debe pertenecer al catálogo; hints es una lista de textos; difficulty es baja, media o alta; partial es booleano; data es el esquema específico del tipo. editorial es opcional y puede contener justification, objectives, methodology, instructions y bibliography. Las declaraciones de derechos y originalidad se vuelven a confirmar en cada actividad.

## Seguridad

- Solo JSON declarativo. No se admite JavaScript, macros, HTML ejecutable, scripts ni plugins.
- El archivo se valida antes de guardarse. Las plantillas inválidas o con tipos desconocidos se rechazan.
- No se sobrescriben plantillas con el mismo ID.
- La plantilla no sustituye la selección y validación de módulo, RA y CE.
- El JSON de plantilla contiene soluciones: no lo entregues al alumnado.
- Revisa currículo, soluciones, derechos y documentación antes de publicar.
