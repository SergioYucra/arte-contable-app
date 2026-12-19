# SIAT Académico: preguntas antes de publicarlo

Max, revisamos y probamos el simulador completo. Funciona: facturar, registrar y confirmar
compras, consolidar, presentar el IVA y el IT, el extracto, el buzón, el banco de ejercicios y
las cuentas de estudiante y de docente. Antes de ponerlo en la página necesitamos que nos
confirmes lo siguiente. Al final están los ejercicios que trae el simulador, para que los revises.

## Necesitamos la respuesta para poder publicarlo

1. **¿Quién puede entrar?**
   ¿Todo estudiante con membresía vigente, o el simulador se vende aparte, con otro precio?
   Si no nos dices nada, lo dejamos para cualquier membresía vigente.

2. **Logos de Impuestos Nacionales.**
   El simulador muestra los logos de Impuestos Nacionales, SIAT y Oficina Virtual Tributaria.
   ¿Tienes permiso para usarlos en un servicio que se cobra?
   Si no lo tienes, te recomendamos cambiarlos por logos propios y poner arriba, siempre
   visible, "Simulador de práctica de El Arte de la Contabilidad".

3. **¿Quieres ver o calificar lo que hace cada estudiante?**
   Hoy solo el estudiante ve su propio trabajo. El docente puede publicar ejercicios y avisos,
   pero no ve las respuestas de nadie. Si lo necesitas, es trabajo nuevo y no entra en esta
   primera versión.

4. **¿Quién va a publicar ejercicios y avisos?**
   ¿Solo tú, o habrá otros docentes?

5. **Confirmar los ejercicios.**
   Son lo que verán todos los estudiantes, así que necesitamos que los confirmes antes de
   publicar:
   - **Los que trae el simulador:** 15 ejercicios (5 contribuyentes por octubre, noviembre y
     diciembre), un caso extra de noviembre, las facturas precargadas del anexo 110 y los casos
     del buzón. Están en la tabla de abajo: marca cada uno o anota qué hay que corregir.
   - **Tus ejercicios propios:** si ya tienes ejercicios creados, pásanos el archivo o dinos cómo
     sacarlos. Los cargamos como borradores y tú los revisas y confirmas antes de que los vean
     los estudiantes.

6. **Versiones nuevas.**
   ¿Vas a seguir mejorando el simulador con la IA? Si es así, ¿cómo y cada cuánto nos pasas las
   versiones nuevas?

7. **Opciones que dicen "en desarrollo".**
   Más de 30 opciones del menú solo muestran "Este módulo está en desarrollo". Otras se ven pero
   no funcionan (carga masiva, rectificar, modificar datos del RNC).
   ¿Alguna tiene que estar lista para el lanzamiento? ¿O salen así, o mejor las escondemos?

8. **Fechas y valores fijos.**
   Los ejercicios son solo de octubre, noviembre y diciembre de 2026. La UFV, el dólar y el
   salario mínimo están fijos. ¿Alcanza así para lanzar? ¿Quién los actualiza en 2027?

9. **Cálculos que conviene confirmar con un contador:**
   - Formulario 610: descuenta el 13 % de **2 salarios mínimos** por mes. Nuestra calculadora
     RC-IVA, siguiendo a boliviaimpuestos, aplica **1 salario mínimo** por el DS 5383 en el caso
     de dependientes. ¿Cuál corresponde en el 610?
   - "RC-IVA Dependientes" es solo el nombre del menú: el simulador calcula el caso de
     contribuyente directo, no el de dependientes.
   - Formulario 500 (IUE): no tiene mantenimiento de valor, multas ni intereses, y la casilla
     345 se puede llenar pero no entra en el cálculo.
   - En facturación, la sucursal 0 figura como "Domicilio fiscal" y la 1 como "Casa matriz".
   - Las fechas de vencimiento son fijas, no según la terminación del NIT.

## Importantes, pueden esperar unos días

10. Si a un estudiante se le vence la membresía, ¿conserva lo que hizo para cuando renueve?
    (Hoy sí.)
11. ¿Están bien los límites de 50 ejercicios por estudiante y 100 avisos del docente?
12. ¿Lo van a usar en el celular o solo en computadora? Funciona en celular, pero las tablas
    grandes se mueven de lado.

## Ejercicios para confirmar

Importes en bolivianos.

- **Octubre · "Consulta de declaraciones presentadas":** 1 compra y 1 venta, con el IVA y el IT
  ya presentados. El estudiante revisa el extracto.
- **Noviembre · "Compras, ventas y declaración mensual":** 5 compras y 4 ventas. En todos los
  contribuyentes, la factura de energía incluye Bs 30 sin derecho a crédito y la factura 328 es
  una compra de uso personal.
- **Diciembre · "Registro desde cero":** el estudiante registra a mano 1 compra (4/12, factura
  730) y 1 venta (12/12, factura 105), consolida y declara.

| Contribuyente | Octubre | Noviembre | Diciembre | Bien |
| --- | --- | --- | --- | --- |
| 1. El Arte de la Contabilidad S.A. (material de escritorio, La Paz) | Compra 9.250 · Venta 6.500 | Compras 15.000 · Ventas 25.000. "Distingue la compra de uso personal de las compras del negocio. Revisa qué parte de la factura de energía genera crédito fiscal." | Compra 3.400 · Venta 6.500 | ☐ |
| 2. Conta Max S.R.L. (desarrollo de software, Cochabamba) | Compra 11.500 · Venta 8.500 | Compras 16.075 · Ventas 29.200 · Crédito anterior 420. "Revisa el crédito fiscal anterior y comprueba cuánto se utiliza en la casilla 635 del formulario 200." | Compra 2.850 · Venta 8.500 | ☐ |
| 3. Perrito Contador S.R.L. (accesorios para mascotas, Santa Cruz) | Compra 12.640 · Venta 3.580 | Compras 20.470 · Ventas 14.590. "Separa los consumos personales de las compras para reventa. Compara el débito y el crédito fiscal e identifica el saldo al cierre." | Compra 5.650 · Venta 3.580 | ☐ |
| 4. Max Apaza Luna (equipos de computación, El Alto) | Compra 15.300 · Venta 10.250 | Compras 20.650 · Ventas 29.510 · Crédito anterior 280. "Revisa el tipo de contribuyente y el mes de cierre. Verifica el total de ventas que se transfiere a los formularios 200 y 400." | Compra 3.580 · Venta 10.250 | ☐ |
| 5. Irlanda Apaza Luna (profesional independiente, contabilidad, La Paz) | Compra 1.850 · Venta 3.250 | Compras 3.165 · Ventas 8.980. "Distingue los servicios profesionales de los gastos personales. Revisa qué obligaciones son mensuales y cuál corresponde al cierre del trimestre." | Compra 465 · Venta 3.250, más anexo 110 y formulario 610 | ☐ |

Además:

- ☐ Caso extra de noviembre, "Compras sin ventas": 4 compras por un total de Bs 742.
- ☐ IUE anual (formulario 500): en diciembre lo presentan los contribuyentes 1 a 4.
- ☐ Facturas precargadas del anexo 110 de Irlanda Apaza, para el formulario 610 de cada trimestre.
- ☐ Casos del buzón: 13 notificaciones y 38 avisos de práctica repartidos entre los 5
  contribuyentes.
