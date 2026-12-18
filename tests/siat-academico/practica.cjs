
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert');
let elements={},get=id=>elements[id]??={remove(){},innerHTML:'',classList:{add(){},toggle(){}},showModal(){this.open=true},close(){this.open=false},querySelector(){return {}}};
const doc={body:get('body'),documentElement:get('html'),addEventListener(){},getElementById:get,querySelector(){return null},querySelectorAll(){return []}};
const storage=new Map();const ctx={Uint8Array,structuredClone,document:doc,localStorage:{getItem(k){return storage.get(k)||null},setItem(k,v){storage.set(k,v)}},location:{hash:''},history:{pushState(){},replaceState(){}},window:{addEventListener(){},scrollTo(){}},console,assert,clearTimeout(){},setTimeout(){}};
let code=['cuenta.js','banco.js','icons.js','motor.js','xlsx.js','casos.js','rnc.js','guia.js','buzon-casos.js','buzon-pdf.js','buzon.js','buzon-docente.js','factura-pdf.js','facturacion.js','tributos.js','tributos-pdf.js','app.js'].map(f=>fs.readFileSync('public/'+f,'utf-8')).join('\n');
get('estado-inicial').textContent=JSON.stringify({vista:'local',docente:false,version:0,state:{active:'1',profiles:{}}});
vm.runInNewContext(code+`
 for (const pid of Object.keys(names)){
  if(pid==='f200'||pid==='f400')continue;
  go(pid,false);
  assert(el('app').innerHTML.length>300,pid);
  assert(!el('app').innerHTML.includes(String.fromCharCode(36)+'{'),'Plantilla incompleta '+pid);
  for (const ref of el('app').innerHTML.matchAll(/data-action="go:([^"]+)"/g))assert(Object.hasOwn(names,ref[1]),pid+' '+ref[1]);
  assert(!el('app').innerHTML.includes('undefined'),'Campo sin valor '+pid);
  if(el('app').innerHTML.includes('undefined'))console.log('Undefined:',pid,el('app').innerHTML.match(/.{0,20}undefined.{0,30}/)?.[0]);
  looked=true;render()
 }
 assert.strictEqual(modules.length,11);
 go('registered');assert(!el('app').innerHTML.includes('CONFIRMACIÓN DE COMPRAS'));
 looked=true;render();assert(el('app').innerHTML.includes('CONFIRMACIÓN DE COMPRAS'));
 action('recordTab','1');assert(el('app').innerHTML.includes('Pulsa Buscar'));query={};render();assert(visibleRows().length===5);
 for(const r of visibleRows()){r.type=r.num==='328'?'B':'A';marked.add(r.id)}
 confirmBuys();action('commitBuys');
 assert(totals(m).remaining===0);assert(totals(m).eligible===1447000);
 go('consolidate');verified=true;render();action('closeMonth');action('commitMonth');
 assert(m.closed);go('pending');action('remind');assert(el('app').innerHTML.includes('Declarar'));
 for(const f of [200,400]){
  go('f'+f);assert(page==='f'+f);preview(f);submitDD(f);fileDD(f);assert(m.forms[f].filed);
  console.log('Formulario',f,bs(m.forms[f].filed.values[996]));
  showDebt('11',f);action('paid','11',f);certificate('11',f)
 }
 go('extract');assert(el('app').innerHTML.includes('SIM-1-2026-11-200'));assert(el('app').innerHTML.includes('SIM-1-2026-11-400'));
 changePeriod('12');assert(!m.closed);go('home');
 console.log('OK',Object.keys(names).length,'vistas',subapps.length,'aplicaciones',db.favs);
`,ctx)

