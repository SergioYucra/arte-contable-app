'use strict';
// Portal del laboratorio. La factura y la fila de Ventas comparten el mismo registro.
const billing=(()=>{
 const headings={
  portalWeb:'Solicitud - Página Principal',habil:'Solicitud de Emisión para Facturación Portal Web en Línea',
  products:'Facturación Portal Web en Línea - Gestión de Productos/Servicios',
  bulkProducts:'Facturación Portal Web en Línea - Gestión Masiva de Productos/Servicios',
  customers:'Facturación Web - Gestión de Clientes',config:'Registro y Configuración de Logo',
  invoice:'Emisión de Facturas Compra y Venta',anular:'Facturación - Portal Web Anulación',
  revertir:'Facturación - Portal Web Reversión',issued:'Reporte de Emisiones y Reimpresión de Facturas',
  today:'Reporte de Emisiones del día'
 };
 const title=()=>headings[page]||names[page];
 const docTypes={PAS:'PAS - PASAPORTE',CI:'CI - CÉDULA DE IDENTIDAD',CEX:'CEX - CÉDULA DE IDENTIDAD DE EXTRANJERO',NIT:'NIT - NÚMERO DE IDENTIFICACIÓN TRIBUTARIA',OD:'OD - OTRO DOCUMENTO DE IDENTIDAD'};
 const exceptions={'99001':'Extranjero no inscrito','99002':'Control Tributario','99003':'Ventas Menores'};
 const payments=['EFECTIVO','TARJETA','CHEQUE','TRANSFERENCIA BANCARIA','DEPÓSITO EN CUENTA','QR','PAGO POSTERIOR'];
 const reasons=['FACTURA MAL EMITIDA','NOTA DE CRÉDITO-DÉBITO MAL EMITIDA','DATOS DE EMISIÓN INCORRECTOS','FACTURA O NOTA DE CRÉDITO-DÉBITO DEVUELTA'];
 const units=['UNIDAD (BIENES)','UNIDAD (SERVICIOS)','BOLSA','BOTELLA','CAJA','CENTÍMETRO','DOCENA','DÍA','GRAMO','HORA','JUEGO','KILOGRAMO','LITRO','MES','METRO','METRO CUADRADO','PAQUETE','PAR','PIEZA','ROLLO','SERVICIO','TONELADA'];
 // Selección didáctica de siete dígitos, alineada a las actividades de cada ficha.
 const codes=[['4761000','4741000'],['6201000','6202000'],['4773000','4773900'],['4741100','9511000'],['6920000']];
 const productsByActivity=[
  [['Material de escritorio y útiles de oficina','Papel y productos de papel','Cuadernos y agendas','Artículos de archivo'],['Equipos y máquinas de oficina','Impresoras y accesorios']],
  [['Servicios de desarrollo de software','Diseño y programación de aplicaciones','Desarrollo de sitios web'],['Consultoría informática','Soporte técnico de sistemas','Mantenimiento de software']],
  [['Accesorios para mascotas','Correas y arneses','Camas para mascotas','Juguetes para mascotas'],['Alimentos para mascotas','Alimentos balanceados']],
  [['Equipos de computación','Periféricos y accesorios','Monitores','Equipos portátiles'],['Mantenimiento de equipos informáticos','Reparación de computadoras']],
  [['Servicios de Contabilidad y Elaboración de Estados Financieros','Asesoría Fiscal y Tributaria','Servicios de auditoría financiera','Servicios de teneduría de libros','Preparación de declaraciones tributarias','Otros servicios contables']]
 ];
 function activities(){
  return [ficha.main,ficha.extra].filter(Boolean).map((name,i)=>({code:codes[+ficha.id-1][i],name,label:'Actividad '+(i?'S':'P')+' - '+name+' - '+codes[+ficha.id-1][i]}))
 }
 function assigned(){
  return activities().flatMap(({code},a)=>productsByActivity[+ficha.id-1][a].map((label,i)=>({
   caeb:code,sin:String(ficha.id==='5'?1004065+i:9100000+(+ficha.id*1000)+100*a+i+1),label
  })))
 }
 const products=()=> (db.products||[]).map(p=>({...assigned()[0],unit:units[[2,5].includes(+ficha.id)?1:0],...p}));
 const enabled=()=>!!(db.portalEnabled||db.products?.length||db.customers?.length||Object.values(db.periods).some(p=>p.sell.some(r=>r.origin==='Portal')));
 const clockParts=()=>Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'America/La_Paz',hourCycle:'h23',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 const currentTime=()=>{const t=clockParts();return [t.hour,t.minute,t.second].join(':')};
 const monthBegin=()=>'2026-'+k+'-01',monthEnd=()=>'2026-'+k+(k==='11'?'-30':'-31');
 const today=()=>m.billingDay||'2026-'+k+'-'+String(Math.min(+clockParts().day,k==='11'?30:31)).padStart(2,'0');
 const clock=()=>`<button class="fcDay" title="Cambiar día de práctica" data-action="fact:day">Día ${today().slice(-2)}</button>`;
 const val=id=>el(id)?.value?.trim()||'';
 const num=id=>parseAmount(val(id));
 const wrap=(rows,cls='')=>`<div class="fcGrid ${cls}">${rows}</div>`;
 const datum=(label,value)=>`<div class="fcDatum"><b>${label}</b><span>${esc(value)}</span></div>`;
 const row=(html,cls='')=>`<div class="fcActions ${cls}">${html}</div>`;
 const disabled=(text,icon='',cls='')=>{
  const name=text||(icon==='download'?'Descargar XML':'Reenviar correo electrónico');
  return btn('',text,icon,cls,'disabled aria-label="'+esc(name)+'" title="'+esc(name)+' · Solo demostración"')
 };
 const choose=(id,name,values,sel='',first='Seleccione una opción')=>dropdown(id,name,{'':first,...Object.fromEntries(values.map(x=>[x,x]))},sel);
 const endBtn=()=>btn('go:portalWeb','Salir','exit','orange');
 const inputCash=(id,label,n=0,extra='')=>field(id,label,money(n),'text','inputmode="decimal" data-cash '+extra);
 const mandatory='<span class="fcRequired">Los campos marcados con asterisco (*) son obligatorios.</span>';
 const clean=()=>btn('fact:clean','Limpiar','reset','orange');
 const search=(cmd='search')=>btn('fact:'+cmd,'Buscar','search');
 const matchText=(q,...values)=>simplify(values.join(' ')).includes(simplify(q||''));
 const info=(s,kind='')=>`<div class="fcInfo ${kind}">${ic('info',16)}<span>${s}</span></div>`;
 function pop(heading,body,footer='',extra=''){
  modal(heading,body,footer,true);dialog.className='fcModal '+extra;
 }
 function warn(msg,id){
  if(dialog.open)return fail(msg);
  const node=el(id);
  if(node){node.focus?.();node.scrollIntoView?.({block:'center'});node.setAttribute?.('aria-invalid','true')}
  clearTimeout(timer);el('live').innerHTML=`<div role="alert" class="toast fcError">${ic('info',20)}${esc(msg)}</div>`;
  timer=setTimeout(()=>el('live').innerHTML='',5200)
 }
 function taxpayer(){
  return box('Datos Básicos del Contribuyente',wrap(datum('NIT:',demoId)+datum('Dependencia:',ficha.fiscal)+datum('Nombre o Razón Social:',business.toUpperCase()),'fcTax'))
 }
 let lineItems,client,lookup,filter,pageIndex,perPage,picker,method,editing,viewer;
 function reset(route=page){
  lineItems=[];client=lookup=null;filter={};pageIndex=0;perPage=['habil','products','anular','revertir'].includes(route)?10:5;
  method=payments[0];editing=-1;picker=null;viewer=null;
 }
 function enter(a){
  const route=billPages.includes(a)&&!enabled()?'habil':a;
  reset(route);return route
 }
 function landing(){
  return `<div class="fcStart">${products().length?shortcut('go:invoice','Emisión Factura Compra Venta','bill'):shortcut('go:products','Gestión de Productos','settings')}</div>`
 }
 function signup(){
  const docs=['FACTURA COMPRA-VENTA','NOTA DE CRÉDITO-DÉBITO','FACTURA DE SEGUROS','NOTA CRÉDITO DÉBITO DESCUENTO'];
  return taxpayer()+box('Documentos Sectores asignados para la Emisión de Facturación Portal Web en Línea',
   `<p>Se habilitarán los siguientes tipos de facturas asignadas para su emisión.</p>${table(['N°','Tipo Documento Sector','Documento'],docs.map((name,i)=>`<tr><td>${i+1}</td><td>${name}</td><td>${i%2?'DOCUMENTO DE AJUSTE':'FACTURA CON DERECHO A CRÉDITO FISCAL'}</td></tr>`).join(''),'fcSectors')}${pager(4)}
    ${row(enabled()?'<strong class="fcSuccess">Solicitud guardada</strong>'+btn('go:products','Gestión de Productos','settings'):btn('fact:enable','Guardar Solicitud','done','green'),'fcEnd')}`)
 }
 function passive(){
  if(page==='config')return box('Logo Institucional','<p>No se tiene ninguna imagen registrada</p>'+disabled('Adicionar Nuevo Logo','check','green'))+
   box('Configuración de Impresión','<b>Tipo de Impresión:</b><div class="fcRadios"><label><input type="radio" disabled> ROLLO</label><label><input type="radio" checked disabled> CARTA</label></div>'+disabled('Guardar','done'))+info('Vista demostrativa. La impresión de práctica utiliza el formato de la factura de ejemplo.');
  return taxpayer()+box('Gestión Masiva de Productos/Servicios',row(['Descargar plantilla','Descargar códigos productos SIN','Descargar códigos Unidades Medida'].map(t=>disabled(t,'download','green')).join(''),'fcLeft')+
   '<p>Adjunte archivo .csv (delimitado por punto y coma) comprimido en formato ZIP</p>'+disabled('Adjuntar archivo','add')+
   row(['Registrar','Actualizar','Dar Baja'].map(t=>disabled(t)).join('')+endBtn()))+info('Vista demostrativa. Para registrar un producto usa Gestión de Productos.')
 }
 function pager(n,pick=false){
  const state=pick?picker:{pageIndex,perPage},size=state.perPage,last=Math.max(0,Math.ceil(n/size)-1),at=state.pageIndex;
  let start=Math.max(0,Math.min(at-2,last-4));
  const links=[['«',0],['‹',at-1],...Array.from({length:Math.min(5,last+1)},(_,i)=>[i+start+1,i+start]),['›',at+1],['»',last]];
  return `<div class="lpager"><b>${n} ${n===1?'registro':'registros'}</b>${links.map(([text,i])=>`<button class="${typeof text==='number'&&i===at?'pgsel':''}" data-action="fact:${pick?'pickPage':'page'}:${i}" ${i<0||i>last||i===at?'disabled':''}>${text}</button>`).join('')}<select aria-label="Filas por página" id="${pick?'fcPickSize':'fcSize'}">${opts({5:5,10:10,25:25,50:50},size)}</select></div>`
 }
 function list(headers,rows,renderRow,cls='',pick=false){
  const {pageIndex:i,perPage:size}=pick?picker:{pageIndex,perPage};
  return table(headers,rows.slice(i*size,(i+1)*size).map((r,j)=>renderRow(r,i*size+j)).join('')||`<tr><td class="nothing" colspan="${headers.length}">Ningún registro fue encontrado con los criterios de búsqueda</td></tr>`,cls)+pager(rows.length,pick)
 }
 const findBar=(cmd,q='')=>`<div class="fcSearch"><label for="${cmd}">Buscar</label><input type="search" placeholder="Criterio..." id="${cmd}" value="${esc(q)}"><button title="Buscar" aria-label="Buscar en la lista" class="btn" data-action="fact:${cmd}">${ic('search',15)}</button></div>`;
 function catalog(){
  const entries=products().map((r,i)=>({...r,i})).filter(r=>matchText(filter.q,r.caeb,r.sin,r.label,r.name,r.code,r.unit));
  const data=list(['N°','Código Producto SIN','Código Actividad CAEB','Descripción Producto SIN','Código Producto Contribuyente','Descripción Producto Contribuyente','Precio','Unidad de Medida',''],entries,(p,i)=>
   `<tr><td>${i+1}</td><td>${p.sin}</td><td>${p.caeb}</td><td>${esc(p.label)}</td><td>${esc(p.code)}</td><td>${esc(p.name)}</td><td>${money(p.price)}</td><td>${esc(p.unit)}</td><td>${tool('fact:editProd:'+p.i,'Modificar producto','edit')}${tool('fact:delProd:'+p.i,'Eliminar producto','trash')}</td></tr>`,'fcCatalog');
  return taxpayer()+box('Listado de Productos/Servicios habilitados a su NIT',
   row(btn('fact:addProd','Añadir Producto','add','green'))+findBar('productSearch',filter.q)+data+row(endBtn(),'fcEnd'))
 }
 function pickProduct(){
  const choices=assigned().filter(r=>matchText(picker.q,r.caeb,r.sin,r.label));
  pop('Listado de Productos y Servicios Asignados por su(s) Actividad(es) Económica(s)',findBar('pickSearch',picker.q)+
   list(['N°','Código Producto SIN','Código Actividad CAEB','Descripción Producto SIN',''],choices,(r,i)=>
   `<tr><td>${i+1}</td><td>${r.sin}</td><td>${r.caeb}</td><td>${esc(r.label)}</td><td>${btn('fact:pick:'+r.sin,'Seleccionar','check','green')}</td></tr>`,'fcPick',true),btn('close','Cancelar','cross','danger'),'fcChooser')
 }
 function editProduct(index,selected){
  const p=selected||products()[index];if(!p)return;
  pop(index<0?'Registrar Producto o Servicio a su NIT':'Modificar Producto o Servicio',
   wrap(datum('Descripción Producto SIN:',p.label)+datum('Código Producto SIN:',p.sin)+datum('Código Actividad CAEB:',p.caeb)+
   field('fcCode','Código Producto Contribuyente: *',p.code,'text','maxlength="32"')+
   `<label class="control">Descripción Producto Contribuyente: *<textarea id="fcLabel" rows="4" maxlength="500">${esc(p.name)}</textarea></label><small id="fcLabelCount">${500-(p.name||'').length} restantes.</small>`+
   field('fcPrice','Precio: *',p.price?money(p.price):'','text','inputmode="decimal" data-cash')+
   choose('fcMeasure','Unidad de Medida: *',units,p.unit,'Seleccione una unidad de medida'),'fcProductForm')+mandatory,
   btn('fact:saveProd:'+index+':'+p.sin,index<0?'Registrar':'Modificar','check','green')+btn('close','Cancelar','cross','danger'))
 }
 function storeProduct(index,sin){
  const ref=assigned().find(p=>p.sin===sin),code=val('fcCode'),name=val('fcLabel'),price=num('fcPrice'),unit=val('fcMeasure');
  if(!ref||!code||!name||!(price>0)||!units.includes(unit))return fail('Completa el código, la descripción, un precio mayor a cero y la unidad de medida.');
  if(products().some((p,i)=>i!==index&&simplify(p.code)===simplify(code)))return fail('Este código de producto ya está registrado para el NIT.');
  const product={...ref,code,name,price,unit};db.products??=[];
  if(index<0)db.products.unshift(product);else db.products[index]=product;
  db.portalEnabled=true;finish(index<0?'Producto registrado correctamente.':'Producto modificado correctamente.')
 }
 function finish(msg){
  save();close();filter={};pageIndex=0;render();if(!volatile)toast(msg)
 }

 function key(c){return [c.type||'CI',c.code,c.complement||''].map(x=>simplify(String(x))).join('|')}
 function findClient(q){
  const fromDB=(db.customers||[]).find(x=>key(x)===key(q)||(!x.type&&simplify(x.code)===simplify(q.code)&&!q.complement));
  if(fromDB)return {...fromDB,...q};
  if(q.type==='NIT'){
   const p=fichas.find(x=>[x.nit,x.nit.slice(4)].includes(q.code.toUpperCase()));
   if(p)return {...q,code:p.nit,name:p.name,email:p.mail};
   const sample=Object.values(db.periods).flatMap(p=>p.sell).find(x=>simplify(x.doc)===simplify(q.code)&&!x.special&&(!x.docType||x.docType==='NIT'));
   const demo=({'SIM-001':'Comercial Horizonte','SIM-002':'Almacenes Sol','SIM-915':'Grupo Cumbre'})[q.code.toUpperCase()];
   if(sample||demo)return {...q,name:sample?.name||demo}
  }
  if(q.type==='CI'&&q.code==='12345678'&&!q.complement)return {...q,name:'VILLEGAS'};
  return null
 }
 function identity(c={}){
  return dropdown('fcType','Tipo Documento:',{'':'Seleccione un Tipo Documento',...docTypes},c.type||'')+
   field('fcDoc','N° Documento/NIT:',c.code||'','text','maxlength="28" autocomplete="off"')+
   field('fcComp','Cód. Complemento:',c.complement||'','text','maxlength="6" '+(c.type==='CI'?'':'disabled'))
 }
 function contactFields(c={},writable=true){
  const lock=writable?'':' disabled',basic=' disabled';
  return wrap(field('fcKind','Tipo Doc.:',docTypes[c.type]||'','text',basic)+field('fcID','N° Documento:',c.code,'text',basic)+
   field('fcExtra','Complemento:',c.complement,'text',basic)+
   field('fcName','Razón Social (*):',c.name,'text','maxlength="100"'+lock,'fcFull')+
   field('fcMail','E-mail:',c.email,'email','maxlength="100"'+lock)+field('fcCell','Celular:',c.cell,'tel','maxlength="18"'+lock)+
   field('fcPhone','Teléfono:',c.phone,'tel','maxlength="18"'+lock),'fcThree')
 }
 function contactBody(){
  return contactFields(client||lookup||{},!!lookup)+row(lookup?(client?btn('fact:unlockClient','Modificar','edit','danger'):btn('fact:saveClient','Agregar/Actualizar Cliente','check','green')):disabled('Agregar/Actualizar Cliente','check','green'))
 }
 function clientPage(){
  return box('Búsqueda de Clientes',`<div class="fcLookup">${identity(lookup||{type:'CI'})}${row(search('findClient')+clean())}</div><hr><div id="fcContact">${contactBody()}</div>`)
 }
 function getIdentity(){return {type:val('fcType'),code:val('fcDoc').toUpperCase(),complement:val('fcType')==='CI'?val('fcComp').toUpperCase():''}}
 function lookupClient(){
  const q=getIdentity();
  if(!docTypes[q.type])return warn('Selecciona un tipo de documento.','fcType');
  if(!q.code)return warn('Escribe un documento ficticio para buscar al cliente.','fcDoc');
  if(Object.hasOwn(exceptions,q.code)&&page==='invoice')return warn('Para este código selecciona el caso especial correspondiente.','fcDoc');
  lookup=q;client=findClient(q);
  if(client?.code&&client.code!==q.code){el('fcDoc').value=client.code;lookup=getIdentity()}
  updateContact();
  if(!client)warn(page==='customers'?'Cliente sin registrar. Completa la razón social y pulsa Agregar/Actualizar Cliente.':'El documento no está registrado en esta práctica. Pulsa Agregar Cliente para completar sus datos.')
 }
 function changeIdentity(){
  lookup=client=null;
  if(el('fcComp')){el('fcComp').disabled=val('fcType')!=='CI';if(el('fcComp').disabled)el('fcComp').value=''}
  updateContact()
 }
 function updateContact(){
  if(page==='customers'){
   el('fcContact').innerHTML=contactBody();
   if(client)$$('#fcContact input').forEach(x=>x.disabled=true);
  }else{
   el('fcCustomerEmail').textContent=client?.email||'';
   el('fcClientBtn').innerHTML=lookup?btn('fact:contact',client?'Editar Datos Cliente':'Agregar Cliente',client?'edit':'user','green'):'';
   el('fcDetails').innerHTML=clientData(client)
  }
 }
 function contact(){
  if(!lookup||key(lookup)!==key(getIdentity()))return;
  pop('Datos del Contacto',contactFields(client||lookup)+mandatory+row(btn('fact:saveClient','Guardar y seleccionar')+btn('close','Cancelar','','soft'),'fcVertical'),'','fcWide')
 }
 function saveContact(){
  if(!lookup||key(lookup)!==key(getIdentity()))return warn('Vuelve a buscar el documento.','fcDoc');
  const name=val('fcName'),email=val('fcMail');
  if(!name)return warn('Escribe la razón social del cliente.','fcName');
  if(email&&!el('fcMail').checkValidity())return warn('Revisa el formato del correo electrónico.','fcMail');
  client={...lookup,name,email,cell:val('fcCell'),phone:val('fcPhone')};
  db.customers??=[];
  const i=db.customers.findIndex(c=>key(c)===key(client));
  if(i<0)db.customers.push(client);else db.customers[i]=client;
  save();close();updateContact();if(!volatile)toast('Cliente guardado correctamente.')
 }
 function clientData(c){
  return wrap(datum('Razón Social (Cliente):',c?.name)+datum('Número de NIT/CI (Cliente):',c?.code)+datum('Correo Electrónico (Cliente):',c?.email)+datum('Cód. Complemento:',c?.complement))
 }
 const special=()=>document.querySelector('input[name="fcSpecial"]:checked')?.value||'';
 const specialName=id=>id==='99002'?'CONTROL TRIBUTARIO':id==='99003'?'VENTAS MENORES DEL DÍA':'';
 function buyer(id=''){
  if(!id)return wrap(identity()+'<div class="fcDatum"><b>Correo Electrónico:</b><span id="fcCustomerEmail"></span></div>'+
   `<div id="fcClientBtn"></div>${btn('fact:findClient','Buscar Cliente','search')}`,'fcBuyer')+
   box('Datos Básicos del Cliente',`<div id="fcDetails">${clientData(client)}</div>`);
  return box('Datos Básicos del Cliente',wrap(datum('Fecha Emisión:',fmtDate(today())+' '+currentTime()).replace('<span>','<span id="fcSpecialDate">')+datum('Número de NIT/CI (Cliente):',id)+
   (id==='99001'?field('fcForeign','Razón Social Extranjero No Inscrito:','','text','maxlength="100"'):datum('Razón Social:',specialName(id)))+
   (id==='99002'?'':field('fcForeignMail','Correo Electrónico (Opcional):','','email','maxlength="100"'))))
 }
 function branchAddress(i){return 'Sucursal: '+i+' - '+ficha.address+' - '+ficha.city+' ('+(+i?'Casa matriz':'Domicilio fiscal')+')'}
 const transaction=()=>box('Datos de la Transacción Comercial',
  wrap('<label class="control">Dato de la Sucursal:<select id="fcBranch">'+option('','Seleccione una Sucursal','')+option('0',branchAddress(0),'')+option('1',branchAddress(1),'')+'</select></label>'+
   dropdown('fcActivity','Actividad:',{'':'Seleccione una Actividad',...Object.fromEntries(activities().map(a=>[a.code,a.label]))},'')+
   `<div class="fcDatum"><b>Casos Especiales:</b><div class="fcRadios">${[['','Ninguna'],...Object.entries(exceptions)].map(([id,s])=>`<label><input type="radio" name="fcSpecial" value="${id}" ${id?'':'checked'}> ${id?id+' ('+s+')':s}</label>`).join('')}</div></div>`,'fcFullRow')+
  `<div id="fcBuyer">${buyer()}</div>`);
 function productOptions(code=''){
  const eligible=products().filter(p=>!code||code===p.caeb);
  return option('',!products().length?'Sin productos registrados':eligible.length?'Seleccione un producto':'Sin productos para esta actividad','')+eligible.map(p=>option(p.code,p.code+' - '+p.name,'')).join('')
 }
 function issue(){
  if(m.closed)return taxpayer()+info('El RCV de '+monthText(k)+' está consolidado. Para emitir una factura, '+shortcut('month','elige un período abierto','calendar')+'.');
  return `<h2 class="fcTitle">Emisión de Facturas Compra y Venta</h2>${taxpayer()}<label class="fcCont"><input type="checkbox" disabled> Registro de Documentos Fiscales emitidos por Contingencia</label>
   ${transaction()}
   ${box('Detalle de la Transacción Comercial',
    `<div id="fcEmpty">${availability()}</div>${wrap(
     `<label class="control">Código/Descripción:<select id="fcProduct">${productOptions()}</select></label>`+
     inputCash('fcQty','Cantidad:',100)+
     `<label class="control">Descripción Adicional:<span><textarea id="fcDesc" maxlength="500" rows="3"></textarea><small id="fcDescCount">500 caracteres restantes.</small></span></label>`+
     '<div class="fcDatum"><b>Unidad Medida:</b><span id="fcUnit"></span></div>'+
     inputCash('fcUnitPrice','Precio Unitario (Bs):')+inputCash('fcDiscount','Descuento (Bs):'),'fcEntry')}
    ${row(btn('fact:addLine','Adicionar','cart'))}
    <div id="fcLines">${linesTable()}</div>
    <div class="fcPay"><b>SubTotal:</b><span id="fcSum">Bs 0,00</span>${inputCash('fcOther','Monto Descuento:')}
    <b>Total:</b><strong id="fcTotal">Bs 0,00</strong><b>Monto Total Sujeto IVA:</b><strong id="fcBase">Bs 0,00</strong>
    ${btn('fact:payment','Método de Pago','money','soft')}<strong id="fcMethod">${method}</strong></div>`)}
    ${row(btn('fact:emit','Emitir','add')+clean(),'fcFinish')}`
 }
 function availability(code=''){
  if(products().some(p=>!code||p.caeb===code))return '';
  return info((products().length?'Esta actividad aún no tiene productos. ':'Antes de facturar, registra un producto o servicio. ')+shortcut('go:products','Gestión de Productos','settings'))
 }
 function linesTable(){
  return table(['Código/Descripción','Cantidad','Unidad Medida','Precio Unitario','Descuento por Producto','Subtotal por Producto',''],
   lineItems.map((r,i)=>`<tr><td>${esc(r.code)} - ${esc(r.name)}<br>${esc(r.extra)}</td><td>${money(r.qty)}</td><td>${esc(r.measure)}</td><td>${money(r.unit)}</td><td>${money(r.discount)}</td><td>${money(r.amount)}</td><td>${tool('fact:editLine:'+i,'Modificar detalle','edit')}${tool('fact:delLine:'+i,'Eliminar detalle','trash')}</td></tr>`).join('')||
   '<tr><td colspan="7">Ningún producto/servicio seleccionado</td></tr>','fcLines')
 }
 function refreshTotals(){
  const subtotal=sum(lineItems),discount=num('fcOther'),total=subtotal-discount;
  el('fcSum').textContent=bs(subtotal);
  el('fcTotal').textContent=el('fcBase').textContent=total>=0?bs(total):'—';
 }
 function fillLine(p){
  el('fcDesc').value='';el('fcDescCount').textContent='500 caracteres restantes.';
  el('fcUnit').textContent=p?.unit||'';
  el('fcUnitPrice').value=money(p?.price);
  el('fcQty').value='1,00';el('fcDiscount').value='0,00'
 }
 function refreshLines(){el('fcLines').innerHTML=linesTable();refreshTotals()}
 function editLine(i){
  const r=lineItems[i];editing=i;
  pop('Modificar detalle de la transacción',wrap(datum('Código/Descripción:',r.code+' - '+r.name)+datum('Unidad Medida:',r.measure)+
   inputCash('fcModQty','Cantidad:',r.qty)+inputCash('fcModPrice','Precio Unitario (Bs):',r.unit)+inputCash('fcModDisc','Descuento (Bs):',r.discount)+
   `<label class="control">Descripción Adicional:<textarea maxlength="500" id="fcModText" rows="3">${esc(r.extra)}</textarea></label>`,'fcOne'),
   btn('fact:updateLine','Modificar','check','green')+cancel())
 }
 function putLine(edit=false){
  const r=edit?lineItems[editing]:products().find(x=>x.code===val('fcProduct'));
  if(!r)return warn('Selecciona un producto registrado para esta actividad.','fcProduct');
  if(val('fcActivity')&&val('fcActivity')!==r.caeb)return warn('El producto pertenece a otra actividad.','fcActivity');
  const qty=num(edit?'fcModQty':'fcQty'),unit=num(edit?'fcModPrice':'fcUnitPrice'),discount=num(edit?'fcModDisc':'fcDiscount'),extra=val(edit?'fcModText':'fcDesc');
  if(!(qty>0))return warn('La cantidad debe ser mayor a cero.','fcQty');
  if(!(unit>0))return warn('Escribe un precio unitario mayor a cero.','fcUnitPrice');
  const gross=Math.round(qty*unit/100),amount=gross-discount;
  if(!(amount>0&&gross<1e11&&discount>=0))return warn('Revisa el importe y el descuento del producto. El subtotal debe ser positivo.','fcDiscount');
  const item={code:r.code,name:r.name,caeb:r.caeb,sin:r.sin,measure:edit?r.measure:r.unit,qty,unit,discount,extra,amount};
  if(edit){lineItems[editing]=item;close()}else{
   lineItems.push(item);el('fcProduct').value='';fillLine();
   if(!val('fcActivity')){el('fcActivity').value=r.caeb;activityChange()}
  }
  refreshLines()
 }
 function activityChange(){
  const code=val('fcActivity');
  if(lineItems.some(r=>r.caeb!==code)){
   el('fcActivity').value=lineItems[0].caeb;return warn('Retira el detalle de la actividad anterior antes de cambiarla.','fcActivity')
  }
  el('fcProduct').innerHTML=productOptions(code);el('fcEmpty').innerHTML=availability(code);fillLine()
 }
 function emit(){
  if(m.closed||!enabled())return;
  const branch=val('fcBranch'),activity=val('fcActivity'),id=special();
  if(!['0','1'].includes(branch))return warn('Selecciona una sucursal.','fcBranch');
  if(!activities().some(a=>a.code===activity))return warn('Selecciona la actividad económica.','fcActivity');
  let customer=client;
  if(id){
   customer={name:id==='99001'?val('fcForeign'):specialName(id),code:id,type:'NIT',email:val('fcForeignMail')};
   if(!customer.name)return warn('Escribe el nombre del cliente extranjero.','fcForeign');
   if(customer.email&&!el('fcForeignMail').checkValidity())return warn('Revisa el correo electrónico.','fcForeignMail')
  }else if(!customer||key(getIdentity())!==key(customer))return warn('Busca al cliente o regístralo antes de emitir.','fcDoc');
  if(val('fcProduct'))return warn('Pulsa Adicionar para incluir el producto seleccionado o quita la selección.','fcProduct');
  if(!lineItems.length||lineItems.some(r=>r.caeb!==activity))return warn('Adiciona al menos un producto de la actividad elegida.','fcProduct');
  const extra=num('fcOther'),amount=sum(lineItems)-extra,discount=sum(lineItems,'discount')+extra;
  if(!(extra>=0&&amount>0&&amount<1e11))return warn('Revisa el descuento general y el total a pagar.','fcOther');
  let n=0;
  for(const p of Object.values(db.periods))for(const r of p.sell)if(/^\d{1,9}$/.test(r.num))n=Math.max(n,+r.num);
  while(documents().some(r=>Number(r.num)===n+1))n++;
  const number=String(n+1),date=today(),time=currentTime();
  const sale={id:'F'+Date.now(),date,time,branch,activity,num:number,special:id,docType:customer.type,doc:customer.code,
   name:customer.name,complement:customer.complement||'',email:customer.email||'',amount,base:amount,discount,gross:amount+discount,extra,
   desc:lineItems.map(x=>money(x.qty)+' × '+x.name).join(', '),paymethod:method,origin:'Portal',type:'',ok:true,lines:lineItems.slice(),
   auth:'SIM-'+ficha.id+'-'+date.replaceAll('-','')+'-'+number.padStart(6,'0')};
  m.sell.push(sale);m.salesSeen=false;save();reset();render();window.scrollTo(0,0);
  preview(sale,false,true);
 }

 // Solo se combinan los períodos activos. Las otras versiones de un ejercicio quedan en el historial.
 const documents=()=>Object.values(db.periods).flatMap(p=>p.sell).filter(r=>r.origin!=='Manual')
  .sort((a,b)=>b.date.localeCompare(a.date)||+b.num-+a.num);
 const auth=r=>r.auth||'DEMO-'+r.id;
 const status=r=>isCancelled(r)?'ANULADO':'ACTIVO';
 const allowed=(r,reverse)=>!!r&&m.sell.includes(r)&&r.origin!=='Manual'&&!m.closed&&!r.restoredOn&&isCancelled(r)===reverse;
 const adjust=()=>['anular','revertir'].includes(page);
 const dates=()=>field('fcFrom','Fecha de emisión inicial:',filter.from,'date')+field('fcTo','Fecha de emisión final:',filter.to,'date');
 function searchForm(){
  const clients=Array.from(new Set(documents().map(r=>r.name))).sort();
  const criteria=adjust()?
   field('fcNumber','Número Factura:',filter.number,'text','inputmode="numeric" maxlength="12"')+field('fcCuf','CUF:',filter.cuf,'text','maxlength="70"')+dates():
   dates()+choose('fcSector','Tipo documento:',['FACTURA COMPRA-VENTA','NOTA DE CRÉDITO-DÉBITO'],filter.sector,'Seleccione un Tipo Documento')+
   choose('fcWho','Cliente:',clients,filter.who,'Seleccione un Cliente')+
   choose('fcStatus','Estado:',['ACTIVO','ANULADO'],filter.status,'Seleccione el Estado de las Facturas');
  return box(adjust()?'Por favor introduzca la siguiente información para '+(page==='anular'?'anulación':'reversión'):'Criterios de Búsqueda',
   wrap(criteria)+row(search()+clean()+(adjust()?'':btn('fact:report','Generar Reporte','print','green')),adjust()?'fcCenter':''))
 }
 function runSearch(report=false){
  const from=val('fcFrom'),to=val('fcTo');
  if(from&&to&&from>to)return warn('La fecha inicial debe ser anterior o igual a la final.','fcFrom');
  filter={from,to,number:val('fcNumber'),cuf:val('fcCuf'),sector:val('fcSector'),who:val('fcWho'),status:val('fcStatus'),show:true};
  pageIndex=0;render();
  if(report)makeReport()
 }
 function results(){
  if(page==='today')return documents().filter(r=>r.date===today());
  if(!filter.show)return [];
  const {from,to,number,cuf,sector,who,status:state,q}=filter;
  return documents().filter(r=>(!adjust()||allowed(r,page==='revertir'))&&(!number||+r.num===+number)&&
   (!cuf||simplify(auth(r))===simplify(cuf))&&(!from||r.date>=from)&&(!to||r.date<=to)&&
   (!sector||sector==='FACTURA COMPRA-VENTA')&&(!who||r.name===who)&&(!state||status(r)===state)&&
   matchText(q,r.name,r.doc,auth(r),r.num))
 }
 function changeStatusPage(){
  const rev=page==='revertir';
  return taxpayer()+searchForm()+(filter.show?box('Se tiene registrada la siguiente Información',
   `<b class="fcLimit">Solo se muestran documentos del período de práctica abierto (${monthText(k)}) que admiten ${rev?'reversión':'anulación'}.</b>`+
   findBar('adjustSearch',filter.q)+list(['Nro Factura','CUF','Documento Sector','Número de Documento/NIT','Nombre/Razón Social','Monto','Fecha de Emisión',rev?'Fecha de Anulación':'Fecha de Reversión',''],results(),
   (r)=>`<tr><td>${esc(r.num)}</td><td>${esc(auth(r))}</td><td>FACTURA COMPRA-VENTA</td><td>${esc(r.doc)}</td><td>${esc(r.name)}</td><td>${money(r.amount)}</td><td>${fmtDate(r.date)}</td><td>${rev?fmtDate(r.cancellation.date):''}</td><td>${btn('fact:confirm:'+r.id,rev?'Revertir':'Anular')}</td></tr>`,'fcReports')):'')
 }
 function confirmStatus(r){
  const rev=page==='revertir';
  if(!adjust()||!allowed(r,rev))return;
  pop(rev?'Confirmar Reversión':'Confirmar Anulación',
   `<p>¿Está seguro de ${rev?'revertir la anulación de':'anular'} la factura N.º ${esc(r.num)} de ${esc(r.name)} por ${bs(r.amount)}?</p>`+
   (rev?info('Al revertir, la factura volverá a estar válida en Ventas. En este ejercicio ya no podrás anularla otra vez.'):
    wrap(choose('fcReason','TIPO MOTIVO ANULACIÓN:',reasons,'','Seleccione un tipo')+
    '<label class="control">DESCRIPCIÓN MOTIVO:<textarea id="fcReasonText" rows="3" maxlength="350"></textarea></label>','fcOne')),
    btn('fact:commit:'+r.id+':'+page,rev?'Revertir':'Anular','check','green')+btn('close','Cancelar','cross','danger'))
 }
 function commitStatus(r,route){
  const rev=route==='revertir';
  if(page!==route||!adjust()||!allowed(r,rev))return;
  if(rev)r.restoredOn=today();
  else{
   const reason=val('fcReason'),text=val('fcReasonText');
   if(!reasons.includes(reason)||!text)return fail('Selecciona el motivo y escribe la descripción de la anulación.');
   r.cancellation={date:today(),time:currentTime(),reason,text}
  }
  m.salesSeen=false;save();close();pageIndex=0;render();
  if(!rev)pop('Anulación Portal Web',`<p>Se anuló la factura N.º ${esc(r.num)}. El Registro de Ventas ya muestra el estado ANULADA.</p>`,
   btn('fact:receipt:'+r.id,'Imprimir Anulación','print','green')+btn('close','Salir','exit','orange'));
  else if(!volatile)toast('Reversión registrada. La factura vuelve a estar válida en Ventas.')
 }
 function statsPage(){
  const day=page==='today',rows=results();
  const tbl=list(['N° Factura','N° CUF','Tipo Documento Sector','Razón Social','Fecha Emisión','Monto Total','Estado','Reimprimir Factura Emitida','Reimprimir Factura Anulada','Descargar XML','Reenviar Correo Electrónico'],rows,r=>{
   const cancelled=isCancelled(r),print=tool('fact:receipt:'+r.id,'Reimprimir '+(cancelled?'anulación':'factura')+' N.º '+esc(r.num),'print','fcSmall');
   return `<tr><td>${esc(r.num)}</td><td>${esc(auth(r))}</td><td>FACTURA COMPRA-VENTA</td><td>${esc(r.name)}</td><td>${fmtDate(r.date)}</td><td>${money(r.amount)}</td><td class="${cancelled?'fcCancelled':''}">${status(r)}</td><td>${cancelled?'':print}</td><td>${cancelled?print:''}</td>
   <td>${cancelled?'':disabled('','download','soft')}</td><td>${disabled('','inbox','soft')}</td></tr>`
  },'fcReports');
  return (day?'':searchForm())+(day||filter.show?box(day?'Ventas del día':'Resultados de la búsqueda',tbl):'')+
   (day?row(btn('fact:reload','Actualizar','reset','orange')+btn('fact:report','Generar Reporte','print','green')):'')
 }
 function salesTable(rows,readOnly){
  const start=rowPage*limitRows,heads=['N°','Fecha de la Factura','N° de la Factura','Código de Autorización','NIT / CI Cliente','Complemento','Nombre o Razón Social','Importe Total de la Venta','Descuentos, Bonificaciones y Rebajas Sujetas a IVA','Importe Gift Card','Importe Base Para Débito Fiscal','Débito Fiscal','Estado','Código de Control','Tipo de Venta','Estado Consolidación','Acciones'];
  const body=rows.slice(start,start+limitRows).map((r,i)=>{
   const del=r.origin==='Manual'&&!m.closed&&!readOnly;
   return `<tr><td>${start+i+1}</td><td>${fmtDate(r.date)}</td><td>${esc(r.num)}</td><td>${esc(auth(r))}</td><td>${esc(r.doc)}</td><td>${esc(r.complement)}</td><td>${esc(r.name)}</td><td>${money(r.gross??r.amount)}</td><td>${money(r.discount)}</td><td>${money(r.gift)}</td><td>${money(r.base)}</td><td>${money(pct(r.base,13))}</td><td class="${isCancelled(r)?'fcCancelled':''}">${isCancelled(r)?'ANULADA':'VÁLIDA'}</td><td>${esc(r.control||'0')}</td><td>OTROS</td><td>${m.closed?'CONSOLIDADO':'PENDIENTE'}</td><td>${del?tool('remove:sell:'+r.id,'Eliminar','trash'):''}</td></tr>`
  }).join('');
  const last=Math.max(0,Math.ceil(rows.length/limitRows)-1);
  return table(heads,body||'<tr><td class="nothing" colspan="17">Sin registros</td></tr>','fcSales')+
   `<div class="lpager"><b>${rows.length} ${rows.length===1?'registro':'registros'}</b>${[['«',0],['‹',rowPage-1],[rowPage+1,rowPage],['›',rowPage+1],['»',last]].map(([c,i])=>`<button data-action="rows:${i}" ${i<0||i>last||rowPage===i?'disabled':''} class="${typeof c==='number'?'pgsel':''}">${c}</button>`).join('')}<select id="limitRows" aria-label="Registros por página">${opts({10:10,25:25,50:50,100:100},limitRows)}</select></div>`
 }
 function makeReport(){
  const data=results();
  if(!data.length)return warn('No hay facturas para generar el reporte.');
  showDocument('Reporte de Emisiones','Reporte-'+demoId,invoicePaper.report(data,page==='today'?fmtDate(today()):[filter.from?fmtDate(filter.from):'Inicio',filter.to?fmtDate(filter.to):'Fin'].join(' al ')))
 }
 function preview(r,cancelled=isCancelled(r),fresh=false){
  if(!r)return;
  const name=(cancelled?'Anulacion':'Factura')+'-'+demoId+'-'+r.num;
  showDocument(cancelled?'Anulación Portal Web':'Documento preliminar',name,cancelled?invoicePaper.receipt(r,fmtDate(today())+' '+currentTime()):invoicePaper.layout(r),fresh)
 }
 function showDocument(heading,name,sheets,fresh=false){
  viewer={name,sheets,zoom:100};
  pop(heading,`<section class="bzViewer"><div class="bzToolbar"><span class="bzFilename">${ic('file',16)}${esc(name)}.pdf</span>
  <div class="bzZoom"><span id="fcPageNo">1</span> / ${sheets.length}${tool('fact:minus','Reducir','bzMinus','bzAct')}<output id="fcZoom">100%</output>${tool('fact:plus','Ampliar','add','bzAct')}${tool('fact:fit','Ajustar a la página','bzFit','bzAct')}</div>
  <div>${tool('fact:download','Descargar PDF de práctica','download','bzAct')}${tool('print','Imprimir','print','bzAct')}</div></div>
  <div class="bzCanvas" id="fcPaper" style="--zoom:1" tabindex="0" aria-label="Documento de práctica">${mailPaper.svg(sheets)}</div></section>`,
   (fresh?'<strong role="status" class="fcSuccess">Factura emitida correctamente</strong>'+btn('fact:sales','Ver en Ventas','cart'):'')+btn('close','Cerrar','','soft'),'fcDoc');
  el('fcPaper')?.addEventListener?.('scroll',e=>{
   const canvas=e.currentTarget,h=canvas.querySelector('.bzSheet').clientHeight+12;
   el('fcPageNo').textContent=Math.min(sheets.length,1+Math.floor((canvas.scrollTop+canvas.clientHeight/2)/h))
  })
 }
 function view(){
  switch(page){
   case 'portalWeb':return '';
   case 'habil':return signup();
   case 'products':return catalog();
   case 'bulkProducts':case 'config':return passive();
   case 'customers':return clientPage();
   case 'invoice':return issue();
   case 'anular':case 'revertir':return changeStatusPage();
   case 'issued':case 'today':return statsPage();
   default:return otherPage()
  }
 }

 function action(command,arg,other){
  switch(command){
   case 'download':if(viewer)mailPaper.save(viewer.sheets,viewer.name);return;
   case 'plus':case 'minus':case 'fit':
    if(!viewer)return;
    viewer.zoom=command==='fit'?100:Math.max(50,Math.min(250,viewer.zoom+(command==='plus'?25:-25)));
    el('fcZoom').textContent=viewer.zoom+'%';el('fcPaper').style.setProperty('--zoom',viewer.zoom/100);return;
   case 'day':
    return pop('Día de práctica',wrap(field('fcDay','Fecha del ejercicio:',today(),'date','min="'+monthBegin()+'" max="'+monthEnd()+'" required'),'fcOne')+
     info('La emisión y las ventas del día usan esta fecha dentro de '+monthText(k)+'.'),cancel()+btn('fact:setDay','Guardar','done'));
   case 'setDay':{
    const d=val('fcDay');if(!el('fcDay').reportValidity()||d<monthBegin()||d>monthEnd())return;
    m.billingDay=d;save();close();
    if(page==='invoice'){
     document.querySelector('.fcDay').textContent='Día '+d.slice(-2);
     const date=el('fcSpecialDate');if(date)date.textContent=fmtDate(d)+' '+currentTime()
    }else render();return
   }
   case 'enable':
    db.portalEnabled=true;save();go('products');if(!volatile)toast('Solicitud guardada. Ya puedes registrar tus productos.');return;
   case 'clean':case 'reload':reset();render();return;
   case 'page':pageIndex=+arg;return render();
   case 'productSearch':case 'adjustSearch':filter.q=val(command);pageIndex=0;return render();
   case 'addProd':picker={perPage:5,pageIndex:0,q:''};return pickProduct();
   case 'pickPage':picker.pageIndex=+arg;return pickProduct();
   case 'pickSearch':picker.q=val('pickSearch');picker.pageIndex=0;return pickProduct();
   case 'pick':return editProduct(-1,assigned().find(x=>x.sin===arg));
   case 'editProd':return editProduct(+arg);
   case 'saveProd':return storeProduct(+arg,other);
   case 'delProd':return pop('Eliminar producto o servicio','<p>¿Deseas retirar <b>'+esc(products()[+arg].name)+'</b> del catálogo? Se conservarán las facturas emitidas.</p>',cancel()+btn('fact:removeProd:'+arg,'Eliminar','trash','danger'));
   case 'removeProd':db.products.splice(+arg,1);db.portalEnabled=true;return finish('Producto retirado del catálogo.');
   case 'findClient':return lookupClient();
   case 'contact':return contact();
   case 'saveClient':return saveContact();
   case 'unlockClient':
    for(const id of ['fcName','fcMail','fcCell','fcPhone'])el(id).disabled=false;
    el('fcContact').querySelector('.fcActions').innerHTML=btn('fact:saveClient','Agregar/Actualizar Cliente','check','green');
    el('fcName').focus();return;
   case 'addLine':return putLine();
   case 'editLine':return editLine(+arg);
   case 'updateLine':return putLine(true);
   case 'delLine':lineItems.splice(+arg,1);return refreshLines();
   case 'payment':return pop('Método de Pago',wrap(choose('fcPayMethod','Método de Pago:',payments,method),'fcOne'),cancel()+btn('fact:setPay','Aceptar','check','green'));
   case 'setPay':if(!payments.includes(val('fcPayMethod')))return fail('Selecciona un método de pago.');
    method=val('fcPayMethod');el('fcMethod').textContent=method;return close();
   case 'emit':return emit();
   case 'sales':return go('sell',true,true);
   case 'search':return runSearch();
   case 'report':return page==='today'?makeReport():runSearch(true);
   case 'confirm':return confirmStatus(m.sell.find(r=>r.id===arg));
   case 'commit':return commitStatus(m.sell.find(r=>r.id===arg),other);
   case 'receipt':return preview(documents().find(r=>r.id===arg))
  }
 }
 document.addEventListener('change',e=>{
  const t=e.target;
  switch(t.id){
   case 'fcType':changeIdentity();break;
   case 'fcActivity':activityChange();break;
   case 'fcProduct':fillLine(products().find(p=>p.code===t.value));break;
   case 'fcPickSize':picker.perPage=+t.value;picker.pageIndex=0;pickProduct();break;
   case 'fcSize':perPage=+t.value;pageIndex=0;render();break
  }
  if(t.name==='fcSpecial'){client=lookup=null;el('fcBuyer').innerHTML=buyer(t.value)}
 });
 document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id?.startsWith('fc'))t.removeAttribute('aria-invalid');
  if(['fcDoc','fcComp'].includes(t.id))changeIdentity();
  if(t.id==='fcOther')refreshTotals();
  if(t.id==='fcLabel'||t.id==='fcDesc')el(t.id+'Count').textContent=(500-t.value.length)+' caracteres restantes.'
 });
 document.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  const id=e.target.id;
  if(['pickSearch','productSearch','adjustSearch'].includes(id)){e.preventDefault();action(id)}
  if(id==='fcDoc'||id==='fcComp'){e.preventDefault();lookupClient()}
  if(id==='fcNumber'||id==='fcCuf'){e.preventDefault();runSearch()}
 });
 function guideSteps(){
  const last=m.sell.filter(r=>r.origin==='Portal').at(-1);
  const sample=ficha.id==='5'?'Usa el servicio 1004065. Registra EEFF-001 por Bs 250,00 y SC-003 por Bs 40,00. Al emitir, cambia el primer precio a Bs 400,00 y adiciona ambos servicios. El total debe ser Bs 440,00.':
   'Por ejemplo, registra «'+ficha.product+'» a '+bs(ficha.value*100)+' con un código propio y su unidad de medida.';
  return `<details class="fcGuide" ${billPages.includes(page)?'open':''}><summary>Práctica de facturación en línea</summary>
   <ol><li>${enabled()?'Portal habilitado para '+demoId+'.':shortcut('go:habil','Guarda la solicitud de habilitación')+' para activar el menú de este NIT.'}</li>
   <li>En ${shortcut('go:products','Gestión de Productos')}, elige Añadir Producto. ${sample}</li>
   <li>Abre ${shortcut('go:invoice','Emisión Factura Compra Venta')}, elige la sucursal 1 y la actividad. Busca al cliente de prueba con el NIT SIM-915 o agrega una CI ficticia. Pulsa Adicionar por cada ítem y luego Emitir.</li>
   <li>${last?'Factura '+esc(last.num)+' · '+bs(last.amount)+' · '+(isCancelled(last)?'ANULADA':'VÁLIDA')+'. ':''}Consulta ${shortcut('go:today','Ventas del Día')} y verifica el estado en el ${shortcut('fact:sales','Registro de Ventas')}. Cada factura se registra automáticamente. Evita volver a cargarla de forma manual.</li></ol>
   <small>Práctica opcional. Usa solo datos ficticios. El día y mes de la barra superior fijan la fecha del ejercicio. Las facturas válidas cambian los totales del período.</small></details>`
 }
 return {showDocument,action,view,enter,landing,title,clock,enabled,activities,preview,salesTable,guideSteps}
})();
