<x-app-layout :title="__('Libro Diario de Sueños')">
    <div class="py-6 sm:py-8">
        <div class="w-full px-4 sm:px-6 lg:px-8 space-y-6">
            <header class="flex flex-col gap-1.5">
                <span class="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                    Un sueño también se construye estudiando
                </span>
                <h1 class="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                    Libro Diario de Sueños
                </h1>
                <p class="text-sm text-muted max-w-2xl">
                    Registra tu compromiso en el DEBE y tu meta en el HABER. Cada estudiante tiene un asiento correlativo y puede apoyar los sueños de la comunidad.
                </p>
            </header>

            <div
                data-vue-island="StudentDreamsJournal"
                data-props="{{ json_encode([
                    'dailyBoard' => $dailyBoard,
                    'initialMyDream' => $myDream,
                    'initialDreams' => $initialDreams,
                    'initialPagination' => $initialPagination,
                    'upsertUrl' => $upsertUrl,
                    'indexUrl' => $indexUrl,
                ]) }}"
            ></div>
        </div>
    </div>
</x-app-layout>
