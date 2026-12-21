<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue';
import axios from 'axios';
import {
    Archive,
    ArrowLeft,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Download,
    Eye,
    FileCheck2,
    FileText,
    Loader2,
    Plus,
    RotateCcw,
    Scale,
    Search,
    Trash2,
    Upload,
} from 'lucide-vue-next';
import { convertAndUploadPdfBatches, inspectPdfFile } from '../books/pdfProcessor';
import BaseAlert from '../ui/BaseAlert.vue';
import BaseModal from '../ui/BaseModal.vue';
import BaseToast from '../ui/BaseToast.vue';

const props = defineProps({
    initialRegulations: {
        type: Array,
        required: true,
    },
    storeRegulationUrl: {
        type: String,
        required: true,
    },
});

const regulations = ref([...(props.initialRegulations || [])]);
const searchQuery = ref('');
const statusTab = ref('active'); // 'active' | 'archived'
const activeRegulationId = ref(null);

const toast = ref(null);
let toastTimer = null;

function notify(type, title, message) {
    toast.value = { type, title, message };
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.value = null;
    }, 4000);
}

const activeRegulation = computed(
    () => regulations.value.find((r) => Number(r.id) === Number(activeRegulationId.value)) || null
);

const activeCount = computed(() => regulations.value.filter((r) => !r.is_archived).length);
const archivedCount = computed(() => regulations.value.filter((r) => r.is_archived).length);

const filteredRegulations = computed(() => {
    const q = searchQuery.value.trim().toLowerCase();
    return regulations.value.filter((reg) => {
        const matchesTab = statusTab.value === 'archived' ? reg.is_archived : !reg.is_archived;
        if (!matchesTab) return false;
        if (!q) return true;
        return (
            String(reg.code || '').toLowerCase().includes(q) ||
            String(reg.title || '').toLowerCase().includes(q) ||
            String(reg.description || '').toLowerCase().includes(q)
        );
    });
});

function syncRegulation(updated) {
    const idx = regulations.value.findIndex((r) => Number(r.id) === Number(updated.id));
    if (idx !== -1) {
        regulations.value[idx] = updated;
    } else {
        regulations.value.unshift(updated);
    }
}

// --- Modal: Crear nueva normativa ---
const isCreateOpen = ref(false);
const isCreating = ref(false);
const createError = ref('');
const createForm = reactive({
    code: '',
    title: '',
    description: '',
    sort_order: 0,
});

function openCreateModal() {
    createForm.code = '';
    createForm.title = '';
    createForm.description = '';
    createForm.sort_order = activeCount.value + 1;
    createError.value = '';
    isCreateOpen.value = true;
}

async function submitCreate() {
    if (!createForm.title.trim()) {
        createError.value = 'Ingresa el título de la normativa.';
        return;
    }

    isCreating.value = true;
    createError.value = '';

    try {
        const { data } = await axios.post(props.storeRegulationUrl, {
            code: createForm.code,
            title: createForm.title,
            description: createForm.description,
            sort_order: Number(createForm.sort_order || 0),
            is_published: false,
        });
        syncRegulation(data.regulation);
        isCreateOpen.value = false;
        openWorkspace(data.regulation);
        notify('success', 'Normativa creada', 'Ahora puedes subir el PDF de la norma y su resumen.');
    } catch (error) {
        const errors = error?.response?.data?.errors;
        createError.value =
            (errors && Object.values(errors).flat()[0]) ||
            error?.response?.data?.message ||
            'No se pudo crear la normativa.';
    } finally {
        isCreating.value = false;
    }
}

// --- Formulario de edición ---
const editForm = reactive({
    code: '',
    title: '',
    description: '',
    sort_order: 0,
    is_published: false,
});
const isSavingDetails = ref(false);
const detailsError = ref('');

function openWorkspace(reg) {
    activeRegulationId.value = reg.id;
    editForm.code = reg.code || '';
    editForm.title = reg.title || '';
    editForm.description = reg.description || '';
    editForm.sort_order = Number(reg.sort_order || 0);
    editForm.is_published = Boolean(reg.is_published);
    detailsError.value = '';
}

function backToCatalog() {
    activeRegulationId.value = null;
}

