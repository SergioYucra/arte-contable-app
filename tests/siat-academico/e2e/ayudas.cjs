'use strict';
// Ayudas de la suite e2e del SIAT Académico. Ver README.md.

const assert = require('node:assert/strict');

const BASE = (process.env.SIAT_E2E_URL || 'http://localhost:8000').replace(/\/+$/, '');
const CLAVE = process.env.SIAT_E2E_CLAVE || 'Siat-E2e-2026!';
const {chromium} = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const espera = ms => new Promise(resolve => setTimeout(resolve, ms));
let navegador;

async function cerrarNavegador() {
  if (navegador) await navegador.close();
  navegador = undefined;
}

/**
 * Entra a la app con una cuenta de prueba (ana, beto, gratis o docente) en un navegador nuevo.
 * Anota los errores de la página, de la consola y las respuestas 5xx para revisarlos al final.
 */
async function entrar(cuenta, opciones = {}) {
  navegador ??= await chromium.launch();
  const ctx = await navegador.newContext({viewport: {width: 1440, height: 900}, acceptDownloads: true, ...opciones});
  const page = await ctx.newPage();
  const s = {cuenta, ctx, page, errores: []};
  vigilar(s, page);
  await page.goto(BASE + '/login');
  await page.fill('#email', `siat.e2e.${cuenta}@arte-contable.test`);
  await page.fill('#password', CLAVE);
  await Promise.all([page.waitForURL(/dashboard/, {timeout: 30000}), page.click('button[type="submit"]')]);
  return s;
}

function vigilar(s, page) {
  page.on('pageerror', e => s.errores.push('error de la página: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') s.errores.push('consola: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 500) s.errores.push(`servidor ${r.status()} ${r.request().method()} ${r.url()}`); });
}

/**
 * Falla si hubo errores. `esperados` son los estados HTTP que la prueba provoca a propósito
 * (por ejemplo 419 sin token): el navegador los anota en la consola como "status of 419".
 */
function sinErrores(s, esperados = []) {
  const quedan = s.errores.filter(e => !esperados.some(codigo => e.includes(`status of ${codigo}`)));
  s.errores.length = 0;
  assert.deepEqual(quedan, [], `Errores en la cuenta ${s.cuenta}`);
}

/** Abre el simulador desde la página de presentación, como lo hace una persona. */
async function abrir(s, page = s.page) {
  await page.goto(BASE + '/siat-academico');
  await Promise.all([
    page.waitForURL(/siat-academico\/abrir/, {timeout: 60000, waitUntil: 'commit'}),
    page.getByRole('link', {name: 'Abrir el simulador'}).click(),
  ]);
  await listo(page);
}

/** El simulador terminó de cargar: pintó la portada y no quedan archivos en camino. */
async function listo(page) {
  await page.waitForSelector('#app *', {timeout: 120000});
  await page.waitForLoadState('load', {timeout: 120000}).catch(() => {});
  await espera(500);
}

const clic = async (page, selector) => { await page.locator(selector).first().click({timeout: 10000}); await espera(400); };
const boton = async (page, nombre) => { await page.getByRole('button', {name: nombre}).first().click({timeout: 10000}); await espera(400); };
const ir = async (page, pantalla) => { await page.evaluate(p => go(p), pantalla); await espera(400); };
const texto = (page, selector = 'body') => page.locator(selector).first().innerText({timeout: 5000}).catch(() => '');
const cerrarModal = page => page.evaluate(() => { const d = document.getElementById('modal'); if (d && d.open) d.close(); });

/** Espera a que el simulador termine de guardar. Devuelve el texto del indicador o falla. */
async function guardado(page) {
  for (let i = 0; i < 80; i++) {
    const t = await page.evaluate(() => {
      const b = document.getElementById('estado-guardado');
      return b ? (b.hidden ? '' : b.textContent + '|' + b.className) : 'sin indicador';
    });
    if (t === '' || t.includes('|ok')) return t || 'guardado';
    assert.ok(!t.includes('|error'), 'El simulador no pudo guardar: ' + t);
    await espera(250);
  }
  assert.fail('El simulador no terminó de guardar.');
}

/** Abre el banco de ejercicios en la pestaña pedida y devuelve su texto. */
async function banco(page, pestana) {
  await cerrarModal(page);
  await page.evaluate(() => showBank());
  await espera(700);
  await page.getByRole('button', {name: pestana}).first().click().catch(() => {});
  for (let i = 0; i < 80; i++) {
    await espera(300);
    if (!(await texto(page, '#modal')).includes('Consultando')) break;
  }
  return texto(page, '#modal');
}

/** Un pedido de datos desde la pestaña del simulador, con la marca de la vista y el token. */
function pedir(page, ruta, metodo = 'GET', cuerpo) {
  return page.evaluate(async ({ruta, metodo, cuerpo}) => {
    const r = await cuenta.pedir(ruta, {method: metodo, headers: {'Content-Type': 'application/json'}, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)});
    return {estado: r.status, datos: await r.json().catch(() => null)};
  }, {ruta, metodo, cuerpo});
}

module.exports = {
  assert, BASE, espera, entrar, cerrarNavegador, sinErrores, abrir, listo, clic, boton, ir, texto, cerrarModal, guardado, banco, pedir,
};
