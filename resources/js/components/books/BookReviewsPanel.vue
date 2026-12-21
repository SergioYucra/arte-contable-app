<script setup>
import { computed, ref, watch } from 'vue';
import axios from 'axios';
import {
    AlertCircle,
    BookOpen,
    Check,
    Loader2,
    MessageSquare,
    Pencil,
    RefreshCw,
    Star,
    Trash2,
} from 'lucide-vue-next';
import StarRating from './StarRating.vue';

const props = defineProps({
    book: {
        type: Object,
        required: true,
    },
    edition: {
        type: Object,
        default: null,
    },
});

const emit = defineEmits(['open-reader', 'review-updated']);

const isLoading = ref(false);
const isLoadingMore = ref(false);
const loadError = ref('');
const summary = ref({
    rating_avg: Number(props.book?.rating_avg || 0),
    rating_count: Number(props.book?.rating_count || 0),
    breakdown: props.book?.rating_breakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
});
const canReview = ref(false);
const myReview = ref(props.book?.my_review || null);
const reviews = ref([]);
const pagination = ref({ current_page: 1, last_page: 1, total: 0, has_more: false });

const filterRating = ref(0);
const sortBy = ref('recent');

// Estado del formulario propio
const isEditing = ref(false);
const draftRating = ref(0);
const draftComment = ref('');
const isSaving = ref(false);
const isDeleting = ref(false);
const confirmDelete = ref(false);
const formError = ref('');
const savedFlash = ref('');
let flashTimer = null;

const reviewsUrl = computed(() => props.book?.reviews_url || `/biblioteca/libros/${props.book?.id}/resenas`);

const formattedAvg = computed(() => {
    const avg = Number(summary.value.rating_avg || 0);
    return avg > 0 ? avg.toFixed(1).replace('.', ',') : '0,0';
});

const showForm = computed(() => canReview.value && (!myReview.value || isEditing.value));

function barPercentage(star) {
    const total = Number(summary.value.rating_count || 0);
    if (total <= 0) return 0;
    const count = Number(summary.value.breakdown?.[star] || 0);
    return Math.round((count / total) * 100);
}

function showSavedMessage(msg) {
    savedFlash.value = msg;
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
        savedFlash.value = '';
    }, 3000);
}

async function fetchReviews({ append = false, page = 1 } = {}) {
    if (!props.book?.id) return;
    if (append) {
        isLoadingMore.value = true;
    } else {
        isLoading.value = true;
    }
    loadError.value = '';

    try {
        const params = { page, sort: sortBy.value };
        if (filterRating.value >= 1 && filterRating.value <= 5) {
            params.rating = filterRating.value;
        }
        const { data } = await axios.get(reviewsUrl.value, { params });
        summary.value = data.summary || summary.value;
        canReview.value = Boolean(data.can_review);
        myReview.value = data.my_review || null;
        pagination.value = data.pagination || pagination.value;
        reviews.value = append ? [...reviews.value, ...(data.reviews || [])] : data.reviews || [];
    } catch (error) {
        loadError.value = error?.response?.data?.message || 'No se pudieron cargar las reseñas.';
    } finally {
        isLoading.value = false;
        isLoadingMore.value = false;
    }
}

function startEdit() {
    if (!myReview.value) return;
    draftRating.value = Number(myReview.value.rating || 0);
    draftComment.value = myReview.value.comment || '';
    formError.value = '';
    confirmDelete.value = false;
    isEditing.value = true;
}

function cancelEdit() {
    isEditing.value = false;
    formError.value = '';
    draftRating.value = 0;
    draftComment.value = '';
}

async function submitReview() {
    if (draftRating.value < 1 || draftRating.value > 5) {
        formError.value = 'Elige una calificación de 1 a 5 estrellas.';
        return;
    }

    isSaving.value = true;
    formError.value = '';

    try {
        const { data } = await axios.put(reviewsUrl.value, {
            rating: draftRating.value,
            comment: draftComment.value,
        });

        summary.value = data.summary;
        myReview.value = data.my_review;
        isEditing.value = false;
        draftRating.value = 0;
        draftComment.value = '';

        emit('review-updated', {
            bookId: props.book.id,
            summary: data.summary,
            my_review: data.my_review,
        });

        showSavedMessage(myReview.value?.edited_at ? 'Reseña actualizada' : 'Reseña publicada');
        await fetchReviews({ page: 1 });
    } catch (error) {
        const errors = error?.response?.data?.errors;
        formError.value =
            (errors && Object.values(errors).flat()[0]) ||
            error?.response?.data?.message ||
            'No se pudo guardar tu reseña.';
    } finally {
        isSaving.value = false;
    }
}

