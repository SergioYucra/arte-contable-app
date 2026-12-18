'use strict';
// Un ejercicio anual o trimestral por NIT y período, separado de los meses del RCV.
const tributario=(()=>{
 const nav=[['GESTIÓN DE FORMULARIO 110',[['anexos','Formulario 110 Anexo F. 610','file'],['viatico','Formulario 110 Refrigerio-Viático','bill']]],['CONSULTAS',[['consultaRC','Consulta de Facturas de Compra','archive']]]];
 const titles={dep:'Régimen Complementario al Impuesto al Valor Agregado (RC-IVA)',indep:'RC-IVA',anexos:'Formulario 110 Anexo Formulario 610',nuevo110:'Formulario 110 Anexo Formulario 610',compras110:'Registro de facturas · Formulario 110',f610:'Formulario 610 · Contribuyente directo',viatico:'Formulario 110 Refrigerio-Viático',consultaRC:'Consulta de Facturas de Compra'};
 const monthsAll=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
 const quarters=['03','06','09','12'],years=['2025','2026'];
 const trim=q=>monthsAll.slice(+q-3,+q);
 const dateFor=a=>a==='12'?'12/01/2027':'12/'+String(+a+1).padStart(2,'0')+'/2026';
 const period=a=>a==='25'?'12/2025':abbreviate(a);
 const label=a=>a==='25'?'Diciembre 2025':monthsAll[+a-1]+' 2026';
 const deadline=(a,f)=>f==500?'30/04/'+(a==='25'?'2026':'2027'):f==610?dateFor(a).replace(/^12/,'20'):due(a);
 const quarter=()=>quarters.includes(db.rcPeriod)?db.rcPeriod:'09';
 const year=()=>years.includes(db.iuePeriod)?db.iuePeriod:'2025';
 const annual=(y=year())=>((db.annual??={})[y]??={values:{},start:'',end:''});
 const rc=(q=quarter())=>db.anexos?.[q];
 const get=(a,f)=>f==500?db.annual?.[a==='25'?'2025':'2026']:f==610?rc(a):db.periods[a]?.forms[f];
 const allPeriods=()=>ficha.company?['25','10','11','12']:['03','06','09','10','11','12'];
 const exists=(a,f)=>!!get(a,f)?.filed;
 const special=()=>ficha.company?['25','12']:quarters;
 const specialForm=()=>ficha.company?500:610;
 const names500=[
 ['Sector comercial y de servicios con registros contables',[
 [42,'Utilidad contable de la gestión de estados financieros'],[68,'Pérdida contable de la gestión de estados financieros'],[71,'Total gastos no deducibles'],[480,'Regularizaciones para imputar gastos deducibles'],[495,'Total rentas no gravadas'],[345,'Importes cancelados por actividades parcialmente realizadas en el país'],[563,'Utilidades de ventas a plazo diferidas para la siguiente gestión'],[589,'Utilidades de ventas a plazo diferidas en la gestión anterior'],[592,'Utilidad neta','C42 + C71 + C589 − C68 − C480 − C495 − C563'],[606,'Pérdida neta','C68 + C480 + C495 + C563 − C42 − C71 − C589'],[619,'Saldo de pérdida no compensada'],[1013,'Pérdida no compensada para la gestión siguiente','C606 + C619 − C592'],[26,'Utilidad neta imponible','C592 − C606 − C619'],[909,'Impuesto determinado','25 % de C26']]],
 ['Sector minero con registros contables',[
 [623,'Ventas acreditables'],[624,'Compras acreditables, regalía minera'],[821,'Pago a cuenta del IUE'],[1001,'Saldo a consolidarse a favor del departamento productor'],[625,'Ventas no acreditables'],[626,'Compras no acreditables'],[822,'Gasto deducible del IUE'],[1002,'Saldo a consolidarse a favor del departamento productor'],[485,'Utilidad contable'],[455,'Pérdida contable'],[456,'Gastos no deducibles'],[457,'Regularizaciones de gastos deducibles'],[458,'Rentas no gravadas'],[461,'Actividades parcialmente realizadas en el país'],[593,'Utilidad neta'],[316,'Pérdida neta'],[463,'Pérdida no compensada'],[464,'Pérdida no compensada para la gestión siguiente'],[436,'Utilidad neta imponible'],[430,'Impuesto determinado'],[878,'Pago a cuenta del IUE por regalía minera'],[1003,'Diferencia consolidada a favor del departamento productor'],[1004,'Diferencia a favor del fisco'],[881,'Pago a cuenta originado en la AA-IUE'],[824,'Pagos a cuenta de la gestión anterior o saldo IUE'],[1005,'Saldo a favor del fisco']]],
 ['Sector sin registros contables',[
 [648,'Ingresos percibidos'],[707,'Impuesto al valor agregado declarado'],[1016,'Total ingresos gravados'],[781,'Gastos respaldados con facturas'],[794,'IT efectivamente pagado'],[882,'Otros tributos pagados'],[912,'Otros gastos deducibles'],[1020,'Utilidad antes de compensar pérdidas'],[1023,'Pérdida neta'],[967,'Pérdida no compensada anterior'],[1024,'Pérdida no compensada para la gestión siguiente'],[1025,'Utilidad neta imponible'],[434,'Impuesto determinado']]],
 ['Exenciones y declaración de inversiones',[
 [473,'Utilidad contable'],[474,'Pérdida contable'],[476,'Gastos no deducibles'],[477,'Regularizaciones de gastos deducibles'],[478,'Rentas no gravadas'],[479,'Actividades parcialmente realizadas en el país'],[422,'Utilidades diferidas a la siguiente gestión'],[423,'Utilidades diferidas de la gestión anterior'],[424,'Utilidad neta'],[425,'Pérdida neta'],[426,'Pérdida no compensada anterior'],[427,'Pérdida no compensada para la gestión siguiente'],[428,'Utilidad neta imponible'],[429,'Impuesto determinado'],[202,'Infraestructura'],[215,'Maquinaria y equipo'],[228,'Sueldos y salarios'],[303,'Otras inversiones'],[305,'IUE exento'],[435,'Saldo a favor del fisco']]],
 ['Determinación del saldo a favor del fisco',[[622,'Importe utilizado de pagos a cuenta realizados en el período'],[640,'Importe utilizado del saldo de pagos a cuenta'],[996,'Saldo definitivo a favor del fisco','C909 + C1005 + C434 + C435 − C622 − C640']]]];
 const income=[[13,'Ingresos como contribuyente directo'],[26,'Ingresos percibidos en especie'],[707,'13 % de las facturas emitidas (resta)'],[42,'Ingresos presuntos por anticréticos'],[23,'Aportes pagados (resta)']];
 const names610=[['Impuesto determinado',[[909,'Impuesto determinado','(C13 + C26 − C707 + C42 − C23) × 13 %']]],['Determinación del saldo definitivo',[
 [781,'Impuesto contenido en notas fiscales del F. 110','Crédito del anexo'],[794,'13 % de dos salarios mínimos nacionales por mes','Meses con ingresos × Bs 858,00'],[693,'Saldo a favor del contribuyente en el período','C781 + C794 − C909'],[1001,'Impuesto calculado en el período','C909 − C781 − C794'],[635,'Importe utilizado del saldo de crédito fiscal actualizado','Hasta el saldo de C1001'],[1002,'Saldo a favor del fisco','C1001 − C693 − C635'],[622,'Pagos a cuenta realizados en el período'],[640,'Importe utilizado del saldo de pagos a cuenta'],[468,'Saldo después de compensar pagos a cuenta','C1002 − C622 − C640'],[465,'Pago a cuenta del 5 % por compras a contribuyentes del SIETE-RG','Según el anexo del ejercicio'],[466,'Pagos a cuenta por compras a contribuyentes del SIETE-RG utilizados'],[996,'Saldo a favor del fisco','C468 − C465 − C466']]]];
 function monthsIn(d){
  if(!d.start||!d.end||d.end<d.start)return 0;
  return 12*(+d.end.slice(0,4)-d.start.slice(0,4))+(+d.end.slice(5,7)-d.start.slice(5,7))+1
 }
 function calculate500(d){
  const v=Object.fromEntries(names500.flatMap(g=>g[1]).map(([c])=>[c,d.values[c]||0]));
  const result=v[42]+v[71]+v[589]-v[68]-v[480]-v[495]-v[563];
  v[592]=pos(result);v[606]=pos(-result);v[1013]=pos(v[606]+v[619]-v[592]);v[26]=pos(v[592]-v[606]-v[619]);v[909]=pct(v[26],25);
  v[996]=pos(v[909]-v[622]-v[640]);return v
 }
 const chosen=d=>d.bills.filter(r=>d.selected.includes(r.id));
 function calculate610(d){
  const v={622:0,640:0,465:0,466:0,...d.values};
  for(const [c] of income)v[c]=d.months.reduce((n,x)=>n+(x[c]||0),0);
  v[909]=pct(pos(v[13]+v[26]-v[707]+v[42]-v[23]),13);
  v[781]=pct(sum(chosen(d)),13);
  v[794]=pct(330000*2,13)*d.months.filter(x=>x[13]||x[26]||x[42]).length;
  v[693]=pos(v[781]+v[794]-v[909]);v[1001]=pos(v[909]-v[781]-v[794]);
  v[635]=Math.min(d.prior||0,v[1001]);v[1002]=pos(v[1001]-v[693]-v[635]);v[468]=pos(v[1002]-v[622]-v[640]);v[996]=pos(v[468]-v[465]-v[466]);return v
 }
 const identity=r=>simplify(r.doc).replace(/[\s-]/g,'')+'/'+r.num.replace(/^0+(?=\d)/,'')+'/'+r.date.slice(0,4);
 const conflict=r=>ficha.id==='5'&&quarters.some(q=>rc(q)?.filed&&chosen(rc(q)).some(o=>identity(o)===identity(r)));
 const inRCV=r=>Object.values(db.periods).some(p=>p.buy.some(b=>b.ok&&identity(b)===identity(r)));
 function problem(d){
  const rows=chosen(d),used=rows.find(inRCV);
  if(used)return 'La factura '+used.num+' está registrada en el RCV. Desmárcala para evitar duplicar el crédito fiscal.';
  if(rows.some(conflict))return 'Una de las facturas ya se utilizó en otro anexo presentado.';
  if(new Set(rows.map(identity)).size!==rows.length)return 'Hay facturas repetidas en este anexo.';
  return ''
 }
 function purchases(q){
  const suppliers=['Librería Prisma','Farmacia Aurora','Mercado Central','Transportes Colibrí','Café Tinta','Óptica Horizonte','Tecnología Pixel'];
  const amounts=q==='09'?[15411,2200,6000,3000,9050,13050,7584,1984,16448,27950,15420,16282,7760,7620,10970,4400,14878,21420,7520,12950,8290,7700,10960,14680]:
    q==='06'?[16000,33200,8720,38000,19500,14500,23800,17350,11950,21000]:[13740,15320,21000,13800,9880,17400];
  if(q==='09'||q==='06')amounts.push((q==='09'?293530:229816)-amounts.reduce((t,v)=>t+v,0));
  const n=amounts.length;
  const bills=amounts.map((amount,i)=>({id:'B'+i,num:String(2000+(+q)*100+i),date:'2026-'+String(+q-2+Math.floor(i*3/n)).padStart(2,'0')+'-'+String(1+(i%Math.ceil(n/3))*3).padStart(2,'0'),doc:'SIM-R'+(201+i%7),name:suppliers[i%7],auth:'SIM-AF'+q+'-'+(14001+i),amount}));
  return bills
 }
 function syncRCV(d){
  if(d.q!=='12'||d.filed)return;
  const base=d.bills.filter(b=>!b.rcv),seen=new Set(base.map(identity));
  for(const p of Object.values(db.periods))for(const r of p.buy){
   if(seen.has(identity(r))||!r.base)continue;
   seen.add(identity(r));base.push({...r,id:'R'+identity(r),amount:r.base,rcv:true})
  }
  const retained=d.selected.filter(id=>base.some(r=>r.id===id));
  if(retained.length!==d.selected.length||retained.some(id=>d.bills.find(r=>r.id===id)?.amount!==base.find(r=>r.id===id)?.amount))d.saved=false;
  d.bills=base;d.selected=retained
 }
 function make110(q,place,employer){
  const d={q,place,employer,months:[{},{},{}],values:{},selected:[],saved:false,bills:purchases(q),prior:q==='09'?8680:0};
  syncRCV(d);return d
 }

 const work=(a,t,i='file',cl='',opt='')=>btn('tx:'+a,t,i,cl,opt);
 const back=(to,title)=>`<div class="txBack">${tool('go:'+to,'Volver','reset')}<div><b>${title}</b><small>${business} · ${demoId}</small></div></div>`;
 const card=(title,body)=>`<section class="txPanel"><h3>${title}</h3><div>${body}</div></section>`;
 const nextBar=body=>`<div class="txButtons">${body}</div>`;
 const main=(...html)=>'<div class="txArea">'+html.join('')+'</div>';
 const summary=(title,body)=>`<details class="txInfo"><summary>${ic('guide',17)} ${title} ${ic('down',16)}</summary><div>${body}</div></details>`;
 const case500=y=>y==='2025'?'Ejercicio del 1 de enero al 31 de diciembre de 2025. La utilidad contable es de Bs 6.978,52. Los gastos no deducibles suman Bs 12.914,91 y la pérdida pendiente de compensación es de Bs 30.849,00. Compara el impuesto antes y después de registrar esta última cifra.':'Ejercicio del 1 de enero al 31 de diciembre de 2026. La pérdida del estado de resultados es de Bs 10.405,86. Existe una pérdida anterior por compensar de Bs 3.577,00. Determina el importe para la siguiente gestión.';
 const case610=q=>({'03':'Registra un anexo sin facturas y compara el resultado de un mes con ingresos y dos meses sin movimiento.','06':'Los ingresos de abril, mayo y junio fueron Bs 3.300,00, Bs 4.130,00 y Bs 3.300,00. Calcula el IVA de cada mes y consígnalo en C707. Revisa las facturas antes de seleccionarlas.','09':'Se emitieron facturas por Bs 8.850,00 en julio, Bs 8.850,00 en agosto y Bs 9.200,00 en septiembre. Las 25 compras personales del caso suman Bs 2.935,30. El crédito anterior disponible es Bs 86,80. Calcula el IVA mensual y verifica el saldo final.','12':'Compara octubre, noviembre y diciembre con tus declaraciones mensuales. Evita usar dos veces una misma compra. Ventas registradas por mes en el RCV de este NIT, en orden cronológico, '+Object.values(db.periods).map(p=>bs(totals(p).sales)).join(' · ')+'.'})[q];
 function guide(){
  const co=ficha.company;
  return `<div class="txGuide"><div>${ic('guide',20)}<b>${co?'IUE anual · Formulario 500':'RC-IVA trimestral · F. 110 y F. 610'}</b></div><p>${co?'Practica la compensación de pérdidas en 2025 o el cierre con pérdida de 2026.':'Empieza en RC-IVA Dependientes. Elige septiembre para practicar con el caso de las 25 facturas.'}</p>${co?years.map(y=>work('annual:'+y,'Gestión '+y,'calendar','tiny')).join(' '):btn('go:anexos','Formulario 110 Anexo F. 610','file','tiny')}</div>`
 }
 function start(){
  const item=(to,i,t,s)=>`<button data-action="go:${to}">${ic(i,22)}<b>${t}</b><span>${s}</span></button>`;
  return main(`<div class="txFront">${illustration('ovt','Oficina Virtual Tributaria')}<h1>${titles.dep}</h1><h2>Gestión de Formulario 110</h2><div>${item('anexos','file','Formulario 110 Anexo F. 610','Registro y generación del Formulario 110 anexo al Formulario 610.')+item('viatico','file','Formulario 110 Refrigerio-Viático','Registro de formularios para refrigerios y viáticos.')}</div><h2>Consultas</h2><div>${item('consultaRC','archive','Consulta de Facturas de Compra','Consulta de facturas de compras emitidas y recibidas.')}</div></div>`)
 }
 const switchRC=()=>main(back('dep',titles.anexos),card('Obligaciones del contribuyente',`<p>${business} tiene asignados los formularios 200, 400 y 500. El caso trimestral del RC-IVA corresponde a Irlanda Apaza Luna.</p>${work('independent','Practicar con Irlanda Apaza Luna','user','primary')}`));
 const state=d=>d?.filed?tag('✓ DECLARADO'):tag('EN REGISTRO','warn');
 function list(){
  const rows=quarters.slice().reverse().filter(q=>rc(q)).map((q,i)=>{
   const d=rc(q);
   return `<tr><td>${i+1}</td><td>2026</td><td>${monthsAll[+q-1].toUpperCase()}</td><td>${esc(d.employer)}</td><td>${employerName(d.employer)}</td><td>${money(sum(chosen(d)))}</td><td>${d.filed?'1':'—'}</td><td>${state(d)}</td><td>${tool('tx:options:'+q,'Acciones del anexo de '+monthsAll[+q-1],'more')}</td></tr>`
  }).join('');
  return main(back('dep',titles.anexos),card('Administración de Formularios – AF610',
   `<div class="bar wrap txControls">${dropdown('rcYear','Buscar gestión',{2026:'2026'},2026)}${btn('go:nuevo110','Nuevo Formulario','file','txOk')}</div>`+
   table(['Nro.','Gestión','Período','NIT empleador','Razón social empleador','Importe total compras','N.º presentación F-610','Estado F-610','Acciones'],rows||'<tr><td colspan="9" class="noresult">No se encontraron formularios. Pulsa Nuevo Formulario para comenzar.</td></tr>','txTable')+
   `<div class="txFoot">${quarters.filter(q=>rc(q)).length} de 4 trimestres registrados</div>`),summary('Ejercicios trimestrales de Irlanda',quarters.map(q=>'<p><b>'+monthsAll[+q-1]+'</b> · '+case610(q)+'</p>').join('')))
 }
 const employers=()=>Object.fromEntries(fichas.filter(p=>p.company).map(p=>[p.nit,p.name]));
 const employerName=e=>employers()[e]||'—';
 const monthOption=q=>option(q,monthsAll[+q-1].toUpperCase(),null);
 function registration(){
  const fixed=(t,v)=>`<label class="control">${t}<input value="${esc(v)}" readonly></label>`;
  const idcard=`<section class="txID"><h3>DATOS BÁSICOS</h3><small>Contribuyente</small>${[['file','NIT',demoId],['user','Razón social',business],['building','Administración',ficha.fiscal],['list','Régimen','RÉGIMEN GENERAL'],['check','Estado contribuyente','ACTIVO']].map(([i,t,v])=>`<div>${ic(i,22)}<span><b>${t}</b>${v}</span></div>`).join('')}</section>`;
  const cities=['LA PAZ','EL ALTO','COCHABAMBA','SANTA CRUZ','ORURO','SUCRE','POTOSÍ','TARIJA','TRINIDAD','COBIJA'];
  const form=`<section class="txRegister"><h3>REGISTRO DE FORMULARIO</h3><small>F110</small><h4>Datos del formulario</h4>
   <div class="txGrid">${dropdown('afYear','Gestión *',{'':'Seleccionar',2026:'2026'},'2026')}<label class="control">Período *<select id="afQuarter"><option value="">Seleccionar</option>${quarters.map(monthOption).join('')}</select></label>
   ${dropdown('afPlace','Lugar de presentación *',{'':'Seleccionar',...Object.fromEntries(cities.map(x=>[x,x]))},'')}${field('afDate','Fecha de presentación simulada','','text','readonly')}</div>
   <h4>Domicilio del contribuyente</h4><div class="txGrid">${fixed('Departamento',ficha.city)}${fixed('Municipio',ficha.city)}${fixed('Zona',ficha.zone)}${fixed('Calle / Avenida',ficha.address)}</div>
   <h4>Datos del empleador</h4><p>Si no registras un empleador, coloca 0 en el campo NIT. Para practicar con empleador, usa un NIT del simulador.</p><div class="txGrid">
   ${field('afNit','NIT *','','text','list="txEmployers" maxlength="14" placeholder="0 o NIT de práctica"')}<datalist id="txEmployers">${opts(employers(),'')}</datalist>${field('afName','Razón social','','text','readonly')}${field('afOffice','Sucursal','','text','readonly')}</div>
   ${nextBar(btn('go:anexos','Cancelar','cross','danger')+work('create','Registrar','check','txOk'))}</section>`;
  return main(back('anexos',titles.anexos),`<div class="txSplit">${idcard}${form}</div>`)
 }
 function create(){
  const q=el('afQuarter').value,place=el('afPlace').value,employer=el('afNit').value.trim().toUpperCase();
  if(!quarters.includes(q)||!place||el('afYear').value!=='2026')return fail('Selecciona la gestión, el período y el lugar de presentación.');
  if(rc(q))return modal('Información',note('Ya existe un formulario 110 para el período seleccionado.'),btn('close','Aceptar','','soft')+work('options:'+q,'Ver formulario'));
  if(employer!=='0'&&!Object.hasOwn(employers(),employer))return fail('Escribe 0 si no hay empleador o selecciona un NIT ficticio de la lista.');
  (db.anexos??={})[q]=make110(q,place,employer);db.rcPeriod=q;save();go('anexos');
  return modal('Registro exitoso',note('Se generó el formulario 110 de '+label(q)+'. Continúa para registrar las facturas.'),btn('close','Aceptar','','soft')+work('bills:'+q,'Siguiente','right','txOk'))
 }
 let offset=0,limit=10;
 function headerRC(d){
  return `<div class="txFacts">${[['Tipo de formulario','AF610'],['Mes período',monthsAll[+d.q-1]],['Gestión','2026'],['Lugar de presentación',d.place],['Fecha simulada',dateFor(d.q)],['NIT empleador',d.employer]].map(([l,v])=>`<div><small>${l}</small><b>${esc(v)}</b></div>`).join('')}</div>`+summary('Consigna de '+label(d.q),case610(d.q))
 }
 function steps(i){
  return `<div class="txSteps">${['Facturas del F. 110','Ingresos del F. 610','Determinación y envío'].map((t,n)=>`<span class="${n===i?'active':n<i?'ready':''}"><b>${n<i?'✓':n+1}</b>${t}</span>`).join('')}</div>`
 }
 function bills(d){
  syncRCV(d);
  offset=Math.min(offset,Math.max(0,Math.ceil(d.bills.length/limit)-1));
  const lines=d.bills.slice(offset*limit,(offset+1)*limit).map((r,i)=>{
   const lock=inRCV(r)||conflict(r),marked=d.selected.includes(r.id);
   return `<tr class="${marked?'picked':''}"><td>${i+1+offset*limit}</td><td>${esc(r.doc)}</td><td>${esc(r.name)}</td><td>${esc(r.num)}</td><td>${esc(r.auth||'DEMO-'+r.id)}</td><td>${fmtDate(r.date)}</td><td class="num">${money(r.amount)}</td><td>${r.manual?tool('tx:remove:'+r.id,'Quitar factura '+esc(r.num),'trash'):r.rcv?tag(lock?'En RCV':'Pendiente RCV',lock?'warn':''):'En línea'}</td><td><input type="checkbox" data-bill="${esc(r.id)}" aria-label="Seleccionar factura ${esc(r.num)}" ${marked?'checked':''} ${lock&&!marked?'disabled':''}></td></tr>`
  }).join('');
  return main(back('anexos',titles.compras110),steps(0),headerRC(d),card('Detalle de facturas con derecho a crédito fiscal',
   `<div class="txTools">${work('manual','Registrar factura','add','txOk')+work('batch','Registro masivo','file','soft')}</div>`+
   table(['N.º','NIT proveedor','Razón social','N.º factura','Autorización / CUF','Emisión','#Importe (Bs)','Origen','<label><input type="checkbox" id="txAll" aria-label="Seleccionar todas las facturas disponibles"> Todas</label>'],lines,'txTable')+
   `<div class="txFoot">${d.bills.length} facturas <select id="txLimit" aria-label="Filas por página">${opts({10:10,20:20,50:50},limit)}</select>${work('prev','Anterior','', 'tiny soft',offset?'':'disabled')}${offset+1} / ${Math.ceil(d.bills.length/limit)}${work('next','Siguiente','','tiny soft',(offset+1)*limit>=d.bills.length?'disabled':'')}</div>
   <div id="txStats" class="stats">${billStats(d)}</div>`+
   note('Revisa que las facturas seleccionadas no se hayan utilizado en el F. 200. Si el caso no tiene compras, guarda el anexo con importe cero.')+
   nextBar(work('saveBills','Guardar cambios','check','txOk')+work('generate','Generar formulario 610','right','','id="txGo" '+(d.saved?'':'disabled')))))
 }
 function billStats(d){
  const rows=chosen(d);
  return stat('Facturas en línea',rows.filter(x=>!x.manual).length)+stat('Otras facturas',rows.filter(x=>x.manual).length)+stat('Total facturas',rows.length)+stat('Importe total',bs(sum(rows)))
 }
 function checkAll(d){
  const count=d.bills.filter(r=>!inRCV(r)&&!conflict(r)).length,all=el('txAll');
  if(!all)return;
  all.checked=!!count&&d.selected.length===count;all.indeterminate=!!d.selected.length&&!all.checked
 }
 function markChanged(d){
  d.saved=false;save();checkAll(d);el('txGo').disabled=true;el('txStats').innerHTML=billStats(d);
  $$('[data-bill]').forEach(x=>{x.checked=d.selected.includes(x.dataset.bill);x.closest('tr').classList.toggle('picked',x.checked)})
 }

 function manual(d){
  modal('Registro de factura',`<div class="txGrid">${field('txNit','NIT proveedor *','','text','placeholder="SIM-123" maxlength="22"')+field('txAuth','Cód. autorización / CUF *','','text','maxlength="44"')+field('txNumber','N.º factura *','','number','min="1"')+field('txDate','Fecha de emisión *','','date',`min="2026-${String(+d.q-2).padStart(2,'0')}-01" max="2026-${d.q}-${['03','12'].includes(d.q)?31:30}"`)+field('txPrice','Importe de compra (Bs) *','','text','inputmode="decimal"')+field('txControl','Código de control','','text','maxlength="16"')}</div>`+note('Utiliza datos ficticios del trimestre de práctica.'),cancel()+work('addBill','Registrar','check','txOk'),true)
 }
 function insert(d,lines){
  const all=new Set(d.bills.map(identity)),bills=[];
  if(!lines.length||lines.length>100)return fail('Registra entre 1 y 100 facturas por lote.');
  for(const [i,line] of lines.entries()){
   const [doc,auth,num,date,value,control='']=line,amount=parseAmount(value),dt=new Date(date);
   if(!/^[a-z0-9-]{1,22}$/i.test(doc||'')||!auth||auth.length>44||!/^\d{1,12}$/.test(num||'')||+num<1||!(amount>0)||!Number.isFinite(dt.valueOf())||dt.toISOString().slice(0,10)!==date||!date.startsWith('2026-')||Math.ceil(+date.slice(5,7)/3)*3!==+d.q||control.length>16)return fail('Revisa la fila '+(i+1)+'. Completa los campos, utiliza un importe positivo y una fecha del trimestre.');
   const b={id:'M'+Date.now()+'-'+i,doc:doc.toUpperCase(),auth,num,date,amount,control,manual:true,name:'Registro manual'};
   if(inRCV(b)||conflict(b)||all.has(identity(b)))return fail('La factura '+num+' ya figura en el RCV o en la lista de facturas del anexo.');
   all.add(identity(b));bills.push(b)
  }
  d.bills.push(...bills);d.selected.push(...bills.map(r=>r.id));d.saved=false;offset=Math.floor((d.bills.length-1)/limit);save();close();render();toast('Registro agregado. Guarda los cambios del anexo.')
 }
 const amountInput=(code,txt,value)=>`<input class="txMoney" value="${money(value)}" aria-label="${esc(txt)}" data-tx="${code}" inputmode="decimal" autocomplete="off" maxlength="18">`;
 function formRows(rows,v,readOnly=false){
  return `<div class="txRows">${rows.map(([c,txt,calc])=>`<div class="txRow ${[996,909,693,1013].includes(c)?'txKey':''}"><span>${txt}${calc?'<small>'+calc+'</small>':''}</span><b>${c}</b>${calc||readOnly?`<output id="txV${c}">${money(v[c])}</output>`:amountInput(c,'Casilla '+c+' · '+txt,v[c])}</div>`).join('')}</div>`
 }
 function result(v,f){
  return stat('Impuesto determinado · C909',bs(v[909]))+stat(f===500?'Pérdida siguiente · C1013':'Crédito del período · C693',bs(f===500?v[1013]:v[693]))+stat('Saldo a favor del fisco · C996',bs(v[996]))
 }
 function end(v,f){
  return `<div id="txResult">${result(v,f)}</div>${nextBar((f===610?work('income','Anterior','','soft'):work('leave','Guardar y salir','','soft'))+work('preview:'+f,'Previsualizar','eye','soft')+work('submit:'+f,'Realizar declaración','check','txOk'))}`
 }
 function form500(d){
  const y=year(),attrs=`min="${y}-01-01" max="${y}-12-31"`,v=calculate500(d);
  return main(back('pending','Realizar Declaración Jurada'),summary('Consigna del ejercicio · IUE '+y,case500(y)),
   `<section class="panel txForm"><div class="head">Sigla IUE – Formulario 500 &nbsp; | &nbsp; Período 12/${y} &nbsp; | &nbsp; Vencimiento de práctica ${deadline(y==='2025'?'25':'12',500)}</div>
   <div class="txDates">${field('txStart','Meses comprendidos entre el',d.start,'date',attrs)}${field('txEnd','Y el',d.end,'date',attrs)}<label class="control">Ejercicio de <output id="txCount">${monthsIn(d)} meses</output></label></div>
   ${names500.map(([name,rows],i)=>{
    const freeze=i>0&&i<4,head='Rubro '+(i+1)+' · '+name;
    return freeze?`<details class="txOther"><summary>${head} <small>Sin movimiento en este caso</small>${ic('down',16)}</summary>${formRows(rows,v,true)}</details>`:`<h3>${head}</h3>${formRows(rows,v)}`
   }).join('')}${end(v,500)}</section>`,note('Las casillas verdes son editables. Se conserva el borrador de cada gestión en tu cuenta.'))
 }
 function form610(d){
  const v=calculate610(d),second=d.stage===2;
  const matrix=table(['Ingresos percibidos','Casilla',...trim(d.q).map((n,i)=>'Mes '+['I','II','III'][i]+' · '+n),'Total (Bs)'],income.map(([c,t])=>`<tr><td>${t}</td><td>${c}</td>${d.months.map((x,j)=>`<td>${amountInput(c+'-'+j,trim(d.q)[j]+' · C'+c,x[c])}</td>`).join('')}<td class="num"><b id="txV${c}">${money(v[c])}</b></td></tr>`).join(''),'txMatrix');
  return main(back('anexos','Formulario 610 · RC-IVA'),steps(second?2:1),headerRC(d),`<section class="panel txForm"><div class="head">Formulario 610 &nbsp; | &nbsp; ${trim(d.q).join(' · ')} 2026</div>${second?
   `<h3>C · Determinación del impuesto</h3>${formRows(names610[0][1],v)}<h3>D · Saldo definitivo a favor del fisco o del contribuyente</h3>${formRows(names610[1][1],v)}<div class="txPrior">${ic('info',18)} Crédito anterior disponible en el ejercicio (Bs) ${amountInput('prior','Crédito anterior disponible',d.prior)}</div>${end(v,610)}`:
   `<h3>B · Registro de ingresos brutos</h3>${matrix}${nextBar(work('bills:'+d.q,'Volver al anexo','','soft')+work('liquidate','Siguiente','right','txOk'))}`}</section>`)
 }
 function validate(d,f){
  if($$('.txMoney[aria-invalid="true"]').length)return 'Revisa los importes resaltados. Usa valores positivos con hasta dos decimales o cero.';
  if(f===500){
   if(!monthsIn(d)||!d.start.startsWith(year()+'-')||d.end!==year()+'-12-31')return 'Selecciona la fecha de inicio de la gestión '+year()+' y el cierre del 31 de diciembre del mismo año.';
   const v=calculate500(d);
   if(v[42]&&v[68])return 'No puedes consignar utilidad y pérdida contable a la vez. Revisa C42 y C68.';
   if(v[622]+v[640]>v[909])return 'Los pagos a cuenta no pueden superar el impuesto determinado del ejercicio.';
  }else{
   if(!d.saved)return 'Guarda los cambios del F. 110 antes de continuar.';
   if(problem(d))return problem(d);
   for(const [i,x] of d.months.entries()){
    const gross=(x[13]||0)+(x[26]||0)+(x[42]||0);
    if((x[707]||0)+(x[23]||0)>gross)return 'Revisa las deducciones de '+trim(d.q)[i]+'. Superan los ingresos de ese mes.';
   }
   const v=calculate610(d);
   if(d.stage===2&&(v[622]+v[640]>v[1002]||v[466]>v[468]))return 'Los pagos a cuenta utilizados superan el saldo del rubro D.'
  }
  return ''
 }
 function edit(t,format=false){
  const f=page==='f500'?500:610,d=f===500?annual():rc();
  if(!d||d.filed)return;
  if(t.id==='txStart'||t.id==='txEnd'){
   d[t.id==='txStart'?'start':'end']=t.value;el('txCount').textContent=monthsIn(d)+' meses';save();return
  }
  const amount=parseAmount(t.value);
  t.setAttribute('aria-invalid',String(!Number.isFinite(amount)));if(!Number.isFinite(amount))return;
  const [c,j]=t.dataset.tx.split('-');
  if(j!=null)d.months[j][c]=amount;else if(c==='prior')d.prior=amount;else d.values[c]=amount;
  if(format)t.value=money(amount);
  const v=f===500?calculate500(d):calculate610(d);
  Object.entries(v).forEach(([c,n])=>{if(el('txV'+c))el('txV'+c).textContent=money(n)});
  if(el('txResult'))el('txResult').innerHTML=result(v,f);save()
 }
 function offer(f,a,i){
  return `<tr><td>${i+1}</td><td>${tax[f]}</td><td>${f===500?'500 · V.3':'610 · Anexo 110'}</td><td>${period(a)}</td><td>${deadline(a,f)}</td><td>${f===500?work('annual:'+(a==='25'?'2025':'2026'),get(a,f)?.start?'Continuar':'Declarar','edit','tiny'):work('anexo:'+a,'Ir a RC-IVA','right','tiny')}</td></tr>`
 }
 function extras(){
  const f=specialForm(),items=special().filter(a=>a!==k&&!exists(a,f));
  return items.length?ddList(f===500?'IUE · OTRAS GESTIONES':'RC-IVA · OTROS TRIMESTRES',items.map((a,i)=>offer(f,a,i)).join(''),items.length,'Casos disponibles para practicar por separado'):''
 }
 function debts(){
  const f=specialForm();
  return special().filter(a=>exists(a,f)&&!get(a,f).filed.paid).map(a=>[a,f])
 }
 function training(){
  if(page==='rect')return panel('Detalle de trámites de rectificatoria',table(['Trámite','Formulario','Período','Fecha de registro','Estado'],[['SIM-RT-01','200','08/2026','04/10/2026','Concluido'],['SIM-RT-02','400','09/2026','07/11/2026','En revisión']].map(r=>'<tr>'+r.map((x,i)=>'<td>'+(i===4?tag(x,i===4&&x!=='Concluido'?'warn':''):x)+'</td>').join('')+'</tr>').join(''))+note('Ejemplos de consulta. Los trámites de práctica no modifican el extracto.'));
  const [t,option]=({anticipo:['Registro de pagos anticipados','Seleccione el tipo de pago anticipado a registrar'],ret:['Registro de retenciones','Seleccione el formulario de retención'],enaj:['Enajenación de bienes · Módulo 430','Seleccione un período']})[page];
  return panel('Datos del titular',`<div class="txFacts">${stat('Nombre / Razón social',business)}${stat('Tipo de documento','NIT')+stat('Número de documento',demoId)}</div>`,'user')+panel(t,`<div class="txPreview"><label class="control">${option}<select disabled><option>Seleccione una opción</option></select></label>${btn('','Registrar','file','soft','disabled')}</div>`+note('Vista de referencia. El registro se incorporará próximamente.'))
 }

 function options(q){
  const d=rc(q);if(!d)return;
  const row=(a,t,i)=>tile('tx:'+a+':'+q,i,t,'');
  modal('Acciones · '+label(q),(d.filed?row('print110','Imprimir Formulario 110','print')+row('print610','Imprimir Formulario 610','print')+row('resetRC','Reiniciar trimestre de práctica','reset')+'<button class="choice" disabled>Iniciar rectificación · Próximamente</button>':
   row('bills','Registrar facturas del F. 110','bill')+(d.saved?row('resume','Continuar Formulario 610','file'):'')+row('resetRC','Reiniciar trimestre','reset')),btn('close','Cerrar','','soft'))
 }
 function certificate(a,f){
  const d=get(a,f===110?610:f);if(!d?.filed)return;
  const sheets=f===110?tributosPDF.anexo(d):tributosPDF.dd(a,f,d,d.filed);
  billing.showDocument(f===110?'Formulario 110 · Anexo':'Certificación académica · F-'+f,'F-'+f+'-'+demoId+'-'+period(a).replace('/','-'),sheets)
 }
 function submit(f,cmd){
  const co=f===500,d=co?annual():rc(),a=co?year()==='2025'?'25':'12':quarter();
  if(!d||d.filed||f!==specialForm()||page!=='f'+f||!co&&d.stage!==2)return;
  const error=validate(d,f);if(error)return fail(error);
  const values=co?calculate500(d):calculate610(d);
  const filing={values,order:'SIM-'+ficha.id+'-'+period(a).replace('/','-')+'-'+f,date:co?'08/04/'+(+year()+1):dateFor(a),paid:!values[996]};
  if(cmd==='preview')return billing.showDocument('Previsualización del F. '+f,'Borrador-F-'+f+'-'+demoId,tributosPDF.dd(a,f,d,{...filing,order:'BORRADOR',date:'Pendiente'}));
  if(cmd==='submit')return modal('Realizar declaración',detail([['Contribuyente',business],['Formulario',f+' · '+tax[f]],['Período',period(a)],['Impuesto determinado',bs(values[909])],['Saldo a pagar',bs(values[996])]])+note('Se registrará la declaración de práctica'+(co?'':' junto con el anexo 110')+'. La presentación quedará disponible en el extracto.'),cancel()+work('file:'+f,'Aceptar','check','txOk'));
  d.filed=filing;save();go('extract');
  modal('Declaración presentada',note('El F. '+f+' se registró en el extracto tributario. '+(values[996]?'Queda un pago simulado pendiente de '+bs(values[996])+'.':'No hay saldo por pagar.'))+detail([['Orden',filing.order],['Período',period(a)]]),
   btn('close','Volver al extracto','','soft')+(co?'':work('print110:'+a,'Imprimir F. 110','print','soft'))+(values[996]?btn('details:'+a+':'+f,'Detalle de pago','money','soft'):'')+btn('cert:'+a+':'+f,'Certificar formulario','file','txOk'))
 }
 function enter(a){
  if(a==='indep')a='dep';
  if(a==='f500'&&(!ficha.company||annual().filed))return 'pending';
  if(['f610','compras110'].includes(a)){
   const d=rc();if(!d||d.filed||ficha.company)return 'anexos';
   syncRCV(d);
   if(a==='f610'&&!d.saved)return 'compras110'
  }
  return a
 }
 function active(a){
  if(a==='f500'||['rect','anticipo','ret','enaj'].includes(a))return true;
  return Object.hasOwn(titles,a)
 }
 function view(){
  if(['rect','anticipo','ret','enaj'].includes(page))return training();
  if(page==='f500')return form500(annual());
  if(page==='dep')return start();
  if(['viatico','consultaRC'].includes(page))return main(back('dep',titles[page]),otherPage());
  if(ficha.company)return switchRC();
  const d=rc();
  if(page==='nuevo110')return registration();
  if(page==='compras110'&&d&&!d.filed)return bills(d);
  if(page==='f610'&&d&&!d.filed)return form610(d);
  return list()
 }
 function handle(cmd,b){
  if(cmd==='independent'){switchProfile('5');return go('anexos')}
  if(cmd==='leave'){if($$('.txMoney[aria-invalid="true"]').length)return fail('Revisa los importes resaltados antes de salir.');return go('pending')}
  if(cmd==='annual'&&ficha.company&&years.includes(b)){
   db.iuePeriod=b;save();
   if(annual().filed)return certificate(b==='2025'?'25':'12',500);
   return go('f500')
  }
  if(['preview','submit','file'].includes(cmd))return submit(+b,cmd);
  if(cmd==='redo'){
   if(!special().includes(b))return;
   const f=specialForm();
   return modal('Reiniciar práctica · F. '+f,note('Se borrarán el borrador, la presentación y el pago de práctica de '+period(b)+(f===610?', incluido su F. 110':'')+'. Se conservarán los demás formularios y el RCV.','warn'),cancel()+work('doRedo:'+b,'Reiniciar','reset','danger'))
  }
  if(cmd==='doRedo'&&special().includes(b)){
   if(ficha.company){delete db.annual[b==='25'?'2025':'2026'];save();return handle('annual',b==='25'?'2025':'2026')}
   delete db.anexos[b];save();return go('anexos')
  }
  if(ficha.company)return;
  if(cmd==='create')return create();
  if(cmd==='resetRC')return handle('redo',b);
  if(cmd==='anexo'){
   if(rc(b))return options(b);
   db.rcPeriod=b;save();go('nuevo110');el('afQuarter').value=b;el('afDate').value=dateFor(b);return
  }
  if(cmd==='options')return options(b);
  if(cmd==='print110'||cmd==='print610')return certificate(b,cmd==='print110'?110:610);
  if(['bills','resume'].includes(cmd)&&rc(b)&&!rc(b).filed){
   db.rcPeriod=b;offset=0;save();return go(cmd==='bills'?'compras110':'f610')
  }
  const d=rc();if(!d||d.filed)return;
  switch(cmd){
   case 'prev':case 'next':offset+=cmd==='prev'?-1:1;return render();
   case 'manual':return manual(d);
   case 'addBill':return insert(d,[['Nit','Auth','Number','Date','Price','Control'].map(id=>el('tx'+id).value.trim())]);
   case 'batch':return modal('Registro masivo · F. 110',note('Pega una factura de práctica por línea con los campos separados por punto y coma. Usa solamente datos ficticios.')+`<label class="control">NIT · CUF · Factura · Fecha · Importe · Control opcional<textarea id="txBatch" rows="7" placeholder="SIM-100;SIM-ABC;42;2026-${d.q}-05;180,50"></textarea></label>`,cancel()+work('import','Registrar','add','txOk'),true);
   case 'import':return insert(d,el('txBatch').value.trim().split(/\r?\n/).filter(Boolean).map(s=>s.split(';').map(x=>x.trim())));
   case 'remove':d.bills=d.bills.filter(r=>r.id!==b||!r.manual);d.selected=d.selected.filter(x=>x!==b);d.saved=false;save();return render();
   case 'saveBills':
    if(problem(d))return fail(problem(d));
    d.saved=true;save();render();return modal('Exitoso',note('Selección de compras guardada correctamente. '+chosen(d).length+' facturas por '+bs(sum(chosen(d)))+'.'),btn('close','Aceptar','','soft')+work('generate','Generar formulario 610','right','txOk'));
   case 'generate':case 'income':
    if(!d.saved||problem(d))return fail(problem(d)||'Guarda los cambios del anexo primero.');
    d.stage=1;save();return go('f610');
   case 'liquidate':
    if(validate(d,610))return fail(validate(d,610));
    d.stage=2;save();render();return window.scrollTo(0,0)
  }
 }
 document.addEventListener('input',({target:t})=>{
  if(t.dataset.tx||['txStart','txEnd'].includes(t.id))edit(t);
  if(t.id==='afNit'){
   const n=t.value.trim().toUpperCase();el('afName').value=employers()[n]||'';el('afOffice').value=employers()[n]?'Casa matriz':''
  }
 });
 document.addEventListener('focusin',({target:t})=>{if(t.dataset.tx)t.select()});
 document.addEventListener('focusout',({target:t})=>{if(t.dataset.tx)edit(t,true)});
 document.addEventListener('change',({target:t})=>{
  if(t.id==='txStart'||t.id==='txEnd')edit(t);
  if(t.id==='afQuarter')el('afDate').value=t.value?dateFor(t.value):'';
  if(t.id==='txLimit'){limit=+t.value;offset=0;return render()}
  if(t.id==='txAll'||t.dataset.bill){
   const d=rc();if(!d||d.filed)return;
   const ids=t.id==='txAll'?d.bills.filter(r=>!inRCV(r)&&!conflict(r)).map(r=>r.id):[t.dataset.bill];
   d.selected=t.id==='txAll'?(t.checked?ids:[]):t.checked?[...new Set([...d.selected,...ids])]:d.selected.filter(id=>!ids.includes(id));
   markChanged(d)
  }
 });
 return {income,names500,names610,nav,titles,active,view,handle,enter,annual,rc,quarter,year,calculate500,calculate610,monthsIn,chosen,validate,period,label,deadline,get,allPeriods,exists,offer,extras,guide,debts,certificate,conflict,checkAll,make110,problem}
})();
