# SIAT Académico: revisión del paquete del cliente y propuesta de integración

**Para:** equipo de desarrollo de El Arte de la Contabilidad
**Fecha:** 17 de diciembre de 2026
**Paquete revisado:** `SIAT-Academico-Windows`, entregado por Max el 17/12/2026

## Resumen

- El simulador **funciona**. Lo probamos en un navegador real con clics: facturar, registrar y
  confirmar compras, consolidar, presentar los formularios 200 y 400, extracto, buzón, banco de
  ejercicios, cuentas de estudiante y de docente. Hubo cero errores de JavaScript.
- Está hecho en **Node.js 24, no en PHP**. Todo el simulador corre en el navegador; el servidor
  solo guarda datos (7 rutas, 2 tablas).
- **Escaneo de seguridad limpio**: sin código oculto, sin llamadas a otros servidores y sin
  dependencias externas.
- **Recomendación:** meterlo en la app como módulo `/siat-academico`, dejar sus pantallas tal
  cual y reescribir en Laravel solo su servidor chico. Usa nuestro inicio de sesión, la membresía
  y los roles que ya existen.
- Antes de lanzar, Max tiene que responder sobre todo por los **logos de Impuestos Nacionales**,
  **quién entra** y la **confirmación de los ejercicios**. Ver
  [PREGUNTAS-CLIENTE.md](PREGUNTAS-CLIENTE.md).
- Lo que hay que traer y la lista completa de tareas están en las secciones 6 y 7.
- **Estado al 18/12/2026:** el equipo dio el visto bueno y el módulo ya está hecho en la rama
  `propuesta/siat-academico`. Cómo quedó, cómo se despliega y cómo se actualiza: sección 9.

## 1. Qué mandó el cliente

| Parte | Archivos | Qué es |
| --- | --- | --- |
| Pantallas | `app/lab.html` + 17 archivos en `public/` | Todo el simulador: vistas, cálculos, PDF y Excel. JavaScript clásico sin librerías. |
| Servidor | `servidor/http.mjs`, `servidor/datos.mjs` (unas 325 líneas) | Sesión, guardar avance, banco de ejercicios y buzón, sobre SQLite. |
| Conexión | `integracion/puente.mjs` y ejemplos | Pensado para instalarlo en `siat.elartecontable.com` y entrar con un pase de un solo uso. |
| Demo y pruebas | `demo.mjs`, `tests/` | Demo con 4 cuentas (estudiante A, estudiante B, docente, gratuita). |
| Documentos | `LEEME.md`, `docs/INSTALACION.md`, `docs/PRUEBAS.md`, PDF de 2 páginas | Guía de instalación y lista de 16 comprobaciones de aceptación. |

Tamaño: 76 archivos, 1,7 MB. Imágenes: 21 PNG. Fuentes: DM Sans y Roboto (licencia OFL).

## 2. Escaneo de seguridad

Se leyó cada archivo y se buscaron patrones peligrosos en todo el paquete.

| Comprobación | Resultado |
| --- | --- |
| `eval`, `new Function`, temporizadores con texto | No hay |
| Llamadas a otros servidores (analítica, CDN, rastreadores) | No hay. Solo pide datos a su propio servidor. |
| Código ofuscado o cadenas codificadas largas | No hay |
| Lectura de cookies o almacenamiento del navegador | No hay. Tampoco usa `localStorage`. |
| Dependencias de terceros | Ninguna. Solo módulos propios de Node. |
| Sumas de verificación (`SHA256SUMS.txt`) | Las 72 coinciden; ningún archivo fue alterado después de empaquetarlo. |
| PDF y SVG | Sin JavaScript, sin acciones automáticas, sin enlaces externos. |
| `ABRIR-SIAT.cmd` y `soporte/iniciar.mjs` | Solo buscan Node 24 y abren `http://127.0.0.1:8421`. |

**Calidad del servidor:** buena. Valida cada campo con listas cerradas y largos máximos, pone
límites de tamaño, usa control de versión (rechaza con 409 si otra pestaña guardó antes) y manda
cabeceras de seguridad estrictas (`script-src 'self'`, `frame-ancestors`).

