'use strict';
let bank={teacher:cuenta.docente,items:[],loading:true},editing=null,busy=false;
let listaBanco='propios',paginaBanco=1,buscarBanco='',consultaBanco=0;
function bankButtons(){
 return btn('lab:bank','Banco de ejercicios','guide','soft tiny')+btn('lab:new','Crear ejercicio','add','tiny')+
  (mailBank.teacher?btn('bz:admin','Casos del buzón','inbox','soft tiny'):'')
}
async function refreshBank(lista=listaBanco,pagina=paginaBanco,texto=buscarBanco){
 const peticion=++consultaBanco;
 listaBanco=lista;paginaBanco=pagina;buscarBanco=texto.trim().slice(0,80);
 bank={teacher:cuenta.docente,items:[],loading:true};
 const visible=()=>dialog.open&&el('bankIndex');
 if(visible())showBank();
 try{
  const params=new URLSearchParams({lista,pagina:String(pagina),buscar:buscarBanco});
  const response=await cuenta.pedir('/api/ejercicios?'+params);
  if(!response.ok)throw Error();
  const data=await response.json();if(peticion!==consultaBanco)return;
  bank=data;paginaBanco=bank.pagina
 }catch{if(peticion!==consultaBanco)return;bank={items:[],teacher:cuenta.docente,offline:true}}
 if(dialog.open&&el('guideBank'))el('guideBank').innerHTML=bankButtons();
 if(visible())showBank()
}
function bankRecord(x){
 const a=x.exercise,p=fichas[Number(a.nit)-1],active=m.practice.uid===x.id+'v'+x.version;
 const editar=x.own&&(!x.shared||bank.teacher);
 return `<article class="bkRow"><div><strong>${esc(a.title)}</strong><small>${esc(p.name)} · ${monthText(a.month)} · ${counted(a.count,'factura')}</small>
 <small>${x.shared?'Publicado por el docente':'Privado · Solo tú'} · Versión ${x.version}</small></div><div class="row wrap">
 ${editar?btn('lab:edit:'+x.id,'Editar','edit','tiny soft')+tool('lab:delete:'+x.id,'Eliminar del banco','trash','ghost dangerText'):''}
 ${btn('lab:copy:'+x.id,'Duplicar','copy','tiny soft')}
 ${btn('lab:use:'+x.id,active?'Continuar':'Abrir','guide','tiny')}</div></article>`
}
function showBank(){
 const old=Object.values(db.history||{}).filter(p=>p.practice.exercise.month===k&&!['base','rcv-sin-ventasv1'].includes(p.practice.uid));
 const propio=listaBanco==='propios';
 const tab=(lista,t)=>btn('lab:tab:'+lista,t,'','tiny soft','aria-pressed="'+(listaBanco===lista)+'"');
 const body=`<div id="bankIndex"><div class="gdTitle"><div><h3>${business}</h3><small>${monthText(k)} · Mi práctica</small></div>${btn('lab:blank','Ejercicio inicial','reset','tiny soft')}</div>
 <article class="bkRow"><div><strong>${esc(m.practice.exercise.title)}</strong><small>En curso · ${counted(m.buy.length,'compra')} y ${counted(m.sell.length,'venta')}</small></div>${btn('guide','Continuar','guide','tiny')}</article>
 ${m.practice.uid!=='rcv-sin-ventasv1'?`<article class="bkRow"><div><strong>Noviembre · Compras sin ventas</strong><small>${business} · 4 compras · Bs 742,00 · F. 200 y F. 400</small></div>${btn('lab:reference','Abrir','guide','tiny')}</article>`:''}
 ${old.length?`<details><summary>Avances archivados del período (${old.length})</summary>${old.map((p,i)=>`<article class="bkRow"><div><strong>${esc(p.practice.exercise.title)}</strong><small>Avance anterior · Versión ${p.practice.version}</small></div><div class="row wrap">${btn('lab:restore:'+i,'Retomar','clock','tiny soft')+tool('lab:prune:'+i,'Quitar este avance','trash','ghost dangerText')}</div></article>`).join('')}</details>`:''}
 ${bank.teacher?'<details class="bkImport"><summary>Importar ejercicios de la versión 6</summary><p>Selecciona tu archivo JSON del banco. Podrás revisar un ejercicio en el editor antes de guardarlo. Usa solo datos ficticios.</p><input type="file" id="bancoAnterior" accept=".json,application/json"><div id="paraRevisar" aria-live="polite"></div></details>':''}
 <div class="bkTabs">${tab('propios','Mis ejercicios')}${tab('docente','Del docente')}<input type="search" aria-label="Buscar por título" placeholder="Buscar por título" id="bkQuery" maxlength="80" value="${esc(buscarBanco)}">${tool('lab:search','Buscar','search')}${tool('lab:refresh','Actualizar lista','reset')}</div>
 <p class="bkPrivate">${propio?(bank.teacher?'Tus borradores son privados. Solo se comparten los ejercicios que publiques.':'Solo tú puedes ver y modificar tus ejercicios.'): 'Cada estudiante resuelve su propia copia. Puedes duplicarla en Mis ejercicios.'}</p>
 ${bank.offline?note('No se pudo consultar el banco. Usa Actualizar lista para reintentar.','warn'):bank.loading?'<p>Consultando ejercicios…</p>':(bank.items.length?bank.items.map(bankRecord).join(''):'<p class="bkEmpty">'+(buscarBanco?'No se encontraron ejercicios con ese título.':propio?'Crea tu primer ejercicio o adapta el que estás resolviendo.':'Todavía no hay ejercicios publicados.')+'</p>')+`<div class="bkPager"><small>${bank.total} resultados · Cupo personal ${bank.propios} de ${bank.limite}</small>${btn('lab:back','Anterior','','tiny soft',bank.pagina<2?'disabled':'')}${bank.pagina} / ${bank.paginas}${btn('lab:forward','Siguiente','','tiny soft',bank.pagina>=bank.paginas?'disabled':'')}</div>`}
 </div>`;
 modal('Banco de ejercicios',body,btn('guide','Volver a la guía','','soft')+btn('lab:adapt','Adaptar ejercicio actual','copy','soft')+btn('lab:new','Crear ejercicio','add'),true);
 dialog._older=old
}
async function buscarDetalle(accion,id){
 const origen=el('bankIndex');if(!origen)return;
 try{
  const r=await cuenta.pedir('/api/ejercicios/'+id);const item=await r.json();
  if(!r.ok)throw Error(item.error||'El ejercicio ya no está disponible.');
  if(el('bankIndex')!==origen||!dialog.open)return;
  if(accion==='use')return openTemplate(item);
  if(accion==='copy'||item.own)return editor(item,accion==='copy')
 }catch(e){if(el('bankIndex')===origen)fail(e.message)}
}
async function eliminarPlantilla(x){
 if(!x?.own||busy)return;
 busy=true;
 try{
  const res=await cuenta.pedir('/api/ejercicios/'+x.id,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:x.version})});
  if(!res.ok)throw Error((await res.json()).error||'No se pudo eliminar el ejercicio.');
  showBank();await refreshBank();toast('Se eliminó la plantilla de tu banco.')
 }catch(e){fail(e.message)}finally{busy=false}
}
function opcionesBanco(a,id,item){
 switch(a){
  case 'importar':{
   const ex=el('paraRevisar')?.plantillas?.[Number(id)];
   if(cuenta.docente&&ex)return editor({own:true,exercise:ex},false,true);
   return
  }
  case 'tab':return refreshBank(id,1,'');
  case 'search':return refreshBank(listaBanco,1,el('bkQuery').value);
  case 'back':return refreshBank(listaBanco,Math.max(paginaBanco-1,1));
  case 'forward':return refreshBank(listaBanco,Math.min(paginaBanco+1,bank.paginas));
  case 'delete':if(item?.own)return modal('Eliminar del banco','<p>Se eliminará la plantilla «'+esc(item.exercise.title)+'».'+(item.shared?' Dejará de aparecer en Del docente.':'')+' Los avances abiertos o archivados se conservan por separado.</p>',btn('lab:bank','Cancelar','','soft')+btn('lab:confirmDelete:'+id,'Eliminar plantilla','trash','danger'));return;
  case 'confirmDelete':return eliminarPlantilla(item);
  case 'prune':{
   const x=dialog._older?.[+id];if(!x)return;
   return modal('Quitar avance archivado','<p>Se eliminará de tu cuenta la copia archivada de «'+esc(x.practice.exercise.title)+'». La plantilla y tu ejercicio actual se conservan.</p>',btn('lab:bank','Cancelar','','soft')+btn('lab:pruneYes:'+id,'Quitar avance','trash','danger'))
  }
  case 'pruneYes':{
   const x=dialog._older?.[+id];if(!x)return;
   const key=Object.keys(db.history||{}).find(s=>db.history[s]===x);
   if(key){delete db.history[key];save()}return showBank()
  }
 }
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='bkQuery'){e.preventDefault();opcionesBanco('search')}});

