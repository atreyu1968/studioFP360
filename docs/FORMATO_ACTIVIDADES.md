# Estándar de actividades AulaFP360 · v1.0

La actividad es contenido declarativo; no se admiten scripts aportados por el autor. El motor y la solución se definen separadamente del proyecto de portafolio. El identificador es único y estable; una variante se importa con ID nuevo. No sobrescribir una edición utilizada en una evaluación. Los códigos de módulos, RA y CE deben proceder del currículo verificado. El ejemplo usa códigos ficticios de RA/CE.

```json
{
  "schemaVersion": "1.0",
  "id": "demo-tesoreria-001",
  "title": "Saldo previsto de tesorería",
  "moduleCode": "0441",
  "moduleName": "Técnica Contable",
  "unit": "Demostración técnica",
  "ra": "RA-DEMO",
  "ce": "CE-DEMO.a",
  "type": "treasury",
  "partial": true,
  "difficulty": "media",
  "author": "Ejemplo ficticio",
  "license": "Demostración técnica",
  "version": "1.0",
  "prompt": "Saldo inicial: 1.000 EUR. Cobros: 900 EUR. Pagos: 400 EUR. Calcula el saldo final y decide si existe déficit.",
  "hints": ["Suma cobros y resta pagos."],
  "feedback": "El saldo final es 1.500 EUR; no existe déficit.",
  "documents": [],
  "caseId": "",
  "caseTitle": "",
  "caseIntro": "",
  "caseStep": 1,
  "data": {"fields": [
    {"label": "Saldo final (EUR)", "kind": "number", "correct": 1500, "tolerance": 0.01},
    {"label": "Déficit", "kind": "select", "options": ["Sí", "No"], "accepted": ["No"]}
  ]}
}
```

## Tipos y corrección

| Tipo | Estructura de `data` |
|---|---|
| `single`, `truefalse`, `document_choice` | `options: [{id,text}, ...]`, `correct: id` |
| `multi`, `error_detection` | mismas opciones, `correct: [id,...]` |
| `numeric` | `correct: número`, `tolerance: número >= 0` |
| `text` | `accepted: [texto, ...]`, comparación normalizada y sin distinguir mayúsculas |
| `ordering` | `items: [{id,text},...]`, `correct: [id,...]` (permutación) |
| `matching` | `left: [texto,...]`, `right: [{id,text},...]`, `correct: [id,...]` |
| `journal` | `rows: número`, `accepted: [asiento, ...]`; un asiento es un array de `[cuenta,debe,haber]`. Se aceptan alternativas completas equilibradas. |
| `fields`, `cloze`, `classification`, `matrix`, `document_form`, `ledger`, `reconciliation`, `spreadsheet`, `numeric_sequence`, `treasury`, `viability`, `cash_flow`, `inventory`, `stock_valuation`, `tax_return`, `payroll`, `social_security`, `finance`, `trial_balance`, `annual_accounts`, `budget`, `crm`, `document_register` | `fields: [{label,kind,correct,tolerance}]` para números, `{label,kind:"text",accepted:[...]}` para texto o `{label,kind:"select",options:[...],accepted:[...]}` para selección. Los tipos profesionales usan interfaces tabulares o de formularios según el tipo. |
| `xlsx_submission` | campos comprobados del XLSX; `label`: `Hoja!B5` para valor guardado o `Hoja!B5 \| fórmula` para fórmula (texto que incluye `=`). |
| `docx_submission` | campos de texto; `label`: `Párrafo 1`, `Párrafo 2`, etc. o `Contiene` para buscar frases requeridas en el cuerpo. |

`partial: true` activa puntuación proporcional para campos, ordenación, emparejamiento y selección múltiple (con descuento de selecciones indebidas). El asiento contable compara una alternativa completa. No se debe evaluar la calidad de redacción con una simple coincidencia de texto: las respuestas abiertas extensas y la evaluación visual no están soportadas aún.

## Documentos y expedientes

Un banco o una actividad con documentos se importa como `{"schemaVersion":"1.0","items":[actividad],"documents":[...]}`. Cada documento tiene `id`, `name`, `mime`, `base64` (contenido original). La actividad contiene referencias `documents:[id,...]`. Formatos admitidos: PDF, PNG, JPEG, WEBP, TXT, CSV, XLSX y DOCX. Tamaño máximo de un documento nuevo: 10 MB. Los documentos se incluyen físicamente en HTML/SCORM, no requieren enlaces externos. El límite de almacenamiento local del navegador puede ser menor; conservar copia JSON.

Los pasos del mismo expediente tienen un `caseId`, el mismo `caseTitle`, `caseIntro` y pasos enteros consecutivos `caseStep` desde 1. No mezclar módulos en un expediente. El constructor exige incorporar todo el expediente, en orden y sin aleatorizar esa fase. No se transfieren automáticamente las respuestas entre pasos: se mantienen las referencias y cada paso tiene su solución predeterminada.

## Evaluación

La configuración exportada conserva preguntas, documentos, etapas, reglas y un `packageId` que identifica una edición. El informe del estudiante registra selección, respuestas, intentos, puntuaciones y resumen. Studio requiere la configuración original para recalcular y contrastar el informe. La combinación de instrumentos se realiza **por criterio** con ponderaciones configurables y los CE ausentes se señalan como pendientes. No se certifican la identidad ni la integridad criptográfica de un informe autónomo.

Usa el editor y la sección Estándar y ayuda para obtener las plantillas exactas de cada tipo. No importes soluciones ni plantillas de terceros sin comprobar las licencias y derechos.

## Ampliación 0.3.2

Tipo `open_response`: `data.reference` (respuesta de referencia), `data.maxLength` (100–20000), `data.rubric` (indicadores con `id`, `label`, `weight` y `levels` con `points` 0–10 y `description`; pesos suman 100). Un CE por actividad. La respuesta se conserva sin nota definitiva hasta la corrección por el docente; la IA puede proponer niveles, no publicar notas. Los recursos curriculares incluyen referencia exacta y confirmación docente, autoría y ficha editorial. El ZIP de recurso contiene `actividad.json`, PDF docente y documentos; los paquetes de unidades/módulos incluyen `studio-package.json`.
