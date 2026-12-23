'use strict';
// Suite e2e del SIAT Académico: las funciones 51 a 57 de docs/siat-academico/FUNCIONES.md, que
// aparecieron al comparar con el paquete original de Max. Usa su propia cuenta (siat.e2e.ceci) para
// no cambiar el estado que suponen las pruebas de simulador.e2e.cjs. Ver README.md.

const {test, before, after} = require('node:test');
const {
  assert, BASE, espera, entrar, cerrarNavegador, sinErrores, abrir, listo, clic, ir, texto, cerrarModal, guardado, banco, pedir,
} = require('./ayudas.cjs');

const LARGO = {timeout: 240000};
let c;   // la estudiante Ceci, con el simulador abierto
const noviembre = () => c.page.evaluate(() => JSON.stringify(cuenta.state.profiles[cuenta.state.active].periods['11']));

/** Confirma las compras del mes con un tipo, como lo haría la estudiante. */
async function clasificar(p, indice) {
  await cerrarModal(p);
  await ir(p, 'registered');
  await clic(p, '[data-action="searchRCV"]');
  await clic(p, '[data-action="recordTab:1"]');
  await clic(p, '[data-action="searchRCV"]');
  await p.locator('#app table tbody select').first().selectOption({index: indice});
  await espera(400);
  await guardado(p);
}

before(async () => {
  c = await entrar('ceci', {viewport: {width: 1280, height: 800}});
  await abrir(c);
});
after(async () => {
  await c?.ctx.close();
  await cerrarNavegador();
});

test('51 · Mi Situación Tributaria', LARGO, async () => {
  await ir(c.page, 'dashboard');
  const t = (await texto(c.page, '#app')).replace(/\s+/g, ' ');
  assert.match(t, /Mi Situación Tributaria/);
  assert.match(t, /ALIVIO TRIBUTARIO/);
  assert.match(t, /Estado de cumplimiento tributario/);
  sinErrores(c);
});

test('55 · Día de práctica en Facturación', LARGO, async () => {
  const p = c.page;
  await ir(p, 'invoice');
  if (await p.locator('[data-action="fact:enable"]').count()) {
    await clic(p, '[data-action="fact:enable"]');
    await guardado(p);
    await ir(p, 'invoice');
  }
  await clic(p, '[data-action="fact:day"]');
  await p.fill('#fcDay', '2026-11-15');
  await clic(p, '[data-action="fact:setDay"]');
  await guardado(p);
  assert.equal((await texto(p, '.fcDay')).trim(), 'Día 15');
  await p.reload(); await listo(p); await ir(p, 'invoice');
  assert.equal((await texto(p, '.fcDay')).trim(), 'Día 15', 'El día de práctica no quedó guardado.');
  sinErrores(c);
});

test('52 · Historial de Procesos Tributarios', LARGO, async () => {
  const p = c.page;
  await clasificar(p, 1);
  // Para confirmar, el simulador pide el tipo de todas las compras.
  const tipos = p.locator('#app table tbody select');
  for (let i = 0, n = await tipos.count(); i < n; i++) await tipos.nth(i).selectOption({index: 1});
  const cajas = p.locator('#app table input[type="checkbox"]');
  for (let i = 0, n = await cajas.count(); i < n; i++) if (!(await cajas.nth(i).isChecked())) await cajas.nth(i).check();
  if (await p.locator('[data-action="confirmBuys"]').count()) {
    await clic(p, '[data-action="confirmBuys"]');
    await clic(p, '#modal [data-action="commitBuys"]');
  }
  await cerrarModal(p); await ir(p, 'consolidate');
  await clic(p, '[data-action="verify"]'); await clic(p, '[data-action="closeMonth"]'); await clic(p, '#modal [data-action="commitMonth"]');
  await cerrarModal(p); await ir(p, 'f200');
  await clic(p, '#app [data-action="preview:200"]'); await clic(p, '#modal [data-action="submit:200"]'); await clic(p, '#modal [data-action="file:200"]');
  await guardado(p); await cerrarModal(p);
  await ir(p, 'hist');
  const filas = await p.locator('#app table tbody tr').allInnerTexts();
  assert.ok(filas.some(f => /Consolidación del RCV/.test(f)), 'Falta la consolidación en el historial.');
  assert.ok(filas.some(f => /Presentación de .*200/.test(f)), 'Falta la presentación del 200 en el historial.');
  sinErrores(c);
});

