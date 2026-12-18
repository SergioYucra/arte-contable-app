<?php

namespace App\Modules\SiatAcademico\Services;

use App\Models\User;
use App\Modules\SiatAcademico\Exceptions\SiatRejection;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use stdClass;

/**
 * Guarda y devuelve los datos del simulador: el avance de cada estudiante, el banco de
 * ejercicios y los casos del buzón. Es la traducción de `abrirDatos` (servidor/datos.mjs:82),
 * con las mismas respuestas, cupos y control de versión.
 *
 * Cada registro tiene un número de versión. Quien guarda manda la versión que leyó; si otra
 * pestaña guardó antes, se rechaza con 409 en lugar de pisar lo más nuevo.
 */
class SiatStore
{
    public const EXERCISE = 'ej';

    public const MAILBOX = 'bz';

    /** Avance con el que arranca quien nunca entró (datos.mjs:168). */
    public const EMPTY_STATE = '{"active":"1","profiles":{}}';

    /**
     * `leer` (datos.mjs:166). El avance se entrega como texto JSON, tal como se guardó.
     *
     * @return array{version: int, state: string}
     */
    public function readProgress(User $user): array
    {
        $row = $this->table('siat_progress')->where('user_id', $user->id)->first(['version', 'data']);

        if ($row === null) {
            return ['version' => 0, 'state' => self::EMPTY_STATE];
        }

        // Solo se guarda lo que pasó por SiatRules::progress(): siempre es un objeto JSON.
        $state = (string) $row->data;

        return ['version' => (int) $row->version, 'state' => str_starts_with($state, '{') ? $state : self::EMPTY_STATE];
    }

    /**
     * `guardarAvance` (datos.mjs:170).
     *
     * @return array{version: int}
     */
    public function saveProgress(User $user, mixed $x): array
    {
        SiatRules::require(SiatRules::isObject($x));
        $version = SiatRules::integer(SiatRules::prop($x, 'version'), 0, SiatRules::MAX_VERSION);
        $payload = SiatRules::encode(SiatRules::progress(SiatRules::prop($x, 'state')));
        SiatRules::require(
            strlen($payload) <= SiatRules::PROGRESS_BYTES,
            'El avance supera 4 MiB. Limpia los avances anteriores en el banco.',
            413,
        );

        if ($version === 0) {
            try {
                $this->table('siat_progress')->insert([
                    'user_id' => $user->id,
                    'version' => 1,
                    'data' => $payload,
                    'updated_ms' => $this->now(),
                ]);
            } catch (UniqueConstraintViolationException) {
                throw SiatRejection::conflict();
            }

            return ['version' => 1];
        }

        $changed = $this->table('siat_progress')
            ->where('user_id', $user->id)
            ->where('version', $version)
            ->update(['version' => $version + 1, 'data' => $payload, 'updated_ms' => $this->now()]);

        if ($changed === 0) {
            throw SiatRejection::conflict();
        }

        return ['version' => $version + 1];
    }

    /**
     * `lista` (datos.mjs:104): "Mis ejercicios" o "Del docente", con búsqueda por título y de a 10.
     *
     * @param  array<string, mixed>  $params  Parámetros de la dirección, sin tocar.
     * @return array<string, mixed>
     */
    public function listExercises(User $user, bool $teacher, array $params): array
    {
        $own = ($params['lista'] ?? null) !== 'docente';
        $search = $params['buscar'] ?? '';
        $text = SiatRules::line(is_string($search) ? $search : '', 80);

        $filtered = fn (): Builder => $this->table('siat_contents')
            ->where('kind', self::EXERCISE)
            ->when($own, fn (Builder $q) => $q->where('user_id', $user->id), fn (Builder $q) => $q->where('shared', true))
            ->when($text !== '', fn (Builder $q) => $q->whereRaw('instr(lower(title), lower(?)) > 0', [$text]));

        $total = $filtered()->count();
        $mine = $this->table('siat_contents')->where('kind', self::EXERCISE)->where('user_id', $user->id)->count();
        $pages = max(1, (int) ceil($total / SiatRules::PAGE_SIZE));
        $page = min($pages, SiatRules::integer($this->pageNumber($params['pagina'] ?? null), 1, 1_000_000));

        $rows = $filtered()
            ->orderByDesc('updated_ms')
            ->orderBy('id')
            ->limit(SiatRules::PAGE_SIZE)
            ->offset(($page - 1) * SiatRules::PAGE_SIZE)
            ->get(['id', 'version', 'user_id', 'shared', 'updated_ms', 'title', 'nit', 'month', 'rows_count']);

        return [
            'teacher' => $teacher,
            'propios' => $mine,
            'limite' => $teacher ? SiatRules::TEACHER_LIMIT : SiatRules::PERSONAL_LIMIT,
            'pagina' => $page,
            'paginas' => $pages,
            'total' => $total,
            'items' => $rows->map(fn (stdClass $r): array => [
                'id' => $r->id,
                'shared' => (bool) $r->shared,
                'own' => (int) $r->user_id === (int) $user->id,
                'version' => (int) $r->version,
                'updated' => (int) $r->updated_ms,
                'exercise' => [
                    'nit' => $r->nit,
                    'month' => $r->month,
                    'title' => $r->title,
                    'count' => (int) $r->rows_count,
                ],
            ])->all(),
        ];
    }