**Puntos a cuidar al pasarlo a Laravel** (hoy no se pueden explotar):
- Algunos campos se pintan en pantalla sin escapar, porque confían en que el servidor ya los
  validó: número de factura (`num`), estado y tipo de los avisos del buzón, versión y totales
  del banco. **Las validaciones de `servidor/datos.mjs` hay que copiarlas una por una**, con las
  mismas listas y expresiones regulares. Si se aflojan, esos campos quedan expuestos.
- El panel "Casos del buzón" muestra botones de editar en casos de otro docente. El servidor los
  rechaza, así que no es un problema con un solo docente.
- El avance de cada estudiante se envía completo en cada guardado (todos sus contribuyentes), con
  tope de 4 MB.

## 3. Prueba en vivo

**Cómo:**
- `npm test` corrió dentro de un contenedor Docker `node:24-slim` (Node 24.24.0), sin red y con
  la carpeta en solo lectura. Resultado: los 3 grupos de pruebas de cálculo y las 10 pruebas de
  integración pasan.
- La demo corrió en el mismo tipo de contenedor. Se recorrió con Chromium (Playwright): 81 pasos
  con clics reales, 4 cuentas y escritorio y celular.
- En todo el recorrido no hubo errores de JavaScript. El único aviso en la consola es el 403
  esperado de la cuenta gratuita.

| Parte | Resultado en vivo | Captura |
| --- | --- | --- |
| Portada tipo Oficina Virtual, favoritos, buscador | Funciona | [01](capturas/01-portada.png) |
| Guía de práctica: 5 contribuyentes ficticios, 3 meses, 8 pasos | Funciona | [02](capturas/02-guia.png) |
| Facturación: habilitar, alta de producto, emitir factura | Funciona. Valida campos obligatorios, que el producto sea de la actividad elegida, que haya cliente y que el mes no esté consolidado. | [03](capturas/03-factura-emitida.png) |
| PDF de la factura | Se descarga y se ve bien: totales, monto en letras y aviso "sin validez tributaria". El QR es decorativo. | [04](capturas/04-factura-pdf.png) |
| Compras (RCV): buscar, confirmar, descargar Excel y CSV | Funciona. Antes de confirmar exige elegir el tipo de cada compra. El .xlsx abre como Excel válido. | [05](capturas/05-confirmar-pide-tipo.png) |
| Consolidación y constancia | Funciona. Si la clasificación no coincide con la del ejercicio muestra una "Pista de práctica". Constancia en PDF de 2 páginas. | [06](capturas/06-consolidacion-pista.png) |
| Formularios 200 (IVA) y 400 (IT) | Funciona: vista previa como borrador y presentación con "Declaración registrada" y saldo simulado | [07](capturas/07-f200-borrador.png) |
| Extracto tributario | Funciona. Muestra las órdenes presentadas y valores fijos de UFV, dólar y salario mínimo. | [08](capturas/08-extracto.png) |
| Buzón: notificaciones, documento y PDF | Funciona | [09](capturas/09-buzon-pdf.png) |
| Opciones no terminadas | Muestran "Este módulo está en desarrollo" o controles apagados (FAP, trámites, rectificaciones, carga masiva, modificar RNC, etc.) | [10](capturas/10-en-desarrollo.png) |
| Banco: el estudiante A crea "Caso de Ana" | Funciona. Solo puede guardarlo en privado; no ve botón de publicar. | [11](capturas/11-mis-ejercicios.png) |
| El estudiante B no ve el caso de A | Comprobado | - |
| El docente publica un ejercicio y A y B lo ven en "Del docente" | Comprobado | - |
| Panel del docente "Casos del buzón" | Funciona | [12](capturas/12-docente-casos-buzon.png) |
| Cuenta gratuita | Queda fuera: "Este módulo requiere una suscripción activa." | [13](capturas/13-cuenta-gratuita.png) |
| Guardado en la cuenta | Aparece "Guardado en mi cuenta". Al entrar de nuevo en otra sesión del navegador se recupera el avance (contribuyente y producto). | - |
| Celular (390 px) | Se adapta. Las tablas anchas se desplazan de lado. | [14](capturas/14-celular.png) |

**No recorrido en vivo** (solo lo cubren las pruebas del paquete): formulario 610 con anexo 110,
formulario 500 completo, pago simulado, anulación y reversión de facturas.

**Lo que no existe en ninguna parte:**
- Que el docente vea o califique el trabajo de un estudiante, o una lista de estudiantes.
- Código QR, CUF o código de control reales.
- Leer archivos Excel. Solo se puede pegar desde Excel.
- Borrar casos del buzón. Solo se retiran.
- "RC-IVA Dependientes": es solo el nombre del menú; el cálculo es el de contribuyente directo.