async function saveRegulationDetails() {
    if (!activeRegulation.value) return;
    isSavingDetails.value = true;
    detailsError.value = '';

    try {
        const { data } = await axios.post(activeRegulation.value.update_url, {
            code: editForm.code,
            title: editForm.title,
            description: editForm.description,
            sort_order: Number(editForm.sort_order || 0),
            is_published: Boolean(editForm.is_published),
        });
        syncRegulation(data.regulation);
        notify('success', 'Cambios guardados', data.message);
    } catch (error) {
        const errors = error?.response?.data?.errors;
        detailsError.value =
            (errors && Object.values(errors).flat()[0]) ||
            error?.response?.data?.message ||
            'No se pudieron guardar los cambios.';
    } finally {
        isSavingDetails.value = false;
    }
}

// --- Carga de PDFs (Norma principal y Resumen en PDF) ---
const uploadState = reactive({
    norma: { busy: false, label: '', percent: 0, error: '' },
    resumen: { busy: false, label: '', percent: 0, error: '' },
});
const confirmRemoveTarget = ref(null);
const confirmArchiveId = ref(null);
let uploadController = null;

async function handlePdfSelection(event, target) {
    const file = event.target?.files?.[0];
    if (event.target) event.target.value = '';
    if (!file || !activeRegulation.value) return;

    const reg = activeRegulation.value;
    const state = uploadState[target];
    state.busy = true;
    state.error = '';
    state.percent = 5;
    state.label = 'Verificando documento PDF...';

    uploadController = new AbortController();

    try {
        const { pageCount } = await inspectPdfFile(file);

        // 1. Subir el .pdf original intacto a PrivateVault (para descarga con membresía)
        state.label = 'Guardando PDF original en bóveda privada...';
        state.percent = 15;

        const pdfUrl = target === 'resumen' ? reg.upload_summary_pdf_url : reg.upload_norma_pdf_url;
        const pagesUrl = target === 'resumen' ? reg.upload_summary_pages_url : reg.upload_norma_pages_url;

        const pdfForm = new FormData();
        pdfForm.append('pdf', file);
        const pdfResp = await axios.post(pdfUrl, pdfForm, {
            signal: uploadController.signal,
        });
        syncRegulation(pdfResp.data.regulation);

        // 2. Generar y subir páginas WebP para lectura gratuita
        state.label = `Preparando lectura gratuita (0 / ${pageCount} págs.)...`;
        let latestRegulation = pdfResp.data.regulation;

        await convertAndUploadPdfBatches({
            file,
            signal: uploadController.signal,
            onProgress: ({ phase, currentPage, totalPages }) => {
                const ratio = totalPages > 0 ? currentPage / totalPages : 0;
                state.percent = Math.min(98, Math.round(20 + ratio * 78));
                state.label =
                    phase === 'uploading'
                        ? `Subiendo páginas (${currentPage} / ${totalPages})...`
                        : `Optimizando página ${currentPage} de ${totalPages}...`;
            },
            uploadBatch: async ({ pages, totalPages, isFirstBatch, isFinalBatch, signal }) => {
                const batchForm = new FormData();
                batchForm.append('total_pages', String(totalPages));
                batchForm.append('is_first_batch', isFirstBatch ? '1' : '0');
                batchForm.append('is_final_batch', isFinalBatch ? '1' : '0');
                pages.forEach((p, i) => {
                    batchForm.append(`pages[${i}][number]`, String(p.number));
                    batchForm.append(`pages[${i}][file]`, p.blob, `page-${p.number}.webp`);
                });

                const { data } = await axios.post(pagesUrl, batchForm, { signal });
                latestRegulation = data.regulation;
            },
        });

        syncRegulation(latestRegulation);
        state.percent = 100;
        notify(
            'success',
            target === 'resumen' ? 'PDF de resumen listo' : 'PDF de normativa listo',
            `Documento guardado (${pageCount} ${pageCount === 1 ? 'página' : 'páginas'} para lectura gratuita + PDF original para miembros).`
        );
    } catch (error) {
        if (error?.name !== 'AbortError' && error?.code !== 'ERR_CANCELED') {
            state.error =
                error?.response?.data?.errors?.pdf?.[0] ||
                error?.response?.data?.message ||
                error?.message ||
                'No se pudo procesar el archivo PDF.';
        }
    } finally {
        state.busy = false;
        state.label = '';
        uploadController = null;
    }
}

