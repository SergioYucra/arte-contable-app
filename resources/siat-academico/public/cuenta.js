'use strict';
// El portal y el servidor deciden la identidad. La vista se vincula al acceso que la abrió.
// No se copian avances del almacenamiento viejo de un navegador compartido.
const cuenta=(()=>{
 const inicial=JSON.parse(document.getElementById('estado-inicial').textContent);
 document.getElementById('estado-inicial').remove();
 const state=inicial.state;
 let revision=inicial.version,cambios=0,listos=0,enCurso=null,espera,retardo,termino=false,conflicto=false;
 const indicador=()=>document.getElementById('estado-guardado');
 function indicar(texto,estilo=''){
  const t=indicador();if(!t)return;
  clearTimeout(retardo);t.hidden=false;t.className=estilo;t.textContent=texto;
  if(estilo==='ok')retardo=setTimeout(()=>{t.hidden=true},2400);
 }
 function terminar(motivo){
  termino=true;clearTimeout(espera);document.title='SIAT Académico';
  document.body.innerHTML='<main class="fin"><section><h1>SIAT Académico</h1><p></p><p>Para continuar, vuelve a entrar desde tu biblioteca.</p></section></main>';
  document.querySelector('.fin p').textContent=motivo;
  // [Parche de la app] Enlace para volver. Ver PARCHES.md.
  if(inicial.volver){const a=document.createElement('a');a.className='btn';a.href=inicial.volver;a.textContent='Volver a El Arte de la Contabilidad';document.querySelector('.fin section').append(a)}
 }
 async function pedir(url,opciones={}){
  if(termino)throw Error('La sesión terminó.');
  // [Parche de la app] Dirección dentro de la app, token CSRF de Laravel y respuestas en JSON;
  // 419 es la sesión vencida de Laravel. Ver PARCHES.md.
  const r=await fetch((inicial.base||'')+url,{...opciones,credentials:'same-origin',redirect:'error',cache:'no-store',
   headers:{Accept:'application/json',...opciones.headers,'X-SIAT-Vista':inicial.vista,'X-CSRF-TOKEN':inicial.csrf||''}});
  if(r.status===401||r.status===419){terminar('La sesión terminó, la suscripción cambió o se abrió otra cuenta.');throw Error('Vuelve a ingresar.')}
  return r
 }
 function guardar(id,perfil){
  if(termino||conflicto)return;
  state.active=id;state.profiles[id]=perfil;cambios++;
  clearTimeout(espera);espera=setTimeout(enviar,450);indicar('Guardando…')
 }
 async function enviar(){
  clearTimeout(espera);
  if(termino||conflicto)return false;
  if(enCurso)return enCurso;
  if(listos===cambios)return true;
  const marca=cambios;
  enCurso=(async()=>{
   try{
    const body=JSON.stringify({version:revision,state});
    const r=await pedir('/api/avance',{method:'PUT',headers:{'Content-Type':'application/json'},body,keepalive:new Blob([body]).size<55000});
    const data=await r.json();
    if(r.status===409){conflicto=true;indicar('Otra pestaña guardó cambios. Recarga para ver la última versión. Tus cambios locales siguen sin guardar.','error');return false}
    if(!r.ok)throw Error(data.error||'No se pudo guardar.');
    revision=data.version;listos=marca;
    if(listos===cambios)indicar('✓ Guardado en mi cuenta','ok');
    else espera=setTimeout(enviar,80);
    return true
   }catch(error){
    if(!termino)indicar((error instanceof TypeError?'No se pudo conectar.':error.message)+' Pulsa para reintentar.','error');
    return false
   }finally{enCurso=null}
  })();return enCurso
 }
 async function salir(){
  if(termino)return;
  while(cambios!==listos&&!conflicto){
   if(!await enviar())break;
  }
  if(listos!==cambios&&!window.confirm('Al salir se perderán cambios sin guardar. ¿Deseas cerrar la sesión de práctica?'))return;
  try{
   const r=await pedir('/api/salir',{method:'POST'});
   if(!r.ok)throw Error();
   terminar('Se cerró la sesión del simulador. En un equipo compartido, cierra también la sesión de la biblioteca.')
  }catch{if(!termino)indicar('No se pudo cerrar la sesión. Vuelve a intentarlo.','error')}
 }
 const bloqueo=document.getElementById('verifica-cuenta'),reintento=document.getElementById('verifica-reintento');
 const titulo=document.getElementById('titulo-verificacion');
 let verificacion=0;
 bloqueo?.addEventListener?.('cancel',e=>e.preventDefault());
 reintento?.addEventListener?.('click',()=>revisar(true));
 function tapar(){
  if(termino)return;
  verificacion++;reintento.hidden=true;titulo.textContent='Verificando tu cuenta…';
  if(!bloqueo.open)bloqueo.showModal();
 }
 async function revisar(alVolver=false){
  if(termino)return;
  if(alVolver)tapar();
  const turno=++verificacion;
  try{
   const r=await pedir('/api/sesion',{signal:AbortSignal.timeout(10000)});
   if(!r.ok)throw Error();
   const datos=await r.json();
   if(termino||turno!==verificacion)return;
   if(inicial.docente!==datos.teacher)return terminar('Cambiaron los permisos de la cuenta.');
   if(!document.hidden&&bloqueo.open)bloqueo.close()
  }catch{
   if(termino||turno!==verificacion)return;
   tapar();titulo.textContent='No se pudo comprobar tu acceso. Revisa la conexión.';reintento.hidden=false
  }
 }
 indicador()?.addEventListener?.('click',()=>{if(!conflicto)enviar()});
 window.addEventListener('beforeunload',e=>{
  if(!termino&&cambios!==listos){enviar();e.preventDefault();e.returnValue=true}
 });
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){tapar();enviar()}else revisar(true)});
 if(typeof setInterval==='function')setInterval(()=>{if(!document.hidden)revisar()},60000);
 return {state,guardar,enviar,pedir,salir,docente:inicial.docente}
})();
