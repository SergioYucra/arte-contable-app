'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)), el=id=>document.getElementById(id);
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const simplify=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const fmtDate=d=>d.split('-').reverse().join('/');
let db=loadProfile(),volatile=false;



let k=db.month,m=db.periods[k],page='home',query={},marked=new Set(),verified=false,timer,dialog=el('modal');
function save(){cuenta.guardar(ficha.id,db)}
function toast(s){clearTimeout(timer);el('live').innerHTML=`<div class="toast">${ic('check',21)}${esc(s)}</div>`;timer=setTimeout(()=>el('live').innerHTML='',3500)}
const btn=(action,text,icon='',cls='',opt='')=>`<button type="button" class="btn ${cls}" data-action="${action}" ${opt}>${icon?ic(icon,18):''}${text}</button>`;
const shortcut=(action,text,icon='')=>`<button type="button" class="link" data-action="${action}">${icon?ic(icon,17):''}${text}</button>`;
const tool=(action,title,icon,cls='ghost')=>`<button type="button" class="${cls}" title="${title}" aria-label="${title}" data-action="${action}">${ic(icon,20)}</button>`;
const option=(id,text,val)=>`<option value="${esc(id)}" ${id==val?'selected':''}>${esc(text)}</option>`;
const opts=(obj,val)=>Object.entries(obj).map(([x,s])=>option(x,s,val)).join('');
const note=(s,cls='')=>`<div class="note ${cls}">${ic('info',18)}<div>${s}</div></div>`;
const tag=(s,cls='')=>`<span class="tag ${cls}">${s}</span>`;
const stat=(s,v)=>`<div class="stat"><span class="small">${s}</span><strong>${v}</strong></div>`;
const empty=(s,extra='')=>`<div class="empty">${ic('archive',30)}<p>${s}</p>${extra}</div>`;
const detail=arr=>`<div class="detail">${arr.map(([a,b])=>`<span>${a}</span><b>${b}</b>`).join('')}</div>`;
const field=(id,label,val='',type='text',other='',cls='')=>`<label class="control ${cls}">${label}<input id="${id}" name="${id}" type="${type}" value="${esc(val)}" ${other}></label>`;
const dropdown=(id,title,options,sel,cls='')=>`<label class="control ${cls}">${title}<select aria-label="${esc(title)}" name="${id}" id="${id}">${opts(options,sel)}</select></label>`;
const panel=(title,body,icon='file',extra='')=>`<section class="panel"><div class="head"><h2 class="row">${ic(icon,21)}${title}</h2>${extra}</div>${body}</section>`;
const table=(headers,rows,cls='')=>`<div class="scroll"><table class="${cls}"><thead><tr>${headers.map(x=>`<th class="${x.startsWith('#')?'num':''}">${x.replace(/^#/,'')}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
const tile=(id,ico,title,sub,cls='',extra='')=>`<button class="choice ${extra}" data-action="${id}"><span class="ico ${cls}">${ic(ico,23)}</span><span><b>${title}</b>${sub?`<small>${sub}</small>`:''}</span></button>`;
function modal(title,body,foot=btn('close','Entendido','','soft'),wide=false){
 dialog.className=wide?'wide':'';
 dialog.innerHTML=`<div class="modalbox"><div class="bar modhead"><h2 id="modtitle">${title}</h2>${tool('close','Cerrar','cross')}</div><div class="modbody"><div class="stack">${body}</div><div id="warning" role="alert" hidden></div></div>${foot?`<div class="modfoot">${foot}</div>`:''}</div>`;
 if(!dialog.open)dialog.showModal();
 dialog.querySelector('.modbody').scrollTop=0
}
function fail(msg){
 if(dialog.open){let t=el('warning');t.innerHTML=note(esc(msg),'warn');t.hidden=false;t.scrollIntoView({block:'nearest'})}
 else modal('Revisa los datos',note(esc(msg),'warn'))
}
const cancel=()=>btn('close','Cancelar','','soft');
function close(){if(dialog.open)dialog.close();dialog.innerHTML=''}
dialog.addEventListener?.('close',()=>{if(!dialog.open)dialog.innerHTML=''})

// Mapa de navegación de la Oficina Virtual. Cada ruta pertenece al simulador local.
const modules=[
 ['REGISTRO NACIONAL DE CONTRIBUYENTES','Subsistema de Registro Nacional de Contribuyentes',[
  ['rnc','Registro Nacional de Contribuyentes','building','Consultas y actualización del padrón de contribuyentes']]],
 ['INFORMACIÓN COMPLEMENTARIA DE CONTRIBUYENTES','Información Complementaria Contribuyentes',[
  ['bank','Registro Auxiliar de Bancarización','money','Registro y consulta de transacciones bancarizadas'],['hotel','Información Hoteles','building','Envío de información de establecimientos de hospedaje'],['eeff','Envío y Consultas Formulario – 605','file','Presentación de estados financieros'],['clinic','Clinica','add','Registro de información de clínicas']]],
 ['BUZÓN TRIBUTARIO','Plataforma Digital Que Permite la Recepción de Notificaciones',[
  ['inbox','Sistema de Buzón Tributario','inbox','Mensajes y notificaciones del contribuyente']]],
 ['FACILIDADES DE PAGO - FAP','Módulo de Registro de Solicitudes, Detalle de Deuda y Seguimiento',[
  ['manageFap','Gestión y Administración Facilidades de Pago','list','Seguimiento de solicitudes y cuotas'],['fap','Facilidades de Pago - Fap','money','Registro de solicitudes de facilidades de pago']]],
 ['RÉGIMEN COMPLEMENTARIO AL IMPUESTO AL VALOR AGREGADO (RC-IVA)','Régimen Complementario del Impuesto Al Valor Agregado RC-IVA',[
  ['mis','Mis Facturas','bill','Registro de facturas para el Formulario 110'],['dep','RC-IVA Dependientes, Contribuyentes e Independientes','user','Formulario 110 anexo al Formulario 610']]],
 ['TRÁMITES EN LÍNEA','Trámites en Línea',[
  ['tram','Trámites en Línea','screen','Registro y seguimiento de trámites'],['video','Agenda de Consultas y Trámites por Videoatención','calendar','Programación de videoatenciones'],['cita','Cita Previa','clock','Reserva de atención en oficina']]],
 ['SISTEMA DE FACTURACIÓN','Sistema de Facturación',[
  ['sfv','Autorización de Documentos Fiscales - Computarizadas Sfv','list','Consulta de autorizaciones de documentos fiscales'],['ajuste','Emisión de Documentos Fiscales de Ajuste','file','Documentos de ajuste'],['portalWeb','Facturación Portal Web en Línea','screen','Emisión de facturas en la modalidad Portal Web en Línea'],['sistema','Gestión de Autorización de Sistemas Informáticos de Facturación','settings','Administración de sistemas de facturación'],['manual','Facturación Manual','edit','Gestión de solicitudes de dosificación'],['rcv','Registro de Compras y Ventas','cart','Registro y consolidación de compras y ventas'],['sticker','Sticker-qr','grid','Consulta de códigos QR'],['zona','Ingreso a Zonas sin Internet','clock','Registro de ingresos a zonas sin conexión'],['piloto','Gestión de Autorización de Sistemas (piloto)','screen','Gestión de sistemas en modalidad piloto']]],
 ['GESTIÓN DE USUARIOS','Gestiona El Acceso de Usuarios, Permitiendo Crear, Modificar y Asignar Roles',[
  ['users','Administración de Usuario','user','Gestión de usuarios y permisos']]],
 ['DECLARACIÓN JURADA V2','Sistema de Declaraciones Juradas (ddjj)',[
  ['ddjj','Declaraciones Juradas (sdj) V2','file','Sistema de Declaraciones Juradas y Deudas Tributarias']]],
 ['DECLARACIONES JURADAS Y PORTAL DE TRÁMITES TRIBUTARIOS EN LÍNEA','Sistema de Declaraciones Juradas (ddjj)',[
  ['repeticion','Acción de Repetición','reset','Registro y seguimiento de solicitudes'],['exen','Exención','file','Consulta de trámites de exención']]],
 ['AGENTES DE INFORMACIÓN O.V','Agentes de Información',[
  ['cdi','Envío Operaciones Cdi','file','Información de operaciones CDI'],['prov','Envío de Proveedores','building','Registro de información de proveedores'],['f601','Envío de Formulario 601','file','Información del Formulario 601'],['iata','Envío Iata','screen','Envío de información IATA']]]
];
const rnav=[
 ['COMPRAS',[['registered','Registro de Compras'],['bulkBuy','Registro Masivo']]],
 ['VENTAS',[['sell','Registro de Ventas'],['bulkSell','Registro Masivo']]],
 ['CONSOLIDACIÓN',[['consolidate','Consolidación']]],
 ['CONSULTAS',[['query','Consultas']]],
 ['RECTIFICACIÓN RVC',[['revSell','Rectificación Ventas'],['revBuy','Rectificación Compras'],['bulkRevSell','Registro Masivo Ventas'],['bulkRevBuy','Registro Masivo Compras'],['revClose','Consolidación Rectificación']]],
 ['RECTIFICACIÓN PERIODOS ANTERIORES LCV',[['bulkOldSell','Registro Masivo Ventas'],['bulkOldBuy','Registro Masivo Compras'],['oldClose','Consolidación']]],
 ['GESTIÓN DUPLICADOS',[['dupSell','Consultas Ventas Duplicados'],['dupBuy','Consultas Compras Duplicados']]]
];
const pnav=[
 ['Habilitación de Modalidad Portal Web en Línea',[['habil','Solicitud de Habilitación']]],
 ['Configuración y Gestión',[['products','Gestión de Productos'],['bulkProducts','Gestión Masiva de Productos'],['customers','Gestión de Clientes'],['config','Configuración de Impresión']]],
 ['Emisión de Documentos Fiscales',[['invoice','Emisión Factura Compra Venta'],['nc','Emisión Nota Crédito/Débito']]],
 ['Administración de Anulaciones y Reversiones',[['anular','Registro de Anulación'],['revertir','Registro de Reversión']]],
 ['Monitoreo y Reportes',[['issued','Consultas de Control, Verificación y Reimpresión'],['today','Ventas del Día']]]
];
const dnav=[
 ['DECLARACIONES JURADAS Y DEUDAS TRIBUTARIAS',[['pending','Mis Declaraciones y Deudas Tributarias','list'],['extract','Extracto Tributario y Certificaciones de DDJJ','archive'],['rect','Detalle Tramites de Rectificatoria','file'],['hist','Historial de Procesos Tributarios','bill']]],
 ['PAGOS ANTICIPADOS',[['anticipo','Registro 3050/3051','bill']]],
 ['RETENCIONES',[['ret','Registrar','file']]],
 ['ENAJENACIÓN DE BIENES',[['enaj','Modulo 430','money']]]
];
const subapps=modules.flatMap(x=>x[2]), byId=Object.fromEntries(subapps.map(x=>[x[0],x]));
const children=groups=>groups.flatMap(x=>x[1]);
const names={...Object.fromEntries([...subapps,...children([...dnav,...pnav,...rnav])].map(([a,n])=>[a,n])),
 home:'Oficina Virtual Tributaria',dashboard:'Mi Situación Tributaria',start:'Acceso de práctica',buy:'Registro de Compras',consolidate:'Consolidar Compras y Ventas',invoice:'Emisión de Facturas Compra y Venta',portalWeb:'Solicitud - Pagina Principal',ddjj:'Declaraciones Juradas V3',pending:'Declaración Jurada',extract:'Extracto Tributario y Certificación de Declaraciones Juradas',f200:'Formulario 200 · IVA',f400:'Formulario 400 · IT',bulkBuy:'Registro de Compras Masivas',bulkSell:'Registro de Ventas Masivas'};
const rcvPages=['rcv','buy',...children(rnav).map(a=>a[0])],billPages=['portalWeb',...children(pnav).map(a=>a[0])],ddPages=['ddjj','f200','f400','f500',...Object.keys(tributario.titles),...children(dnav).map(a=>a[0])];
const extras={sell:['sell','Registro de Ventas','bill'],extract:['extract',names.extract,'archive'],consolidate:['consolidate',names.consolidate,'check']};
Object.assign(byId,extras);
function cleanFavs(){db.favs=Array.from(new Set(db.favs.map(a=>({buy:'rcv',invoice:'portalWeb',indep:'dep'})[a]||a).filter(a=>byId[a]))).slice(0,6);}cleanFavs();
const illustration=(n,alt='',cls='')=>`<img src="./recursos/${n}.png" alt="${alt}" class="${cls}" draggable="false">`;
const emblem=(a,n=23)=>['rcv','portalWeb','ddjj'].includes(a)?illustration(a,'','symbol'):ic(byId[a][2],n);
let demoMail=ficha.mail;
let term='',favEdit=null,dragIndex=-1,activeMenu=-1,section=-1,subtab=0,looked=false,limitRows=10,rowPage=0,dashTab=0;
const edu=()=>`<button class="edu" data-action="guide" aria-label="Guía de práctica" title="Guía de práctica · Elegir NIT">${ic('guide',17)}<span>SIAT Académico · </span>Guía de práctica</button>`;
const periodControl=()=>`<button class="monthcontrol" data-action="month" title="Cambiar periodo de práctica">${ic('calendar',16)}${abbreviate(k)}${ic('down',12)}</button>`;
const avatarFor=()=>`<span class="avatar">${ficha.initials}</span>`;
let avatar=avatarFor();
function profile(){
 return `<div class="profile"><button data-action="profile" aria-label="Datos de usuario" aria-expanded="false">${avatar}</button><div class="usermenu" id="pop" hidden><h3>Datos de Usuario</h3>${detail([['NIT',demoId],['Correo',demoMail],['Razón Social',business],['Dependencia',ficha.fiscal]])}${btn('go:rncInfo','Información del contribuyente','building','soft') }${btn('guide','Cambiar contribuyente','user','soft') }${btn('month','Cambiar periodo','calendar','soft')}${btn('guide','Guía de práctica','guide','soft')}${btn('salirCuenta','Cerrar Sesión','exit')}</div></div>`
}
function header(mode='office'){
 const dd=mode==='dd',dash=mode==='dashboard';
 return `<header class="ovtop ${mode}">${dd?tool('side','Mostrar u ocultar menú','menu','headicon')+`<button data-action="go:${moduleLanding()}" class="ddtitle">${moduleTitle()}</button>`:`<button data-action="go:home" class="brandlink" aria-label="Oficina Virtual Tributaria">${illustration(dash?'ovt-dd':'sin',dash?'Oficina Virtual Tributaria':'Impuestos Nacionales')}</button>`}${edu()}<div class="spread"></div>${dd&&(rcPage()||page==='f500')?'':periodControl()}${dd?tool('go:dashboard','Mi Situación Tributaria','grid','headicon'):''}${tool('night',db.night?'Modo claro':'Modo oscuro',db.night?'sun':'moon','headicon')}${dash?`<button class="person" data-action="go:rnc">${demoId}<br>${business}</button>`:mailTools()}${profile()}</header>`
}
function footer(){
 return `<footer class="ovfoot"><button class="person row" data-action="guide" title="Cambiar contribuyente">${avatar}<span><b>${business}</b><br>${demoMail}</span></button><div>SIAT Académico · El Arte de la Contabilidad<br>Simulación educativa independiente · Sin validez tributaria</div><div class="row">${tool('month','Periodo de práctica','calendar','headicon')}${tool('guide','Guía de práctica','guide','headicon')}${tool('salirCuenta','Cerrar Sesión','exit','headicon')}</div></footer>`
}
function favorites(){
 const list=favEdit||db.favs;
 return `<section class="quickarea"><div class="favhead"><b>${ic('star',20)} Acceso Rápido</b><button role="switch" aria-checked="${!db.hideFav}" aria-label="Mostrar accesos rápidos" class="switcher" data-action="toggleFav"><span>✓</span></button><div class="spread"></div>${tool('favHelp','Ayuda sobre favoritos','info','hint')}<button class="editfav" data-action="${favEdit?'customSave':'custom'}">${ic(favEdit?'check':'move',16)}${favEdit?'Guardar favoritos':'Personalizar favoritos'}</button></div>
 ${!db.hideFav||favEdit?`<div class="favgrid">${Array.from({length:6},(_,i)=>{
 const a=list[i],v=byId[a];return a?`<div class="favbox" data-pos="${i}" draggable="${!!favEdit}"><button title="${v[1]}" data-action="${favEdit?'moveFav:'+i:'go:'+a}" class="favopen"><span class="favi">${emblem(a)}</span><span>${v[1]}</span></button>${tool('unfav:'+a,'Quitar de favoritos','cross','unfav')}</div>`:`<button class="favbox blank" data-action="pickFav"><span class="favi">${ic('star',26)}</span>Agregar<br>favorito</button>`
 }).join('')}</div>`:''}</section>`
}
function cards(q=''){
 const filter=simplify(q);
 return modules.map(([title,desc,subs],i)=>{
 if(filter&&!simplify([title,desc,...subs.flatMap(x=>[x[0],x[1]])].join(' ')).includes(filter))return '';
 return `<div class="appbox" data-module="${i}"><button aria-expanded="false" title="${title}" class="appopen" data-action="menu:${i}">${illustration('mod'+i)}<span class="appname"><b>${title}</b><span>${desc}</span></span></button></div>`
 }).join('')||empty('No se encontraron aplicaciones.',btn('clearsearch','Mostrar todas','reset','soft'))
}
function portal(){
 return header()+`<main class="launcher ${favEdit?'editing':''}">${tool('go:dashboard','Mi Situación Tributaria','grid','togDash')}${illustration(db.night?'ovt-night':'ovt','Oficina Virtual Tributaria','ovtlogo')}${favorites()}<form class="lookup" id="lookup"><input id="search" placeholder="Buscar" autocomplete="off" value="${esc(term)}" aria-label="Buscar aplicaciones">${tool('clearsearch','Limpiar búsqueda','cross','erase')}${tool('find','Buscar','search','lens')}</form><div class="appgrid" id="modules">${cards(term)}</div><span class="version">v6 · Práctica</span></main>`+footer()
}
function dismissMenu(){
 activeMenu=-1;$('.menuveil')?.remove();$('.dropapps')?.remove();$('.appbox.chosen .appopen')?.setAttribute('aria-expanded','false');$('.appbox.chosen')?.classList.remove('chosen','above')
}
function openMenu(i){
 const prev=activeMenu;dismissMenu();if(prev===i)return;
 const current=$('[data-module="'+i+'"]');if(!current)return;
 activeMenu=i;
 const opts=modules[i][2];
 current.classList.add('chosen');current.querySelector('button').setAttribute('aria-expanded','true');
 current.insertAdjacentHTML('beforeend',`<div class="dropapps">${opts.map(([a,t,icon,desc])=>`<div class="dropitem"><button title="${t}" data-action="go:${a}"><span class="subpic">${emblem(a,20)}</span><span><b>${t}</b><small>${desc}</small></span></button>${tool('fav:'+a,db.favs.includes(a)?'Quitar de favoritos':'Agregar a favoritos','star','starred '+(db.favs.includes(a)?'gold':''))}</div>`).join('')}</div>`);
 const pos=current.getBoundingClientRect(),down=innerHeight-pos.bottom-10,up=pos.top-8;
 const above=down<Math.min(opts.length*84+8,430)&&up>down;
 current.classList.toggle('above',above);
 $('.dropapps').style.maxHeight=Math.max(132,Math.min(475,above?up:down))+'px';
 el('app').insertAdjacentHTML('beforeend','<div class="menuveil" data-action="dismiss"></div>')
}
function updateFav(a){
 const list=favEdit||db.favs, i=list.indexOf(a);
 if(i>=0)list.splice(i,1);else if(list.length<6)list.push(a);else return toast('Tienes seis favoritos. Quita uno para agregar otro.');
 if(!favEdit)save();close();
 $('.quickarea').outerHTML=favorites();
 if(activeMenu!==-1){const star=$('[data-action="fav:'+a+'"]');if(star){star.classList.toggle('gold',i<0);star.title=star.ariaLabel=i<0?'Quitar de favoritos':'Agregar a favoritos'}}
}
function moveFavorite(from,to){
 if(!favEdit||from<0||to<0)return;
 favEdit.splice(to,0,favEdit.splice(from,1)[0]);$('.quickarea').outerHTML=favorites()
}


function changePeriod(v){
 if(!months[v])return;
 k=db.month=v;m=db.periods[k];save();
 go(['f200','f400'].includes(page)?'pending':page);
}
function choosePeriod(){modal('Periodo de práctica',Object.keys(months).map(a=>{const p=db.periods[a],n=+!!p.forms[200].filed + +!!p.forms[400].filed;return tile('period:'+a,k===a?'check':'calendar',monthText(a),n===2?'IVA e IT presentados':p.closed?'RCV consolidado · '+n+' de 2 declaraciones':(!p.buy.length&&!p.sell.length?'Sin movimientos · Práctica libre':counted(p.buy.length,'compra')+' · '+counted(p.sell.length,'venta')+' · RCV abierto'),'',k===a?'sel':'')}).join('')+note('Cada mes es un ejercicio independiente. Los cambios se guardan en tu cuenta.'),btn('close','Cerrar','','soft'))}
function access(){return `<main class="access"><div class="panel"><div class="center brand"><img src="marca.svg" alt="">SIAT Académico</div><div class="stack pad"><h1>Ingresar al laboratorio</h1><p>Practica con cinco contribuyentes ficticios. No necesitas credenciales del SIN.</p>${tile('guide','building',business,'NIT '+demoId)}${btn('go:home','Ingresar a la práctica','cap','primary')}${note('Simulación educativa independiente. Sin conexión a Impuestos Nacionales.')}</div></div></main>`}
function company(){return panel('Información del contribuyente',detail([['Razón social',business],['NIT de práctica',demoId],['Tipo',ficha.kind],['Actividad',ficha.main],['Régimen','General'],['Categoría',ficha.category],['Obligaciones',ficha.forms.map(n=>tax[n]+' · '+n).join(' / ')]]),'building',btn('go:rncInfo','Ver ficha del RNC','eye','tiny soft'))}













function tab(a,t,n,on=page===a){return `<button class="tab ${on?'on':''}" data-action="${a.includes(':')?a:'go:'+a}">${t}${n==null?'':tag(n)}</button>`}

const monthCaps=Object.fromEntries(Object.entries(months).map(([n,v])=>[n,v.toUpperCase()]));
const periodFields=()=>dropdown('year','Gestión:',{2026:'2026'},2026)+dropdown('monthf','Periodo:',monthCaps,k);
const box=(title,body,additional='')=>`<section class="lbox"><div class="lhead"><h2>${title}</h2>${additional}<button aria-label="Contraer o desplegar" data-action="collapse">−</button></div><div class="lcontent">${body}</div></section>`;
const closeBtn=()=>btn('close','Cerrar','cross','danger');
const isLegacy=()=>rcvPages.includes(page)||billPages.includes(page);
const activePage=()=>page==='buy'?'registered':page;
function legacyShell(content){
 const bill=billPages.includes(page),nav=bill?(billing.enabled()?pnav:pnav.slice(0,1)):rnav,landing=page==='rcv'||page==='portalWeb';
 return `<div class="legacy ${bill?'billing':''}"><header class="ancienthead"><button data-action="go:${bill?'portalWeb':'rcv'}" class="legacylogo">${illustration(bill?'portal':'ovt-rcv',bill?'SIAT':'Oficina Virtual Tributaria')}</button>${tool('side','Mostrar u ocultar menú','menu','headicon')}${edu()}<div class="spread"></div>${bill?billing.clock():''}${periodControl()}<span class="hidephone">${demoMail}</span>${profile()}</header>
 <div class="lwrap"><nav id="side" class="lnav"><button data-action="go:home">${ic('home',14)} Menú principal</button><div>${bill?'FACTURACIÓN PORTAL WEB EN LÍNEA':'REGISTRO COMPRAS, VENTAS'}</div>
 ${nav.map(([title,entries],i)=>`<section class="${section===i?'expanded':''}"><button data-action="section:${i}" aria-expanded="${section===i}">${ic(bill?['file','settings','bill','reset','list'][i]:'copy',16)}<span>${title}</span>${ic('down',13)}</button><div>${entries.map(([id,label])=>`<button class="${activePage()===id?'here':''}" data-action="go:${id}">${ic('circle',13)}${label}</button>`).join('')}</div></section>`).join('')}</nav><div class="workarea"><main><h1>${bill?billing.title():names[page].toUpperCase()}</h1>${landing?(bill?billing.landing():''):`<div class="legacybody">${content}</div>`}</main>
 <footer><span>SIAT Académico · Simulación educativa · Sin validez tributaria</span><button data-action="guide">Guía de práctica</button></footer></div></div></div>`
}
Object.assign(purchaseTypes,{A:'1 - INTERNO/ACTIVIDADES GRAVADAS',B:'2 - INTERNO/ACTIVIDADES NO GRAVADAS',C:'3 - SUJETAS A PROPORCIONALIDAD',D:'4 - EXPORTACIONES',E:'5 - INTERNO/EXPORTACIONES'});
const saleTabs=['ESTANDAR','COMBUSTIBLE','PREVALORADAS PREIMPRESAS','PREVALORADAS TELECOMUNICACIONES','REINTEGROS'];
const stateCons={'':'Seleccionar',open:'NO CONSOLIDADO',closed:'CONSOLIDADO'};
function currentFilter(kind='buy',consulta=false){
 const buy=kind==='buy',doc=field('term',buy?'NIT Proveedor:':'Nro. Documento Cliente:',query.term);
 const inputs=field('auth','Código de Autorización:',query.auth)+field('invoiceNum','Nro. Factura:',query.invoiceNum);
 const dates=field('fromDate','Fecha Emisión Desde:',query.fromDate,'date')+field('toDate','Fecha Emisión Hasta:',query.toDate,'date');
 const estado=dropdown('cons','Estado Uso Consolidación:',stateCons,query.cons);
 return `<form id="filters" class="lgrid">${consulta?dropdown('viewquery','Tipo Consulta:',{sell:'CONSULTA VENTAS',buy:'CONSULTA COMPRAS',closed:'CONSOLIDACIONES'},kind)+(kind==='closed'?periodFields():dropdown('spec','Tipo Especificación:',{all:'FACTURA ESTÁNDAR'},'all')+periodFields()+dates+inputs+doc):periodFields()+(buy?doc:field('day','Fecha Emisión:',query.day,'date'))+inputs+(buy?'':doc)+estado}
 ${btn('searchRCV','Buscar','search')}${consulta||query.auth||query.invoiceNum||query.term||query.day||query.cons?btn('clean','Limpiar','reset','orange'):''}</form>`
}
function match(row){
 return simplify(row.name+' '+row.doc+' '+row.desc).includes(simplify(query.term||''))&&row.num.includes((query.invoiceNum||'').trim())&&simplify(row.auth||'DEMO-'+row.id).includes(simplify(query.auth||''))&&(!query.day||row.date===query.day)&&(!query.fromDate||row.date>=query.fromDate)&&(!query.toDate||row.date<=query.toDate)&&(!query.cons||query.cons===(m.closed?'closed':'open'))
}
function visibleRows(){
 if(page==='sell')return subtab?[]:m.sell.filter(match);
 return m.buy.filter(x=>(page==='buy'?!x.ok:x.ok)&&match(x))
}
function records(){
 const purchase=['buy','registered'].includes(page),pending=page==='buy',s=purchase?'buy':'sell',rows=visibleRows();
 if(!purchase&&looked&&!m.salesSeen){m.salesSeen=true;save()}
 const tabset=purchase?['COMPRAS REGISTRADAS','CONFIRMACIÓN DE COMPRAS']:saleTabs;
 const tabs=`<div class="ltabs">${tabset.map((n,i)=>`<button class="${i===(purchase?+pending:subtab)?'selected':''}" data-action="recordTab:${i}">${n}</button>`).join('')}</div>`;
 let add=m.closed||pending?'':btn('add:'+s,'Nuevo Registro','add','green');
 const downloads=btn('export:'+s+':shown:csv','Descargar Detalle CSV','download','sky')+btn('export:'+s+':shown:xlsx','Descargar Detalle Xlsx','download','green');
 if(pending&&query.searchPending)return box('COMPRAS REGISTRADAS',currentFilter(s)+`<div class="lresults"><h3>PERIODO SELECCIONADO ${k} - 2026</h3>${tabs}<div class="larea"><p>Pulsa Buscar para ver las facturas pendientes de confirmación.</p></div></div>`);
 const data=`<div class="lresults"><h3>PERIODO SELECCIONADO ${k} - 2026</h3>${tabs}<div class="larea">${pending?'':`<div class="lrow"><strong>${purchase?'Compras Registradas':'Ventas '+(subtab?saleTabs[subtab]:'Estándar')}</strong>${subtab?'':add}</div><div class="lrow">${downloads}</div>`}${pending&&m.closed?'<p>Estas compras quedaron excluidas del período consolidado.</p>':''}${recordsTable(s,rows,pending)}${pending?`<div class="lrow">${btn('download:buy:shown','Descargar','download','green')}${btn('confirmBuys','Confirmar'+(marked.size?' ('+marked.size+')':''),'done','','id="confirmcount" '+(m.closed?'disabled':''))}</div>`:''}</div></div>`;
 return box(purchase?'COMPRAS REGISTRADAS':'VENTAS REGISTRADAS',currentFilter(s)+(looked?data:''))
}
const selectType=(id='',val='')=>`<select title="Tipo de Compra" aria-label="${id?'Tipo de compra '+id:'Tipo de compra para todas las filas'}" ${id?'data-classify="'+id+'"':'id="bulkClass"'}><option value="">Seleccionar</option>${opts(purchaseTypes,val)}</select>`;
function recordsTable(s,rows,pending=false,readOnly=false){
 const buy=s==='buy', allow=buy&&!m.closed&&!readOnly;
 if(!buy)return billing.salesTable(rows,readOnly);
 const head=['N°','Ver Factura Electrónica',buy?'NIT Proveedor':'NIT / CI / CEX',buy?'Razón Social Proveedor':'Nombre o Razón Social','Código de Autorización','Número Factura',...(buy?['Número DUI/DIM']:[]),buy?'Fecha Factura/DUI/DIM':'Fecha de la Factura',buy?'Importe Total Compra':'Importe Total Venta','Descuentos, Bonificaciones y Rebajas Sujetas a IVA','Importe Gift Card','Importe Base '+(buy?'Crédito':'Débito')+' Fiscal',(buy?'Crédito':'Débito')+' Fiscal',...(buy?['Tipo Compra'+(allow?'<br>'+selectType():'')]:[]),'Código de Control',...(pending?['Editar','Seleccionar<br><input type="checkbox" id="allrows" aria-label="Seleccionar todas" '+(m.closed?'disabled ':'')+(rows.length&&marked.size===rows.length?'checked':'')+'>']:['Estado','Acciones'])];
 const start=rowPage*limitRows;
 const body=rows.slice(start,start+limitRows).map((r,i)=>{
 const credit=['B','D','E'].includes(r.type)?'0,00':r.type==='C'?'Proporcional':money(pct(r.base,13));
 const view=tool('purchasePaper:'+r.id,'Ver factura '+r.num,'eye');
 return `<tr class="${marked.has(r.id)?'picked':''}"><td>${start+i+1}</td><td>${view}</td><td>${esc(r.doc)}</td><td>${esc(r.name)}</td><td>${esc(r.auth||'DEMO-'+r.id)}</td><td>${r.num}</td>${buy?'<td>'+esc(r.dui||'0')+'</td>':''}<td>${fmtDate(r.date)}</td><td>${money(r.amount)}</td><td>${money(r.discount)}</td><td>${money(r.gift)}</td><td>${money(r.base)}</td><td id="cred${r.id}">${credit}</td>${buy?'<td>'+(allow?selectType(r.id,r.type):purchaseTypes[r.type]||'—')+'</td>':''}<td>${esc(r.control||'0')}</td>${pending?`<td>${tool('view:buy:'+r.id,'Detalle de compra','file')}</td><td><input type="checkbox" aria-label="Seleccionar factura ${r.num}" data-mark="${r.id}" ${m.closed?'disabled':''} ${marked.has(r.id)?'checked':''}></td>`:`<td>${m.closed?'CONSOLIDADO':'VÁLIDA'}</td><td>${tool('view:buy:'+r.id,'Detalle de compra','file')}${r.origin==='Manual'&&!m.closed&&!readOnly?tool('remove:'+s+':'+r.id,'Eliminar','trash'):''}</td>`}</tr>`
 }).join('');
 const pages=Math.max(1,Math.ceil(rows.length/limitRows));
 return table(head,body||`<tr><td class="nothing" colspan="${head.length}">Sin registros</td></tr>`,'regtable '+(pending?'selectable':'')+' '+(buy?'purchases':'sales'))+`<div class="lpager"><b>${rows.length} ${rows.length===1?'registro':'registros'}</b>${[['«',0],['‹',rowPage-1],[rowPage+1,rowPage],['›',rowPage+1],['»',pages-1]].map(([c,n])=>`<button data-action="rows:${n}" ${n<0||n>=pages||rowPage===n?'disabled':''} class="${typeof c==='number'?'pgsel':''}">${c}</button>`).join('')}<select id="limitRows" aria-label="Registros por página">${opts({10:10,25:25,50:50,100:100},limitRows)}</select></div>`
}
function consults(){
 const rows=viewQuery==='closed'?[]:m[viewQuery].filter(x=>x.ok&&match(x));
 const results=viewQuery==='closed'?table(['N°','Periodo','Estado','Cant. Facturas Ventas','Total Ventas (Bs)','Cant. Facturas Compras','Total Compras (Bs)','Presentación','Facturas Venta','Facturas Compra'],m.closed?`<tr><td>1</td><td>${abbreviate(k)}</td><td>ORIGINAL</td><td>${m.sell.length}</td><td>${money(totals(m).sales)}</td><td>${totals(m).registered}</td><td>${money(totals(m).goods)}</td><td>${tool('proof','Reimprimir','print')}</td><td>${tool('download:sell:all','Ventas','download')}</td><td>${tool('download:buy:all','Compras','download')}</td></tr>`:'<tr><td colspan="10">Sin registros</td></tr>'):recordsTable(viewQuery,rows,false,true)+`<div class="lrow">${btn('download:'+viewQuery+':query','Descargar','download','green')}</div>`;
 return box('CONSULTAS',currentFilter(viewQuery,true))+(looked?box(({closed:'Consolidaciones',buy:'Compras',sell:'Ventas'})[viewQuery],results):'')
}
const costs=[['ice','Importe ICE'],['iehd','Importe IEHD'],['ipj','Importe IPJ'],['tasas','Tasas'],['otro','Otro No Sujeto a Crédito Fiscal'],['exento','Importe Exento'],['cero','Importe Compras Tasa Cero']];
const cash=(id,label,value='0,00',lock=false)=>field(id,label+':',value,'text','inputmode="decimal" '+(lock?'readonly':'data-cash'));
function dateInput(){return field('recordDate','Fecha Emisión:','2026-'+k+'-01','date',`required min="2026-${k}-01" max="2026-${k}-${k==='11'?30:31}"`)}
function formInvoice(side){
 const buy=side==='buy';
 return `<form id="newrecord" class="lgrid">${field('doc',buy?'NIT Proveedor:':'Nro. Documento Cliente:','','text','required placeholder="SIM-001" maxlength="28"') +field('auth','Código de Autorización:','','text','placeholder="DEMO" maxlength="48"')+field('num','Nro. Factura:','','number','required min="1" max="999999999"')+field('dui','Nro. DUI/DIM:','0')+dateInput()+cash('amount','Importe Total '+(buy?'Compra':'Venta'))+costs.map(([id,n])=>cash(id,n)).join('')+cash('subtotal','Subtotal','0,00',true)+cash('discount','Descuentos, Bonificaciones y Rebajas')+cash('gift','Importe Gift Card')+cash('base','Importe Base '+(buy?'Crédito':'Débito')+' Fiscal','0,00',true)+cash('iva',buy?'Crédito Fiscal':'Débito Fiscal','0,00',true)+(buy?dropdown('kind','Tipo de Compra:',{'':'Seleccionar',...purchaseTypes},''):dropdown('kind','Tipo Venta:',{local:'ESTÁNDAR'},'local'))+field('control','Código de Control:','0')+field('party','Nombre o Razón Social:','','text','maxlength="80" placeholder="Empresa de práctica"')+field('desc','Concepto:','','text','maxlength="120"')}</form><p class="small">Usa datos ficticios. El registro se guarda en tu cuenta.</p>`
}
function computeInvoice(){
 const v=Object.fromEntries(new FormData(el('newrecord'))),amount=parseAmount(v.amount),values=costs.map(([key])=>parseAmount(v[key]));
 const subtotal=amount-values.reduce((a,b)=>a+b,0),discount=parseAmount(v.discount),gift=parseAmount(v.gift),base=subtotal-discount-gift;
 for(const [key,value] of Object.entries({base,subtotal,iva:pct(base,13)}))el('newrecord').elements[key].value=Number.isFinite(value)?money(value):'—';
 return {amount,base,discount,gift,...Object.fromEntries(costs.map(([key],i)=>[key,values[i]]))}
}
function readInvoice(s){
 const form=el('newrecord');if(!form.reportValidity())return;
 const v=Object.fromEntries(new FormData(form)),num=String(+v.num),doc=v.doc.trim(),name=v.party.trim()||'Empresa de práctica',desc=v.desc.trim()||'Registro manual';
 const amounts=computeInvoice();
 if(!doc||s==='buy'&&!v.kind)return fail('Completa el documento de práctica y el tipo de compra.');
 if(!Number.isFinite(amounts.amount)||Object.values(amounts).some(n=>!Number.isSafeInteger(n)||n<0)||!Number.isSafeInteger(amounts.base)||amounts.base<0||amounts.amount<=0)return fail('Revisa el importe y las deducciones. Usa importes positivos con hasta dos decimales.');
 if(m[s].some(x=>x.num===num&&(s==='sell'||simplify(x.doc)===simplify(doc))))return fail('Esta factura ya figura en el periodo.');
 return {id:'D'+Date.now(),date:v.recordDate,num,doc,name,desc,...amounts,ok:true,type:s==='buy'?v.kind:'',origin:'Manual',auth:v.auth,dui:v.dui,control:v.control}
}
function massPage(){
 const buy=page.endsWith('Buy'),side=buy?'buy':'sell';
 return box('CARGAR ARCHIVOS',`<div class="uploadArea"><div class="lgrid">${buy?'':dropdown('spec','Tipo Especificación:',{standard:'FACTURA ESTÁNDAR'},'standard')}${periodFields()}${btn('template:'+side,'Descargar Plantilla Registro','download','green')}</div>
 <div class="uploadCard"><div class="lrow">${btn('','Importar Archivo(s)','add','','disabled')+btn('','Procesar','check','green','disabled')+btn('','Cancelar','cross','danger','disabled')}</div><small>Vista de demostración · Carga y procesamiento en desarrollo.</small></div></div>`)+box('ARCHIVOS ENVIADOS',table(['N°','Nombre Archivo','Fecha / Hora Registro','Estado Registro','Detalle Errores'],'<tr><td colspan="5">Sin registros</td></tr>'),btn('refresh','Actualizar','reset','green'))
}
function confirmBuys(){
 const rows=visibleRows().filter(r=>marked.has(r.id));
 if(!rows.length)return fail('Selecciona al menos una factura para confirmar.');
 if(rows.some(tributario.conflict))return fail('Una de las compras ya fue utilizada en el F. 110. Retírala de la selección.');
 const missing=rows.filter(r=>!r.type);
 if(missing.length)return fail('Elige el tipo de compra de la(s) factura(s) '+missing.map(r=>r.num).join(', ')+'.');
 modal('Confirmación de compras',`<p>Vas a registrar <b>${rows.length} ${rows.length===1?'factura':'facturas'}</b> por ${bs(sum(rows))} en ${monthText(k).toLowerCase()}.</p>`+note('Las facturas se moverán a Compras registradas. Podrás ajustar su clasificación hasta consolidar el RCV.'),cancel()+btn('commitBuys','Confirmar','done','primary'))
}


function invoiceDetail(s,id){
 const r=m[s].find(x=>x.id===id),b=s==='buy';if(!r)return;
 if(!b&&r.origin!=='Manual')return billing.preview(r);
 modal('Factura de práctica N.º '+r.num,`<div class="printmark">SIMULACIÓN · SIN VALIDEZ FISCAL</div>`+detail([
 ['Fecha',fmtDate(r.date)],[b?'Proveedor':'Cliente',esc(r.name)],['Documento ficticio',esc(r.doc)],['Autorización',esc(r.auth||'DEMO-'+r.id)],['Origen',r.origin],['Concepto',esc(r.desc)],...(r.qty?[['Cantidad',r.qty],['Precio unitario',bs(r.unit)]]:[]),['Importe total',bs(r.amount)],['Importe sin base fiscal',bs(r.amount-r.base)],['Importe base',bs(r.base)],[b?'Crédito de la factura':'Débito fiscal',bs(pct(r.base,13))],...(b?[['Tipo de compra',purchaseTypes[r.type]||'Por clasificar'],['Registro',r.ok?'Confirmada':'Pendiente']]:[]),['Consolidación',m.closed?r.ok?'Consolidada':'Excluida':'Pendiente']])+(b&&r.recommended?note('Usa el concepto de la compra para decidir si corresponde a las ventas gravadas de la empresa.'):''),
 (r.origin==='Manual'&&!m.closed?btn('remove:'+s+':'+id,'Eliminar','trash','soft'):'')+btn('print','Imprimir','print','soft')+btn('close','Cerrar'))
}
function addInvoice(s,data){
 if(!data||m.closed)return;
 if(s==='buy'&&tributario.conflict(data))return fail('La factura ya fue utilizada en un F. 110 presentado.');
 m[s].push(data);save();go(s==='buy'?'registered':'sell',true,true);toast(s==='buy'?'Compra registrada.':'Factura registrada en ventas.')
}
function showSummary(){
 const t=totals(m),v=calculate(m,200,true);
 return `<div class="stats">${stat('Compras · '+t.registered,bs(t.goods))}${stat('Ventas · '+validSales(m).length,bs(t.sales))}${stat('Crédito fiscal',bs(v[1004]))}${stat('Débito fiscal',bs(v[1002]))}</div>`+
 table(['Detalle del registro','Cantidad','#Importe (Bs)'],[
 ['Compras vinculadas · base para C26',m.buy.filter(r=>r.ok&&r.type==='A').length,t.eligible],
 ['Compras de uso mixto · base para C31',m.buy.filter(r=>r.ok&&r.type==='C').length,t.mixed],
 ['Compras no vinculadas',m.buy.filter(r=>r.ok&&r.type==='B').length,sum(m.buy.filter(r=>r.ok&&r.type==='B'))],
 ['Ventas gravadas · C13 del IVA',validSales(m).length,t.taxable],
 ...(m.sell.some(isCancelled)?[['Ventas anuladas · excluidas',m.sell.length-validSales(m).length,sum(m.sell.filter(isCancelled))]]:[])
 ].map(([txt,c,n])=>`<tr><td>${txt}</td><td>${c}</td><td class="num">${money(n)}</td></tr>`).join(''))
}
function consolidation(){
 const t=totals(m);
 const search=`<form id="verify" class="lgrid">${periodFields()}${btn('verify','Verificar','search')}</form>`;
 let result='';
 if(m.closed)result=note('Este periodo ya está consolidado. Puedes consultar la constancia o continuar con las declaraciones.')+showSummary()+`<div class="actions">${btn('proof','Constancia','file','soft')}${btn('go:pending','Mis declaraciones','file','primary')}</div>`;
 else if(verified){
 const bad=m.buy.filter(r=>r.ok&&r.recommended&&r.type!==(r.num==='328'&&m.practice.uid==='base'&&k==='11'?'B':r.recommended));
 result=showSummary()+(t.remaining?note((t.remaining===1?'Queda una compra':'Quedan '+t.remaining+' compras')+' por confirmar. Al consolidar, solo se incluirán las compras registradas en los totales y en el F. 200.','warn')+btn('go:buy','Ir a confirmación','cart'):
 bad.length?note('Pista de práctica. Revisa el destino de las facturas '+bad.map(x=>x.num).join(', ')+'. Su clasificación difiere de la propuesta del ejercicio. Puedes corregirla o continuar y observar el efecto.','warn'):'')+
 (`<div class="actions">${btn('go:registered','Revisar compras','cart','soft')}${btn('closeMonth','Consolidar periodo','check','green')}</div>`)
 }else result=note('Selecciona el periodo y pulsa Verificar para comparar las compras y las ventas antes de consolidar.');
 return box('CONSOLIDAR PERIODO',search)+box('CONSOLIDACIÓN '+abbreviate(k),`<div class="stack">${verified||m.closed?result:''}</div>`)
}
function proof(){
 if(!m.closed)return;
 billing.showDocument('Constancia de registro de compras y ventas','RCV-'+demoId+'-'+k+'-2026',tributosPDF.proof(m,k))
}
let viewQuery='closed';

function otherPage(){return `<div class="soon">${ic('clock',32)}<div><h2>Este módulo está en desarrollo.</h2><p>Próximamente estará disponible para practicar.</p></div></div>`}
















function needRCV(){
 modal('Falta consolidar el RCV',`<p>Para generar las declaraciones sugeridas de <b>${monthText(k)}</b>, primero verifica y consolida las compras y ventas.</p>`+note(totals(m).remaining?'Tienes '+totals(m).remaining+' compras pendientes de confirmación.':'Verifica los importes del periodo antes de consolidar.'),cancel()+btn(totals(m).remaining?'go:buy':'go:consolidate',totals(m).remaining?'Revisar compras':'Ir a consolidación','cart','primary'))
}
const filedForms=p=>monthly().filter(f=>p.forms[f].filed);
function formTable(f,values,edit=false){
 const saved=m.forms[f],shown=[...baseCodes[f],...saved.extra];
 return fields[f].map(([title,lines],i)=>`<div class="rfields"><h3>RUBRO ${i+1}) ${title.toUpperCase()}</h3><table aria-label="${title}"><tbody>${lines.filter(([c])=>!edit||shown.includes(c)||values[c]).map(([c,l,r,e])=>{
 let unlocked=e&&edit;
 return `<tr class="${[1002,1004,996].includes(c)?'total':''}"><td>${edit?`<button class="explain" data-action="why:${f}:${c}" title="¿De dónde sale este importe?">${l}${ic('help',15)}</button>`:l}${!e&&edit&&c!==635?`<small class="eq">${r}</small>`:''}</td><td>${c}</td><td ${unlocked?'class="free"':''}>${unlocked?`<input id="c${c}" aria-label="Casilla ${c}" data-field="${c}" inputmode="decimal" autocomplete="off" value="${money(values[c])}">`:`<span data-result="${c}">${money(values[c])}</span>`}</td></tr>`
 }).join('')}</tbody></table></div>`).join('')
}
function difference(f,v){
 const ref=calculate(m,f,true),diff=allFields(f).filter(([c,t,r,e])=>e&&ref[c]!==v[c]);
 let error=invalidForm(f,v);
 return error?note(error,'warn'):diff.length?note('Cambiaste los valores sugeridos en '+diff.map(([c])=>'C'+c).join(', ')+'. El registro consolidado permanece intacto.','warn'):''
}
function changeCash(input,format=false){
 const f=Number(page.slice(1)),n=Number(input.dataset.field),amount=parseAmount(input.value);
 if(!Number.isFinite(amount)){
  input.classList.add('bad');input.setAttribute('aria-invalid','true');el('delta').innerHTML=note('El importe de la casilla '+n+' debe ser positivo o cero. Usa hasta dos decimales.','warn');return
 }
 input.classList.remove('bad');input.removeAttribute('aria-invalid');if(format)input.value=money(amount);
 const edits=m.forms[f].edits;
 if(amount===calculate(m,f,true)[n])delete edits[n];else edits[n]=amount;
 const v=calculate(m,f);
 $$('[data-result]').forEach(a=>a.textContent=money(v[a.dataset.result]));
 if(!$('.bad'))el('delta').innerHTML=difference(f,v);save()
}
function why(f,c){
 const [,label,formula,editable]=allFields(f).find(([n])=>n==c);
 const v=calculate(m,f),base=calculate(m,f,true);
 let detailRows=[['Valor actual',bs(v[c])]];
 if(editable)detailRows.push(['Sugerido en la práctica',bs(base[c])]);
 for(let id of new Set(Array.from(formula.matchAll(/C(\d+)/g),x=>x[1])))detailRows.push(['Casilla '+id,bs(v[id])]);
 if(c===635)detailRows.push(['Crédito anterior del caso',bs(m.prior)]);
 const rows=c===13?validSales(m):c===11?m.buy:c===26?m.buy.filter(r=>r.type==='A'):c===31?m.buy.filter(r=>r.type==='C'):[];
 modal('Origen de la casilla '+c,`<h3>${label}</h3>${note(formula)}${detail(detailRows)}`+(rows.length?table(['Factura','Empresa','#Base o importe (Bs)'],rows.map(x=>`<tr><td>${x.num}</td><td>${esc(x.name)}</td><td class="num">${money(c===11||f===400?x.amount:x.base)}</td></tr>`).join('')):'')+(c===1003?note('Si el denominador es cero, la demo usa cero para el cálculo proporcional.'):''))
}
function manageFields(f){
 const full=allFields(f).filter(([c])=>!baseCodes[f].includes(c)),v=calculate(m,f);
 modal('Gestión de casillas',`<div class="bar"><p>Selecciona las casillas adicionales del F-${f}.</p>${shortcut('allFields','Todas')}</div><div class="checklist">${full.map(([c,l,r,e])=>`<label><input type="checkbox" value="${c}" ${m.forms[f].extra.includes(c)||(e&&v[c])?'checked':''}><b>${c}</b> ${l}</label>`).join('')}</div><p class="small">Las casillas editables con importe se mantienen visibles. Para volver al resumen, restablece los datos del RCV.</p>`,cancel()+btn('fieldsSave:'+f,'Aplicar casillas','check','primary'))
}
function validateDraft(f){
 if(!m.closed||m.forms[f].filed)return false;
 if($('input.bad')){fail('Revisa el importe resaltado antes de continuar.');return false}
 const v=calculate(m,f),err=invalidForm(f,v);
 if(err){fail(err);return false}
 return true
}
function preview(f){
 if(!validateDraft(f))return;
 modal('Formulario '+f+' · '+abbreviate(k),`<div class="printmark">BORRADOR · SOLO PARA PRÁCTICA</div><p>${business} · NIT ${demoId}</p><div class="draft">${formTable(f,calculate(m,f))}</div>`,btn('close','Volver al formulario','','soft')+btn('print','Imprimir','print','soft')+btn('submit:'+f,'Realizar declaración','check','primary'),true)
}
function submitDD(f){
 if(!validateDraft(f))return;
 const v=calculate(m,f);
 modal('Confirmar declaración',`<p>Vas a presentar el formulario <b>${f} · ${tax[f]}</b> de ${monthText(k)} en el simulador.</p>`+detail([['Impuesto determinado · C909',bs(v[909])],...(f===200?[['Diferencia a favor del contribuyente',bs(v[693])]]:[]),['Saldo a favor del Fisco · C996',bs(v[996])]])+difference(f,v)+note('Verifica los importes antes de aceptar. La declaración pasará al extracto y quedará cerrada en este ejercicio. No se enviará al SIN.'),cancel()+btn('file:'+f,'Aceptar','done','primary'))
}
function fileDD(f){
 if(m.forms[f].filed||!m.closed||invalidForm(f,calculate(m,f)))return;
 const v=calculate(m,f);
 m.forms[f].filed={values:v,order:'SIM-'+ficha.id+'-2026-'+k+'-'+f,date:when(k),paid:!v[996]};
 m.seen=false;m.notice=true;m.reviewed=false;save();go('pending');
 modal('Declaración registrada',note('El formulario '+f+' de '+monthText(k)+' ya figura en el extracto tributario.')+`<p>${v[996]?'Queda un saldo simulado de '+bs(v[996])+'. La presentación y el pago son pasos distintos.':'El ejercicio no tiene importe a pagar por este formulario.'}</p>`,btn('close','Volver a pendientes','','soft')+btn('go:extract','Ver extracto','archive','primary'))
}


let extractTab='dd';

function extract(){
 if(!m.reviewed){m.reviewed=true;save()}
 const payments=extractTab==='payments',keys=tributario.allPeriods();
 const periods=(id,title,selected)=>`<label class="control">${title}<select name="${id}" id="${id}">${keys.map(a=>option(a,tributario.period(a),selected)).join('')}</select></label>`;
 const filter=`<form id="extractFilter" class="exfilter">${periods('from','Desde',query.from||keys[0])+periods('until','Hasta',query.until||'12')+field('order','',query.order,'text','placeholder="Nro. de Orden / Identificador deuda" aria-label="Nro. de Orden / Identificador deuda"','wide')+btn('filterExtract','Buscar','search')+btn('extractPrint','Imprimir','print','printExtract')}</form>`;
 const list=keys.slice(keys.indexOf(query.from||keys[0]),keys.indexOf(query.until||'12')+1).reverse().map(a=>{
  const filed=ficha.forms.filter(f=>{
   if(f===500&&!['25','12'].includes(a))return false;
   const r=tributario.get(a,f)?.filed;
   return r&&(r.order+' DEU-'+r.order).includes((query.order||'').trim().toUpperCase())&&(!payments||r.paid&&r.values[996])
  });
  if(!filed.length)return '';
  const head=['Nro','Formulario','Sigla',payments?'Fecha de pago':'Fecha de presentación','Fecha de vencimiento','Nro. Orden','Nro. Identificador Deuda',payments?'Importe pagado':'Importe determinado C-909','Acciones','Expandir ↓'];
  const rows=filed.map((f,i)=>{
   const {date,order,values,paid}=tributario.get(a,f).filed;
   const actions=payments?tool('receipt:'+a+':'+f,'Boleta de pago '+f,'file'):tool('extractActions:'+a+':'+f,'Acciones del formulario '+f,'more');
   return `<tr><td>${i+1}</td><td>${f}</td><td>${tax[f]}</td><td>${date}</td><td>${tributario.deadline(a,f)}</td><td>${order}</td><td>DEU-${order}</td><td>${bs(values[payments?996:909])}</td><td>${actions}</td><td>${tool('expandCert:'+a+':'+f,'Expandir formulario '+f,'down')}</td></tr><tr id="exp-${a}-${f}" hidden><td colspan="10"><div class="bar wrap"><b>Saldo C996 · ${bs(values[996])}</b>${tag(!values[996]?'Sin saldo':paid?'Pagado':'Pago pendiente',paid?'':'warn')}${btn('cert:'+a+':'+f,'Certificación DDJJ','file','tiny')+btn('details:'+a+':'+f,'Detalle de Pagos','money','tiny soft')+(f===610?btn('tx:print110:'+a,'Anexo 110','bill','tiny soft'):'')+(f===610||f===500?btn('tx:redo:'+a,'Reiniciar práctica','reset','tiny soft'):'')}</div></td></tr>`
  }).join('');
  return `<details open class="exgroup"><summary>${ic('calendar',16)} Periodo: ${tributario.period(a)} (${filed.length}) ítems <span class="spread"></span>${filed.map(f=>'<span class="formchip">✓ '+f+'</span>').join('')}${ic('up',15)}</summary>${table(head,rows,'exdata')}<div class="exsummary">1 - ${filed.length} de ${filed.length}</div></details>`
 }).join('');
 return `<div class="tabs extabs">${tab('extracttab:dd','Declaraciones Juradas',null,!payments)}${tab('extracttab:payments','Boletas de Pago',null,payments)}</div>`+panel('Seleccione los siguientes datos para la búsqueda de la '+(payments?'Boleta de Pago':'Declaración Jurada'),filter,'settings')+panel('Listado del Extracto Tributario y Certificación de la presentación',list||empty('No se encontraron resultados.',btn('resetExtract','Limpiar filtros','reset')),'settings')
}
function extractActions(a,f){
 const trigger=action.trigger,prev=el('certMenu');if(prev){const same=prev.dataset.row===a+'-'+f;prev.remove();if(same)return}
 const rec=trigger.getBoundingClientRect();
 document.body.insertAdjacentHTML('beforeend',`<div id="certMenu" data-row="${a}-${f}">${[['cert','Certificación DDJJ','file'],['rectify','Rectificar','bill'],['modify','Modificar','edit'],['details','Detalle de Pagos','money']].map(([act,n,i])=>`<button data-action="${act}:${a}:${f}">${ic(i,18)}${n}</button>`).join('')}</div>`);
 const menu=el('certMenu');menu.style.left=Math.max(5,Math.min(innerWidth-menu.offsetWidth-16,rec.x))+'px';menu.style.top=Math.max(5,rec.bottom+menu.offsetHeight<innerHeight?rec.bottom:rec.top-menu.offsetHeight)+'px'
}
document.addEventListener('click',e=>{if(!e.target.closest('[data-action^="extractActions"]'))el('certMenu')?.remove()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')el('certMenu')?.remove()});
window.addEventListener('scroll',()=>el('certMenu')?.remove(),true);
function formal(f){
 const v=calculate(m,f);
 return `<div class="line">${shortcut('go:pending','Volver a pendientes','reset')}<span class="spread"></span>${shortcut('reload:'+f,'Restaurar datos del RCV','reset')}</div>
 <section class="panel fullform"><div class="head">Sigla ${tax[f]} - Formulario ${f} | Periodo: ${abbreviate(k)} | Fecha Vencimiento: ${due(k)}</div>${formTable(f,v,true)}
 <div class="bar wrap formend">${btn('addFields:'+f,'Para adicionar la(s) casilla(s) que necesite, presione aquí','edit','tiny')}<div class="line">${btn('preview:'+f,'Previsualizar','search')+btn('submit:'+f,'Realizar Declaración','file')}</div></div></section>
 <div id="delta">${difference(f,v)}</div><div class="line small"><span class="legend"></span>Editable<span class="legend auto"></span>Automática · Importes en Bs</div>`+
 note('Pulsa el nombre de una casilla para ver el origen del importe. El borrador se guarda en tu cuenta.')
}


function certificate(a,f){return tributario.certificate(a,f)}
function showDebt(a,f,receipt=false){
 const r=tributario.get(a,+f)?.filed;
 if(!r)return;
 modal(receipt?'Boleta de pago simulada':'Detalle de pago',`<div class="printmark">SIMULACIÓN · SIN VALIDEZ TRIBUTARIA</div>`+detail([['Periodo',tributario.label(a)],['Orden simulada',r.order],['Formulario',f+' · '+tax[f]],['Determinado',bs(r.values[909])],['Saldo declarado',bs(r.values[996])],['Pago simulado',bs(r.paid?r.values[996]:0)],['Pendiente',bs(r.paid?0:r.values[996])]]),btn('close','Cerrar','','soft')+(r.paid?btn('print','Imprimir','print'):btn('pay:'+a+':'+f,'Simular pago','money','primary')))
}
function historyPage(){
 const rows=[];
 if(m.closed)rows.push(['Consolidación del RCV','proof']);
 for(let f of filedForms(m)){
  rows.push(['Presentación de '+tax[f]+' · '+f,'cert:'+k+':'+f]);
  const r=m.forms[f].filed;
  if(r.values[996]&&r.paid)rows.push(['Pago de '+tax[f]+' · '+f,'receipt:'+k+':'+f])
 }
 return panel('Procesos de '+monthText(k),rows.length?table(['Fecha simulada','Operación','Estado','Detalle'],rows.map(([text,a])=>`<tr><td>${when(k)}</td><td>${text}</td><td>${tag('Completado')}</td><td>${shortcut(a,'Consultar','eye')}</td></tr>`).join('')):empty('Aún no hay procesos en este periodo.'),'clock')
}
function exportData(s,mode,excel){
 const rows=mode==='shown'?visibleRows():m[s].filter(x=>x.ok&&(mode!=='query'||match(x)));
 const b=s==='buy';
 const data=[['SIAT Académico · Solo práctica · '+(b?'Compras':'Ventas')+' · '+monthText(k)],['Fecha','N.º factura','Documento simulado',b?'Proveedor':'Cliente','Concepto','Total (Bs)','Base (Bs)',b?'Tipo de compra':'Origen','Estado'],...rows.map(r=>[fmtDate(r.date),r.num,r.doc,r.name,r.desc,r.amount/100,r.base/100,b?purchaseTypes[r.type]||'Sin clasificar':r.origin,isCancelled(r)?'Anulada':r.ok?'Registrada':'Pendiente'])];
 const name=(b?'Compras':'Ventas')+'-SIM-'+k+'-2026';
 if(excel)downloadXlsx(data,name);
 else {
  const csv=data.map(row=>row.map(v=>'"'+(typeof v==='number'?money(Math.round(v*100)):String(v).replace(/^\s*[=+@-]/,x=>"'"+x)).replaceAll('"','""')+'"').join(';')).join('\r\n');
  saveBlob(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}),name+'.csv')
 }
 close()
}

const feedStatus=()=>`<div class="indicators" title="Valores ficticios para practicar. No son cotizaciones vigentes.">${[['home','3,39327','UFV (Unidad de Fomento)'],['cart','11,91','Dólar Compra'],['money','11,91','Dólar Venta'],['bill','3.300,00','Salario Mínimo Nacional']].map(([i,v,t])=>`<div><span class="dicon">${ic(i,23)}</span><span><b>Bs. ${v}</b><small>${t}</small></span></div>`).join('')}<em>Valores del ejercicio</em></div>`;







const inboxNav=[['SEGUIMIENTO BUZÓN TRIBUTARIO',mailboxNav]];
const rncIds=['rnc',...children(rncNav).map(x=>x[0])],mailIds=['inbox',...mailboxNav.map(x=>x[0])];
Object.assign(names,Object.fromEntries(children([...rncNav,...inboxNav]).map(([id,n])=>[id,n])),{inbox:'Buzón Tributario',notifications:'Notificaciones del Contribuyente',avisos:'Avisos del Contribuyente',messages:'Mensajes del Contribuyente',f200:'Realizar Declaración Jurada',f400:'Realizar Declaración Jurada'});
Object.assign(names,{rnc:'Registro Nacional de Contribuyentes',rncDocs:'Verificación de documentos en línea',rncChange:'Modificación Datos Contribuyente',rncSuspension:'Suspensión Actividades'});
Object.assign(names,tributario.titles,{f500:'Realizar Declaración Jurada',rect:'Detalle de trámites de rectificatoria'});
const rcPage=()=>Object.hasOwn(tributario.titles,page);
const moduleTitle=()=>rcPage()?'RÉGIMEN COMPLEMENTARIO AL VALOR AGREGADO (RC-IVA)':rncIds.includes(page)?'REGISTRO NACIONAL DE CONTRIBUYENTES':mailIds.includes(page)?'BUZÓN TRIBUTARIO':'DECLARACIONES JURADAS V3';
const moduleLanding=()=>rcPage()?'dep':rncIds.includes(page)?'rnc':mailIds.includes(page)?'inbox':'ddjj';













function ddShell(content){
 return `<div class="ddlayout ${mailIds.includes(page)?'accountLayout bzLayout':moduleLanding()!=='ddjj'?'accountLayout':''}"><aside id="side" class="ddnav"><button class="ddlogo" data-action="go:home">${illustration('ovt-dd','Oficina Virtual Tributaria')}</button>${(rcPage()?tributario.nav:mailIds.includes(page)?inboxNav:dnav).map(([group,links])=>`<h3>${group}</h3>${links.map(([a,n,i])=>`<button class="ddlink ${page===a||a==='pending'&&['f200','f400','f500'].includes(page)||a==='anexos'&&['nuevo110','compras110','f610'].includes(page)?'active':''}" data-action="go:${a}">${ic(i,22)}<span>${n}</span></button>`).join('')}`).join('')}<div class="ddbottom"><button data-action="go:home">${ic('grid',16)} Aplicaciones</button><div class="row">${avatar}<button data-action="guide">${business}<br><small>${demoMail}</small></button>${tool('salirCuenta','Cerrar Sesión','exit','headicon')}</div></div></aside><div class="ddwork">${header('dd')}<main class="ddinner ${page==='ddjj'?'ddfront':''}">${['ddjj','pending','extract','hist','rect','anticipo','ret','enaj'].includes(page)?feedStatus():''}${page==='ddjj'||rcPage()||page==='f500'||mailIds.includes(page)?'':`<div class="ddheading">${ic(page==='extract'?'archive':'file',28)}<div><h1>${names[page]}</h1><small>${page==='pending'?'Declaraciones Juradas y Otras Deudas':page==='extract'?'Consulta del Extracto Tributario y Certificación de Declaraciones Juradas':moduleTitle()}</small></div></div>`}<div class="ddbody">${content}</div></main></div></div>`
}
function ddHome(){
 if(looked)return `<div class="center">${btn('ddInfo','Volver a DDJJ','up')}</div><h1 class="center">Declaraciones Juradas</h1>`+company();
 return `<section class="ddhero"><div><h1>DECLARACIONES<br>JURADAS<br><span>DDJJ</span></h1><p>Sistema integrado para la gestión de declaraciones juradas.</p>${btn('ddInfo','Mostrar Información','down')}</div>${illustration('declaracion','Computadora con los formularios de declaración jurada')}</section>`
}
const oneTime={530:'¿Usted realiza remesas para beneficiarios al exterior?',772:'¿Usted realizó una promoción empresarial durante este mes?'};
function nonRecurring(){
 modal('FORMULARIOS NO RECURRENTES',`<div class="nonrec">${note('Seleccione las operaciones realizadas y el periodo correspondiente.')}<h3>¿Usted realizó alguna operación de las siguientes?</h3>${Object.entries(oneTime).map(([f,t])=>`<label><input type="checkbox" value="${f}" ${m.nonrec?.includes(f)?'checked':''}>${t.toUpperCase()} · FORMULARIO N° ${f} ${ic('info',16)}</label>`).join('')}${dropdown('oncePeriod','Periodo',monthCaps,k)}</div>`,btn('remind','Recordar más tarde','reset','soft')+btn('continue','Continuar','right'),true);
 dialog.classList.add('recModal')
}
function ddList(title,rows,qty,sub='Obligaciones que deben presentarse en el plazo establecido',debt=false){
 return `<section class="ddlist"><div class="listtop"><span class="dicon">${ic('file',20)}</span><div><b>${title}</b><small>${sub}</small></div><span>${qty} ${qty===1?'registro':'registros'}</span></div>${table(debt?['Nro','Sigla','Formulario','Periodo','Importe','Acciones']:['Nro','Sigla','Formulario','Periodo','Fecha de Vencimiento','Acciones'],rows||'<tr><td class="noresult" colspan="6">No se encontraron resultados.</td></tr>')}</section>`
}
function pending(){
 const forms=pendingFor(m,k),unpaid=[...filedForms(m).filter(f=>!m.forms[f].filed.paid).map(f=>[k,f]),...tributario.debts()],special=m.nonrec||[];
 const data=forms.map((f,i)=>!m.forms[f]?specialDDRow(f,i):`<tr><td>${i+1}</td><td>${tax[f]}</td><td>${f} · V.6</td><td>${abbreviate(k)}</td><td>${due(k)}</td><td>${btn('go:f'+f,'Declarar','edit','tiny')}</td></tr>`).join('');
 const data2=special.map((f,i)=>`<tr><td>${i+1}</td><td>—</td><td>${f}</td><td>${abbreviate(k)}</td><td>—</td><td>${shortcut('nonrec','Revisar selección','edit')}</td></tr>`).join('');
 const debts=unpaid.map(([a,f],i)=>`<tr><td>${i+1}</td><td>${tax[f]}</td><td>${f}</td><td>${tributario.period(a)}</td><td>${bs(tributario.get(a,f).filed.values[996])}</td><td>${btn('details:'+a+':'+f,'Ver deuda','eye','tiny')}</td></tr>`).join('');
 const accordion=(title,body,opened=false)=>`<details class="ddgroup" ${opened?'open':''}><summary>${title}${ic('down',20)}</summary>${body}</details>`;
 return `<div class="line">${btn('nonrec','INCLUSIÓN DE FORMULARIOS NO RECURRENTES','add','tiny')}</div><div class="groups">${accordion('DECLARACIONES JURADAS PENDIENTES DE PRESENTACIÓN &nbsp; (EN PLAZO)',ddList('DECLARACIONES RECURRENTES',data,forms.length)+tributario.extras()+ddList('DECLARACIONES NO RECURRENTES',data2,special.length,'Obligaciones específicas habilitadas para su presentación'),true)}
 ${accordion('DECLARACIONES JURADAS NO PRESENTADAS &nbsp; (PLAZO VENCIDO)',ddList('DECLARACIONES NO PRESENTADAS','',0,'Obligaciones de periodos vencidos'))}
 ${accordion('DEUDAS TRIBUTARIAS PENDIENTES DE PAGO / CON ALIVIO',ddList('DEUDAS CON ALIVIO','',0,'Deudas del ejercicio con beneficio',true))}
 ${accordion('DEUDAS TRIBUTARIAS PENDIENTES DE PAGO / SIN ALIVIO',ddList('DEUDAS SIN ALIVIO',debts,unpaid.length,'Deudas registradas en el ejercicio',true),!!unpaid.length)}</div>`
}
function dashboard(){
 const active=pendingFor(m,k),debt=filedForms(m).filter(f=>!m.forms[f].filed.paid);
 const list=(v,action)=>v.length?v.map(f=>tile('go:'+action,'file','Formulario '+f+(tax[f]?' · '+tax[f]:''),formPeriod(f))).join(''):empty('No se encontraron resultados.');
 const summary=(t,body,id)=>`<article><h3>${t}</h3>${body}${shortcut('go:'+id,'Ver detalle','right')}</article>`;
 return `<div class="situacion"><div class="rail"><button data-action="go:home" title="Oficina Virtual Tributaria">${illustration('ovt-dd','OVT')}</button>${tool('go:home','Aplicaciones','grid','headicon')}<hr>${db.favs.map(a=>`<button data-action="go:${a}" class="navitem" title="${byId[a][1]}" aria-label="${byId[a][1]}">${ic(byId[a][2],24)}</button>`).join('')}<div class="spread"></div><button data-action="go:rnc">${avatar}</button></div>${header('dashboard')}<main class="dashbody"><div class="bar wrap"><div class="row"><span class="smicon">${ic('home',25)}</span><div><h1>Mi Situación Tributaria</h1><p>Resumen general de tus obligaciones y estados tributarios</p></div></div><button class="inboxlink" data-action="go:inbox">${ic('inbox',33)}<span><b>Buzón Tributario</b><br>Ver mensajes y notificaciones</span>${ic('right')}</button></div>
 <section class="alivio"><div class="bigbell">${ic('bell',69)}</div><div><small>COMUNICADO DE PRÁCTICA</small><h2>ALIVIO TRIBUTARIO</h2><p>Fecha del ejercicio · 31 de diciembre de 2026</p><div class="line">${btn('notice','Ver RND','file','tiny')+btn('go:cita','Ir a cita previa','calendar','tiny')}</div></div><div class="counter"><b>16</b>días</div></section>
 <div class="dashcards"><article><h3>HISTORIAL DE CONDONACIONES (0)</h3><div class="drawcard">${ic('file',102)}${ic('search',55)}</div><p>Sin condonaciones registradas</p>${shortcut('go:hist','Ver historial','right')}</article><article><h3>OBLIGACIONES REGULARIZADAS CON EL ALIVIO (0)</h3><div class="drawcard">${ic('bill',102)}${ic('money',56)}</div><p>Sin obligaciones regularizadas</p>${shortcut('go:extract','Ver extracto','right')}</article></div>
 <div class="dashcards single"><article><h3>FACILIDADES DE PAGO EN CURSO</h3><p>No tienes facilidades de pago en curso.</p>${shortcut('go:manageFap','Ver detalle','right')}</article></div><h2>Estado de cumplimiento tributario</h2><div class="dashcards triple">${summary('Obligaciones Tributarias Vigentes','<div class="line">'+['Todos','Recurrentes','Informativas','No recurrentes'].map((n,i)=>btn('dashTab:'+i,n,'','tiny '+(i===dashTab?'':'soft'))).join('')+'</div>'+(dashTab<2?list(ficha.forms,'pending'):'')+(dashTab===0||dashTab===2?tile('go:rcv','cart','Registro de Compras y Ventas','Mensual'):'')+(dashTab===0||dashTab===3?list(m.nonrec||[],'pending'):''),'rncInfo')+summary('Obligaciones Pendientes de Presentación',list(active,'pending'),'pending')+summary('Obligaciones Determinadas por Pagar',list(debt,'pending'),'extract')}</div></main></div>`
}
function simpleShell(content){
 return header()+`<main class="simplebody"><div class="row">${btn('go:home','Aplicaciones','grid','soft')}${btn('go:dashboard','Mi Situación Tributaria','home','soft')}</div><h1>${names[page]}</h1>${content}</main>`+footer()
}
function render(){
 document.documentElement.classList.toggle('night',db.night&&!isLegacy());
 document.body.classList.toggle('legacyModal',isLegacy());
 document.title=names[page]+' · SIAT Académico';
 const body={home:portal,dashboard,start:access,rcv:()=>'',portalWeb:()=>'',buy:records,registered:records,sell:records,consolidate:consolidation,query:consults,rnc:rncHome,rncInfo,rncChange:rncModification,rncCert:rncCertificate,rncDocs:rncDocuments,rncSuspension:rncSuspend,rncReactivate:rncSuspend,bulkBuy:massPage,bulkSell:massPage,ddjj:ddHome,pending,extract,hist:historyPage,f200:()=>formal(200),f400:()=>formal(400)};
 const content=tributario.active(page)?tributario.view():billPages.includes(page)?billing.view():mailIds.includes(page)?mailPage():(body[page]||otherPage)();
 el('app').innerHTML=['home','dashboard','start'].includes(page)?content:rncIds.includes(page)?rncShell(content):isLegacy()?legacyShell(content):(ddPages.includes(page)||mailIds.includes(page))?ddShell(content):simpleShell(content)
 if(page==='compras110'&&tributario.rc())tributario.checkAll(tributario.rc())
}
function go(a,historyPush=true,results=false){
 if(['f200','f400'].includes(a)){
  if(!m.closed)return needRCV();
  if(m.forms[a.slice(1)].filed)return certificate(k,Number(a.slice(1)))
 }
 close();dismissMenu();el('certMenu')?.remove();marked.clear();query={};verified=false;activeMenu=-1;favEdit=null;term='';subtab=0;rowPage=0;dashTab=0;
 a=tributario.enter(billing.enter(mailEnter(a)));page=Object.hasOwn(names,a)?a:'home';looked=page==='buy'||results;
 section=(billPages.includes(page)?pnav:rnav).findIndex(x=>x[1].some(e=>e[0]===activePage()));
 if(page==='rncInfo'&&!m.visited){m.visited=true;save()}
 if(mailFile)mailOpen(mailFile);
 if(page==='extract')extractTab='dd';if(page==='query')viewQuery='sell';
 if(historyPush&&location.hash!=='#'+mailLocation(page))history.pushState(null,'','#'+mailLocation(page));
 render();window.scrollTo(0,0);
 if(page==='pending'&&!m.notice)nonRecurring()
}


function action(a,b,c,d){
 if(a==='salirCuenta')return cuenta.salir();
 if(a==='tx')return tributario.handle(b,c,d);
 if(a==='fact')return billing.action(b,c,d);
 if(a==='bz')return mailAction(b,c,d);
 if(a==='lab')return guideAction(b,c,d);
 if(a==='reg')return rncAction(b,c);
 switch(a){
 case 'close':return close();
 case 'go':return go(b);

 case 'notice':return modal('Alivio tributario',note('Aviso ilustrativo de la pantalla de inicio. La cuenta regresiva es parte del ejercicio. Consulta las normas vigentes en el portal oficial para cualquier trámite.'));
 case 'dashTab':dashTab=+b;return render();
 case 'night':db.night=!db.night;save();document.documentElement.classList.toggle('night',db.night&&!isLegacy());if($('.rgMark img'))$('.rgMark img').src='./recursos/'+(db.night?'ovt-dd':'ovt')+'.png';if($('.ovtlogo'))$('.ovtlogo').src='./recursos/'+(db.night?'ovt-night':'ovt')+'.png';action.trigger.outerHTML=tool('night',db.night?'Modo claro':'Modo oscuro',db.night?'sun':'moon','headicon');return;
 case 'find':term=el('search').value;el('modules').innerHTML=cards(term);return;
 case 'clearsearch':term=el('search').value='';el('modules').innerHTML=cards();el('search').focus();return;
 case 'menu':return openMenu(+b);
 case 'dismiss':return dismissMenu();
 case 'fav':case 'unfav':return updateFav(b);
 case 'toggleFav':if(!favEdit){db.hideFav=!db.hideFav;save();render()}return;
 case 'custom':favEdit=[...db.favs];return render();
 case 'customSave':db.favs=favEdit;db.hideFav=false;favEdit=null;save();render();return toast('Favoritos guardados.');
 case 'moveFav':return moveFavorite(+b,+b===0?favEdit.length-1:+b-1);
 case 'favHelp':return modal('Acceso Rápido','<p>Abre un módulo y pulsa la estrella junto a la opción que quieras guardar. Puedes elegir hasta seis.</p><p>En Personalizar favoritos, arrastra los accesos a otra posición o pulsa uno para moverlo hacia la izquierda. Termina con Guardar favoritos.</p>');
 case 'pickFav':return modal('Agregar favorito',subapps.filter(([a])=>!(favEdit||db.favs).includes(a)).map(([id,n,i])=>tile('fav:'+id,i,n,'')).join(''),closeBtn());
 case 'collapse':{
  const x=action.trigger.closest('.lbox').querySelector('.lcontent');x.hidden=!x.hidden;action.trigger.textContent=x.hidden?'+':'−';return
 }
 case 'section':section=section===+b?-1:+b;$$('.lnav section').forEach((n,i)=>{n.classList.toggle('expanded',i===section);n.firstElementChild.setAttribute('aria-expanded',i===section)});return;
 case 'recordTab':marked.clear();rowPage=0;if(page==='sell')subtab=+b;else{query.searchPending=!!+b&&(page==='registered'||query.searchPending);page=+b?'buy':'registered';history.replaceState(null,'','#'+page)}return render();
 case 'rows':rowPage=+b;return render();
 case 'clean':query={};marked.clear();looked=false;rowPage=subtab=0;if(page==='buy'){page='registered';history.replaceState(null,'','#registered')};return render();
 case 'searchRCV':{
  const form=Object.fromEntries(new FormData(el('filters')));
  if(form.fromDate&&form.toDate&&form.fromDate>form.toDate)return fail('Revisa el intervalo de fechas.');
  k=db.month=form.monthf;m=db.periods[k];query=form;marked.clear();looked=true;rowPage=subtab=0;save();return render()
 }
 case 'add':if(m.closed)return fail('El periodo está consolidado.');return modal('Agregar Registro',formInvoice(b),btn('saveRecord:'+b,'Adicionar','add','green')+closeBtn(),true);
 case 'template':return downloadXlsx([['Fecha','N.º factura',b==='buy'?'NIT proveedor':'Documento del cliente','Razón social','Código de autorización','Importe total','Descuento','Gift card','Base fiscal',b==='buy'?'Tipo compra':'Tipo venta']], 'PlantillaRegistro'+(b==='buy'?'Compras':'Ventas')+'-SIM',[16,15,25,33,49,18,18,18,18,23]);
 case 'refresh':query={};looked=false;rowPage=0;return render();
 case 'secondary':query=Object.fromEntries(new FormData(el('secondary')));looked=true;render();for(const [id,v] of Object.entries(query))if(el(id))el(id).value=v;return;
 case 'ddInfo':looked=!looked;render();return window.scrollTo(0,0);
 case 'remind':m.notice=false;save();return close();
 case 'continue':{
  const choice=$$('.nonrec input:checked').map(r=>r.value),v=el('oncePeriod').value;
  db.periods[v].nonrec=choice;m.notice=true;db.periods[v].notice=true;save();close();changePeriod(v);
  if(choice.length)toast('Selección guardada. El llenado de estos formularios queda pendiente.');return
 }
 case 'extractPrint':return window.print();


 case 'extractActions':return extractActions(b,+c);
 case 'expandCert':{const t=el('exp-'+b+'-'+c);t.hidden=!t.hidden;action.trigger.innerHTML=ic(t.hidden?'down':'up',20);return}
 case 'modify':case 'rectify':return modal(a==='modify'?'Modificar declaración':'Rectificar declaración',detail([['Periodo',tributario.label(b)],['Formulario',c+' · '+tax[c]],['Orden',tributario.get(b,+c).filed.order]])+note('La declaración del ejercicio ya está presentada. La rectificación y la modificación quedan para una próxima práctica.'),btn('close','Volver','','soft')+btn('cert:'+b+':'+c,'Ver declaración','file'));



 case 'profile':el('pop').hidden=!el('pop').hidden;$('.profile button').setAttribute('aria-expanded',String(!el('pop').hidden));return;
 case 'side':return el('side').classList.toggle('open');






 case 'month':return choosePeriod();
 case 'period':return changePeriod(b);
 case 'reset':return modal('Reiniciar ejercicio · '+monthText(k),`<p>Se recuperarán los datos iniciales del ejercicio de ${months[k].toLowerCase()}. Perderás los cambios y las presentaciones de este periodo. Se conservarán la consigna original, los otros ejercicios, los demás meses y los formularios anuales y trimestrales.</p>`,cancel()+btn('doReset','Reiniciar ejercicio','reset','danger'));
 case 'doReset':{const {uid,exercise,version}=m.practice;usePeriod(periodFrom(exercise,uid,version));go('home');guide();}return toast('Periodo restablecido.');
 case 'guide':return guide();
 case 'purchasePaper':{
  const r=m.buy.find(x=>x.id===b);if(!r)return;
  const invoice={...r,amount:r.amount-(r.discount||0),name:business,doc:demoId,lines:[{qty:100,name:r.desc,unit:r.amount,amount:r.amount,discount:0}]};
  return billing.showDocument('Factura electrónica de compra','Compra-SIM-'+r.num,invoicePaper.layout(invoice,{name:r.name,nit:r.doc,address:'Domicilio comercial de práctica'}))
 }
 case 'view':return invoiceDetail(b,c);
 case 'confirmBuys':return confirmBuys();
 case 'commitBuys':{
  if(m.closed)return;
  const rows=visibleRows().filter(x=>marked.has(x.id)&&x.type);
  if(rows.some(tributario.conflict))return fail('La factura ya figura en el F. 110.');rows.forEach(x=>x.ok=true);save();go('registered',true,true);return toast(rows.length+(rows.length===1?' compra confirmada.':' compras confirmadas.'))
 }
 case 'saveRecord':return addInvoice(b,readInvoice(b));
 case 'remove':return modal('Eliminar factura','<p>Este registro manual se eliminará del periodo de práctica.</p>',cancel()+btn('commitRemove:'+b+':'+c,'Eliminar','trash','danger'));
 case 'commitRemove':if(!m.closed){m[b]=m[b].filter(x=>x.id!==c||x.origin!=='Manual');save();close();render();toast('Registro eliminado.')}return;
 case 'verify':k=db.month=el('monthf').value;m=db.periods[k];verified=true;save();return render();
 case 'closeMonth':if(m.closed||!verified)return;if(m.buy.some(r=>r.ok&&!r.type))return fail('Clasifica todas las compras registradas antes de consolidar.');return modal('Consolidar el RCV',detail([['Periodo',monthText(k)],['Compras incluidas',bs(totals(m).goods)],['Compras excluidas',totals(m).remaining],['Ventas válidas',bs(totals(m).sales)]])+note('El registro del periodo quedará cerrado y se precargarán los formularios 200 y 400. Para repetir el ejercicio podrás reiniciar el periodo.','warn'),cancel()+btn('commitMonth','Confirmar consolidación','check','primary'));
 case 'commitMonth':if(m.closed||!verified)return;m.closed=true;m.seen=false;save();close();render();return modal('Periodo consolidado',note('La consolidación está lista. Los formularios 200 y 400 ya tienen importes sugeridos, pero aún debes presentarlos.')+showSummary(),btn('proof','Ver constancia','print','soft')+btn('go:pending','Mis declaraciones','file','primary'),true);
 case 'proof':return proof();
 case 'download':return modal('Descargar registros',`<p>${b==='buy'?'Compras':'Ventas'} · ${monthText(k)} · Datos de práctica</p>`+tile('export:'+b+':'+c+':xlsx','file','Libro de Excel (.xlsx)','Con importes numéricos para hacer cálculos.')+tile('export:'+b+':'+c+':csv','list','Archivo CSV (.csv)','Delimitado por punto y coma.','blue'),'');
 case 'export':return exportData(b,c,d==='xlsx');
 case 'nonrec':return nonRecurring();
 case 'addFields':return manageFields(+b);
 case 'allFields':$$('#modal input').forEach(x=>x.checked=true);return;
 case 'fieldsSave':m.forms[b].extra=$$('#modal input:checked').map(x=>+x.value);save();close();return render();
 case 'reload':return modal('Restaurar formulario',note('Se descartarán los cambios del F-'+b+' y se recuperará el resumen con los datos sugeridos del RCV.','warn'),cancel()+btn('restore:'+b,'Restaurar','reset'));
 case 'restore':m.forms[b]={edits:{},extra:[]};save();close();return render();
 case 'why':return why(+b,+c);
 case 'preview':return preview(+b);
 case 'submit':return submitDD(+b);
 case 'file':return fileDD(+b);
 case 'cert':return certificate(b,+c);
 case 'extracttab':extractTab=b;query={};return render();
 case 'filterExtract':{
  const q=Object.fromEntries(new FormData(el('extractFilter')));
  if(tributario.allPeriods().indexOf(q.from)>tributario.allPeriods().indexOf(q.until))return fail('El periodo inicial debe ser anterior o igual al final.');
  query=q;return render()
 }
 case 'resetExtract':query={};return render();
 case 'details':case 'receipt':return showDebt(b,+c,a==='receipt');
 case 'pay':return modal('Simular pago del F-'+c,`<p>Se registrará un pago ficticio por <b>${bs(tributario.get(b,+c).filed.values[996])}</b> correspondiente a ${tributario.label(b)}.</p>`+note('Ejercicio académico. No se realiza ninguna operación bancaria.'),cancel()+btn('paid:'+b+':'+c,'Confirmar simulación','check','primary'));
 case 'paid':tributario.get(b,+c).filed.paid=true;if(db.periods[b])db.periods[b].seen=false;save();close();render();return showDebt(b,+c,true);
 case 'print':return window.print();
 }
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-action]'),pop=el('pop');
 if(pop&&!e.target.closest('.profile > button')){pop.hidden=true;$('.profile button').setAttribute('aria-expanded','false')}
 if(t){action.trigger=t;e.preventDefault();action(...t.dataset.action.split(':'));return}
 if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)close()}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){dismissMenu();if(favEdit&&!dialog.open){favEdit=null;render()}if(el('pop')){el('pop').hidden=true;$('.profile button').setAttribute('aria-expanded','false')}el('side')?.classList.remove('open')}
 if(e.key==='Enter'&&e.target.matches('input[data-field]')){e.preventDefault();e.target.blur()}
});
document.addEventListener('submit',e=>{
 e.preventDefault();const map={lookup:'find',secondary:'secondary',filters:'searchRCV',verify:'verify',extractFilter:'filterExtract',newrecord:'saveRecord:'+(page==='sell'?'sell':'buy')};
 if(map[e.target.id])action(...map[e.target.id].split(':'))
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.dataset.field)changeCash(t);
});
document.addEventListener('focusin',e=>{if(e.target.matches('input[data-field]'))e.target.select()});
document.addEventListener('focusout',e=>{if(e.target.matches('input[data-field]'))changeCash(e.target,true)});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='viewquery'){viewQuery=t.value;query={};looked=false;rowPage=0;return render()}
 if(t.dataset.classify&&!m.closed){
  const r=m.buy.find(x=>x.id===t.dataset.classify);if(r.ok&&!t.value){t.value=r.type;return}r.type=t.value;
  el('cred'+r.id).textContent=['B','D','E'].includes(r.type)?'0,00':r.type==='C'?'Proporcional':money(pct(r.base,13));
  if(r.ok)toast('Clasificación actualizada.');save()
 }
 if((t.dataset.mark||t.id==='allrows')&&!m.closed){
  const rows=visibleRows();
  for(let row of rows)if(t.id==='allrows'||t.dataset.mark===row.id)t.checked?marked.add(row.id):marked.delete(row.id);
  $$('[data-mark]').forEach(input=>{input.checked=marked.has(input.dataset.mark);input.closest('tr').classList.toggle('picked',input.checked)});
  el('allrows').checked=marked.size===rows.length;el('allrows').indeterminate=marked.size>0&&marked.size<rows.length;
  el('confirmcount').innerHTML=ic('done',18)+'Confirmar ('+marked.size+')'
 }
});

