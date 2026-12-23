<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Interruptor de estreno del simulador SIAT Académico
    |--------------------------------------------------------------------------
    |
    |   miembros : personal administrativo y estudiantes con membresía vigente.
    |   personal : solo el personal administrativo, para revisarlo antes de abrirlo.
    |   nadie    : apagado. No aparece en el menú y sus páginas responden 404.
    |
    | Sin la variable en el .env, o vacía, queda en "miembros". Antes quedaba en "personal" y una
    | copia recién instalada no les mostraba el simulador a los estudiantes (22/12/2026).
    | Una palabra que no sea ninguna de las tres se trata como "personal": si alguien intentó
    | cerrarlo y la escribió mal, queda cerrado para los estudiantes.
    |
    */

    'acceso' => env('SIAT_ACADEMICO_ACCESO', 'miembros'),

    /*
    | Conexión de base de datos de las tablas siat_ (null usa la de la app).
    | Permite llevarlas a otra base sin tocar el código.
    */

    'connection' => env('SIAT_ACADEMICO_DB_CONNECTION'),

];
