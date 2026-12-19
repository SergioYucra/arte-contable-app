<?php

namespace App\Modules\SiatAcademico\Services;

use App\Modules\SiatAcademico\Exceptions\SiatRejection;
use DateTimeImmutable;
use DateTimeZone;
use stdClass;

/**
 * Validaciones del simulador, copiadas una por una de servidor/datos.mjs.
 *
 * No aflojarlas: las pantallas pintan sin escapar el número de factura y el estado, el tipo
 * y la versión de los avisos, porque confían en que el servidor ya los revisó.
 *
 * Los datos llegan decodificados con objetos (json_decode sin `true`), para distinguir
 * `{}` de `[]` igual que JavaScript. Cada función lleva al lado la línea del original.
 */
final class SiatRules
{
    public const PERSONAL_LIMIT = 50;

    public const TEACHER_LIMIT = 200;

    public const MAILBOX_LIMIT = 100;

    public const INVOICE_LIMIT = 150;

    public const PAGE_SIZE = 10;

    public const EXERCISE_BYTES = 150_000;

    public const MAILBOX_BYTES = 20_000;

    public const PROGRESS_BYTES = 4 * 1024 * 1024;

    public const MAX_VERSION = 2_147_483_646;

    private const DEFAULT_MESSAGE = 'Revisa los campos y las fechas.';

    private const MAX_SAFE_INTEGER = 9_007_199_254_740_991;

    private const NOTICE_TYPES = ['AVISO', 'VC', 'AISC', 'RD', 'RS', 'PIET', 'AM', 'RAR', 'RFS', 'RA', 'ACC'];

    private const NOTICE_STATES = ['No leído', 'Leído', 'Notificado', 'Vencido'];

    /** Espacios que quita `String.prototype.trim()` de JavaScript. */
    private const JS_SPACE = '\x{9}-\x{D}\x{20}\x{A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}';

    /** `exigir` (datos.mjs:11). */
    public static function require(bool $ok, string $message = self::DEFAULT_MESSAGE, int $status = 422): void
    {
        if (! $ok) {
            throw new SiatRejection($status, $message);
        }
    }

    /** `objeto` (datos.mjs:14): un objeto JSON, no una lista. */
    public static function isObject(mixed $value): bool
    {
        return $value instanceof stdClass;
    }

    /** Lee una propiedad como lo hace JavaScript: si no existe o el dueño no es un objeto, no hay valor. */
    public static function prop(mixed $owner, string $name): mixed
    {
        return $owner instanceof stdClass ? ($owner->{$name} ?? null) : null;
    }

    /** `linea` (datos.mjs:15): texto con largo acotado y sin caracteres de control. */
    public static function line(mixed $value, int $max, int $min = 0, bool $multiline = false): string
    {
        self::require(is_string($value));

        $trimmed = self::jsTrim($value);
        self::require(self::jsLength($trimmed) >= $min && self::jsLength($value) <= $max);
        self::require(preg_match($multiline ? '/[\x00-\x08\x0b\x0c\x0e-\x1f]/' : '/[\x00-\x1f]/', $value) !== 1);

        return $trimmed;
    }

    /** `entero` (datos.mjs:20): un número JSON entero dentro del rango. Acepta 5.0 como JavaScript. */
    public static function integer(mixed $value, int $min = 0, int $max = 99_999_999_999): int
    {
        if (is_float($value)) {
            self::require(is_finite($value) && floor($value) === $value && abs($value) <= self::MAX_SAFE_INTEGER);
            $value = (int) $value;
        }

        self::require(is_int($value) && abs($value) <= self::MAX_SAFE_INTEGER && $value >= $min && $value <= $max);

        return $value;
    }

    /**
     * `uno` (datos.mjs:21): el valor es exactamente uno de la lista.
     *
     * @param  list<string>  $allowed
     */
    public static function oneOf(mixed $value, array $allowed): string
    {
        self::require(is_string($value) && in_array($value, $allowed, true));

        return $value;
    }

    /** `nit` (datos.mjs:22): uno de los cinco contribuyentes de práctica. */
    public static function taxpayer(mixed $value): string
    {
        return self::oneOf($value, ['1', '2', '3', '4', '5']);
    }

    /** `mes` (datos.mjs:23): octubre, noviembre o diciembre. */
    public static function month(mixed $value): string
    {
        return self::oneOf($value, ['10', '11', '12']);
    }

