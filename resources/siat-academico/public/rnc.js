'use strict';
const rncNav=[
 ['REGISTRO NACIONAL DE CONTRIBUYENTES RNC',[['rncChange','Modificación Datos del Contribuyente','edit'],['rncSuspension','Suspensión de Actividades','pauseBox']]],
 ['REGISTRO NACIONAL DE CONTRIBUYENTES',[['rncReactivate','Suspensión y reactivación de actividades','caseBox']]],
 ['GESTIÓN DE CERTIFICACIONES',[['rncCert','Certificación Electrónica','paper']]],
 ['CONSULTAS',[['rncInfo','Información del Contribuyente','paper']]],
 ['GESTIÓN DE TRÁMITES',[['rncDocs','Cargar y Enviar Documentos','uploadFile']]]
];
const shapes={
 back:'M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2zm7 3-6 5 6 5v-3c4 0 6 1 8 4-.3-5-3-8-8-8Z',
 pauseBox:'M3 4h18v13H3zM5 6v3h14V6zM7 19h10v2H7z',
 caseBox:'M2 6h5V4q0-2 2-2h6q2 0 2 2v2h5v6H2zm7 0h6V4H9zM2 13h8v2h4v-2h8v8H2z',
 paper:'M5 2h9l5 5v15H5zM14 3v5h4ZM8 11v1h8v-1zm0 4v1h8v-1z',
 uploadFile:'M10 4h4v7h3l-5 5-5-5h3zM2 16h5v2h10v-2h5v5H2z',
 badge:'M2 5h20v14H2zm2 3v2h8V8zm0 6v1h6v-1z',
 email:'M2 4h20v3l-10 6L2 7zm0 5 10 6 10-6v11H2z',
 bank:'M1 8 12 2l11 6v2H1zM3 11h3v7H3zm5 0h3v7H8zm5 0h3v7h-3zm5 0h3v7h-3zM1 19h22v3H1z',
 stamp:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0zm4 0 4 4 8-8-1.5-1.5L10 13l-2.5-2.5Z',
 pulse:'M4 2h16q2 0 2 2v16q0 2-2 2H4q-2 0-2-2V4q0-2 2-2zM2 11v2h5l2-4 4 10 3-7 1 1h5v-2h-4l-2-4-3 7-4-10-3 7Z',
 billIcon:'M4 2l2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2v20l-2-2-2 2-2-2-2 2-2-2-2 2-2-2-2 2zM7 8v1h10V8zm0 4v1h10v-1zm0 4v1h10v-1z',
 label:'M2 3h10l11 10-10 10L2 12zM5 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
 calendarFill:'M3 4h3V2h2v2h8V2h2v2h3v17H3zm2 5v3h3V9zm5 0v3h4V9zm6 0v3h3V9zM5 14v3h3v-3zm5 0v3h4v-3zm6 0v3h3v-3Z',
 phone:'M6 1h12v22H6zm2 3v14h8V4zm3 16v1h2v-1Z',
 personFill:'M7 7a5 5 0 1 0 10 0A5 5 0 1 0 7 7ZM3 21q0-7 7-8l2 6 2-6q7 1 7 8Z'
};
function rgIcon(n,size=22){
 return shapes[n]?`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd"><path d="${shapes[n]}"/></svg>`:ic(n,size)
}
function rncShell(content){
 const links=rncNav.map(([group,nav])=>`<h3>${group}</h3>${nav.map(([id,label,icon])=>`<button class="ddlink ${page===id?'active':''}" data-action="go:${id}" ${page===id?'aria-current="page"':''}>${rgIcon(icon,20)}<span>${label}</span></button>`).join('')}`).join('');
 const doc=page==='rncInfo'?`<button class="displayNit" data-action="reg:nit">${rgIcon('badge',17)}Documento Exhibición</button>`:'';
 const heading=page==='rnc'?'':`<div class="rgHead">${page==='rncDocs'?'':`<button data-action="go:rnc" title="Volver al inicio del RNC" aria-label="Volver al inicio del RNC">${rgIcon('back',37)}</button>`}<div><h1>${names[page]}</h1><p>${page==='rncInfo'?'Datos Actualizados en el Registro Nacional de Contribuyentes':'Registro Nacional de Contribuyentes'}</p></div>${doc}</div>`;
 return `<div class="ddlayout rncLayout"><aside class="ddnav" id="side"><button class="ddlogo" data-action="go:home" aria-label="Oficina Virtual Tributaria">${illustration('ovt-dd','Oficina Virtual Tributaria')}</button>${links}
 <div class="ddbottom"><button data-action="go:home">Aplicaciones</button><div class="row">${avatar}<button class="rgSwitch" data-action="guide" title="Cambiar contribuyente">${business}<small>${demoMail}</small></button>${tool('salirCuenta','Cerrar sesión','exit','headicon')}</div></div></aside>
 <div class="ddwork">${header('dd')}<main class="rgContent">${heading}${content}</main></div></div>`
}
function rncHome(){
 const card=(a,icon,title,sub)=>`<button data-action="go:${a}" class="rgTile rgPaper"><span>${rgIcon(icon,22)}</span><strong>${title}</strong><small>${sub}</small></button>`;
 return `<div class="rncWelcome"><div class="rgMark">${illustration(db.night?'ovt-dd':'ovt','')}</div><strong>Oficina Virtual</strong><span>Tributaria</span><h1>REGISTRO NACIONAL DE CONTRIBUYENTES</h1></div>
 <h2 class="rgLandingTitle">Registro Nacional de Contribuyentes RNC</h2>
 <div class="rgLandTiles">${card('rncChange','edit','Modificación Datos del Contribuyente','Modificación Datos del Contribuyente (EN LÍNEA)')}${card('rncSuspension','pauseBox','Suspensión de Actividades Económicas','Suspensión/reactivación de actividades en línea')}</div>
 <div class="rgCompactMenu"><h2>Consultas y trámites</h2>${rncNav.slice(1).map(g=>g[1].map(([a,n,i])=>`<button class="rgPaper" data-action="go:${a}">${rgIcon(i)}${n}</button>`).join('')).join('')}</div>`
}
function rgData(data,cols=4){
 return `<div class="rgData rgCols${cols}">${data.map(([icon,label,value])=>`<div>${rgIcon(icon,26)}<div><b>${label}:</b><span>${value}</span></div></div>`).join('')}</div>`
}
const rgGroup=(title,html)=>`<section class="rgPaper rgGroup"><h2>${title}</h2><div>${html}</div></section>`;
const rgTable=(labels,rows)=>table(labels,rows.map(r=>`<tr>${r.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${labels.length}">Sin registros</td></tr>`,'rgTable');
function rncInfo(){
 const p=ficha;
 const details=`<div class="rgDetails"><h3>DATOS CONTRIBUYENTE</h3>${rgData([
  ['badge','NIT',p.nit],['caseBox','Razón Social',p.name.toUpperCase()],['personFill','Tipo Contribuyente',p.type],['calendarFill','Fecha de Inscripción',p.reg],
  ['email','Correo Electrónico',p.mail],['phone','Celular Corporativo','7XXX 000'+p.id]
 ])}<hr><h3>INFORMACIÓN FISCAL</h3>${rgData([
  ['bank','Administración',p.fiscal],['stamp','Estado Contribuyente','ACTIVO'],['pulse','Estado Actividad','VIGENTE'],['billIcon','Modalidad Facturación',billing.enabled()?'PORTAL WEB EN LÍNEA - HABILITADO':'PORTAL WEB EN LÍNEA - SIN HABILITAR'],
  ['paper','Régimen','RÉGIMEN GENERAL'],['label','Categoría',p.category],['label','Última Fecha Suspensión','——'],['calendarFill','Última Fecha Habilitación',p.start]
 ])}</div>`;
 const obligation=(title,icon,content,open=false)=>`<details ${open?'open':''}><summary>${rgIcon(icon,15)}${title}${ic('down',16)}</summary>${content}</details>`;
 const recurring=rgTable(['Código Impuesto','Código Formulario','Descripción','Fecha Desde','Fecha Hasta'],p.forms.map(f=>[taxCode[f],f,`${titleTax[f].toUpperCase()}<small>${cycles[f]}${f===610?' · F-110 como anexo':''}</small>`,p.start,'Vigente']));
 const optional=rgTable(['Código Formulario','Descripción','Período'],(m.nonrec||[]).map(f=>[f,oneTime[f]||'Formulario no recurrente',abbreviate(k)]));
 const reports=rgTable(['Descripción','Periodicidad','Fecha Desde','Fecha Hasta'],[['Registro de Compras y Ventas','Mensual',p.start,'Vigente']]);
 const items=`<div class="rgAccordion">${obligation('OBLIGACIONES RECURRENTES','paper',recurring,true)}${obligation('OBLIGACIONES NO RECURRENTES','clock',optional)}${obligation('OBLIGACIONES INFORMATIVAS V2','info',reports)}</div>`;
 const addresses=['TRIBUTARIO/FISCAL',...(+p.id>3?['HABITUAL']:[]),'COMERCIAL'].map((n,i)=>[i+1,n,`Municipio: ${p.city}<br>${p.address}`,p.start+' - Vigente']);
 return rgGroup('INFORMACIÓN GENERAL',details)+
  rgGroup('ACTIVIDAD ECONÓMICA PRIMARIA',rgTable(['Código Actividad','Actividad Primaria','Fecha Desde','Fecha Hasta','Mes Cierre','Estado'],[[billing.activities()[0].code,p.main,p.start,'——',p.company?'DICIEMBRE':'——','VIGENTE']]))+
  rgGroup('ACTIVIDAD ECONÓMICA COMPLEMENTARIA',rgTable(['Código Actividad','Actividad Complementaria','Fecha Desde','Fecha Hasta','Estado'],p.extra?[[billing.activities()[1].code,p.extra,p.start,'——','VIGENTE']]:[]))+
  rgGroup('RÉGIMEN TRIBUTARIO',rgTable(['Régimen Tributario','Tipo Contribuyente','Fecha Desde','Fecha Hasta'],[['RÉGIMEN GENERAL',p.type,p.reg,'——']]))+
  rgGroup('OBLIGACIONES TRIBUTARIAS',items)+rgGroup('LISTA DE DIRECCIONES',rgTable(['Nro.','Tipo Domicilio','Dirección','Vigencia'],addresses))+
  (+p.id<4?rgGroup('LISTA DE SOCIOS',rgTable(['Nombre/Razón Social','Tipo Documento','Número Documento','País','Aporte de Capital','Fecha Desde'],[['Socio de práctica A','Simulado','SIM-A'+p.id,'BOLIVIA',bs(6000000*+p.id),p.reg],['Socio de práctica B','Simulado','SIM-B'+p.id,'BOLIVIA',bs(4000000*+p.id),p.reg]]))+rgGroup('BENEFICIARIOS FINALES',rgTable(['Nombre/Razón Social','Número Documento','Relación','Fecha Desde'],[['Socio de práctica A','SIM-A'+p.id,'Socio',p.reg],['Socio de práctica B','SIM-B'+p.id,'Socio',p.reg]])):'')+
  `<p class="rgLegal">SIAT Académico · Datos y códigos de actividad ficticios para la práctica</p>`
}
function rncModification(){
 const nav=['Sectores','Actividades','Datos Contribuyente','Apoderado','Lista de domicilios','Dirección Actividad','Listado de documentos','Finalizar modificación'];
 const sectors=[[ficha.sector,'caseBox'],['Educación y Formación','cap'],['Acuicultura y Pesca','grid'],['Agricultura Alimentaria','sun'],['Agricultura de Materias Primas','box'],['Servicios de Transporte','cart']];
 return `<div class="rgStages">${nav.map((v,i)=>`<button disabled>${rgIcon(['list','grid','user','personFill','badge','home','copy','right'][i],15)}${v}</button>`).join('')}</div>
 <section class="rgPaper rgEdit"><h3>Sectores y Subsectores</h3><p>Seleccione al menos un sector y subsector</p><div class="rgFakeSearch">Buscar Sector, Subsector ${ic('search',18)}</div>
 <div class="rgSectors">${sectors.map(([label,icon],i)=>i?`<button disabled><div>${rgIcon(icon,67)}${ic('help',26)}</div><strong>${label}</strong></button>`:`<article><h4>${rgIcon(icon,28)}${label}</h4>${[ficha.main,ficha.extra].filter(Boolean).map(a=>`<label><input type="checkbox" disabled checked> ${a}</label>`).join('')}</article>`).join('')}</div>
 <div class="rgEnd"><small>Vista de consulta · Los datos del caso están bloqueados.</small>${btn('','Continuar','check','green','disabled')}</div></section>`
}
function rncSuspend(){
 const p=ficha;
 return `<section class="rgPaper rgEdit"><label class="control">Número de Identificación Tributaria (NIT)*<input value="${p.nit}" readonly></label></section>
 <section class="rgPaper rgEdit"><h3>Datos del Contribuyente</h3>${rgData([['badge','Número de Identificación Tributaria',p.nit],['personFill','Tipo Contribuyente',p.type],['bank','Régimen Contribuyente','RÉGIMEN GENERAL'],['stamp','Estado Contribuyente','ACTIVO'],['pulse','Estado Actividad','VIGENTE'],['billIcon','Razón Social',business],['calendarFill','Fecha inscripción',p.reg],['calendarFill','Fecha última rehabilitación',p.start]],3)}</section>
 <div class="rgNotice"><p>Señor(a) Contribuyente: Se le informa que la <b>Suspensión de Actividad Económica</b> implica también</p>
 ${['Suspensión de todas las actividades complementarias vigentes en el NIT.','Suspensión de los procesos de emisión y autorización de documentos fiscales a partir de la fecha.','Inhabilitación de los talonarios de facturas vigentes en la modalidad de facturación manual.','Suspensión de la vigencia de sus obligaciones tributarias a partir de la fecha.','La no presentación de sus obligaciones tributarias (DDJJ, RCV) a partir del siguiente período.','Bloqueo de la opción de modificación de datos en el RNC a partir de la fecha.','Cumplir con todas sus obligaciones tributarias vigentes al presente período.'].map((x,i)=>`<div>${rgIcon(['lock','stamp','billIcon','archive','paper','lock','info'][i],16)}${x}</div>`).join('')}
 <label><input type="checkbox" disabled> Acepto los términos y condiciones para la Suspensión de Actividad Económica</label>
 ${btn('','Solicitar Suspensión de Actividad Económica','done','soft','disabled')}</div>`
}
function rncDocuments(){return '<div class="rgPaper rgEdit">No hay trámites para mostrar.</div>'}
const motivos=['GESTIÓN DE CRÉDITOS Y OPERACIONES FINANCIERAS','FORMALIZACIÓN DE CONTRATOS Y ACUERDOS COMERCIALES','REGULARIZACIÓN Y ACTUALIZACIÓN DE ACTIVIDADES ECONÓMICAS','PARTICIPACIÓN EN PROGRAMAS ESTATALES Y DE DESARROLLO','CERTIFICACIONES PARA PROCESOS LABORALES Y AUDITORÍAS','OBTENCIÓN DE AUTORIZACIONES PARA COMERCIO EXTERIOR','ACREDITACIÓN EN PROCESOS DE AUDITORÍA Y CERTIFICACIÓN EMPRESARIAL','PRESENTACIÓN DE DOCUMENTACIÓN EN PROCESOS JUDICIALES O ADMINISTRATIVOS','TRÁMITES MIGRATORIOS Y PERMISOS DE RESIDENCIA','OTRO'];
function rncCertificate(){
 return `<div class="rgPaper rgCert"><div class="rgGraphic" aria-hidden="true">${certArt()}</div><form id="rgCertForm" class="rgPaper">
 <div class="rgCertId"><strong>${demoId}</strong><b>${business.toUpperCase()}</b><span>ACTIVO</span></div>
 <label class="control">Motivo del Trámite *<select id="rgReason" required><option value="">Seleccione el motivo de trámite</option>${motivos.map(m=>option(m,m,'')).join('')}</select></label>
 <label hidden id="rgDetail" class="control">Especifique el motivo *<input id="rgOther" maxlength="120" placeholder="Ingrese el motivo específico"></label>
 <label class="control">Destinatario del Trámite *<input id="rgDest" required maxlength="100" placeholder="Destinatario Trámite"></label><fieldset><legend>Visualizar * <small>(Seleccione una opción)</small></legend>
 <label><input type="radio" name="tipo" value="1" checked> Información vigente</label> <label><input type="radio" name="tipo" value="2"> Todo</label></fieldset>
 <button class="btn">${ic('file',17)}Generar Certificado</button></form></div>`
}
function certArt(){
 return `<svg viewBox="0 0 400 355" role="presentation" fill="none"><path d="M39 137Q78 15 211 60C289 78 322 22 361 122S316 316 223 331 38 291 26 230Q13 182 39 137" fill="#c7dbd8"/>
 <g stroke="#6d928f" stroke-width="2" fill="#fff"><circle cx="70" cy="50" r="29"/><circle cx="332" cy="83" r="34"/><circle cx="66" cy="266" r="22"/><circle cx="262" cy="22" r="10"/><circle cx="128" cy="68" r="8"/><circle cx="346" cy="250" r="8"/></g>
 <g stroke="white" stroke-width="4"><path d="M23 166h126m110 11h95m-237 49H60l-20-23m208 18h63v-24h62M75 305h53l26-36m8-109L70 78m239-55v214l-34 34m-88-43v102"/></g>
 <g fill="#175254"><circle cx="70" cy="41" r="11"/><path d="M50 66q20-30 40 0l-10 8H60Z M311 77l21-14 21 14v4h-42zm4 8h7v14h-7zm13 0h7v14h-7zm13 0h7v14h-7zm-29 17h39v3h-39z M74 258H58v17h16z"/></g>
 <g transform="rotate(17 216 144)"><rect x="143" y="48" width="135" height="177" rx="7" fill="white" stroke="#829493" stroke-width="2"/><path d="M168 84h85m-85 13h66m-66 24h78m-78 12h67m-67 12h67" stroke="#617882" stroke-width="6"/></g>
 <path d="M94 150h73l20 17h117l-18 118H110z" fill="#0c2932"/><path d="M120 189h64l19-25h109l-17 124H111z" fill="#075356" stroke="#fff" stroke-width="3"/>
 <g fill="#fff"><circle cx="202" cy="202" r="7"/><path d="M194 215h14v45q-14-3-14-15zm19 0q13 3 13 14v31h-13z"/></g></svg>`
}
document.addEventListener('change',e=>{
 if(e.target.id==='rgReason'){const other=e.target.value==='OTRO';el('rgDetail').hidden=!other;el('rgOther').required=other}
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='rgCertForm')return;
 e.preventDefault();
 const other=el('rgReason').value==='OTRO',reason=other?el('rgOther'):el('rgReason'),dest=el('rgDest');
 for (const x of [reason,dest])if(!x.value.trim()){x.setCustomValidity('Completa este dato.');x.reportValidity();x.oninput=()=>x.setCustomValidity('');return}
 const all=e.target.elements.tipo.value==='2';
 modal('Certificación de registro en el RNC',`<div class="printmark">SIMULACIÓN ACADÉMICA · SIN VALIDEZ TRIBUTARIA</div>${detail([['NIT de práctica',demoId],['Razón social',business],['Estado','Activo'],['Tipo',ficha.kind],['Actividad primaria',ficha.main],['Actividad complementaria',ficha.extra||'Sin registros'],['Domicilio',ficha.address],['Información',all?'Todo · Sin registros históricos en este caso':'Vigente'],['Motivo',esc(reason.value.trim())],['Destinatario',esc(dest.value.trim())]])}`,btn('close','Cerrar','cross','soft')+btn('print','Imprimir ejemplo','print'))
});
function rncAction(a,b){
 if(a==='nit')return modal('Documento Exhibición',`<div class="rgNit"><div class="printmark">PRÁCTICA · SIN VALIDEZ TRIBUTARIA</div><p>RÉGIMEN GENERAL</p><h2>NIT</h2><small>NÚMERO DE IDENTIFICACIÓN TRIBUTARIA</small><strong>${demoId}</strong><b>EMITE FACTURA</b><p>${business}</p></div>`,btn('close','Cerrar'));
}
function formPeriod(f){return f===610?'4.º trimestre 2026':f===500?'Gestión 2026':monthText(k)}
function specialDDRow(f,i){
 return tributario.offer(f,k,i)
}
