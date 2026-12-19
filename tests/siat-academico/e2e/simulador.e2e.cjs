'use strict';
// Suite e2e del SIAT Académico: el simulador dentro de la app, con clics reales. Ver README.md.

const {test, after} = require('node:test');
const {
  assert, BASE, espera, entrar, cerrarNavegador, sinErrores, abrir, listo, clic, boton, ir, texto, cerrarModal, guardado, banco, pedir,
} = require('./ayudas.cjs');

const LARGO = {timeout: 240000};
after(cerrarNavegador);

test('quien no tiene membresía ve la invitación y no puede abrir nada', LARGO, async () => {
  const g = await entrar('gratis');
  await g.page.goto(BASE + '/siat-academico');
  const main = await texto(g.page, 'main');
  assert.match(main, /El simulador viene con la membresía/);
  assert.doesNotMatch(main, /Abrir el simulador/);

  await g.page.goto(BASE + '/siat-academico/abrir');
  assert.match(g.page.url(), /siat-academico$/, 'Sin membresía, la página del simulador vuelve a la presentación.');
  assert.equal((await g.page.request.get(BASE + '/siat-academico/app.js')).status(), 403);
  assert.equal((await g.page.request.get(BASE + '/siat-academico/api/ejercicios', {headers: {Accept: 'application/json'}})).status(), 401);
  sinErrores(g);
  await g.ctx.close();
});

test('el circuito del mes: facturar, compras, consolidar, formularios 200 y 400, extracto', LARGO, async () => {
  const a = await entrar('ana');
  const p = a.page;
  await p.locator('#app-sidebar a', {hasText: 'SIAT Académico'}).first().click();
  await p.waitForURL(/siat-academico$/);
  await abrir(a);
  assert.match(await texto(p, '#app'), /Acceso Rápido/);

  await boton(p, /Guía de práctica/);
  await p.locator('#modal').getByText('Perrito Contador S.R.L.').first().click(); await espera(500);
  await cerrarModal(p);

  // Facturación: habilitar, registrar un producto y emitir una factura.
  await ir(p, 'invoice'); await clic(p, '[data-action="fact:enable"]'); await guardado(p);
  await ir(p, 'products');
  await clic(p, '[data-action="fact:addProd"]');
  await clic(p, '#modal [data-action^="fact:pick:"]');
  await p.fill('#fcCode', 'SOFT-001');
  await p.fill('#fcLabel', 'Desarrollo de software a medida');
  await p.fill('#fcPrice', '250,00');
  await p.locator('#fcMeasure').selectOption({index: 1});
  await clic(p, '#modal [data-action^="fact:saveProd"]');
  assert.match(await texto(p, '#app table'), /SOFT-001/);

  await ir(p, 'invoice');
  await p.locator('#fcBranch').selectOption({index: 1});
  for (const actividad of await p.locator('#fcActivity option').evaluateAll(os => os.map(o => o.value).filter(Boolean))) {
    await p.locator('#fcActivity').selectOption(actividad); await espera(300);
    if (await p.locator('#fcProduct option[value="SOFT-001"]').count()) break;
  }
  await p.fill('#fcDoc', '12345678');
  await p.locator('#fcType').selectOption('CI').catch(() => {});
  await clic(p, '[data-action="fact:findClient"]');
  await p.locator('#fcProduct').selectOption('SOFT-001', {timeout: 6000});
  await p.fill('#fcQty', '1,00');
  await p.fill('#fcUnitPrice', '400');
  await clic(p, '[data-action="fact:addLine"]');
  await clic(p, '[data-action="fact:emit"]');
  assert.match(await texto(p, '#modal'), /emitida/);
  await guardado(p);

  // Compras: buscar, elegir el tipo de cada una y confirmar.
  await cerrarModal(p);
  await ir(p, 'registered');
  // Las pestañas "Compras registradas" y "Confirmación de compras" aparecen después de buscar.
  await clic(p, '[data-action="searchRCV"]');
  assert.ok(await p.locator('#app table tbody tr').count() > 0, 'El ejercicio debería traer compras para el período.');
  await clic(p, '[data-action="recordTab:1"]');
  await clic(p, '[data-action="searchRCV"]');
  const tipos = p.locator('#app table tbody select');
  for (let i = 0, n = await tipos.count(); i < n; i++) await tipos.nth(i).selectOption({index: 1});
  const cajas = p.locator('#app table input[type="checkbox"]');
  for (let i = 0, n = await cajas.count(); i < n; i++) if (!(await cajas.nth(i).isChecked())) await cajas.nth(i).check();
  await clic(p, '[data-action="confirmBuys"]');
  await clic(p, '#modal [data-action="commitBuys"]');
  await guardado(p);

  // Consolidar el mes y presentar los formularios 200 y 400.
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
    assert.match(await texto(p, '#modal'), /registrada/, `El formulario ${formulario} no quedó registrado.`);
    await guardado(p);
  }

  await cerrarModal(p);
  await ir(p, 'extract');
  const ordenes = (await texto(p, '#app')).match(/SIM-\d+-2026-11-\d+/g) || [];
  assert.ok(ordenes.length >= 2, `El extracto debería mostrar las dos órdenes de noviembre; muestra ${ordenes.length}.`);

  // Vuelve desde otro navegador: encuentra lo mismo. Antes se manda lo pendiente: el simulador
  // guarda medio segundo después de cada cambio (abrir el extracto marca avisos como vistos), y
  // cerrar el navegador de la prueba no dispara el guardado de salida que sí hace una pestaña real.
  assert.equal(await p.evaluate(() => cuenta.enviar()), true, 'No se pudo mandar lo pendiente.');
  await guardado(p);
  const estado = await p.evaluate(() => JSON.stringify(cuenta.state));
  sinErrores(a);
  await a.ctx.close();
  const otra = await entrar('ana');
  await abrir(otra);
  assert.equal(await otra.page.evaluate(() => JSON.stringify(cuenta.state)), estado, 'El avance guardado no es el mismo al volver.');
  sinErrores(otra);
  await otra.ctx.close();
});