    /** `idValido` (datos.mjs:24). */
    public static function isValidId(mixed $id): bool
    {
        return is_string($id) && preg_match('/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\z/', $id) === 1;
    }

    /**
     * `ejercicio` (datos.mjs:27): un ejercicio del banco, ya normalizado.
     *
     * @return array<string, mixed>
     */
    public static function exercise(mixed $x): array
    {
        $rawRows = self::prop($x, 'rows');
        self::require(self::isObject($x) && is_array($rawRows) && count($rawRows) <= self::INVOICE_LIMIT);

        $lastDay = self::prop($x, 'month') === '11' ? 30 : 31;
        $seen = [];
        $rows = [];

        foreach ($rawRows as $r) {
            self::require(self::isObject($r));

            $side = self::oneOf(self::prop($r, 'side'), ['buy', 'sell']);
            $day = self::integer(self::prop($r, 'day'), 1, $lastDay);
            $doc = self::line(self::prop($r, 'doc'), 23, 1);
            $num = self::line(self::prop($r, 'num'), 13, 1);
            self::require(
                preg_match('/^[-a-z0-9]+\z/i', $doc) === 1
                && preg_match('/^[0-9]+\z/', $num) === 1
                && (int) $num > 0
            );

            $key = implode('|', [$side, $side === 'buy' ? strtoupper($doc) : '', (string) (int) $num]);
            self::require(! isset($seen[$key]), 'Se repite una factura en el ejercicio.');
            $seen[$key] = true;

            $name = self::line(self::prop($r, 'name'), 100, 1);
            $desc = self::line(self::prop($r, 'desc'), 200, 1);
            $amount = self::integer(self::prop($r, 'amount'), 1);
            $base = self::integer(self::prop($r, 'base'), 0, $amount);

            $rows[] = compact('side', 'day', 'doc', 'num', 'name', 'desc', 'amount', 'base');
        }

        return [
            'nit' => self::taxpayer(self::prop($x, 'nit')),
            'month' => self::month(self::prop($x, 'month')),
            'title' => self::line(self::prop($x, 'title'), 100, 1),
            'summary' => self::line(self::prop($x, 'summary'), 5000, 1, true),
            'prior' => self::integer(self::prop($x, 'prior')),
            'rows' => $rows,
        ];
    }

    /** `fecha` (datos.mjs:43): AAAA-MM-DDTHH:MM de una fecha que existe. */
    public static function dateTime(mixed $value): string
    {
        self::require(is_string($value) && preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}\z/', $value) === 1);

        $date = DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $value, new DateTimeZone('UTC'));
        self::require($date !== false && $date->format('Y-m-d\TH:i') === $value);

