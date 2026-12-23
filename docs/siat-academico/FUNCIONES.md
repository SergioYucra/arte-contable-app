# SIAT Académico: qué se trae y qué no se trae

Funciones del simulador de Max, para ir desarrollando y verificando su integración en la app.
Es la misma lista del PDF `SIAT-ACADEMICO-INFORME.pdf`. Marcar **Hecho** cuando esté en la app y
**Verificado** cuando alguien la haya probado siguiendo "Cómo comprobarlo".

Cómo se trae: **Tal cual** (viene igual) · **Se adapta** (ajustada a la app) · **Nuevo en la app** (lo hacemos nosotros) · **Depende de Max**.

## Estado al 18 de diciembre de 2026

**55 de 57 funciones están hechas y verificadas** en la app local, con clics reales en el navegador
(estudiante con membresía, otro estudiante, cuenta gratuita, administrador como docente y celular)
y con las pruebas automáticas. En ese recorrido no hubo ningún error del servidor.

Al comparar con el paquete original de Max aparecieron **7 funciones de sus pantallas que no estaban
en esta lista** (51 a 57, área I). Se probaron dentro de la app y funcionan. Detalle de la comparación
en [COMPARACION.md](COMPARACION.md).

El mismo día se hizo una revisión completa, de cero: QA en el navegador, pruebas e2e, seguridad y la
base de producción (MariaDB). Se arreglaron 6 fallas; ninguna exponía datos de otra persona. Detalle
en [QA.md](QA.md).

Quedan pendientes de Max:

- **46. Cargar sus ejercicios propios.** El cargador está listo y se probó con un archivo de ejemplo:
  los ejercicios quedan como borradores y los estudiantes no los ven. Falta que Max mande el suyo.
- **49. Logos oficiales.** Siguen los que mandó Max hasta que responda si tiene permiso para usarlos.

Hechas, pero con algo que Max tiene que confirmar:

- **12 y 42.** Los contribuyentes ficticios y los ejercicios base funcionan; Max tiene que confirmar su contenido.
- **47 y 48.** Las opciones "en desarrollo" y las pantallas de solo consulta quedan como las mandó; Max decide si se esconden.

## 1. Lo que se trae

### A. Entrar y cuentas

| Hecho | Verificado | N.º | Función | Cómo se trae | Cómo comprobarlo | Captura |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | [x] | 1 | **Abrir el simulador desde la app**. El estudiante con membresía lo abre desde el menú de la biblioteca, sin otra clave. | Se adapta | Entra como estudiante con membresía y pulsa "SIAT Académico" en el menú: se abre la portada del simulador. | C1 |
| [x] | [x] | 2 | **Guardado automático en su cuenta**. Todo lo que hace se guarda solo ("Guardado en mi cuenta") y lo encuentra al volver, desde cualquier computadora. | Tal cual | Registra una compra, cierra el navegador y vuelve a entrar: la compra sigue ahí. | C2 |
| [x] | [x] | 3 | **Trabajo separado por estudiante**. Dos estudiantes con el mismo contribuyente no ven ni pisan el trabajo del otro. | Tal cual | Con el estudiante A crea un ejercicio. Entra con el estudiante B: no lo ve. | C3, C4 |
| [x] | [x] | 4 | **Página para quien no tiene membresía**. No entra al simulador: ve qué es y un enlace para obtener la membresía. | Nuevo en la app | Entra con una cuenta gratuita: no se abre el simulador y aparece la invitación. | — |
| [x] | [x] | 5 | **Docente**. El administrador entra como docente: además de practicar, publica ejercicios y avisos para todos. | Se adapta | Entra como administrador: aparecen "Publicar ejercicio" y "Casos del buzón". Un estudiante ve lo publicado en "Del docente". | C5, C39 |
| [x] | [x] | 6 | **Aviso si cambia el acceso**. Si se vence la membresía o se cierra sesión en la biblioteca, el simulador lo detecta y pide volver a entrar. | Se adapta | Con el simulador abierto, cierra sesión en otra pestaña. Al volver, el simulador pide entrar de nuevo. | — |
| [x] | [x] | 7 | **Salir y volver a la biblioteca**. Botón para cerrar el simulador y enlace para regresar a la biblioteca. | Se adapta | Pulsa salir: el simulador se cierra y el enlace lleva a la biblioteca. | — |
| [x] | [x] | 8 | **Dos pestañas a la vez**. Si el mismo estudiante guarda desde dos pestañas, no se borra lo más nuevo: avisa que recargue. | Tal cual | Abre el simulador en dos pestañas y guarda en las dos: la segunda avisa "Otra pestaña guardó cambios". | — |

