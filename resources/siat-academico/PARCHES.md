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