    /**
     * `detalle` (datos.mjs:120): un ejercicio propio o publicado.
     *
     * @return array<string, mixed>
     */
    public function showExercise(User $user, string $id): array
    {
        if (! SiatRules::isValidId($id)) {
            throw SiatRejection::missing();
        }

        $row = $this->table('siat_contents')
            ->where('kind', self::EXERCISE)
            ->where('id', $id)
            ->where(fn (Builder $q) => $q->where('user_id', $user->id)->orWhere('shared', true))
            ->first();

        if ($row === null) {
            throw SiatRejection::missing();
        }

        return $this->view($user, $row);
    }

    /**
     * `buzon` (datos.mjs:126): los casos publicados y, para el docente, también sus borradores.
     *
     * @return array<string, mixed>
     */
    public function listMailbox(User $user, bool $teacher): array
    {
        $rows = $this->table('siat_contents')
            ->where('kind', self::MAILBOX)
            ->where(function (Builder $q) use ($user, $teacher): void {
                $q->where('shared', true);

                if ($teacher) {
                    $q->orWhere('user_id', $user->id);
                }
            })
            ->orderByDesc('updated_ms')
            ->orderBy('id')
            ->get();

        return [
            'teacher' => $teacher,
            'items' => $rows->map(fn (stdClass $r): array => $this->view($user, $r))->all(),
        ];
    }

    /**
     * `guardar` (datos.mjs:130): crea o edita un ejercicio o un caso del buzón.
     *
     * @return array<string, mixed>
     */
    public function save(User $user, bool $teacher, string $kind, mixed $x): array
    {
        $shared = SiatRules::prop($x, 'shared');
        SiatRules::require(SiatRules::isObject($x) && is_bool($shared));
        SiatRules::require(
            $teacher || (! $shared && $kind === self::EXERCISE),
            'Solo el docente puede publicar o modificar el buzón.',
            403,
        );

        $version = SiatRules::integer(SiatRules::prop($x, 'version'), 0, SiatRules::MAX_VERSION);
        $editing = property_exists($x, 'id');
        SiatRules::require($editing ? (SiatRules::isValidId($x->id) && $version > 0) : $version === 0);

        $data = $kind === self::EXERCISE
            ? SiatRules::exercise(SiatRules::prop($x, 'exercise'))
            : SiatRules::notice(SiatRules::prop($x, 'item'));
        $quota = match (true) {
            $kind === self::MAILBOX => SiatRules::MAILBOX_LIMIT,
            $teacher => SiatRules::TEACHER_LIMIT,
            default => SiatRules::PERSONAL_LIMIT,
        };

        $id = $editing ? $x->id : (string) Str::uuid();
        $now = $this->now();
        $columns = [
            'shared' => $shared,
            'updated_ms' => $now,
            'title' => $data['title'] ?? $data['subject'],
            'nit' => $data['nit'],
            'month' => $data['month'] ?? null,
            'rows_count' => isset($data['rows']) ? count($data['rows']) : null,
            'data' => SiatRules::encode($data),
        ];

        $this->connection()->transaction(function () use ($user, $teacher, $kind, $editing, $id, $version, $quota, $columns, $shared): void {
            $owned = fn (): Builder => $this->table('siat_contents')->where('kind', $kind)->where('user_id', $user->id);
            $wasShared = false;

            if (! $editing) {
                // Con MySQL, el conteo bloquea las filas de esta persona hasta terminar: dos altas
                // simultáneas no pueden pasar juntas el cupo. (SQLite ya escribe de a una.)
                SiatRules::require(
                    $owned()->lockForUpdate()->count() < $quota,
                    'Alcanzaste el límite de '.$quota.' registros. Edita uno existente para continuar.',
                    409,
                );
                $this->table('siat_contents')->insert($columns + [
                    'id' => $id,
                    'kind' => $kind,
                    'user_id' => $user->id,
                    'version' => 1,
                ]);
            } else {
                $row = $owned()->where('id', $id)->first(['version', 'shared']);

                if ($row === null || (! $teacher && $row->shared)) {
                    throw SiatRejection::missing();
                }

                if ((int) $row->version !== $version) {
                    throw SiatRejection::conflict();
                }

                $changed = $owned()->where('id', $id)->where('version', $version)
                    ->update($columns + ['version' => $version + 1]);

                if ($changed === 0) {
                    throw SiatRejection::conflict();
                }

                $wasShared = (bool) $row->shared;
            }

            // Lo que ven todos los estudiantes queda en la bitácora: publicar, cambiar o retirar.
            // Dentro de la transacción: si no se puede anotar, el cambio tampoco queda, y el
            // simulador puede reintentar con la misma versión.
            if ($shared || $wasShared) {
                $this->log($user, $kind, $id, $columns['title'], match (true) {
                    ! $shared => 'retirado',
                    $wasShared => 'actualizado',
                    default => 'publicado',
                });
            }
        });

        return [
            'id' => $id,
            'version' => $version + 1,
            'updated' => $now,
            'own' => true,
            'shared' => $shared,
            $kind === self::EXERCISE ? 'exercise' : 'item' => $data,
        ];
    }