### B. Portada, guía y contribuyentes ficticios

| Hecho | Verificado | N.º | Función | Cómo se trae | Cómo comprobarlo | Captura |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | [x] | 9 | **Portada tipo Oficina Virtual**. 11 módulos, buscador de aplicaciones y selector de período. | Tal cual | Abre el simulador: se ven los módulos y el buscador encuentra "Facturación". | C1 |
| [x] | [x] | 10 | **Accesos rápidos**. Hasta 6 favoritos que el estudiante elige y ordena. | Tal cual | Pulsa "Personalizar favoritos", agrega uno y vuelve a entrar: sigue ahí. | C6 |
| [x] | [x] | 11 | **Modo oscuro**. Cambia los colores de la pantalla y lo recuerda. No se aplica en Compras y Ventas ni en Facturación, que imitan el SIAT antiguo (así lo hizo Max). | Tal cual | Pulsa la luna: la pantalla se oscurece y queda así al volver. | C7 |
| [x] | [x] | 12 | **Contribuyentes ficticios**. 5 contribuyentes de práctica (3 sociedades, 1 empresa unipersonal y 1 profesional independiente), cada uno con sus datos, actividad y obligaciones. | Tal cual · Max confirma | En la guía aparecen los 5 y se puede pasar de uno a otro sin perder lo hecho. | C8 |
| [x] | [x] | 13 | **Guía de práctica**. Elegir contribuyente y mes (octubre, noviembre o diciembre), leer la consigna y seguir 8 pasos que se marcan al cumplirlos. Reiniciar el ejercicio. | Tal cual | Abre la guía y elige diciembre: cambia la consigna. Cumple un paso: queda marcado. | C8, C9 |
| [x] | [x] | 14 | **Ficha del contribuyente (RNC)**. Datos generales, actividades, obligaciones, direcciones y socios. | Tal cual | Abre "Registro Nacional de Contribuyentes" y luego "Información del Contribuyente". | C10 |
| [x] | [x] | 15 | **Certificado del RNC**. Elegir motivo y destinatario, y generar un certificado de práctica imprimible. | Tal cual | Genera un certificado: aparece con la marca "sin validez". | C11 |

### C. Compras y ventas (RCV)

| Hecho | Verificado | N.º | Función | Cómo se trae | Cómo comprobarlo | Captura |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | [x] | 16 | **Registro de compras**. Buscar las compras del mes, ver cada factura, registrar compras a mano y borrar las registradas a mano. | Tal cual | Busca noviembre: aparecen las compras del ejercicio. Registra una nueva y aparece en la lista. | C12 |
| [x] | [x] | 17 | **Confirmar compras**. Elegir el tipo de cada compra y confirmarlas. Sin tipo no deja confirmar. | Tal cual | Intenta confirmar sin elegir el tipo: avisa "Elige el tipo de compra". | C12 |
| [x] | [x] | 18 | **Registro de ventas**. Las facturas emitidas en Facturación aparecen solas como ventas. | Tal cual | Emite una factura y busca las ventas del mes: aparece. | C13 |
| [x] | [x] | 19 | **Descargar en Excel y CSV**. Bajar las compras o las ventas en Excel o en CSV. | Tal cual | Pulsa "Descargar Detalle Xlsx": se baja un Excel que abre bien. | C13 |
| [x] | [x] | 20 | **Consolidación del mes**. Verificar, ver el resumen y consolidar. Muestra una "Pista de práctica" si la clasificación no coincide con la del ejercicio. | Tal cual | Clasifica mal la factura 328 (uso personal) y verifica: aparece la pista. | C14 |
| [x] | [x] | 21 | **Constancia de consolidación**. PDF de 2 páginas con el resumen del mes. | Tal cual | Tras consolidar, pulsa "Constancia": se ve y se descarga el PDF. | C15 |
| [x] | [x] | 22 | **Consultas**. Buscar ventas, compras y consolidaciones por fechas. | Tal cual | En "Consultas", busca las ventas de noviembre. | C16 |