async function removeUploadedPdf(target) {
    if (!activeRegulation.value) return;
    if (confirmRemoveTarget.value !== target) {
        confirmRemoveTarget.value = target;
        return;
    }

    const url =
        target === 'resumen'
            ? activeRegulation.value.remove_summary_pdf_url
            : activeRegulation.value.remove_norma_pdf_url;

    try {
        const { data } = await axios.delete(url);
        syncRegulation(data.regulation);
        confirmRemoveTarget.value = null;
        notify('success', 'Archivo eliminado', data.message);
    } catch (error) {
        notify('error', 'Error', error?.response?.data?.message || 'No se pudo quitar el archivo.');
    }
}

// --- Archivar / Restaurar ---
async function archiveRegulation(reg) {
    if (confirmArchiveId.value !== reg.id) {
        confirmArchiveId.value = reg.id;
        return;
    }

    try {
        const { data } = await axios.delete(reg.destroy_url);
        syncRegulation(data.regulation);
        confirmArchiveId.value = null;
        if (Number(activeRegulationId.value) === Number(reg.id)) {
            activeRegulationId.value = null;
        }
        notify('success', 'Normativa archivada', data.message);
    } catch (error) {
        notify('error', 'Error', error?.response?.data?.message || 'No se pudo archivar la normativa.');
    }
}

async function restoreRegulation(reg) {
    try {
        const { data } = await axios.post(reg.restore_url);
        syncRegulation(data.regulation);
        notify('success', 'Normativa restaurada', data.message);
    } catch (error) {
        notify('error', 'Error', error?.response?.data?.message || 'No se pudo restaurar la normativa.');
    }
}

// --- Vista previa de páginas ---
const previewOpen = ref(false);
const previewTarget = ref('norma');
const previewPage = ref(1);

const previewMaxPages = computed(() => {
    if (!activeRegulation.value) return 1;
    return previewTarget.value === 'resumen'
        ? Math.max(1, Number(activeRegulation.value.summary_total_pages || 1))
        : Math.max(1, Number(activeRegulation.value.total_pages || 1));
});

const previewImageUrl = computed(() => {
    if (!previewOpen.value || !activeRegulation.value) return '';
    const tpl =
        previewTarget.value === 'resumen'
            ? activeRegulation.value.preview_summary_page_url_template
            : activeRegulation.value.preview_norma_page_url_template;
    return tpl.replace('__PAGE__', String(previewPage.value));
});

function openPreview(target = 'norma', page = 1) {
    previewTarget.value = target;
    previewPage.value = page;
    previewOpen.value = true;
}

onBeforeUnmount(() => {
    if (toastTimer) clearTimeout(toastTimer);
    uploadController?.abort();
});
</script>

