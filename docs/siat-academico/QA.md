# SIAT Académico: revisión completa (QA, e2e y seguridad)

**Fecha:** 18 de diciembre de 2026 · **Rama:** `propuesta/siat-academico` (PR #9)
**Qué se revisó:** el módulo `app/Modules/SiatAcademico`, la página de presentación, el menú y las
pantallas de Max dentro de la app. Se repitió todo de cero, sin dar por bueno lo anterior.

## Resumen

- **Navegador real (Playwright):** 92 pasos con clics y cinco cuentas (dos estudiantes con
  membresía, una sin membresía, Admin y SuperAdmin), en escritorio, tableta y celular. La membresía
  vencida y el correo sin verificar se probaron cambiando la cuenta con el simulador abierto. Sin
  errores de la página ni del servidor en el uso normal.
- **Pruebas automáticas:** 301 del simulador en PHPUnit (eran 277), más la matriz de acceso de 21
  combinaciones; las 3 de cálculo de Max; y una suite **e2e nueva** de 6 pruebas
  (`tests/siat-academico/e2e`), verde dos veces seguidas con SQLite y una con MariaDB.
- **Base de producción:** todo el módulo se probó también contra **MariaDB 10.11** (301 pruebas, la
  suite e2e y ataques en vivo). Antes solo se había probado con SQLite.
- **Seguridad:** revisión independiente del código y de cómo las pantallas pintan los datos, y
  ataques reales contra el servidor local. **Sin vulnerabilidades de severidad media o alta.**
- **Se encontraron y arreglaron 6 fallas**, cada una con su prueba. Ninguna exponía datos de otra
  persona.

## Fallas encontradas y cómo quedaron

| # | Qué pasaba | Cómo quedó | Prueba |
| --- | --- | --- | --- |
| 1 | Si el estudiante **cambiaba su correo** en el perfil con el simulador abierto, la app le quitaba la verificación y el simulador quedaba en "No se pudo comprobar tu acceso. Revisa la conexión.", con un botón de reintentar que nunca funcionaba. | El simulador se detiene y ofrece volver a la app, que le pide verificar el correo. | `AccessMatrixTest` y navegador (antes y ahora). |
| 2 | Lo que la app responde antes que el módulo (visitante, sesión vencida, 419 sin token, 429 por exceso) **salía sin las cabeceras de seguridad** del simulador. Laravel adelanta esos candados por su prioridad. | `SiatHeaders` va primero en las tres rutas. Comprobado en vivo en 9 tipos de respuesta (y el 429 en la prueba). | `SimulatorPageTest` |
| 3 | **Borrar un ejercicio** mientras otra pestaña lo guardaba respondía "ok" y anotaba "borrado" en la bitácora sin haber borrado nada. | Responde 409, como al guardar, y no anota nada. | `ExerciseBankTest` |
| 4 | La **bitácora** se escribía después de guardar: si fallaba, el cambio quedaba hecho pero la pantalla mostraba error y reintentar daba 409. | Cambio y bitácora van en la misma transacción: o quedan los dos o ninguno. | `ExerciseBankTest` |
| 5 | El **cupo de 50 ejercicios** se podía pasar con altas simultáneas. En MariaDB, 20 altas a la vez sobre 49 dejaron **51**. | El conteo bloquea las filas de la persona. Mismo ataque: **50 exactos** (1 pasa, 19 reciben 409). | En vivo contra MariaDB. |
| 6 | El aviso **"Entras como docente"** tenía texto gris con contraste 4,22:1 (WCAG AA pide 4,5:1). | Texto principal. axe sin fallas en las tres cuentas. | axe-core |

## QA funcional en el navegador

| Área | Qué se hizo | Resultado |
| --- | --- | --- |
| A. Entrar y cuentas | Menú, presentación, abrir, docente, sin membresía, vencida, salir, volver. | Bien |
| B. Portada y guía | Contribuyentes, consigna por mes, buscador, favoritos, modo oscuro. | Bien |
| C. Compras y ventas | Buscar, Excel, confirmar (exige el tipo), ventas, consultas. | Bien |
| D. Facturación | Habilitar, productos, clientes, emitir, **PDF de la factura**, anular, revertir (una sola vez), reportes. | Bien |
| E. Declaraciones | Consolidar con constancia, 200 y 400, 500, 610 con anexo 110, extracto, pago simulado. | Bien |
| F. Buzón | Notificaciones, avisos, PDF, "No leído" → "Leído", avisos del docente. | Bien |
| G. Banco | Mis ejercicios, del docente, importar (archivo de ejemplo → borradores), publicar, editar (409 con versión vieja), más de 10 (páginas), búsqueda, borrar. | Bien |
| H. Resto | Opciones "en desarrollo", pantallas de solo consulta, celular y tableta. | Bien |

El PDF de la factura falló en los guiones de la sesión anterior y en el primero de esta. Era el
guion (buscaba un botón en una ventana que ya se había cerrado): se comprobó a mano que se ve y se
descarga bien (1 página, "sin validez tributaria", cliente y total).

**Cambios de la cuenta con el simulador abierto** (todos se detienen y ofrecen volver): membresía que
vence, rol de administrador quitado, correo cambiado, sesión de la app vencida o cerrada en otra
pestaña. Al renovar, el estudiante vuelve a entrar con su trabajo. Atrás y adelante del navegador
funcionan.

## Seguridad

**Matriz de acceso** (prueba `AccessMatrixTest`): cada posición del interruptor × cada tipo de cuenta
× presentación, página, archivo, lectura y escritura.

| Interruptor | Visitante | Sin verificar | Sin membresía o vencida | Miembro | Admin y SuperAdmin |
| --- | --- | --- | --- | --- | --- |
| miembros | al inicio de sesión | a verificar el correo | invitación; archivos 403; datos 401 | entra | entra como docente |
| personal | al inicio de sesión | a verificar el correo | 404; archivos 403; datos 401 | 404; archivos 403; datos 401 | entra como docente |
| nadie | al inicio de sesión | a verificar; datos 404 | todo 404 | todo 404 | todo 404 |

**Ataques en vivo contra el servidor local:**

| Ataque | Resultado |
| --- | --- |
| Otra persona lee, edita o borra un ejercicio ajeno | 404 |
| Un estudiante publica, edita lo del docente o escribe en el buzón | 403 / 404 |
| Guardar sin token CSRF / sin la marca de la vista | 419 / 401 |
| Página de otro sitio que guarda o lee con la sesión del estudiante | Bloqueado por el navegador |
| Formulario de otro sitio que cierra el simulador | 419; el simulador sigue abierto |
| Meter el simulador en un marco de otro sitio | Rechazado (`frame-ancestors 'none'`) |
| HTML y `</script>` en títulos, textos, anexo y avance | Se ven como texto; no se crea ningún elemento |
| 20 rutas raras para leer archivos (`..%2f`, `%2e%2e`, `\`, mayúsculas, `lab.html`, `.md`, `.txt`) | 404 |
| Avance de más de 4 MiB, JSON de 600 niveles, 151 facturas | 413, 400, 422 |
| Búsqueda con inyección SQL | Sin efecto (parámetro enlazado) |
| Más de 240 escrituras por minuto | 429 en JSON, con cabeceras |

**Revisión del código** (skill security-review): sin hallazgos con confianza suficiente. **Revisión de
las pantallas de Max** (los 39 lugares donde pintan HTML): nada explotable entre personas. Todo texto
libre que escribe el docente se escapa. Lo que se pinta sin escapar, el servidor lo limita a listas
cerradas, números, fechas o UUID.

## MariaDB (como en producción)

- Las 301 pruebas del simulador pasan en MariaDB 10.11 y la suite e2e también (6 de 6).
- 260 escrituras en paralelo: ningún error 500 y el límite de 240 por minuto responde 429.

## SQLite en local

Con SQLite y `CACHE_STORE=database` (lo de `.env.example`), el contador de los límites de pedidos
vive en la base. SQLite con PHP 8.3 no espera cuando otra escritura está en curso, así que de vez en
cuando un guardado falla con 500 ("database is locked"). El simulador muestra entonces "No se pudo
guardar. Pulsa para reintentar." y no se pierde nada.

- Pasa solo en local. En MySQL/MariaDB no ocurre (probado).
- Afecta a todos los límites de la app, no solo al simulador.
- El modo `transaction_mode` de Laravel no sirve aquí: solo funciona desde PHP 8.4.
- **Para trabajar en local: `CACHE_STORE=file`** (probado: cero errores).

## Rendimiento y accesibilidad (página de presentación)

| Cuenta | Ancho | Contenido principal | Saltos de diseño | Se sale del ancho | Errores |
| --- | --- | --- | --- | --- | --- |
| Miembro, sin membresía, docente | 375, 768, 1440 px | 0,6 a 0,7 s | 0 | No | 0 |

- **Teclado:** con Tab se llega al botón principal y el foco se ve.
- **axe-core** (WCAG 2.2 AA): sin fallas en claro ni en oscuro, después del arreglo 6.
- **Abrir el simulador:** 46 pedidos, todos pasan por Laravel para revisar el acceso.
  - En esta máquina tarda 5,4 s, por la carpeta compartida entre Windows y Docker (~0,3 s por pedido).
  - La segunda vez 41 de los 46 archivos no se bajan de nuevo.
  - El ETag cuesta poco: 0,37 s en total para los 51 archivos.

## Diseño de las pantallas del simulador: botones pegados y celular

En el manual de uso aparecieron "Gestión 2025" y "Gestión 2026" pegados, y "Recordar más tarde" y
"Continuar" muy juntos. Se buscaron casos parecidos en todo el simulador.

- **Cómo:** un recorrido automático abrió cada pantalla, cada botón de la pantalla y cada botón de
  cada ventana. En cada estado midió la distancia entre botones vecinos, lo que se sale de la
  pantalla y los textos cortados. Corrió en 1440, 1024, 768 y 360 px, con dos contribuyentes
  (Perrito Contador e Irlanda Apaza) y con la cuenta del docente: unos 1.270 estados.
- **Qué se encontró:** 57 pares de botones a 0–7 px, en unas 25 pantallas y ventanas. Los más
  juntos, en Facturación, a 3 px. Además, las tres pantallas de referencia de RC-IVA se salían por
  la derecha en el celular. Ninguna pantalla entera se corre de lado.
- **Cómo quedó:** una hoja de estilos de la app, `resources/siat-academico/ajustes/ajustes-app.css`,
  que se carga después de las de Max. Sus archivos no cambian. El detalle está en
  `resources/siat-academico/PARCHES.md`.
- **Comprobado:** se repitió el recorrido con los arreglos y no quedó ningún caso a menos de 8 px.
  Lo que sigue apareciendo es normal: números de página y pestañas, que van juntos como en el SIAT;
  el buscador con su botón pegado; renglones de tablas; y menús que se abren encima de la pantalla.
- **Pruebas:** 3 en PHPUnit (la hoja se carga después de las de Max, se entrega como estilo y no
  trae código) y una e2e que mide la guía, el pie de las ventanas y la pantalla de pagos
  anticipados en 1440 y 390 px. Sin los arreglos, la e2e falla: "Gestión 2025 y Gestión 2026 a 0 px".

## Impresión y descargas (20/12/2026)

La hoja del **Balance de apertura** (Herramientas) salía en blanco al pulsar "Imprimir o guardar
PDF", y ninguna revisión lo había notado. Se repasó todo lo que el PR imprime o descarga.

- **Por qué se escapó:** las pruebas y los recorridos pulsaban "Imprimir", pero nunca miraban la
  hoja. El recorrido de diseño del 18/12 cambiaba `window.print` por una función vacía para que no
  se abriera la ventana. Además, la revisión completa cubrió el simulador, no Herramientas. El
  balance se probó a mano el 18/11 a las 22:52; Factura, Recibo y Cheque se unieron a las 23:18 y
  el PR se aceptó a las 23:19, sin volver a imprimir.
- **Cómo se revisó ahora:** el mismo recorrido de todas las pantallas y ventanas, pero cada
  "Imprimir" se convierte en el PDF que saldría (con el medio de impresión, como el navegador) y
  cada descarga se guarda. Después se lee cada PDF: páginas, texto y distancia del texto al borde
  del papel. Con el avance de un mes completo y con los cinco contribuyentes de la guía, como
  estudiante y como docente; en modo claro y oscuro, con y sin "Gráficos de fondo".
- **Qué se encontró y cómo quedó:**

| # | Qué pasaba | Cómo quedó | Prueba |
| --- | --- | --- | --- |
| 7 | **Balance de apertura:** la hoja salía en blanco. Factura, Recibo y Cheque se cargan en la misma página y esconden todo al imprimir (`body * { visibility: hidden }`), también la hoja del balance. | La hoja del balance fuerza su propia visibilidad. No se tocan los archivos de esas herramientas. | `impresion.e2e.cjs` |
| 8 | **Balance de apertura:** ya con contenido, la primera página salía solo con el título; el recuadro de datos no se podía partir y pasaba entero a la segunda. | El recuadro continúa en la hoja siguiente; campos, filas y grupos no se cortan. | `impresion.e2e.cjs` |
| 9 | **Simulador:** el extracto tributario y el certificado del RNC salían con el texto a 0 mm del borde del papel, que la impresora corta. La regla "A4 sin margen" del buzón valía para todo. | Vuelven los 10 mm de Max; las hojas A4 que dibuja el simulador siguen sin margen (`ajustes-app.css`, `PARCHES.md`). | `impresion.e2e.cjs` (falla sin el ajuste: "0.0 mm del borde izquierdo") y `SimulatorPageTest` |

- **Lo que está bien:** cada botón "Imprimir" del simulador abre la impresión y la hoja trae su
  contenido; el modo oscuro imprime el mismo texto que el claro. Las descargas abren y traen datos:
  PDF de formularios, constancias y reportes; Excel; y CSV en UTF-8 con su marca inicial, que Excel
  necesita para mostrar bien las tildes.
- **Pruebas e2e frágiles (no es una falla de la app):** con un servidor lento (unos 2 s por pedido)
  fallaron dos pruebas que esperan un tiempo fijo; con el servidor normal pasan las 16. Anotado en
  `tests/siat-academico/e2e/README.md`.

## Estudiantes con membresía sin acceso en una copia local (22/12/2026)

- **Qué pasó:** en una copia local, el administrador veía el simulador y un estudiante con membresía
  no veía ni la entrada del menú. La presentación y el simulador le daban 404.
- **Causa:** el interruptor `SIAT_ACADEMICO_ACCESO` no estaba en el `.env` de esa copia, y sin él
  quedaba en `personal`, solo administradores. Era una decisión del plan: que Max lo viera antes que
  los estudiantes. La membresía no tenía nada que ver; se revisa igual que en la biblioteca.
- **Por qué no apareció en esta revisión:**
  - todas las pruebas con navegador corrieron con `SIAT_ACADEMICO_ACCESO=miembros` puesto a mano en
    el servidor de prueba;
  - nadie miró, como estudiante, una copia con la configuración por defecto;
  - la advertencia estaba solo en la descripción del PR, en "Antes de publicar en el hosting";
  - con `personal`, el estudiante no ve ningún aviso, así que parecía una falla.
- **Arreglo:** sin la variable, o vacía, ahora queda en `miembros`. `personal` y `nadie` siguen
  sirviendo para cerrarlo. Una palabra mal escrita sigue dejándolo solo para el personal.
- **Comprobado:** se reprodujo levantando la app sin la variable: el estudiante, sin menú y con 404.
  Con el arreglo y sin la variable:
  - el estudiante ve el menú y abre el simulador;
  - la cuenta gratuita ve la invitación;
  - el administrador entra como docente;
  - la suite e2e completa pasa contra ese servidor.

  Dos pruebas nuevas en `AccessTest` fallaban antes del arreglo. Una de ellas lee `config/siat.php`
  sin la variable, sin importar el `.env` de la máquina.
- **Para quien ya tiene una copia:** `ACTIVAR.md`.

## Lo que queda anotado, sin arreglar

- **"Salir" con un pedido en curso:** si una revisión de la cuenta termina justo después de "Salir",
  la marca de la vista puede volver a la sesión y otras pestañas siguen funcionando. No abre nada
  nuevo (la sesión de la app sigue abierta igual).
- **El avance propio** se guarda casi tal como llega, igual que en el servidor original. Solo vuelve a
  su dueño, así que a lo sumo se perjudica a sí mismo, y la política de contenido bloquea scripts.
- **`/siat-academico/app.js/`** (con barra al final) entrega el mismo `app.js`. Inofensivo.
- **Para Max** (sus pantallas no se cambian):
  - El aviso "Guardado en mi cuenta" tapa la esquina inferior derecha unos 2 s.
  - Los espacios vacíos de favoritos tienen poco contraste (axe).
  - En modo oscuro y con "Gráficos de fondo" activado, el extracto se imprime con el fondo oscuro
    de la pantalla. Esa opción viene apagada en el navegador; apagada, sale bien.
  - Las hojas A4 del buzón y de la factura se dibujan de borde a borde; la impresora puede cortar
    unos milímetros del recuadro. "Descargar PDF" entrega la misma hoja completa.
- **Para Sergio** (Herramientas y Calculadoras, fuera de este módulo):
  - Factura, Recibo, Cheque y las tres calculadoras que imprimen usan `body * { visibility: hidden }`
    sin limitarlo a cuando están abiertas. Cualquier hoja nueva de esas páginas tiene que forzar su
    visibilidad, como hace ahora el balance.
  - Con "Gráficos de fondo" activado, detrás de Recibo, Cheque y las calculadoras sale el gris claro
    del fondo de la app.

## Cómo repetir esta revisión

- PHPUnit: `php artisan test tests/Feature/SiatAcademico`.
- e2e: ver `tests/siat-academico/e2e/README.md`.
- Cálculos de Max: ver `tests/siat-academico/README.md`.
- Integridad de las pantallas: `php artisan siat:verificar`.
