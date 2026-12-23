'use strict';
// Laboratorio. Todos los importes en memoria son centavos enteros.

const months={'10':'Octubre','11':'Noviembre','12':'Diciembre'};
const tax={200:'IVA',400:'IT'}, titleTax={200:'Impuesto al Valor Agregado',400:'Impuesto a las Transacciones'};
const purchaseTypes={A:'Vinculada a gravadas',B:'No vinculada',C:'Uso mixto'};
const money=n=>((n||0)/100).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
const bs=n=>'Bs '+money(n);
function parseAmount(str){
 let a=String(str).trim().replace(/\s/g,'');
 if(!a)return 0;
 if(/^\d{1,3}(\.\d{3})+(,\d{0,2})?$/.test(a))a=a.replaceAll('.','');
 if(!/^\d+([,.]\d{0,2})?$/.test(a))return NaN;
 const [i,f='']=a.split(/[,.]/);
 if(Number(i)>999999999)return NaN;
 return Number(i)*100+Number(f.padEnd(2,'0'))
}
const sum=(rows,key='amount')=>rows.reduce((t,r)=>t+r[key],0);
const pos=x=>Math.max(x,0), pct=(v,rate)=>Math.floor((v*rate+50)/100);
const monthText=k=>months[k]+' 2026';
const abbreviate=k=>k+'/2026';
const when=k=>k==='12'?'12/01/2027':'12/'+(Number(k)+1)+'/2026';
const due=k=>k==='12'?'18/01/2027':'18/'+(Number(k)+1)+'/2026';
function initDemo(){return {version:1,month:'11',periods:{10:sample('10'),11:sample('11'),12:sample('12')},favs:['rcv','portalWeb','ddjj'],night:false}}
const isCancelled=r=>!!r.cancellation&&!r.restoredOn;
const validSales=p=>p.sell.filter(r=>!isCancelled(r));
function totals(m){
 const sales=validSales(m);
 const ok=m.buy.filter(x=>x.ok);
 return {goods:sum(ok),eligible:sum(ok.filter(r=>r.type==='A'),'base'),mixed:sum(ok.filter(r=>r.type==='C'),'base'),sales:sum(sales),taxable:sum(sales,'base'),remaining:m.buy.length-ok.length,registered:ok.length}
}
const baseCodes={200:[13,39,1002,11,26,114,1004,693,909,635,996],400:[13,24,909,664,996]};
const fields={
 200:[
 ['Determinación del débito fiscal',[
 [13,'Ventas de bienes y servicios gravados en el mercado interno, excepto ventas con tasa cero','Ventas gravadas del RCV',1],
 [14,'Exportación de bienes y operaciones exentas','Importe del ejercicio',1],
 [15,'Ventas gravadas a tasa cero','Importe del ejercicio',1],
 [505,'Ventas no gravadas y operaciones que no son objeto del IVA','Importe del ejercicio',1],
 [16,'Bienes o servicios retirados y consumos particulares','Importe del ejercicio',1],
 [17,'Devoluciones y rescisiones efectuadas en el periodo','Importe del ejercicio',1],
 [18,'Descuentos, bonificaciones y rebajas obtenidas','Importe del ejercicio',1],
 [39,'Débito fiscal correspondiente','(C13 + C16 + C17 + C18) × 13 %'],
 [55,'Débito fiscal actualizado por reintegros','Importe del ejercicio',1],
 [19,'Débito fiscal actualizado por conciliaciones','Importe del ejercicio',1],
 [1002,'Total débito fiscal del periodo','C39 + C55 + C19']]],
 ['Determinación del crédito fiscal',[
 [11,'Total de compras correspondientes a actividades gravadas y no gravadas','Importe total de las compras confirmadas',1],
 [26,'Compras directamente vinculadas a actividades gravadas','Bases de las compras vinculadas',1],
 [31,'Compras de uso común en actividades gravadas y no gravadas','Bases de las compras de uso mixto',1],
 [27,'Devoluciones y rescisiones recibidas en el periodo','Importe del ejercicio',1],
 [28,'Descuentos, bonificaciones y rebajas otorgadas','Importe del ejercicio',1],
 [114,'Crédito fiscal correspondiente','(C26 + C27 + C28) × 13 %'],
 [30,'Crédito fiscal actualizado por conciliaciones','Importe del ejercicio',1],
 [1003,'Crédito fiscal proporcional de la actividad gravada','C31 × (C13 + C14) ÷ (C13 + C14 + C15 + C505) × 13 %'],
 [1004,'Total crédito fiscal del periodo','C114 + C30 + C1003']]],
 ['Determinación de la diferencia',[
 [693,'Diferencia a favor del contribuyente','C1004 − C1002, si es positiva'],
 [909,'Diferencia a favor del Fisco o impuesto determinado','C1002 − C1004, si es positiva'],
 [635,'Importe utilizado del saldo de crédito fiscal actualizado','Menor importe entre C909 y el saldo asignado al caso'],
 [1001,'Saldo de impuesto determinado a favor del Fisco','C909 − C635, si es positivo'],
 [621,'Pago a cuenta por contribuciones patronales','Importe del ejercicio',1],
 [629,'Saldo después de compensar contribuciones patronales','C1001 − C621, si es positivo'],
 [622,'Importe utilizado de pagos a cuenta del periodo','Importe del ejercicio',1],
 [640,'Importe utilizado del saldo de pagos a cuenta','Importe del ejercicio',1],
 [468,'Saldo después de compensar pagos a cuenta','C629 − C622 − C640, si es positivo'],
 [465,'Pago a cuenta del 5 % por compras a contribuyentes del SIETE-RG','Importe del pago a cuenta del ejercicio',1],
 [466,'Importe utilizado de pagos a cuenta por compras a contribuyentes del SIETE-RG','Importe utilizado en el ejercicio',1],
 [996,'Saldo a favor del Fisco','C468 − C465 − C466, si es positivo']]]],
 400:[
 ['Determinación de la base imponible e impuesto',[
 [13,'Total de ingresos brutos devengados o percibidos en especie, incluidos los exentos','Ventas del RCV en este caso',1],
 [32,'Ingresos exentos','Importe del ejercicio',1],
 [24,'Base imponible','C13 − C32, si es positiva'],
 [909,'Impuesto determinado IT','C24 × 3 %']]],
 ['Determinación del saldo',[
 [664,'IUE pagado a compensar','Saldo de IUE que se aplica al IT del caso',1],
 [1001,'Saldo de impuesto determinado a favor del Fisco','C909 − C664, si es positivo'],
 [622,'Importe utilizado de pagos a cuenta del periodo','Importe del ejercicio',1],
 [640,'Importe utilizado del saldo de pagos a cuenta','Importe del ejercicio',1],
 [996,'Saldo a favor del Fisco','C1001 − C622 − C640, si es positivo']]]]
};
const allFields=f=>fields[f].flatMap(g=>g[1]);
function calculate(m,f,raw=false){
 const t=totals(m),v=Object.fromEntries(allFields(f).map(([c])=>[c,0]));
 if(f==200){v[13]=t.taxable;v[11]=t.goods;v[26]=t.eligible;v[31]=t.mixed}
 else v[13]=t.sales;
 if(!raw)Object.assign(v,m.forms[f].edits);
 if(f==200){
  v[39]=pct(v[13]+v[16]+v[17]+v[18],13);v[1002]=v[39]+v[55]+v[19];
  v[114]=pct(v[26]+v[27]+v[28],13);
  const taxable=v[13]+v[14],den=taxable+v[15]+v[505];
  v[1003]=den?Math.round(v[31]*(taxable/den)*.13+1e-8):0;
  v[1004]=v[114]+v[30]+v[1003];
  v[693]=pos(v[1004]-v[1002]);v[909]=pos(v[1002]-v[1004]);
  v[635]=Math.min(m.prior,v[909]);v[1001]=pos(v[909]-v[635]);
  v[629]=pos(v[1001]-v[621]);v[468]=pos(v[629]-v[622]-v[640]);
  v[996]=pos(v[468]-v[465]-v[466]);
 }else{
  v[24]=pos(v[13]-v[32]);v[909]=pct(v[24],3);v[1001]=pos(v[909]-v[664]);
  v[996]=pos(v[1001]-v[622]-v[640])
 }
 return v
}
function invalidForm(f,v){
 if(f==200){
  if(v[26]+v[31]>v[11])return 'Las compras vinculadas y mixtas (C26 y C31) superan el total de compras (C11).';
  if(v[621]>v[1001]||v[622]+v[640]>v[629]||v[465]+v[466]>v[468])return 'Los pagos a cuenta superan el saldo del rubro 3. Revisa las casillas adicionales.';
 }else{
  if(v[32]>v[13])return 'Los ingresos exentos (C32) superan los ingresos brutos (C13).';
  if(v[664]>v[909])return 'En esta práctica, la compensación del IUE (C664) debe ser menor o igual al impuesto determinado (C909).';
  if(v[622]+v[640]>v[1001])return 'Los pagos a cuenta superan el saldo de la casilla 1001.';
 }
 return ''
}