vm.runInNewContext(`
 for(const profile of fichas){
   switchProfile(profile.id);
   assert.strictEqual(business,profile.name);
   assert.strictEqual(demoId,profile.nit);
   for(const route of rncIds){
    go(route,false);
    const out=el('app').innerHTML;
    assert(!out.includes('Editar saldo'));assert(!out.includes('undefined'));assert(!out.includes('Comercial Andina'));
    if(route==='rncInfo'){
      assert(out.includes(profile.main));
      assert(out.includes('>200<') && out.includes('>400<'));
      assert.equal(out.includes('>610<'),profile.id==='5');
      assert.equal(out.includes('>500<'),profile.id!=='5');
      assert.equal(out.includes('F-110'),profile.id==='5');
    }
   }
   for(const n of ['10','11','12']){
     changePeriod(n);guide();
     assert(dialog.innerHTML.includes(profile.nit));
     assert(dialog.innerHTML.includes(months[n]));close();
     if(n==='10')assert.equal(pendingFor(m,k).length,0);
     if(n==='11')assert.equal(pendingFor(m,k).length,profile.id==='1'?0:2);
     if(n==='12'){
       assert.equal(pendingFor(m,k).length,3);
       assert.equal(pendingFor(m,k)[2],profile.id==='5'?610:500);
       go('pending');assert(el('app').innerHTML.includes(profile.id==='5'?'Anexo 110':'IUE'));close();
       m.prior=+profile.id*125;save()
     }
   }
 }
 for(const p of fichas){switchProfile(p.id);assert.equal(m.prior,+p.id*125);assert.equal(k,'12')}
 const from={id:'test',version:1,exercise:{...preset(fichas[4],'11'),prior:37525,title:'Prueba & <1>'}};
 openTemplate(from);assert.equal(k,'11');assert.equal(ficha.id,'5');assert.equal(m.prior,37525);assert.equal(m.buy.length,5);
 assert(dialog.innerHTML.includes('Prueba &amp; &lt;1&gt;'));
 m.buy[0].ok=true;m.buy[0].type='A';save();guideAction('blank');assert(!m.buy[0].ok);
 openTemplate(from);assert(m.buy[0].ok);
 action('doReset');assert(!m.buy[0].ok);assert.equal(m.prior,37525);assert(!from.exercise.rows[0].ok);
 m.prior=100;save();openTemplate({...from,version:2});assert.equal(m.prior,37525);
 openTemplate(from);assert.equal(m.prior,100);
 const custom={id:'manual',version:1,exercise:{...preset(fichas[3],'12'),rows:[]}};
 openTemplate(custom);assert.equal(ficha.id,'4');assert(!m.closed&&!m.buy.length&&!m.sell.length);
 addInvoice('buy',{id:'bx',doc:'SIM-A',num:'5',name:'Ejemplo',desc:'Compra',amount:14500,base:14500,date:'2026-12-05',type:'A',ok:true,origin:'Manual'});
 addInvoice('sell',{id:'sx',doc:'SIM-B',num:'1',name:'Venta',desc:'Venta',amount:40000,base:40000,date:'2026-12-09',ok:true,origin:'Manual'});
 assert.equal(calculate(m,200)[26],14500);assert.equal(calculate(m,400)[13],40000);
 action('doReset');assert.equal(m.buy.length+m.sell.length,0);assert.equal(db.periods['11'].buy.length,5);
 switchProfile('1');changePeriod('11');assert.equal(filedForms(m).length,2);assert(rncInfo().includes('>200<'));
 console.log('Verificados 5 NIT, 15 períodos, RNC, obligaciones, reinicio, avances y versiones independientes');
`,ctx)
vm.runInNewContext(`
 const pasted=parseSheet('Compra\\t15\\t765\\tSIM-455\\tMateriales Norte\\tInsumos\\t1.245,50\\t1.000,00\\nVenta\\t15\\t561\\tSIM-43\\tEjemplo\\tServicio\\t200,60','10');
 assert.equal(pasted.length,2);assert.equal(pasted[0].base,100000);assert.equal(pasted[0].amount,124550);assert.equal(pasted[1].base,20060);
 assert.throws(()=>parseSheet('Compra\\t31\\t385\\tSIM-41\\tLa tienda\\tInsumos\\t1.200,00','11'));
 console.log('Facturas pegadas desde Excel, formatos y validación OK')
`,ctx)

