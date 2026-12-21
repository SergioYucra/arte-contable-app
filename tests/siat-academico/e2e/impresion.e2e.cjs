'use strict';
// Suite e2e: lo que sale al imprimir. Revisión del 20/12/2026, después de que la hoja del Balance
// de apertura saliera en blanco sin que ninguna prueba lo notara: las pruebas pulsaban "Imprimir"
// pero nunca miraban la hoja. Aquí se genera el PDF que saldría (con el medio de impresión, como el
// navegador) y se lee con el pdf.js del proyecto: que tenga el contenido y que no toque el borde.
// Usa la cuenta siat.e2e.beto, que las otras pruebas solo usan para leer. Ver README.md.

const {test, before, after} = require('node:test');
const {
  assert, BASE, espera, entrar, cerrarNavegador, sinErrores, abrir, clic, boton, ir, cerrarModal, guardado,
} = require('./ayudas.cjs');

const LARGO = {timeout: 300000};
const MM = 25.4 / 72;   // milímetros por punto de PDF
let b;                  // el estudiante Beto, con "Imprimir" anotado en vez de abrir la ventana

before(async () => {
  b = await entrar('beto');
  await b.ctx.addInitScript(() => { window.__impresiones = 0; window.print = () => { window.__impresiones++; }; });
});
after(async () => {
  await b?.ctx.close();
  await cerrarNavegador();
});

/**
 * La hoja que saldría al imprimir lo que hay ahora en la página: páginas, tamaño del papel en mm,
 * el texto de cada página y la distancia mínima del texto a los bordes izquierdo y derecho, en mm.
 */
async function hoja(page) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const datos = new Uint8Array(await page.pdf({preferCSSPageSize: true}));
  const doc = await pdfjs.getDocument({data: datos, verbosity: 0}).promise;
  const paginas = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i);
    const {width, height} = p.getViewport({scale: 1});
    const items = (await p.getTextContent()).items.filter(x => x.str.trim());
    paginas.push({
      papel: `${Math.round(width * MM)}x${Math.round(height * MM)}`,
      texto: items.map(x => x.str).join(' ').replace(/\s+/g, ' '),
      izquierda: items.length ? Math.min(...items.map(x => x.transform[4])) * MM : null,
      derecha: items.length ? (width - Math.max(...items.map(x => x.transform[4] + x.width))) * MM : null,
    });
  }
  await doc.destroy();
  return paginas;
}

/** Comprueba que "Imprimir" se llamó una vez desde lo último que se pulsó, y lo deja en cero. */
async function seImprimio(page, que) {
  const veces = await page.evaluate(() => { const v = window.__impresiones; window.__impresiones = 0; return v; });
  assert.equal(veces, 1, `"${que}" debería abrir la ventana de impresión.`);
}

/** Lo que pide una hoja con márgenes: que tenga texto y que ninguno quede a menos de 5 mm del borde. */
function conMargen(paginas, que, debeDecir) {
  assert.ok(paginas.length > 0 && paginas[0].texto.length > 40, `La hoja de "${que}" sale vacía.`);
  assert.match(paginas.map(p => p.texto).join(' '), debeDecir, `La hoja de "${que}" no muestra lo esperado.`);
  for (const [i, p] of paginas.entries()) {
    if (p.izquierda === null) continue;
    assert.ok(p.izquierda >= 5 && p.derecha >= 5,
      `En "${que}" (página ${i + 1}) el texto queda a ${p.izquierda.toFixed(1)} mm del borde izquierdo y a ${p.derecha.toFixed(1)} mm del derecho: la impresora lo corta.`);
  }
}

