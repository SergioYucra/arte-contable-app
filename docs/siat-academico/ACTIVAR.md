# SIAT Académico: cómo abrirlo a los estudiantes en una copia local

Para quien tiene una copia local de El Arte de la Contabilidad, por ejemplo para revisar la
propuesta del simulador. 22/12/2026. Hay una versión en PDF, con capturas:
`SIAT-ACADEMICO-COMO-ACTIVARLO.pdf`, que no está en el repositorio.

## Qué pasaba

Con el administrador el simulador se veía. Un estudiante con membresía, en cambio, no tenía la
entrada **SIAT Académico** en el menú, y si escribía la dirección le salía "no encontrado".

No era la membresía. El simulador tiene un interruptor de estreno, `SIAT_ACADEMICO_ACCESO`. Si no
estaba en el `.env`, quedaba en "solo personal". Desde el 22/12/2026, sin la variable queda abierto
a los estudiantes con membresía.

## Opción A (recomendada): actualizar la rama

```
git fetch origin
git checkout propuesta/siat-academico
git pull
php artisan migrate          # solo si faltan las tablas siat_progress y siat_contents
php artisan config:clear
```

Después, reinicia el servidor: `php artisan serve`, el contenedor de Docker, Laragon o XAMPP. No hace
falta tocar el `.env`.

Si en tu `.env` ya hay una línea `SIAT_ACADEMICO_ACCESO=personal`, bórrala o cámbiala a `miembros`.
Lo que diga el `.env` manda sobre el valor por defecto.

## Opción B: sin actualizar la rama

1. Abre el archivo `.env` de la raíz del proyecto, el mismo donde están `APP_URL` y `DB_CONNECTION`.
2. Agrega al final esta línea:

   ```
   SIAT_ACADEMICO_ACCESO=miembros
   ```

3. Borra la configuración guardada: `php artisan config:clear`.
4. Reinicia el servidor.

Si alguna vez se corrió `php artisan config:cache`, Laravel no vuelve a leer el `.env` hasta que se
corre `config:clear`. Por eso el paso 3 no se puede saltar.

## Cómo comprobar que quedó

```
php artisan tinker --execute="echo config('siat.acceso');"
```

Tiene que decir `miembros`. Después entra con un estudiante con membresía. En el menú de la izquierda
tiene que aparecer **SIAT Académico**, y en esa página, el botón **Abrir el simulador**.

## ¿Hace falta alguna llave o permiso de usuario?

No. El simulador no tiene llave, clave ni permiso propio:

- **Estudiante:** solo necesita una membresía vigente, la misma que abre los libros completos.
  Arriba a la derecha le dice "Lectura 100% desbloqueada".
- **Docente:** es la cuenta de administrador, con rol Admin o SuperAdmin. Entra sin membresía y
  además puede publicar ejercicios y avisos para todos.
- **Cuenta sin membresía:** ve la entrada en el menú, pero adentro encuentra la invitación a la
  membresía y no puede abrir el simulador.

Si tu estudiante de prueba no tiene membresía, dale una con un código. Se explica a continuación.

## Dar membresía a un estudiante de prueba con un código

Con la cuenta de **administrador**:

1. En el menú, **Suscripciones y pagos**.
2. Pestaña **Códigos de acceso** y **Crear códigos**.
3. Deja **Según un plan activo**, elige el plan y pulsa **Generar 1 código**.
4. Copia el código que aparece, por ejemplo `AC-B6EQ-5PMA`.

Con la cuenta del **estudiante**:

5. En el menú, **Membresía y planes** y **Tengo un código**.
6. Escribe el código y pulsa **Canjear código**.
7. En el menú aparece **SIAT Académico**. Ahí está **Abrir el simulador**.

## Las tres posiciones del interruptor

| `SIAT_ACADEMICO_ACCESO` | Quién lo ve |
| --- | --- |
| `miembros`, sin la variable o vacía | El personal y los estudiantes con membresía. Las cuentas sin membresía ven la invitación. |
| `personal` | Solo los administradores. Los estudiantes no ven ni la entrada del menú. |
| `nadie` | Nadie: el simulador no aparece. Los avances no se borran. |

Una palabra distinta de estas, por ejemplo mal escrita, se toma como `personal`.
