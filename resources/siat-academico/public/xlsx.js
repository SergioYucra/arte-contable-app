'use strict';
function saveBlob(blob,name){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
// XLSX sin dependencias externas. Las cadenas se guardan como texto explícito.
function downloadXlsx(rows,name,widths=[16,15,25,33,72,17,17,26,17]){
 const lastCol=String.fromCharCode(64+widths.length);
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',o='http://schemas.openxmlformats.org/officeDocument/2006/relationships',r='http://schemas.openxmlformats.org/package/2006/relationships';
 const xml=v=>String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const data=rows.map((row,i)=>`<row r="${i+1}">${row.map((v,j)=>`<c r="${String.fromCharCode(65+j)}${i+1}" `+(typeof v==='number'?`s="1"><v>${v}</v>`:`s="${i<2?2:0}" t="inlineStr"><is><t>${xml(v)}</t></is>`)+'</c>').join('')}</row>`).join('');
 const files={
 '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[['workbook','sheet.main'],['worksheets/sheet1','worksheet'],['styles','styles']].map(([a,b])=>`<Override PartName="/xl/${a}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${b}+xml"/>`).join('')}</Types>`,
 '_rels/.rels':`<Relationships xmlns="${r}"><Relationship Id="rId1" Type="${o}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
 'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${o}"><sheets><sheet name="RCV" sheetId="1" r:id="rId1"/></sheets></workbook>`,
 'xl/_rels/workbook.xml.rels':`<Relationships xmlns="${r}"><Relationship Id="rId1" Type="${o}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${o}/styles" Target="styles.xml"/></Relationships>`,
 'xl/styles.xml':`<styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FF063851"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
 'xl/worksheets/sheet1.xml':`<worksheet xmlns="${ns}"><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${data}</sheetData><autoFilter ref="A2:${lastCol}${rows.length}"/><mergeCells count="1"><mergeCell ref="A1:${lastCol}1"/></mergeCells></worksheet>`
 };
 const enc=new TextEncoder(),chunks=[],dir=[],u16=x=>[x&255,(x>>8)&255],u32=x=>[...u16(x),...u16(x>>>16)];let offset=0,ds=0;
 for(const [path,s] of Object.entries(files)){
  const n=enc.encode(path),d=enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s);
  let crc=-1;
  for(const byte of d){crc^=byte;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const h=[20,0,0,0,0,0,0,0,33,92,...u32(~crc),...u32(d.length),...u32(d.length),...u16(n.length),0,0];
  const header=new Uint8Array([80,75,3,4,...h,...n]),idx=new Uint8Array([80,75,1,2,20,0,...h,...Array(10).fill(0),...u32(offset),...n]);
  chunks.push(header,d);dir.push(idx);ds+=idx.length;offset+=header.length+d.length
 }
 const end=new Uint8Array([80,75,5,6,0,0,0,0,...u16(dir.length),...u16(dir.length),...u32(ds),...u32(offset),0,0]);
 saveBlob(new Blob([...chunks,...dir,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),name+'.xlsx')
}