## 4. Qué quiso hacer la IA

- Imitar la Oficina Virtual Tributaria completa. Terminó de verdad el circuito mensual (compras,
  ventas, consolidación, IVA, IT y extracto), más el IUE anual y el RC-IVA trimestral. El resto
  del menú quedó como aviso.
- Dos tipos de cuenta: **estudiante** (practica y guarda ejercicios privados) y **docente** (lo
  mismo, más publicar ejercicios y avisos para todos).
- Que cada estudiante recupere su trabajo al volver, aunque varios practiquen con el mismo
  contribuyente ficticio.
- Instalarlo aparte, en un subdominio, para no tocar la biblioteca.
- Datos fijos en el código: octubre a diciembre de 2026, 5 contribuyentes, salario mínimo
  Bs 3.300 (el mismo que usa nuestra calculadora RC-IVA para 2026, DS 5516), UFV 3,39327 y
  dólar 11,91.
- Usa imágenes con los **logos de Impuestos Nacionales, SIAT y Oficina Virtual Tributaria** en la
  portada y en los menús. El aviso "simulación sin validez tributaria" va en el pie de página y en
  los PDF, no arriba.

## 5. Propuesta de integración

**Módulo `SiatAcademico` dentro de la app, en `/siat-academico`.** Las pantallas del cliente se
usan sin cambios; solo se reescribe en Laravel su servidor.

Por qué:
- Producción es hosting compartido con PHP y MySQL (así lo indican `.env.example` y las
  revisiones anteriores). Ahí no corre un servicio de Node 24. **Falta confirmarlo.**
- Dentro de la app sobra todo el sistema de pases. Ya tenemos inicio de sesión (también con
  Google), membresía y roles.
- El servidor a reescribir es chico: 7 rutas y 2 tablas, y sus pruebas sirven de guía.
- Si Max saca otra versión con su IA, se reemplaza la carpeta de pantallas. Solo se toca un
  archivo suyo (`cuenta.js`, para las rutas y el token CSRF).

Descartado:
- **Instalarlo aparte como vino.** Necesita un servidor con Node, otra base de datos y otros
  respaldos, y de todos modos hay que programar el puente en Laravel.
- **Rehacer las pantallas en Vue.** Son unas 25 a 30 pantallas con todo el estado en variables
  globales: semanas de trabajo, y ya no se podrían recibir versiones nuevas del cliente.

Sobre "no poblar nuestra base": son 2 tablas con prefijo `siat_` (una fila por estudiante para el
avance y una por ejercicio o aviso). Se puede usar una conexión de base configurable para
moverlas a otra base después sin tocar código.

### Roles

| Simulador | En nuestra app |
| --- | --- |
| Estudiante con acceso | Membresía vigente (`User::hasActiveSubscription()`, `app/Models/User.php:142`) o personal administrativo |
| Docente | El personal administrativo (`manage-users`: SuperAdmin y Admin). El administrador ve lo de estudiante y lo de docente; el estudiante solo lo suyo. Se descartó el permiso nuevo `manage-siat`: ver sección 9. |
| Cuenta gratuita | Página que explica el módulo y lleva a la membresía |

## 6. Qué se debe traer

La lista por funciones (qué se trae, qué no y qué lo reemplaza), con capturas y casillas para ir
verificando, está en [FUNCIONES.md](FUNCIONES.md). Esta sección es el detalle técnico por archivo.

### Del paquete del cliente a la app