document.addEventListener('dragstart',e=>{
 const pos=e.target.closest('[data-pos]');if(!favEdit||!pos)return;
 dragIndex=+pos.dataset.pos;e.dataTransfer.setData('text/plain',dragIndex);e.dataTransfer.effectAllowed='move'
});
document.addEventListener('dragover',e=>{if(favEdit&&e.target.closest('.favgrid'))e.preventDefault()});
document.addEventListener('drop',e=>{if(!favEdit||!e.target.closest('.favgrid'))return;e.preventDefault();moveFavorite(dragIndex,+(e.target.closest('[data-pos]')?.dataset.pos??favEdit.length));dragIndex=-1});
document.addEventListener('dragend',()=>dragIndex=-1);
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='bulkClass'&&!m.closed){
  const rows=visibleRows();for(const r of rows)if(t.value||!r.ok)r.type=t.value;
  save();render();el('bulkClass').value=t.value;
  if(['D','E'].includes(t.value))toast('Se practica el registro. El cálculo de exportaciones queda fuera del ejercicio de IVA.');return
 }
 if(t.dataset.classify&&['D','E'].includes(t.value))toast('La liquidación de exportaciones queda fuera de este ejercicio.');
 if(t.id==='limitRows'){limitRows=+t.value;rowPage=0;return render()}
 if(t.hasAttribute('data-cash')){const n=parseAmount(t.value);if(Number.isFinite(n))t.value=money(n)}
});
document.addEventListener('focusin',e=>{if(e.target.hasAttribute('data-cash'))e.target.select()});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.closest('#newrecord'))computeInvoice();
 if(t.id==='search'&&!t.value){term='';el('modules').innerHTML=cards()}
});


window.addEventListener('popstate',()=>{const a=location.hash.slice(1);go(['f200','f400'].includes(a)&&(!m.closed||m.forms[a.slice(1)].filed)?'pending':a,false)});
function boot(){
 let a=location.hash.slice(1);
 if(a==='guia'||a==='ejercicios'){go('home',false);return a==='guia'?guide():showBank()}
 if(!Object.hasOwn(names,a.split('/')[0]))a='home';
 if(['f200','f400'].includes(a)&&(!m.closed||m.forms[a.slice(1)].filed))a='pending';
 go(a,false)
}
boot();refreshBank();refreshMail();
