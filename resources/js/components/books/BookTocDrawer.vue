<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
    BookOpen,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    FileText,
    Layers,
    ListTree,
    Lock,
    Search,
    Sparkles,
    Star,
    StickyNote,
    Unlock,
    X,
} from 'lucide-vue-next';
import StudyNotebookPanel from '../notes/StudyNotebookPanel.vue';
import BookReviewsPanel from './BookReviewsPanel.vue';

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false,
    },
    book: {
        type: Object,
        default: null,
    },
    edition: {
        type: Object,
        default: null,
    },
    hasActiveMembership: {
        type: Boolean,
        default: false,
    },
    membershipUrl: {
        type: String,
        default: '/membresia',
    },
    initialTab: {
        type: String,
        default: 'toc',
    },
});

const emit = defineEmits(['update:modelValue', 'open-reader', 'notes-count-changed', 'review-updated']);

const tocSearch = ref('');
const activeTab = ref('toc');
const collapsedTopicKeys = ref([]);

const hasNotesAccess = computed(() => {
    if (typeof props.edition?.can_access_notes === 'boolean') {
        return props.edition.can_access_notes;
    }
    return Boolean(props.hasActiveMembership);
});

function handleJumpToNotePage(page) {
    emit('open-reader', {
        book: props.book,
        edition: props.edition,
        page: Math.max(1, Number(page || 1)),
    });
    closeDrawer();
}

function closeDrawer() {
    emit('update:modelValue', false);
}

function handleKeydown(event) {
    if (props.modelValue && event.key === 'Escape') {
        closeDrawer();
    }
}

watch(
    () => props.modelValue,
    (isOpen) => {
        if (isOpen) {
            tocSearch.value = '';
            collapsedTopicKeys.value = [];
            activeTab.value = ['notes', 'reviews'].includes(props.initialTab) ? props.initialTab : 'toc';
            document.body.classList.add('overflow-hidden');
        } else {
            document.body.classList.remove('overflow-hidden');
        }
    }
);

onMounted(() => document.addEventListener('keydown', handleKeydown));
onUnmounted(() => {
    document.removeEventListener('keydown', handleKeydown);
    document.body.classList.remove('overflow-hidden');
});

/**
 * Normaliza el árbol `toc_json` o `toc` (soporta tanto estructura anidada `children`/`subtopics`
 * como estructura plana con `level: 1 | 2 | 3`).
 */
const normalizedTocItems = computed(() => {
    const rawToc = props.edition?.toc || props.edition?.toc_json || [];
    if (!Array.isArray(rawToc)) {
        return [];
    }

    const flattened = [];
    let topicCounter = 0;
    let currentTopicKey = null;
    let currentTopicTitle = '';

    const traverse = (nodes, depth = 1) => {
        nodes.forEach((node, idx) => {
            if (!node || typeof node !== 'object') return;
            const title = String(node.title || node.label || `Sección ${idx + 1}`).trim();
            const page = Math.max(1, Number(node.page || node.start_page || 1));
            const level = Math.min(3, Math.max(1, Number(node.level || depth)));
            const id = `${page}-${title}-${idx}-${depth}-${flattened.length}`;

            if (level === 1 || currentTopicKey === null) {
                if (level === 1) {
                    topicCounter += 1;
                }
                currentTopicKey = id;
                currentTopicTitle = title;
            }

            flattened.push({
                id,
                title,
                page,
                level,
                topicKey: currentTopicKey,
                topicNumber: level === 1 ? topicCounter : null,
                parentTopicTitle: level > 1 ? currentTopicTitle : '',
                hasChildren: false,
            });

            const children = node.children || node.subtopics || node.items || [];
            if (Array.isArray(children) && children.length > 0) {
                traverse(children, depth + 1);
            }
        });
    };

    traverse(rawToc, 1);

    for (let i = 0; i < flattened.length; i += 1) {
        if (flattened[i].level === 1 && flattened[i + 1] && flattened[i + 1].level > 1) {
            flattened[i].hasChildren = true;
        }
    }

    return flattened;
});

const hasHierarchy = computed(() => normalizedTocItems.value.some((item) => item.level > 1));

