<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import {
    BookOpen,
    ChevronLeft,
    ChevronRight,
    Download,
    FileText,
    Lock,
    RefreshCw,
    Scale,
    Search,
    Sparkles,
    X,
    ZoomIn,
    ZoomOut,
} from 'lucide-vue-next';
import BaseModal from '../ui/BaseModal.vue';

const props = defineProps({
    initialRegulations: {
        type: Array,
        default: () => [],
    },
    canDownload: {
        type: Boolean,
        default: false,
    },
    membershipUrl: {
        type: String,
        default: '/membresia',
    },
});

const regulations = ref([...(props.initialRegulations || [])]);
const searchQuery = ref('');
const searchInputRef = ref(null);
const activeFilter = ref('all'); // 'all' | 'with_summary'

const withSummaryCount = computed(() => regulations.value.filter((r) => r.has_summary).length);

const filteredRegulations = computed(() => {
    const q = searchQuery.value.trim().toLowerCase();
    return regulations.value.filter((reg) => {
        if (activeFilter.value === 'with_summary' && !reg.has_summary) {
            return false;
        }
        if (!q) return true;
        return (
            String(reg.code || '').toLowerCase().includes(q) ||
            String(reg.title || '').toLowerCase().includes(q) ||
            String(reg.description || '').toLowerCase().includes(q)
        );
    });
});

// --- Modal de membresía para descarga ---
const isMembershipModalOpen = ref(false);
const lockedRegulationTitle = ref('');

function promptMembershipForDownload(reg) {
    lockedRegulationTitle.value = reg?.code ? `${reg.code} · ${reg.title}` : reg?.title || 'esta normativa';
    isMembershipModalOpen.value = true;
}

// --- Visor integrado (Norma | Resumen en PDF) ---
const isViewerOpen = ref(false);
const viewerReg = ref(null);
const viewerTab = ref('norma'); // 'norma' | 'summary_pdf'
const currentPage = ref(1);
const zoomLevel = ref(100);
const isFitToWidth = ref(true);
const isImageLoading = ref(false);
const viewerScrollRef = ref(null);

const viewerTotalPages = computed(() => {
    if (!viewerReg.value) return 1;
    if (viewerTab.value === 'summary_pdf') {
        return Math.max(1, Number(viewerReg.value.summary_total_pages || 1));
    }
    return Math.max(1, Number(viewerReg.value.total_pages || 1));
});

const currentPageImageUrl = computed(() => {
    if (!isViewerOpen.value || !viewerReg.value) return '';
    const tpl =
        viewerTab.value === 'summary_pdf'
            ? viewerReg.value.summary_page_url_template
            : viewerReg.value.page_url_template;
    return String(tpl || '').replace('__PAGE__', String(currentPage.value));
});

const activeDownloadUrl = computed(() => {
    if (!viewerReg.value) return '';
    if (viewerTab.value === 'summary_pdf' && viewerReg.value.has_summary_pdf) {
        return viewerReg.value.download_summary_url;
    }
    if (viewerReg.value.has_pdf) {
        return viewerReg.value.download_url;
    }
    return '';
});

const activeDownloadLabel = computed(() =>
    viewerTab.value === 'summary_pdf' ? 'Descargar PDF resumen' : 'Descargar PDF'
);

function openViewer(reg, preferred = 'norma') {
    viewerReg.value = reg;

    if (preferred === 'summary' && reg.summary_total_pages > 0) {
        viewerTab.value = 'summary_pdf';
    } else if (reg.total_pages > 0) {
        viewerTab.value = 'norma';
    } else {
        viewerTab.value = 'summary_pdf';
    }

    currentPage.value = 1;
    zoomLevel.value = 100;
    isFitToWidth.value = true;
    isImageLoading.value = true;
    isViewerOpen.value = true;
    document.body.classList.add('overflow-hidden');
}