<template>
    <div class="space-y-5">
        <BaseToast v-model="toast" />

        <!-- ================================================================ -->
        <!-- VISTA 1: LISTADO DE NORMATIVAS                                   -->
        <!-- ================================================================ -->
        <section v-if="!activeRegulation" class="space-y-4">
            <div class="bg-surface border border-border rounded-brand p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        class="inline-flex items-center gap-1.5 rounded-brand px-3 py-1.5 text-xs font-semibold border transition-colors"
                        :class="
                            statusTab === 'active'
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background border-border text-muted hover:text-foreground'
                        "
                        @click="statusTab = 'active'"
                    >
                        <span>Activas</span>
                        <span class="font-mono text-[11px] tabular-nums opacity-85">{{ activeCount }}</span>
                    </button>

                    <button
                        type="button"
                        class="inline-flex items-center gap-1.5 rounded-brand px-3 py-1.5 text-xs font-semibold border transition-colors"
                        :class="
                            statusTab === 'archived'
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background border-border text-muted hover:text-foreground'
                        "
                        @click="statusTab = 'archived'"
                    >
                        <span>Archivadas</span>
                        <span class="font-mono text-[11px] tabular-nums opacity-85">{{ archivedCount }}</span>
                    </button>
                </div>

                <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <div class="relative sm:w-64">
                        <Search class="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            v-model="searchQuery"
                            type="search"
                            placeholder="Buscar código o título..."
                            aria-label="Buscar normativa"
                            class="w-full rounded-brand border border-border bg-background pl-9 pr-3 py-2 text-xs text-foreground placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                        />
                    </div>

                    <button
                        type="button"
                        class="inline-flex items-center justify-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-4 py-2 text-xs font-semibold transition-colors shrink-0"
                        @click="openCreateModal"
                    >
                        <Plus class="h-4 w-4" />
                        <span>Nueva normativa</span>
                    </button>
                </div>
            </div>

            <div
                v-if="filteredRegulations.length === 0"
                class="bg-surface border border-border rounded-brand p-12 text-center space-y-3"
            >
                <div class="h-12 w-12 rounded-2xl bg-background border border-border flex items-center justify-center text-primary mx-auto">
                    <Scale class="h-6 w-6" />
                </div>
                <p class="text-sm font-semibold text-foreground">
                    {{ searchQuery ? 'Sin coincidencias' : statusTab === 'archived' ? 'No hay normativas archivadas' : 'Aún no hay normativas registradas' }}
                </p>
                <p class="text-xs text-muted max-w-md mx-auto">
                    Sube normas contables o tributarias en PDF para lectura gratuita de los estudiantes y descarga exclusiva con membresía.
                </p>
            </div>

            <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <article
                    v-for="reg in filteredRegulations"
                    :key="reg.id"
                    class="bg-surface border border-border rounded-brand p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-primary/40 transition-colors"
                >
                    <div class="space-y-2.5">
                        <div class="flex items-center justify-between gap-2">
                            <span
                                v-if="reg.code"
                                class="inline-flex items-center rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 font-mono text-[11px] font-bold text-primary"
                            >
                                {{ reg.code }}
                            </span>
                            <span v-else class="text-[11px] font-mono text-muted">NORMA</span>

                            <span
                                class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold border"
                                :class="
                                    reg.is_archived
                                        ? 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
                                        : reg.is_published
                                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                                          : 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-400'
                                "
                            >
                                {{ reg.is_archived ? 'Archivada' : reg.is_published ? 'Publicada' : 'En borrador' }}
                            </span>
                        </div>

                        <h3 class="font-serif text-base font-semibold text-foreground leading-snug line-clamp-2">
                            {{ reg.title }}
                        </h3>

                        <p v-if="reg.description" class="text-xs text-muted line-clamp-2">
                            {{ reg.description }}
                        </p>

                        <div class="pt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span
                                class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5"
                                :class="
                                    reg.has_pdf && reg.total_pages > 0
                                        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                        : 'border-border bg-background text-muted'
                                "
                            >
                                <FileCheck2 class="h-3 w-3" />
                                {{ reg.total_pages > 0 ? `PDF (${reg.total_pages} págs.)` : 'Sin PDF' }}
                            </span>

                            <span
                                v-if="reg.has_summary_pdf"
                                class="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-primary"
                            >
                                <FileText class="h-3 w-3" />
                                Resumen ({{ reg.summary_total_pages }} págs.)
                            </span>
                        </div>
                    </div>

                    <div class="pt-3 border-t border-border flex items-center justify-between gap-2">
                        <template v-if="!reg.is_archived">
                            <button
                                type="button"
                                class="flex-1 inline-flex items-center justify-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-3 py-2 text-xs font-semibold transition-colors"
                                @click="openWorkspace(reg)"
                            >
                                <span>Gestionar</span>
                            </button>

                            <button
                                type="button"
                                class="inline-flex items-center justify-center gap-1 rounded-brand border px-3 py-2 text-xs font-medium transition-colors"
                                :class="
                                    confirmArchiveId === reg.id
                                        ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                        : 'border-border bg-background text-muted hover:text-rose-600'
                                "
                                @click="archiveRegulation(reg)"
                            >
                                <Archive class="h-3.5 w-3.5" />
                                <span>{{ confirmArchiveId === reg.id ? 'Confirmar' : 'Archivar' }}</span>
                            </button>
                        </template>

                        <template v-else>
                            <button
                                type="button"
                                class="flex-1 inline-flex items-center justify-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-3 py-2 text-xs font-semibold transition-colors"
                                @click="restoreRegulation(reg)"
                            >
                                <RotateCcw class="h-3.5 w-3.5" />
                                <span>Restaurar</span>
                            </button>
                        </template>
                    </div>
                </article>
            </div>
        </section>

        <!-- ================================================================ -->
        <!-- VISTA 2: ESPACIO DE EDICIÓN DE UNA NORMATIVA                     -->
        <!-- ================================================================ -->
        <section v-else class="space-y-5">
            <div class="bg-surface border border-border rounded-brand p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        class="inline-flex items-center gap-1.5 rounded-brand border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/40 transition-colors"
                        @click="backToCatalog"
                    >
                        <ArrowLeft class="h-3.5 w-3.5" />
                        <span>Volver</span>
                    </button>

                    <div class="min-w-0">
                        <div class="flex items-center gap-2">
                            <span
                                v-if="activeRegulation.code"
                                class="rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 font-mono text-xs font-bold text-primary shrink-0"
                            >
                                {{ activeRegulation.code }}
                            </span>
                            <h2 class="text-base sm:text-lg font-semibold text-foreground truncate">
                                {{ activeRegulation.title }}
                            </h2>
                        </div>
                    </div>
                </div>

                <div class="flex items-center gap-2">
                    <button
                        v-if="activeRegulation.total_pages > 0"
                        type="button"
                        class="inline-flex items-center gap-1.5 rounded-brand border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
                        @click="openPreview('norma', 1)"
                    >
                        <Eye class="h-3.5 w-3.5 text-primary" />
                        <span>Ver norma</span>
                    </button>
                    <button
                        v-if="activeRegulation.summary_total_pages > 0"
                        type="button"
                        class="inline-flex items-center gap-1.5 rounded-brand border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
                        @click="openPreview('resumen', 1)"
                    >
                        <Eye class="h-3.5 w-3.5 text-primary" />
                        <span>Ver PDF resumen</span>
                    </button>
                </div>
            </div>

            <BaseAlert v-if="detailsError" type="error" title="Revisa los datos">
                {{ detailsError }}
            </BaseAlert>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <!-- Columna izquierda: Datos esenciales -->
                <div class="lg:col-span-5 space-y-5">
                    <form
                        class="bg-surface border border-border rounded-brand p-4 sm:p-5 space-y-4"
                        @submit.prevent="saveRegulationDetails"
                    >
                        <h3 class="text-sm font-semibold text-foreground">Datos de la normativa</h3>

                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div class="space-y-1">
                                <label class="block text-xs font-medium text-foreground">Código</label>
                                <input
                                    v-model="editForm.code"
                                    type="text"
                                    maxlength="40"
                                    placeholder="Ej. NC 3"
                                    class="w-full rounded-brand border border-border bg-background px-3 py-2 text-xs sm:text-sm font-mono text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                                />
                            </div>
                            <div class="sm:col-span-2 space-y-1">
                                <label class="block text-xs font-medium text-foreground">Orden</label>
                                <input
                                    v-model.number="editForm.sort_order"
                                    type="number"
                                    min="0"
                                    max="99999"
                                    class="w-full rounded-brand border border-border bg-background px-3 py-2 text-xs sm:text-sm tabular-nums text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                                />
                            </div>
                        </div>

                        <div class="space-y-1">
                            <label class="block text-xs font-medium text-foreground">Título oficial *</label>
                            <input
                                v-model="editForm.title"
                                type="text"
                                maxlength="255"
                                required
                                placeholder="Ej. Estados Financieros a Moneda Constante"
                                class="w-full rounded-brand border border-border bg-background px-3 py-2 text-xs sm:text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                            />
                        </div>

                        <div class="space-y-1">
                            <label class="block text-xs font-medium text-foreground">Descripción breve</label>
                            <textarea
                                v-model="editForm.description"
                                rows="3"
                                maxlength="500"
                                placeholder="Breve síntesis para la tarjeta del catálogo..."
                                class="w-full rounded-brand border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                            />
                        </div>

                        <label class="flex items-center justify-between gap-3 rounded-brand border border-border bg-background p-3 cursor-pointer">
                            <div>
                                <p class="text-xs font-semibold text-foreground">Publicar en el catálogo</p>
                                <p class="text-[11px] text-muted">Visible en el menú Normativas de los estudiantes.</p>
                            </div>
                            <input
                                v-model="editForm.is_published"
                                type="checkbox"
                                class="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                            />
                        </label>

                        <button
                            type="submit"
                            :disabled="isSavingDetails"
                            class="w-full inline-flex items-center justify-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                            <Loader2 v-if="isSavingDetails" class="h-3.5 w-3.5 animate-spin" />
                            <span>Guardar datos</span>
                        </button>
                    </form>
                </div>

                <!-- Columna derecha: PDF de la Norma + PDF de Resumen -->
                <div class="lg:col-span-7 space-y-5">
                    <!-- Bloque 2: PDF de la Norma -->
                    <div class="bg-surface border border-border rounded-brand p-4 sm:p-5 space-y-3.5">
                        <div>
                            <h3 class="text-sm font-semibold text-foreground">PDF de la norma</h3>
                            <p class="text-xs text-muted mt-0.5">
                                Lectura gratuita en el visor y descarga del PDF original solo para estudiantes con membresía activa.
                            </p>
                        </div>

                        <div
                            v-if="activeRegulation.has_pdf"
                            class="rounded-brand border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-2.5"
                        >
                            <div class="flex items-center justify-between gap-2 text-xs">
                                <span class="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                                    <CheckCircle2 class="h-4 w-4 shrink-0" />
                                    PDF cargado ({{ activeRegulation.total_pages }} págs. · {{ activeRegulation.pdf_size_human }})
                                </span>
                            </div>

                            <div class="flex flex-wrap items-center gap-2">
                                <button
                                    v-if="activeRegulation.total_pages > 0"
                                    type="button"
                                    class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
                                    @click="openPreview('norma', 1)"
                                >
                                    <Eye class="h-3.5 w-3.5 text-primary" />
                                    <span>Vista previa</span>
                                </button>
                                <a
                                    :href="activeRegulation.download_norma_url"
                                    class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
                                >
                                    <Download class="h-3.5 w-3.5 text-primary" />
                                    <span>Descargar PDF</span>
                                </a>
                                <button
                                    type="button"
                                    class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
                                    :class="
                                        confirmRemoveTarget === 'norma'
                                            ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                            : 'border-border bg-surface text-muted hover:text-rose-600'
                                    "
                                    @click="removeUploadedPdf('norma')"
                                >
                                    <Trash2 class="h-3.5 w-3.5" />
                                    <span>{{ confirmRemoveTarget === 'norma' ? 'Confirmar' : 'Quitar' }}</span>
                                </button>
                            </div>
                        </div>

                        <div v-if="uploadState.norma.busy" class="space-y-1.5">
                            <div class="flex items-center justify-between text-xs">
                                <span class="text-foreground font-medium">{{ uploadState.norma.label }}</span>
                                <span class="font-mono tabular-nums text-primary">{{ uploadState.norma.percent }}%</span>
                            </div>
                            <div class="h-2 rounded-full bg-border overflow-hidden">
                                <div
                                    class="h-full bg-primary transition-all duration-200"
                                    :style="{ width: `${uploadState.norma.percent}%` }"
                                />
                            </div>
                        </div>

                        <p v-if="uploadState.norma.error" class="text-xs text-rose-600 dark:text-rose-400">
                            {{ uploadState.norma.error }}
                        </p>

                        <label
                            class="flex items-center justify-center gap-2 rounded-brand border border-dashed border-border bg-background hover:border-primary/50 px-4 py-3 text-xs font-semibold text-foreground cursor-pointer transition-colors"
                            :class="uploadState.norma.busy ? 'opacity-50 pointer-events-none' : ''"
                        >
                            <Upload class="h-4 w-4 text-primary" />
                            <span>{{ activeRegulation.has_pdf ? 'Reemplazar PDF de la norma' : 'Seleccionar PDF de la norma' }}</span>
                            <input
                                type="file"
                                accept="application/pdf,.pdf"
                                class="sr-only"
                                :disabled="uploadState.norma.busy"
                                @change="handlePdfSelection($event, 'norma')"
                            />
                        </label>
                    </div>

                    <!-- Bloque 3: PDF de Resumen de la Norma (opcional) -->
                    <div class="bg-surface border border-border rounded-brand p-4 sm:p-5 space-y-3.5">
                        <div>
                            <h3 class="text-sm font-semibold text-foreground">PDF de resumen de la norma (opcional)</h3>
                            <p class="text-xs text-muted mt-0.5">
                                Sube un PDF con el resumen, ficha o esquema de esta norma (lectura gratuita + descarga con membresía).
                            </p>
                        </div>

                        <div
                            v-if="activeRegulation.has_summary_pdf"
                            class="rounded-brand border border-primary/25 bg-primary/5 p-3 space-y-2.5"
                        >
                            <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                                <CheckCircle2 class="h-4 w-4 shrink-0" />
                                PDF de resumen cargado ({{ activeRegulation.summary_total_pages }} págs. · {{ activeRegulation.summary_pdf_size_human }})
                            </span>

                            <div class="flex flex-wrap items-center gap-2">
                                <button
                                    v-if="activeRegulation.summary_total_pages > 0"
                                    type="button"
                                    class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
                                    @click="openPreview('resumen', 1)"
                                >
                                    <Eye class="h-3.5 w-3.5 text-primary" />
                                    <span>Vista previa</span>
                                </button>
                                <a
                                    :href="activeRegulation.download_summary_url"
                                    class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
                                >
                                    <Download class="h-3.5 w-3.5 text-primary" />
                                    <span>Descargar PDF resumen</span>
                                </a>
                                <button
                                    type="button"
                                    class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
                                    :class="
                                        confirmRemoveTarget === 'resumen'
                                            ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                            : 'border-border bg-surface text-muted hover:text-rose-600'
                                    "
                                    @click="removeUploadedPdf('resumen')"
                                >
                                    <Trash2 class="h-3.5 w-3.5" />
                                    <span>{{ confirmRemoveTarget === 'resumen' ? 'Confirmar' : 'Quitar' }}</span>
                                </button>
                            </div>
                        </div>

                        <div v-if="uploadState.resumen.busy" class="space-y-1.5">
                            <div class="flex items-center justify-between text-xs">
                                <span class="text-foreground font-medium">{{ uploadState.resumen.label }}</span>
                                <span class="font-mono tabular-nums text-primary">{{ uploadState.resumen.percent }}%</span>
                            </div>
                            <div class="h-2 rounded-full bg-border overflow-hidden">
                                <div
                                    class="h-full bg-primary transition-all duration-200"
                                    :style="{ width: `${uploadState.resumen.percent}%` }"
                                />
                            </div>
                        </div>

                        <p v-if="uploadState.resumen.error" class="text-xs text-rose-600 dark:text-rose-400">
                            {{ uploadState.resumen.error }}
                        </p>

                        <label
                            class="flex items-center justify-center gap-2 rounded-brand border border-dashed border-border bg-background hover:border-primary/50 px-4 py-3 text-xs font-semibold text-foreground cursor-pointer transition-colors"
                            :class="uploadState.resumen.busy ? 'opacity-50 pointer-events-none' : ''"
                        >
                            <Upload class="h-4 w-4 text-primary" />
                            <span>{{ activeRegulation.has_summary_pdf ? 'Reemplazar PDF de resumen' : 'Seleccionar PDF de resumen' }}</span>
                            <input
                                type="file"
                                accept="application/pdf,.pdf"
                                class="sr-only"
                                :disabled="uploadState.resumen.busy"
                                @change="handlePdfSelection($event, 'resumen')"
                            />
                        </label>
                    </div>
                </div>
            </div>
        </section>

        <!-- Modal: Nueva normativa -->
        <BaseModal v-model="isCreateOpen" title="Nueva normativa contable" max-width="lg">
            <form class="space-y-4" @submit.prevent="submitCreate">
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div class="space-y-1">
                        <label class="block text-xs font-medium text-foreground">Código</label>
                        <input
                            v-model="createForm.code"
                            type="text"
                            maxlength="40"
                            placeholder="Ej. NC 3"
                            class="w-full rounded-brand border border-border bg-background px-3 py-2 text-sm font-mono text-foreground focus:border-primary focus:outline-none"
                        />
                    </div>
                    <div class="sm:col-span-2 space-y-1">
                        <label class="block text-xs font-medium text-foreground">Orden</label>
                        <input
                            v-model.number="createForm.sort_order"
                            type="number"
                            min="0"
                            class="w-full rounded-brand border border-border bg-background px-3 py-2 text-sm tabular-nums text-foreground focus:border-primary focus:outline-none"
                        />
                    </div>
                </div>

                <div class="space-y-1">
                    <label class="block text-xs font-medium text-foreground">Título oficial *</label>
                    <input
                        v-model="createForm.title"
                        type="text"
                        maxlength="255"
                        required
                        placeholder="Ej. Estados Financieros a Moneda Constante"
                        class="w-full rounded-brand border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                </div>

                <div class="space-y-1">
                    <label class="block text-xs font-medium text-foreground">Descripción corta</label>
                    <textarea
                        v-model="createForm.description"
                        rows="2"
                        maxlength="500"
                        placeholder="Síntesis opcional..."
                        class="w-full rounded-brand border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                </div>

                <p v-if="createError" class="text-xs text-rose-600 dark:text-rose-400">
                    {{ createError }}
                </p>

                <div class="flex items-center justify-end gap-2 pt-2">
                    <button
                        type="button"
                        class="rounded-brand border border-border bg-background px-4 py-2 text-xs font-medium text-foreground"
                        @click="isCreateOpen = false"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        :disabled="isCreating"
                        class="inline-flex items-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-4 py-2 text-xs font-semibold disabled:opacity-50"
                    >
                        <Loader2 v-if="isCreating" class="h-3.5 w-3.5 animate-spin" />
                        <span>Crear y continuar</span>
                    </button>
                </div>
            </form>
        </BaseModal>

        <!-- Modal: Vista previa de páginas -->
        <BaseModal
            v-model="previewOpen"
            :title="previewTarget === 'resumen' ? 'Vista previa · PDF de resumen' : 'Vista previa · Norma'"
            max-width="2xl"
        >
            <div class="space-y-3">
                <div class="flex items-center justify-between gap-2">
                    <button
                        type="button"
                        :disabled="previewPage <= 1"
                        class="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                        @click="previewPage = Math.max(1, previewPage - 1)"
                    >
                        <ChevronLeft class="h-4 w-4" />
                        <span>Anterior</span>
                    </button>
                    <span class="font-mono text-xs tabular-nums text-muted">
                        Página {{ previewPage }} de {{ previewMaxPages }}
                    </span>
                    <button
                        type="button"
                        :disabled="previewPage >= previewMaxPages"
                        class="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                        @click="previewPage = Math.min(previewMaxPages, previewPage + 1)"
                    >
                        <span>Siguiente</span>
                        <ChevronRight class="h-4 w-4" />
                    </button>
                </div>

                <div class="relative">
                    <button
                        v-if="previewPage > 1"
                        type="button"
                        aria-label="Página anterior"
                        class="flex absolute left-3 top-1/2 -translate-y-1/2 z-10 h-10 w-10 items-center justify-center rounded-full bg-surface/95 hover:bg-primary text-foreground hover:text-primary-foreground border border-border shadow-lg transition-colors"
                        @click="previewPage = Math.max(1, previewPage - 1)"
                    >
                        <ChevronLeft class="h-5 w-5" />
                    </button>

                    <button
                        v-if="previewPage < previewMaxPages"
                        type="button"
                        aria-label="Página siguiente"
                        class="flex absolute right-3 top-1/2 -translate-y-1/2 z-10 h-10 w-10 items-center justify-center rounded-full bg-surface/95 hover:bg-primary text-foreground hover:text-primary-foreground border border-border shadow-lg transition-colors"
                        @click="previewPage = Math.min(previewMaxPages, previewPage + 1)"
                    >
                        <ChevronRight class="h-5 w-5" />
                    </button>

                    <div class="max-h-[70vh] overflow-auto rounded-brand border border-border bg-background p-2 sm:px-14 flex justify-center">
                        <img
                            v-if="previewImageUrl"
                            :src="previewImageUrl"
                            :alt="`Página ${previewPage}`"
                            class="max-w-full h-auto rounded shadow-sm"
                        />
                    </div>
                </div>
            </div>
        </BaseModal>
    </div>
</template>
