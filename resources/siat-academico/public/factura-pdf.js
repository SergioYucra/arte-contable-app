'use strict';
// Representaciones gráficas independientes. No se genera ni se consulta un CUF fiscal.
const invoicePaper=(()=>{
 const {lines,printable,width}=mailPaper;
 function literal(cents){
  const small=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve'];
  const apocope=x=>x.replace(/veintiuno$/,'veintiún').replace(/uno$/,'un');
  function word(n){
   if(n<30)return small[n];
   if(n<100)return ['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa'][Math.floor(n/10)]+(n%10?' y '+word(n%10):'');
   if(n===100)return 'cien';
   if(n<1000)return ['','ciento','doscientos','trescientos','cuatrocientos','quinientos','seiscientos','setecientos','ochocientos','novecientos'][Math.floor(n/100)]+(n%100?' '+word(n%100):'');
   const divisor=n<1000000?1000:1000000,k=Math.floor(n/divisor);
   return (k===1?(divisor===1000?'mil':'un millón'):apocope(word(k))+(divisor===1000?' mil':' millones'))+(n%divisor?' '+word(n%divisor):'')
  }
  const text=apocope(word(Math.floor(cents/100)));
  return text[0].toUpperCase()+text.slice(1)+' '+String(cents%100).padStart(2,'0')+'/100 Bolivianos'
 }
 function paper(blue=false){
  let sheet;
  const pages=[],ink='#171919',edge=blue?'#93b7e3':'#383838',light='#f3f5f6',brand='#095889';
  const rect=(x,y,w,h,color=edge)=>sheet.push({x,y,w,h,color});
  const txt=(x,y,s,sz=9,b=false,align='start',color=ink)=>sheet.push({x,y,s:printable(s),sz,b,color,align});
  const center=(x,y,s,sz,b=false,color=ink)=>txt(x,y,s,sz,b,'middle',color);
  function fit(x,y,s,sz,w,b=false,align='start'){
   const len=width(printable(s),sz,b);txt(x,y,s,len>w?sz*w/len:sz,b,align)
  }
  function page(){
   sheet=[];pages.push(sheet);
   rect(28,12,539,14,'#e3f1f7');
   center(297.5,22,'SIAT ACADÉMICO   ·   SIMULACIÓN ACADÉMICA   ·   SIN VALIDEZ TRIBUTARIA',8,true,brand);
   txt(28,817,'El Arte de la Contabilidad   ·   Material de práctica',8,false,'start',brand)
  }
  function grid(y,cells,widths,style={}){
   const {x=28,size=8,b=false,shade=false,height=23,align=[],pad=4}=style,step=size+2;
   const fields=cells.map((c,i)=>lines(c,size,widths[i]-pad*2-1,b));
   const h=Math.max(height,Math.max(1,...fields.map(xs=>xs.length))*step+(blue?4:7));
   if(style.max&&y+h>style.max)return null;
   let cursor=x;
   fields.forEach((data,i)=>{
    const w=widths[i],a=align[i]||(b?'middle':'start');
    if(shade)rect(cursor,y,w,h,light);
    rect(cursor,y,w,.65);rect(cursor,y,.65,h);rect(cursor,y+h,w,.65);
    data.forEach((s,j)=>txt(cursor+(a==='middle'?w/2:a==='end'?w-pad:pad),y+(h-data.length*step)/2+size+j*step,s,size,b,a));
    cursor+=w
   });
   rect(cursor,y,.65,h+.65);return y+h
  }
  function finish(){
   pages.forEach((p,i)=>p.push({x:566,y:817,s:(i+1)+'/'+pages.length,sz:9,b:false,color:ink,align:'end'}));
   return pages
  }
  function header(title,sub){
   page();center(297.5,62,'SIAT    |    FACTURACIÓN PORTAL WEB EN LÍNEA',13,true,brand);
   txt(61,95,'NIT',9,true);txt(163,95,demoId);txt(61,110,'Razón Social',9,true);txt(163,110,business.toUpperCase());
   txt(61,125,'Fecha / período',9,true);txt(163,125,sub);
   center(297.5,158,title,11,true);return 177
  }
  return {page,header,finish,grid,txt,fit,center,rect,brand}
 }
 function layout(r,issuer={}){
  const {page,finish,grid,txt,fit,center,rect,brand}=paper();
  const cols=[75,56,56,141,67,70,74],head=['CÓDIGO\nPRODUCTO /\nSERVICIO','CANTIDAD','UNIDAD DE MEDIDA','DESCRIPCIÓN','PRECIO UNITARIO','DESCUENTO','SUBTOTAL'];
  let y;
  function start(){
   page();
   fit(119,42,(issuer.name||business).toUpperCase(),9.5,180,true,'middle');
   center(119,55,'SUCURSAL N. '+(r.branch??'1'),8.5,true);
   center(119,66,'No. Punto de Venta 0',8);
   const address=lines((issuer.address||ficha.address).toUpperCase(),8,172);
   address.forEach((s,i)=>center(119,78+i*9,s,8));
   center(119,80+address.length*9,'Teléfono: -',8);
   center(119,90+address.length*9,ficha.city.toUpperCase(),8);
   ['NIT','FACTURA N°','CÓD. AUTORIZACIÓN'].forEach((s,i)=>txt(372,42+11*i,s,8.2,true));
   fit(468,42,issuer.nit||demoId,8.3,96);txt(468,53,r.num,8.3);
   lines(r.auth||'DEMO-'+r.id,8,97).forEach((s,i)=>txt(468,64+10*i,s,8));
   center(297.5,127,'FACTURA',14,true);center(297.5,141,'(Con Derecho a Crédito Fiscal)',9);
   txt(28,165,'Fecha:',8.5,true);txt(132,165,fmtDate(r.date)+' '+(r.time||''),8.5);
   txt(28,180,'Nombre/Razón Social:',8.5,true);
   const names=lines(r.name,8.5,274);
   names.forEach((s,i)=>txt(132,180+10*i,s,8.5));
   txt(418,165,'NIT/CI/CEX:',8.3,true);fit(482,165,r.doc+(r.complement?'-'+r.complement:''),8.3,84);
   txt(418,180,'Cod. Cliente:',8.3,true);fit(482,180,r.doc,8.3,84);
   y=grid(198+Math.max(0,names.length-1)*10,head,cols,{b:true,shade:true,size:7.6,height:35});
  }
  start();
  const detail=r.lines?.length?r.lines:[{qty:100,unit:r.amount,name:r.desc,amount:r.amount,discount:0}];
  for(const l of detail){
   const description=[l.name,l.extra].filter(Boolean).join('\n');
   const wrapped=lines(description,8,132);
   for(let i=0;i<Math.max(1,wrapped.length);i+=40){
    const desc=wrapped.slice(i,i+40).join('\n');
    const cells=i?['','','',desc,'','','']:[l.code||'-',money(l.qty),(l.measure||'Unidad').replace('UNIDAD (SERVICIOS)','Unidad\n(Servicios)').replace('UNIDAD (BIENES)','Unidad\n(Bienes)'),desc,money(l.unit),money(l.discount),money(l.amount)];
    const draw=()=>grid(y,cells,cols,{height:30,max:781,align:['start','end','start','start','end','end','end']});
    let h=draw();if(!h){start();h=draw()}y=h
   }
  }
  if(y+181>792)start();
  const sub=sum(detail),extra=r.extra??Math.max(0,sub-r.amount);
  const literalLines=lines('Son: '+literal(r.amount),8.2,304,true);
  literalLines.forEach((s,i)=>txt(36,y+35+10*i,s,8.2,true));
  if(r.paymethod)txt(36,y+49+literalLines.length*10,'Método de pago: '+r.paymethod,8);
  for(const [name,value,b] of [['SUBTOTAL Bs',sub],['DESCUENTO Bs',extra],['TOTAL Bs',r.amount],['MONTO GIFT CARD Bs',r.gift||0],['MONTO A PAGAR Bs',r.amount,true],['IMPORTE BASE CRÉDITO FISCAL Bs',r.base,true]]){
   y=grid(y,[name,money(value)],[137,74],{x:356,height:12,size:6.5,b,align:['end','end'],shade:!!b})
  }
  txt(40,y+31,'SIMULACIÓN EDUCATIVA. ESTA FACTURA DE PRÁCTICA NO TIENE VALIDEZ TRIBUTARIA.',8,true,'start',brand);
  txt(40,y+48,'Elaborada en SIAT Académico para el ejercicio de facturación en línea.',8);
  txt(40,y+65,'Los identificadores y el código de autorización corresponden únicamente al simulador.',8);
  // El espacio del QR se identifica de forma inequívoca, sin un destino fiscal.
  rect(498,y+18,61,61,'#eef4f7');
  for(const [dx,dy] of [[501,21],[544,21],[501,64],[544,64]]){
   rect(dx,y+dy,12,12,brand);rect(dx+2,y+dy+2,8,8,'#ffffff');rect(dx+4,y+dy+4,4,4,brand)
  }
  center(528.5,y+47,'SIM',10,true,brand);center(528.5,y+56,'PRÁCTICA',6,true,brand);
  return finish()
 }
 function receipt(r,stamp){
  const {header,grid,finish}=paper(),c=r.cancellation;
  let y=header('REPORTE DE ANULACIÓN FACTURAS O NOTAS FISCALES',stamp);
  for(const row of [['DATOS DEL DOCUMENTO'],['Número de documento fiscal',r.num],['Fecha Emisión',fmtDate(r.date)],['DATOS DE LA ANULACIÓN'],['Fecha de Anulación',fmtDate(c.date)+' '+(c.time||'')],['Motivo Anulación',c.reason],['Detalle Anulación',c.text],['Importe',bs(r.amount)],['Nombre Cliente',r.name]]){
   const hd=row.length===1;
   y=grid(y,row,hd?[475]:[158,317],{x:60,size:9,height:hd?22:26,shade:hd,b:hd})
  }
  return finish()
 }
 function report(rows,period){
  const {header,grid,finish}=paper(),widths=[46,66,83,160,78,106];
  const next=()=>grid(header('REPORTE DE EMISIONES',period),['Factura','Fecha','NIT / CI','Nombre o razón social','Estado','Total (Bs)'],widths,{b:true,shade:true});
  let y=next();
  for(const r of rows){
   const data=[r.num,fmtDate(r.date),r.doc,r.name,isCancelled(r)?'ANULADO':'ACTIVO',money(r.amount)];
   const draw=()=>grid(y,data,widths,{align:['middle','middle','start','start','middle','end'],max:756});
   let h=draw();if(!h){y=next();h=draw()}y=h
  }
  grid(y,['TOTAL DE FACTURAS ACTIVAS (Bs)',money(sum(rows.filter(r=>!isCancelled(r))))],[433,106],{shade:true,b:true,align:['end','end']});
  return finish()
 }
 return {paper,layout,receipt,report,literal}
})();