test('cada estudiante ve solo lo suyo', LARGO, async () => {
  const a = await entrar('ana');
  await abrir(a);
  await boton(a.page, /Guía de práctica/);
  await boton(a.page, 'Crear ejercicio');
  await a.page.fill('#edTitle', 'Caso privado de Ana');
  await a.page.fill('#edSummary', 'Solo lo ve Ana.');
  assert.doesNotMatch(await texto(a.page, '#modal'), /Publicar/, 'El estudiante no debe ver un botón para publicar.');
  await boton(a.page, /Guardar en Mis ejercicios/); await espera(1000);
  assert.match(await banco(a.page, /Mis ejercicios/), /Caso privado de Ana/);
  const propios = await pedir(a.page, '/api/ejercicios?lista=propios&buscar=Caso%20privado');
  const id = propios.datos.items[0].id;

  const b = await entrar('beto');
  await abrir(b);
  assert.doesNotMatch(await banco(b.page, /Mis ejercicios/), /Caso privado de Ana/);
  assert.doesNotMatch(await banco(b.page, /Del docente/), /Caso privado de Ana/);
  assert.equal((await pedir(b.page, '/api/ejercicios/' + id)).estado, 404, 'Beto no debe poder leer el ejercicio de Ana.');
  assert.equal((await pedir(b.page, '/api/ejercicios/' + id, 'DELETE', {version: 1})).estado, 404, 'Beto no debe poder borrar el ejercicio de Ana.');

  sinErrores(a);
  sinErrores(b, [404]);
  await a.ctx.close();
  await b.ctx.close();
});

test('el docente publica y la estudiante lo ve; la estudiante no puede publicar', LARGO, async () => {
  const d = await entrar('docente');
  await d.page.goto(BASE + '/siat-academico');
  assert.match(await texto(d.page, 'main'), /Entras como docente/);
  await abrir(d);
  await boton(d.page, /Guía de práctica/);
  await boton(d.page, 'Crear ejercicio');
  await d.page.fill('#edTitle', 'Caso del docente E2E');
  await d.page.fill('#edSummary', 'Clasificar las compras y consolidar noviembre.');
  await boton(d.page, /Publicar ejercicio/); await espera(1500);
  assert.match(await banco(d.page, /Del docente/), /Caso del docente E2E/);

  const a = await entrar('ana');
  await abrir(a);
  assert.match(await banco(a.page, /Del docente/), /Caso del docente E2E/);
  const intento = await pedir(a.page, '/api/ejercicios', 'POST', {
    shared: true, version: 0,
    exercise: {nit: '1', month: '11', title: 'Intento', summary: 'x', prior: 0, rows: []},
  });
  assert.equal(intento.estado, 403, 'Un estudiante no debe poder publicar.');
  assert.equal((await pedir(a.page, '/api/buzon', 'POST', {shared: false, version: 0, item: {}})).estado, 403);

  // Limpieza: el docente borra lo que publicó.
  const lista = await pedir(d.page, '/api/ejercicios?lista=propios&buscar=Caso%20del%20docente%20E2E');
  for (const x of lista.datos.items) assert.equal((await pedir(d.page, '/api/ejercicios/' + x.id, 'DELETE', {version: x.version})).estado, 200);

  sinErrores(d);
  sinErrores(a, [403]);
  await d.ctx.close();
  await a.ctx.close();
});