### D. Facturación en línea

| Hecho | Verificado | N.º | Función | Cómo se trae | Cómo comprobarlo | Captura |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | [x] | 23 | **Habilitar el portal de facturación**. Paso previo para poder facturar. | Tal cual | Sin habilitar, Facturación lleva a "Habilitación". Al guardar la solicitud ya se puede facturar. | C17 |
| [x] | [x] | 24 | **Productos y servicios**. Registrar, editar, buscar y eliminar productos con código, precio y unidad de medida. | Tal cual | Registra un producto sin unidad de medida: no lo deja. Completo, aparece en la lista. | C18 |
| [x] | [x] | 25 | **Clientes**. Buscar, registrar y modificar clientes por CI, NIT u otro documento. | Tal cual | Registra un cliente y búscalo desde la factura. | C19 |
| [x] | [x] | 26 | **Emitir factura**. Sucursal, actividad, cliente, productos, descuentos, método de pago y casos especiales. No deja facturar en un mes ya consolidado. | Tal cual | Emite una factura de Bs 400: aparece "Factura emitida correctamente". | C20 |
| [x] | [x] | 27 | **PDF de la factura**. Ver, acercar, descargar e imprimir la factura de práctica. | Tal cual | Descarga el PDF: muestra el total, el monto en letras y "sin validez tributaria". | C21 |
| [x] | [x] | 28 | **Anular y revertir**. Anular una factura con motivo, y revertir la anulación una sola vez. | Tal cual | Anula una factura: sale el reporte de anulación. Revierte: vuelve a valer. | C22 |
| [x] | [x] | 29 | **Reportes**. Ventas del día y reporte de emisiones en PDF. | Tal cual | Genera el reporte de emisiones del mes. | C23 |

### E. Declaraciones juradas

| Hecho | Verificado | N.º | Función | Cómo se trae | Cómo comprobarlo | Captura |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | [x] | 30 | **Mis declaraciones**. Lista de formularios pendientes y deudas. Al entrar pregunta por los formularios no recurrentes. | Tal cual | Entra a Declaraciones: aparecen los formularios pendientes del mes. | C24 |
| [x] | [x] | 31 | **Formulario 200 (IVA)**. Se llena con los datos del RCV. Cada casilla explica de dónde sale el importe. Vista previa como borrador. | Tal cual | Tras consolidar, abre el 200: la casilla 13 coincide con las ventas del mes. | C25, C26 |
| [x] | [x] | 32 | **Presentar la declaración**. Queda registrada con un saldo simulado y pasa al extracto. | Tal cual | Presenta el 200: aparece "Declaración registrada". | C27 |
| [x] | [x] | 33 | **Formulario 400 (IT)**. Igual que el 200, para el IT. | Tal cual | Presenta el 400 del mismo mes. | C28 |
| [x] | [x] | 34 | **Formulario 500 (IUE)**. Declaración anual de las 4 empresas, en diciembre. | Tal cual | Con una empresa, en diciembre, abre el formulario 500. | C29 |
| [x] | [x] | 35 | **Formulario 610 y anexo 110 (RC-IVA)**. Para la profesional independiente: registrar facturas en el anexo 110 y liquidar el 610 por trimestre. | Tal cual | Con Irlanda Apaza crea un anexo 110 y liquida el 610. | C30, C31 |
| [x] | [x] | 36 | **Extracto tributario**. Declaraciones presentadas con fechas, orden y saldo. Certificación e impresión. | Tal cual | Después de presentar, el extracto muestra la orden. | C32, C33 |
| [x] | [x] | 37 | **Pago simulado**. Registrar un pago ficticio de una declaración con saldo. | Tal cual | En el extracto: "Detalle de pagos" y luego "Simular pago". | C34 |

