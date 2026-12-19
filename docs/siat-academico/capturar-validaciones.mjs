// Captura cómo responde el servidor ORIGINAL de Max a datos válidos e inválidos, para comprobar
// que la copia en PHP (app/Modules/SiatAcademico/Services/SiatRules.php) acepta, rechaza y
// normaliza exactamente igual. Lo usa tests/Feature/SiatAcademico/RulesParityTest.php.
//
// Hace falta Node 24 (el original usa node:sqlite) y la carpeta del paquete de Max, que no está
// en este repositorio. Volver a correrlo cuando Max mande una versión nueva:
//
//   docker run --rm --network none \
//     -v "<carpeta del paquete de Max>:/paquete:ro" -v "<este repo>/docs/siat-academico:/captura:ro" \
//     node:24-slim node /captura/capturar-validaciones.mjs /paquete \
//     > tests/Fixtures/siat-academico/validaciones.json
//
// Cada caso guarda el TEXTO JSON que se envía (no el objeto), para que PHP lea los mismos bytes.

import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const paquete = resolve(process.argv[2] || '.');
const {abrirDatos, Rechazo} = await import(pathToFileURL(resolve(paquete, 'servidor/datos.mjs')));

const casos = [];
const clon = x => JSON.parse(JSON.stringify(x));
const veces = (texto, n) => texto.repeat(n);

// ---------------------------------------------------------------- ejercicios del banco
const fila = (side, day, doc, num, amount = 1000, base = amount) =>
  ({side, day, doc, num, name: 'Proveedor Uno', desc: 'Material de escritorio', amount, base});
const ejercicio = () => ({
  nit: '1', month: '11', title: 'Caso de Ana', summary: 'Compras y ventas de noviembre.', prior: 0,
  rows: [fila('buy', 5, '1023456021', '328', 20470), fila('sell', 12, '4567890', '1', 14590)],
});
// crudo: reemplazos de texto sobre el JSON ya armado, para números que JSON.stringify no escribe (5.0, 1e3).
function ej(nombre, cambiar, {docente = false, shared = false, sobre = {}, crudo = []} = {}) {
  const exercise = ejercicio();
  const resultado = cambiar ? cambiar(exercise) : undefined;
  const cuerpo = {shared, version: 0, exercise: resultado === undefined ? exercise : resultado, ...sobre};
  let texto = JSON.stringify(cuerpo);
  for (const [de, a] of crudo) texto = texto.replace(de, a);
  casos.push({nombre: 'ejercicio: ' + nombre, clase: 'ej', docente, texto});
}