test('las hojas del simulador salen con su contenido y sin tocar el borde del papel', LARGO, async () => {
  const p = b.page;
  await abrir(b);

  // Un mes completo, como en el circuito de simulador.e2e.cjs, para que existan extracto,
  // constancia, certificado y factura.
  await boton(p, /Guía de práctica/);
  await p.locator('#modal').getByText('Perrito Contador S.R.L.').first().click(); await espera(500);
  await cerrarModal(p);
  await ir(p, 'invoice'); await clic(p, '[data-action="fact:enable"]'); await guardado(p);
  await ir(p, 'products');
  await clic(p, '[data-action="fact:addProd"]');
  await clic(p, '#modal [data-action^="fact:pick:"]');
  await p.fill('#fcCode', 'IMP-001');
  await p.fill('#fcLabel', 'Servicio de impresión de prueba');
  await p.fill('#fcPrice', '100,00');
  await p.locator('#fcMeasure').selectOption({index: 1});
  await clic(p, '#modal [data-action^="fact:saveProd"]');
  await ir(p, 'invoice');
  await p.locator('#fcBranch').selectOption({index: 1});
  for (const actividad of await p.locator('#fcActivity option').evaluateAll(os => os.map(o => o.value).filter(Boolean))) {
    await p.locator('#fcActivity').selectOption(actividad); await espera(300);
    if (await p.locator('#fcProduct option[value="IMP-001"]').count()) break;
  }
  await p.fill('#fcDoc', '12345678');
  await p.locator('#fcType').selectOption('CI').catch(() => {});
  await clic(p, '[data-action="fact:findClient"]');
  await p.locator('#fcProduct').selectOption('IMP-001', {timeout: 6000});
  await p.fill('#fcQty', '1,00');
  await p.fill('#fcUnitPrice', '300');
  await clic(p, '[data-action="fact:addLine"]');
  await clic(p, '[data-action="fact:emit"]');
  await guardado(p);
  await cerrarModal(p);
  await ir(p, 'registered');
  await clic(p, '[data-action="searchRCV"]');
  await clic(p, '[data-action="recordTab:1"]');
  await clic(p, '[data-action="searchRCV"]');
  const tipos = p.locator('#app table tbody select');
  for (let i = 0, n = await tipos.count(); i < n; i++) await tipos.nth(i).selectOption({index: 1});
  const cajas = p.locator('#app table input[type="checkbox"]');
  for (let i = 0, n = await cajas.count(); i < n; i++) if (!(await cajas.nth(i).isChecked())) await cajas.nth(i).check();
  await clic(p, '[data-action="confirmBuys"]');
  await clic(p, '#modal [data-action="commitBuys"]');
  await guardado(p);
  await cerrarModal(p);
  await ir(p, 'consolidate');
  await clic(p, '[data-action="verify"]');
  await clic(p, '[data-action="closeMonth"]');
  await clic(p, '#modal [data-action="commitMonth"]');
  await guardado(p);
  for (const formulario of ['200', '400']) {
    await cerrarModal(p);
    await ir(p, 'f' + formulario);
    await clic(p, `#app [data-action="preview:${formulario}"]`);
    await clic(p, `#modal [data-action="submit:${formulario}"]`);
    await clic(p, `#modal [data-action="file:${formulario}"]`);
    await guardado(p);
  }
  await cerrarModal(p);
  await p.evaluate(() => { window.__impresiones = 0; });

  // Hojas con el margen de 10 mm de Max. El extracto y el certificado del RNC salían a 0 mm del
  // borde porque la regla "A4 sin margen" del buzón valía para todo (ajustes-app.css).
  await ir(p, 'extract'); await clic(p, '#app [data-action="extractPrint"]');
  await seImprimio(p, 'Extracto tributario');
  conMargen(await hoja(p), 'Extracto tributario', /Extracto Tributario[\s\S]*SIM-\d+-2026-11-200/);

  await ir(p, 'rncCert');
  await p.evaluate(() => {
    const motivo = document.getElementById('rgReason');
    motivo.value = [...motivo.options].map(o => o.value).find(v => v && v !== 'OTRO');
    motivo.dispatchEvent(new Event('change', {bubbles: true}));
    const destino = document.getElementById('rgDest');
    destino.value = destino.tagName === 'SELECT' ? [...destino.options].map(o => o.value).find(Boolean) : 'Banco de práctica';
    document.getElementById('rgCertForm').requestSubmit();
  });
  await espera(500);
  await clic(p, '#modal [data-action="print"]');
  await seImprimio(p, 'Certificación de registro en el RNC');
  conMargen(await hoja(p), 'Certificación de registro en el RNC', /SIN VALIDEZ TRIBUTARIA[\s\S]*Perrito Contador/);
  await cerrarModal(p);

  await ir(p, 'hist'); await clic(p, '#app [data-action="proof"]'); await clic(p, '#modal [data-action="print"]');
  await seImprimio(p, 'Constancia de registro de compras y ventas');
  conMargen(await hoja(p), 'Constancia de registro de compras y ventas', /CONSTANCIA DE REGISTRO DE COMPRAS Y VENTAS/);
  await cerrarModal(p);

  await ir(p, 'hist'); await clic(p, '#app [data-action^="cert:"][data-action$=":200"]'); await clic(p, '#modal [data-action="print"]');
  await seImprimio(p, 'Certificación académica del F-200');
  conMargen(await hoja(p), 'Certificación académica del F-200', /FORMULARIO 200/);
  await cerrarModal(p);

  // Hojas A4 que dibuja el simulador (factura y documentos del buzón): una sola página A4 sin
  // margen, como las diseñó Max.
  await ir(p, 'today'); await clic(p, '#app [data-action^="fact:receipt:"]'); await clic(p, '#modal [data-action="print"]');
  await seImprimio(p, 'Factura de práctica');
  let paginas = await hoja(p);
  assert.equal(paginas.length, 1, `La factura debería salir en una hoja; salen ${paginas.length}.`);
  assert.equal(paginas[0].papel, '210x297', 'La factura debería salir en A4.');
  assert.match(paginas[0].texto, /IMP-001|Servicio de impresión de prueba/);
  await cerrarModal(p);

  await ir(p, 'notifications');
  await p.locator('#app [data-action*="open"]').first().click(); await espera(1200);
  await clic(p, '#app [data-action$="print"]');
  await seImprimio(p, 'Documento del buzón');
  paginas = await hoja(p);
  assert.equal(paginas.length, 1, `El documento del buzón debería salir en una hoja; salen ${paginas.length}.`);
  assert.equal(paginas[0].papel, '210x297', 'El documento del buzón debería salir en A4.');
  assert.ok(paginas[0].texto.length > 100, 'El documento del buzón sale vacío.');

  sinErrores(b);
});