### F. Buzón tributario

| Hecho | Verificado | N.º | Función | Cómo se trae | Cómo comprobarlo | Captura |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | [x] | 38 | **Notificaciones**. Buscar, filtrar por estado y ver el detalle de cada notificación. | Tal cual | Abre el buzón: aparecen las notificaciones del contribuyente elegido. | C35 |
| [x] | [x] | 39 | **Documento y constancia en PDF**. Ver el documento, descargarlo e imprimirlo, con su constancia. Al abrirlo queda como leído. | Tal cual | Abre una notificación "No leído": pasa a "Leído" y el PDF se descarga. | C36, C37 |
| [x] | [x] | 40 | **Avisos electrónicos**. Lista de avisos, cada uno con su PDF. | Tal cual | Abre "Avisos Electrónicos". | C38 |
| [x] | [x] | 41 | **Casos del buzón (docente)**. Crear avisos y notificaciones para un contribuyente, guardar como borrador, publicar o retirar. | Se adapta | Como administrador publica un aviso: un estudiante lo ve. Retíralo: desaparece. | C39, C40 |

### G. Banco de ejercicios

| Hecho | Verificado | N.º | Función | Cómo se trae | Cómo comprobarlo | Captura |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | [x] | 42 | **Ejercicios base**. Los 15 ejercicios del simulador (5 contribuyentes por 3 meses) y un caso extra de noviembre. | Tal cual · Max confirma | Abre el banco: aparecen los ejercicios del contribuyente y mes elegidos. | C3 |
| [x] | [x] | 43 | **Mis ejercicios**. Cada estudiante crea, edita, duplica y borra sus propios ejercicios (hasta 50). | Tal cual | Crea "Caso de Ana": aparece en Mis ejercicios, con cupo 1 de 50. | C3, C41 |
| [x] | [x] | 44 | **Pegar facturas desde Excel**. Al crear un ejercicio se pueden pegar filas copiadas de Excel, con validación. | Tal cual | Pega dos filas de Excel: se agregan. Una fecha inválida se rechaza. | C41, C42 |
| [x] | [x] | 45 | **Ejercicios del docente**. Lo que publica el docente aparece a todos en "Del docente". Cada estudiante trabaja su propia copia. | Se adapta | Publica un caso como administrador: dos estudiantes lo resuelven distinto y cada uno ve lo suyo. | C5 |
| [x] | [ ] | 46 | **Cargar los ejercicios propios de Max**. El docente carga ejercicios desde un archivo. Quedan como borrador hasta que Max los revisa. | Depende de Max | Carga el archivo de Max: aparecen como borradores y los estudiantes no los ven. | — |

### H. Lo demás que viene con las pantallas

| Hecho | Verificado | N.º | Función | Cómo se trae | Cómo comprobarlo | Captura |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | [x] | 47 | **Opciones "en desarrollo"**. Más de 30 opciones del menú solo muestran "Este módulo está en desarrollo". | Depende de Max | Quedan como Max decida: visibles con el aviso, o escondidas del menú. | C43 |
| [x] | [x] | 48 | **Pantallas de solo consulta**. Modificar datos del RNC, suspensión, registro masivo y otras: se ven, pero los botones están apagados. En el registro masivo del RCV, "Descargar Plantilla Registro" sí funciona (baja un Excel). | Depende de Max | Igual que la anterior. | C44, C45 |
| [ ] | [ ] | 49 | **Logos oficiales**. Logos de Impuestos Nacionales, SIAT y Oficina Virtual en la portada y los menús. | Depende de Max | Si se cambian: no queda ningún logo oficial y arriba se ve "Simulador de práctica". | C1 |
| [x] | [x] | 50 | **Uso en celular**. Se adapta a pantallas chicas. Las tablas anchas se desplazan de lado. | Tal cual | Abre el simulador en un celular y registra una compra. | C46, C47 |

