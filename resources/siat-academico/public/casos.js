'use strict';
// Todos los nombres comerciales, identificadores, domicilios y montos son parte del caso docente.
const fichas=[
 {id:'1',name:'El Arte de la Contabilidad S.A.',initials:'AC',kind:'Sociedad anónima',city:'La Paz',zone:'Miraflores',reg:'12/02/2021',sector:'Comercio',main:'Venta de material de escritorio y suministros de oficina',extra:'Venta de equipos de oficina',supplies:['Resmas de papel tamaño carta','Agendas y archivadores para reventa','Transporte de material a la tienda'],sale:'Venta de material de escritorio',product:'Caja de archivadores',value:185,amounts:[9250,3400,1250,600,500,6500,7800,4500,6200],prior:0,task:'Distingue la compra de uso personal de las compras del negocio. Revisa qué parte de la factura de energía genera crédito fiscal.'},
 {id:'2',name:'Conta Max S.R.L.',initials:'CM',kind:'Sociedad de responsabilidad limitada',city:'Cochabamba',zone:'Cala Cala',reg:'05/04/2022',sector:'Tecnología de la información',main:'Desarrollo de software a medida',extra:'Consultoría informática y soporte técnico',supplies:['Equipos para desarrollo de software','Licencias de herramientas de programación','Mantenimiento de la red de la oficina'],sale:'Servicios de desarrollo de software',product:'Soporte técnico mensual',value:495,amounts:[11500,2850,930,475,320,8500,9000,8000,3700],prior:420,task:'Revisa el crédito fiscal anterior y comprueba cuánto se utiliza en la casilla 635 del formulario 200.'},
 {id:'3',name:'Perrito Contador S.R.L.',initials:'PC',kind:'Sociedad de responsabilidad limitada',city:'Santa Cruz de la Sierra',zone:'Equipetrol',reg:'14/03/2023',sector:'Comercio',main:'Venta al por menor de accesorios para mascotas',extra:'Venta de alimentos para mascotas',supplies:['Correas y arneses para reventa','Alimento balanceado para la tienda','Flete de transportadora local'],sale:'Venta de accesorios para mascotas',product:'Arnés ajustable',value:89,amounts:[12640,5650,1350,490,340,3580,4290,3750,2970],prior:0,task:'Separa los consumos personales de las compras para reventa. Compara el débito y el crédito fiscal e identifica el saldo al cierre.'},
 {id:'4',name:'Max Apaza Luna',initials:'MA',kind:'Empresa unipersonal',city:'El Alto',zone:'Ciudad Satélite',reg:'03/06/2024',sector:'Comercio',main:'Comercialización de equipos y periféricos de computación',extra:'Mantenimiento de equipos informáticos',supplies:['Monitores para reventa','Teclados y accesorios para la tienda','Entrega de mercadería al almacén'],sale:'Venta de equipos de computación',product:'Monitor de escritorio',value:1490,amounts:[15300,3580,975,520,275,10250,8450,6130,4680],prior:280,task:'Revisa el tipo de contribuyente y el mes de cierre. Verifica el total de ventas que se transfiere a los formularios 200 y 400.'},
 {id:'5',name:'Irlanda Apaza Luna',initials:'IA',kind:'Profesional independiente',city:'La Paz',zone:'Sopocachi',reg:'10/02/2025',sector:'Servicios jurídicos y contables',main:'Actividades de contabilidad, teneduría de libros y auditoría',extra:'',supplies:['Monitor para el trabajo contable','Licencia de software contable','Material de escritorio para el despacho'],sale:'Servicios profesionales de contabilidad',product:'Servicio contable mensual',value:1500,amounts:[1850,465,220,245,385,3250,1980,2150,1600],prior:0,task:'Distingue los servicios profesionales de los gastos personales. Revisa qué obligaciones son mensuales y cuál corresponde al cierre del trimestre.'}
].map((p,i)=>({...p,nit:'SIM-1000'+p.id,mail:'practica'+p.id+'@ejemplo.test',company:i!==4,
 type:i<3?'PERSONA JURÍDICA':i===3?'EMPRESA UNIPERSONAL':'PERSONA NATURAL',start:p.reg,
 fiscal:i===2?'GERENCIA DISTRITAL SANTA CRUZ I':i===3?'GERENCIA DISTRITAL EL ALTO':i===1?'GERENCIA DISTRITAL COCHABAMBA':'GERENCIA DISTRITAL LA PAZ II',
 address:'Av. Ejemplo N.º '+(100+i*17)+', zona '+p.zone,category:'RESTO',forms:[200,400,i===4?610:500]}));
