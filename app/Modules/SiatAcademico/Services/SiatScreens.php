<?php

namespace App\Modules\SiatAcademico\Services;

use App\Models\User;
use Illuminate\Http\Request;
use RuntimeException;

/**
 * Las pantallas del simulador, tal como las entregó Max (resources/siat-academico).
 *
 * Viven fuera de la carpeta pública: solo se entregan a quien tiene acceso. Arma la página
 * con el estado inicial del estudiante y resuelve qué archivos se pueden pedir.
 */
class SiatScreens
{
    /** Clave de la sesión donde se guarda la marca de la vista abierta. */
    public const VIEW_KEY = 'siat.vista';

    /** Tipos de archivo que se entregan, igual que el servidor original (servidor/http.mjs:11). */
    private const TYPES = [
        'css' => 'text/css; charset=utf-8',
        'js' => 'text/javascript; charset=utf-8',
        'png' => 'image/png',
        'svg' => 'image/svg+xml',
        'ttf' => 'font/ttf',
    ];

    /** Carpetas de donde salen los archivos, igual que el original (servidor/http.mjs:13). */
    private const FOLDERS = ['', 'fonts/', 'recursos/'];

    /**
     * Hoja de estilos propia de la app con los arreglos de diseño (botones pegados y otros,
     * anotados en PARCHES.md). No es parte de la entrega de Max: vive en `ajustes/`, fuera de
     * `app/` y `public/`, y se carga después de sus hojas para que gane.
     */
    public const ADJUSTMENTS = 'ajustes-app.css';

    /** @var array<string, array{path: string, type: string}>|null */
    private ?array $files = null;

    public function __construct(private readonly SiatStore $store, private readonly SiatAccess $access) {}

    public static function root(): string
    {
        return resource_path('siat-academico');
    }

    /**
     * Lista cerrada de archivos que se pueden pedir. Se arma leyendo las carpetas: lo que
     * llega en la dirección solo se usa para buscar en esta lista, nunca para armar una ruta.
     *
     * @return array<string, array{path: string, type: string}>
     */
    public function files(): array
    {
        if ($this->files !== null) {
            return $this->files;
        }

        $files = [];

        foreach (self::FOLDERS as $folder) {
            $dir = self::root().'/public/'.$folder;

            foreach (is_dir($dir) ? scandir($dir) : [] as $name) {
                $type = self::TYPES[strtolower(pathinfo($name, PATHINFO_EXTENSION))] ?? null;

                if ($type !== null && is_file($dir.$name)) {
                    $files[$folder.$name] = ['path' => $dir.$name, 'type' => $type];
                }
            }
        }

        $adjustments = self::root().'/ajustes/'.self::ADJUSTMENTS;

        if (is_file($adjustments)) {
            $files[self::ADJUSTMENTS] = ['path' => $adjustments, 'type' => self::TYPES['css']];
        }

        return $this->files = $files;
    }

    /** @return array{path: string, type: string}|null */
    public function file(string $name): ?array
    {
        return $this->files()[$name] ?? null;
    }

    /**
     * Marca de la vista: une las pestañas abiertas con la sesión y la cuenta que las abrió.
     * Si se cierra la sesión o entra otra cuenta en el mismo navegador, la pestaña vieja deja
     * de valer. Equivale a `s.vista` del original (servidor/http.mjs:89).
     */
    public function viewToken(Request $request, User $user): string
    {
        $view = $request->session()->get(self::VIEW_KEY);

        if (! is_array($view) || ($view['user'] ?? null) !== $user->id || ! is_string($view['token'] ?? null)) {
            $view = ['user' => $user->id, 'token' => bin2hex(random_bytes(32))];
            $request->session()->put(self::VIEW_KEY, $view);
        }

        return $view['token'];
    }

    /** La cabecera X-SIAT-Vista del pedido es la de la vista abierta por esta cuenta en esta sesión. */
    public function matchesView(Request $request, User $user): bool
    {
        $view = $request->session()->get(self::VIEW_KEY);
        $sent = $request->headers->get('X-SIAT-Vista');

        return is_array($view)
            && ($view['user'] ?? null) === $user->id
            && is_string($view['token'] ?? null)
            && is_string($sent)
            && hash_equals($view['token'], $sent);
    }

    public function closeView(Request $request): void
    {
        $request->session()->forget(self::VIEW_KEY);
    }

    /**
     * La página del simulador con el estado inicial del estudiante (servidor/http.mjs:115).
     *
     * El estado va dentro de un bloque <script type="application/json">. Se escapan `<`, `>`
     * y `&` igual que `htmlSeguro` del original, para que ningún texto guardado pueda cerrar
     * el bloque.
     */
    public function page(Request $request, User $user): string
    {
        $template = file_get_contents(self::root().'/app/lab.html');

        if ($template === false || ! str_contains($template, '<!--ESTADO-->') || ! str_contains($template, '</head>')) {
            throw new RuntimeException('Falta la página del simulador SIAT Académico (resources/siat-academico/app/lab.html).');
        }

        // Los arreglos de diseño de la app van al final del <head>, después de las hojas de Max.
        // Se agregan a la plantilla antes de poner el estado, que es texto de los estudiantes.
        $template = (string) preg_replace(
            '#</head>#',
            '<link rel="stylesheet" href="./'.self::ADJUSTMENTS.'">'."\n".'</head>',
            $template,
            1,
        );

        $progress = $this->store->readProgress($user);
        $base = rtrim((string) parse_url(route('siat.index'), PHP_URL_PATH), '/');

        $start = SiatRules::encode([
            'vista' => $this->viewToken($request, $user),
            'docente' => $this->access->isTeacher($user),
            'csrf' => csrf_token(),
            'base' => $base,
            'volver' => $base,
            'version' => $progress['version'],
        ]);

        // El avance ya es texto JSON: se une sin volver a decodificarlo, para no cambiar `{}` por `[]`.
        $state = substr($start, 0, -1).',"state":'.$progress['state'].'}';
        $safe = str_replace(['<', '>', '&'], ['\u003c', '\u003e', '\u0026'], $state);

        return str_replace('<!--ESTADO-->', $safe, $template);
    }
}