test('53 · Campanas del buzón con contador', LARGO, async () => {
  const p = c.page;
  const d = await entrar('docente');
  await abrir(d);
  const nit = await p.evaluate(() => cuenta.state.active);
  const aviso = await pedir(d.page, '/api/buzon', 'POST', {shared: true, version: 0, item: {
    nit, type: 'AVISO', subject: 'Aviso de las campanas E2E', source: 'Gerencia Distrital La Paz', form: '', period: '', amount: null,
    act: '', sent: '2026-11-11T09:00', expires: '', state: 'No leído', text: 'Prueba de las campanas.', decision: '', prompt: '',
  }});
  assert.equal(aviso.estado, 200);
  try {
    // Las campanas están en la portada y en Declaraciones; al recargar vuelve a la última pantalla.
    await p.reload(); await listo(p); await ir(p, 'home');
    const sinLeer = async () => +(((await p.locator('[data-action="bz:quick:avisos"]').first().getAttribute('aria-label')) || '').match(/(\d+) sin leer/) || [0, 0])[1];
    const antes = await sinLeer();
    assert.ok(antes >= 1, 'La campana de avisos no cuenta el aviso nuevo.');
    await p.locator('[data-action="bz:quick:avisos"]').first().click(); await espera(500);
    assert.match(await texto(p, '#mailDrop'), /Aviso de las campanas E2E/, 'La campana no despliega el aviso.');
    await ir(p, 'avisos');
    await p.locator('#app tr', {hasText: 'Aviso de las campanas E2E'}).locator('[data-action^="bz:open:"]').first().click(); await espera(800);
    await guardado(p); await cerrarModal(p); await ir(p, 'home');
    assert.equal(await sinLeer(), antes - 1, 'Al abrir el aviso, la campana no baja.');
  } finally {
    await pedir(d.page, '/api/buzon', 'POST', {id: aviso.datos.id, shared: false, version: aviso.datos.version, item: aviso.datos.item});
    sinErrores(d);
    await d.ctx.close();
  }
  sinErrores(c);
});

test('54 · Avances archivados y "Retomar"', LARGO, async () => {
  const p = c.page;
  const nit = await p.evaluate(() => cuenta.state.active);
  const inicial = await noviembre();
  const ej = await pedir(p, '/api/ejercicios', 'POST', {shared: false, version: 0, exercise: {
    nit, month: '11', title: 'Ejercicio para archivar E2E', summary: 'Prueba de avances archivados.', prior: 0,
    rows: [{side: 'buy', day: 5, doc: '1023456021', num: '700', name: 'Proveedor', desc: 'Material', amount: 1000, base: 1000}],
  }});
  assert.equal(ej.estado, 200);

  await banco(p, /Mis ejercicios/);
  await p.locator(`#modal [data-action="lab:use:${ej.datos.id}"]`).click(); await espera(800);
  await clasificar(p, 2);
  const trabajado = await noviembre();

  // Vuelve al ejercicio inicial: recupera lo suyo y el del banco queda archivado.
  await banco(p, /Mis ejercicios/); await clic(p, '#modal [data-action="lab:blank"]'); await espera(800); await cerrarModal(p); await guardado(p);
  assert.equal(await noviembre(), inicial, 'Al volver al ejercicio inicial no recuperó lo suyo.');
  assert.match((await banco(p, /Mis ejercicios/)).replace(/\s+/g, ' '), /Avances archivados del período \(1\)/);

  await p.locator('#modal details summary').first().click(); await espera(300);
  await p.locator('#modal .bkRow', {hasText: 'Ejercicio para archivar E2E'}).locator('[data-action^="lab:restore:"]').click(); await espera(800);
  await cerrarModal(p); await guardado(p);
  await p.reload(); await listo(p);
  assert.equal(await noviembre(), trabajado, '"Retomar" no devolvió el avance tal cual.');

  // Limpieza: vuelve al inicial y borra el ejercicio.
  await banco(p, /Mis ejercicios/); await clic(p, '#modal [data-action="lab:blank"]'); await espera(800); await cerrarModal(p); await guardado(p);
  assert.equal((await pedir(p, '/api/ejercicios/' + ej.datos.id, 'DELETE', {version: 1})).estado, 200);
  sinErrores(c);
});

test('56 · Direcciones directas y botón Atrás dentro del simulador', LARGO, async () => {
  const otra = await c.ctx.newPage();
  await otra.goto(BASE + '/siat-academico/abrir#guia'); await listo(otra);
  assert.match(await texto(otra, '#modal'), /Guía de práctica/, 'La dirección de la guía no abre la guía.');
  await otra.close();

  const p = c.page;
  await cerrarModal(p);
  await p.evaluate(() => go('home')); await espera(300);
  await p.evaluate(() => go('extract')); await espera(400);
  await p.goBack(); await espera(700);
  assert.match(await texto(p, '#app'), /Acceso Rápido/, 'Atrás no volvió a la portada.');
  assert.match(p.url(), /\/siat-academico\/abrir/, 'Atrás no debe salir del simulador.');
  sinErrores(c);
});

test('57 · Datos de Usuario', LARGO, async () => {
  await clic(c.page, '[data-action="profile"]');
  const t = (await texto(c.page, '#pop')).replace(/\s+/g, ' ');
  assert.match(t, /Datos de Usuario/);
  assert.match(t, /NIT SIM-\d+/);
  assert.match(t, /Correo practica\d@ejemplo\.test/);
  sinErrores(c);
});