const collapsibleTopicKeys = computed(() =>
    normalizedTocItems.value.filter((item) => item.level === 1 && item.hasChildren).map((item) => item.topicKey)
);

const allTopicsCollapsed = computed(
    () =>
        collapsibleTopicKeys.value.length > 0 &&
        collapsibleTopicKeys.value.every((key) => collapsedTopicKeys.value.includes(key))
);

function isTopicCollapsed(topicKey) {
    return collapsedTopicKeys.value.includes(topicKey);
}

function toggleTopicCollapse(topicKey) {
    if (isTopicCollapsed(topicKey)) {
        collapsedTopicKeys.value = collapsedTopicKeys.value.filter((key) => key !== topicKey);
    } else {
        collapsedTopicKeys.value = [...collapsedTopicKeys.value, topicKey];
    }
}

function toggleAllTopics() {
    collapsedTopicKeys.value = allTopicsCollapsed.value ? [] : [...collapsibleTopicKeys.value];
}

const filteredTocItems = computed(() => {
    const query = tocSearch.value.trim().toLowerCase();
    if (!query) {
        return normalizedTocItems.value.filter(
            (item) => item.level === 1 || !isTopicCollapsed(item.topicKey)
        );
    }
    return normalizedTocItems.value.filter(
        (item) =>
            item.title.toLowerCase().includes(query) ||
            String(item.page).includes(query)
    );
});

const samplePages = computed(() => Number(props.edition?.sample_pages_count || 0));
const totalPages = computed(() => Number(props.edition?.total_pages || 0));

function isPageUnlocked(page) {
    if (props.hasActiveMembership) return true;
    return Number(page) <= samplePages.value;
}

function handleSelectChapter(item) {
    emit('open-reader', {
        book: props.book,
        edition: props.edition,
        page: item.page,
    });
    closeDrawer();
}
</script>

