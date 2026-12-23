<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue';
import axios from 'axios';
import {
    Archive,
    ArrowLeft,
    CheckCircle2,
    Download,
    FileCheck2,
    FileSpreadsheet,
    FileText,
    Loader2,
    MessageSquare,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    Upload,
} from 'lucide-vue-next';
import BaseAlert from '../ui/BaseAlert.vue';
import BaseModal from '../ui/BaseModal.vue';
import BaseToast from '../ui/BaseToast.vue';
import AdminPracticeReviewsPanel from './AdminPracticeReviewsPanel.vue';

const props = defineProps({
    initialPractices: {
        type: Array,
        required: true,
    },
    storePracticeUrl: {
        type: String,
        required: true,
    },
});

const practices = ref([...(props.initialPractices || [])]);
const searchQuery = ref('');
const statusTab = ref('active'); // 'active' | 'archived'
const activePracticeId = ref(null);
const workspaceTab = ref('documents'); // 'documents' | 'reviews'

const toast = ref(null);
let toastTimer = null;

function notify(type, title, message) {
    toast.value = { type, title, message };
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.value = null;
    }, 4000);
}

const activePractice = computed(
    () => practices.value.find((p) => Number(p.id) === Number(activePracticeId.value)) || null
);

const activeCount = computed(() => practices.value.filter((p) => !p.is_archived).length);
const archivedCount = computed(() => practices.value.filter((p) => p.is_archived).length);

const filteredPractices = computed(() => {
    const q = searchQuery.value.trim().toLowerCase();
    return practices.value.filter((p) => {
        const matchesTab = statusTab.value === 'archived' ? p.is_archived : !p.is_archived;
        if (!matchesTab) return false;
        if (!q) return true;
        return (
            String(p.code || '').toLowerCase().includes(q) ||
            String(p.title || '').toLowerCase().includes(q) ||
            String(p.description || '').toLowerCase().includes(q)
        );
    });
});

function syncPractice(updated) {
    const idx = practices.value.findIndex((p) => Number(p.id) === Number(updated.id));
    if (idx !== -1) {
        practices.value[idx] = updated;
    } else {
        practices.value.unshift(updated);
    }
}

// --- Modal: Nueva práctica ---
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
        createError.value = 'Ingresa el título de la práctica.';
        return;
    }

    isCreating.value = true;
    createError.value = '';

    try {
        const { data } = await axios.post(props.storePracticeUrl, {
            code: createForm.code,
            title: createForm.title,
            description: createForm.description,
            sort_order: Number(createForm.sort_order || 0),
            resolution_requires_membership: false,
            is_published: false,
        });
        syncPractice(data.practice);
        isCreateOpen.value = false;
        openWorkspace(data.practice);
        notify('success', 'Práctica creada', 'Ahora puedes subir el archivo de la práctica y su resolución.');
    } catch (error) {
        const errors = error?.response?.data?.errors;
        createError.value =
            (errors && Object.values(errors).flat()[0]) ||
            error?.response?.data?.message ||
            'No se pudo crear la práctica.';
    } finally {
        isCreating.value = false;
    }
}

// --- Formulario de edición ---
const editForm = reactive({
    code: '',
    title: '',
    description: '',
    resolution_requires_membership: false,
    sort_order: 0,
    is_published: false,
});
const isSavingDetails = ref(false);
const detailsError = ref('');

function openWorkspace(practice, tab = 'documents') {
    activePracticeId.value = practice.id;
    workspaceTab.value = tab;
    editForm.code = practice.code || '';
    editForm.title = practice.title || '';
    editForm.description = practice.description || '';
    editForm.resolution_requires_membership = Boolean(practice.resolution_requires_membership);
    editForm.sort_order = Number(practice.sort_order || 0);
    editForm.is_published = Boolean(practice.is_published);
    detailsError.value = '';
}

