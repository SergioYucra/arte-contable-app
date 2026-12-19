<?php

/*
| Prepara las cuentas de prueba de la suite e2e del SIAT Académico y deja en cero su trabajo.
|
|   php tests/siat-academico/e2e/preparar-cuentas.php
|
| Crea (o reinicia) cinco cuentas siat.e2e.*@arte-contable.test con la clave de SIAT_E2E_CLAVE
| (por defecto Siat-E2e-2026!). Por eso se niega a correr en producción: son cuentas con clave
| conocida. No toca ninguna otra cuenta.
*/

use App\Models\Subscription;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

require __DIR__.'/../../../vendor/autoload.php';
$app = require __DIR__.'/../../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (app()->environment('production')) {
    fwrite(STDERR, "No se preparan cuentas de prueba en producción (APP_ENV=production).\n");
    exit(1);
}

$clave = getenv('SIAT_E2E_CLAVE') ?: 'Siat-E2e-2026!';

// correo => [nombre, rol, con membresía]
$cuentas = [
    'siat.e2e.ana@arte-contable.test' => ['Ana E2E', 'User', true],
    'siat.e2e.beto@arte-contable.test' => ['Beto E2E', 'User', true],
    'siat.e2e.ceci@arte-contable.test' => ['Ceci E2E', 'User', true],
    'siat.e2e.gratis@arte-contable.test' => ['Gabi E2E', 'User', false],
    'siat.e2e.docente@arte-contable.test' => ['Docente E2E', 'Admin', false],
];

$ids = User::withTrashed()->whereIn('email', array_keys($cuentas))->pluck('id');
DB::table('siat_progress')->whereIn('user_id', $ids)->delete();
DB::table('siat_contents')->whereIn('user_id', $ids)->delete();
DB::table('sessions')->whereIn('user_id', $ids)->delete();

foreach ($cuentas as $correo => [$nombre, $rol, $miembro]) {
    Role::findOrCreate($rol, 'web');

    $user = User::withTrashed()->firstOrNew(['email' => $correo]);
    $user->forceFill(['name' => $nombre, 'password' => $clave, 'email_verified_at' => now(), 'deleted_at' => null])->save();
    $user->syncRoles([$rol]);

    Subscription::where('user_id', $user->id)->delete();

    if ($miembro) {
        Subscription::create([
            'user_id' => $user->id,
            'book_edition_id' => null,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subDay(),
            'expires_at' => now()->addDays(30),
        ]);
    }

    echo str_pad($correo, 40), $rol === 'Admin' ? ' docente' : ($miembro ? ' con membresía' : ' sin membresía'), "\n";
}

app(PermissionRegistrar::class)->forgetCachedPermissions();
echo 'Acceso al simulador en este servidor: ', config('siat.acceso'), " (la suite necesita \"miembros\").\n";
