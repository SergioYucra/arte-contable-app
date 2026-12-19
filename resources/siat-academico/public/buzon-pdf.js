'use strict';
// Un diseño para pantalla y descarga. Coordenadas en puntos dentro de un A4.
const mailPaper=(()=>{
 const navy='#10344e',blue='#085c84',teal='#007d81',gray='#455969',ink='#192d3d',light='#e6f1f5',white='#ffffff';
 function printable(s){
  return String(s??'').normalize('NFC').replace(/[‐‑–—−]/g,'-').replace(/…/g,'...').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[\t\u00a0]/g,' ').replace(/[^\x20-\x7e\xa1-\xff\n]/gu,'?');
 }
 // Anchos de Helvetica en milésimos de em. Se conserva un pequeño margen al componer.
 function width(s,sz,b=false){
  let total=0;
  for(const ch of s.normalize('NFD').replace(/[\u0300-\u036f]/g,'')){
   if(' ilI.,:;!|\'/'.includes(ch))total+=b?328:278;
   else if('()rftj-J'.includes(ch))total+=b?437:355;
   else if('MWmw%@'.includes(ch))total+=ch==='W'?965:890;
   else if(/[A-Z]/.test(ch))total+=b?740:698;
   else total+=b?597:552;
  }
  return total*sz/1000;
 }
 function lines(s,size,w,b=false){
  const out=[];
  for(const block of printable(s).split(/\n+/)){
   let line='';
   for(let word of block.trim().split(/\s+/)){
    const proposed=line?line+' '+word:word;
    if(line&&width(proposed,size,b)>w){out.push(line);line=''}
    while(width(word,size,b)>w){
     let n=1;while(n<word.length&&width(word.slice(0,n+1),size,b)<=w)n++;
     out.push(word.slice(0,n));word=word.slice(n)
    }
    line+=(line?' ':'')+word;
   }
   if(line)out.push(line)
  }
  return out;
 }
 function layout(x,receipt=false){
  const p=fichas.find(f=>f.id===x.nit),isNotice=x.type==='AVISO',pages=[];
  let sheet,y;
  const box=(x,y,w,h,color)=>sheet.push({x,y,w,h,color});
  const txt=(x,y,s,sz=11,b=false,color=ink,align='start')=>sheet.push({x,y,s:printable(s),sz,b,color,align});
  const start=()=>{
   sheet=[];pages.push(sheet);
   box(0,0,595,5,teal);box(42,28,4,29,teal);
   txt(55,40,'SIAT ACADÉMICO',14,true,navy);
   txt(55,55,'EL ARTE DE LA CONTABILIDAD',8,true,gray);
   txt(552,40,'BUZÓN TRIBUTARIO',12,true,navy,'end');
   txt(552,55,'SIMULACIÓN EDUCATIVA',9,true,teal,'end');
   box(42,69,510,1,'#adc6d1');
   box(0,805,595,37,navy);box(0,805,15,37,teal);
   txt(43,828,'DOCUMENTO DE PRÁCTICA  ·  SIN VALIDEZ TRIBUTARIA',9.5,true,white);
   txt(551,828,'Página '+pages.length,9,false,white,'end');
   txt(43,87,'CITE   ACAD / '+x.type+' / '+x.number,9,true,gray);
   txt(551,87,p.city+', '+fmtDate((x.act||x.sent).slice(0,10)),10,false,gray,'end');
   y=115;
   if(pages.length>1){txt(43,y,p.name+'   ·   '+p.nit,10,true,gray);y+=27}
  };
  const room=h=>{if(y+h>778)start()};
  const title=s=>{for(const l of lines(s.toUpperCase(),14,492,true)){room(20);txt(297,y,l,14,true,navy,'middle');y+=18}y+=9};
  const label=t=>{room(44);txt(44,y,t.toUpperCase(),10.8,true,navy);y+=19};
  const para=t=>{for(const l of lines(t,11.25,493)){room(16);txt(44,y,l,11.25);y+=16}y+=13};
  function pair(a,s){
   const rows=lines(s,10.5,346);if(!rows.length)return;
   room(16*rows.length);txt(44,y,a,10,true,gray);
   for(const l of rows){txt(195,y,l,10.5);y+=16}
  }
  function grid(head,rows){
   const step=508/head.length;
   room(26*(rows.length+1)+6);
   [head,...rows].forEach((row,i)=>{
    box(43,y-14,508,25,!i?navy:i%2?light:'#f7fafb');
    row.forEach((v,j)=>{
     let sz=i?10.5:9.5;
     sz=Math.min(sz,(step-12)/Math.max(width(printable(v),1,!i),1));
     txt(43+step*(j+.5),y+2,v,sz,!i,i?ink:white,'middle')
    });
    y+=26;
   });y+=13;
  }
  start();
  if(receipt)title('Constancia de notificación electrónica');
  else if(isNotice){
   const banner=['cobro','encuesta','experiencia','prof','vence'].includes(x.topic);
   if(banner){
    box(43,y-10,508,81,navy);box(43,y-10,7,81,'#00b8ac');
    txt(66,y+12,'AVISO ELECTRÓNICO',9.8,true,'#69e2d2');
    const heading=x.topic==='cobro'?'Revisa el saldo pendiente de pago':x.topic==='prof'?'Obligaciones del trimestre':x.topic==='vence'?'Vencimientos mensuales':'Tu opinión es importante';
    txt(66,y+39,heading,20,true,white);txt(66,y+57,x.source,9,false,white);
    y+=103;
   }else{txt(297,y,'AVISO',11,true,teal,'middle');y+=23}
   title(x.subject);
  }else title(x.subject+' N.º '+x.number);
  pair('NIT de práctica',p.nit);pair('Nombre o razón social',p.name);pair('Administración',x.source);
  if(receipt){
   pair('Acto administrativo',x.subject);pair('Número de acto',x.number);
   pair('N.º de constancia','CT-'+x.number);
   pair('Medio','Buzón Tributario de práctica');
   y+=19;label('Registro de fechas del ejercicio');
   pair('Fecha del acto',mailDate(x.act));pair('Envío de notificación',mailDate(x.sent));
   pair('Vencimiento consignado',mailDate(x.expires));pair('Lectura / notificación',mailDate(x.event));
   pair('Estado',x.state);y+=26;
   para('Se deja constancia de la consulta del acto indicado en el entorno de práctica. Las fechas y los estados pertenecen al caso académico. Este documento no acredita una notificación del Servicio de Impuestos Nacionales.');
  }else{
   if(!isNotice)pair('Domicilio fiscal',p.address);
   if(x.period||x.form||x.amount!=null){
    y+=23;
    const fields=[['Periodo fiscal',x.period],['Formulario / registro',x.form],['Importe de referencia',x.amount==null?'':bs(x.amount)]].filter(a=>a[1]);
    if(fields.every(a=>width(a[1],10.5)<=508/fields.length-14))grid(fields.map(a=>a[0]),[fields.map(a=>a[1])]);
    else for(const [a,b] of fields)pair(a,b);
   }else y+=21;
   label(isNotice?'Estimado(a) contribuyente,':x.type==='VC'?'Alcance de la verificación':'Vistos y considerando');
   para(x.text);
   if(x.annex){room(65+x.annex.rows.length*26);label(x.annex.title);y+=8;grid(x.annex.head,x.annex.rows)}
   if(x.decision){
    if(!isNotice)label(({PIET:'Proveído',VC:'Observación',AISC:'Se dispone'})[x.type]||'Por tanto, se resuelve');
    para(x.decision);
   }
   room(48);y+=14;
   if(!isNotice)txt(44,y,'Regístrese y notifíquese en el entorno académico.',10.5,true,gray);
   else txt(44,y,'Oficina Virtual Tributaria  ·  Simulación académica',10.5,true,teal);
  }
  return pages
 }
 function svg(pages){
  return pages.map((sheet,i)=>`<svg class="bzSheet" viewBox="0 0 595 842" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Página ${i+1} de ${pages.length}">${sheet.map(t=>{
   const xy=`x="${t.x}" y="${t.y}" fill="${t.color}"`;
   return t.w?`<rect ${xy} width="${t.w}" height="${t.h}"/>`:`<text ${xy} font-family="Arial, sans-serif" font-weight="${t.b?700:400}" font-size="${t.sz}" text-anchor="${t.align}">${esc(t.s)}</text>`
  }).join('')}</svg>`).join('')
 }
 // Tipografías PDF estándar con WinAnsi. Los comandos se serializan byte a byte.
 function pdf(pages){
  const font=n=>'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica'+n+' /Encoding /WinAnsiEncoding >>';
  const objs=['','<< /Type /Catalog /Pages 2 0 R >>','',''+font(''),font('-Bold')],refs=[];
  for(const sheet of pages){
   const stream=sheet.map(t=>{
    const color=t.color.slice(1).match(/../g).map(s=>(parseInt(s,16)/255).toFixed(3)).join(' ')+' rg ';
    if(t.w)return color+[t.x,842-t.y-t.h,t.w,t.h].join(' ')+' re f';
    const left=t.x-width(t.s,t.sz,t.b)*(t.align==='middle'?.5:t.align==='end'?1:0);
    return color+`BT /F${t.b?2:1} ${t.sz} Tf ${left.toFixed(2)} ${842-t.y} Td (${t.s.replace(/([\\()])/g,'\\$1')}) Tj ET`
   }).join('\n')+'\n';
   const n=objs.length;refs.push(n+' 0 R');
   objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${n+1} 0 R >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  }
  objs[2]=`<< /Type /Pages /Count ${pages.length} /Kids [${refs.join(' ')}] >>`;
  let out='%PDF-1.4\n%âãÏÓ\n',index='0000000000 65535 f \n';
  for(let i=1;i<objs.length;i++){
   index+=String(out.length).padStart(10,'0')+' 00000 n \n';
   out+=`${i} 0 obj\n${objs[i]}\nendobj\n`;
  }
  out+=`xref\n0 ${objs.length}\n${index}trailer\n<< /Root 1 0 R /Size ${objs.length} >>\nstartxref\n${out.length}\n%%EOF\n`;
  return Uint8Array.from(out,s=>s.charCodeAt(0))
 }
 function save(pages,name){
  const file=new Blob([pdf(pages)],{type:'application/pdf'}),link=document.createElement('a');
  link.href=URL.createObjectURL(file);link.download=name+'.pdf';document.body.append(link);
  link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }
 return {layout,svg,pdf,save,lines,printable,width}
})();
