<x-app-layout title="Prácticas">
    <x-slot name="header">
        <div class="flex items-center justify-between gap-2">
            <h1 class="font-semibold text-lg sm:text-xl text-foreground leading-tight truncate">
                Prácticas y ejercicios
            </h1>

            <span class="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-primary">
                <span class="h-1.5 w-1.5 rounded-full bg-primary"></span>
                {{ count($practices) }} {{ count($practices) === 1 ? 'práctica' : 'prácticas' }}
            </span>
        </div>
    </x-slot>

    <div class="py-4 sm:py-6">
        <div class="w-full px-3 sm:px-6 lg:px-8">
            <div
                data-vue-island="PracticeAdminManager"
                data-props="{{ json_encode([
                    'initialPractices' => $practices,
                    'storePracticeUrl' => route('admin.practices.store'),
                ]) }}"
            ></div>
        </div>
    </div>
</x-app-layout>
