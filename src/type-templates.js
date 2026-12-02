const TYPE_TEMPLATE_KIND='aulafp360.type-template';
const TYPE_TEMPLATE_PACK_KIND='aulafp360.type-template-pack';
const TYPE_TEMPLATE_VERSION='1.0';
const TYPE_TEMPLATE_GUIDE=String.raw`# Guía de compatibilidad de plantillas de tipos de ejercicio · AulaFP360 Studio

## Importación
1. Abre Plantillas y ejemplos.
2. Pulsa Importar plantillas JSON y selecciona un archivo.
3. Studio valida versión, tipo, estructura y solución antes de guardar.
4. Para usar una plantilla: Banco de actividades → Nueva actividad → selecciona módulo, RA, CE y tipo → Aplicar plantilla importada.

Se admite una plantilla individual o un paquete. Máximo: 1 MB por archivo y 50 plantillas por paquete. Las plantillas se guardan en el espacio local y se incluyen en la copia del proyecto.

## Alcance y compatibilidad
Una plantilla configura una interacción ya implementada. No instala código ni crea un tipo nuevo. Un nuevo tipo de interacción requiere ampliar el editor, el runtime del alumnado, la corrección, la exportación y sus pruebas automatizadas.

Solo se admiten las claves exactas del catálogo de tipos de la galería. Los datos se validan con el mismo validador de actividades de Studio. No se ejecutan scripts ni macros.

## Esquema de plantilla individual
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

## Esquema de paquete
    {
      "schemaVersion": "1.0",
      "kind": "aulafp360.type-template-pack",
      "templates": [
        {"schemaVersion":"1.0","kind":"aulafp360.type-template","id":"ejemplo-1","name":"Ejemplo","description":"Descripción","type":"numeric","version":"1.0","title":"Cálculo","prompt":"Calcula 2 + 2.","hints":[],"feedback":"El resultado es 4.","difficulty":"baja","partial":false,"data":{"correct":4,"tolerance":0}}
      ]
    }

## Reglas de los datos
- single, truefalse y document_choice: options (objetos id/text) y correct (un ID).
- multi y error_detection: options y correct (lista de IDs).
- numeric: correct numérico y tolerance no negativa.
- text: accepted (lista no vacía de respuestas).
- ordering: items (lista id/text) y correct (lista de IDs en el orden correcto).
- matching: left (conceptos), right (opciones id/text) y correct (ID de correspondencia por elemento).
- open_response: reference, maxLength y rubric. Los indicadores llevan id, label, weight y levels; los pesos suman 100 y cada indicador tiene niveles 0 y 10. Se corrige mediante rúbrica docente.
- fields, cloze, classification, matrix, document_form, ledger, reconciliation, spreadsheet, numeric_sequence, treasury, viability, cash_flow, inventory, stock_valuation, tax_return, payroll, social_security, finance, trial_balance, annual_accounts, budget, crm y document_register: objeto fields con campos number (correct/tolerance), text (accepted) o select (options/accepted).
- ledger, trial_balance y annual_accounts: etiquetas contables con el formato Cuenta o partida | Columna. Conserva las columnas profesionales del editor.
- xlsx_submission: etiquetas de celda como Hoja1!B2; para fórmula exacta, Hoja1!B2 | fórmula. Comprueba valores guardados del XLSX entregado.
- docx_submission: etiquetas Párrafo 1, Párrafo 2 o Contiene; todos los campos son text. Comprueba texto extraído, no maquetación.

## Campos generales
schemaVersion siempre "1.0"; kind debe ser el indicado; id único de 1–96 caracteres; name, description, title, prompt y feedback obligatorios; type debe pertenecer al catálogo; hints es una lista de textos; difficulty es baja, media o alta; partial es booleano; data es el esquema específico del tipo. editorial es opcional y puede contener justification, objectives, methodology, instructions y bibliography. Las declaraciones de derechos y originalidad se vuelven a confirmar en cada actividad.

## Seguridad
Solo JSON declarativo. No se admite JavaScript, macros, HTML ejecutable, scripts ni plugins. No se sobrescriben plantillas con el mismo ID. El archivo JSON de plantilla contiene soluciones: no lo entregues al alumnado. Revisa currículo, soluciones, derechos y documentación antes de publicar.
`;
function typeExampleFieldNumber(label,correct,tolerance=0.01){return{label,kind:'number',correct,tolerance}}
function typeExampleFieldText(label,accepted){return{label,kind:'text',accepted}}
function typeExampleFieldSelect(label,options,accepted){return{label,kind:'select',options,accepted}}
function typeExampleData(type){if(type==='aed')return aedExampleData();
 const N=typeExampleFieldNumber,T=typeExampleFieldText,S=typeExampleFieldSelect;
 if(type==='single')return{options:[{id:'a',text:'100,00 €'},{id:'b',text:'107,00 €'},{id:'c',text:'170,00 €'}],correct:'b'};
 if(type==='multi')return{options:[{id:'a',text:'Pedido'},{id:'b',text:'Factura'},{id:'c',text:'Albarán'},{id:'d',text:'Nómina'}],correct:['b','c']};
 if(type==='truefalse')return{options:[{id:'a',text:'Verdadero'},{id:'b',text:'Falso'}],correct:'a'};
 if(type==='error_detection')return{options:[{id:'a',text:'El asiento no está cuadrado.'},{id:'b',text:'La fecha está correctamente indicada.'},{id:'c',text:'Se ha utilizado una cuenta inadecuada.'}],correct:['a','c']};
 if(type==='document_choice')return{options:[{id:'a',text:'Factura'},{id:'b',text:'Albarán'},{id:'c',text:'Presupuesto'}],correct:'b'};
 if(type==='numeric')return{correct:7,tolerance:0.01};
 if(type==='text')return{accepted:['albarán','albaran']};
 if(type==='open_response')return{reference:'La factura acredita la operación económica y recoge los datos fiscales, la base, el impuesto y el total. El albarán acredita la entrega o recepción de mercancías, pero no sustituye a la factura.',maxLength:10000,rubric:[{id:'r1',label:'Diferencia entre factura y albarán',weight:50,levels:[{points:0,description:'No distingue los documentos.'},{points:5,description:'Distingue parcialmente sus funciones.'},{points:10,description:'Explica correctamente ambos documentos.'}]},{id:'r2',label:'Argumentación',weight:50,levels:[{points:0,description:'No argumenta.'},{points:5,description:'Argumentación incompleta.'},{points:10,description:'Argumentación clara y precisa.'}]}]};
 if(type==='ordering')return{items:[{id:'a',text:'Recibir y comprobar la mercancía'},{id:'b',text:'Emitir el pedido'},{id:'c',text:'Registrar la factura'},{id:'d',text:'Solicitar ofertas'}],correct:['d','b','a','c']};
 if(type==='matching')return{left:['Factura','Albarán','Pedido'],right:[{id:'a',text:'Solicita formalmente los bienes'},{id:'b',text:'Acredita la entrega'},{id:'c',text:'Documenta la operación económica'}],correct:['c','b','a']};
 if(type==='journal')return{rows:4,accepted:[[['600',100,0],['472',7,0],['400',0,107]]]};
 if(type==='ledger'){
  const values={'Debe':0,'Haber':107,'Saldo deudor':0,'Saldo acreedor':107};
  return{fields:accountingDefaultFields(type).map(f=>({...f,correct:values[f.label.split(' | ').pop()]??0}))};
 }
 if(type==='trial_balance'){
  const values={'400 · Proveedores | Sumas Debe':0,'400 · Proveedores | Sumas Haber':107,'400 · Proveedores | Saldo deudor':0,'400 · Proveedores | Saldo acreedor':107,'572 · Bancos | Sumas Debe':107,'572 · Bancos | Sumas Haber':0,'572 · Bancos | Saldo deudor':107,'572 · Bancos | Saldo acreedor':0,'TOTAL | Sumas Debe':107,'TOTAL | Sumas Haber':107,'TOTAL | Saldo deudor':107,'TOTAL | Saldo acreedor':107};
  return{fields:accountingDefaultFields(type).map(f=>({...f,correct:values[f.label]??0}))};
 }
 if(type==='annual_accounts'){
  const values={'Balance de situación · Activo | Importe':5000,'Balance de situación · Patrimonio neto | Importe':2000,'Balance de situación · Pasivo | Importe':3000,'Pérdidas y ganancias · Ingresos | Importe':1000,'Pérdidas y ganancias · Gastos | Importe':700,'Pérdidas y ganancias · Resultado | Importe':300};
  return{fields:accountingDefaultFields(type).map(f=>({...f,correct:values[f.label]??0}))};
 }
 if(type==='xlsx_submission')return{fields:[{label:'Hoja1!B2',kind:'number',correct:7,tolerance:0.01},{label:'Hoja1!B3 | fórmula',kind:'text',accepted:['=B1+B2']}]};
 if(type==='docx_submission')return{fields:[{label:'Párrafo 1',kind:'text',accepted:['Factura nº F-2026-001']},{label:'Contiene',kind:'text',accepted:['Total de la factura: 107,00 €']}]};
 const examples={
  fields:{title:'Formulario de factura',prompt:'Completa una factura con base imponible de 100 € e IGIC del 7%.',data:{fields:[N('Base imponible (€)',100),N('Cuota IGIC (€)',7),N('Total factura (€)',107),S('Tipo impositivo',['0 %','3 %','7 %'],['7 %'])]}},
  cloze:{title:'Completar los huecos de una factura',prompt:'Completa los importes que faltan: base 100 €, IGIC 7 % y total.',data:{fields:[N('Cuota IGIC (€)',7),N('Total factura (€)',107)]}},
  classification:{title:'Clasificación de documentos comerciales',prompt:'Clasifica cada documento según su función dentro del ciclo de compra.',data:{fields:[S('Documento 1 · acredita la operación',['Factura','Pedido','Albarán'],['Factura']),S('Documento 2 · solicita bienes',['Factura','Pedido','Albarán'],['Pedido']),S('Documento 3 · acredita la recepción',['Factura','Pedido','Albarán'],['Albarán'])]}},
  matrix:{title:'Matriz de selección de proveedores',prompt:'Compara dos proveedores y selecciona el que ofrece menor precio sin superar cinco días de entrega.',data:{fields:[S('Proveedor A · ¿cumple el plazo máximo de 5 días?',['Sí','No'],['Sí']),S('Proveedor B · ¿cumple el plazo máximo de 5 días?',['Sí','No'],['No']),S('Proveedor elegido',['Proveedor A','Proveedor B'],['Proveedor A'])]}},
  document_form:{title:'Cumplimentación de factura',prompt:'Cumplimenta la factura F-2026-001 con base 100 €, IGIC 7 % y total 107 €.',data:{fields:[T('Número de factura',['F-2026-001']),T('Proveedor',['Suministros Atlántico, S. L.']),N('Base imponible (€)',100),N('IGIC (€)',7),N('Total (€)',107)]}},
  reconciliation:{title:'Conciliación bancaria',prompt:'El extracto refleja 1.200 €. Hay un cheque pendiente de cargo por 100 €. Calcula el saldo ajustado y compáralo con el saldo contable de 1.100 €.',data:{fields:[N('Saldo según extracto (€)',1200),N('Cheques pendientes (€)',100),N('Saldo ajustado (€)',1100),N('Saldo contable (€)',1100)]}},
  spreadsheet:{title:'Tabla de cálculo de factura',prompt:'Completa los valores de la tabla: base 100 €, tipo 7 %, cuota 7 € y total 107 €.',data:{fields:[N('Celda B2 · Base imponible (€)',100),N('Celda B3 · Cuota IGIC (€)',7),N('Celda B4 · Total (€)',107)]}},
  numeric_sequence:{title:'Cálculos encadenados',prompt:'Calcula la cuota de IGIC al 7 % sobre 100 €, el total y el cambio al pagar con 200 €.',data:{fields:[N('Paso 1 · Cuota IGIC (€)',7),N('Paso 2 · Total factura (€)',107),N('Paso 3 · Cambio (€)',93)]}},
  treasury:{title:'Previsión de tesorería',prompt:'Saldo inicial 500 €, cobros previstos 800 € y pagos previstos 650 €. Calcula el saldo final.',data:{fields:[N('Saldo inicial (€)',500),N('Cobros previstos (€)',800),N('Pagos previstos (€)',650),N('Saldo final (€)',650)]}},
  viability:{title:'Análisis de viabilidad',prompt:'Un proyecto prevé ingresos de 1.200 € y costes de 900 €. Calcula el resultado y el margen sobre ingresos.',data:{fields:[N('Ingresos (€)',1200),N('Costes (€)',900),N('Resultado (€)',300),N('Margen sobre ingresos (%)',25)]}},
  cash_flow:{title:'Estado de flujos de efectivo',prompt:'La explotación genera 500 €, la inversión supone -200 € y la financiación aporta 100 €. Calcula la variación neta.',data:{fields:[N('Flujo de explotación (€)',500),N('Flujo de inversión (€)',-200),N('Flujo de financiación (€)',100),N('Variación neta (€)',400)]}},
  inventory:{title:'Control de existencias',prompt:'El almacén comienza con 100 unidades, recibe 50 y expide 30. Calcula las existencias finales.',data:{fields:[N('Existencias iniciales (ud.)',100),N('Entradas (ud.)',50),N('Salidas (ud.)',30),N('Existencias finales (ud.)',120)]}},
  stock_valuation:{title:'Valoración de existencias',prompt:'Se compran 100 unidades a 2 € y 50 unidades a 2,40 €. Calcula el coste medio ponderado y valora 80 unidades finales.',data:{fields:[N('Coste medio ponderado (€/ud.)',2.1333333333,0.01),N('Valor de 80 unidades (€)',170.67,0.01)]}},
  tax_return:{title:'Liquidación de IGIC',prompt:'En este supuesto, el IGIC devengado es 70 € y el soportado deducible 35 €. Calcula el resultado.',data:{fields:[N('IGIC devengado (€)',70),N('IGIC soportado deducible (€)',35),N('Resultado de la liquidación (€)',35)]}},
  payroll:{title:'Cálculo de nómina simplificado',prompt:'Supuesto ficticio: salario bruto 1.500 €, deducción del trabajador 6,35 % y retención IRPF 10 %. Calcula deducciones y líquido.',data:{fields:[N('Salario bruto (€)',1500),N('Deducción SS (6,35 %) (€)',95.25),N('Retención IRPF (10 %) (€)',150),N('Líquido a percibir (€)',1254.75)]}},
  social_security:{title:'Cálculo de cuotas de Seguridad Social',prompt:'Supuesto simplificado: base de cotización 1.500 € y tipo empresarial indicado del 30 %. Calcula la cuota.',data:{fields:[N('Base de cotización (€)',1500),N('Tipo aplicado (%)',30),N('Cuota empresarial (€)',450)]}},
  finance:{title:'Cálculo de financiación',prompt:'Un préstamo de 1.000 € genera interés simple anual del 5 %. Calcula el interés y el total al cabo de un año.',data:{fields:[N('Principal (€)',1000),N('Tipo anual (%)',5),N('Interés (€)',50),N('Total (€)',1050)]}},
  budget:{title:'Desviaciones presupuestarias',prompt:'El presupuesto es 1.000 € y el gasto real 1.100 €. Calcula la desviación absoluta y porcentual.',data:{fields:[N('Presupuesto (€)',1000),N('Gasto real (€)',1100),N('Desviación (€)',100),N('Desviación (%)',10)]}},
  crm:{title:'Registro y clasificación de cliente',prompt:'Registra un cliente empresarial y clasifica su prioridad comercial.',data:{fields:[T('Razón social',['Comercial Tenerife, S. L.']),S('Segmento',['Empresa','Particular','Administración pública'],['Empresa']),S('Prioridad',['Alta','Media','Baja'],['Alta']),T('Próxima acción',['Enviar propuesta'])]}},
  document_register:{title:'Registro de entrada documental',prompt:'Registra la recepción de una factura ficticia de proveedor.',data:{fields:[T('Número de registro',['REG-2026-001']),S('Tipo de documento',['Factura','Pedido','Albarán'],['Factura']),T('Fecha de entrada',['02/12/2026']),T('Remitente',['Suministros Atlántico, S. L.'])]}}
 };
 if(examples[type])return examples[type].data;
 if(FT.includes(type))return{fields:[N('Resultado (€)',107),T('Documento',['Factura'])]};
 return blankData(type);
}
function typeExampleSpec(type){if(type==='aed')return aedSpec();
 const common={
 single:{title:'Cálculo del total de factura',prompt:'Base imponible 100 € e IGIC 7 %. ¿Cuál es el total?',feedback:'La cuota es 7 € y el total 107 €.',hints:['Calcula el 7 % de 100 €.','Suma la cuota a la base.']},
 multi:{title:'Documentos del ciclo de compra',prompt:'Selecciona los dos documentos que justifican una compra y su recepción.',feedback:'La factura documenta la operación y el albarán acredita la entrega.',hints:['Distingue documentos comerciales y laborales.']},
 truefalse:{title:'Aplicación del tipo impositivo',prompt:'En este supuesto, el 7 % de una base de 100 € equivale a una cuota de 7 €.',feedback:'Verdadero: 100 × 0,07 = 7.',hints:['Multiplica la base por 0,07.']},
 error_detection:{title:'Detección de errores en un asiento',prompt:'Revisa el asiento y selecciona los errores detectados.',feedback:'El asiento no cuadra y contiene una cuenta incorrecta. La fecha es correcta.',hints:['Comprueba Debe y Haber.','Contrasta las cuentas con la operación.']},
 document_choice:{title:'Identificación del documento de entrega',prompt:'¿Qué documento acredita que el proveedor ha entregado la mercancía?',feedback:'El albarán acredita la entrega o recepción.',hints:['No confundas pedido, factura y albarán.']},
 numeric:{title:'Cálculo de la cuota de IGIC',prompt:'Calcula el 7 % de una base imponible de 100 €. Introduce la cuota.',feedback:'100 × 0,07 = 7 €. Tolerancia: 0,01 €.',hints:['Convierte el porcentaje en 0,07.']},
 text:{title:'Identificación de documento comercial',prompt:'Escribe el nombre del documento que acredita la recepción de mercancías.',feedback:'La respuesta es albarán.',hints:['Acompaña a la mercancía entregada.']},
 open_response:{title:'Diferencia entre factura y albarán',prompt:'Explica la finalidad de la factura y del albarán, qué acredita cada uno y por qué no son intercambiables.',feedback:'Diferencia la justificación económica de la acreditación de la entrega.',hints:['Explica qué acredita la factura.','Explica qué acredita el albarán.']},
 ordering:{title:'Secuencia del proceso de compra',prompt:'Ordena las actuaciones desde la solicitud de ofertas hasta el registro de la factura.',feedback:'Solicitar ofertas, emitir pedido, recibir mercancía y registrar factura.',hints:['Las ofertas se solicitan antes del pedido.']},
 matching:{title:'Correspondencia de documentos comerciales',prompt:'Relaciona cada documento con su función en el ciclo de compra.',feedback:'Factura: operación económica. Albarán: entrega. Pedido: solicitud.',hints:['Piensa en el momento del proceso.']},
 journal:{title:'Asiento de compra con IGIC',prompt:'Registra una compra de mercaderías a crédito por 100 €, más IGIC del 7 %. Utiliza las cuentas del plan contable del ejercicio.',feedback:'Debe: 600, 100 €; 472, 7 €. Haber: 400, 107 €. Asiento cuadrado.',hints:['Calcula el IGIC.','Compra e IGIC soportado al Debe.','Deuda con proveedor al Haber.']},
 fields:{title:'Formulario de factura',prompt:'Completa una factura con base 100 € e IGIC del 7 %.',feedback:'Cuota 7 € y total 107 €.',hints:['Calcula la cuota antes del total.']},
 cloze:{title:'Completar los huecos de una factura',prompt:'Completa los importes que faltan: base 100 €, IGIC 7 % y total.',feedback:'Cuota 7 € y total 107 €.',hints:['La cuota es el 7 % de la base.']},
 classification:{title:'Clasificación de documentos comerciales',prompt:'Clasifica los documentos según su función en el ciclo de compra.',feedback:'Factura: operación; pedido: solicitud; albarán: recepción.',hints:['Distingue solicitud, entrega y facturación.']},
 matrix:{title:'Matriz de selección de proveedores',prompt:'Compara dos proveedores y selecciona el de menor precio que no supere cinco días de entrega.',feedback:'El proveedor A cumple el plazo máximo y es la opción admisible.',hints:['Comprueba el plazo y después el precio.']},
 document_form:{title:'Cumplimentación de factura',prompt:'Cumplimenta la factura F-2026-001 con base 100 €, IGIC 7 % y total 107 €.',feedback:'Comprueba datos identificativos y todos los importes.',hints:['No confundas base, cuota y total.']},
 ledger:{title:'Libro Mayor de proveedores',prompt:'Registra en la cuenta 400 · Proveedores una deuda de 107 € derivada de una compra a crédito.',feedback:'Haber 107 € y saldo acreedor 107 €.',hints:['Las deudas con proveedores aumentan por el Haber.']},
 reconciliation:{title:'Conciliación bancaria',prompt:'Extracto 1.200 €, cheque pendiente 100 €. Calcula el saldo ajustado y compáralo con el contable de 1.100 €.',feedback:'1.200 − 100 = 1.100 €, coincide con el saldo contable.',hints:['Resta el cheque pendiente.']},
 spreadsheet:{title:'Tabla de cálculo de factura',prompt:'Completa la tabla con base 100 €, IGIC 7 % y total 107 €.',feedback:'Cuota 7 € y total 107 €.',hints:['Comprueba las celdas de cuota y total.']},
 numeric_sequence:{title:'Cálculos encadenados',prompt:'Calcula IGIC 7 % sobre 100 €, el total y el cambio al pagar con 200 €.',feedback:'Cuota 7 €, total 107 € y cambio 93 €.',hints:['Cada resultado se utiliza en el siguiente paso.']},
 treasury:{title:'Previsión de tesorería',prompt:'Saldo inicial 500 €, cobros 800 € y pagos 650 €. Calcula el saldo final.',feedback:'500 + 800 − 650 = 650 €.',hints:['Suma cobros y resta pagos.']},
 viability:{title:'Análisis de viabilidad',prompt:'Ingresos 1.200 € y costes 900 €. Calcula resultado y margen sobre ingresos.',feedback:'Resultado 300 €; margen 25 %.',hints:['Divide el resultado entre los ingresos.']},
 cash_flow:{title:'Flujos de efectivo',prompt:'Explotación 500 €, inversión -200 € y financiación 100 €. Calcula la variación neta.',feedback:'500 − 200 + 100 = 400 €.',hints:['Suma algebraicamente los flujos.']},
 inventory:{title:'Movimientos de almacén',prompt:'Existencias iniciales 100, entradas 50 y salidas 30. Calcula las existencias finales.',feedback:'100 + 50 − 30 = 120 unidades.',hints:['Entradas suman y salidas restan.']},
 stock_valuation:{title:'Valoración de existencias',prompt:'100 unidades a 2 € y 50 unidades a 2,40 €. Calcula el coste medio ponderado y valora 80 unidades finales.',feedback:'Coste total 320 €, 150 unidades, coste medio 2,1333 € y valor final 170,67 €.',hints:['Calcula el coste total y divide por las unidades.']},
 tax_return:{title:'Liquidación de IGIC',prompt:'IGIC devengado 70 € y soportado deducible 35 €. Calcula el resultado.',feedback:'70 − 35 = 35 € a ingresar.',hints:['Resta el soportado deducible del devengado.']},
 payroll:{title:'Cálculo de nómina simplificado',prompt:'Supuesto ficticio: bruto 1.500 €, deducción SS 6,35 % e IRPF 10 %. Calcula deducciones y líquido.',feedback:'SS 95,25 €, IRPF 150 € y líquido 1.254,75 €. Porcentajes didácticos.',hints:['Calcula cada deducción sobre el bruto.']},
 social_security:{title:'Cuotas de Seguridad Social',prompt:'Supuesto simplificado: base 1.500 € y tipo empresarial indicado del 30 %. Calcula la cuota.',feedback:'1.500 × 0,30 = 450 €. Tipo ficticio del supuesto.',hints:['Multiplica la base por 0,30.']},
 finance:{title:'Cálculo de financiación',prompt:'Préstamo de 1.000 € con interés simple anual del 5 %. Calcula interés y total al año.',feedback:'Interés 50 € y total 1.050 €.',hints:['Capital × tipo × tiempo.']},
 trial_balance:{title:'Balance de comprobación',prompt:'Completa el balance de comprobación de las cuentas 400 · Proveedores y 572 · Bancos.',feedback:'Sumas Debe y Haber 107 €. Bancos saldo deudor 107 € y Proveedores acreedor 107 €.',hints:['Distingue sumas y saldos.']},
 annual_accounts:{title:'Cuentas anuales: balance y resultado',prompt:'Activo 5.000 €, patrimonio neto 2.000 €, pasivo 3.000 €, ingresos 1.000 € y gastos 700 €. Completa las magnitudes.',feedback:'Activo = patrimonio neto + pasivo; resultado = 300 €.',hints:['Comprueba la ecuación patrimonial.']},
 budget:{title:'Desviaciones presupuestarias',prompt:'Presupuesto 1.000 € y gasto real 1.100 €. Calcula desviación absoluta y porcentual.',feedback:'Desviación 100 € y 10 %.',hints:['Resta y divide por el presupuesto.']},
 crm:{title:'Registro y clasificación de cliente',prompt:'Registra un cliente empresarial y clasifica su prioridad comercial.',feedback:'Identifica empresa, segmento, prioridad y siguiente acción.',hints:['Usa los valores permitidos en los desplegables.']},
 document_register:{title:'Registro de entrada documental',prompt:'Registra la recepción de una factura ficticia de proveedor.',feedback:'Identifica número, tipo, fecha y remitente.',hints:['Usa un identificador de registro único.']},
 xlsx_submission:{title:'Entrega de hoja de cálculo XLSX',prompt:'Crea una hoja con base en B1, IGIC en B2 y total en B3. Guarda y entrega el XLSX; se comprobarán el valor de B2 y la fórmula de B3.',feedback:'La cuota es 7 €; la comprobación se hace sobre valores guardados en el archivo entregado.',hints:['Guarda el archivo después de recalcular.','Comprueba las referencias de celda.']},
 docx_submission:{title:'Entrega de documento Word DOCX',prompt:'Crea un DOCX con el título Factura nº F-2026-001 y una línea Total de la factura: 107,00 €. Guarda y entrega el archivo.',feedback:'Se comprueba el texto extraído, no la maquetación.',hints:['Incluye el título como primer párrafo.','Respeta el importe indicado.']}
 };
 return common[type]||{title:'Ejemplo · '+(TYPES[type]||type),prompt:'Resuelve la actividad y completa los campos solicitados.',feedback:'Revisa los resultados y contrástalos con el supuesto.',hints:['Lee el enunciado antes de responder.']};
}
function typeExampleActivity(type){
 if(!Object.hasOwn(TYPES,type))throw Error('Tipo de ejercicio no admitido.');
 const spec=typeExampleSpec(type),q={...newItem(type),id:'demo-'+type,title:spec.title,moduleCode:'0441',moduleName:'Técnica Contable · ejemplos',unit:'Galería de tipos de ejercicio',ra:'RA-DEMO',ce:'CE-DEMO',author:'AulaFP360 · ejemplo didáctico',license:'CC BY-SA 4.0',version:'1.0',prompt:spec.prompt,hints:clone(spec.hints),feedback:spec.feedback,data:typeExampleData(type),editorial:{...editorialDefaults(),justification:'Ejemplo didáctico para mostrar la interacción del tipo.',objectives:'Comprender el funcionamiento del tipo de actividad.',methodology:'Resolución individual con autocorrección cuando el tipo lo permite.',instructions:'Lee el enunciado y completa la interacción.',bibliography:'Supuesto ficticio elaborado para la demostración.'}};
 const errors=validate(q);if(errors.length)throw Error(type+' · '+errors.join('; '));return q;
}
function typeTemplateFromExample(type){
 const q=typeExampleActivity(type),spec=typeExampleSpec(type);
 return{schemaVersion:TYPE_TEMPLATE_VERSION,kind:TYPE_TEMPLATE_KIND,id:'ejemplo-'+type,name:spec.title,description:'Plantilla demostrativa del tipo '+TYPES[type]+'. Puedes modificar el enunciado y los datos de corrección antes de utilizarla.',type,version:'1.0',title:q.title,prompt:q.prompt,hints:clone(q.hints),feedback:q.feedback,difficulty:'media',partial:false,data:clone(q.data),editorial:{justification:q.editorial.justification,objectives:q.editorial.objectives,methodology:q.editorial.methodology,instructions:q.editorial.instructions,bibliography:q.editorial.bibliography}};
}
function typeTemplateSafe(value,depth=0){
 if(depth>12)throw Error('La plantilla supera la profundidad máxima.');
 if(value===null||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value))return true;
 if(typeof value==='string'){if(value.length>12000)throw Error('Texto demasiado largo.');return true}
 if(Array.isArray(value)){if(value.length>500)throw Error('Lista demasiado extensa.');value.forEach(x=>typeTemplateSafe(x,depth+1));return true}
 if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype)throw Error('La plantilla solo puede contener datos JSON simples.');
 for(const [k,v] of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(k)||/^(script|html|javascript|on[a-z]+)$/i.test(k))throw Error('Clave no permitida: '+k);if(k.length>120)throw Error('Clave demasiado larga.');typeTemplateSafe(v,depth+1)}
 return true;
}
function typeTemplateErrors(t){
 const e=[];if(!t||typeof t!=='object'||Array.isArray(t))return['La plantilla debe ser un objeto JSON.'];const allowedKeys=['schemaVersion','kind','id','name','description','type','version','title','prompt','hints','feedback','difficulty','partial','data','editorial'];for(const k of Object.keys(t))if(!allowedKeys.includes(k))e.push('Campo no admitido en una plantilla: '+k);
 if(t.schemaVersion!==TYPE_TEMPLATE_VERSION)e.push('schemaVersion debe ser 1.0.');
 if(t.kind!==TYPE_TEMPLATE_KIND)e.push('kind debe ser aulafp360.type-template.');
 if(!safeId(t.id))e.push('Identificador no válido.');
 if(!string(t.name)||t.name.length>120)e.push('Nombre obligatorio (máximo 120 caracteres).');
 if(!string(t.description)||t.description.length>1000)e.push('Descripción obligatoria (máximo 1.000 caracteres).');
 if(!Object.hasOwn(TYPES,t.type))e.push('Tipo no admitido por esta versión: '+String(t.type));
 if(!string(t.title)||t.title.length>250)e.push('Título de actividad obligatorio (máximo 250 caracteres).');
 if(!string(t.prompt)||t.prompt.length>6000)e.push('Enunciado obligatorio (máximo 6.000 caracteres).');
 if(!Array.isArray(t.hints)||t.hints.length>20||!t.hints.every(x=>typeof x==='string'&&x.length<=1000))e.push('Pistas no válidas (máximo 20).');
 if(!string(t.feedback)||t.feedback.length>5000)e.push('Retroalimentación obligatoria (máximo 5.000 caracteres).');
 if(!['baja','media','alta'].includes(t.difficulty))e.push('Dificultad no válida.');
 if(typeof t.partial!=='boolean')e.push('partial debe ser booleano.');
 if(typeof t.version!=='string'||t.version.length>32)e.push('Versión no válida.');
 if(!t.data||typeof t.data!=='object'||Array.isArray(t.data))e.push('Falta el objeto data.');
 if(t.editorial!==undefined&&(!t.editorial||typeof t.editorial!=='object'||Array.isArray(t.editorial)||Object.entries(t.editorial).some(([k,v])=>!['justification','objectives','methodology','instructions','bibliography'].includes(k)||typeof v!=='string'||v.length>3000)))e.push('Bloque editorial no válido.');
 try{typeTemplateSafe(t)}catch(x){e.push(x.message)}
 if(!e.length){
  const q={...newItem(t.type),id:'template-validation',title:t.title,moduleCode:'0441',moduleName:'Módulo de validación',ra:'RA-DEMO',ce:'CE-DEMO',prompt:t.prompt,hints:clone(t.hints),feedback:t.feedback,difficulty:t.difficulty,partial:t.partial,data:clone(t.data)};
  e.push(...validate(q).map(x=>'Datos incompatibles con '+t.type+': '+x));
 }
 return [...new Set(e)];
}
function typeTemplateNormalize(t){const errors=typeTemplateErrors(t);if(errors.length)throw Error(errors.join('\n'));return clone(t)}
function importTypeTemplates(raw){
 let rows;if(raw?.kind===TYPE_TEMPLATE_KIND)rows=[raw];
 else if(raw?.schemaVersion===TYPE_TEMPLATE_VERSION&&raw?.kind===TYPE_TEMPLATE_PACK_KIND&&Array.isArray(raw.templates)&&raw.templates.length>=1&&raw.templates.length<=50)rows=raw.templates;
 else throw Error('Archivo incompatible. Se espera una plantilla individual o un paquete AulaFP360 v1.0.');
 if(rows.length>50)throw Error('El paquete supera el máximo de 50 plantillas.');
 DB.typeTemplates=Array.isArray(DB.typeTemplates)?DB.typeTemplates:[];
 const added=[],skipped=[],errors=[];
 for(const rawTemplate of rows){try{const t=typeTemplateNormalize(rawTemplate),old=DB.typeTemplates.find(x=>x.id===t.id);if(old){if(JSON.stringify(old)===JSON.stringify(t))skipped.push(t.name);else errors.push(t.name+': ya existe un identificador distinto ('+t.id+').');continue}DB.typeTemplates.push(t);added.push(t.name)}catch(e){errors.push((rawTemplate?.name||rawTemplate?.id||'Plantilla')+': '+e.message)}}
 if(added.length)persist();return{added,skipped,errors};
}
function typeTemplateExport(id){const t=DB.typeTemplates.find(x=>x.id===id);if(!t)throw Error('Plantilla no encontrada.');dl(safeName(t.id)+'.json',JSON.stringify(t,null,2))}
function typeTemplateExportAll(){const templates=DB.typeTemplates||[];if(!templates.length)throw Error('No hay plantillas importadas para exportar.');dl('AulaFP360-mis-plantillas.json',JSON.stringify({schemaVersion:TYPE_TEMPLATE_VERSION,kind:TYPE_TEMPLATE_PACK_KIND,templates},null,2))}
function typeTemplateExportExamples(){const templates=Object.keys(TYPES).map(type=>typeTemplateFromExample(type));dl('AulaFP360-ejemplos-todos-los-tipos.json',JSON.stringify({schemaVersion:TYPE_TEMPLATE_VERSION,kind:TYPE_TEMPLATE_PACK_KIND,templates},null,2))}
function typeTemplateDelete(id){const t=DB.typeTemplates.find(x=>x.id===id);if(!t)return;if(!confirm('¿Eliminar la plantilla importada «'+t.name+'»? Las actividades ya creadas no se modificarán.'))return;DB.typeTemplates=DB.typeTemplates.filter(x=>x.id!==id);persist();render()}
function typeTemplateApply(id){
 const t=DB.typeTemplates.find(x=>x.id===id);if(!t||!edit||edit.type!==t.type){notify('Selecciona primero el tipo compatible de la actividad.');return}
 if(!confirm('¿Aplicar «'+t.name+'»? Se sustituirán el título, enunciado, pistas, solución y datos de interacción del borrador actual.'))return;
 edit.title=t.title;edit.prompt=t.prompt;edit.hints=clone(t.hints);edit.feedback=t.feedback;edit.difficulty=t.difficulty;edit.partial=t.partial;edit.data=clone(t.data);
 const e=t.editorial||{};edit.editorial={...editorialDefaults(),justification:e.justification||'',objectives:e.objectives||'',methodology:e.methodology||'',instructions:e.instructions||'',bibliography:e.bibliography||''};
 editor();notify('Plantilla aplicada. Revisa currículo, solución, documentación y derechos antes de guardar.');
}
function typeTemplateEditorControls(q){
 if(!q.type)return'<p class="muted">Selecciona primero el tipo de actividad para ver sus plantillas importadas.</p>';
 const templates=(DB.typeTemplates||[]).filter(t=>t.type===q.type);if(!templates.length)return'<p class="muted">No hay plantillas importadas de este tipo. Puedes incorporarlas en Plantillas y ejemplos.</p>';
 return'<div class="notice"><b>Plantillas importadas · '+esc(TYPES[q.type])+'</b><div class="row"><select id="typeTemplateChoice">'+templates.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+' · v'+esc(t.version)+'</option>').join('')+'</select><button onclick="typeTemplateApply($(\'typeTemplateChoice\').value)">Aplicar plantilla</button></div></div>';
}
function typeExamplePackage(type){
 const q=typeExampleActivity(type),p={...clone(BASE.project),coverageVersion:0,stageCoverageVersion:0,curriculum:null,planning:null,primaryRAs:[],kind:'portfolio',supervised:false,title:'Ejemplo · '+q.title,moduleCode:q.moduleCode,moduleName:q.moduleName,stages:[{...newStage('assessment'),pool:[q.id],count:1,hints:true,showSolutions:true}]};
 return build(p,[q],[]);
}
function typeExamplePreview(type){
 try{const q=typeExampleActivity(type),pack=typeExamplePackage(type),summary='<p><b>'+esc(TYPES[type])+' · '+esc(q.title)+'</b></p><p>'+esc(q.prompt)+'</p><details><summary>Solución docente y retroalimentación</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(editorialSolution(q))+'</pre><p>'+esc(q.feedback)+'</p></details><p class="muted">Ejemplo ficticio e interactivo. No se incorpora al banco ni registra entregas.</p>';modal('Ejemplo de ejercicio · '+TYPES[type],summary+'<iframe title="Ejemplo interactivo '+esc(TYPES[type])+'" sandbox="allow-scripts allow-downloads allow-modals" style="width:100%;height:62vh;border:0" srcdoc="'+esc(runtimeHTML(pack,'offline'))+'"></iframe>')}catch(e){notify(e.message)}
}
function typeTemplateDownloadExample(type){try{const t=typeTemplateFromExample(type);dl(safeName(t.id)+'.json',JSON.stringify(t,null,2))}catch(e){notify(e.message)}}
function typeTemplateImportClick(){$('typeTemplateFile').click()}
function typeTemplateFileChange(){
 const f=$('typeTemplateFile').files[0];if(!f)return;
 (async()=>{try{if(f.size>1000000)throw Error('El archivo supera el límite de 1 MB.');const raw=JSON.parse(await f.text()),r=importTypeTemplates(raw);render();notify(r.added.length+' plantillas incorporadas'+(r.skipped.length?' · '+r.skipped.length+' ya existían':'')+(r.errors.length?' · Errores: '+r.errors.slice(0,4).join(' | '):''))}catch(e){notify('No se han podido importar las plantillas: '+e.message)}finally{$('typeTemplateFile').value=''}})();
}
function renderTypeTemplates(){
 const imported=DB.typeTemplates||[],examples=Object.entries(TYPES).map(([type,label])=>'<div class="step"><b>'+esc(label)+'</b><div class="muted">'+esc(type)+'</div><p>'+esc(typeExampleSpec(type).title)+'</p><div class="row"><button onclick="typeExamplePreview('+js(type)+')">Probar ejemplo</button><button onclick="typeTemplateDownloadExample('+js(type)+')">Descargar plantilla JSON</button></div></div>').join('');
 const custom=imported.length?imported.map(t=>'<div class="fileline"><span class="pill">'+esc(t.type)+'</span><div class="name"><b>'+esc(t.name)+'</b><div class="muted">'+esc(t.description)+' · v'+esc(t.version)+'</div></div><button onclick="typeTemplateExport('+js(t.id)+')">Exportar</button><button class="danger" onclick="typeTemplateDelete('+js(t.id)+')">Eliminar</button></div>').join(''):empty('Todavía no has importado plantillas propias.');
 const actions='<button onclick="typeTemplateGuideDownload()">Descargar guía de compatibilidad</button><button onclick="typeTemplateExportExamples()">Descargar ejemplos de todos los tipos</button><button onclick="typeTemplateExportAll()" '+(imported.length?'':'disabled')+'>Exportar mis plantillas</button><button class="primary" onclick="typeTemplateImportClick()">Importar plantillas JSON</button>';
 return head('Plantillas y ejemplos de ejercicios','Importa bases reutilizables y prueba los tipos de interacción disponibles.',actions)+aedCatalogHTML()+
 '<div class="card"><h2>Importación de plantillas</h2><p>Admite una plantilla o un paquete JSON AulaFP360 v1.0. Cada plantilla debe utilizar un tipo de interacción ya implementado y superar la validación de sus datos de corrección. No se ejecuta código importado.</p><p><b>Para utilizar una plantilla:</b> abre el Banco de actividades, crea una actividad, selecciona módulo, RA, CE y tipo; después podrás aplicar la plantilla desde el editor.</p><p class="muted">Cada actividad conserva su propia identificación curricular, autoría y declaración de derechos.</p></div>'+
 '<div class="card"><h2>Mis plantillas importadas · '+imported.length+'</h2>'+custom+'</div>'+
 '<div class="card"><h2>Galería de ejemplos · '+Object.keys(TYPES).length+' tipos</h2><p class="muted">Cada ejemplo se abre en una vista interactiva aislada. Puedes descargar su plantilla JSON, modificarla e importarla de nuevo.</p><div class="grid">'+examples+'</div></div>';
}
function typeTemplateGuideDownload(){dl('Guia-compatibilidad-plantillas-AulaFP360.md',TYPE_TEMPLATE_GUIDE,'text/markdown;charset=utf-8')}
document.body.insertAdjacentHTML('beforeend','<input type="file" id="typeTemplateFile" accept=".json,application/json" hidden>');
$('typeTemplateFile').onchange=typeTemplateFileChange;