| Del paquete | A dónde va | Cómo |
| --- | --- | --- |
| `app/lab.html` y `public/` (17 .js y 7 .css) | `resources/siat-academico/` | Tal cual. Solo se parcha `cuenta.js`, y el cambio se anota en `PARCHES.md`. |
| `public/recursos/` (21 imágenes), `marca.svg`, `lapaz.svg` | `resources/siat-academico/` | Tal cual, o reemplazadas si se cambian los logos oficiales. |
| `public/fonts/` (DM Sans y Roboto) con sus licencias | `resources/siat-academico/fonts/` | Tal cual. Las licencias OFL se conservan junto a las fuentes. |
| `SHA256SUMS.txt` | `resources/siat-academico/` | Para comprobar que nadie cambió las pantallas fuera de lo anotado. |
| Reglas de `servidor/datos.mjs` | Servicio y FormRequests del módulo | Reescritas en PHP con las mismas validaciones, límites, cupos y control de versión. |
| Cabeceras de `servidor/http.mjs` | Respuestas del módulo | Las mismas cabeceras de seguridad. |
| `tests/integracion.test.mjs` | `tests/Feature/SiatAcademico/` | Traducida a PHPUnit. |
| `tests/practica.cjs`, `facturacion.cjs`, `tributos.cjs` | `tests/siat-academico/` | Tal cual, apuntando a la copia del repo. |
| `docs/PRUEBAS.md` | `docs/siat-academico/` | Como guion de aceptación antes de abrirlo a estudiantes. |
| Ejercicios base, casos del buzón y facturas precargadas | Ya vienen dentro de las pantallas | Se traen tal cual, pero **Max los tiene que confirmar** antes de publicar. |

### Lo que no se trae

| Del paquete | Por qué |
| --- | --- |
| `integracion/puente.mjs`, `rutas-ejemplo.mjs`, `ejemplo.env`, `nginx.conf.ejemplo` | El puente no hace falta: el simulador vive dentro de la app y usa su sesión. |
| `produccion.mjs`, `servidor/` como programa de Node, base SQLite | Los reemplaza Laravel con la base MySQL de la app. |
| `integracion/respaldo.mjs` | Las tablas `siat_` entran en el respaldo normal de la base. |
| `demo.mjs`, `ABRIR-SIAT.cmd`, `soporte/` | Solo sirven para la demo en Windows. |
| `LEEME.md`, `docs/INSTALACION.md`, PDF de la reunión | Quedan como referencia; no se instalan. |

### Lo que Max tiene que entregarnos

| Qué | Para qué |
| --- | --- |
| Respuestas a las preguntas obligatorias | Acceso, logos, docentes, opciones en desarrollo y datos fijos definen cómo se arma el módulo. |
| Confirmación de los ejercicios base, de los casos del buzón y de las facturas precargadas | Son lo que verán todos los estudiantes. Si pide correcciones, se aplican antes de publicar. |
| Sus ejercicios propios, si ya tiene creados | Se cargan con el importador del docente como borradores; Max los revisa y recién entonces se publican. |
| Logos propios, si se cambian los oficiales | Para reemplazar las imágenes de Impuestos Nacionales, SIAT y Oficina Virtual. |
| Revisión de un contador de los cálculos señalados | Formulario 610, formulario 500, sucursales y vencimientos. |
| Cómo y cada cuánto enviará versiones nuevas | Para definir el procedimiento de actualización. |

## 7. Qué se debe realizar

Lista completa para ir marcando. Las tareas de "Contenido" dependen de lo que responda Max.

**A. Antes de programar**
- [x] 1. Confirmar con el equipo los cuatro puntos de la sección 8. *Visto bueno del 18/12/2026.*
- [ ] 2. Recibir las respuestas obligatorias de Max. *Lista cuando están respondidas al menos las de acceso, logos y ejercicios.*