Object.assign(tax,{500:'IUE',610:'RC-IVA'});
Object.assign(titleTax,{500:'Impuesto sobre las Utilidades de las Empresas',610:'Régimen Complementario al IVA · Contribuyente directo'});
const cycles={200:'Mensual',400:'Mensual',500:'Anual',610:'Trimestral'};
const taxCode={200:'30',400:'50',500:'10',610:'40'};
let ficha=fichas.find(p=>p.id===cuenta.state.active)||fichas[0],business=ficha.name,demoId=ficha.nit;
const monthly=()=>ficha.forms.filter(f=>cycles[f]==='Mensual');
function pendingFor(p,month){
 return ficha.forms.filter(f=>!(cycles[f]==='Mensual'?p.forms[f]?.filed:tributario.exists(month,f)) && (cycles[f]==='Mensual'||(f===610&&+month%3===0)||(f===500&&month==='12')))
}
function preset(p,month){
 const a=p.amounts,rows=[];
 const add=(side,day,num,name,desc,value,base=value)=>rows.push({side,day,num:String(num),doc:'SIM-'+p.id+month+(side==='buy'?'P':'V')+String(rows.length+1).padStart(2,'0'),name,desc,amount:Math.round(value*100),base:Math.round(base*100)});
 if(month==='10'){
  add('buy',7,796,'Suministros del Valle',p.supplies[0],a[0]);
  add('sell',23,100,'Servicios Inti',p.sale,a[5]);
 }else if(month==='11'){
  ['Suministros del Valle','Soluciones Illimani','Servicios Chaski'].forEach((n,i)=>add('buy',[3,9,14][i],[1045,732,280][i],n,p.supplies[i],a[i]));
  add('buy',20,5132,'Energía Cordillera','Energía de la oficina. El total incluye Bs 30,00 sin derecho a crédito.',a[3],a[3]-30);
  add('buy',27,328,'Hogar del Sur','Artículos de uso personal, ajenos a la actividad registrada',a[4]);
  ['Servicios Inti','Oficinas Kantuta','Estudio Nube','Grupo Cumbre'].forEach((n,i)=>add('sell',[6,12,18,26][i],101+i,n,p.sale,a[5+i]));
 }
 const title=month==='10'?'Consulta de declaraciones presentadas':month==='11'?'Compras, ventas y declaración mensual':'Registro desde cero';
 const summary=month==='10'?'Abre el extracto tributario y revisa las dos declaraciones ya presentadas. Contrasta sus importes con los movimientos del RCV.':month==='11'?p.task:
 'Registra manualmente la compra del 4 de diciembre a Suministros del Valle (SIM-450, factura 730) por '+bs(a[1]*100)+' de '+p.supplies[1].toLowerCase()+'. El 12 de diciembre registra la venta a Grupo Cumbre (SIM-915, factura 105) por '+bs(a[5]*100)+' por '+p.sale.toLowerCase()+'. Consolida el RCV y revisa las declaraciones.'+(p.company?'':' Identifica también el anexo 110 y el formulario 610 del cuarto trimestre.');
 return {nit:p.id,month,title,summary,prior:month==='11'?p.prior*100:0,rows}
}
function periodFrom(exercise,uid='base',version=1){
 const {month,rows,prior}=exercise,example=uid==='base'&&month==='10';
 const p={buy:[],sell:[],forms:Object.fromEntries(monthly().map(f=>[f,{edits:{},extra:[]}])),closed:example,notice:example,seen:example,prior,
 practice:{uid,version,exercise:structuredClone(exercise)}};
 rows.forEach((r,i)=>{
  const buy=r.side==='buy';
  p[r.side].push({id:(buy?'P':'C')+month+'X'+(i+1),date:'2026-'+month+'-'+String(r.day).padStart(2,'0'),doc:r.doc,num:r.num,name:r.name,desc:r.desc,amount:r.amount,base:r.base,type:example&&buy?'A':'',ok:!buy||example,recommended:buy?'A':'',origin:'Electrónica'});
 });
 if(example)for(const f of monthly())p.forms[f].filed={values:calculate(p,f),order:'SIM-'+ficha.id+'-2026-'+month+'-'+f,date:when(month),paid:true};
 return p
}
function sample(month){return periodFrom(preset(ficha,month))}
function loadProfile(){
 const saved=cuenta.state.profiles[ficha.id];
 return saved?.version===1&&saved.periods?structuredClone(saved):initDemo()
}
function switchProfile(id){
 const next=fichas.find(p=>p.id===id);if(!next||next===ficha)return;
 save();ficha=next;business=next.name;demoId=next.nit;demoMail=next.mail;avatar=avatarFor();
 db=loadProfile();cleanFavs();k=db.month;m=db.periods[k];save();
}
function usePeriod(p){
 const month=p.practice.exercise.month;
 const previous=db.periods[month];
 db.history??={};
 const slot=q=>month+'-'+q.practice.uid;
 if(slot(previous)!==slot(p))db.history[slot(previous)]=previous;
 delete db.history[slot(p)];
 k=db.month=month;m=db.periods[month]=p;save();
}
