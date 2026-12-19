'use strict';
function counted(n,word){return n+' '+word+(n===1?'':'s')}
function step(id,t,s,ok){
 return `<button class="gdStep ${ok?'complete':''}" data-action="go:${id}"><span>${ok?ic('done',16):''}</span><div><strong>${t}</strong><small>${s}</small></div></button>`
}
function guide(){
 const a=m.practice.exercise,tot=totals(m),done=monthly().every(f=>m.forms[f].filed);

 const cards=fichas.map(p=>`<button class="gdPerson" aria-label="${p.id} ${p.name} · ${p.kind}" title="${p.name}" data-action="lab:profile:${p.id}" aria-pressed="${p===ficha}"><span>${p.id}</span><div><b>${p.name}</b><small>${p.id==='5'?p.kind:p.id==='4'?p.kind:p.nit}</small></div></button>`).join('');
 const options=Object.keys(months).map(x=>`<button data-action="lab:month:${x}" aria-pressed="${x===k}">${months[x]}</button>`).join('');
 const tasks=step('rncInfo','Consulta la ficha del RNC','Identifica las actividades y las obligaciones del cliente.',m.visited)+
 step('registered','Revisa las compras',m.closed?tot.registered+' incluidas · '+tot.remaining+' excluidas.':tot.remaining?'Pulsa Buscar, elige Confirmación de compras y vuelve a buscar. Revisa cada factura antes de confirmar.':m.buy.length?'Compras confirmadas.':'Usa Buscar y agrega las facturas del enunciado.',m.closed||!tot.remaining&&m.buy.length)+
 step('sell','Verifica las ventas',m.sell.some(r=>r.origin==='Portal')?'Las facturas del portal ya figuran en Ventas. Comprueba su estado y evita duplicarlas.':m.sell.length?'Pulsa Buscar y revisa los importes.':'Registra las ventas que indique la consigna.',m.closed||m.salesSeen)+
 step('consolidate','Consolida el RCV','Verifica las bases del período y confirma.',m.closed)+
 step('f200','Declara el IVA · F-200','Compara las casillas 13, 11 y 26 con el RCV.',m.forms[200].filed)+
 step('f400','Declara el IT · F-400','Comprueba los ingresos antes de presentar.',m.forms[400].filed)+
 step('pending','Revisa tus pendientes',k==='12'?(ficha.company?'Practica la declaración anual del IUE.':'Ubica el 610 del cuarto trimestre.'):'Compara las obligaciones del RNC con las declaraciones.',done)+
 step('extract','Consulta el extracto','Verifica las declaraciones y sus saldos.',m.reviewed&&done);
 modal('Guía de práctica',`<div class="gdLayout"><aside><h3>Elige un contribuyente</h3>${cards}
 <p>Los avances se conservan en tu cuenta. Los formularios anuales y trimestrales se guardan por NIT y período.</p></aside>
 <section><div class="gdTitle"><div><h3>${business}</h3><small>${demoId} · ${ficha.kind}</small></div><b>2026</b></div>
 <div class="gdMonths">${options}</div>
 <div class="gdBrief"><div class="gdTitle"><b>${esc(a.title)}</b>${btn('lab:bank','Cambiar','guide','tiny soft')}</div>
 <p>${esc(a.summary)}</p><div>${counted(m.buy.length,'compra')} · ${counted(m.sell.length,'venta')} · Crédito anterior ${bs(m.prior)}</div></div>
 ${!m.closed?billing.guideSteps():''}
 <div class="gdSteps">${tasks}</div>
 ${tributario.guide()}
 </section></div>`,
 `<div id="guideBank">${bankButtons()}</div>${btn('reset','Reiniciar ejercicio','reset','soft tiny')}${btn('close','Continuar','','tiny')}`,true);
 dialog.classList.add('guideDialog')
}
function stayGuide(){
 go(['f200','f400','f500','f610','nuevo110','compras110','start','pending'].includes(page)?'home':page);
 guide()
}
function currentEx(uid){
 return [m,...Object.values(db.history||{})].find(p=>p.practice?.uid===uid&&p.practice.exercise.month===k)
}
function openTemplate(item){
 const exercise=item.exercise;switchProfile(exercise.nit);
 const month=exercise.month,uid=item.id+'v'+item.version;
 const progress=[db.periods[month],...Object.values(db.history||{})].find(v=>v.practice?.uid===uid&&v.practice.exercise.month===month);
 usePeriod(progress||periodFrom(exercise,uid,item.version));stayGuide()
}
function referenceRCV(){
 const details=['Papelería para la oficina','Suministros de impresión','Mantenimiento de equipos','Servicio de internet'];
 const rows=[20000,12000,20000,22200].map((amount,i)=>({side:'buy',day:5+i*6,num:String(361+i),doc:'SIM-N'+(100+i),name:['Oficina Prisma','Tinta y Papel','Red Creativa','Conecta Sur'][i],desc:details[i],amount,base:amount}));
 return {id:'rcv-sin-ventas',version:1,exercise:{nit:ficha.id,month:'11',title:'Noviembre · Compras sin ventas',summary:'La actividad gravada no tuvo ventas en noviembre. Clasifica las cuatro compras vinculadas, consolida el RCV y comprueba el crédito del F. 200 y el saldo del F. 400.',prior:0,rows}}
}
function inputCell(id,label,val,attrs){
 return `<label>${label}<input data-col="${id}" value="${esc(val)}" ${attrs}></label>`
}
function newLine(r,index){
 return `<section class="edLine" data-side="${r.side}"><div class="rgLineTop"><b>${r.side==='buy'?'Compra':'Venta'} <span>${index}</span></b>${tool('lab:drop','Quitar factura','trash')}</div>
 <div class="edCells">
 ${inputCell('day','Día',r.day||'','inputmode="numeric" maxlength="2" placeholder="01"')}
 ${inputCell('num','N.º factura',r.num||'','inputmode="numeric" maxlength="13"')}
 ${inputCell('doc','NIT ficticio',r.doc||'','maxlength="23" placeholder="SIM-101"')}
 ${inputCell('name',r.side==='buy'?'Proveedor':'Cliente',r.name||'','maxlength="100"')}
 ${inputCell('amount','Importe (Bs)',r.amount?money(r.amount):'','inputmode="decimal" placeholder="0,00"')}
 ${inputCell('base','Base IVA (Bs)',r.base==null?'':money(r.base),'inputmode="decimal" placeholder="Igual al total"')}
 ${inputCell('desc','Concepto',r.desc||'','maxlength="200" placeholder="Detalle de la operación"')}</div></section>`
}
function editor(item,copy=false,importando=false){
 if(item&&!copy&&!item.own)return;
 const ex=item?.exercise||{nit:ficha.id,month:k,title:'',summary:'',rows:[],prior:0};
 editing=copy||importando?null:item||null;
 const names=Object.fromEntries(fichas.map(p=>[p.id,p.name]));
 const body=`<form id="teacherForm"><div class="edHeader">
 ${dropdown('edProfile','Contribuyente',names,ex.nit)}${dropdown('edMonth','Período',Object.fromEntries(Object.keys(months).map(n=>[n,monthText(n)])),ex.month)}
 ${field('edPrior','Crédito fiscal anterior (Bs)',money(ex.prior),'text','inputmode="decimal"')}
 </div>
 ${field('edTitle','Título del ejercicio',copy?ex.title.slice(0,92)+' · Copia':ex.title,'text','placeholder="Ej. Compras de uso mixto" maxlength="100"')}
 <label class="control">Consigna para el estudiante<textarea rows="3" id="edSummary" maxlength="5000" placeholder="Describe el caso y los pasos que debe resolver. Puedes escribir solo la consigna y dejar que el estudiante registre las facturas.">${esc(ex.summary)}</textarea></label>
 <div class="gdTitle edBar"><div><h3>Facturas del ejercicio</h3><small id="edTotals"></small></div><div class="row wrap">${btn('lab:add:buy','Compra','add','soft tiny')}${btn('lab:add:sell','Venta','add','soft tiny')}</div></div>
 <p class="small">Usa datos ficticios. Las compras aparecerán por confirmar y las ventas, registradas. Deja la base en blanco si coincide con el importe.</p>
 <details class="edPaste"><summary>${ic('grid',17)}Pegar facturas desde Excel</summary>
 <p>Copia las filas sin encabezados, en este orden. Elige «Compra» o «Venta» en la primera columna de cada fila. La base es opcional.</p>
 ${btn('lab:sheet','Descargar plantilla de Excel','download','tiny soft')}
 <div class="edExample"><b>Tipo</b><b>Día</b><b>Factura</b><b>NIT ficticio</b><b>Nombre</b><b>Concepto</b><b>Importe</b><b>Base IVA</b>
 <span>Compra</span><span>15</span><span>732</span><span>SIM-103</span><span>Oficentro</span><span>Papel</span><span>1.250,00</span><span>1.250,00</span></div>
 <textarea id="edClipboard" aria-label="Filas copiadas de Excel" placeholder="Pega aquí las celdas copiadas" maxlength="90000"></textarea>
 ${btn('lab:paste','Añadir filas','add','tiny soft')}<span role="status" id="edPasteMsg"></span></details>
 <div id="edRows">${ex.rows.map((r,i)=>newLine(r,i+1)).join('')}</div>
 <div id="edFoot">${btn('lab:add:buy','Agregar compra','add','soft tiny')}${btn('lab:add:sell','Agregar venta','add','soft tiny')}</div>
 <small>${bank.teacher?'Solo los ejercicios publicados aparecerán en Del docente.':'Este ejercicio será privado. Nadie más podrá abrir tu plantilla.'} Cada versión lleva su propio avance.</small></form>`;
 modal(importando?'Revisar ejercicio importado':editing?'Editar ejercicio':'Crear ejercicio',body,btn('lab:bank','Cancelar','','soft')+(bank.teacher?btn('lab:draft',editing?.shared?'Pasar a borrador':'Guardar borrador','file','soft')+(importando?'':btn('lab:publish',editing?.shared?'Publicar cambios':'Publicar ejercicio','done')):btn('lab:draft','Guardar en Mis ejercicios','done')),true);
 dialog.classList.add('teacherDialog');editorTotals()
}
function editorTotals(){
 const rows=$$('#edRows .edLine');
 const slice=s=>rows.filter(r=>r.dataset.side===s).reduce((v,r)=>v+(parseAmount(r.querySelector('[data-col=amount]').value)||0),0);
 rows.forEach((r,i)=>r.querySelector('b span').textContent=i+1);
 el('edTotals').textContent='Compras '+bs(slice('buy'))+' · Ventas '+bs(slice('sell'));
 el('edFoot').hidden=rows.length<2
}
function collectExercise(){
 const get=n=>el(n).value.trim();
 const title=get('edTitle'),summary=get('edSummary'),nit=get('edProfile'),month=get('edMonth'),prior=parseAmount(get('edPrior'));
 if(!title||!summary)throw Error('Completa el título y la consigna del ejercicio.');
 if(!Number.isFinite(prior))throw Error('Revisa el crédito fiscal anterior.');
 const seen=new Set();
 const rows=$$('#edRows .edLine').map((e,i)=>{
  const row=Object.fromEntries([...e.querySelectorAll('input')].map(t=>[t.dataset.col,t.value.trim()]));
  const msg='Fila '+(i+1)+'. ',side=e.dataset.side,day=Number(row.day);
  const amount=parseAmount(row.amount),base=row.base?parseAmount(row.base):amount;
  if(!/^\d{1,2}$/.test(row.day)||!Number.isInteger(day)||day<1||day>(month==='11'?30:31))throw Error(msg+'El día debe pertenecer a '+months[month].toLowerCase()+'.');
  if(!/^\d{1,13}$/.test(row.num)||Number(row.num)===0||!/^[-A-Za-z0-9]{1,23}$/.test(row.doc))throw Error(msg+'Completa el número de factura y un NIT de práctica, por ejemplo SIM-101.');
  if(!row.desc||!row.name)throw Error(msg+'Completa el nombre y el concepto.');
  if(!(amount>0)||!(base>=0&&base<=amount))throw Error(msg+'El importe debe ser positivo y la base debe estar entre cero y el total.');
  const key=side+'-'+(side==='buy'?row.doc.toUpperCase():'')+'-'+row.num;
  if(seen.has(key))throw Error(msg+'La factura ya figura en este ejercicio.');
  seen.add(key);return {...row,side,day,amount,base}
 });
 return {nit,month,title,summary,prior,rows}
}
async function storeExercise(shared){
 if(busy||(shared&&!bank.teacher))return;
 const form=el('teacherForm');
 try{
  if(el('edClipboard').value.trim())throw Error('Añade las filas pegadas o limpia la caja de Excel antes de guardar.');
  const exercise=collectExercise();
  busy=true;$$('.teacherDialog button').forEach(b=>b.disabled=true);
  const res=await cuenta.pedir('/api/ejercicios',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:editing?.id,version:editing?.version||0,shared,exercise})});
  const result=await res.json();
  if(!res.ok)throw Error(result.error||'No se guardó el ejercicio. Revisa la conexión y vuelve a intentarlo.');
  const refrescar=refreshBank('propios',1,'');
  if(form===el('teacherForm'))showBank();
  await refrescar;toast(shared?'Ejercicio publicado en el banco.':bank.teacher?'Borrador guardado.':'Ejercicio privado guardado.')
 }catch(e){if(form===el('teacherForm'))fail(e instanceof TypeError?'No se pudo guardar. Revisa la conexión e inténtalo otra vez.':e.message)}
 finally{busy=false;$$('.teacherDialog button').forEach(b=>b.disabled=false)}
}
document.addEventListener('input',e=>{if(e.target.matches('[data-col=amount]'))editorTotals()});
function guideAction(a,id){
 const item=bank.items.find(x=>x.id===id);
 switch(a){
  case 'profile':switchProfile(id);return stayGuide();
  case 'month':k=db.month=id;m=db.periods[k];save();return stayGuide();
  case 'reference':return openTemplate(referenceRCV());
  case 'bank':showBank();return refreshBank();
  case 'refresh':return refreshBank();
  case 'blank':usePeriod(currentEx('base')||sample(k));return stayGuide();
  case 'restore':usePeriod(dialog._older[+id]);return stayGuide();
  case 'use':case 'edit':case 'copy':return buscarDetalle(a,id);
  case 'new':return editor();
  
  case 'adapt':return editor({exercise:m.practice.exercise},true);
  
  case 'sheet':return downloadXlsx([
   ['SIAT Académico · Usa datos de práctica. Copia las columnas A a H desde la fila 3 y pégalas en el editor.'],
   ['Tipo','Día','Factura','NIT ficticio','Nombre','Concepto','Importe (Bs)','Base IVA (Bs)'],
   ['Compra','15','732','SIM-103','Oficentro','Material de oficina',1250,1250],
   ['Venta','18','105','SIM-506','Grupo Cumbre','Servicio profesional',3580.50,3580.50]
  ],'Plantilla-ejercicios-SIAT',[16,10,16,21,35,50,19,19]);
  case 'paste':return pasteRows();
  case 'drop':action.trigger.closest('.edLine').remove();return editorTotals();
  case 'add':{
   const count=$$('#edRows .edLine').length;
   if(count>=150)return fail('Cada ejercicio admite hasta 150 facturas.');
   el('edRows').insertAdjacentHTML('beforeend',newLine({side:id},count+1));editorTotals();
   const row=el('edRows').lastElementChild;row.scrollIntoView({block:'nearest'});row.querySelector('input').focus();return
  }
  case 'draft':return storeExercise(false);
  case 'publish':return storeExercise(true);
  default:return opcionesBanco(a,id,item)
 }
}
function parseSheet(source,month){
 const lines=source.replace(/\r/g,'').split('\n').filter(s=>s.trim());
 if(!lines.length)throw Error('Copia al menos una fila.');
 return lines.map((line,i)=>{
  const cells=line.split('\t').map(s=>s.trim());
  const [kind,day,num,doc,name,desc,value,net]=cells;
  const side=simplify(kind)==='compra'?'buy':simplify(kind)==='venta'?'sell':'';
  const amount=parseAmount(value??''),base=net?parseAmount(net):amount;
  const msg='Fila '+(i+1)+'. ';
  if(!side||cells.length<7||cells.length>8)throw Error(msg+'Revisa el tipo y el orden de las columnas.');
  if(!/^\d{1,2}$/.test(day)||Number(day)<1||Number(day)>(month==='11'?30:31))throw Error(msg+'Día fuera del período.');
  if(!/^\d{1,13}$/.test(num)||Number(num)===0||!/^[-A-Za-z0-9]{1,23}$/.test(doc)||!name||name.length>100||!desc||desc.length>200)throw Error(msg+'Revisa la factura, el NIT, el nombre y el concepto.');
  if(!(amount>0&&base>=0&&base<=amount))throw Error(msg+'Revisa el importe y la base fiscal.');
  return {side,day:+day,num,doc,name,desc,amount,base}
 })
}
function pasteRows(){
 const box=el('edClipboard'),msg=el('edPasteMsg');
 try{
  const lines=parseSheet(box.value,el('edMonth').value);
  const count=$$('#edRows .edLine').length;
  if(count+lines.length>150)throw Error('Se admiten hasta 150 facturas por ejercicio.');
  el('edRows').insertAdjacentHTML('beforeend',lines.map((r,i)=>newLine(r,count+i+1)).join(''));
  box.value='';editorTotals();el('warning').hidden=true;
  msg.textContent='Se agregó '+counted(lines.length,'fila')+'.';
  if(lines.length>1)msg.textContent='Se agregaron '+counted(lines.length,'fila')+'.'
 }catch(e){msg.textContent=e.message}
}