<template>
    <Teleport to="body">
        <Transition
            enter-active-class="transition-opacity duration-200 ease-out"
            enter-from-class="opacity-0"
            enter-to-class="opacity-100"
            leave-active-class="transition-opacity duration-150 ease-in"
            leave-from-class="opacity-100"
            leave-to-class="opacity-0"
        >
            <div
                v-if="modelValue && book"
                class="fixed inset-0 z-50 overflow-hidden bg-slate-950/70 backdrop-blur-xs flex justify-end"
                role="dialog"
                aria-modal="true"
                :aria-label="`Índice de contenidos de ${book.title}`"
                @click.self="closeDrawer"
            >
                <Transition
                    enter-active-class="transform transition duration-250 ease-out"
                    enter-from-class="translate-x-full"
                    enter-to-class="translate-x-0"
                    leave-active-class="transform transition duration-200 ease-in"
                    leave-from-class="translate-x-0"
                    leave-to-class="translate-x-full"
                    appear
                >
                    <aside
                        class="w-full max-w-lg h-full bg-surface border-l border-border shadow-2xl flex flex-col text-foreground"
                    >
                        <!-- Cabecera del Slide-over -->
                        <div class="p-5 sm:p-6 border-b border-border flex items-start justify-between gap-4 bg-background/70">
                            <div class="flex items-start gap-3.5 min-w-0">
                                <div
                                    v-if="book.cover_url"
                                    class="h-16 w-12 shrink-0 rounded-lg overflow-hidden border border-border shadow-sm bg-secondary"
                                >
                                    <img
                                        :src="book.cover_url"
                                        :alt="`Portada de ${book.title}`"
                                        class="h-full w-full object-cover"
                                    />
                                </div>
                                <div
                                    v-else
                                    class="h-16 w-12 shrink-0 rounded-lg border border-border bg-background flex items-center justify-center text-muted"
                                >
                                    <BookOpen class="h-5 w-5" />
                                </div>

                                <div class="min-w-0">
                                    <div class="flex items-center gap-2 flex-wrap">
                                        <span class="inline-flex items-center gap-1 rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 text-[11px] font-semibold text-primary">
                                            <ListTree class="h-3 w-3" />
                                            Índice Temático
                                        </span>
                                        <span
                                            v-if="edition"
                                            class="inline-flex items-center gap-1 rounded-md bg-background border border-border px-2 py-0.5 text-[11px] font-medium text-muted"
                                        >
                                            <Layers class="h-3 w-3" />
                                            {{ edition.edition_name || edition.name || '1ra Edición' }}
                                        </span>
                                    </div>
                                    <h3 class="mt-1.5 font-serif text-lg font-semibold text-foreground truncate leading-snug">
                                        {{ book.title }}
                                    </h3>
                                    <p class="text-xs text-muted truncate">
                                        {{ book.author_name || 'Editorial El Arte de la Contabilidad' }}
                                        <template v-if="totalPages > 0">
                                            · {{ totalPages }} págs.
                                        </template>
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                class="rounded-xl p-2 text-muted hover:text-foreground hover:bg-background transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                aria-label="Cerrar índice de contenidos"
                                @click="closeDrawer"
                            >
                                <X class="h-5 w-5" />
                            </button>
                        </div>

                        <!-- Pestañas: Índice Temático | Mi cuaderno -->
                        <div
                            class="px-5 pt-2.5 border-b border-border flex items-center gap-2 bg-background/40 shrink-0"
                            role="tablist"
                        >
                            <button
                                type="button"
                                role="tab"
                                :aria-selected="activeTab === 'toc'"
                                class="inline-flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-semibold transition-colors"
                                :class="
                                    activeTab === 'toc'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted hover:text-foreground'
                                "
                                @click="activeTab = 'toc'"
                            >
                                <ListTree class="h-3.5 w-3.5" />
                                <span>Índice Temático</span>
                            </button>

                            <button
                                type="button"
                                role="tab"
                                :aria-selected="activeTab === 'notes'"
                                class="inline-flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-semibold transition-colors"
                                :class="
                                    activeTab === 'notes'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted hover:text-foreground'
                                "
                                @click="activeTab = 'notes'"
                            >
                                <StickyNote class="h-3.5 w-3.5" />
                                <span>Mi cuaderno</span>
                                <Lock
                                    v-if="!hasNotesAccess"
                                    class="h-3 w-3 text-amber-500"
                                />
                                <span
                                    v-else-if="edition?.notes_count > 0"
                                    class="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary leading-none"
                                >
                                    {{ edition.notes_count }}
                                </span>
                            </button>

                            <button
                                type="button"
                                role="tab"
                                :aria-selected="activeTab === 'reviews'"
                                class="inline-flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-semibold transition-colors"
                                :class="
                                    activeTab === 'reviews'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted hover:text-foreground'
                                "
                                @click="activeTab = 'reviews'"
                            >
                                <Star class="h-3.5 w-3.5" />
                                <span>Reseñas</span>
                                <span
                                    v-if="Number(book?.rating_count || 0) > 0"
                                    class="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary leading-none tabular-nums"
                                >
                                    {{ book.rating_count }}
                                </span>
                            </button>
                        </div>

                        <!-- Pestaña 1: Índice Temático -->
                        <template v-if="activeTab === 'toc'">
                            <!-- Buscador interno y resumen de acceso -->
                            <div class="px-5 py-3.5 border-b border-border space-y-2.5 bg-surface">
                                <div class="relative">
                                    <Search class="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        v-model="tocSearch"
                                        type="search"
                                        placeholder="Buscar tema, subtema o página..."
                                        class="w-full rounded-xl border border-border bg-background pl-9 pr-4 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition"
                                    />
                                </div>

                                <div class="flex items-center justify-between gap-2 text-[11px] text-muted">
                                    <div class="flex items-center gap-2.5">
                                        <span class="tabular-nums">
                                            {{ filteredTocItems.length }}
                                            {{ filteredTocItems.length === 1 ? 'entrada' : 'entradas' }}
                                        </span>
                                        <button
                                            v-if="hasHierarchy && !tocSearch.trim()"
                                            type="button"
                                            class="font-medium text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                                            @click="toggleAllTopics"
                                        >
                                            {{ allTopicsCollapsed ? 'Expandir todo' : 'Contraer todo' }}
                                        </button>
                                    </div>
                                    <span
                                        v-if="hasActiveMembership"
                                        class="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400"
                                    >
                                        <CheckCircle2 class="h-3.5 w-3.5" />
                                        Acceso completo
                                    </span>
                                    <span
                                        v-else
                                        class="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400"
                                    >
                                        <Unlock class="h-3.5 w-3.5" />
                                        Muestra hasta pág. {{ samplePages }}
                                    </span>
                                </div>
                            </div>

                        <!-- Cuerpo: Árbol Editorial de Temas, Subtemas y Subtítulos -->
                        <div class="flex-1 overflow-y-auto p-4 sm:p-5">
                            <template v-if="filteredTocItems.length > 0">
                                <div class="space-y-1">
                                    <div
                                        v-for="(item, idx) in filteredTocItems"
                                        :key="item.id"
                                        :class="[
                                            item.level === 1 && idx > 0 ? 'pt-2' : '',
                                            item.level > 1 ? 'ml-5 border-l border-border' : '',
                                        ]"
                                    >
                                        <!-- Nivel 1: Tema principal -->
                                        <div
                                            v-if="item.level === 1"
                                            class="flex items-center gap-1.5 rounded-xl border border-border bg-background/80 hover:border-primary/40 hover:bg-primary/5 transition-all duration-150 pr-2"
                                        >
                                            <button
                                                type="button"
                                                class="group flex-1 min-w-0 text-left flex items-center justify-between gap-3 px-3 py-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
                                                @click="handleSelectChapter(item)"
                                            >
                                                <div class="flex items-center gap-2.5 min-w-0">
                                                    <span
                                                        class="flex h-6 min-w-6 px-1 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-semibold tabular-nums transition-colors"
                                                        :class="
                                                            isPageUnlocked(item.page)
                                                                ? 'bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground'
                                                                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                                        "
                                                    >
                                                        <Lock v-if="!isPageUnlocked(item.page)" class="h-3 w-3" />
                                                        <span v-else>{{ String(item.topicNumber || 1).padStart(2, '0') }}</span>
                                                    </span>
                                                    <span class="text-[13px] sm:text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                                        {{ item.title }}
                                                    </span>
                                                </div>

                                                <span
                                                    class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-mono font-medium tabular-nums shrink-0"
                                                    :class="
                                                        isPageUnlocked(item.page)
                                                            ? 'bg-surface border border-border text-muted'
                                                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                    "
                                                >
                                                    Pág. {{ item.page }}
                                                </span>
                                            </button>

                                            <button
                                                v-if="item.hasChildren && !tocSearch.trim()"
                                                type="button"
                                                class="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
                                                :aria-expanded="!isTopicCollapsed(item.topicKey)"
                                                :aria-label="`${isTopicCollapsed(item.topicKey) ? 'Expandir' : 'Contraer'} subtemas de ${item.title}`"
                                                @click.stop="toggleTopicCollapse(item.topicKey)"
                                            >
                                                <ChevronDown
                                                    class="h-4 w-4 transition-transform duration-150"
                                                    :class="isTopicCollapsed(item.topicKey) ? '-rotate-90' : ''"
                                                />
                                            </button>
                                        </div>

                                        <!-- Nivel 2 (Subtema) y Nivel 3 (Subtítulo) -->
                                        <button
                                            v-else
                                            type="button"
                                            class="group w-full text-left rounded-r-xl transition-colors duration-150 flex items-center justify-between gap-2.5 pr-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                            :class="
                                                item.level === 2
                                                    ? 'pl-3.5 py-2 hover:bg-background/80 text-foreground/90'
                                                    : 'pl-6 py-1.5 hover:bg-background/60 text-muted hover:text-foreground'
                                            "
                                            @click="handleSelectChapter(item)"
                                        >
                                            <div class="flex items-center gap-2.5 min-w-0">
                                                <Lock
                                                    v-if="!isPageUnlocked(item.page)"
                                                    class="h-3 w-3 shrink-0 text-amber-500"
                                                />
                                                <span
                                                    v-else-if="item.level === 2"
                                                    class="h-1.5 w-1.5 rounded-full shrink-0 bg-primary/65 group-hover:bg-primary transition-colors"
                                                />
                                                <span
                                                    v-else
                                                    class="h-px w-2 shrink-0 bg-muted/60 group-hover:bg-primary transition-colors"
                                                />

                                                <div class="min-w-0">
                                                    <p
                                                        class="truncate transition-colors group-hover:text-primary"
                                                        :class="item.level === 2 ? 'text-[13px] font-medium' : 'text-xs font-normal'"
                                                    >
                                                        {{ item.title }}
                                                    </p>
                                                    <p
                                                        v-if="tocSearch.trim() && item.parentTopicTitle"
                                                        class="text-[10.5px] text-muted truncate"
                                                    >
                                                        en {{ item.parentTopicTitle }}
                                                    </p>
                                                </div>
                                            </div>

                                            <span
                                                class="font-mono text-[11px] tabular-nums shrink-0"
                                                :class="
                                                    isPageUnlocked(item.page)
                                                        ? 'text-muted group-hover:text-foreground'
                                                        : 'text-amber-600 dark:text-amber-400'
                                                "
                                            >
                                                p. {{ item.page }}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </template>

                            <!-- Estado vacío del índice -->
                            <div
                                v-else
                                class="h-64 flex flex-col items-center justify-center text-center px-6"
                            >
                                <div class="h-12 w-12 rounded-2xl bg-background border border-border flex items-center justify-center text-muted mb-3">
                                    <FileText class="h-6 w-6" />
                                </div>
                                <p class="text-sm font-semibold text-foreground">
                                    {{ tocSearch ? 'Sin coincidencias en el índice' : 'Índice temático en preparación' }}
                                </p>
                                <p class="mt-1 text-xs text-muted max-w-xs">
                                    {{
                                        tocSearch
                                            ? 'Prueba con otro término de búsqueda o número de página.'
                                            : 'El comité editorial aún no ha publicado el desglose de temas para esta edición.'
                                    }}
                                </p>
                            </div>
                        </div>
                        </template>

                        <!-- Pestaña 2: Mi cuaderno (StudyNotebookPanel) -->
                        <div v-else-if="activeTab === 'notes' && edition" class="flex-1 min-h-0 flex flex-col overflow-hidden">
                            <StudyNotebookPanel
                                :edition-id="edition.id"
                                :current-page="edition.last_page > 0 ? edition.last_page : 0"
                                :total-pages="totalPages || 1"
                                :has-active-subscription="hasNotesAccess"
                                :membership-url="membershipUrl"
                                :notes-index-url="edition.notes_index_url || ''"
                                :notes-store-url="edition.notes_store_url || ''"
                                theme="surface"
                                @jump-to-page="handleJumpToNotePage"
                                @notes-count-changed="(payload) => emit('notes-count-changed', payload)"
                            />
                        </div>

                        <!-- Pestaña 3: Reseñas y calificaciones -->
                        <BookReviewsPanel
                            v-else-if="activeTab === 'reviews' && book"
                            :book="book"
                            :edition="edition"
                            @open-reader="(payload) => { emit('open-reader', payload); closeDrawer(); }"
                            @review-updated="(payload) => emit('review-updated', payload)"
                        />

                        <!-- Footer con CTA Paywall-Aware -->
                        <div class="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-col sm:flex-row items-center gap-2.5">
                            <button
                                type="button"
                                class="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs sm:text-sm px-4 py-2.5 shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                                @click="
                                    emit('open-reader', {
                                        book,
                                        edition,
                                        page: edition?.last_page > 0 ? edition.last_page : 1,
                                    });
                                    closeDrawer();
                                "
                            >
                                <BookOpen class="h-4 w-4" />
                                <span>
                                    {{
                                        hasActiveMembership
                                            ? edition?.last_page > 0
                                                ? `Continuar lectura (Pág. ${edition.last_page})`
                                                : 'Leer libro completo'
                                            : `Leer muestra gratis (${samplePages} págs.)`
                                    }}
                                </span>
                            </button>

                            <a
                                v-if="!hasActiveMembership"
                                :href="membershipUrl"
                                class="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-300 font-semibold text-xs sm:text-sm px-4 py-2.5 transition-colors"
                            >
                                <Sparkles class="h-4 w-4" />
                                <span>Desbloquear todo</span>
                            </a>
                        </div>
                    </aside>
                </Transition>
            </div>
        </Transition>
    </Teleport>
</template>

