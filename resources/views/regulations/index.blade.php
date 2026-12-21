<x-app-layout title="Normativas">
    <div class="py-6 sm:py-8">
        <div class="w-full px-4 sm:px-6 lg:px-8 space-y-6">
            <div
                data-vue-island="StudentRegulationsCatalog"
                data-props="{{ json_encode([
                    'initialRegulations' => $initialRegulations,
                    'canDownload' => $canDownload,
                    'membershipUrl' => $membershipUrl,
                ]) }}"
            ></div>
        </div>
    </div>
</x-app-layout>