test('seguridad en el navegador: token, marca de la vista, dos pestañas, salir y cierre de sesión', LARGO, async () => {
  const a = await entrar('ana');
  await abrir(a);
  const p = a.page;

  const sueltos = await p.evaluate(async () => {
    const base = location.pathname.replace(/\/abrir$/, '');
    const sinToken = await fetch(base + '/api/avance', {method: 'PUT', headers: {'Content-Type': 'application/json', Accept: 'application/json', 'X-SIAT-Vista': 'x'}, body: '{}'});
    const sinMarca = await fetch(base + '/api/sesion', {headers: {Accept: 'application/json'}});
    return {sinToken: sinToken.status, sinMarca: sinMarca.status};
  });
  assert.deepEqual(sueltos, {sinToken: 419, sinMarca: 401});

  // Dos pestañas: la nueva guarda primero y la vieja avisa en lugar de pisarla.
  const nueva = await a.ctx.newPage();
  await nueva.goto(BASE + '/siat-academico/abrir'); await listo(nueva);
  await nueva.getByRole('button', {name: /Modo (oscuro|claro)/}).first().click(); await guardado(nueva);
  await nueva.close();
  await ir(p, 'home');
  await p.getByRole('button', {name: /Modo (oscuro|claro)/}).first().click(); await espera(1500);
  assert.match(await p.evaluate(() => document.getElementById('estado-guardado').textContent), /Otra pestaña guardó cambios/);

  // Salir del simulador: pantalla de cierre con el enlace para volver a la app.
  await p.reload(); await listo(p);
  await p.evaluate(() => action('salirCuenta')); await espera(1200);
  await Promise.all([p.waitForURL(/siat-academico$/), p.getByRole('link', {name: 'Volver a El Arte de la Contabilidad'}).click()]);
  assert.match(await texto(p, 'main'), /Abrir el simulador/, 'Salir del simulador no debe cerrar la sesión de la app.');

  // Cerrar la sesión de la app en otra pestaña detiene el simulador.
  await abrir(a);
  const otra = await a.ctx.newPage();
  await otra.goto(BASE + '/dashboard');
  await Promise.all([otra.waitForURL(u => !/dashboard/.test(u.toString())), otra.locator('#app-sidebar form[action$="logout"] button').click()]);
  await otra.close();
  await ir(p, 'home');
  await p.getByRole('button', {name: /Modo (oscuro|claro)/}).first().click(); await espera(2000);
  assert.match(await texto(p, '.fin'), /La sesión terminó/);

  sinErrores(a, [401, 409, 419]);
  await a.ctx.close();
});

// Revisión de diseño del 18/12/2026 (resources/siat-academico/PARCHES.md): botones que quedaban pegados.
test('botones separados y nada fuera de la pantalla, en computadora y en celular', LARGO, async () => {
  for (const [ancho, alto, movil] of [[1440, 900, false], [390, 844, true]]) {
    const s = await entrar('beto', {viewport: {width: ancho, height: alto}, isMobile: movil, hasTouch: movil});
    await abrir(s);
    // Menor espacio libre entre dos de los elementos (en px). Negativo si se montan.
    const separacion = selector => s.page.evaluate(q => {
      const r = [...document.querySelectorAll(q)].map(e => e.getBoundingClientRect()).filter(b => b.width > 0);
      let menor = Infinity;
      for (let i = 0; i < r.length; i++) {
        for (let j = i + 1; j < r.length; j++) {
          const [a, b] = [r[i], r[j]];
          menor = Math.min(menor, Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom));
        }
      }
      return menor;
    }, selector);

    await s.page.evaluate(() => guide());
    await espera(500);
    const gestiones = await separacion('#modal .txGuide > .btn');
    assert.ok(gestiones >= 8, `${ancho} px: "Gestión 2025" y "Gestión 2026" a ${gestiones} px.`);
    const pieGuia = await separacion('#modal .modfoot .btn');
    assert.ok(pieGuia >= 10, `${ancho} px: botones del pie de la guía a ${pieGuia} px.`);

    await s.page.evaluate(() => nonRecurring());
    await espera(400);
    const pie = await separacion('#modal .modfoot .btn');
    assert.ok(pie >= 10, `${ancho} px: "Recordar más tarde" y "Continuar" a ${pie} px.`);
    await cerrarModal(s.page);

    await ir(s.page, 'anticipo');
    const sobra = await s.page.evaluate(() => { const p = document.querySelector('.txPreview'); return p ? p.scrollWidth - p.clientWidth : -1; });
    assert.ok(sobra >= 0 && sobra <= 1, `${ancho} px: la pantalla de pagos anticipados se sale ${sobra} px por la derecha.`);

    sinErrores(s);
    await s.ctx.close();
  }
});

test('en el celular', LARGO, async () => {
  const m = await entrar('beto', {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
  await m.page.goto(BASE + '/siat-academico');
  const desborde = await m.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(desborde <= 1, `La presentación se sale ${desborde} px del ancho del celular.`);
  await abrir(m);
  assert.match(await texto(m.page, '#app'), /Acceso Rápido/);
  await ir(m.page, 'f200');
  sinErrores(m);
  await m.ctx.close();
});