    /**
     * `quitar` (datos.mjs:156): borra un ejercicio propio.
     *
     * @return array{ok: true}
     */
    public function deleteExercise(User $user, bool $teacher, string $id, mixed $version): array
    {
        SiatRules::require(SiatRules::isValidId($id));
        $version = SiatRules::integer($version, 1);

        $this->connection()->transaction(function () use ($user, $teacher, $id, $version): void {
            $owned = fn (): Builder => $this->table('siat_contents')
                ->where('kind', self::EXERCISE)
                ->where('user_id', $user->id)
                ->where('id', $id);

            $row = $owned()->first(['version', 'shared', 'title']);

            if ($row === null || (! $teacher && $row->shared)) {
                throw SiatRejection::missing();
            }

            if ((int) $row->version !== $version) {
                throw SiatRejection::conflict();
            }

            // Otra pestaña pudo guardar entre la lectura y el borrado: entonces no se borró nada.
            if ($owned()->where('version', $version)->delete() === 0) {
                throw SiatRejection::conflict();
            }

            if ($row->shared) {
                $this->log($user, self::EXERCISE, $id, (string) $row->title, 'borrado');
            }
        });

        return ['ok' => true];
    }

    /**
     * `vista` (datos.mjs:100): un registro como lo espera el simulador.
     *
     * @return array<string, mixed>
     */
    private function view(User $user, stdClass $row): array
    {
        return [
            'id' => $row->id,
            'version' => (int) $row->version,
            'shared' => (bool) $row->shared,
            'own' => (int) $row->user_id === (int) $user->id,
            'updated' => (int) $row->updated_ms,
            $row->kind === self::EXERCISE ? 'exercise' : 'item' => json_decode((string) $row->data),
        ];
    }

    /** `Number(params.get('pagina') || 1)`: sin página pedida es la primera. */
    private function pageNumber(mixed $raw): mixed
    {
        if (! is_string($raw) || $raw === '') {
            return 1;
        }

        return is_numeric(trim($raw)) ? trim($raw) + 0 : null;
    }

    private function log(User $user, string $kind, string $id, string $title, string $action): void
    {
        $what = $kind === self::EXERCISE ? 'ejercicio' : 'caso del buzón';

        activity('siat')
            ->causedBy($user)
            ->withProperties(['id' => $id, 'tipo' => $kind])
            ->log("SIAT Académico: {$what} '{$title}' {$action}");
    }

    /** Hora en milisegundos, como `Date.now()`: es el orden de las listas. */
    private function now(): int
    {
        return (int) floor(microtime(true) * 1000);
    }

    private function table(string $name): Builder
    {
        return $this->connection()->table($name);
    }

    private function connection(): ConnectionInterface
    {
        return DB::connection(config('siat.connection'));
    }
}
