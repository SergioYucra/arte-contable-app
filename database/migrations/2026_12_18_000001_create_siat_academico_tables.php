<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tablas del simulador SIAT Académico (app/Modules/SiatAcademico).
 *
 * Reemplazan a las dos tablas SQLite del servidor original (`avances` y `contenidos`,
 * servidor/datos.mjs:85). Son tablas nuevas con prefijo `siat_`: no se agregan columnas a
 * las que ya existen. Los datos van como texto JSON, sin columnas JSON ni triggers, para que
 * sirvan igual en el MySQL del hosting y en SQLite.
 *
 * Con SIAT_ACADEMICO_DB_CONNECTION se pueden crear en otra base; en ese caso no llevan la
 * llave a `users`, que queda en la base de la app.
 */
return new class extends Migration
{
    public function up(): void
    {
        $connection = config('siat.connection');
        $sameDatabase = $connection === null;

        // El avance de cada estudiante: una fila por persona, con todos sus contribuyentes de práctica.
        Schema::connection($connection)->create('siat_progress', function (Blueprint $table) use ($sameDatabase) {
            $table->unsignedBigInteger('user_id')->primary();
            $table->unsignedInteger('version');
            $table->longText('data'); // hasta 4 MiB
            $table->unsignedBigInteger('updated_ms');

            if ($sameDatabase) {
                $table->foreign('user_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
            }
        });

        // Banco de ejercicios ("ej") y casos del buzón ("bz"), privados o publicados por el docente.
        Schema::connection($connection)->create('siat_contents', function (Blueprint $table) use ($sameDatabase) {
            $table->uuid('id')->primary();
            $table->string('kind', 2);
            $table->unsignedBigInteger('user_id');
            $table->boolean('shared');
            $table->unsignedInteger('version');
            $table->unsignedBigInteger('updated_ms');
            $table->string('title', 130);
            $table->string('nit', 1);
            $table->string('month', 2)->nullable();
            $table->unsignedSmallInteger('rows_count')->nullable();
            $table->mediumText('data'); // hasta 150 KB

            $table->index(['kind', 'user_id', 'updated_ms'], 'siat_contents_own');
            $table->index(['kind', 'shared', 'updated_ms'], 'siat_contents_shared');

            if ($sameDatabase) {
                $table->foreign('user_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
            }
        });
    }

    public function down(): void
    {
        $connection = config('siat.connection');

        Schema::connection($connection)->dropIfExists('siat_contents');
        Schema::connection($connection)->dropIfExists('siat_progress');
    }
};
