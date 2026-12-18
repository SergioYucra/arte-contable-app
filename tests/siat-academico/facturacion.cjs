'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements={},storage=new Map(),handlers={};
const get=id=>elements[id]??={value:'',innerHTML:'',remove(){},querySelector(){return {}},classList:{add(){},toggle(){}},close(){this.open=false},showModal(){this.open=true},scrollIntoView(){},checkValidity(){return true}};
const doc={body:get('body'),documentElement:get('html'),getElementById:get,querySelectorAll(){return []},querySelector(s){return s.startsWith('input[name="fcSpecial"]')?get('fcSpecial'):null},addEventListener(t,fn){(handlers[t]??=[]).push(fn)}};
const ctx={document:doc,Uint8Array,structuredClone,localStorage:{getItem(k){return storage.get(k)||null},setItem(k,v){storage.set(k,v)}},location:{hash:''},history:{pushState(){},replaceState(){}},window:{addEventListener(){},scrollTo(){}},console,assert,clearTimeout(){},setTimeout(){},output:(name,pdf)=>{assert(pdf.length>1000);if(process.env.PAPER_TEST)fs.writeFileSync('/tmp/'+name+'.pdf',pdf)}};
const code=Array.from(fs.readFileSync('app/lab.html','utf8').matchAll(/script defer src="\.\/(.*?\.js)"/g),m=>fs.readFileSync('public/'+m[1],'utf8')).join('\n');
get('estado-inicial').textContent=JSON.stringify({vista:'local',docente:false,version:0,state:{active:'1',profiles:{}}});
vm.runInNewContext(code+`
 const html=()=>el('app').innerHTML;
 const fire=(cmd,key,d)=>action('fact',cmd,key,d);
 const fill=data=>Object.entries(data).forEach(([id,v])=>{el('fc'+id).value=v});
 for(const profile of fichas){
  switchProfile(profile.id);go('invoice');assert.equal(page,'habil');
  assert(!html().includes('go:invoice'));assert(!billing.enabled());
  fire('enable');assert.equal(page,'products');assert(!db.products?.length);
  for(const id of billPages){
   go(id);assert(!html().includes('undefined'),id);assert(!html().includes('NaN'),id)
  }
  assert.equal(billing.activities().length,profile.extra?2:1);
  go('products');fire('addProd');assert(dialog.innerHTML.includes('Seleccionar'));close()
 }
 changePeriod('12');m.billingDay='2026-12-16';
 const caeb='6920000';assert.equal(billing.activities()[0].code,caeb);
 go('products');fire('addProd');fire('pick','1004065');
 const reg=(Code,Label,Price)=>{fill({Code,Label,Price,Measure:'UNIDAD (SERVICIOS)'});fire('saveProd','-1','1004065')};
 reg('EEFF-001','Elaboración EEFF','250,00');reg('SC-003','Cursos','40');
 assert.equal(db.products.length,2);assert.equal(db.products[1].price,25000);
 go('customers');fill({Doc:'112233',Type:'CI',Name:'PRUEBA 2'});fire('findClient');fire('saveClient');assert.equal(db.customers.length,1);
 go('invoice');fill({Branch:'1',Activity:caeb,Doc:'112233',Type:'CI',Other:'0,00'});fire('findClient');
 assert(el('fcDetails').innerHTML.includes('PRUEBA 2'));
 const add=(Product,UnitPrice,Qty='1,00',Discount='0,00',Desc='')=>{fill({Product,UnitPrice,Qty,Discount,Desc});fire('addLine')};
 add('EEFF-001','400','1,00','0','Servicios de elaboración de Estados Financieros');add('SC-003','40');
 assert.equal(el('fcTotal').textContent,'Bs 440,00');
 fire('emit');assert.equal(m.sell.length,1);assert(dialog.innerHTML.includes('Factura emitida correctamente'));
 const sale=m.sell[0],id=sale.id;
 assert.equal(sale.amount,44000);assert.equal(db.products[1].price,25000);assert.equal(sale.lines[0].unit,40000);
 assert.equal(sale.date,'2026-12-16');assert.equal(sale.lines.length,2);
 output('factura',mailPaper.pdf(invoicePaper.layout(sale)));
 output('factura-larga',mailPaper.pdf(invoicePaper.layout({...sale,lines:Array(24).fill({...sale.lines[0],extra:'Servicios de elaboración '.repeat(20)})})));
 assert.equal(calculate(m,200)[13],44000);assert.equal(calculate(m,400)[13],44000);
 go('today');assert(html().includes('PRUEBA 2'));go('issued');fill({From:'2026-12-01',To:'2026-12-16'});fire('search');assert(html().includes('440,00'));fire('report');close();
 go('sell',true,true);assert(html().includes('VÁLIDA'));assert(html().includes('57,20'));
 go('anular');fill({Number:sale.num});fire('search');assert(html().includes('fact:confirm:'+id));fire('confirm',id);
 fill({Reason:'DATOS DE EMISIÓN INCORRECTOS',ReasonText:'Error en el nombre'});fire('commit',id,'anular');
 assert(isCancelled(sale));assert.equal(calculate(m,200)[13],0);assert.equal(calculate(m,400)[13],0);
 fire('receipt',id);assert(dialog.innerHTML.includes('Error en el nombre'));
 output('anulacion',mailPaper.pdf(invoicePaper.receipt(sale,'16/12/2026')));
 go('today');assert(html().includes('ANULADO'));go('sell',true,true);assert(html().includes('ANULADA'));
 changePeriod('11');go('revertir');fire('search');assert(!html().includes('fact:confirm:'+id));fire('commit',id,'revertir');assert(isCancelled(sale));
 changePeriod('12');fire('search');assert(html().includes('fact:confirm:'+id));fire('commit',id,'revertir');
 assert(!isCancelled(sale));assert.equal(totals(m).sales,44000);assert.equal(m.sell.length,1);
 go('anular');fire('search');assert(!html().includes('fact:confirm:'+id));fire('commit',id,'anular');assert(!isCancelled(sale));
 for(const mode of ['99001','99002','99003']){
  go('invoice');fill({Branch:'1',Activity:caeb,Special:mode,Foreign:'VISITANTE',Other:'5,00'});
  add('SC-003','20','2','2,50');fire('emit');assert.equal(m.sell.at(-1).doc,mode);assert.equal(m.sell.at(-1).amount,3250)
 }
 assert.equal(new Set(m.sell.map(x=>x.num)).size,4);
 assert.equal(totals(m).sales,53750);
 output('reporte',mailPaper.pdf(invoicePaper.report(m.sell,'Diciembre 2026')));
 go('invoice');fill({Branch:'1',Activity:caeb,Special:'',Type:'NIT',Doc:'SIM-10003',Other:'0'});fire('findClient');
 assert(el('fcDetails').innerHTML.includes('Perrito Contador'));
 add('SC-003','30','1','31');fire('emit');assert.equal(m.sell.length,4);
 add('SC-003','30');fire('editLine','0');fill({ModQty:'2',ModPrice:'60',ModDisc:'5'});fire('updateLine');assert.equal(el('fcTotal').textContent,'Bs 115,00');
 fire('delLine','0');assert.equal(el('fcTotal').textContent,'Bs 0,00');
 switchProfile('2');assert(!db.products?.length);assert(!db.customers?.length);switchProfile('5');assert.equal(db.products.length,2);assert.equal(db.customers.length,1);assert(m.sell[0].restoredOn);
 m.closed=true;go('invoice');assert(!html().includes('fact:emit'));go('anular');fire('search');assert(!html().includes('fact:confirm:'));
 console.log('Facturación OK · 5 NIT, productos, búsqueda, Bs 440,00, RCV, IVA/IT, reporte, anulación y reversión única, casos especiales, descuentos y períodos.');
`,ctx);
