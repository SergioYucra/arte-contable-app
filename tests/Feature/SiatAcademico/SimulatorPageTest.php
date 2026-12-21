<?php

namespace Tests\Feature\SiatAcademico;

use App\Modules\SiatAcademico\Middleware\SiatHeaders;
use App\Modules\SiatAcademico\Services\SiatIntegrity;
use App\Modules\SiatAcademico\Services\SiatScreens;

/**
 * La página del simulador, sus archivos y la marca que une cada pestaña con la sesión.
 */
class SimulatorPageTest extends SiatTestCase
{
    public function test_the_page_carries_the_initial_state_of_the_student(): void
    {
        $response = $this->actingAs($this->student())->get('/siat-academico/abrir')->assertOk();
        $state = $this->initialState($response);

        $this->assertMatchesRegularExpression('/^[a-f0-9]{64}$/', $state['vista']);
        $this->assertFalse($state['docente']);
        $this->assertSame('/siat-academico', $state['base']);
        $this->assertSame('/siat-academico', $state['volver']);
        $this->assertSame(csrf_token(), $state['csrf']);
        $this->assertSame(0, $state['version']);
        $this->assertSame('1', $state['state']->active);
        // Sin avance, "profiles" tiene que ser un objeto vacío: con una lista el simulador no guarda.
        $response->assertSee('"profiles":{}', escape: false);
        $response->assertDontSee('<!--ESTADO-->', escape: false);
    }

