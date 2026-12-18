'use strict';
// Situaciones independientes de la liquidación del período activo. No representan antecedentes reales.
const mailTypes={
 VC:'Vista de Cargo',AISC:'Auto Inicial de Sumario Contravencional',RD:'Resolución Determinativa',
 RS:'Resolución Sancionatoria',PIET:'Proveído de Inicio de Ejecución Tributaria',AM:'Auto de Multa',
 RAR:'Resolución Administrativa de Rectificatoria',RFS:'Resolución Final de Sumario',
 RA:'Resolución Administrativa',ACC:'Auto de Conclusión por Condonación',AVISO:'Aviso electrónico'
};
const mailboxExamples=(()=>{
 const examples=[];
 function add(nit,type,number,state,act,sent,expires,form,period,amount,text,decision,prompt,annex){
  examples.push({nit,type,id:'a'+number,number:'SIM-'+number,subject:mailTypes[type],state,form,period,
   source:fichas.find(p=>p.id===nit).fiscal,amount,act:act+'T09:06',sent:sent+'T10:48',expires:expires?expires+'T16:30':'',
   text,decision,prompt,annex});
 }
 add('1','VC','26101','No leído','2026-12-07','2026-12-09','2026-12-18','200 · IVA','Agosto 2026',31200,
 'La verificación del crédito fiscal del periodo agosto de 2026 identificó dos facturas de compra por Bs 4.000,00. En la factura 118 no se acreditó la relación del consumo con la actividad de venta de material de escritorio. Para la factura 214 se presentó la constancia de recepción de los archivadores.',
 'Del importe observado se respaldaron Bs 1.600,00. La diferencia de Bs 2.400,00 representa en el ejercicio Bs 312,00 de crédito fiscal observado. Se pone el detalle en conocimiento del contribuyente para la presentación de descargos.',
 '¿Cuál de las dos facturas sigue observada y cómo se obtiene el importe de Bs 312,00?',
 {title:'Facturas observadas',head:['Factura','Importe (Bs)','Descargo (Bs)','Sin respaldo (Bs)'],rows:[['118','2.400,00','0,00','2.400,00'],['214','1.600,00','1.600,00','0,00'],['Total','4.000,00','1.600,00','2.400,00']]});
 add('1','AISC','26102','Notificado','2026-11-09','2026-11-10','2026-11-19','400 · IT','Junio 2026',42000,
 'Se revisó la declaración del Impuesto a las Transacciones de junio de 2026. El importe declarado fue de Bs 620,00 y el comprobante de pago asociado acredita Bs 200,00.',
 'Se inicia el sumario del ejercicio por presunta omisión de pago. El saldo observado es de Bs 420,00. Se incorpora el comprobante parcial al expediente para la revisión de los descargos.',
 '¿El contribuyente omitió presentar la declaración o dejó pendiente parte del pago?');
 add('1','RS','26103','Leído','2026-10-07','2026-10-09','2026-10-20','RCV','Enero a marzo de 2026',43557,
 'Revisado el Auto Inicial de Sumario Contravencional SIM-26080, se observó la presentación fuera de plazo de la modificación del Registro de Compras y Ventas de enero, febrero y marzo. La documentación incorporada al caso incluye tres comprobantes de pago.',
 'Se tiene por pagada la sanción de Bs 435,57 del presente caso y se dispone el archivo de los antecedentes. Los comprobantes corresponden únicamente a los periodos señalados.',
 '¿Qué parte de esta resolución permite saber si todavía existe un saldo pendiente?',
 {title:'Detalle de los pagos acreditados',head:['Periodo','Registro','Fecha de pago','Pagado (Bs)'],rows:[['Enero','RCV','05/10/2026','145,19'],['Febrero','RCV','05/10/2026','145,19'],['Marzo','RCV','05/10/2026','145,19'],['Total','','','435,57']]});
 add('1','RAR','26104','Vencido','2026-09-01','2026-09-03','2026-09-14','200 · IVA','Abril 2026',null,
 'Se revisó la solicitud de rectificación del formulario 200 por una compra registrada dos veces. La factura 94 figura tanto en la carga manual como en el detalle importado.',
 'Se acepta la solicitud del ejercicio respecto al periodo de abril. Se identifica como antecedente el registro duplicado. Los demás periodos quedan fuera de esta resolución.',
 '¿Qué documento y qué periodo corresponden a la solicitud?');
 add('2','PIET','26201','No leído','2026-12-01','2026-12-02','2026-12-11','400 · IT','Mayo y junio de 2026',79500,
 'Se identificaron dos declaraciones juradas presentadas con saldos pendientes de pago. En mayo se declaró la venta de licencias de software y en junio la prestación de servicios de soporte. Los importes del cuadro corresponden a saldos sin actualización.',
 'Se comunica el inicio de la ejecución tributaria del caso por el saldo de los títulos detallados. Al revisar el expediente deben considerarse los pagos parciales que tengan respaldo.',
 '¿Por qué el saldo de este documento puede existir aunque ambos formularios estén presentados?',
 {title:'Títulos de ejecución del caso',head:['Formulario','Periodo','N.º de orden','Saldo (Bs)'],rows:[['400','05/2026','SIM-5521','315,00'],['400','06/2026','SIM-5522','480,00'],['Total','','','795,00']]});
 add('2','AISC','26202','Leído','2026-09-07','2026-09-08','2026-09-17','200 · IVA','Abril 2026',85000,
 'De la revisión del formulario 200 de abril se advierte una diferencia entre el saldo declarado y los pagos acreditados por la empresa. El caso incluye una boleta de pago correspondiente a otro periodo.',
 'Se inicia el sumario por presunta omisión de pago de Bs 850,00. La boleta aportada corresponde a marzo y queda pendiente la verificación del pago de abril.',
 '¿Qué dato de la boleta permite determinar a qué obligación se aplicó el pago?');
 add('3','ACC','26301','Notificado','2026-11-04','2026-11-05','','400 · IT','Septiembre 2024',null,
 'Consta en el expediente de práctica una resolución sancionatoria por el periodo septiembre de 2024 y una constancia de inclusión en la condonación prevista para este supuesto.',
 'Se declara extinguida por condonación la obligación individualizada en este auto. Se dispone el cierre del expediente y el levantamiento de las medidas vinculadas exclusivamente a dicha obligación.',
 '¿A qué periodo alcanza el auto de conclusión y qué ocurre con el expediente?');
 add('3','RA','26302','Vencido','2026-08-12','2026-08-14','2026-08-21','Facturación','Marzo 2026',null,
 'En la revisión del acta de infracción por falta de emisión de factura se advirtió que la dirección del establecimiento registrada en el acta no corresponde al punto de venta verificado.',
 'Se anula el acta identificada en el expediente de práctica y se remiten los antecedentes al área de fiscalización para su revisión.',
 '¿Qué documento quedó anulado y cuál fue la observación?');
 add('3','AM','26303','Leído','2026-07-09','2026-07-10','2026-07-21','RCV','Febrero 2026',15500,
 'El expediente documenta un incumplimiento formal relacionado con el envío del registro de compras de febrero. El importe asignado al caso se detalla en el cuadro precedente.',
 'Se establece la multa simulada de Bs 155,00 por el incumplimiento descrito. El monto se ha fijado para el ejercicio.',
 '¿El importe corresponde a una multa o al impuesto del mes?');
 add('4','RD','26401','No leído','2026-12-04','2026-12-07','2026-12-16','200 · IVA','Julio 2026',65000,
 'La orden de verificación SIM-410 alcanza el crédito fiscal IVA de julio. De acuerdo con la Vista de Cargo SIM-408, se observó una compra de Bs 5.000,00. Los documentos presentados no respaldan el vínculo de la factura con la venta de equipos informáticos.',
 'Se determina en el expediente académico una diferencia de Bs 650,00 en el IVA del periodo verificado. El cuadro del caso considera únicamente la diferencia de impuesto.',
 '¿Qué antecedente se menciona y sobre qué impuesto se determinó la diferencia?');
 add('4','RAR','26402','Leído','2026-10-02','2026-10-05','2026-10-14','400 · IT','Junio 2026',null,
 'Se solicitó rectificar las ventas declaradas por la duplicación de una factura por la venta de dos monitores. El reporte de facturación acredita una única emisión.',
 'Se acepta la rectificación solicitada en el caso. La documentación de respaldo se incorpora al expediente de junio.',
 '¿Qué reporte permite comprobar la duplicación?');
 add('5','RFS','26501','Notificado','2026-12-02','2026-12-03','','610 · RC-IVA','Julio a septiembre de 2026',null,
 'En el sumario por una presunta falta de presentación se incorporó el comprobante del formulario 610 del tercer trimestre. Su número de orden coincide con los datos de la profesional y el periodo observado.',
 'Se tienen por suficientes los antecedentes del ejercicio y se dispone el cierre del sumario. El comprobante queda incluido en el expediente.',
 '¿Qué tres meses corresponden al trimestre y qué documento respaldó la presentación?');
 add('5','AISC','26502','No leído','2026-12-10','2026-12-11','2026-12-21','400 · IT','Agosto 2026',24000,
 'En la revisión de agosto se identificó una declaración por servicios profesionales cuyo saldo a pagar no registra un comprobante asociado.',
 'Se inicia el sumario del ejercicio por presunta omisión de pago. Queda pendiente contrastar el número de orden con la boleta de pago del periodo.',
 '¿A qué formulario debes vincular la boleta?');
 return examples;
})();
const noticeExamples=(()=>{
 const tech='Gerencia de Tecnologías de Información y Comunicación',dept='Departamento de Investigación y Desarrollo';
 const templates={
  encuesta:['Oficina Central','Tu opinión es importante. Participa en la Encuesta Nacional sobre tu Experiencia Tributaria',
   'Queremos conocer tu experiencia al utilizar la Oficina Virtual Tributaria. Nos interesa saber cuánto tiempo dedicas a identificar tus obligaciones y qué pasos resultan más difíciles.',
   'Para esta actividad, comenta en clase qué parte del proceso simplificarías y por qué. La encuesta es ilustrativa.'],
  experiencia:['Encuesta Nacional','Encuesta sobre tu experiencia con los servicios en línea',
   'Te invitamos a compartir tu experiencia al consultar facturas y declaraciones del periodo. La participación en esta actividad es voluntaria.',
   'Identifica un trámite que puedes realizar en línea y explica a un compañero cómo lo ubicarías.'],
  regularizar:['','Declaraciones juradas pendientes de regularización',
   'En el seguimiento de obligaciones se identificaron formularios pendientes de regularización en el periodo indicado. Consulta el detalle del contribuyente y revisa los comprobantes disponibles.',
   'Contrasta el formulario y periodo del aviso con el extracto de declaraciones juradas del caso. Si cuentas con el respaldo, verifica su número de orden.'],
  falta:[tech,'Solicitud de presentación de formularios pendientes',
   'En el reporte de obligaciones del caso figura una declaración jurada sin presentar. La observación corresponde al formulario y periodo señalados en este aviso.',
   'Ingresa a Declaración Jurada y consulta las obligaciones pendientes. Comprueba si existe una declaración presentada para el mismo periodo.'],
  rcv:[dept,'Observaciones identificadas en el Registro de Compras y Ventas',
   'El detalle de compras del periodo presenta una diferencia entre el importe registrado y la factura del proveedor. Verifica el número de factura, la fecha y el importe sujeto a crédito fiscal.',
   'Compara el registro de compras con el documento de respaldo antes de revisar el formulario 200.'],
  cobro:['Persuasión','Aviso de persuasión por deuda tributaria',
   'El expediente registra un saldo pendiente de pago. Antes de la derivación del caso al área jurídica, revisa los pagos realizados y los comprobantes asociados a la declaración.',
   'Verifica si el número de orden y el periodo de cada comprobante coinciden con la obligación observada.'],
  rechazo:['','Trámite de modificación rechazado',
   'La solicitud de cambio de domicilio fiscal del ejemplo fue rechazada porque el documento de respaldo corresponde a una dirección diferente de la consignada en el trámite.',
   'Consulta el domicilio vigente en la información del contribuyente. Los datos registrados se mantienen sin cambios.'],
  act:[tech,'Actualización de actividades económicas · RNC',
   'Te invitamos a revisar la información de tus actividades económicas y datos de contacto registrados en el Registro Nacional de Contribuyentes.',
   'En Información del Contribuyente identifica la actividad principal y las obligaciones asignadas al NIT.'],
  vence:[dept,'Recordatorio de vencimientos mensuales',
   'Se recuerda la revisión de las obligaciones del periodo. Comprueba que las ventas facturadas coincidan con el registro del mes y revisa el estado de cada declaración.',
   'Distingue entre el comprobante de presentación y el comprobante de pago.'],
  anual:[dept,'Vencimiento IUE · Cierre a diciembre',
   'La empresa del ejemplo tiene cierre contable en diciembre. Revisa la documentación del cierre y las obligaciones anuales de su ficha del RNC.',
   'Identifica el formulario anual y diferencia esta obligación de las declaraciones mensuales.'],
  prof:[dept,'Recordatorio trimestral para profesionales independientes',
   'Revisa la información del trimestre, las facturas de respaldo del formulario 110 y los antecedentes de la declaración del formulario 610.',
   'Identifica en la ficha del RNC qué obligación se presenta por trimestre.']
 };
 const out=[];
 function avisos(nit,list){
  for(const [name,date,period='',form='',unread=false,amount=null] of list){
   const [src,title,text,decision]=templates[name],id='v'+nit+date.slice(0,5).replaceAll('-','');
   out.push({id,nit,type:'AVISO',topic:name,number:'SIM-'+id.slice(1),source:src||fichas.find(p=>p.id===nit).fiscal,
    subject:title+(['rcv','vence'].includes(name)?' · '+period:''),sent:'2026-'+date.replace(' ','T'),
    period,form,amount,text,decision,act:'',expires:'',state:unread?'No leído':'Leído',prompt:''});
  }
 }
 avisos('1',[
  ['encuesta','12-07 16:14','','',true],['falta','12-03 09:38','Septiembre 2026','400 · IT',true],
  ['experiencia','11-24 19:30'],['rcv','11-14 18:03','Agosto 2026','RCV'],
  ['act','10-21 16:44'],['regularizar','10-10 10:12','Julio 2026','200 · IVA'],
  ['vence','09-04 15:10','Agosto 2026','200 y 400'],['rcv','08-27 09:24','Julio 2026','RCV'],
  ['vence','07-06 08:20','Junio 2026','200 y 400'],['rcv','06-29 12:00','Mayo 2026','RCV'],
  ['anual','04-13 10:27','Gestión 2025','500 · IUE'],['vence','03-06 12:01','Febrero 2026','200 y 400']]);
 avisos('2',[
  ['cobro','11-23 17:22','Mayo y junio de 2026','400 · IT',true,79500],['regularizar','11-18 09:20','Septiembre 2026','200 · IVA',true],
  ['cobro','10-26 08:35','Mayo y junio de 2026','400 · IT',false,79500],['falta','09-14 15:54','Julio 2026','200 · IVA'],
  ['rcv','09-09 14:21','Junio 2026','RCV'],['act','08-03 16:34'],['encuesta','05-11 12:00']]);
 avisos('3',[
  ['rechazo','12-08 14:48','','',true],['act','12-02 17:41'],['regularizar','11-20 10:08','Septiembre 2026','200 y 400'],
  ['falta','11-04 15:51','Agosto 2026','400 · IT'],['vence','09-08 09:49','Agosto 2026','200 y 400'],
  ['rcv','07-22 11:18','Mayo 2026','RCV'],['anual','04-21 16:02','Gestión 2025','500 · IUE']]);
 avisos('4',[
  ['rcv','12-10 16:15','Julio 2026','RCV',true],['experiencia','11-30 10:39'],['falta','10-13 08:33','Agosto 2026','200 · IVA'],
  ['rechazo','08-19 16:53'],['act','06-18 15:13'],['anual','04-06 10:27','Gestión 2025','500 · IUE']]);
 avisos('5',[
  ['prof','12-15 11:14','Octubre a diciembre de 2026','110 y 610',true],['encuesta','12-09 13:34','','',true],
  ['rcv','11-16 10:38','Septiembre 2026','RCV'],['prof','10-06 09:08','Julio a septiembre de 2026','110 y 610'],
  ['vence','09-10 13:35','Agosto 2026','200 y 400'],['act','07-10 17:03']]);
 return out;
})();