// Buzón. Se puede exportar la muestra a un directorio de QA fuera del proyecto.
ctx.inspectPDF=(bytes,name)=>{
 const b=Buffer.from(bytes),s=b.toString('latin1');
 assert(s.startsWith('%PDF-1.4'));assert(s.includes('SIN VALIDEZ TRIBUTARIA'));
 const start=Number(s.match(/startxref\n(\d+)/)[1]);assert.strictEqual(s.slice(start,start+4),'xref');
 if(process.env.PRUEBA_PDF)fs.writeFileSync(require('path').join(process.env.PRUEBA_PDF,name+'.pdf'),b)
};
vm.runInNewContext(`
 assert.equal(new Set([...mailboxExamples,...noticeExamples].map(x=>x.id)).size,mailboxExamples.length+noticeExamples.length);
 assert.equal(new Set(mailboxExamples.map(x=>x.type)).size,10);
 for(const p of fichas){
  switchProfile(p.id);go('inbox');assert(el('app').innerHTML.includes('Seguimiento Buzón Tributario'));
  go('messages');assert(el('app').innerHTML.includes('No se encontraron resultados.'));
  go('devices');assert(!el('app').innerHTML.includes('Activar Notificación'));
  for(const section of ['notifications','avisos']){
   go(section);assert(mailRows().length>=2);
   for(const x of mailRows()){
    assert.equal(p.id,x.nit);assert(!x.act||x.act<=x.sent);assert(!x.expires||x.expires>=x.sent);
    mailInfo(x);assert(dialog.innerHTML.includes('Ver PDF'));close();
    const doc=mailPaper.layout(x);
    assert(mailPaper.svg(doc).includes(p.nit));inspectPDF(mailPaper.pdf(doc),x.id);
    go(section+'/'+x.id);assert(el('app').innerHTML.includes('bzSheet'));
    assert.equal(mailFind(section,x.id).state,x.state==='No leído'?'Leído':x.state);
    if(section==='notifications'){
     mailAction('receipt');assert(mailReceipt);assert(el('app').innerHTML.includes('CONSTANCIA DE NOTIFICACIÓN'));
     inspectPDF(mailPaper.pdf(mailPaper.layout(mailFind(section,x.id),true)),'C'+x.id);
    }
    go(section)
   }
  }
 }
 switchProfile('1');go('notifications');assert.equal(mailFind(page,'a26101').state,'Leído');
 mailFilter.status='Vencido';assert.equal(mailRows().length,1);
 mailFilter.status='Todos';mailFilter.q='vista de cargo';assert.equal(mailRows().length,1);
 go('avisos');mailFilter.index=1;assert(mailTable().includes('11 - 12 de 12'));
 go('avisos/'+mailRows()[10].id);go('avisos');assert.equal(mailFilter.index,1);
 const old=mailRows()[0].id;switchProfile('2');go('avisos/'+old);assert(!el('app').innerHTML.includes('bzSheet'));
 const sheetExample=mailAnnex('Periodo\\tSaldo\\n04/26\\t54,00','');assert.equal(sheetExample.rows[0][1],'54,00');
 assert.throws(()=>mailAnnex('Uno | Dos\\nTres',''));
 const mock={...blankMail('PIET').item,number:'SIM-X',text:'Compra '.repeat(220),decision:'Liquidación '.repeat(66),annex:sheetExample,subject:'Ejemplo de PIET'};
 assert(mailPaper.layout(mock).length>=2);inspectPDF(mailPaper.pdf(mailPaper.layout(mock)),'multipagina');
 mailBank.teacher=true;mailAdmin();assert(dialog.innerHTML.includes('Nueva notificación'));
 mailEditor(blankMail('AVISO'));assert(dialog.innerHTML.includes('bzSubject'));
 mailEditor(blankMail('VC'));assert(dialog.innerHTML.includes('bzType'));close();
 console.log('Buzón OK · '+mailboxExamples.length+' notificaciones, '+noticeExamples.length+' avisos, fechas, filtros, adjuntos, constancias y lecturas por perfil');
`,ctx)
