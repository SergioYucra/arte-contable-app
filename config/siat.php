<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Interruptor de estreno del simulador SIAT Académico
    |--------------------------------------------------------------------------
    |
    |   nadie    : apagado. No aparece en el menú y sus páginas responden 404.
    |   personal : solo el personal administrativo, para revisarlo antes de abrirlo.
    |   miembros : personal administrativo y estudiantes con membresía vigente.
    |
    | Un valor que no sea uno de estos tres se trata como "personal".
    |
    */

    'acceso' => env('SIAT_ACADEMICO_ACCESO', 'personal'),

    /*
    | Conexión de base de datos de las tablas siat_ (null usa la de la app).
    | Permite llevarlas a otra base sin tocar el código.
    */

    'connection' => env('SIAT_ACADEMICO_DB_CONNECTION'),

];