async function deleteMyReview() {
    if (!confirmDelete.value) {
        confirmDelete.value = true;
        return;
    }

    isDeleting.value = true;
    formError.value = '';

    try {
        const { data } = await axios.delete(reviewsUrl.value);
        summary.value = data.summary;
        myReview.value = null;
        isEditing.value = false;
        confirmDelete.value = false;

        emit('review-updated', {
            bookId: props.book.id,
            summary: data.summary,
            my_review: null,
        });

        showSavedMessage('Reseña eliminada');
        await fetchReviews({ page: 1 });
    } catch (error) {
        formError.value = error?.response?.data?.message || 'No se pudo eliminar tu reseña.';
    } finally {
        isDeleting.value = false;
    }
}

function toggleStarFilter(star) {
    filterRating.value = filterRating.value === star ? 0 : star;
    fetchReviews({ page: 1 });
}

watch(
    () => props.book?.id,
    () => {
        filterRating.value = 0;
        sortBy.value = 'recent';
        isEditing.value = false;
        confirmDelete.value = false;
        formError.value = '';
        draftRating.value = 0;
        draftComment.value = '';
        fetchReviews({ page: 1 });
    },
    { immediate: true }
);
</script>

<template>
    <div class="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
        <!-- Resumen de calificaciones + barras por estrella -->
        <section class="rounded-xl border border-border bg-background/70 p-4 space-y-3.5">
            <div class="flex items-center gap-4">
                <div class="text-center shrink-0 pr-3 border-r border-border">
                    <p class="font-serif text-3xl font-semibold text-foreground tabular-nums leading-none">
                        {{ formattedAvg }}
                    </p>
                    <div class="mt-1.5">
                        <StarRating :model-value="summary.rating_avg" readonly size="sm" />
                    </div>
                    <p class="mt-1 text-[11px] text-muted tabular-nums">
                        {{ summary.rating_count }} {{ summary.rating_count === 1 ? 'reseña' : 'reseñas' }}
                    </p>
                </div>

                <div class="flex-1 space-y-1.5">
                    <button
                        v-for="star in [5, 4, 3, 2, 1]"
                        :key="star"
                        type="button"
                        class="w-full flex items-center gap-2 text-[11px] rounded-md px-1 py-0.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        :class="filterRating === star ? 'bg-primary/10 text-primary font-semibold' : 'text-muted hover:text-foreground'"
                        @click="toggleStarFilter(star)"
                    >
                        <span class="w-5 text-right font-mono tabular-nums shrink-0">{{ star }}★</span>
                        <span class="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
                            <span
                                class="block h-full rounded-full bg-gold transition-all duration-300"
                                :style="{ width: `${barPercentage(star)}%` }"
                            />
                        </span>
                        <span class="w-6 text-right font-mono tabular-nums shrink-0">
                            {{ summary.breakdown?.[star] || 0 }}
                        </span>
                    </button>
                </div>
            </div>

            <div v-if="filterRating > 0" class="flex items-center justify-between text-[11px] pt-1 border-t border-border/70">
                <span class="text-muted">Filtrando por {{ filterRating }} {{ filterRating === 1 ? 'estrella' : 'estrellas' }}</span>
                <button
                    type="button"
                    class="font-semibold text-primary hover:underline"
                    @click="toggleStarFilter(filterRating)"
                >
                    Ver todas
                </button>
            </div>
        </section>

        <!-- Aviso breve de guardado -->
        <div
            v-if="savedFlash"
            class="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-2"
        >
            <Check class="h-3.5 w-3.5 shrink-0" />
            <span>{{ savedFlash }}</span>
        </div>

        <!-- Tu reseña -->
        <section class="rounded-xl border border-border bg-background/60 p-4 space-y-3">
            <div v-if="!canReview" class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="space-y-0.5">
                    <p class="text-xs font-semibold text-foreground">
                        Abre el libro para poder calificarlo
                    </p>
                    <p class="text-[11px] text-muted">
                        Incluso con la muestra gratuita ya puedes dejar tu opinión.
                    </p>
                </div>
                <button
                    type="button"
                    class="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold px-3 py-2 transition shrink-0"
                    @click="emit('open-reader', { book, edition, page: 1 })"
                >
                    <BookOpen class="h-3.5 w-3.5" />
                    <span>Empezar a leer</span>
                </button>
            </div>

            <!-- Ya tiene reseña publicada y no está editando -->
            <div v-else-if="myReview && !showForm" class="space-y-2.5">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <p class="text-[11px] font-semibold uppercase tracking-wider text-primary">
                            Tu reseña
                        </p>
                        <div class="mt-1 flex items-center gap-2">
                            <StarRating :model-value="myReview.rating" readonly size="sm" />
                            <span v-if="myReview.edited_at" class="text-[10.5px] text-muted">(editada)</span>
                        </div>
                    </div>

                    <div class="flex items-center gap-1">
                        <button
                            type="button"
                            class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-muted hover:text-foreground hover:bg-surface transition-colors"
                            @click="startEdit"
                        >
                            <Pencil class="h-3 w-3" />
                            <span>Editar</span>
                        </button>
                        <button
                            type="button"
                            :disabled="isDeleting"
                            class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors"
                            :class="confirmDelete ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400' : 'text-muted hover:text-rose-600 hover:bg-surface'"
                            @click="deleteMyReview"
                        >
                            <Trash2 class="h-3 w-3" />
                            <span>{{ confirmDelete ? 'Confirmar' : 'Eliminar' }}</span>
                        </button>
                    </div>
                </div>

                <p v-if="myReview.comment" class="text-xs text-foreground leading-relaxed whitespace-pre-line">
                    {{ myReview.comment }}
                </p>
                <p v-else class="text-[11px] italic text-muted">
                    Solo calificación con estrellas (sin comentario).
                </p>
            </div>

            <!-- Formulario para crear o editar reseña -->
            <form v-else class="space-y-3" @submit.prevent="submitReview">
                <div class="flex items-center justify-between gap-2">
                    <p class="text-xs font-semibold text-foreground">
                        {{ isEditing ? 'Editar tu reseña' : '¿Qué te pareció este libro?' }}
                    </p>
                    <button
                        v-if="isEditing"
                        type="button"
                        class="text-[11px] font-medium text-muted hover:text-foreground"
                        @click="cancelEdit"
                    >
                        Cancelar
                    </button>
                </div>

                <StarRating v-model="draftRating" label="Elige tu calificación de 1 a 5 estrellas" />

                <div class="space-y-1">
                    <textarea
                        v-model="draftComment"
                        rows="3"
                        maxlength="1500"
                        placeholder="Comparte tu experiencia con este libro (opcional)..."
                        aria-label="Comentario sobre el libro"
                        class="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none resize-y"
                    />
                    <div class="flex items-center justify-between text-[10.5px] text-muted">
                        <span v-if="formError" class="text-rose-600 dark:text-rose-400 font-medium">{{ formError }}</span>
                        <span v-else />
                        <span class="tabular-nums">{{ draftComment.length }} / 1.500</span>
                    </div>
                </div>

                <div class="flex justify-end">
                    <button
                        type="submit"
                        :disabled="isSaving || draftRating < 1"
                        class="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-primary-foreground text-xs font-semibold px-4 py-2 transition"
                    >
                        <Loader2 v-if="isSaving" class="h-3.5 w-3.5 animate-spin" />
                        <span>{{ isEditing ? 'Guardar cambios' : 'Publicar reseña' }}</span>
                    </button>
                </div>
            </form>
        </section>

        <!-- Barra de ordenamiento -->
        <div class="flex items-center justify-between gap-2">
            <h4 class="text-xs font-semibold text-foreground">
                Opiniones de estudiantes
            </h4>
            <select
                v-model="sortBy"
                aria-label="Ordenar reseñas"
                class="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground focus:border-primary focus:outline-none"
                @change="fetchReviews({ page: 1 })"
            >
                <option value="recent">Más recientes</option>
                <option value="highest">Mejor valoradas</option>
                <option value="replied">Con respuesta</option>
            </select>
        </div>

        <!-- Estado de carga -->
        <div v-if="isLoading" class="space-y-3">
            <div v-for="n in 3" :key="n" class="rounded-xl border border-border p-3.5 space-y-2 animate-pulse">
                <div class="flex items-center gap-2.5">
                    <div class="h-8 w-8 rounded-full bg-border" />
                    <div class="h-3 w-32 rounded bg-border" />
                </div>
                <div class="h-3 w-full rounded bg-border" />
                <div class="h-3 w-2/3 rounded bg-border" />
            </div>
        </div>

        <!-- Error de carga -->
        <div
            v-else-if="loadError"
            class="rounded-xl border border-rose-500/25 bg-rose-500/10 p-4 text-center space-y-2"
        >
            <AlertCircle class="h-5 w-5 text-rose-500 mx-auto" />
            <p class="text-xs text-rose-700 dark:text-rose-300">{{ loadError }}</p>
            <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/40"
                @click="fetchReviews({ page: 1 })"
            >
                <RefreshCw class="h-3 w-3" />
                <span>Reintentar</span>
            </button>
        </div>

        <!-- Lista vacía -->
        <div
            v-else-if="reviews.length === 0"
            class="py-8 text-center space-y-2"
        >
            <div class="h-10 w-10 rounded-2xl bg-background border border-border flex items-center justify-center text-muted mx-auto">
                <MessageSquare class="h-5 w-5" />
            </div>
            <p class="text-xs font-semibold text-foreground">
                {{ filterRating > 0 ? 'No hay reseñas con esa calificación' : 'Aún no hay reseñas' }}
            </p>
            <p class="text-[11px] text-muted">
                {{ filterRating > 0 ? 'Prueba quitando el filtro de estrellas.' : 'Cuando los estudiantes opinen sobre este libro aparecerán aquí.' }}
            </p>
        </div>

        <!-- Listado de reseñas -->
        <div v-else class="space-y-3">
            <article
                v-for="item in reviews"
                :key="item.id"
                class="rounded-xl border border-border bg-background/50 p-3.5 space-y-2.5"
            >
                <div class="flex items-start justify-between gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-[11px] font-bold">
                            {{ item.author_initials }}
                        </span>
                        <div class="min-w-0">
                            <div class="flex items-center gap-1.5">
                                <p class="text-xs font-semibold text-foreground truncate">
                                    {{ item.author_name }}
                                </p>
                                <span
                                    v-if="item.is_mine"
                                    class="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary"
                                >
                                    Tú
                                </span>
                            </div>
                            <div class="flex items-center gap-2 mt-0.5">
                                <StarRating :model-value="item.rating" readonly size="xs" />
                                <span class="text-[10.5px] text-muted">
                                    {{ item.created_at_human }}
                                    <template v-if="item.edited_at"> · editada</template>
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <p v-if="item.comment" class="text-xs text-foreground/90 leading-relaxed whitespace-pre-line">
                    {{ item.comment }}
                </p>

                <!-- Respuesta oficial del administrador/autor -->
                <div
                    v-if="item.admin_reply"
                    class="ml-3 pl-3 border-l border-primary/40 space-y-1 pt-0.5"
                >
                    <div class="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                        <span class="font-semibold text-primary">Respuesta del autor</span>
                        <span class="text-muted">· {{ item.replied_at_human }}</span>
                        <span
                            v-if="item.replied_before_edit"
                            class="text-amber-600 dark:text-amber-400"
                        >
                            · respondida antes de la edición
                        </span>
                    </div>
                    <p class="text-xs text-foreground/85 leading-relaxed whitespace-pre-line">
                        {{ item.admin_reply }}
                    </p>
                </div>
            </article>

            <div v-if="pagination.has_more" class="pt-1 flex justify-center">
                <button
                    type="button"
                    :disabled="isLoadingMore"
                    class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:border-primary/40 transition"
                    @click="fetchReviews({ append: true, page: pagination.current_page + 1 })"
                >
                    <Loader2 v-if="isLoadingMore" class="h-3.5 w-3.5 animate-spin" />
                    <span>Ver más reseñas</span>
                </button>
            </div>
        </div>
    </div>
</template>
