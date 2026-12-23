'use strict';
Object.assign(symbols,{
 briefcase:'M3 7h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Zm5 0V4h8v3M2 12h20m-12 0v2h4v-2',
 chat:'M3 4h12v9H9l-4 3v-3H3ZM10 16v2h6l4 3v-3h1V9h-3',
 phone:'M6 2h12v20H6ZM6 17h12m-6 2.5h.1',
 returnMail:'M20 19c-1-8-4-10-11-10V4L2 11l7 7v-5c5 0 9 1 11 6Z',
 bzWarn:'M2 20 12 3l10 17ZM12 9v4m0 3v.2',
 bzMinus:'M5 12h14',bzFit:'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3',
 bzDoc:'M5 2h9l5 5v15H5Zm9 0v6h5M8 12h8m-8 4h6',
 bzEnd:'M6 6l6 6-6 6m11-12v12',bzNext:'M9 6l6 6-6 6',
 bzSend:'M2 10 22 2l-8 20-3-9ZM11 13 22 2'
});
const mailboxNav=[
 ['notifications','Notificaciones Electrónicas','briefcase','Permite obtener notificaciones asignadas al NIT, consultar fechas y descargar el PDF del actuado y la constancia.'],
 ['avisos','Avisos Electrónicos','inbox','Permite realizar el seguimiento de avisos electrónicos y obtener el PDF correspondiente.'],
 ['messages','Mensajes Informativos','chat','Permite consultar mensajes recordatorios y de agradecimiento generados por Impuestos Nacionales.'],
 ['devices','Administración de Dispositivos','phone','Permite administrar dispositivos habilitados para recibir notificaciones electrónicas, avisos y mensajes informativos.']
];
const mailStates=['Todos','No leído','Notificado','Leído','Vencido'];
const mailDate=(stamp,us=false)=>{
 if(!stamp)return '—';
 const [date,time]=stamp.split('T'),[h,min]=time.split(':');
 return us?date+' '+(Number(h)%12||12)+':'+min+':00 '+(+h<12?'AM':'PM'):fmtDate(date)+', '+time
};
const mailClock=()=>new Date(Date.now()-4*3600000).toISOString().slice(0,16);
const mailBlank=()=>({q:'',status:'Todos',index:0,limit:10});
let mailBank={items:[],teacher:false,loading:true},mailFilter=mailBlank(),mailFile='',mailReceipt=false,mailZoom=100,mailFetch=0;
function mailCase(record){
 return {...record.item,id:record.id,number:'SIM-'+record.id.split('-')[0].toUpperCase(),version:record.version}
}
function mailList(route){
 const rows=route==='avisos'?noticeExamples:route==='notifications'?mailboxExamples:[];
 return [...rows,...mailBank.items.filter(r=>r.shared&&(r.item.type==='AVISO'?'avisos':'notifications')===route).map(mailCase)]
  .filter(x=>x.nit===ficha.id).map(x=>{
   const key=x.id+'-'+(x.version||1),stamp=db.mailRead?.[key];
   const event=x.state==='Leído'?x.read||x.sent:x.state==='Vencido'?x.expires:x.state==='Notificado'?x.sent:stamp||'';
   return {...x,key,event,state:x.state==='No leído'&&stamp?'Leído':x.state};
  }).sort((a,b)=>b.sent.localeCompare(a.sent))
}
const mailFind=(route,id)=>mailList(route).find(x=>x.id===id);
function mailOpen(id){
 const x=mailFind(page,id);
 if(x?.state==='No leído'){
  const now=mailClock();db.mailRead??={};
  db.mailRead[x.key]=now>x.sent?now:x.sent;save()
 }
}
function mailEnter(a){
 const [route,id,kind]=a.split('/');
 if(!['notifications','avisos'].includes(route)||route!==page||(!id&&!mailFile)||mailFilter.nit!==ficha.id)mailFilter={...mailBlank(),nit:ficha.id};
 mailFile=['notifications','avisos'].includes(route)&&/^[a-z0-9-]{1,44}$/.test(id||'')?id:'';
 mailReceipt=!!mailFile&&route==='notifications'&&kind==='constancia';
 mailZoom=100;
 return mailFile?route:a
}
function mailLocation(route){
 return route+(mailFile?'/'+mailFile+(mailReceipt?'/constancia':''):'')
}
async function refreshMail(){
 const seq=++mailFetch;
 try{
  const r=await cuenta.pedir('/api/buzon',{cache:'no-store'});
  if(!r.ok)throw Error();
  const data=await r.json();if(seq!==mailFetch)return;
  mailBank=data;
 }catch{
  if(seq!==mailFetch)return;
  mailBank={teacher:false,items:[],offline:true}
 }
 if(mailIds.includes(page)){
  if(mailFile)mailOpen(mailFile);
  if(page==='inbox'||(mailFile&&!el('bzPaper')))render();
  else{mailRefreshTools();if(!mailFile&&el('bzRows'))mailUpdate(mailFilter.index)}
 }else mailRefreshTools();
 if(dialog.open&&el('guideBank'))el('guideBank').innerHTML=bankButtons();
 if(dialog.open&&el('bzAdminList'))mailAdmin()
}
function mailRefreshTools(){
 const node=el('mailQuick');if(node)node.outerHTML=mailTools()
}
function mailTools(){
 return `<div class="bzQuick hidephone" id="mailQuick">${['notifications','avisos','messages'].map((a,i)=>{
  const n=mailList(a).filter(x=>x.state==='No leído').length,title=mailboxNav[i][1];
  return `<button type="button" class="headicon" data-action="bz:quick:${a}" aria-label="${title}${n?', '+n+' sin leer':''}" aria-expanded="false" title="${title}">${ic(['bell','bzDoc','inbox'][i],20)}${n?'<span>'+n+'</span>':''}</button>`
 }).join('')}</div>`
}
function mailDismiss(){
 el('mailDrop')?.remove();$$('#mailQuick [aria-expanded=true]').forEach(b=>b.setAttribute('aria-expanded','false'))
}
function mailQuick(route){
 const before=action.trigger.getAttribute('aria-expanded');mailDismiss();if(before==='true')return;
 dismissMenu();
 const list=mailList(route).filter(x=>x.state==='No leído');
 const title=route==='avisos'?'Avisos':route==='messages'?'Mensajes':'Notificaciones';
 action.trigger.setAttribute('aria-expanded','true');
 el('mailQuick').insertAdjacentHTML('beforeend',`<section id="mailDrop" class="bzDrop">
 <div class="bar"><strong>${title.toUpperCase()}</strong><span>${list.length} sin leer</span></div>
 ${list.slice(0,4).map(x=>`<button class="bzRecent" data-action="bz:open:${x.id}:${route}">${ic('bzWarn',19)}<span><b>${route==='avisos'?'Avisos':'Notificaciones'} – Impuestos Nacionales</b>${esc(x.subject)}<small>${mailDate(x.sent)}</small></span></button>`).join('')||'<p>No hay elementos sin leer.</p>'}
 <button class="bzMore" data-action="bz:all:${route}">${ic('archive',16)} Ver ${route==='notifications'?'todas las':'todos los'} ${title.toLowerCase()}</button></section>`);
}
document.addEventListener('click',e=>{if(!e.target.closest('#mailQuick'))mailDismiss()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')mailDismiss()});
function mailHome(){
 return `<div class="rncWelcome bzWelcome"><div class="rgMark">${illustration(db.night?'ovt-dd':'ovt','')}</div><strong>Oficina Virtual</strong><span>Tributaria</span><h1>BUZÓN TRIBUTARIO</h1></div>
 <div class="bar wrap bzTop"><h2>Seguimiento Buzón Tributario</h2>${mailBank.teacher?btn('bz:admin','Casos del buzón','guide','tiny soft'):''}</div>
 <div class="bzCards">${mailboxNav.map(([a,title,icon,desc])=>`<button class="bzTile" data-action="go:${a}"><span>${ic(icon,21)}</span><b>${title}</b><p>${desc}</p></button>`).join('')}</div>`
}
function mailHeading(){
 return `<div class="bzHeading"><button title="${mailFile?'Volver a la lista':'Inicio del buzón'}" aria-label="${mailFile?'Volver a la lista':'Inicio del buzón'}" data-action="go:${mailFile?page:'inbox'}">${ic(mailFile?'returnMail':'home',25)}</button>
 <div><h1>${names[page]}</h1><small>BUZÓN TRIBUTARIO</small></div>
 ${mailFile&&page==='notifications'&&mailFind(page,mailFile)?btn('bz:receipt',mailReceipt?'Ver acto PDF':'Ver constancia PDF','file','soft tiny'):''}</div>`
}
function mailPage(){
 if(page==='inbox')return mailHome();
 if(page==='devices')return '<section aria-label="Administración de Dispositivos" class="bzDevices"></section>';
 const noti=page==='notifications';
 if(mailFile)return mailHeading()+mailViewer();
 const lookup=`<div class="bzSearch"><input type="search" id="bzQuery" aria-label="Buscar en ${names[page]}" value="${esc(mailFilter.q)}" placeholder="${noti?'Buscar (estado, acto administrativo, fecha...)':'Buscar'}">${noti?'':ic('search',18)}</div>`;
 const filters=noti?`<div class="radioLine bzStatus" role="radiogroup" aria-label="Estado"><strong>Estado</strong>${mailStates.map(n=>`<label><input type="radio" name="bzState" value="${n}" ${mailFilter.status===n?'checked':''}> ${n}</label>`).join('')}</div>`:'';
 return mailHeading()+`<section class="${noti?'bzNoti':'bzNotices'}"><div class="bzWrap">${lookup}${filters}<div id="bzRows" aria-live="polite">${mailTable()}</div></div></section>`;
}
function mailRows(){
 const term=simplify(mailFilter.q);
 return mailList(page).filter(x=>(mailFilter.status==='Todos'||mailFilter.status===x.state)&&
  simplify([x.subject,x.source,x.number,x.state,x.form,x.period,x.type,...[x.act,x.sent,x.expires,x.event].flatMap(d=>[mailDate(d),mailDate(d,true)])].join(' ')).includes(term))
}
function mailBadge(x,show=false){
 const n=mailStates.indexOf(x.state);
 return `<span class="bzBadge s${n}">${show?ic(n===1?'inbox':'done',13):''}${x.state}</span>`
}
function mailTable(){
 const noti=page==='notifications',all=mailRows(),f=mailFilter,total=all.length,pages=Math.ceil(total/f.limit);
 f.index=Math.max(0,Math.min(pages-1,f.index));
 const start=f.index*f.limit,end=Math.min(total,start+f.limit);
 const headers=noti?['Nro.','Nro. Acto Administrativo','Acto Administrativo','Fecha Vencimiento','Fecha Acto Administrativo','Fecha Lectura / Notificación Actuado','Fecha Notificación','Estado','Detalle']:['Nº','Administración','Asunto',page==='messages'?'Fecha Envío Mensaje':'Fecha Envío Aviso','Estado','Acciones'];
 const rows=all.slice(start,end).map((x,i)=>{
  const title=esc(x.subject),info=`data-action="bz:info:${x.id}"`;
  const values=noti?[
   `<button class="bzNumber" ${info} title="Detalle de ${x.number}">${x.number}</button>`,title.toUpperCase(),
   ...[x.expires,x.act,x.event,x.sent].map(d=>mailDate(d,true)),mailBadge(x),
   tool('bz:open:'+x.id,'Abrir '+title+' · '+x.number,'bzDoc','bzAct')
  ]:[esc(x.source),title,mailDate(x.sent),mailBadge(x,true),
   `<div class="bzActions">${tool('bz:info:'+x.id,'Detalle de '+title,'eye','bzAct bzEye')}<button class="bzAct bzPdf" data-action="bz:open:${x.id}" title="Ver PDF de ${title}" aria-label="Ver PDF de ${title}">${ic('copy',20)}<b>PDF</b></button></div>`];
  return `<tr ${info}><td>${start+i+1}</td>${values.map((s,j)=>`<td data-label="${headers[j+1]}">${s}</td>`).join('')}</tr>`
 }).join('');
 const empty=`<tr><td class="bzEmpty" colspan="${headers.length}">No se encontraron resultados.</td></tr>`;
 const nav=(i,title,icon,off,rev=false)=>`<button class="bzAct ${rev?'flip':''}" aria-label="${title}" title="${title}" data-action="bz:page:${i}" ${off?'disabled':''}>${ic(icon,19)}</button>`;
 return `<div class="bzGrid"><table><thead><tr>${headers.map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead><tbody>${rows||empty}</tbody></table></div>${!total?'':`<div class="bzPager"><label>Ítems por página <select id="bzLimit">${opts({5:5,10:10,25:25,50:50},f.limit)}</select></label><span>${start+1} - ${end} de ${total}</span>${nav(0,'Primera página','bzEnd',!start,true)}${nav(f.index-1,'Página anterior','bzNext',!start,true)}${nav(f.index+1,'Página siguiente','bzNext',end>=total)}${nav(pages-1,'Última página','bzEnd',end>=total)}</div>`}`
}
function mailUpdate(index=0){
 mailFilter.index=index;el('bzRows').innerHTML=mailTable()
}
function mailInfo(x){
 const parts=x.type==='AVISO'?[['file','NIT',demoId],['building','Depto. Genera',x.source],['bzSend','Fecha Envío Mensaje',mailDate(x.sent)]]:
 [['file','Nro. Acto Administrativo',x.number],['building','Razón Social',business],['bzSend','Fecha Envío Notificación',mailDate(x.sent,true)],['eye','Fecha Lectura / Notificación',mailDate(x.event,true)],['calendar','Fecha Vencimiento',mailDate(x.expires,true)],['briefcase','Estado',x.state]];
 modal('Detalle',parts.map(([ico,name,value])=>`<div class="bzInfo">${ic(ico,24)}<div><b>${name}</b><span>${esc(value)}</span></div></div>`).join(''),btn('close','Cerrar','cross','soft')+btn('bz:open:'+x.id,'Ver PDF','file'));
 dialog.classList.add('bzDetails')
}

function mailPDFName(x){
 return (mailReceipt?'Constancia':x.type==='AVISO'?'Aviso':x.type)+'_'+x.number+'_'+demoId
}
function mailViewer(){
 const x=mailFind(page,mailFile);
 if(!x)return mailBank.loading?'<p>Cargando documento…</p>':note('El documento no está disponible en el buzón de '+esc(business)+'. '+shortcut('go:'+page,'Volver a la lista'));
 const sheets=mailPaper.layout(x,mailReceipt);
 return `<section class="bzViewer">
  <div class="bzToolbar"><span class="bzFilename">${ic('file',17)}${mailPDFName(x)}.pdf</span>
  <div class="bzZoom"><span id="bzPage">1</span> / ${sheets.length}
  ${tool('bz:minus','Reducir','bzMinus','bzAct')}<output id="bzZoomText">${mailZoom}%</output>${tool('bz:plus','Ampliar','add','bzAct')}${tool('bz:fit','Ajustar página','bzFit','bzAct')}</div>
  <div>${tool('bz:download','Descargar PDF','download','bzAct')}${tool('bz:print','Imprimir','print','bzAct')}</div></div>
  <div class="bzCanvas" id="bzPaper" style="--zoom:${mailZoom/100}" tabindex="0" aria-label="Documento de práctica">${mailPaper.svg(sheets)}</div>
  </section>${x.prompt&&!mailReceipt?`<details class="bzQuestion"><summary>Pregunta de práctica</summary><p>${esc(x.prompt)}</p></details>`:''}`
}
function mailAction(action,id,route){
 if(['admin','new','edit','save','duplicate','preview','undo','refresh','publish','model','visit','readagain','confirmread'].includes(action))return mailTeacherAction(action,id,route);
 const x=mailFind(page,id||mailFile);
 switch(action){
  case 'quick':return mailQuick(id);
  case 'all':mailFilter=mailBlank();return go(id);
  case 'info':if(x)mailInfo(x);break;
  case 'page':mailUpdate(+id);break;
  case 'open':if(mailFind(route||page,id))go((route||page)+'/'+id);break;
  case 'receipt':if(x)go(page+'/'+x.id+(mailReceipt?'':'/constancia'));break;
  case 'download':if(x)mailPaper.save(mailPaper.layout(x,mailReceipt),mailPDFName(x));break;
  case 'print':if(x)window.print();break;
  case 'minus':case 'plus':case 'fit':{
   const paper=el('bzPaper');
   mailZoom=action==='fit'?Math.max(35,Math.floor(100*(paper.clientHeight-18)/Math.min(794,paper.clientWidth-24)*595/842)):Math.min(250,Math.max(35,mailZoom+(action==='plus'?15:-15)));
   paper.style.setProperty('--zoom',mailZoom/100);el('bzZoomText').textContent=mailZoom+'%';break
  }
 }
}
document.addEventListener('scroll',e=>{
 if(e.target.id!=='bzPaper')return;
 const pages=$$('#bzPaper .bzSheet'),mid=e.target.getBoundingClientRect().top+e.target.clientHeight/2;
 el('bzPage').textContent=String(Math.max(1,pages.filter(p=>p.getBoundingClientRect().top<=mid).length))
},true);
document.addEventListener('input',e=>{
 if(e.target.id==='bzQuery'){mailFilter.q=e.target.value;mailUpdate()}
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.name==='bzState'){mailFilter.status=t.value;mailUpdate()}
 if(t.id==='bzLimit'){mailFilter.limit=+t.value;mailUpdate()}
});