async function saveDetails() {
    if (!activePractice.value) return;
    isSavingDetails.value = true;
    detailsError.value = '';

    try {
        const { data } = await axios.post(activePractice.value.update_url, {
            code: editForm.code,
            title: editForm.title,
            description: editForm.description,
            resolution_requires_membership: Boolean(editForm.resolution_requires_membership),
            sort_order: Number(editForm.sort_order || 0),
            is_published: Boolean(editForm.is_published),
        });
        syncPractice(data.practice);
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

// --- Subida de archivos (PDF / Word / Excel) ---
const uploadState = reactive({
    practica: { busy: false, error: '' },
    resolucion: { busy: false, error: '' },
});
const confirmRemoveTarget = ref(null);
const confirmArchiveId = ref(null);

async function handleFileSelect(event, target) {
    const file = event.target?.files?.[0];
    if (event.target) event.target.value = '';
    if (!file || !activePractice.value) return;

    const state = uploadState[target];
    state.busy = true;
    state.error = '';

    const url = target === 'resolucion' ? activePractice.value.upload_resolution_url : activePractice.value.upload_practice_url;

    try {
        const formData = new FormData();
        formData.append('file', file);
        const { data } = await axios.post(url, formData);
        syncPractice(data.practice);
        notify('success', 'Archivo subido', data.message);
    } catch (error) {
        state.error =
            error?.response?.data?.errors?.file?.[0] ||
            error?.response?.data?.message ||
            'No se pudo subir el archivo.';
    } finally {
        state.busy = false;
    }
}

async function removeFile(target) {
    if (!activePractice.value) return;
    if (confirmRemoveTarget.value !== target) {
        confirmRemoveTarget.value = target;
        return;
    }

    const url = target === 'resolucion' ? activePractice.value.remove_resolution_url : activePractice.value.remove_practice_url;

    try {
        const { data } = await axios.delete(url);
        syncPractice(data.practice);
        confirmRemoveTarget.value = null;
        notify('success', 'Archivo quitado', data.message);
    } catch (error) {
        notify('error', 'Error', error?.response?.data?.message || 'No se pudo quitar el archivo.');
    }
}

async function archivePractice(practice) {
    if (confirmArchiveId.value !== practice.id) {
        confirmArchiveId.value = practice.id;
        return;
    }

    try {
        const { data } = await axios.delete(practice.destroy_url);
        syncPractice(data.practice);
        confirmArchiveId.value = null;
        if (Number(activePracticeId.value) === Number(practice.id)) {
            activePracticeId.value = null;
        }
        notify('success', 'Práctica archivada', data.message);
    } catch (error) {
        notify('error', 'Error', error?.response?.data?.message || 'No se pudo archivar.');
    }
}

async function restorePractice(practice) {
    try {
        const { data } = await axios.post(practice.restore_url);
        syncPractice(data.practice);
        notify('success', 'Práctica restaurada', data.message);
    } catch (error) {
        notify('error', 'Error', error?.response?.data?.message || 'No se pudo restaurar.');
    }
}

onBeforeUnmount(() => {
    if (toastTimer) clearTimeout(toastTimer);
});
</script>

<template>
    <div class="space-y-5">
        <BaseToast v-model="toast" />

        <!-- VISTA 1: LISTADO -->
        <section v-if="!activePractice" class="space-y-4">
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
                            aria-label="Buscar práctica"
                            class="w-full rounded-brand border border-border bg-background pl-9 pr-3 py-2 text-xs text-foreground placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                        />
                    </div>

                    <button
                        type="button"
                        class="inline-flex items-center justify-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-4 py-2 text-xs font-semibold transition-colors shrink-0"
                        @click="openCreateModal"
                    >
                        <Plus class="h-4 w-4" />
                        <span>Nueva práctica</span>
                    </button>
                </div>
            </div>

            <div
                v-if="filteredPractices.length === 0"
                class="bg-surface border border-border rounded-brand p-12 text-center space-y-3"
            >
                <div class="h-12 w-12 rounded-2xl bg-background border border-border flex items-center justify-center text-primary mx-auto">
                    <FileSpreadsheet class="h-6 w-6" />
                </div>
                <p class="text-sm font-semibold text-foreground">
                    {{ searchQuery ? 'Sin coincidencias' : statusTab === 'archived' ? 'No hay prácticas archivadas' : 'Aún no hay prácticas registradas' }}
                </p>
                <p class="text-xs text-muted max-w-md mx-auto">
                    Sube ejercicios en PDF, Word o Excel para que todos los estudiantes los descarguen y agrega su resolución cuando corresponda.
                </p>
            </div>

            <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <article
                    v-for="p in filteredPractices"
                    :key="p.id"
                    class="bg-surface border border-border rounded-brand p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-primary/40 transition-colors"
                >
                    <div class="space-y-2.5">
                        <div class="flex items-center justify-between gap-2">
                            <span
                                v-if="p.code"
                                class="inline-flex items-center rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 font-mono text-[11px] font-bold text-primary"
                            >
                                {{ p.code }}
                            </span>
                            <span v-else class="text-[11px] font-mono text-muted">PRÁCTICA</span>

                            <span
                                class="inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold border"
                                :class="
                                    p.is_archived
                                        ? 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
                                        : p.is_published
                                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                                          : 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-400'
                                "
                            >
                                {{ p.is_archived ? 'Archivada' : p.is_published ? 'Publicada' : 'En borrador' }}
                            </span>
                        </div>

                        <h3 class="font-serif text-base font-semibold text-foreground leading-snug line-clamp-2">
                            {{ p.title }}
                        </h3>

                        <p v-if="p.description" class="text-xs text-muted line-clamp-2">
                            {{ p.description }}
                        </p>

                        <div class="pt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span
                                class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5"
                                :class="
                                    p.has_practice_file
                                        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                        : 'border-border bg-background text-muted'
                                "
                            >
                                <FileCheck2 class="h-3 w-3" />
                                {{ p.has_practice_file ? `Práctica: ${p.practice_kind}` : 'Sin archivo' }}
                            </span>

                            <span
                                v-if="p.has_resolution_file"
                                class="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-primary"
                            >
                                <FileText class="h-3 w-3" />
                                Resolución: {{ p.resolution_kind }}
                            </span>

                            <span
                                v-if="Number(p.pending_reviews_count || 0) > 0"
                                class="inline-flex items-center gap-1 text-primary font-semibold"
                            >
                                <MessageSquare class="h-3 w-3" />
                                {{ p.pending_reviews_count }} sin responder
                            </span>
                        </div>
                    </div>

                    <div class="pt-3 border-t border-border flex items-center justify-between gap-2">
                        <template v-if="!p.is_archived">
                            <button
                                type="button"
                                class="flex-1 inline-flex items-center justify-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-3 py-2 text-xs font-semibold transition-colors"
                                @click="openWorkspace(p, 'documents')"
                            >
                                <span>Gestionar</span>
                            </button>

                            <button
                                type="button"
                                class="inline-flex items-center justify-center gap-1 rounded-brand border px-3 py-2 text-xs font-medium transition-colors"
                                :class="
                                    confirmArchiveId === p.id
                                        ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                        : 'border-border bg-background text-muted hover:text-rose-600'
                                "
                                @click="archivePractice(p)"
                            >
                                <Archive class="h-3.5 w-3.5" />
                                <span>{{ confirmArchiveId === p.id ? 'Confirmar' : 'Archivar' }}</span>
                            </button>
                        </template>

                        <template v-else>
                            <button
                                type="button"
                                class="flex-1 inline-flex items-center justify-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-3 py-2 text-xs font-semibold transition-colors"
                                @click="restorePractice(p)"
                            >
                                <RotateCcw class="h-3.5 w-3.5" />
                                <span>Restaurar</span>
                            </button>
                        </template>
                    </div>
                </article>
            </div>
        </section>

        <!-- VISTA 2: ESPACIO DE EDICIÓN -->
        <section v-else class="space-y-5">
            <div class="bg-surface border border-border rounded-brand overflow-hidden">
                <div class="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            class="inline-flex items-center gap-1.5 rounded-brand border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/40 transition-colors"
                            @click="activePracticeId = null"
                        >
                            <ArrowLeft class="h-3.5 w-3.5" />
                            <span>Volver</span>
                        </button>

                        <div class="flex items-center gap-2 min-w-0">
                            <span
                                v-if="activePractice.code"
                                class="rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 font-mono text-xs font-bold text-primary shrink-0"
                            >
                                {{ activePractice.code }}
                            </span>
                            <h2 class="text-base sm:text-lg font-semibold text-foreground truncate">
                                {{ activePractice.title }}
                            </h2>
                        </div>
                    </div>
                </div>

                <div class="px-4 sm:px-5 border-t border-border bg-background/50 flex items-center gap-2" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        :aria-selected="workspaceTab === 'documents'"
                        class="inline-flex items-center gap-2 px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors"
                        :class="workspaceTab === 'documents' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-foreground'"
                        @click="workspaceTab = 'documents'"
                    >
                        <FileText class="h-3.5 w-3.5" />
                        <span>Datos y documentos</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        :aria-selected="workspaceTab === 'reviews'"
                        class="inline-flex items-center gap-2 px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors"
                        :class="workspaceTab === 'reviews' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-foreground'"
                        @click="workspaceTab = 'reviews'"
                    >
                        <MessageSquare class="h-3.5 w-3.5" />
                        <span>Reseñas</span>
                        <span
                            v-if="Number(activePractice.pending_reviews_count || 0) > 0"
                            class="rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] text-primary tabular-nums"
                        >
                            {{ activePractice.pending_reviews_count }}
                        </span>
                    </button>
                </div>
            </div>

            <!-- Pestaña 1: Datos y documentos -->
            <template v-if="workspaceTab === 'documents'">
                <BaseAlert v-if="detailsError" type="error" title="Revisa los datos">
                    {{ detailsError }}
                </BaseAlert>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <!-- Datos esenciales -->
                    <form
                        class="lg:col-span-5 bg-surface border border-border rounded-brand p-4 sm:p-5 space-y-4"
                        @submit.prevent="saveDetails"
                    >
                        <h3 class="text-sm font-semibold text-foreground">Datos de la práctica</h3>

                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div class="space-y-1">
                                <label class="block text-xs font-medium text-foreground">Código</label>
                                <input
                                    v-model="editForm.code"
                                    type="text"
                                    maxlength="40"
                                    placeholder="Ej. PRAC-01"
                                    class="w-full rounded-brand border border-border bg-background px-3 py-2 text-xs sm:text-sm font-mono text-foreground focus:border-primary focus:outline-none"
                                />
                            </div>
                            <div class="sm:col-span-2 space-y-1">
                                <label class="block text-xs font-medium text-foreground">Orden</label>
                                <input
                                    v-model.number="editForm.sort_order"
                                    type="number"
                                    min="0"
                                    max="99999"
                                    class="w-full rounded-brand border border-border bg-background px-3 py-2 text-xs sm:text-sm tabular-nums text-foreground focus:border-primary focus:outline-none"
                                />
                            </div>
                        </div>

                        <div class="space-y-1">
                            <label class="block text-xs font-medium text-foreground">Título *</label>
                            <input
                                v-model="editForm.title"
                                type="text"
                                maxlength="255"
                                required
                                class="w-full rounded-brand border border-border bg-background px-3 py-2 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none"
                            />
                        </div>

                        <div class="space-y-1">
                            <label class="block text-xs font-medium text-foreground">Nota corta (opcional)</label>
                            <textarea
                                v-model="editForm.description"
                                rows="3"
                                maxlength="500"
                                placeholder="Breve descripción para la tarjeta..."
                                class="w-full rounded-brand border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                            />
                        </div>

                        <label class="flex items-center justify-between gap-3 rounded-brand border border-border bg-background p-3 cursor-pointer">
                            <div>
                                <p class="text-xs font-semibold text-foreground">Exigir membresía para la resolución</p>
                                <p class="text-[11px] text-muted">Si está apagado, la resolución también es libre para todos.</p>
                            </div>
                            <input
                                v-model="editForm.resolution_requires_membership"
                                type="checkbox"
                                class="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                            />
                        </label>

                        <label class="flex items-center justify-between gap-3 rounded-brand border border-border bg-background p-3 cursor-pointer">
                            <div>
                                <p class="text-xs font-semibold text-foreground">Publicar en el catálogo</p>
                                <p class="text-[11px] text-muted">Visible en el menú Prácticas de los estudiantes.</p>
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

                    <!-- Documentos: Práctica + Resolución -->
                    <div class="lg:col-span-7 space-y-5">
                        <!-- Archivo de Práctica -->
                        <div class="bg-surface border border-border rounded-brand p-4 sm:p-5 space-y-3.5">
                            <div>
                                <h3 class="text-sm font-semibold text-foreground">Archivo de la práctica (PDF, Word o Excel)</h3>
                                <p class="text-xs text-muted mt-0.5">
                                    Descargable gratis para todos los estudiantes (con o sin membresía). Máximo 25 MB.
                                </p>
                            </div>

                            <div
                                v-if="activePractice.has_practice_file"
                                class="rounded-brand border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-2.5"
                            >
                                <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                    <CheckCircle2 class="h-4 w-4 shrink-0" />
                                    Archivo cargado ({{ activePractice.practice_kind }} · {{ activePractice.practice_size_human }})
                                </span>

                                <div class="flex flex-wrap items-center gap-2">
                                    <a
                                        :href="activePractice.download_practice_url"
                                        class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
                                    >
                                        <Download class="h-3.5 w-3.5 text-primary" />
                                        <span>Descargar práctica</span>
                                    </a>
                                    <button
                                        type="button"
                                        class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
                                        :class="
                                            confirmRemoveTarget === 'practica'
                                                ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                                : 'border-border bg-surface text-muted hover:text-rose-600'
                                        "
                                        @click="removeFile('practica')"
                                    >
                                        <Trash2 class="h-3.5 w-3.5" />
                                        <span>{{ confirmRemoveTarget === 'practica' ? 'Confirmar' : 'Quitar' }}</span>
                                    </button>
                                </div>
                            </div>

                            <p v-if="uploadState.practica.error" class="text-xs text-rose-600 dark:text-rose-400">
                                {{ uploadState.practica.error }}
                            </p>

                            <label
                                class="flex items-center justify-center gap-2 rounded-brand border border-dashed border-border bg-background hover:border-primary/50 px-4 py-3 text-xs font-semibold text-foreground cursor-pointer transition-colors"
                                :class="uploadState.practica.busy ? 'opacity-50 pointer-events-none' : ''"
                            >
                                <Loader2 v-if="uploadState.practica.busy" class="h-4 w-4 animate-spin text-primary" />
                                <Upload v-else class="h-4 w-4 text-primary" />
                                <span>
                                    {{
                                        uploadState.practica.busy
                                            ? 'Subiendo archivo...'
                                            : activePractice.has_practice_file
                                              ? 'Reemplazar archivo de práctica'
                                              : 'Subir PDF, Word o Excel de la práctica'
                                    }}
                                </span>
                                <input
                                    type="file"
                                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                                    class="sr-only"
                                    :disabled="uploadState.practica.busy"
                                    @change="handleFileSelect($event, 'practica')"
                                />
                            </label>
                        </div>

                        <!-- Archivo de Resolución -->
                        <div class="bg-surface border border-border rounded-brand p-4 sm:p-5 space-y-3.5">
                            <div>
                                <h3 class="text-sm font-semibold text-foreground">Archivo de resolución (opcional · PDF, Word o Excel)</h3>
                                <p class="text-xs text-muted mt-0.5">
                                    Sube la solución o guía resuelta de esta práctica cuando quieras acompañarla.
                                </p>
                            </div>

                            <div
                                v-if="activePractice.has_resolution_file"
                                class="rounded-brand border border-primary/25 bg-primary/5 p-3 space-y-2.5"
                            >
                                <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                                    <CheckCircle2 class="h-4 w-4 shrink-0" />
                                    Resolución cargada ({{ activePractice.resolution_kind }} · {{ activePractice.resolution_size_human }})
                                </span>

                                <div class="flex flex-wrap items-center gap-2">
                                    <a
                                        :href="activePractice.download_resolution_url"
                                        class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
                                    >
                                        <Download class="h-3.5 w-3.5 text-primary" />
                                        <span>Descargar resolución</span>
                                    </a>
                                    <button
                                        type="button"
                                        class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
                                        :class="
                                            confirmRemoveTarget === 'resolucion'
                                                ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                                : 'border-border bg-surface text-muted hover:text-rose-600'
                                        "
                                        @click="removeFile('resolucion')"
                                    >
                                        <Trash2 class="h-3.5 w-3.5" />
                                        <span>{{ confirmRemoveTarget === 'resolucion' ? 'Confirmar' : 'Quitar' }}</span>
                                    </button>
                                </div>
                            </div>

                            <p v-if="uploadState.resolucion.error" class="text-xs text-rose-600 dark:text-rose-400">
                                {{ uploadState.resolucion.error }}
                            </p>

                            <label
                                class="flex items-center justify-center gap-2 rounded-brand border border-dashed border-border bg-background hover:border-primary/50 px-4 py-3 text-xs font-semibold text-foreground cursor-pointer transition-colors"
                                :class="uploadState.resolucion.busy ? 'opacity-50 pointer-events-none' : ''"
                            >
                                <Loader2 v-if="uploadState.resolucion.busy" class="h-4 w-4 animate-spin text-primary" />
                                <Upload v-else class="h-4 w-4 text-primary" />
                                <span>
                                    {{
                                        uploadState.resolucion.busy
                                            ? 'Subiendo resolución...'
                                            : activePractice.has_resolution_file
                                              ? 'Reemplazar archivo de resolución'
                                              : 'Subir PDF, Word o Excel de resolución'
                                    }}
                                </span>
                                <input
                                    type="file"
                                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                                    class="sr-only"
                                    :disabled="uploadState.resolucion.busy"
                                    @change="handleFileSelect($event, 'resolucion')"
                                />
                            </label>
                        </div>
                    </div>
                </div>
            </template>

            <!-- Pestaña 2: Reseñas -->
            <AdminPracticeReviewsPanel
                v-else
                :practice="activePractice"
                @pending-count-changed="({ practiceId, pending_reviews_count }) => {
                    const target = practices.find((p) => Number(p.id) === Number(practiceId));
                    if (target) target.pending_reviews_count = pending_reviews_count;
                }"
                @notify="notify"
            />
        </section>

        <!-- Modal: Nueva práctica -->
        <BaseModal v-model="isCreateOpen" title="Nueva práctica contable" max-width="lg">
            <form class="space-y-4" @submit.prevent="submitCreate">
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div class="space-y-1">
                        <label class="block text-xs font-medium text-foreground">Código</label>
                        <input
                            v-model="createForm.code"
                            type="text"
                            maxlength="40"
                            placeholder="Ej. PRAC-01"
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
                    <label class="block text-xs font-medium text-foreground">Título *</label>
                    <input
                        v-model="createForm.title"
                        type="text"
                        maxlength="255"
                        required
                        placeholder="Ej. Conciliación Bancaria y Asientos de Ajuste"
                        class="w-full rounded-brand border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                </div>

                <div class="space-y-1">
                    <label class="block text-xs font-medium text-foreground">Nota corta (opcional)</label>
                    <textarea
                        v-model="createForm.description"
                        rows="2"
                        maxlength="500"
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
                        <span>Crear y subir archivos</span>
                    </button>
                </div>
            </form>
        </BaseModal>
    </div>
</template>
