# SIAT Académico: cómo funcionaba el original y cómo funciona dentro de la app

**Fecha:** 18 de diciembre de 2026 · **Rama:** `propuesta/siat-academico` (PR #9)
**Original:** el paquete de Max del 17/12/2026 (versión de integración 6.1), con su servidor en Node,
su demo con cuatro cuentas, su guía de instalación y su guion de aceptación de 16 comprobaciones.
**Pregunta:** ¿se nos olvidó alguna función al pasarlo a la app?

## Resumen

- **No se perdió ninguna función.**
  - Las pantallas son las de Max, byte por byte, salvo el único cambio anotado en `cuenta.js`.
  - Todo lo que esas pantallas le piden al servidor (9 tipos de pedido) tiene su ruta en la app.
  - Los 4 datos que reciben al abrir también llegan desde la app.
- **Nuestra lista sí estaba incompleta.** Al revisar las pantallas acción por acción aparecieron
  **7 funciones que no estaban en [FUNCIONES.md](FUNCIONES.md)**. Se probaron en la app y funcionan,
  y ya se agregaron a la lista (51 a 57). También faltaba describir partes de 16 funciones, y una fila
  de "lo que no existe" estaba mal.
- **El guion de aceptación de Max:** 13 de sus 16 comprobaciones pasan en la app.
  - 5 se hicieron por primera vez en esta revisión y otras 2 se completaron.
  - De las 3 restantes, una no aplica y otra es de los libros, no del simulador. La del respaldo se
    hace al publicar.
  - De la de tamaño falta la prueba de carga en el hosting.
- **Lo que cambió fue a propósito y ya estaba decidido:** entrar sin pase y desde el menú,
  administrador como docente, pantalla completa, y "Salir" sin cerrar la app.

## Cómo se comparó

1. Las pantallas del paquete y las de la app, archivo por archivo.
2. El servidor de Max (`servidor/http.mjs` y `servidor/datos.mjs`) ruta por ruta con el módulo de la app.
3. Todo lo que las pantallas piden al servidor y todo lo que leen al abrir.
4. Cada acción de las pantallas (unas 87 familias) contra las 50 funciones de nuestra lista.
5. El "puente" que Max pensó para la biblioteca, su guía de instalación y el PDF de la reunión.
6. Su guion de aceptación de 16 comprobaciones. Las que faltaban se hicieron en el navegador real.

## Qué había y qué hay

| Parte | Original | Dentro de la app | Cómo quedó |
| --- | --- | --- | --- |
| Pantallas | `app/lab.html` y `public/` | Las mismas, en `resources/siat-academico` | Igual. Solo cambia `cuenta.js`: dirección dentro de la app, token de seguridad y enlace para volver. |
| Cómo se entra | Botón de la biblioteca, pase de un solo uso (60 s) y sesión propia del simulador | "SIAT Académico" en el menú y "Abrir el simulador" | Reemplazado por la sesión de la app. |
| Quién entra | Quien el portal marcaba como "premium" | Membresía vigente o personal administrativo, con el interruptor de estreno | Equivalente, más el interruptor. |
| Docente | Un permiso aparte del acceso ("el rol no da acceso por sí solo") | El administrador (`manage-users`) | Distinto, decidido: un solo administrador. |
| Revisión del acceso | En cada pedido, consultando al portal | En cada pedido, con la base de la app | Igual. |
| Cuánto dura la sesión | 2 horas fijas desde que entró | La sesión de la app (se renueva con el uso) | Más cómodo para el estudiante. |
| "Salir" del simulador | Cerraba la sesión del simulador | Cierra el simulador; la app sigue abierta | Distinto, a propósito. |
| Cierre de sesión, baja o quitar acceso | El portal debía revocar las referencias | La app cierra la sesión o quita la membresía | Igual: el siguiente pedido se detiene (probado). |
| Dónde se ve | Dentro de un recuadro de la biblioteca o en la misma pestaña | Pantalla completa, con enlace para volver | Distinto, a propósito. |
| Protección contra otros sitios | Revisa el origen; cookie `SameSite=Strict` | Token CSRF de Laravel y marca de la pestaña | Equivalente (probado con un sitio atacante). |
| Cabeceras de seguridad | Las de `http.mjs` | Las mismas; no se deja enmarcar; los archivos se revalidan | Casi igual. |
| Datos | 2 tablas en un SQLite propio | 2 tablas `siat_` en la base de la app | Igual. |
| Validaciones y límites | `datos.mjs` | Copia en PHP, comprobada con 234 casos | Igual, más 240 guardados por minuto. |
| Bitácora | No había | Publicar, cambiar, retirar y borrar quedan anotados | Nuevo. |
| Respaldo | `respaldo.mjs` (copia de su SQLite) | Respaldos de la base de la app | Reemplazado. |
| Si el servicio de permisos se cae | Avisaba "No se pudo comprobar la suscripción" | No hay servicio aparte | No aplica. |
| Importar ejercicios de la versión 6 | En el navegador del docente | Igual | Igual (probado con un archivo de ejemplo). |
| Demo con cuatro cuentas y "Cambiar cuenta de prueba" | Solo para la reunión | Cuentas reales de la app | No se trae. |

## El guion de aceptación de Max

| Comprobación de Max | En la app |
| --- | --- |
| Cuenta gratuita y visitante sin sesión | Pasa. Matriz de acceso completa y navegador. |
| Cuenta de pago abre sin claves; la guía muestra los cinco perfiles | Pasa. |
| El borrador del docente no lo ve nadie; al publicar lo ven A y B | Pasa. |
| A crea una plantilla, cambia el título y registra compras; solo A la ve | Pasa. |
| **B abre el mismo caso del docente y clasifica distinto; cada uno recupera lo suyo** | Pasa (probado hoy por primera vez). |
| **B duplica un caso común y borra su copia; el original y el trabajo de A siguen** | Pasa (hoy). |
| **Buzón: A lee un aviso y B conserva su propio estado de lectura; nadie más publica** | Pasa (hoy). |
| Práctica contable: factura, ventas, consolidar, 200, 400, 500 y 110/610 | Pasa. |
| Dos dispositivos: se recupera el avance; una versión vieja no pisa la nueva | Pasa. |
| **Computadora compartida: A sale, entra B, la pestaña vieja de A y el botón Atrás** | Pasa (hoy). Con Atrás se ve el simulador de B, no el de A; la pestaña de A se detiene. |
| Membresía vencida y cierre de sesión; al renovar vuelve el avance | Pasa. **Hoy también: el administrador quita el acceso** con el simulador abierto. |
| Interrupción del servicio de permisos | No aplica: no hay servicio aparte. |
| Libros y notas con sus permisos | Fuera del simulador (lo cubre la protección de libros de la app). |
| **Navegadores: escritorio, celular, volver, diálogos, impresión, PDF y Excel** | Pasa. **Hoy: "Imprimir" y la descarga en CSV.** |
| Tamaño: con 50 plantillas se rechaza la siguiente y B mantiene su cupo; varias aulas a la vez | Pasa el cupo (también con 20 altas simultáneas). **Falta la prueba de carga en el hosting.** |
| Respaldo: recuperar una copia y ver que está todo | **Falta:** hacerlo con los respaldos de la app al publicar. |

## Funciones que no estaban en nuestra lista

Vienen en las pantallas de Max. Se agregaron a [FUNCIONES.md](FUNCIONES.md) como 51 a 57, y quedan
cubiertas por las pruebas e2e (`tests/siat-academico/e2e/funciones-extra.e2e.cjs`), para repetirlas
cuando Max mande una versión nueva.

| N.º | Función | Cómo se probó en la app | Resultado |
| --- | --- | --- | --- |
| 51 | **Mi Situación Tributaria** (ícono de cuadrícula de la portada) | Abrirla | Muestra el aviso "Alivio tributario" y el estado de cumplimiento. |
| 52 | **Historial de Procesos Tributarios** | Consolidar y presentar el 200 | Aparecen los dos procesos. |
| 53 | **Campanas del buzón con contador** | El docente publica un aviso | La campana pasa a 3 sin leer, lo despliega, y al abrirlo baja a 2. |
| 54 | **Avances archivados y "Retomar"** | Trabajar un ejercicio del banco, volver al inicial y retomar | Lo archivado vuelve tal cual, también al recargar; el inicial recupera lo suyo. |
| 55 | **Día de práctica** en Facturación | Elegir el día 15 | Queda guardado al recargar. |
| 56 | **Direcciones directas y Atrás** dentro del simulador | Abrir con la dirección de la guía; Atrás desde Extracto | Abre la guía; Atrás vuelve a la portada. |
| 57 | **Datos de Usuario** (las iniciales arriba a la derecha) | Pulsarlas | Muestra NIT, correo y razón social de práctica. |

## Detalles que la lista no decía

No son funciones nuevas, sino partes de funciones que ya estaban. Quedan anotadas para las próximas pruebas.

| N.º | Parte que faltaba |
| --- | --- |
| 2 | Si falla el guardado, el aviso dice "Pulsa para reintentar". Cerrar la pestaña con cambios sin guardar avisa. "Salir" pregunta antes de perder cambios. |
| 6 | También se detiene si cambia el papel (docente o estudiante). Revisa la cuenta cada minuto y al volver a la pestaña. |
| 10 | Interruptor para ocultar los accesos rápidos, ayuda (i) y arrastrar para ordenar. |
| 11 | El modo oscuro no se aplica en Compras y Ventas ni en Facturación (se agregó a la lista). |
| 13 | La guía trae también la práctica de facturación en línea (4 pasos) y el atajo anual o trimestral. |
| 14 | Botón "Documento Exhibición". |
| 16–17 | Filtros, páginas de 10 a 100 filas, "Limpiar", clasificar todas a la vez y "Seleccionar todas". |
| 24 | Eliminar producto (se agregó a la lista). |
| 29 | Consultas de control y reimpresión, con filtros y reimpresión de anulaciones. |
| 31 | Casillas que el estudiante puede cambiar, "Gestión de casillas" y "Restaurar datos del RCV". |
| 34 | Dos gestiones del formulario 500 (2025 y 2026), cada una con su caso. |
| 35 | Registro masivo del anexo 110, crédito anterior editable, facturas que no se repiten entre el RCV y el 110, y "Reiniciar trimestre". |
| 36–37 | Pestaña "Boletas de Pago", filtros, y "Reiniciar práctica" del 500 y del 610. |
| 41 | Usar plantilla, editar, duplicar, vista previa, "Ver en buzón", detalle pegado desde Excel, pregunta para el estudiante y "Reiniciar lecturas". |
| 43–44 | "Adaptar ejercicio actual", búsqueda, páginas, plantilla Excel para pegar y tope de 150 facturas. |
| 48 | En el registro masivo del RCV, "Descargar Plantilla Registro" sí funciona (se agregó a la lista). |

Además, en "lo que no existe" decía que solo se puede pegar desde Excel al crear un ejercicio. También
se puede en el anexo 110 y en el buzón. Lo que no existe es subir un archivo .xlsx (ya se corrigió).

## Diferencias que conviene conocer

- **Max como docente.** En el original, ser docente era un permiso aparte. En la app, el docente es el
  administrador. Si Max va a publicar ejercicios, su cuenta tiene que ser administradora, con todo lo
  que eso permite en la app. Se decidió así porque hay un solo administrador. Si cambia, se ajusta en
  un solo lugar (`SiatAccess::isTeacher`).
- **Libros sueltos.** Max pidió que una compra aislada de un libro no abra el simulador. Hoy se cumple,
  porque todas las membresías de la app son generales. Si algún día se venden libros sueltos, hay que
  revisar la regla de entrada.
- **Sesión.** El original obligaba a volver a entrar cada 2 horas. En la app vale la sesión normal,
  que se renueva mientras el estudiante usa la app.
- **Textos de Max.** Algunos mensajes hablan de "biblioteca" y "suscripción" ("vuelve a entrar desde
  tu biblioteca"). Son de sus pantallas y se dejaron tal cual.
- **El importador de ejercicios** pide un archivo exportado desde la versión anterior de Max. Eso lo
  tiene que hacer Max.

## Lo que queda pendiente

- **Al publicar:**
  - Una prueba de carga con varias aulas a la vez en el hosting.
  - Recuperar un respaldo de prueba y confirmar que están los ejercicios, avances, borradores y publicaciones.
- **De Max:**
  - Logos.
  - Confirmar los ejercicios y mandar los suyos.
  - Las opciones "en desarrollo".
  - Si el modo oscuro debe aplicarse también en Compras y Facturación.
