<?php

namespace App\Modules\Regulations\Controllers;

use App\Core\Storage\PrivateVault;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Regulations\Models\Regulation;
use App\Modules\Regulations\Services\RegulationStorageService;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\Response;

class StudentRegulationController extends Controller
{
    public function __construct(
        private readonly RegulationStorageService $storage
    ) {}

    public function index(Request $request): View
    {
        /** @var User $user */
        $user = $request->user();
        $user->loadMissing('subscriptions');

        $canDownload = $user->hasAnyRole('SuperAdmin', 'Admin')
            || $user->hasActiveSubscription();

        $regulations = Regulation::query()
            ->published()
            ->orderBy('sort_order')
            ->orderBy('code')
            ->orderBy('title')
            ->get()
            ->map(fn (Regulation $reg): array => $reg->toStudentArray())
            ->values()
            ->all();

        return view('regulations.index', [
            'initialRegulations' => $regulations,
            'canDownload' => $canDownload,
            'membershipUrl' => route('membership.index'),
        ]);
    }

    public function streamPage(Request $request, Regulation $regulation, string $target, int $page): Response
    {
        /** @var User $user */
        $user = $request->user();
        $isStaff = $user->hasAnyRole('SuperAdmin', 'Admin');

        if (! $regulation->is_published && ! $isStaff) {
            abort(404);
        }

        $safeTarget = RegulationStorageService::assertValidTarget($target);
        $maxPages = $safeTarget === RegulationStorageService::TARGET_RESUMEN
            ? (int) $regulation->summary_total_pages
            : (int) $regulation->total_pages;

        if ($page < 1 || $page > $maxPages) {
            abort(404);
        }

        $vaultPath = $this->storage->pageVaultPath($regulation->id, $safeTarget, $page);

        return PrivateVault::streamInline($vaultPath, "normativa-{$regulation->id}-{$safeTarget}-p{$page}.webp");
    }

    public function downloadPdf(Request $request, Regulation $regulation, string $target): Response
    {
        /** @var User $user */
        $user = $request->user();
        $isStaff = $user->hasAnyRole('SuperAdmin', 'Admin');

        if (! $regulation->is_published && ! $isStaff) {
            abort(404);
        }

        $safeTarget = RegulationStorageService::assertValidTarget($target);

        if (! $isStaff && ! $user->hasActiveSubscription()) {
            return response()->json([
                'code' => 'membership_required',
                'message' => 'La descarga en PDF está disponible exclusivamente para estudiantes con membresía activa.',
                'membership_url' => route('membership.index'),
            ], 403);
        }

        $vaultPath = $safeTarget === RegulationStorageService::TARGET_RESUMEN
            ? $regulation->summary_pdf_vault_path
            : $regulation->pdf_vault_path;

        if (empty($vaultPath)) {
            abort(404, 'El documento PDF solicitado no se encuentra disponible.');
        }

        $downloadName = $this->storage->downloadFilename($regulation, $safeTarget);

        return PrivateVault::download($vaultPath, $downloadName);
    }
}
