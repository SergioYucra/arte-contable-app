'use strict';
let mailEditing=null,mailBusy=false;
const mailPerson=id=>fichas.find(f=>f.id===id);
const mailModels=[...mailboxExamples,...noticeExamples].filter((x,i,all)=>all.findIndex(y=>(x.topic||x.type)===(y.topic||y.type))===i);
function mailAdmin(){
 if(!mailBank.teacher){
  return modal('Casos del buzón',note('No se pudo acceder al banco de casos con esta cuenta. Revisa tu conexión.','warn'))
 }
 const rows=mailBank.items.map(r=>{
  const x=r.item,p=mailPerson(x.nit);
  return `<article class="bkRow"><div><strong>${esc(x.subject)}</strong>
  <small>${p.name} · ${x.type==='AVISO'?'Aviso':x.type} · ${mailDate(x.sent)}</small>
  <small>${r.shared?'Visible en el buzón':'Borrador'} · Versión ${r.version}</small></div><div class="row wrap">
  ${r.shared?btn('bz:visit:'+r.id,'Ver en buzón','eye','soft tiny'):''}
  ${btn('bz:edit:'+r.id,'Editar','edit','soft tiny')}${btn('bz:duplicate:'+r.id,'Duplicar','copy','soft tiny')}
  ${btn('bz:publish:'+r.id,r.shared?'Retirar del buzón':'Publicar en buzón',r.shared?'archive':'done','tiny')}</div></article>`;
 }).join('');
 const options=mailModels.map(x=>option(x.id,(x.type==='AVISO'?'Aviso · ':x.type+' · ')+x.subject,'')).join('');
 const body=`<div id="bzAdminList">
  <div class="bzCreate"><h3>Crear un caso</h3><p>Elige una plantilla o empieza en blanco. El documento se genera con los datos del NIT que asignes.</p>
  <div class="row"> <select id="bzModel" aria-label="Plantilla de ejemplo">${options}</select>${btn('bz:model','Usar plantilla','copy','soft tiny')}</div></div>
  <div class="gdTitle bkTitle"><div><h3>Mis casos</h3><small>Los borradores son privados. Cada caso publicado aparece únicamente en el NIT elegido.</small></div>${tool('bz:refresh','Actualizar lista','reset')}</div>
  ${rows||'<p class="bzHint">Aún no creaste casos propios. Los ejemplos del simulador se mantienen disponibles.</p>'}
 </div>`;
 modal('Casos del buzón',body,btn('bz:readagain','Reiniciar lecturas','reset','soft')+btn('bz:new:AVISO','Nuevo aviso','add')+btn('bz:new:VC','Nueva notificación','add'),true);
 dialog.classList.add('bzAdmin')
}
function mailEditor(record){
 if(!mailBank.teacher)return;
 mailEditing=record;
 const x=record.item,notice=x.type==='AVISO',p=mailPerson(x.nit),a=x.annex;
 const nitOptions=Object.fromEntries(fichas.map(f=>[f.id,f.nit+' · '+f.name]));
 const title=record.id?'Editar caso':notice?'Nuevo aviso electrónico':'Nueva notificación electrónica';
 const types=Object.fromEntries(Object.entries(mailTypes).filter(([k])=>k!=='AVISO').map(([k,v])=>[k,k+' · '+v]));
 const states=notice?['No leído','Leído']:mailStates.slice(1);
 const body=`<form id="bzForm">
 <p class="bzHelp">Usa solo datos de práctica. Las fechas y estados son parte del caso. El buzón reúne todos los periodos del contribuyente.</p>
 <div class="bzTwo">${dropdown('bzNit','Contribuyente',nitOptions,x.nit)}
 ${notice?field('bzSubject','Asunto',x.subject,'text','required maxlength="130"'):dropdown('bzType','Acto administrativo',types,x.type)}
 ${field('bzSource','Administración',x.source||p.fiscal,'text','required maxlength="78"')}
 ${dropdown('bzStatus','Estado inicial',Object.fromEntries(states.map(s=>[s,s])),x.state)}</div>
 <div class="bzThree">${notice?'':field('bzAct','Fecha del acto',x.act,'datetime-local','required')}
 ${field('bzSent','Fecha de envío',x.sent,'datetime-local','required')}
 ${notice?'':field('bzExpires','Vencimiento',x.expires,'datetime-local',x.state==='Vencido'?'required':'')}
 ${field('bzPeriod','Periodo fiscal',x.period,'text','maxlength="34" placeholder="Agosto 2026"')}
 ${field('bzFormName','Formulario o registro',x.form,'text','maxlength="24" placeholder="200 · IVA"')}
 ${field('bzAmount','Importe de referencia (Bs)',x.amount==null?'':money(x.amount),'text','inputmode="decimal" placeholder="Opcional"')}</div>
 <label class="control">${notice?'Mensaje':'Antecedentes y observaciones'}<textarea id="bzText" required maxlength="1600" rows="4">${esc(x.text)}</textarea></label>
 <label class="control">${notice?'Indicación adicional':'Decisión o actuación'}<textarea id="bzDecision" maxlength="850" rows="3">${esc(x.decision)}</textarea></label>
 <details class="bzAnnex" ${a?'open':''}><summary>Cuadro de detalle opcional</summary>
 ${field('bzHead','Título del cuadro',a?.title||'','text','maxlength="58" placeholder="Detalle por periodo"')}
 <label class="control">Copia las celdas de Excel con sus encabezados o separa las columnas con |<textarea rows="4" id="bzGrid" placeholder="Periodo | Formulario | Saldo (Bs)&#10;08/2026 | 400 | 150,00" maxlength="1200">${esc(a?[a.head,...a.rows].map(r=>r.join('\t')).join('\n'):'')}</textarea></label>
 <small>De 2 a 4 columnas y hasta 9 filas de datos. Máximo 18 caracteres por celda.</small></details>
 ${field('bzPrompt','Pregunta para el estudiante (fuera del PDF)',x.prompt,'text','maxlength="220" placeholder="Opcional"')}
 </form>`;
 modal(title,body,btn('bz:admin','Cancelar','','soft')+btn('bz:preview','Vista previa','eye','soft')+btn('bz:save:draft','Guardar borrador','file','soft')+btn('bz:save:shared',record.shared?'Actualizar en buzón':'Publicar en buzón','done'),true);
 dialog.classList.add('bzAdmin')
}
function blankMail(type){
 const stamp=mailClock();
 return {version:0,shared:false,item:{type,nit:ficha.id,state:'No leído',source:ficha.fiscal,subject:'',act:type==='AVISO'?'':stamp,sent:stamp,expires:'',period:'',form:'',amount:null,text:'',decision:'',prompt:''}}
}
function mailAnnex(raw,title){
 if(!raw.trim())return;
 const [head,...rows]=raw.replace(/\r/g,'').split('\n').filter(l=>l.trim()).map(l=>l.split(/[\t|]/).map(v=>v.trim()));
 if(!head||head.length<2||head.length>4||head.some(v=>!v)||rows.length<1||rows.length>9||rows.some(r=>r.length!==head.length))throw Error('Revisa el cuadro. Incluye encabezados, de 2 a 4 columnas y entre 1 y 9 filas de datos con el mismo número de columnas.');
 if([head,...rows].some(row=>row.some(v=>v.length>18)))throw Error('Acorta las celdas del cuadro a 18 caracteres o menos.');
 return {title:title||'Detalle por periodo',head,rows}
}
function mailReadForm(){
 const form=el('bzForm');
 if(!form.reportValidity())return;
 const val=id=>el('bz'+id)?.value.trim()||'';
 const type=val('Type')||'AVISO',act=val('Act'),sent=val('Sent'),expires=val('Expires'),amount=val('Amount')?parseAmount(val('Amount')):null;
 if(act>sent||expires&&expires<sent)throw Error('El envío debe ser posterior o igual al acto y anterior o igual al vencimiento.');
 if(amount!=null&&!Number.isFinite(amount))throw Error('Revisa el importe. Por ejemplo, 1.250,50.');
 const item={type,nit:val('Nit'),subject:type==='AVISO'?val('Subject'):mailTypes[type],source:val('Source'),state:val('Status'),act,sent,expires,period:val('Period'),form:val('FormName'),amount,text:val('Text'),decision:val('Decision'),prompt:val('Prompt'),annex:mailAnnex(val('Grid'),val('Head'))};
 if(!item.subject||!item.source||!item.text)throw Error('Completa el asunto, la administración y el contenido.');
 if(/[^\x20-\x7e\u00a0-\u00ff\n\r“”‘’‐‑–—−…]/u.test(Object.values(item).filter(v=>typeof v==='string').join('')+JSON.stringify(item.annex||{})))throw Error('Para generar el PDF utiliza caracteres latinos y signos de puntuación habituales.');
 return {...mailEditing,item}
}
async function mailStore(record){
 if(mailBusy||!mailBank.teacher)return;
 mailBusy=true;
 const container=dialog.querySelector('.modalbox');
 container.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{
  const r=await cuenta.pedir('/api/buzon',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record)});
  const data=await r.json();
  if(!r.ok)throw Error(data.error||'No se pudo guardar el caso.');
  mailBank.items=[data,...mailBank.items.filter(x=>x.id!==data.id)];
  if(mailIds.includes(page))render();else mailRefreshTools();
  if(dialog.open&&container.isConnected)mailAdmin();
  toast((data.shared?'Publicado en el buzón de ':'Borrador guardado para ')+mailPerson(data.item.nit).name)
 }catch(error){if(container.isConnected)fail(error instanceof TypeError?'No se pudo guardar. Revisa la conexión e inténtalo otra vez.':error.message)}
 finally{mailBusy=false;container.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
function mailTeacherAction(cmd,id){
 if(!mailBank.teacher||mailBusy)return;
 const record=mailBank.items.find(r=>r.id===id);
 switch(cmd){
  case 'admin':return mailAdmin();
  case 'refresh':return refreshMail();
  case 'readagain':return modal('Reiniciar lecturas',note('Los documentos de '+esc(business)+' recuperarán su estado inicial en tu cuenta. Los demás NIT, los casos y las declaraciones se conservarán.'),btn('bz:admin','Cancelar','','soft')+btn('bz:confirmread','Reiniciar lecturas','reset'));
  case 'confirmread':db.mailRead={};save();if(mailIds.includes(page))go(page);else mailRefreshTools();mailAdmin();return toast('Lecturas restablecidas para '+business);

  case 'new':return mailEditor(blankMail(id));
  case 'model':{
   const model=mailModels.find(m=>m.id===el('bzModel').value);
   const item={...model,nit:ficha.id,state:'No leído',source:model.type==='AVISO'&&!model.source.startsWith('GERENCIA DISTRITAL')?model.source:ficha.fiscal};
   return mailEditor({version:0,shared:false,item})
  }
  case 'edit':return mailEditor(record);
  case 'duplicate':return mailEditor({version:0,shared:false,item:record.item});
  case 'publish':return mailStore({...record,shared:!record.shared});
  case 'visit':{
   switchProfile(record.item.nit);mailFilter=mailBlank();
   return go(record.item.type==='AVISO'?'avisos':'notifications')
  }
  case 'undo':return mailEditor(mailEditing);
  case 'save':case 'preview':{
   try{
    const draft=mailReadForm();if(!draft)return;
    if(cmd==='save')return mailStore({...draft,shared:id==='shared'});
    mailEditing=draft;
    const x={...draft.item,number:draft.id?mailCase(draft).number:'SIM-BORRADOR'};
    modal('Vista previa del documento',`<div class="bzProof">${mailPaper.svg(mailPaper.layout(x))}</div>`,btn('bz:undo','Volver a editar','edit'),true);
    dialog.classList.add('bzAdmin')
   }catch(e){fail(e.message)}
  }
 }
}
document.addEventListener('change',e=>{
 if(e.target.id==='bzStatus'&&el('bzExpires'))el('bzExpires').required=e.target.value==='Vencido';
 if(e.target.id==='bzNit'&&fichas.some(p=>p.fiscal===el('bzSource').value))el('bzSource').value=mailPerson(e.target.value).fiscal
});