function switchViewerTab(tab) {
    viewerTab.value = tab;
    currentPage.value = 1;
    isImageLoading.value = true;
    if (viewerScrollRef.value) {
        viewerScrollRef.value.scrollTop = 0;
    }
}

function goToPage(page) {
    const next = Math.max(1, Math.min(viewerTotalPages.value, Number(page || 1)));
    if (next === currentPage.value) return;
    currentPage.value = next;
    isImageLoading.value = true;
    if (viewerScrollRef.value) {
        viewerScrollRef.value.scrollTop = 0;
    }
}

function closeViewer() {
    isViewerOpen.value = false;
    document.body.classList.remove('overflow-hidden');
}

function handleKeydown(event) {
    if (!isViewerOpen.value && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.value?.focus();
        return;
    }

    if (!isViewerOpen.value || event.defaultPrevented) return;

    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) {
        return;
    }

    if (event.key === 'Escape') {
        if (isMembershipModalOpen.value) {
            isMembershipModalOpen.value = false;
        } else {
            closeViewer();
        }
    } else if (!event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) {
        if (event.key === 'ArrowRight') {
            goToPage(currentPage.value + 1);
        } else if (event.key === 'ArrowLeft') {
            goToPage(currentPage.value - 1);
        }
    }
}

onMounted(() => window.addEventListener('keydown', handleKeydown));
onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeydown);
    document.body.classList.remove('overflow-hidden');
});
</script>