### I. Otras funciones de las pantallas (encontradas al comparar con el original)

No estaban en la lista original. Vienen con las pantallas de Max, tal cual, y se probaron dentro de la app el 18/12/2026.

| Hecho | Verificado | N.º | Función | Cómo se trae | Cómo comprobarlo | Captura |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | [x] | 51 | **Mi Situación Tributaria**. Resumen de lo que el contribuyente tiene que presentar y pagar, con pestañas, el aviso "Alivio tributario" y el estado de cumplimiento. | Tal cual | En la portada, el ícono de cuadrícula: se abre con el aviso y el estado de cumplimiento. | — |
| [x] | [x] | 52 | **Historial de Procesos Tributarios**. Lo hecho en el mes: consolidación, presentaciones y pagos, cada uno con "Consultar". | Tal cual | Consolida y presenta el 200: aparecen los dos procesos. | — |
| [x] | [x] | 53 | **Campanas del buzón con contador**. En la cabecera, cuántas notificaciones, avisos y mensajes hay sin leer, con los últimos y "Ver todas". No aparecen en el celular. | Tal cual | El docente publica un aviso: la campana sube; al abrir el aviso, baja. | — |
| [x] | [x] | 54 | **Avances archivados**. Al cambiar de ejercicio, lo hecho queda guardado aparte: "Retomar" lo recupera y "Quitar avance" lo borra. Los ejercicios iniciales recuperan lo suyo solos. | Tal cual | Trabaja un ejercicio del banco, vuelve al inicial y luego "Retomar": vuelve tal cual, también al recargar. | — |
| [x] | [x] | 55 | **Día de práctica**. En Facturación, el botón "Día" fija la fecha de emisión dentro del mes. | Tal cual | Elige el día 15: queda guardado al recargar. | — |
| [x] | [x] | 56 | **Direcciones directas y botón Atrás**. Cada pantalla tiene su dirección (por ejemplo, la guía) y Atrás vuelve a la pantalla anterior sin salir del simulador. | Tal cual | Abre el simulador con la dirección de la guía; ve a Extracto y pulsa Atrás. | — |
| [x] | [x] | 57 | **Datos de Usuario**. Al pulsar el círculo con las iniciales: NIT, correo y razón social del contribuyente de práctica. | Tal cual | Pulsa las iniciales arriba a la derecha. | — |

### Capturas

