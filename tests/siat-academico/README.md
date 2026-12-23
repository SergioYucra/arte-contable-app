# Pruebas de cálculo del SIAT Académico (las de Max)

Son las tres pruebas de cálculo que vinieron en el paquete de Max, sin cambios. Cargan las
pantallas del simulador con un navegador simulado y comprueban la guía de práctica, la
facturación, los formularios 200, 400, 500 y 610, el extracto, el buzón y los PDF.

Se corren con Node (22 o más nuevo) **desde la carpeta de las pantallas**, porque leen
`app/lab.html` y `public/` desde donde se las llama:

```
cd resources/siat-academico
node ../../tests/siat-academico/practica.cjs
node ../../tests/siat-academico/facturacion.cjs
node ../../tests/siat-academico/tributos.cjs
```

Cada una termina con una línea que empieza con el nombre de lo que comprobó ("Buzón OK…",
"Facturación OK…", "RCV parcial, IVA, IT…"). Si algo falla, se detiene con el error.

Correrlas cada vez que Max mande una versión nueva o se toque `public/cuenta.js`
(ver `resources/siat-academico/PARCHES.md`).

No se trajo `integracion.test.mjs`: prueba el servidor en Node de Max, que aquí reemplaza el
módulo `app/Modules/SiatAcademico`. Su equivalente son las pruebas de
`tests/Feature/SiatAcademico`.