<template>
    <div class="space-y-6">
        <!-- Encabezado y buscador -->
        <section class="space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div class="space-y-1">
                    <h1 class="font-serif text-2xl sm:text-3xl font-medium text-foreground tracking-tight">
                        Normativas contables
                    </h1>
                    <p class="text-xs sm:text-sm text-muted max-w-2xl">
                        Consulta gratis las normas y sus resúmenes ejecutivos en línea. Si cuentas con membresía activa, descarga los documentos originales en PDF.
                    </p>
                </div>

                <a
                    v-if="!canDownload"
                    :href="membershipUrl"
                    class="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-gold/40 bg-gold/15 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-gold/25 transition-colors shrink-0"
                >
                    <Sparkles class="h-3.5 w-3.5 text-amber-600 dark:text-gold" />
                    <span>Desbloquear descargas PDF</span>
                </a>
            </div>

            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border">
                <div class="flex items-center gap-5" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        :aria-selected="activeFilter === 'all'"
                        class="inline-flex items-center gap-2 pb-3 text-xs sm:text-[13px] font-medium border-b-2 -mb-px transition-colors"
                        :class="
                            activeFilter === 'all'
                                ? 'border-primary text-foreground font-semibold'
                                : 'border-transparent text-muted hover:text-foreground'
                        "
                        @click="activeFilter = 'all'"
                    >
                        <span>Todas las normas</span>
                        <span
                            class="rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                            :class="activeFilter === 'all' ? 'bg-primary/10 text-primary' : 'bg-surface border border-border text-muted'"
                        >
                            {{ regulations.length }}
                        </span>
                    </button>

                    <button
                        v-if="withSummaryCount > 0"
                        type="button"
                        role="tab"
                        :aria-selected="activeFilter === 'with_summary'"
                        class="inline-flex items-center gap-2 pb-3 text-xs sm:text-[13px] font-medium border-b-2 -mb-px transition-colors"
                        :class="
                            activeFilter === 'with_summary'
                                ? 'border-primary text-foreground font-semibold'
                                : 'border-transparent text-muted hover:text-foreground'
                        "
                        @click="activeFilter = 'with_summary'"
                    >
                        <span>Con resumen</span>
                        <span
                            class="rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                            :class="activeFilter === 'with_summary' ? 'bg-primary/10 text-primary' : 'bg-surface border border-border text-muted'"
                        >
                            {{ withSummaryCount }}
                        </span>
                    </button>
                </div>

                <div class="w-full lg:w-80 pb-2.5 lg:pb-2">
                    <label class="relative flex items-center">
                        <Search class="h-4 w-4 text-muted absolute left-3 pointer-events-none" />
                        <input
                            ref="searchInputRef"
                            v-model="searchQuery"
                            type="search"
                            placeholder="Buscar norma (ej. NC 3), título o resumen..."
                            aria-label="Buscar normativa"
                            class="w-full rounded-[9px] border border-border bg-surface pl-9 pr-14 py-2 text-xs text-foreground placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition"
                        />
                        <kbd class="hidden sm:inline-flex items-center rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted absolute right-2.5 pointer-events-none">
                            ⌘ K
                        </kbd>
                    </label>
                </div>
            </div>
        </section>

        <!-- Catálogo de tarjetas -->
        <section
            v-if="filteredRegulations.length > 0"
            aria-label="Repositorio de normativas"
            class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
        >
            <article
                v-for="reg in filteredRegulations"
                :key="reg.id"
                class="group rounded-[12px] border border-border bg-surface hover:border-primary/45 p-5 flex flex-col justify-between gap-4 shadow-2xs hover:shadow-lg transition-all duration-200"
            >
                <div class="space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                        <span
                            v-if="reg.code"
                            class="inline-flex items-center rounded-md bg-primary/10 border border-primary/20 px-2.5 py-0.5 font-mono text-xs font-bold text-primary"
                        >
                            {{ reg.code }}
                        </span>
                        <span v-else class="font-mono text-[11px] uppercase text-muted">Normativa</span>

                        <span
                            v-if="reg.has_summary"
                            class="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400"
                        >
                            <FileText class="h-3 w-3" />
                            Incluye resumen
                        </span>
                    </div>

                    <h2 class="font-serif text-lg font-medium text-foreground leading-snug group-hover:text-primary transition-colors">
                        {{ reg.title }}
                    </h2>

                    <p v-if="reg.description" class="text-xs text-muted leading-relaxed line-clamp-2">
                        {{ reg.description }}
                    </p>

                    <div class="pt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted font-mono tabular-nums">
                        <span v-if="reg.total_pages > 0">{{ reg.total_pages }} {{ reg.total_pages === 1 ? 'pág.' : 'págs.' }}</span>
                        <span v-if="reg.total_pages > 0 && reg.pdf_size_bytes > 0">·</span>
                        <span v-if="reg.pdf_size_bytes > 0">PDF {{ reg.pdf_size_human }}</span>
                    </div>
                </div>

                <div class="pt-3 border-t border-border flex flex-wrap items-center gap-2">
                    <button
                        v-if="reg.total_pages > 0"
                        type="button"
                        class="flex-1 inline-flex items-center justify-center gap-1.5 rounded-[9px] bg-primary hover:bg-primary-hover text-primary-foreground px-3.5 py-2 text-xs font-semibold transition-colors"
                        @click="openViewer(reg, 'norma')"
                    >
                        <BookOpen class="h-3.5 w-3.5" />
                        <span>Leer norma</span>
                    </button>

                    <button
                        v-if="reg.has_summary"
                        type="button"
                        class="inline-flex items-center justify-center gap-1.5 rounded-[9px] border border-border bg-background hover:border-primary/40 hover:text-primary px-3 py-2 text-xs font-semibold text-foreground transition-colors"
                        :class="reg.total_pages === 0 ? 'flex-1' : ''"
                        @click="openViewer(reg, 'summary')"
                    >
                        <FileText class="h-3.5 w-3.5 text-primary" />
                        <span>Resumen</span>
                    </button>

                    <template v-if="reg.has_pdf">
                        <a
                            v-if="canDownload"
                            :href="reg.download_url"
                            title="Descargar PDF original"
                            class="inline-flex items-center justify-center gap-1.5 rounded-[9px] border border-border bg-background hover:border-primary/40 hover:text-primary px-3 py-2 text-xs font-semibold text-foreground transition-colors"
                        >
                            <Download class="h-3.5 w-3.5 text-primary" />
                            <span>PDF</span>
                        </a>

                        <button
                            v-else
                            type="button"
                            title="Descarga exclusiva con membresía activa"
                            class="inline-flex items-center justify-center gap-1.5 rounded-[9px] border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-400 transition-colors"
                            @click="promptMembershipForDownload(reg)"
                        >
                            <Lock class="h-3.5 w-3.5" />
                            <span>PDF</span>
                        </button>
                    </template>
                </div>
            </article>
        </section>

        <!-- Estado vacío -->
        <section
            v-else
            class="rounded-2xl border border-border bg-surface p-10 sm:p-14 text-center max-w-xl mx-auto space-y-3"
        >
            <div class="h-14 w-14 rounded-2xl bg-background border border-border flex items-center justify-center text-primary mx-auto">
                <Scale class="h-7 w-7" />
            </div>
            <h2 class="text-base font-semibold text-foreground">
                {{ regulations.length === 0 ? 'Aún no hay normativas publicadas' : 'No encontramos normativas con ese criterio' }}
            </h2>
            <p class="text-xs sm:text-sm text-muted">
                {{
                    regulations.length === 0
                        ? 'En cuanto el equipo editorial publique normas contables o tributarias aparecerán aquí para lectura gratuita.'
                        : 'Prueba con otro término de búsqueda o muestra todas las normas.'
                }}
            </p>
            <button
                v-if="regulations.length > 0 && (searchQuery || activeFilter !== 'all')"
                type="button"
                class="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold"
                @click="
                    searchQuery = '';
                    activeFilter = 'all';
                "
            >
                <RefreshCw class="h-3.5 w-3.5" />
                <span>Ver todas las normas</span>
            </button>
        </section>

        <!-- Visor integrado de lectura gratuita -->
        <Teleport to="body">
            <div
                v-if="isViewerOpen && viewerReg"
                class="fixed inset-0 z-50 flex flex-col bg-background text-foreground"
                role="dialog"
                aria-modal="true"
                :aria-label="`Visor de normativa: ${viewerReg.title}`"
            >
                <!-- Barra superior -->
                <header class="px-3 sm:px-5 py-2.5 border-b border-border bg-surface flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <span
                            v-if="viewerReg.code"
                            class="rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 font-mono text-xs font-bold text-primary shrink-0"
                        >
                            {{ viewerReg.code }}
                        </span>
                        <h3 class="text-xs sm:text-sm font-semibold text-foreground truncate max-w-[220px] sm:max-w-md">
                            {{ viewerReg.title }}
                        </h3>
                    </div>

                    <!-- Conmutador: Norma | Resumen PDF -->
                    <div
                        v-if="viewerReg.total_pages > 0 && viewerReg.summary_total_pages > 0"
                        class="flex items-center gap-1 rounded-xl border border-border bg-background p-1"
                    >
                        <button
                            type="button"
                            class="rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors"
                            :class="viewerTab === 'norma' ? 'bg-primary text-primary-foreground' : 'text-muted hover:text-foreground'"
                            @click="switchViewerTab('norma')"
                        >
                            Norma ({{ viewerReg.total_pages }})
                        </button>
                        <button
                            type="button"
                            class="rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors"
                            :class="viewerTab === 'summary_pdf' ? 'bg-primary text-primary-foreground' : 'text-muted hover:text-foreground'"
                            @click="switchViewerTab('summary_pdf')"
                        >
                            Resumen ({{ viewerReg.summary_total_pages }})
                        </button>
                    </div>

                    <!-- Paginación, Zoom y Descarga -->
                    <div class="flex items-center gap-2">
                        <div class="flex items-center gap-1 rounded-xl border border-border bg-background px-2 py-1 text-xs">
                            <button
                                type="button"
                                :disabled="currentPage <= 1"
                                aria-label="Página anterior"
                                class="p-0.5 text-muted hover:text-foreground disabled:opacity-35"
                                @click="goToPage(currentPage - 1)"
                            >
                                <ChevronLeft class="h-4 w-4" />
                            </button>
                            <input
                                :value="currentPage"
                                type="number"
                                min="1"
                                :max="viewerTotalPages"
                                aria-label="Ir a página"
                                class="w-11 rounded border border-border bg-surface px-1 py-0.5 text-center text-xs font-mono font-bold tabular-nums focus:border-primary focus:outline-none"
                                @change="goToPage($event.target.value)"
                            />
                            <span class="text-muted font-mono tabular-nums">/ {{ viewerTotalPages }}</span>
                            <button
                                type="button"
                                :disabled="currentPage >= viewerTotalPages"
                                aria-label="Página siguiente"
                                class="p-0.5 text-muted hover:text-foreground disabled:opacity-35"
                                @click="goToPage(currentPage + 1)"
                            >
                                <ChevronRight class="h-4 w-4" />
                            </button>
                        </div>

                        <div class="hidden md:flex items-center gap-1 rounded-xl border border-border bg-background p-1">
                            <button
                                type="button"
                                aria-label="Alejar"
                                class="p-1 rounded text-muted hover:text-foreground"
                                @click="
                                    isFitToWidth = false;
                                    zoomLevel = Math.max(60, zoomLevel - 15);
                                "
                            >
                                <ZoomOut class="h-3.5 w-3.5" />
                            </button>
                            <button
                                type="button"
                                class="px-2 py-0.5 rounded text-[11px] font-mono tabular-nums text-foreground hover:bg-surface"
                                @click="
                                    isFitToWidth = true;
                                    zoomLevel = 100;
                                "
                            >
                                {{ isFitToWidth ? 'Ajustar' : `${zoomLevel}%` }}
                            </button>
                            <button
                                type="button"
                                aria-label="Acercar"
                                class="p-1 rounded text-muted hover:text-foreground"
                                @click="
                                    isFitToWidth = false;
                                    zoomLevel = Math.min(180, zoomLevel + 15);
                                "
                            >
                                <ZoomIn class="h-3.5 w-3.5" />
                            </button>
                        </div>

                        <template v-if="activeDownloadUrl">
                            <a
                                v-if="canDownload"
                                :href="activeDownloadUrl"
                                class="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground px-3 py-1.5 text-xs font-semibold transition-colors"
                            >
                                <Download class="h-3.5 w-3.5" />
                                <span class="hidden sm:inline">{{ activeDownloadLabel }}</span>
                            </a>

                            <button
                                v-else
                                type="button"
                                class="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 transition-colors"
                                @click="promptMembershipForDownload(viewerReg)"
                            >
                                <Lock class="h-3.5 w-3.5" />
                                <span class="hidden sm:inline">{{ activeDownloadLabel }}</span>
                            </button>
                        </template>

                        <button
                            type="button"
                            aria-label="Cerrar visor"
                            class="p-2 rounded-xl text-muted hover:text-foreground hover:bg-background transition-colors"
                            @click="closeViewer"
                        >
                            <X class="h-5 w-5" />
                        </button>
                    </div>
                </header>

                <!-- Cuerpo del visor con flechas laterales flotantes -->
                <div class="flex-1 flex flex-col overflow-hidden relative">
                    <button
                        v-if="currentPage > 1"
                        type="button"
                        aria-label="Página anterior"
                        class="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 h-12 w-12 items-center justify-center rounded-full bg-surface/95 hover:bg-primary text-foreground hover:text-primary-foreground border border-border shadow-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        @click="goToPage(currentPage - 1)"
                    >
                        <ChevronLeft class="h-6 w-6" />
                    </button>

                    <button
                        v-if="currentPage < viewerTotalPages"
                        type="button"
                        aria-label="Página siguiente"
                        class="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 h-12 w-12 items-center justify-center rounded-full bg-surface/95 hover:bg-primary text-foreground hover:text-primary-foreground border border-border shadow-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        @click="goToPage(currentPage + 1)"
                    >
                        <ChevronRight class="h-6 w-6" />
                    </button>

                    <div ref="viewerScrollRef" class="flex-1 overflow-auto p-3 sm:px-20 sm:py-6 flex justify-center">
                        <div
                            class="relative flex flex-col items-center self-start"
                            :style="
                                isFitToWidth
                                    ? { width: 'min(100%, 880px)' }
                                    : { width: `${Math.round((zoomLevel / 100) * 860)}px`, maxWidth: '100%' }
                            "
                        >
                            <img
                                v-if="currentPageImageUrl"
                                :src="currentPageImageUrl"
                                :alt="`${viewerReg.title} - Página ${currentPage}`"
                                class="w-full h-auto rounded-xl border border-border bg-white shadow-md select-none"
                                draggable="false"
                                @load="isImageLoading = false"
                                @error="isImageLoading = false"
                            />
                        </div>
                    </div>
                </div>

                <!-- Barra inferior con botones claros Anterior / Siguiente y deslizador -->
                <footer
                    v-if="viewerTotalPages > 1"
                    class="h-14 sm:h-16 px-4 sm:px-6 border-t border-border bg-surface flex items-center justify-between gap-4 shrink-0"
                >
                    <button
                        type="button"
                        :disabled="currentPage <= 1"
                        class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background hover:border-primary/40 hover:text-primary disabled:opacity-40 disabled:pointer-events-none px-3.5 py-2 text-xs font-semibold text-foreground transition shrink-0"
                        @click="goToPage(currentPage - 1)"
                    >
                        <ChevronLeft class="h-4 w-4" />
                        <span>Anterior</span>
                    </button>

                    <div class="flex-1 max-w-md flex items-center gap-3">
                        <input
                            :value="currentPage"
                            type="range"
                            min="1"
                            :max="viewerTotalPages"
                            aria-label="Deslizar entre páginas"
                            class="w-full accent-primary cursor-pointer"
                            @change="goToPage($event.target.value)"
                        />
                        <span class="hidden sm:inline font-mono text-xs tabular-nums text-muted shrink-0">
                            {{ currentPage }} / {{ viewerTotalPages }}
                        </span>
                    </div>

                    <button
                        type="button"
                        :disabled="currentPage >= viewerTotalPages"
                        class="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-40 disabled:pointer-events-none px-3.5 py-2 text-xs font-semibold text-primary-foreground transition shrink-0"
                        @click="goToPage(currentPage + 1)"
                    >
                        <span>Siguiente</span>
                        <ChevronRight class="h-4 w-4" />
                    </button>
                </footer>
            </div>
        </Teleport>

        <!-- Modal: Invitación a Membresía al pulsar Descargar PDF sin suscripción -->
        <BaseModal v-model="isMembershipModalOpen" title="Descarga exclusiva con Membresía" max-width="md">
            <div class="space-y-4">
                <div class="flex items-start gap-3">
                    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        <Lock class="h-5 w-5" />
                    </span>
                    <div class="space-y-1">
                        <p class="text-sm font-semibold text-foreground">
                            La lectura en línea de «{{ lockedRegulationTitle }}» es gratuita
                        </p>
                        <p class="text-xs text-muted leading-relaxed">
                            Para descargar el archivo PDF original (y los PDFs de resumen) a tu dispositivo, activa una membresía estudiantil.
                        </p>
                    </div>
                </div>

                <div class="flex flex-col sm:flex-row items-center justify-end gap-2 pt-2">
                    <button
                        type="button"
                        class="w-full sm:w-auto rounded-brand border border-border bg-background px-4 py-2 text-xs font-medium text-foreground"
                        @click="isMembershipModalOpen = false"
                    >
                        Seguir leyendo en línea
                    </button>
                    <a
                        :href="membershipUrl"
                        class="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-4 py-2 text-xs font-semibold transition-colors"
                    >
                        <Sparkles class="h-3.5 w-3.5" />
                        <span>Ver planes de membresía</span>
                    </a>
                </div>
            </div>
        </BaseModal>
    </div>
</template>