test('la hoja del Balance de apertura (Herramientas) sale con los datos desde la primera página', LARGO, async () => {
  // Se rompió el 18/11 sin que nada avisara: Factura, Recibo y Cheque, que se cargan en la misma
  // página, esconden todo al imprimir (body * { visibility: hidden }) y la hoja salía en blanco.
  // Después, la primera página salía solo con el título. Ver los commits "balance de apertura".
  const p = b.page;
  await p.goto(BASE + '/herramientas');
  await p.getByText('Crear Balance de apertura', {exact: true}).first().click();
  await p.getByLabel('Nombre / razón social').fill('Comercial Impresión E2E');
  await p.getByLabel('Capital total (Bs)').fill('300000');
  await espera(800);
  await p.getByRole('button', {name: /Imprimir o guardar PDF/}).click();
  await espera(500);
  await seImprimio(p, 'Imprimir o guardar PDF');
  const paginas = await hoja(p);
  const todo = paginas.map(x => x.texto).join(' ');
  assert.match(todo, /BALANCE DE APERTURA/, 'La hoja del balance sale sin el balance.');
  assert.match(todo, /COMERCIAL IMPRESIÓN E2E|Comercial Impresión E2E/, 'La hoja del balance no muestra la empresa.');
  assert.match(todo, /CUADRA/);
  assert.match(paginas[0].texto, /Datos de la empresa[\s\S]*Nombre \/ razón social/,
    'La primera página del balance debería traer los datos de la empresa, no solo el título.');
  sinErrores(b);
});