- C1. Portada del simulador al abrirlo. [a-portada.jpg](capturas/funciones/a-portada.jpg)
- C2. Abajo a la derecha, el aviso "Guardado en mi cuenta". [a-guardado.jpg](capturas/funciones/a-guardado.jpg)
- C3. Banco del estudiante A: ejercicios base y su "Caso de Ana", privado. [a-estudiante-a.jpg](capturas/funciones/a-estudiante-a.jpg)
- C4. Banco del estudiante B: no ve el caso de A. [a-estudiante-b.jpg](capturas/funciones/a-estudiante-b.jpg)
- C5. "Del docente": el caso publicado, visible para los estudiantes. [a-del-docente.jpg](capturas/funciones/a-del-docente.jpg)
- C6. Personalizar los accesos rápidos. [b-favoritos.jpg](capturas/funciones/b-favoritos.jpg)
- C7. Modo oscuro. [b-modo-oscuro.jpg](capturas/funciones/b-modo-oscuro.jpg)
- C8. Guía de práctica: los 5 contribuyentes, el mes y los 8 pasos. [b-guia.jpg](capturas/funciones/b-guia.jpg)
- C9. La guía en diciembre: consigna de "Registro desde cero". [b-guia-diciembre.jpg](capturas/funciones/b-guia-diciembre.jpg)
- C10. Ficha del contribuyente en el RNC. [b-rnc-ficha.jpg](capturas/funciones/b-rnc-ficha.jpg)
- C11. Certificación electrónica del RNC. [b-rnc-certificado.jpg](capturas/funciones/b-rnc-certificado.jpg)
- C12. Confirmar compras: pide el tipo de cada factura. [c-confirmar-tipo.jpg](capturas/funciones/c-confirmar-tipo.jpg)
- C13. Registro de ventas, con los botones para bajar CSV y Excel. [c-ventas.jpg](capturas/funciones/c-ventas.jpg)
- C14. Consolidación con "Pista de práctica". [c-consolidacion.jpg](capturas/funciones/c-consolidacion.jpg)
- C15. Constancia de consolidación en PDF. [c-constancia.jpg](capturas/funciones/c-constancia.jpg)
- C16. Consultas de ventas, compras y consolidaciones. [c-consultas.jpg](capturas/funciones/c-consultas.jpg)
- C17. Portal habilitado: "Ya puedes registrar tus productos". [d-habilitar.jpg](capturas/funciones/d-habilitar.jpg)
- C18. Productos y servicios registrados. [d-productos.jpg](capturas/funciones/d-productos.jpg)
- C19. Gestión de clientes. [d-clientes.jpg](capturas/funciones/d-clientes.jpg)
- C20. Factura emitida, con su vista previa. [d-factura-emitida.jpg](capturas/funciones/d-factura-emitida.jpg)
- C21. PDF de la factura descargado (parte superior). [d-factura-pdf.jpg](capturas/funciones/d-factura-pdf.jpg)
- C22. Anulación de facturas. [d-anular.jpg](capturas/funciones/d-anular.jpg)
- C23. Reporte de emisiones en PDF. [d-reporte.jpg](capturas/funciones/d-reporte.jpg)
- C24. Mis declaraciones: formularios pendientes. [e-pendientes.jpg](capturas/funciones/e-pendientes.jpg)
- C25. Formulario 200 con sus casillas. [e-f200.jpg](capturas/funciones/e-f200.jpg)
- C26. Vista previa del 200 como borrador. [e-f200-borrador.jpg](capturas/funciones/e-f200-borrador.jpg)
- C27. "Declaración registrada", con el saldo simulado. [e-presentada.jpg](capturas/funciones/e-presentada.jpg)
- C28. Formulario 400 presentado. [e-f400.jpg](capturas/funciones/e-f400.jpg)
- C29. Formulario 500 (IUE). [e-f500.jpg](capturas/funciones/e-f500.jpg)
- C30. Formulario 610 y anexo 110: lista por gestión. [e-f610.jpg](capturas/funciones/e-f610.jpg)
- C31. Registro de un formulario 110. [e-anexo110.jpg](capturas/funciones/e-anexo110.jpg)
- C32. Extracto con las declaraciones presentadas. [e-extracto.jpg](capturas/funciones/e-extracto.jpg)
- C33. Acciones del extracto: certificación y detalle de pagos. [e-extracto-acciones.jpg](capturas/funciones/e-extracto-acciones.jpg)
- C34. Detalle de pago simulado. [e-pago.jpg](capturas/funciones/e-pago.jpg)
- C35. Notificaciones del buzón. [f-notificaciones.jpg](capturas/funciones/f-notificaciones.jpg)
- C36. Documento de una notificación. [f-documento.jpg](capturas/funciones/f-documento.jpg)
- C37. PDF de una notificación (parte superior). [f-buzon-pdf.jpg](capturas/funciones/f-buzon-pdf.jpg)
- C38. Avisos electrónicos. [f-avisos.jpg](capturas/funciones/f-avisos.jpg)
- C39. Panel del docente "Casos del buzón". [f-docente-casos.jpg](capturas/funciones/f-docente-casos.jpg)
- C40. El docente crea una notificación: borrador o publicar. [f-docente-nueva.jpg](capturas/funciones/f-docente-nueva.jpg)
- C41. Crear ejercicio, con "Pegar facturas desde Excel". [g-editor.jpg](capturas/funciones/g-editor.jpg)
- C42. "Caso de Ana" con título y consigna, antes de guardar. [g-editor-lleno.jpg](capturas/funciones/g-editor-lleno.jpg)
- C43. Opción "Este módulo está en desarrollo". [h-en-desarrollo.jpg](capturas/funciones/h-en-desarrollo.jpg)
- C44. Modificación de datos del RNC: solo consulta. [h-rnc-maqueta.jpg](capturas/funciones/h-rnc-maqueta.jpg)
- C45. Registro masivo: botones apagados. [h-masivo-maqueta.jpg](capturas/funciones/h-masivo-maqueta.jpg)
- C46 y C47. En celular: compras y formulario 200. [h-celular.jpg](capturas/funciones/h-celular.jpg) [h-celular-f200.jpg](capturas/funciones/h-celular-f200.jpg)