**B. Módulo y acceso**
- [x] 3. Crear `app/Modules/SiatAcademico` con su proveedor (rutas, migraciones y límite de pedidos), igual que el de protección de libros, y registrarlo en `bootstrap/providers.php`. *Las rutas aparecen en `php artisan route:list`.*
- [x] 4. Copiar las pantallas a `resources/siat-academico/` sin cambios, con `SHA256SUMS.txt`, `VERSION` y `PARCHES.md`. *Las sumas coinciden, salvo lo anotado en `PARCHES.md`.*
- [x] 5. Parchar `cuenta.js`: prefijo `/siat-academico`, token CSRF de Laravel en cada pedido y enlace para volver a la biblioteca. *Guardar funciona y un pedido sin token recibe 419.*
- [x] 6. ~~Permiso `manage-siat`~~ Descartado: el docente es quien ya tiene `manage-users`. *Un administrador entra como docente y un estudiante no.*
- [x] 7. Middleware de acceso: membresía vigente o personal administrativo; docente con `manage-siat`. *Sin membresía no se sirve la página, ni los archivos, ni los datos.*
- [x] 8. Página de entrada `/siat-academico` con el diseño de la app; para quien no tiene membresía, explicación y enlace a la membresía. *Se ve bien en escritorio y celular, en lenguaje llano.*
- [x] 9. Ruta `/siat-academico/abrir`: arma `lab.html` con el estado inicial del usuario, escapado igual que el original. *Abre con el avance guardado del usuario.*
- [x] 10. Ruta de archivos `/siat-academico/{archivo}`: lista cerrada, sin caché. *Un archivo fuera de la lista devuelve 404.*
- [x] 11. Cabeceras de seguridad del original (CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors`) y la marca por pestaña `X-SIAT-Vista`. *Lo comprueba una prueba.*
- [x] 12. Entrada en el menú lateral y título en la barra superior. *Según lo que decida el equipo.*

**C. Datos**
- [x] 13. Migraciones `siat_contents` y `siat_progress`, compatibles con MySQL de Hostinger (sin triggers, avance en texto largo). *Corren en SQLite y en MySQL.*
- [x] 14. Servicio que replica `datos.mjs`: lista con búsqueda y 10 por página, detalle, guardar con control de versión, cupos de 50, 200 y 100, borrar, buzón, leer y guardar avance (hasta 4 MB). *Devuelve lo mismo que el original.*
- [x] 15. FormRequests con las validaciones copiadas una por una (contribuyentes 1 a 5, meses 10 a 12, tipos y estados de aviso, fechas, largos, formatos, sin facturas repetidas, día válido según el mes). *Cada regla tiene su prueba de rechazo.*
- [x] 16. Rutas `/siat-academico/api/…` (`sesion`, `avance`, `ejercicios`, `ejercicios/{id}`, `buzon`, `salir`) con límite de pedidos con nombre propio. *Las pantallas funcionan sin más cambios que el parche.*
- [x] 17. Bitácora cuando el docente publica, edita o retira algo. *Aparece en la bitácora del SuperAdmin.*
- [x] 18. Membresía vencida: se bloquea el acceso y se conserva el avance. Si Max decide otra cosa, se cambia.

**D. Contenido (según lo que responda Max)**
- [ ] 19. Logos: si no hay permiso, reemplazar `sin.png`, `portal.png`, `ovt*.png`, `declaracion.png` y `mod*.png`, y poner arriba un aviso fijo "Simulador de práctica".
- [ ] 20. Opciones "en desarrollo": dejarlas o esconderlas del menú.
- [ ] 21. Ejercicios base, casos del buzón y facturas precargadas: aplicar las correcciones que pida Max al confirmarlos (`casos.js`, `guia.js`, `tributos.js`, `buzon-casos.js`). *Max los confirmó por escrito; los cambios quedan en `PARCHES.md`.*
- [ ] 22. Ejercicios propios de Max: cargarlos con el importador del docente como borradores, que Max los revise y recién entonces publicarlos.
- [ ] 23. Cálculos: corregir lo que observe el contador (610, 500, sucursales, vencimientos). *Las pruebas de cálculo pasan con los valores corregidos.*

**E. Pruebas**
- [x] 24. PHPUnit traducido de `tests/integracion.test.mjs`. *Pasa en el contenedor PHP 8.3 del proyecto.*
- [x] 25. Pruebas de acceso: visitante, correo sin verificar, sin membresía, membresía vencida, administrador y docente, contra página, archivos y datos.
- [x] 26. Pruebas de cálculo del cliente (`tests/*.cjs`) contra la copia del repo. *Pasan; cómo correrlas: `tests/siat-academico/README.md`. Sin script de npm para no tocar `package.json`.*
- [x] 27. Comando de integridad que avisa si alguien cambió las pantallas fuera de `PARCHES.md`.

**F. Navegador, revisión y entrega**
- [ ] 28. Recorrido con Playwright sobre la app local con las 16 comprobaciones de `docs/PRUEBAS.md`. *Sin errores en la consola.*
- [ ] 29. Revisión de código y de seguridad del módulo. *Sin hallazgos abiertos.*
- [ ] 30. PDF de demo con capturas y PR propuesta contra `main`.

**G. Después del lanzamiento**
- [ ] 31. Procedimiento para versiones nuevas de Max: reemplazar la carpeta, revisar qué cambió, volver a aplicar el parche y correr todas las pruebas.
- [ ] 32. Actualizar en 2027 los valores fijos (UFV, dólar, salario mínimo) y los meses de los ejercicios.
- [ ] 33. Confirmar que las tablas `siat_` entran en el respaldo de la base de producción.

## 8. Para confirmar con el equipo

- ¿Producción es hosting compartido sin Node?
- ¿De acuerdo con `/siat-academico` dentro de la app en lugar de un subdominio?
- ¿El docente como permiso nuevo para los administradores, sin crear un rol aparte?
- ¿Entrada propia en el menú lateral, o dentro de "Herramientas"?

## 9. Cómo quedó implementado

### Decisiones

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Dónde vive | Módulo `app/Modules/SiatAcademico`, en `/siat-academico` | El hosting no corre Node; así usa la sesión, la membresía y los roles de la app. |
| Pantallas | Las de Max, sin cambios, en `resources/siat-academico/` (fuera de la carpeta pública) | Max puede seguir mandando versiones nuevas. Solo se entregan a quien tiene acceso. |
| Quién entra | Membresía vigente o personal administrativo | Respuesta por defecto a la pregunta 1 de Max. |
| Docente | Quien tiene `manage-users` (SuperAdmin y Admin). Sin permiso nuevo. | Hay un solo administrador, y un permiso nuevo obligaba a tocar `CoreSecuritySeeder`, que modifica la rama `fix/revision-3`. Si hacen falta docentes que no sean administradores, se cambia en `SiatAccess::isTeacher()`. |
| Estreno | Interruptor `SIAT_ACADEMICO_ACCESO`: `miembros`, `personal` o `nadie` | Por defecto `miembros` (cambió el 22/12/2026): con `personal`, una copia sin la variable no les mostraba el simulador a los estudiantes. `personal` sigue sirviendo para que solo lo vea el equipo. |
| Logos y opciones "en desarrollo" | Como los mandó Max | Pedido del equipo: integrarlo igual. Queda pendiente lo que responda Max. |

### Qué hace cada parte

- `Services/SiatAccess`: quién entra y quién es docente. Es el único lugar donde se decide.
- `Middleware/EnsureSiatAccess`: candado de la página, los archivos y los datos. Se revisa en cada
  pedido: si la membresía vence con el simulador abierto, el siguiente pedido ya no pasa.
- `Middleware/SiatHeaders`: las cabeceras de seguridad del servidor original.
- `Services/SiatScreens`: arma la página con el avance del estudiante y resuelve la lista cerrada
  de archivos. También la marca que une cada pestaña con la sesión y la cuenta que la abrió.
- `Services/SiatRules`: las validaciones, copiadas una por una de `servidor/datos.mjs`.
- `Services/SiatStore`: guardar y devolver avance, banco y buzón, con control de versión.
- `Services/SiatIntegrity` y `php artisan siat:verificar`: comprueban que las pantallas son las
  de Max más el parche anotado.
- Tablas `siat_progress` (una fila por estudiante) y `siat_contents` (ejercicios y casos del buzón).

### Diferencias con el servidor original, a propósito

- No hay pase de un solo uso ni sesión propia: se usa la sesión de la app.
- "Cerrar sesión" dentro del simulador cierra el simulador, no la sesión de la app.
- `frame-ancestors 'none'`: se abre a pantalla completa, no dentro de un marco.
- Los archivos (no la página ni los datos) se revalidan con ETag en lugar de bajarse enteros cada vez.
- Lo que publica, cambia o retira el docente queda en la bitácora de actividad (módulo "siat").

### Prueba en el navegador (18/12/2026)

Se recorrió la app local con clics reales: estudiante A, estudiante B, cuenta gratuita, administrador
como docente y celular. Quedaron verificadas 48 de las 50 funciones de [FUNCIONES.md](FUNCIONES.md) (después, al comparar con el original, la lista pasó a 57 y quedaron 55 verificadas: [COMPARACION.md](COMPARACION.md))
(las otras dos dependen de Max), sin errores de JavaScript ni del servidor. Además se comprobó en el
navegador:

- un guardado sin token CSRF recibe 419;
- dos pestañas no se pisan: la vieja avisa "Otra pestaña guardó cambios";
- al cerrar la sesión de la app en otra pestaña, el simulador avisa "La sesión terminó…";
- "Salir" muestra la pantalla de cierre con el enlace para volver a la app.

### Pruebas

- Revisión completa del 18/12/2026 (QA, e2e, seguridad y MariaDB): [QA.md](QA.md).
- `tests/Feature/SiatAcademico`: acceso (con la matriz completa de interruptor × cuenta × puerta),
  página, archivos, avance, banco, buzón e integridad. 301 pruebas; pasan en SQLite y en MariaDB.
- `tests/siat-academico/e2e`: 13 pruebas con navegador real (6 del recorrido y 7 de las funciones 51 a 57). Cómo correrlas en su `README.md`.
- `RulesParityTest`: compara la copia en PHP con lo que respondió el servidor original a 234 datos
  válidos e inválidos (`tests/Fixtures/siat-academico/validaciones.json`, generado con
  `capturar-validaciones.mjs`). Volver a generarlo cuando Max mande una versión nueva.
- `tests/siat-academico/*.cjs`: las pruebas de cálculo de Max, contra la copia del repo.
- El token CSRF no se puede probar con PHPUnit (Laravel lo salta en pruebas): se comprobó en el
  navegador que un guardado sin token recibe 419.

### Para desplegar

1. `php artisan migrate`: crea las dos tablas `siat_`. No toca tablas existentes.
2. Variable `SIAT_ACADEMICO_ACCESO` en el `.env` (opcional). Sin ella, o vacía, queda en `miembros`:
   entran el personal y los estudiantes con membresía. Solo administradores: `personal`. Apagado:
   `nadie`. Después de cambiarla, `php artisan config:clear` (con `config:cache` el `.env` no se relee).
   Paso a paso para una copia local: `ACTIVAR.md`.
3. Regenerar la compilación (`npm run build`) por los estilos de la página de presentación.
4. `php artisan siat:verificar` tiene que decir que las pantallas coinciden.
5. Revisar en el hosting:
   - `max_allowed_packet` de MySQL de 8 MB o más: un avance puede pesar hasta 4 MiB.
   - `post_max_size` de PHP de 8 MB o más, y `memory_limit` de 256 MB si se puede.
   - Que las direcciones que terminan en `.js`, `.css`, `.png` o `.ttf` bajo `/siat-academico/`
     lleguen a Laravel. Con el `.htaccess` normal llegan, porque esos archivos no existen en la
     carpeta pública. Si el hosting los atiende por su cuenta, el simulador abre en blanco.
6. Vuelta atrás: `SIAT_ACADEMICO_ACCESO=nadie` lo esconde sin borrar nada. Los avances se conservan.

### Rendimiento

Abrir el simulador pide unos 35 archivos y cada uno pasa por Laravel para comprobar el acceso.
Por eso la ruta de archivos **no lleva límite de pedidos**: con la caché en base de datos, contar
35 pedidos simultáneos son 35 escrituras a la misma fila, y en la prueba con navegador algunos
archivos fallaban con error 500. Pasaba lo mismo con las lecturas de datos que el simulador pide
juntas al abrir (sesión, banco, buzón). Por eso solo las **escrituras** llevan límite
(`siat-datos`, 240 por minuto por persona); el simulador las manda de a una. Las lecturas quedan
sin límite, como las demás páginas de la app, y siguen exigiendo sesión, acceso y la marca de la vista.

El error se vio con SQLite en local, que no espera cuando la base está ocupada. MySQL sí espera,
pero no conviene depender de eso.

Las escrituras sí cuentan en la caché. Con SQLite y `CACHE_STORE=database`, un guardado que coincide
con otra escritura (por ejemplo, la sesión de otro pedido) puede fallar con 500 de vez en cuando; el
simulador avisa "No se pudo guardar" y no se pierde nada. En MariaDB no pasó ni con 260 escrituras en
paralelo. **En local, usar `CACHE_STORE=file`.** (El `transaction_mode` de Laravel no lo resuelve:
solo funciona desde PHP 8.4.)

Las rutas del módulo llevan `SiatHeaders` antes de `web`: Laravel adelanta `auth`, el token CSRF y
`throttle` por su prioridad de middleware, y así sus respuestas también llevan las cabeceras.

### Cuando Max mande una versión nueva

Pasos en `resources/siat-academico/PARCHES.md`. En resumen: reemplazar `app/`, `public/` y
`SHA256SUMS.txt`, volver a aplicar el parche de `cuenta.js`, actualizar `PARCHES.sha256`, correr
`siat:verificar`, las pruebas de cálculo y las del módulo, y regenerar los casos de paridad si
cambió `servidor/datos.mjs`.