        return $value;
    }

    /**
     * `aviso` (datos.mjs:48): un caso del buzón, ya normalizado.
     *
     * @return array<string, mixed>
     */
    public static function notice(mixed $x): array
    {
        self::require(self::isObject($x));

        $type = self::oneOf(self::prop($x, 'type'), self::NOTICE_TYPES);
        $state = self::oneOf(self::prop($x, 'state'), self::NOTICE_STATES);
        $act = self::prop($x, 'act') === '' ? '' : self::dateTime(self::prop($x, 'act'));
        $sent = self::dateTime(self::prop($x, 'sent'));
        $expires = self::prop($x, 'expires') === '' ? '' : self::dateTime(self::prop($x, 'expires'));

        self::require($type === 'AVISO'
            ? ($act === '' && $expires === '' && in_array($state, ['No leído', 'Leído'], true))
            : ($act !== ''
                && strcmp($act, $sent) <= 0
                && ($expires === '' || strcmp($expires, $sent) >= 0)
                && ($state !== 'Vencido' || $expires !== '')));

        $amount = self::prop($x, 'amount');

        $out = [
            'nit' => self::taxpayer(self::prop($x, 'nit')),
            'type' => $type,
            'subject' => self::line(self::prop($x, 'subject'), 130, 1),
            'source' => self::line(self::prop($x, 'source'), 78, 1),
            'form' => self::line(self::prop($x, 'form'), 24),
            'period' => self::line(self::prop($x, 'period'), 34),
            'amount' => $amount === null ? null : self::integer($amount),
            'act' => $act,
            'sent' => $sent,
            'expires' => $expires,
            'state' => $state,
            'text' => self::line(self::prop($x, 'text'), 1600, 1, true),
            'decision' => self::line(self::prop($x, 'decision'), 850, 0, true),
            'prompt' => self::line(self::prop($x, 'prompt'), 220),
        ];

        $annex = self::prop($x, 'annex');

        if (self::isTruthy($annex)) {
            $head = self::prop($annex, 'head');
            $annexRows = self::prop($annex, 'rows');
            self::require(
                is_array($head) && count($head) >= 2 && count($head) <= 4
                && is_array($annexRows) && count($annexRows) >= 1 && count($annexRows) <= 9
            );

            $out['annex'] = [
                'title' => self::line(self::prop($annex, 'title'), 58, 1),
                'head' => array_map(fn (mixed $cell): string => self::line($cell, 18, 1), $head),
                'rows' => array_map(function (mixed $row) use ($head): array {
                    self::require(is_array($row) && count($row) === count($head));

                    return array_map(fn (mixed $cell): string => self::line($cell, 18), $row);
                }, $annexRows),
            ];
        }

        return $out;
    }

    /**
     * `progreso` (datos.mjs:68): el avance de un estudiante. Se devuelve solo a su dueño, así
     * que se revisa la forma y se guarda el resto tal como llegó.
     */
    public static function progress(mixed $x): stdClass
    {
        $rawProfiles = self::prop($x, 'profiles');
        self::require(self::isObject($x) && self::isObject($rawProfiles));

        $profiles = new stdClass;

        foreach (get_object_vars($rawProfiles) as $key => $p) {
            $id = self::taxpayer((string) $key);
            self::require(
                self::isObject($p)
                && self::isOne(self::prop($p, 'version'))
                && self::isObject(self::prop($p, 'periods'))
                && is_array(self::prop($p, 'favs'))
            );
            self::month(self::prop($p, 'month'));

            foreach (['10', '11', '12'] as $m) {
                $u = self::prop($p->periods, $m);
                $forms = self::prop($u, 'forms');
                self::require(
                    self::isObject($u)
                    && is_array(self::prop($u, 'buy'))
                    && is_array(self::prop($u, 'sell'))
                    && self::isObject(self::item($forms, 200))
                    && self::isObject(self::item($forms, 400))
                );

                $exercise = self::prop(self::prop($u, 'practice'), 'exercise');
                self::require(self::prop($exercise, 'nit') === $id && self::prop($exercise, 'month') === $m);
            }

            $profiles->{$id} = $p;
        }

        $out = new stdClass;
        $out->active = self::taxpayer(self::prop($x, 'active'));
        $out->profiles = $profiles;

        return $out;
    }

    /** Texto JSON como el que arma `JSON.stringify`: sin escapar acentos ni barras. */
    public static function encode(mixed $value): string
    {
        $precision = ini_set('serialize_precision', '-1');

        try {
            $json = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        } finally {
            if ($precision !== false) {
                ini_set('serialize_precision', $precision);
            }
        }

        self::require($json !== false);

        return $json;
    }

    /** `x.forms?.[200]`: en JavaScript el índice sirve igual para un objeto que para una lista. */
    private static function item(mixed $owner, int $index): mixed
    {
        if (is_array($owner)) {
            return $owner[$index] ?? null;
        }

        return self::prop($owner, (string) $index);
    }

    /** `p.version === 1`: JavaScript no distingue 1 de 1.0. */
    private static function isOne(mixed $value): bool
    {
        return $value === 1 || $value === 1.0;
    }

    /** Lo que JavaScript toma por verdadero en un `if`. */
    private static function isTruthy(mixed $value): bool
    {
        return ! in_array($value, [null, false, 0, 0.0, ''], true);
    }

    /** Largo como `String.length` de JavaScript (unidades UTF-16). */
    private static function jsLength(string $value): int
    {
        return intdiv(strlen(mb_convert_encoding($value, 'UTF-16LE', 'UTF-8')), 2);
    }

    /** Recorte como `String.prototype.trim()` de JavaScript. */
    private static function jsTrim(string $value): string
    {
        $trimmed = preg_replace('/^['.self::JS_SPACE.']+|['.self::JS_SPACE.']+\z/u', '', $value);
        self::require(is_string($trimmed));

        return $trimmed;
    }
}