ej('válido, privado de un estudiante');
ej('publicado por un estudiante', null, {shared: true});
ej('publicado por el docente', null, {docente: true, shared: true});
ej('sin facturas', e => { e.rows = []; });
ej('campos de más se descartan', e => { e.extra = '<b>x</b>'; e.rows[0].otro = 1; });
ej('día 31 en noviembre', e => { e.rows[0].day = 31; });
ej('día 30 en noviembre', e => { e.rows[0].day = 30; });
ej('día 31 en octubre', e => { e.month = '10'; e.rows[0].day = 31; });
ej('día 31 en diciembre', e => { e.month = '12'; e.rows[0].day = 31; });
ej('día 0', e => { e.rows[0].day = 0; });
ej('día como texto', e => { e.rows[0].day = '5'; });
ej('día con decimales', e => { e.rows[0].day = 5.5; });
ej('día escrito 5.0', null, {crudo: [['"day":5,', '"day":5.0,']]});
ej('día nulo', e => { e.rows[0].day = null; });
ej('lado desconocido', e => { e.rows[0].side = 'other'; });
ej('documento con letras y guion', e => { e.rows[0].doc = 'A-123b'; });
ej('documento con espacio', e => { e.rows[0].doc = '12 34'; });
ej('documento con punto', e => { e.rows[0].doc = '12.34'; });
ej('documento de 23', e => { e.rows[0].doc = veces('1', 23); });
ej('documento de 24', e => { e.rows[0].doc = veces('1', 24); });
ej('documento vacío', e => { e.rows[0].doc = ''; });
ej('documento con ñ', e => { e.rows[0].doc = 'ñ12'; });
ej('documento rodeado de espacios', e => { e.rows[0].doc = ' 123 '; });
ej('número cero', e => { e.rows[0].num = '0'; });
ej('número con ceros a la izquierda', e => { e.rows[0].num = '007'; });
ej('número de 13', e => { e.rows[0].num = veces('9', 13); });
ej('número de 14', e => { e.rows[0].num = veces('9', 14); });
ej('número con letras', e => { e.rows[0].num = '12a'; });
ej('número con salto de línea', e => { e.rows[0].num = '12\n'; });
ej('número como número', e => { e.rows[0].num = 12; });
ej('número con signo', e => { e.rows[0].num = '-5'; });
ej('compra repetida con otra mayúscula', e => { e.rows = [fila('buy', 1, 'abc', '7'), fila('buy', 2, 'ABC', '7')]; });
ej('compra repetida con ceros a la izquierda', e => { e.rows = [fila('buy', 1, 'abc', '7'), fila('buy', 2, 'abc', '007')]; });
ej('compras con el mismo número y otro documento', e => { e.rows = [fila('buy', 1, 'abc', '7'), fila('buy', 2, 'abd', '7')]; });
ej('venta repetida aunque cambie el documento', e => { e.rows = [fila('sell', 1, '111', '7'), fila('sell', 2, '222', '7')]; });
ej('compra y venta con el mismo número', e => { e.rows = [fila('buy', 1, '111', '7'), fila('sell', 2, '111', '7')]; });
ej('nombre de 100', e => { e.rows[0].name = veces('a', 100); });
ej('nombre de 101', e => { e.rows[0].name = veces('a', 101); });
ej('nombre con 50 emojis (100 unidades)', e => { e.rows[0].name = veces('😀', 50); });
ej('nombre con 51 emojis (102 unidades)', e => { e.rows[0].name = veces('😀', 51); });
ej('nombre solo espacios', e => { e.rows[0].name = '   '; });
ej('nombre rodeado de espacios duros', e => { e.rows[0].name = '\u00a0\u2003Ana\ufeff\u3000'; });
ej('nombre con tabulación', e => { e.rows[0].name = 'Ana\tLuz'; });
ej('nombre con etiquetas', e => { e.rows[0].name = '<img src=x onerror=alert(1)>'; });
ej('nombre con acentos', e => { e.rows[0].name = 'Señora Ñandú & Cía. "La Paz"'; });
ej('descripción de 200', e => { e.rows[0].desc = veces('d', 200); });
ej('descripción de 201', e => { e.rows[0].desc = veces('d', 201); });
ej('importe cero', e => { e.rows[0].amount = 0; e.rows[0].base = 0; });
ej('importe negativo', e => { e.rows[0].amount = -5; e.rows[0].base = 0; });
ej('importe máximo', e => { e.rows[0].amount = 99999999999; e.rows[0].base = 1; });
ej('importe sobre el máximo', e => { e.rows[0].amount = 100000000000; e.rows[0].base = 1; });
ej('importe como texto', e => { e.rows[0].amount = '1000'; });
ej('importe escrito 1e3', null, {crudo: [['"amount":20470,"base":20470', '"amount":1e3,"base":1000']]});
ej('importe con decimales', e => { e.rows[0].amount = 10.5; e.rows[0].base = 1; });
ej('base mayor que el importe', e => { e.rows[0].base = e.rows[0].amount + 1; });
ej('base cero', e => { e.rows[0].base = 0; });
ej('base negativa', e => { e.rows[0].base = -1; });
ej('contribuyente 6', e => { e.nit = '6'; });
ej('contribuyente 5', e => { e.nit = '5'; });
ej('contribuyente como número', e => { e.nit = 1; });
ej('mes 9', e => { e.month = '9'; });
ej('mes como número', e => { e.month = 11; });
ej('título vacío', e => { e.title = ''; });
ej('título de 100', e => { e.title = veces('t', 100); });
ej('título de 101', e => { e.title = veces('t', 101); });
ej('título con salto de línea', e => { e.title = 'Caso\nde Ana'; });
ej('consigna de varias líneas', e => { e.summary = 'Línea 1\r\nLínea 2\n\tCon sangría'; });
ej('consigna con carácter de control', e => { e.summary = 'Hola\u0007'; });
ej('consigna de 5000', e => { e.summary = veces('s', 5000); });
ej('consigna de 5001', e => { e.summary = veces('s', 5001); });
ej('consigna vacía', e => { e.summary = ' \n '; });
ej('saldo anterior negativo', e => { e.prior = -1; });
ej('saldo anterior con decimales', e => { e.prior = 2.5; });
ej('saldo anterior ausente', e => { delete e.prior; });
ej('150 facturas', e => { e.rows = Array.from({length: 150}, (_, i) => fila('buy', 1, 'D' + i, '1')); });
ej('151 facturas', e => { e.rows = Array.from({length: 151}, (_, i) => fila('buy', 1, 'D' + i, '1')); });
ej('facturas como objeto', e => { e.rows = {0: fila('buy', 1, 'a', '1')}; });
ej('una factura que no es objeto', e => { e.rows = ['x']; });
ej('una factura nula', e => { e.rows = [null]; });
ej('ejercicio como lista', () => []);
ej('ejercicio nulo', () => null);
ej('versión 1 sin identificador', null, {sobre: {version: 1}});
ej('identificador con versión 0', null, {sobre: {id: '11111111-2222-3333-4444-555555555555'}});
ej('identificador nulo', null, {sobre: {id: null}});
ej('identificador inexistente', null, {sobre: {id: '11111111-2222-3333-4444-555555555555', version: 3}});
ej('identificador mal formado', null, {sobre: {id: 'ABC', version: 3}});
ej('publicar como texto', null, {sobre: {shared: 'true'}});
ej('versión negativa', null, {sobre: {version: -1}});
ej('versión con decimales', null, {sobre: {version: 0.5}});
casos.push({nombre: 'ejercicio: cuerpo nulo', clase: 'ej', docente: false, texto: 'null'});
casos.push({nombre: 'ejercicio: cuerpo lista', clase: 'ej', docente: false, texto: '[]'});
casos.push({nombre: 'ejercicio: cuerpo texto', clase: 'ej', docente: false, texto: '"hola"'});