// La selección se procesa localmente. Solo el guardado posterior envía una plantilla, como borrador.
function prepararImportacion(datos){
 if(!cuenta.docente||datos?.teacher!==true||!Array.isArray(datos.items)||datos.items.length>200)throw Error();
 const limpios=datos.items.map(r=>{
  const ex=r?.exercise;
  if(!ex||!['1','2','3','4','5'].includes(ex.nit)||!['10','11','12'].includes(ex.month)||
    typeof ex.title!=='string'||typeof ex.summary!=='string'||!Number.isSafeInteger(ex.prior)||
    !Array.isArray(ex.rows)||ex.rows.length>150)throw Error();
  const rows=ex.rows.map(row=>{
    if(!['sell','buy'].includes(row?.side)||!Number.isSafeInteger(row.amount)||!Number.isSafeInteger(row.base)||
       !Number.isSafeInteger(row.day)||!['doc','num','name','desc'].every(k=>typeof row[k]==='string'))throw Error();
    const {side,day,doc,num,name,desc,amount,base}=row;
    return {side,day,doc,num,name,desc,amount,base}
  });
  const {title,summary,nit,month,prior}=ex;return {title,summary,nit,month,prior,rows}
 });
 return limpios
}
document.addEventListener('change',async e=>{
 if(!cuenta.docente||e.target.id!=='bancoAnterior')return;
 const destino=el('paraRevisar'),file=e.target.files[0];if(!file||!destino)return;
 destino.textContent='';destino.plantillas=null;
 try{
  if(file.size>4*1024*1024)throw Error();
  const list=prepararImportacion(JSON.parse(await file.text()));
  if(e.target.files[0]!==file)return;
  destino.plantillas=list;
  destino.innerHTML=list.map((x,i)=>`<article class="bkRow"><strong>${esc(x.title)}</strong>${btn('lab:importar:'+i,'Revisar','file','tiny soft')}</article>`).join('')||'El banco está vacío.'
 }catch{destino.textContent='Revisa que sea el JSON de ejercicios de tu cuenta docente de la versión 6, de hasta 4 MiB.'}
});