## 2. Lo que no se trae

| Reemplazo hecho | N.º | Función del paquete | Por qué no se trae | Qué la reemplaza en la app |
| --- | --- | --- | --- | --- |
| [ ] | 1 | **Inicio de sesión propio del simulador**. Elegir cuenta de prueba: Estudiante A, Estudiante B, Docente o Cuenta gratuita. | Es solo de la demo. | El inicio de sesión de la app: correo y contraseña, o Google. |
| [ ] | 2 | **Botón "Cambiar cuenta de prueba"**. La barra de arriba de la demo. | Es solo de la demo. | Cerrar sesión en la app e iniciar con otra cuenta. |
| [ ] | 3 | **Abrir el simulador dentro de un recuadro de la biblioteca** | Dentro de la app no hace falta. | Se abre a pantalla completa, con un enlace para volver a la biblioteca. |
| [ ] | 4 | **Pase de entrada de un solo uso y consulta de la suscripción a otro servidor** | Servían para unir dos sistemas separados. | El simulador usa la misma sesión de la app, y la app ya sabe si la membresía está vigente. |
| [ ] | 5 | **Instalación en un sitio aparte**. siat.elartecontable.com | Necesitaría un servidor con Node, que el hosting no tiene. | Va dentro de la misma página de la biblioteca. |
| [ ] | 6 | **Programa propio que guarda los datos** | Está hecho en Node. | La app guarda y entrega los datos, con las mismas reglas y límites. |
| [ ] | 7 | **Base de datos propia del simulador** | Sería otra base para mantener. | Dos tablas nuevas en la base de la app. |
| [ ] | 8 | **Copias de seguridad propias** | Iban con la base propia. | Las copias normales de la base de la app. |
| [ ] | 9 | **Demo para Windows**. Instalar Node 24 y abrir ABRIR-SIAT. | Era solo para probarlo en una computadora. | Se usa desde el navegador; nadie instala nada. |
| [ ] | 10 | **Instrucciones para instalarlo en otro servidor** | No aplica: no se instala aparte. | Este documento y el plan de integración. |

## 3. Lo que no existe en el simulador

No hay nada que traer. Si Max lo quiere, es trabajo nuevo y se conversa aparte.

| N.º | Qué no existe | Qué hay hoy |
| --- | --- | --- |
| 1 | Ver o calificar el trabajo de cada estudianteTampoco hay una lista de estudiantes. | Solo el estudiante ve su trabajo. |
| 2 | Facturas con QR, CUF y código de control reales | El QR es decorativo y los códigos son de práctica. |
| 3 | Subir archivos Excel (.xlsx) | Se puede pegar desde Excel al crear un ejercicio, en el registro masivo del anexo 110 y en el cuadro de detalle de un caso del buzón. El RCV trae una plantilla Excel para descargar. |
| 4 | Rectificar o modificar declaraciones presentadas | Solo muestra un aviso. |
| 5 | RC-IVA de dependientes | Solo existe el de contribuyente directo (formulario 610). |
| 6 | Borrar casos del buzón | Solo se retiran. |
| 7 | Mensajes y dispositivos del buzón | Las dos pantallas están vacías. |