    public function test_the_page_and_the_data_are_never_stored_and_carry_the_security_headers(): void
    {
        $member = $this->student();
        $page = $this->actingAs($member)->get('/siat-academico/abrir')->assertOk();
        $this->open($member);
        $data = $this->api('GET', 'sesion')->assertOk();

        foreach ([$page, $data] as $response) {
            $response->assertHeader('Content-Security-Policy', SiatHeaders::CONTENT_POLICY);
            $response->assertHeader('X-Content-Type-Options', 'nosniff');
            $response->assertHeader('Referrer-Policy', 'same-origin');
            $response->assertHeader('Cross-Origin-Resource-Policy', 'same-origin');
            $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));
            $this->assertStringContainsString('private', (string) $response->headers->get('Cache-Control'));
        }

        $this->assertStringContainsString("script-src 'self'", SiatHeaders::CONTENT_POLICY);
        $this->assertStringContainsString("frame-ancestors 'none'", SiatHeaders::CONTENT_POLICY);
        $this->assertStringNotContainsString('unsafe-eval', SiatHeaders::CONTENT_POLICY);
    }

    /**
     * Laravel corre el inicio de sesión y el límite de pedidos antes que los candados propios
     * de la ruta (prioridad de middleware). Las cabeceras tienen que estar igual en lo que esos
     * candados responden: el visitante, la sesión vencida y el exceso de pedidos.
     */
    public function test_the_answers_the_app_gives_before_the_simulator_also_carry_the_headers(): void
    {
        $visitorFile = $this->get('/siat-academico/app.js')->assertRedirect(route('login'));
        $visitorData = $this->api('GET', 'sesion')->assertUnauthorized();

        $member = $this->student();
        $this->open($member);

        for ($i = 0; $i < 240; $i++) {
            $this->api('PUT', 'avance', new \stdClass)->assertUnprocessable();
        }

        $tooMany = $this->api('PUT', 'avance', new \stdClass)->assertTooManyRequests()->assertJsonStructure(['error']);

        foreach (['visitante, archivo' => $visitorFile, 'visitante, datos' => $visitorData, 'exceso de pedidos' => $tooMany] as $case => $response) {
            $this->assertSame(SiatHeaders::CONTENT_POLICY, $response->headers->get('Content-Security-Policy'), $case);
            $this->assertSame('nosniff', $response->headers->get('X-Content-Type-Options'), $case);
            $this->assertSame('same-origin', $response->headers->get('Cross-Origin-Resource-Policy'), $case);
            $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'), $case);
        }
    }

    public function test_saved_text_cannot_break_out_of_the_page(): void
    {
        $member = $this->student();
        $attack = '</script><script>alert(1)</script> & <!-- <b>';
        $this->open($member);
        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress('1', ['nota' => $attack])])->assertOk();

        $response = $this->actingAs($member)->get('/siat-academico/abrir')->assertOk();

        $response->assertDontSee('<script>alert(1)</script>', escape: false);
        $response->assertSee('\u003c/script\u003e\u003cscript\u003ealert(1)', escape: false);
        // La página no gana ni un cierre de bloque: los mismos que trae la plantilla de Max.
        $this->assertSame(
            substr_count((string) file_get_contents(SiatScreens::root().'/app/lab.html'), '</script>'),
            substr_count((string) $response->getContent(), '</script>'),
        );
        // El simulador recibe el texto intacto.
        $this->assertSame($attack, $this->initialState($response)['state']->profiles->{'1'}->nota);
    }

    public function test_data_requests_need_the_mark_of_the_open_view(): void
    {
        $member = $this->student();
        $this->open($member);
        $view = $this->view;

        $this->api('GET', 'sesion')->assertOk();

        $this->view = '';
        $this->api('GET', 'sesion')->assertUnauthorized()->assertJsonStructure(['error']);
        $this->view = str_repeat('a', 64);
        $this->api('GET', 'sesion')->assertUnauthorized();

        // Otra pestaña en la misma sesión comparte la marca.
        $this->assertSame($view, $this->reopen($member)['vista']);
    }

    public function test_leaving_the_simulator_closes_its_tabs_but_not_the_app_session(): void
    {
        $member = $this->student();
        $this->open($member);

        $this->api('POST', 'salir')->assertOk()->assertExactJson(['ok' => true]);
        $this->api('GET', 'sesion')->assertUnauthorized();

        $this->assertAuthenticatedAs($member);
        $this->actingAs($member)->get('/dashboard')->assertOk();
    }

    public function test_an_old_tab_stops_working_when_another_account_enters_in_the_same_browser(): void
    {
        $ana = $this->student();
        $beto = $this->student();

        $this->open($ana);
        $tabOfAna = $this->view;
        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress()])->assertOk();

        // Ana cierra sesión y entra Beto en el mismo navegador: la pestaña vieja de Ana manda su marca.
        $this->open($beto);
        $this->view = $tabOfAna;

        $this->api('GET', 'sesion')->assertUnauthorized();
        $this->api('PUT', 'avance', ['version' => 1, 'state' => $this->progress()])->assertUnauthorized();
        $this->assertDatabaseCount('siat_progress', 1);
    }

    public function test_it_serves_only_the_files_of_the_closed_list(): void
    {
        $member = $this->student();
        $this->actingAs($member);

        $expected = [
            'app.js' => 'text/javascript; charset=utf-8',
            'cuenta.js' => 'text/javascript; charset=utf-8',
            'app.css' => 'text/css; charset=utf-8',
            'marca.svg' => 'image/svg+xml',
            'fonts/DMSans_700Bold.ttf' => 'font/ttf',
            'recursos/sin.png' => 'image/png',
        ];

        foreach ($expected as $file => $type) {
            $response = $this->get('/siat-academico/'.$file)->assertOk();
            $this->assertSame($type, $response->headers->get('Content-Type'), $file);
            $this->assertSame(SiatHeaders::CONTENT_POLICY, $response->headers->get('Content-Security-Policy'), $file);
            $this->assertSame(
                realpath(SiatScreens::root().'/public/'.$file),
                realpath($response->baseResponse->getFile()->getPathname()),
                $file,
            );
        }

        $forbidden = [
            'nada.js', 'lab.html', 'app/lab.html', 'SHA256SUMS.txt', 'PARCHES.md', 'cuenta.js.bak', '.gitattributes',
            'fonts/OFL.txt', 'fonts/../cuenta.js', 'recursos/../../.env', '..', '.env', 'public/app.js', 'fonts', 'recursos/',
        ];

        foreach ($forbidden as $file) {
            $this->get('/siat-academico/'.$file)->assertNotFound();
        }
    }

    public function test_files_are_revalidated_instead_of_downloaded_every_time(): void
    {
        $this->actingAs($this->student());

        $first = $this->get('/siat-academico/app.js')->assertOk();
        $etag = (string) $first->headers->get('ETag');

        $this->assertNotSame('', $etag);
        $this->assertStringContainsString('private', (string) $first->headers->get('Cache-Control'));
        $this->assertStringContainsString('no-cache', (string) $first->headers->get('Cache-Control'));
        $this->get('/siat-academico/app.js', ['If-None-Match' => $etag])->assertStatus(304);
        $this->get('/siat-academico/app.js', ['If-None-Match' => '"otra"'])->assertOk();
    }

    public function test_every_file_the_page_asks_for_is_in_the_list(): void
    {
        $page = (string) file_get_contents(SiatScreens::root().'/app/lab.html');
        preg_match_all('#(?:src|href)="\./([^"]+)"#', $page, $m);

        $this->assertGreaterThan(20, count($m[1]));

        foreach ($m[1] as $file) {
            $this->assertNotNull(app(SiatScreens::class)->file($file), "Falta {$file}");
        }
    }

    public function test_the_design_adjustments_of_the_app_load_after_the_stylesheets_of_max(): void
    {
        $html = $this->actingAs($this->student())->get('/siat-academico/abrir')->assertOk()->getContent();

        $link = '<link rel="stylesheet" href="./'.SiatScreens::ADJUSTMENTS.'">';
        $this->assertSame(1, substr_count($html, $link));
        $this->assertGreaterThan(strrpos($html, 'href="./tributos.css"'), strpos($html, $link));
        $this->assertLessThan(strpos($html, '</head>'), strpos($html, $link));
    }

    public function test_the_design_adjustments_are_served_as_a_stylesheet_from_outside_the_delivery_of_max(): void
    {
        $this->actingAs($this->student());

        $response = $this->get('/siat-academico/'.SiatScreens::ADJUSTMENTS)->assertOk();
        $this->assertSame('text/css; charset=utf-8', $response->headers->get('Content-Type'));
        $this->assertSame(SiatHeaders::CONTENT_POLICY, $response->headers->get('Content-Security-Policy'));
        $this->assertSame(
            realpath(SiatScreens::root().'/ajustes/'.SiatScreens::ADJUSTMENTS),
            realpath($response->baseResponse->getFile()->getPathname()),
        );

        // Solo esa hoja: el resto de la carpeta de ajustes no se entrega.
        $this->get('/siat-academico/ajustes/'.SiatScreens::ADJUSTMENTS)->assertNotFound();
        $this->get('/siat-academico/LEEME.md')->assertNotFound();
    }

    public function test_the_design_adjustments_are_only_style_rules(): void
    {
        $css = (string) file_get_contents(SiatScreens::root().'/ajustes/'.SiatScreens::ADJUSTMENTS);

        // Sin pedidos a otros sitios ni código: solo reglas de diseño.
        $this->assertDoesNotMatchRegularExpression('/@import|url\s*\(|expression\s*\(|javascript:/i', $css);
        $this->assertStringContainsString('@media screen', $css);

        // Para la impresión, solo el margen del papel: los 10 mm de Max para todo y la página A4 sin
        // margen para las hojas que dibuja el simulador (lo comprueba impresion.e2e.cjs con el PDF).
        $this->assertSame(1, preg_match('/@media print\s*\{(.*)\}\s*$/s', $css, $print));
        $this->assertMatchesRegularExpression('/@page\s*\{[^}]*margin:\s*10mm/', $print[1]);
        $this->assertMatchesRegularExpression('/@page hoja-a4\s*\{[^}]*margin:\s*0/', $print[1]);
        $this->assertMatchesRegularExpression('/body:has\(\.bzViewer\)\s*\{\s*page:\s*hoja-a4;\s*\}/', $print[1]);
    }

    public function test_the_screens_are_the_ones_max_delivered_plus_the_noted_patch(): void
    {
        $this->assertSame([], app(SiatIntegrity::class)->problems());
        $this->artisan('siat:verificar')->assertSuccessful();

        $patched = (string) file_get_contents(SiatScreens::root().'/public/cuenta.js');
        $this->assertStringContainsString('X-CSRF-TOKEN', $patched);
        $this->assertStringContainsString("(inicial.base||'')+url", $patched);
    }
}