// ---------------------------------------------------------------- casos del buzón
const aviso = () => ({
  nit: '1', type: 'AVISO', subject: 'Recordatorio de vencimiento', source: 'Gerencia Distrital La Paz',
  form: '', period: '', amount: null, act: '', sent: '2026-11-10T09:00', expires: '', state: 'No leído',
  text: 'Texto del aviso.', decision: '', prompt: '',
});
const acto = () => ({
  ...aviso(), type: 'VC', subject: 'Vista de cargo', form: '200', period: 'Noviembre 2026', amount: 1500,
  act: '2026-11-05T08:30', expires: '2026-11-30T23:59', state: 'Notificado',
  decision: 'Se determina un adeudo.', prompt: '¿Qué plazo tiene para responder?',
});
function bz(nombre, base, cambiar, {docente = true, shared = false, crudo = []} = {}) {
  const item = base();
  const resultado = cambiar ? cambiar(item) : undefined;
  let texto = JSON.stringify({shared, version: 0, item: resultado === undefined ? item : resultado});
  for (const [de, a] of crudo) texto = texto.replace(de, a);
  casos.push({nombre: 'buzón: ' + nombre, clase: 'bz', docente, texto});
}

bz('aviso válido en borrador', aviso);
bz('aviso publicado', aviso, null, {shared: true});
bz('aviso guardado por un estudiante', aviso, null, {docente: false});
bz('aviso con fecha de acto', aviso, i => { i.act = '2026-11-01T08:00'; });
bz('aviso con vencimiento', aviso, i => { i.expires = '2026-12-01T08:00'; });
bz('aviso leído', aviso, i => { i.state = 'Leído'; });
bz('aviso notificado', aviso, i => { i.state = 'Notificado'; });
bz('aviso vencido', aviso, i => { i.state = 'Vencido'; });
bz('acto válido', acto);
bz('acto sin fecha de acto', acto, i => { i.act = ''; });
bz('acto con fecha de acto nula', acto, i => { i.act = null; });
bz('acto posterior al envío', acto, i => { i.act = '2026-11-11T08:00'; });
bz('acto a la misma hora del envío', acto, i => { i.act = i.sent; });
bz('vencimiento anterior al envío', acto, i => { i.expires = '2026-11-09T08:00'; });
bz('vencimiento igual al envío', acto, i => { i.expires = i.sent; });
bz('acto sin vencimiento', acto, i => { i.expires = ''; });
bz('vencido sin vencimiento', acto, i => { i.state = 'Vencido'; i.expires = ''; });
bz('vencido con vencimiento', acto, i => { i.state = 'Vencido'; });
bz('acto leído', acto, i => { i.state = 'Leído'; });
for (const tipo of ['VC', 'AISC', 'RD', 'RS', 'PIET', 'AM', 'RAR', 'RFS', 'RA', 'ACC']) bz('tipo ' + tipo, acto, i => { i.type = tipo; });
bz('tipo desconocido', acto, i => { i.type = 'XX'; });
bz('tipo en minúsculas', acto, i => { i.type = 'vc'; });
bz('tipo con etiqueta', acto, i => { i.type = '<b>VC</b>'; });
bz('estado en minúsculas', aviso, i => { i.state = 'no leído'; });
bz('estado sin acento', aviso, i => { i.state = 'No leido'; });
bz('estado con etiqueta', aviso, i => { i.state = '<i>Leído</i>'; });
bz('fecha 30 de febrero', aviso, i => { i.sent = '2026-02-30T10:00'; });
bz('fecha 29 de febrero de 2028', aviso, i => { i.sent = '2028-02-29T10:00'; });
bz('fecha 29 de febrero de 2026', aviso, i => { i.sent = '2026-02-29T10:00'; });
bz('fecha con mes 13', aviso, i => { i.sent = '2026-13-01T10:00'; });
bz('fecha con mes 00', aviso, i => { i.sent = '2026-00-10T10:00'; });
bz('fecha con día 00', aviso, i => { i.sent = '2026-11-00T10:00'; });
bz('fecha con hora 24', aviso, i => { i.sent = '2026-11-10T24:00'; });
bz('fecha con minuto 60', aviso, i => { i.sent = '2026-11-10T10:60'; });
bz('fecha con espacio', aviso, i => { i.sent = '2026-11-10 09:00'; });
bz('fecha con hora de un dígito', aviso, i => { i.sent = '2026-11-10T9:00'; });
bz('fecha con segundos', aviso, i => { i.sent = '2026-11-10T09:00:00'; });
bz('fecha con salto de línea', aviso, i => { i.sent = '2026-11-10T09:00\n'; });
bz('fecha del año 0050', aviso, i => { i.sent = '0050-01-01T00:00'; });
bz('fecha del año 9999', aviso, i => { i.sent = '9999-12-31T23:59'; });
bz('fecha ausente', aviso, i => { delete i.sent; });
bz('asunto de 130', aviso, i => { i.subject = veces('a', 130); });
bz('asunto de 131', aviso, i => { i.subject = veces('a', 131); });
bz('asunto vacío', aviso, i => { i.subject = ''; });
bz('asunto con salto de línea', aviso, i => { i.subject = 'Uno\nDos'; });
bz('origen de 78', aviso, i => { i.source = veces('o', 78); });
bz('origen de 79', aviso, i => { i.source = veces('o', 79); });
bz('formulario de 24', aviso, i => { i.form = veces('f', 24); });
bz('formulario de 25', aviso, i => { i.form = veces('f', 25); });
bz('formulario ausente', aviso, i => { delete i.form; });
bz('período de 34', aviso, i => { i.period = veces('p', 34); });
bz('período de 35', aviso, i => { i.period = veces('p', 35); });
bz('texto de 1600', aviso, i => { i.text = veces('x', 1600); });
bz('texto de 1601', aviso, i => { i.text = veces('x', 1601); });
bz('texto de varias líneas', aviso, i => { i.text = 'Uno\nDos\r\nTres'; });
bz('texto con carácter de control', aviso, i => { i.text = 'Uno\u0001'; });
bz('resolución de 850', acto, i => { i.decision = veces('r', 850); });
bz('resolución de 851', acto, i => { i.decision = veces('r', 851); });
bz('pregunta de 220', acto, i => { i.prompt = veces('q', 220); });
bz('pregunta de 221', acto, i => { i.prompt = veces('q', 221); });
bz('pregunta con salto de línea', acto, i => { i.prompt = 'a\nb'; });
bz('importe ausente', acto, i => { delete i.amount; });
bz('importe cero', acto, i => { i.amount = 0; });
bz('importe como texto', acto, i => { i.amount = 'x'; });
bz('importe negativo', acto, i => { i.amount = -1; });
bz('importe escrito 12.0', acto, null, {crudo: [['"amount":1500', '"amount":12.0']]});
bz('importe falso', acto, i => { i.amount = false; });
bz('contribuyente 0', aviso, i => { i.nit = '0'; });
const anexo = (columnas, filas) => ({
  title: 'Detalle del adeudo',
  head: Array.from({length: columnas}, (_, i) => 'Col ' + (i + 1)),
  rows: Array.from({length: filas}, (_, f) => Array.from({length: columnas}, (_, c) => 'F' + f + 'C' + c)),
});
bz('anexo de 2 columnas y 1 fila', acto, i => { i.annex = anexo(2, 1); });
bz('anexo de 4 columnas y 9 filas', acto, i => { i.annex = anexo(4, 9); });
bz('anexo de 1 columna', acto, i => { i.annex = anexo(1, 1); });
bz('anexo de 5 columnas', acto, i => { i.annex = anexo(5, 1); });
bz('anexo sin filas', acto, i => { i.annex = anexo(2, 0); });
bz('anexo de 10 filas', acto, i => { i.annex = anexo(2, 10); });
bz('anexo con una fila más corta', acto, i => { i.annex = anexo(3, 2); i.annex.rows[1].pop(); });
bz('anexo con celda de 18', acto, i => { i.annex = anexo(2, 1); i.annex.rows[0][0] = veces('c', 18); });
bz('anexo con celda de 19', acto, i => { i.annex = anexo(2, 1); i.annex.rows[0][0] = veces('c', 19); });
bz('anexo con celda vacía', acto, i => { i.annex = anexo(2, 1); i.annex.rows[0][0] = ''; });
bz('anexo con celda numérica', acto, i => { i.annex = anexo(2, 1); i.annex.rows[0][0] = 5; });
bz('anexo con cabecera vacía', acto, i => { i.annex = anexo(2, 1); i.annex.head[0] = ''; });
bz('anexo con título de 58', acto, i => { i.annex = anexo(2, 1); i.annex.title = veces('t', 58); });
bz('anexo con título de 59', acto, i => { i.annex = anexo(2, 1); i.annex.title = veces('t', 59); });
bz('anexo sin título', acto, i => { i.annex = anexo(2, 1); delete i.annex.title; });
bz('anexo con fila que no es lista', acto, i => { i.annex = anexo(2, 1); i.annex.rows[0] = {0: 'a', 1: 'b'}; });
bz('anexo falso', acto, i => { i.annex = false; });
bz('anexo cero', acto, i => { i.annex = 0; });
bz('anexo texto vacío', acto, i => { i.annex = ''; });
bz('anexo nulo', acto, i => { i.annex = null; });
bz('anexo texto', acto, i => { i.annex = 'x'; });
bz('anexo texto cero', acto, i => { i.annex = '0'; });
bz('anexo lista vacía', acto, i => { i.annex = []; });
bz('anexo objeto vacío', acto, i => { i.annex = {}; });
bz('anexo verdadero', acto, i => { i.annex = true; });
bz('anexo en un aviso', aviso, i => { i.annex = anexo(2, 1); });
bz('caso como lista', aviso, () => []);
bz('caso nulo', aviso, () => null);

