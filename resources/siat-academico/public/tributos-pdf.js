'use strict';
// Documentos didácticos sin firma, QR ni identificadores reales.
const tributosPDF=(()=>{
 const tx=tributario;
 function dd(a,f,d,r){
  const {page,rect,txt,fit,finish,grid,brand}=invoicePaper.paper(true);
  let y;
  const vals=r.values,period=tx.period(a),year=period.slice(-4);
  const title=f===500?'IUE · CONTRIBUYENTES CON REGISTROS CONTABLES':f===610?'RC-IVA · CONTRIBUYENTE DIRECTO':titleTax[f].toUpperCase();
  const band=s=>{rect(28,y,539,16,'#e0edfc');fit(32,y+11,s,8,526,true);y+=16};
  const draw=(cells,cols,header=false,align)=>{y=grid(y,cells,cols,{size:f===500?7.2:7.8,height:13,b:header,shade:header,align})};
  function top(first){
   page();txt(28,51,'siat',22,true,'start',brand);txt(73,49,'ACADÉMICO',10,true,'start','#00857d');
   txt(566,43,r.order==='BORRADOR'?'VISTA PREVIA':'C E R T I F I C A C I Ó N',10,true,'end',brand);
   fit(566,55,title,8.4,365,true,'end');
   txt(566,67,'FORMULARIO '+f+'   ·   VERSIÓN '+(f===500?'3':'6')+'   ·   DDJJ ORIGINAL',8,true,'end');
   y=76;if(!first){txt(28,y+8,demoId+'    /    '+business+'    /    '+period,8,true);y+=17;return}
   band('A) CABECERA DE LA DECLARACIÓN JURADA');
   draw(['NOMBRES Y APELLIDOS O RAZÓN SOCIAL','IDENTIFICADOR DE DEUDA'],[363,176],true);
   draw([business.toUpperCase(),r.order],[363,176],false,['middle','middle']);
   draw(['NIT',demoId,'AÑO',year,'MES',period.slice(0,2)],[51,195,48,98,50,97],true);
  }
  top(true);
  if(f===500){
   for(const [t,v] of [['Ejercicio de',tx.monthsIn(d)+' meses'],['Meses comprendidos entre el',fmtDate(d.start)],['Y el',fmtDate(d.end)]])draw([t,v],[436,103],false,['start','end'])
  }
  if(f===610){
   band('B) REGISTRO DE INGRESOS BRUTOS');
   const widths=[185,68,68,68,41,109];
   draw(['Concepto','Mes I','Mes II','Mes III','Cód.','Ingresos percibidos'],widths,true);
   for(const [c,t] of tx.income)draw([t,...d.months.map(x=>money(x[c])),c,money(vals[c])],widths,false,['start','end','end','end','middle','end'])
  }
  const groups=f===500?tx.names500:f===610?tx.names610:fields[f];
  groups.forEach(([t,rows],i)=>{
   if(f===500&&i===2||y>736)top(false);
   const subtitle=(f===610?['C) ','D) '][i]:'RUBRO '+(i+1)+') ')+t.toUpperCase();
   band(subtitle);
   for(const [c,n,hint,manual] of rows){
    const formula=hint&&!manual?'   ('+hint+')':'';
    const line=[n+formula,c,money(vals[c])];
    const make=()=>grid(y,line,[399,43,97],{size:f===500?7.15:7.5,height:13.5,pad:4,max:778,align:['start','middle','end'],shade:[693,909,996,1013].includes(c)});
    let end=make();if(!end){top(false);band(subtitle+' · CONT.');end=make()}y=end
   }
  });
  if(y>765)top(false);
  txt(28,y+13,'Presentación simulada   '+r.date+'       /       Orden   '+r.order,8,true);
  txt(28,y+25,'Usuario de práctica   '+ficha.mail,8);return finish()
 }
 function anexo(d){
  const {page,rect,txt,center,finish,grid,brand}=invoicePaper.paper();
  const widths=[22,67,52,38,111,62,79,65,43],items=tx.chosen(d);
  let y;
  function top(first){
   page();rect(28,36,539,34,'#1a4d7a');
   center(242,60,'Formulario 110',23,true,'#ffffff');center(483,50,'PRESENTACIÓN DE',8,true,'#ffffff');center(483,60,'FACTURAS',8,true,'#ffffff');
   center(297,82,'ANEXO FORMULARIO 610',9,true);
   y=grid(90,['NÚMERO DE ORDEN','CÓDIGO DE REGISTRO','PERÍODO'],[225,179,135],{b:true,size:7,height:15});
   y=grid(y,[d.filed.order.replace(/610$/,'110'),demoId,tx.period(d.q)],[225,179,135],{size:8,align:['middle','middle','middle']});
   if(first){
    y=grid(y+4,['A','NOMBRE Y APELLIDOS      '+business.toUpperCase()+'\nDOMICILIO      '+ficha.city+' · '+ficha.address+'\nDOCUMENTO DE PRÁCTICA      '+demoId],[22,517],{size:8,height:47});
    y=grid(y+4,['B','NIT EMPLEADOR      '+d.employer+'\nRAZÓN SOCIAL      '+(fichas.find(x=>x.nit===d.employer)?.name||'—')],[22,517],{height:32})
   }
   y=grid(y+4,['C      DETALLE DE FACTURAS CON DERECHO A CRÉDITO FISCAL (EN BOLIVIANOS)'],[539],{size:7.5,b:true,height:20,align:['start']});
   y=grid(y,['N°','NIT','NÚMERO FACTURA','DUI / DIM','AUTORIZACIÓN / CUF','FECHA FACTURA','IMPORTE DE COMPRA','CÓDIGO DE CONTROL','TIPO'],widths,{size:6.6,b:true,height:29,shade:true})
  }
  top(true);
  items.forEach((r,i)=>{
   const draw=()=>grid(y,[i+1,r.doc,r.num,r.dui||'0',r.auth||'DEMO-'+r.id,fmtDate(r.date),money(r.amount),r.control||'—',r.manual?'M':'E'],widths,{height:31,size:7.1,max:789,align:widths.map((_,j)=>j===6?'end':'middle')});
   let end=draw();if(!end){top(false);end=draw()}y=end
  });
  if(y>638)top(false);
  txt(28,y+15,'Total facturas en línea    '+items.filter(x=>!x.manual).length+'         Otras facturas    '+items.filter(x=>x.manual).length,8,true);
  y=grid(y+24,['D      DETERMINACIÓN DEL PAGO A CUENTA','CÓDIGO','IMPORTE'],[361,73,105],{size:8,b:true,shade:true});
  for(const [c,t,n] of [[26,'Total importe facturas declaradas',sum(items)],[245,'Pago a cuenta de facturas declaradas (C26 × 13 %)',d.filed.values[781]],[246,'Compensación de crédito fiscal de períodos anteriores',0],[690,'Total crédito fiscal (C245 + C246)',d.filed.values[781]]])y=grid(y,[t,c,money(n)],[361,73,105],{size:8,b:c===690,align:['start','middle','end'],height:18});
  txt(28,y+17,'LUGAR Y FECHA DE PRESENTACIÓN     '+d.place+', '+d.filed.date,8,true,'start',brand);
  return finish()
 }
 function proof(p,a){
  const {page,txt,center,finish,grid,brand}=invoicePaper.paper();
  const v=calculate(p,200,true),t=totals(p),sales=validSales(p),purchases=p.buy.filter(b=>b.ok);
  function start(){
   page();txt(28,50,'Oficina Virtual Tributaria     /     SIAT Académico',11,true,'start',brand);
   txt(567,50,'N.º SIM-RCV-'+ficha.id+'-'+a,9,true,'end');
   center(297.5,84,'CONSTANCIA DE REGISTRO DE COMPRAS Y VENTAS',12,true)
  }
  start();let y=102;
  for(const row of [['NIT',demoId],['Razón social',business],['Período',a],['Gestión','2026'],['Presentación simulada',when(a)],['Estado','ORIGINAL']])y=grid(y,row,[188,351],{height:18});
  y=grid(y+12,['INFORMACIÓN DE CONSOLIDACIÓN'],[539],{b:true,shade:true});
  function column(x,y,title,rows){
   y=grid(y,[title],[261],{x,height:21,b:true,shade:true});
   for(const [t,n] of rows)y=grid(y,[t,n],[153,108],{x,size:8,height:16,align:['start','end']});
   return y
  }
  const values=(set,df)=>{
   const gross=sum(set),base=df?t.taxable:t.eligible+t.mixed;
   const get=k=>set.reduce((n,r)=>n+(r[k]||0),0);
   return [['Cantidad facturas',df?p.sell.length:set.length],...(df?[['Facturas válidas',set.length],['Facturas anuladas',p.sell.length-set.length]]:[]),...[
    ['Importe total',gross],['Importe no sujeto a IVA',sum(set,'amount')-sum(set,'base')-get('discount')-get('gift')],['ICE',get('ice')],['IPJ',get('ipj')],['IEHD',get('iehd')],['Tasa cero',get('cero')],['Tasas',get('tasas')],['Otros no IVA',get('otro')],['Exentas',get('exento')],['Descuentos',get('discount')],['Gift card',get('gift')],['Importe sin derecho '+(df?'DF':'CF'),sum(set,'base')-base],['Importe con derecho '+(df?'DF':'CF'),base],['Importe IVA '+(df?'DF':'CF'),v[df?1002:1004]]
   ].map(([t,n])=>[t,money(pos(n))])]
  };
  column(28,y,'VENTAS',values(sales,true));column(306,y,'COMPRAS',values(purchases,false));
  column(28,575,'NOTAS CRÉDITO / DÉBITO EMITIDAS',[['Cantidad notas C/D',0],['Cantidad válidas',0],['Cantidad anuladas',0],['Importe válidas','0,00'],['Importe anuladas','0,00']]);
  column(306,575,'NOTAS CRÉDITO / DÉBITO RECIBIDAS',[['Cantidad notas C/D',0],['Importe notas','0,00']]);
  txt(28,704,'Compras sin confirmar excluidas de la consolidación     '+t.remaining,8,true,'start',brand);
  start();
  column(28,113,'NOTAS DE CONCILIACIÓN EMITIDAS',[['Cantidad notas',0],['Cantidad válidas',0],['Cantidad anuladas',0],['Importe notas DF','0,00'],['Importe notas CF','0,00']]);
  column(306,113,'NOTAS DE CONCILIACIÓN RECIBIDAS',[['Cantidad notas',0],['Importe notas DF','0,00'],['Importe notas CF','0,00']]);
  column(28,242,'REINTEGROS',[['Cantidad reintegros',0],['Importe total','0,00'],['Importe DF','0,00']]);
  return finish()
 }
 return {dd,anexo,proof}
})();
