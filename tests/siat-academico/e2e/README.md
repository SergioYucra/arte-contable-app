# Pruebas e2e del SIAT Académico

Recorren el simulador dentro de la app con un navegador real (Chromium, con Playwright) y
clics de verdad. Sirven para repetir la prueba completa cuando Max mande una versión nueva de
las pantallas o cuando se toque el módulo `app/Modules/SiatAcademico`.

No usan `package.json` ni agregan dependencias al proyecto: corren con el `node --test` que
trae Node y con un `playwright-core` que ya esté instalado en la máquina.

## Qué prueban

Son tres archivos. `simulador.e2e.cjs` (7 pruebas):

1. Quien no tiene membresía ve la invitación y no puede abrir la página, los archivos ni los datos.
2. El circuito del mes: facturar, confirmar compras, consolidar, presentar los formularios 200 y
   400 y ver el extracto. Al volver desde otro navegador encuentra el mismo avance.
3. Cada estudiante ve solo lo suyo: Beto no ve, no lee y no borra el ejercicio privado de Ana.
4. El docente publica un ejercicio y la estudiante lo ve; la estudiante no puede publicar ni
   escribir en el buzón.
5. Seguridad en el navegador: guardado sin token CSRF (419) y sin la marca de la vista (401), dos
   pestañas que no se pisan, "Salir" del simulador sin cerrar la app, y la sesión cerrada en otra
   pestaña que detiene el simulador.
6. Diseño, en computadora (1440 px) y en celular (390 px): "Gestión 2025" y "Gestión 2026" de la
   guía y los botones del pie de las ventanas no quedan pegados, y la pantalla de pagos anticipados
   no se sale por la derecha (ajustes de `resources/siat-academico/PARCHES.md`).
7. En el celular: la presentación no se sale del ancho y el simulador abre.

`funciones-extra.e2e.cjs` (7 pruebas): las funciones 51 a 57 de `docs/siat-academico/FUNCIONES.md`,
que aparecieron al comparar con el paquete original de Max. Mi Situación Tributaria, día de
práctica, historial de procesos, campanas del buzón con su contador, avances archivados y
"Retomar", direcciones directas y botón Atrás, y datos de usuario. Usa su propia cuenta
(`siat.e2e.ceci`) para no cambiar lo que suponen las otras pruebas.

`impresion.e2e.cjs` (2 pruebas): **lo que sale al imprimir**. Genera el PDF que saldría (con el
medio de impresión, como el navegador) y lo lee con el `pdfjs-dist` del proyecto. Nació el
20/12/2026, cuando la hoja del Balance de apertura salía en blanco sin que ninguna prueba lo
notara: las pruebas pulsaban "Imprimir" pero nunca miraban la hoja.

1. Simulador: extracto, certificado del RNC, constancia del RCV y certificación del F-200 tienen
   su contenido y ningún texto a menos de 5 mm del borde del papel; la factura y el documento del
   buzón salen en una sola hoja A4. Usa la cuenta `siat.e2e.beto` y le hace el circuito del mes.
2. Herramientas de la app: la hoja del Balance de apertura trae el balance, la empresa y
   "CUADRA", y la primera página trae los datos de la empresa (no solo el título). Esta prueba
   necesita que `public/build` esté compilado con el código actual.

Cada prueba falla también si hubo errores de la página, de la consola o respuestas 5xx del
servidor (salvo los estados que la prueba provoca a propósito).

## Cómo correrlas

Contra una copia **local o de prueba** de la app, nunca contra producción.

1. El servidor tiene que tener el simulador abierto a miembros (es lo que queda si `SIAT_ACADEMICO_ACCESO`
   no está en el `.env`) y la base migrada.
2. Preparar las cuentas de prueba (las crea o las reinicia y deja en cero su trabajo; se niega a
   correr con `APP_ENV=production`):

   ```
   php tests/siat-academico/e2e/preparar-cuentas.php
   ```

   Crea `siat.e2e.ana`, `siat.e2e.beto`, `siat.e2e.ceci` (con membresía), `siat.e2e.gratis` (sin membresía) y
   `siat.e2e.docente` (Admin), todas `@arte-contable.test`, con la clave de `SIAT_E2E_CLAVE`
   (por defecto `Siat-E2e-2026!`).

3. Correr la suite, indicando la dirección del servidor y dónde está `playwright-core`:

   ```
   SIAT_E2E_URL=http://localhost:8000 \
   PLAYWRIGHT_CORE=/ruta/a/node_modules/playwright-core \
   node --test --test-concurrency=1 "tests/siat-academico/e2e/*.e2e.cjs"
   ```

   Si `playwright-core` está instalado de forma global o en el proyecto, `PLAYWRIGHT_CORE` se
   puede omitir. Necesita su Chromium (`npx playwright install chromium` con la misma versión).

Tarda unos 6 minutos. Volver a correr el paso 2 antes de cada vuelta.

Hay pasos que esperan un tiempo fijo (por ejemplo, 1,5 s para el aviso de "Otra pestaña guardó
cambios"). Con un servidor lento fallan sin que haya un error en la app: con el servidor de PHP
sobre una carpeta de Windows montada en Docker, cada pedido tarda unos 2 s. Levantarlo con
`-d opcache.validate_timestamps=0 -d realpath_cache_size=4096K` (unos 0,3 s por pedido) y
reiniciarlo después de cambiar archivos PHP.

## Con SQLite en local

Con `DB_CONNECTION=sqlite` y `CACHE_STORE=database` (lo de `.env.example`), el contador de los
límites de pedidos vive en la base, y SQLite con PHP 8.3 no espera cuando otra escritura está en
curso: de vez en cuando un guardado del simulador puede fallar con 500 ("database is locked") y
el simulador muestra "No se pudo guardar. Pulsa para reintentar.". En producción (MySQL) no pasa,
porque MySQL hace esperar a la segunda escritura.

Para correr las pruebas en local sin esos fallos sueltos, levantar el servidor con
`CACHE_STORE=file`.