// ---------------------------------------------------------------- avance del estudiante
const periodo = (nit, mes) => ({buy: [], sell: [], forms: {200: {}, 400: {}}, practice: {exercise: {nit, month: mes}}});
const perfil = nit => ({
  version: 1, month: '11', favs: [],
  periods: {10: periodo(nit, '10'), 11: periodo(nit, '11'), 12: periodo(nit, '12')},
});
const estado = () => ({active: '1', profiles: {1: perfil('1')}});
function av(nombre, cambiar, {version = 0, crudo = []} = {}) {
  const state = estado();
  const resultado = cambiar ? cambiar(state) : undefined;
  let texto = JSON.stringify({version, state: resultado === undefined ? state : resultado});
  for (const [de, a] of crudo) texto = texto.replace(de, a);
  casos.push({nombre: 'avance: ' + nombre, clase: 'avance', docente: false, texto});
}

av('válido con un contribuyente');
av('sin contribuyentes todavía', s => { s.profiles = {}; });
av('con los cinco contribuyentes', s => { for (const n of ['2', '3', '4', '5']) s.profiles[n] = perfil(n); s.active = '4'; });
av('contribuyente activo 9', s => { s.active = '9'; });
av('contribuyente activo ausente', s => { delete s.active; });
av('contribuyente activo como número', s => { s.active = 1; });
av('perfil del contribuyente 6', s => { s.profiles[6] = perfil('6'); });
av('perfil con clave 01', s => { s.profiles = {'01': perfil('01')}; });
av('perfil con versión 2', s => { s.profiles[1].version = 2; });
av('perfil con versión como texto', s => { s.profiles[1].version = '1'; });
av('perfil con versión escrita 1.0', null, {crudo: [['"version":1,"month"', '"version":1.0,"month"']]});
av('perfil nulo', s => { s.profiles[1] = null; });
av('períodos como lista', s => { s.profiles[1].periods = []; });
av('favoritos como objeto', s => { s.profiles[1].favs = {}; });
av('favoritos con datos', s => { s.profiles[1].favs = ['rcv', 'facturacion']; });
av('mes del perfil 9', s => { s.profiles[1].month = '9'; });
av('falta diciembre', s => { delete s.profiles[1].periods[12]; });
av('compras como objeto', s => { s.profiles[1].periods[11].buy = {}; });
av('ventas ausentes', s => { delete s.profiles[1].periods[11].sell; });
av('formularios sin el 400', s => { delete s.profiles[1].periods[11].forms[400]; });
av('formulario 200 como lista', s => { s.profiles[1].periods[11].forms[200] = []; });
av('formularios nulos', s => { s.profiles[1].periods[11].forms = null; });
av('formularios como texto', s => { s.profiles[1].periods[11].forms = 'x'; });
av('ejercicio de otro contribuyente', s => { s.profiles[1].periods[11].practice.exercise.nit = '2'; });
av('ejercicio de otro mes', s => { s.profiles[1].periods[11].practice.exercise.month = '12'; });
av('práctica ausente', s => { delete s.profiles[1].periods[11].practice; });
av('práctica como texto', s => { s.profiles[1].periods[11].practice = 'x'; });
av('ejercicio nulo', s => { s.profiles[1].periods[11].practice.exercise = null; });
av('contenido libre se conserva', s => {
  const p = s.profiles[1];
  p.night = true; p.nota = '  con espacios  '; p.vacio = ''; p.nada = null; p.decimal = 0.1; p.grande = 1e21;
  p.html = '</script><script>alert(1)</script> & <b>'; p.unicode = 'Ñandú 😀 \u2028 "comillas"';
  p.objetoVacio = {}; p.listaVacia = []; p.anidado = {a: {b: {c: [1, {d: {}}]}}};
  p.periods[11].buy = [{id: 1, tipo: '', importe: 20470}]; p.periods[11].forms[200] = {c13: 100, presentada: false};
});
av('estado como lista', () => []);
av('estado nulo', () => null);
av('perfiles como lista', s => { s.profiles = []; });
av('versión del avance negativa', null, {version: -1});
av('versión del avance como texto', null, {version: 'a'});
av('versión 3 sin haber guardado antes', null, {version: 3});
casos.push({nombre: 'avance: cuerpo nulo', clase: 'avance', docente: false, texto: 'null'});
casos.push({nombre: 'avance: cuerpo sin estado', clase: 'avance', docente: false, texto: '{"version":0}'});

// ---------------------------------------------------------------- respuesta del original
const db = abrirDatos(':memory:');
const salida = casos.map((caso, i) => {
  const cuenta = {sub: 'cuenta-' + i, docente: caso.docente};
  let esperado;
  try {
    const x = JSON.parse(caso.texto);
    if (caso.clase === 'avance') {
      const r = db.guardarAvance(cuenta, x);
      esperado = {version: r.version, datos: db.leer(cuenta).state};
    } else {
      const r = db.guardar(cuenta, caso.clase, x);
      esperado = {version: r.version, shared: r.shared, datos: r[caso.clase === 'ej' ? 'exercise' : 'item']};
    }
  } catch (e) {
    if (!(e instanceof Rechazo)) throw e;
    esperado = {status: e.status, error: e.message};
  }
  return {...caso, esperado};
});
db.close();
process.stdout.write(JSON.stringify(salida, null, 1) + '\n');
