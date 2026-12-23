# Pantallas del SIAT Académico: qué se cambió respecto a lo que entregó Max

Esta carpeta guarda las pantallas del simulador **tal como las entregó Max el 17/12/2026**:
`app/lab.html` y todo `public/`. Sus sumas de verificación están en `SHA256SUMS.txt`, que vino
en el mismo paquete.

Del paquete **no** se trajo su servidor (Node), ni su conexión con la biblioteca, ni la demo:
eso lo hace ahora el módulo `app/Modules/SiatAcademico`.

## Archivos cambiados

Solo uno. Su suma nueva está en `PARCHES.sha256`.

### `public/cuenta.js`

Es el archivo que habla con el servidor. Tres cambios, marcados en el código con
`[Parche de la app]`:

1. **Dirección dentro de la app.** Los pedidos de datos se anteponen con la dirección del
   simulador en la app (`inicial.base`, hoy `/siat-academico`). Antes iban a la raíz del sitio
   porque el simulador vivía en un sitio propio.
2. **Sesión de la app.** Cada pedido lleva el token CSRF de Laravel (`inicial.csrf`) y pide la
   respuesta en JSON. El estado 419 (sesión vencida en Laravel) se trata igual que el 401: el
   simulador muestra su pantalla de "vuelve a entrar".
3. **Enlace para volver.** En esa pantalla final se agrega el botón "Volver a El Arte de la
   Contabilidad" (`inicial.volver`).

Los tres usan un valor por defecto cuando el dato no viene, así que las pruebas de cálculo de
Max siguen pasando sin cambios.

## Ajustes de diseño de la app (no cambian ningún archivo de Max)

`ajustes/ajustes-app.css` es una hoja de estilos de la app. `SiatScreens` la agrega al final del
`<head>` cuando arma la página, después de las hojas de Max, y la entrega como un archivo más
del simulador. Está fuera de `app/` y `public/`, así que la comparación con `SHA256SUMS.txt` no
cambia.

Nació de la revisión de diseño del 18/12/2026: se recorrieron todas las pantallas y ventanas en
1440, 1024, 768 y 360 px de ancho, midiendo la distancia entre botones y lo que se salía de la
pantalla. En pantalla solo cambia separaciones y anchos:

| Dónde | Qué pasaba | Ajuste |
| --- | --- | --- |
| Guía de práctica, tarjeta "IUE anual · Formulario 500" | "Gestión 2025" y "Gestión 2026" uno encima del otro, sin espacio | Lado a lado, a 10 px |
| Pie de todas las ventanas | Botones a 10 px (4 px en Facturación, 7 px en el celular) | 16 px; 12 px en el celular |
| Facturación: filas de botones | Registrar, Actualizar, Dar Baja, Salir; Buscar y Limpiar; Generar Reporte, a 3 px | 12 px |
| Facturación: botones debajo de las casillas | "Adicionar" en la factura; "Buscar" y "Limpiar" en Facturas emitidas, a 5 px | 12 px |
| Facturación, Gestión de Productos | El buscador a 5 px de "Añadir Producto" | 14 px |
| Facturación, Gestión Masiva de Productos | "Adjuntar archivo" a 5 px de la fila de botones | 14 px |
| Compras y Ventas, carga masiva | Importar, Procesar y Cancelar a 4 px | 12 px |
| Banco de ejercicios y buzón del docente | Abrir, Editar, Duplicar y Publicar a 7 px | 10 px |
| RC-IVA, pantallas de referencia, en el celular | La lista de opciones se salía por la derecha | Se ajusta al ancho |
| Compras y Ventas en el celular | Botones apilados a 7 px, también entre la última lista del filtro y "Buscar" o "Verificar" | 10 a 11 px |
| Guía de práctica en el celular | Los cinco contribuyentes a 5 px | 8 px |

Y una para la impresión (revisión del 20/12/2026), al final de la hoja:

| Dónde | Qué pasaba | Ajuste |
| --- | --- | --- |
| Todo lo que se imprime en el simulador | Max pide 10 mm de margen (`app.css`), pero la hoja del buzón pide "A4 sin margen" (`buzon.css`) y una regla de página vale para todo el simulador. El extracto tributario y el certificado del RNC salían con el texto a 0 mm del borde del papel, que la impresora corta | Vuelven los 10 mm para todo. Las hojas A4 que dibuja el simulador (documentos del buzón, factura, reporte de emisiones) usan una página propia, A4 y sin margen, como antes |

Se dejaron como estaban, a propósito: las pestañas y los números de página, que van juntos como
en el SIAT; los renglones de los menús laterales; y las tablas anchas, que en el celular se
desplazan de lado dentro de su recuadro.

Cuando Max mande una versión nueva, conviene pasarle esta hoja para que la incorpore. Si lo hace,
se borran las reglas que ya traiga.

## Cómo comprobar que nadie cambió nada más

```
php artisan siat:verificar
```

Compara cada archivo con `SHA256SUMS.txt` y con `PARCHES.sha256`. Lo mismo comprueba la prueba
`ScreensIntegrityTest`.

## Cuando Max mande una versión nueva

1. Reemplazar `app/`, `public/` y `SHA256SUMS.txt` por los de la entrega nueva.
2. Revisar qué cambió en `cuenta.js` y volver a aplicar los tres cambios de arriba.
3. Actualizar `PARCHES.sha256` con la suma nueva de `public/cuenta.js`.
4. Correr `php artisan siat:verificar` y todas las pruebas del módulo.
5. Si la entrega cambia lo que el simulador guarda o pide, revisar también
   `app/Modules/SiatAcademico/Services/SiatRules.php`, que es la copia de sus validaciones.

Los archivos de esta carpeta se guardan byte por byte (`.gitattributes`), sin convertir saltos
de línea, para que las sumas coincidan en cualquier computadora.
