<script setup>
import { computed, ref, watch } from 'vue';
import axios from 'axios';
import {
    AlertCircle,
    Check,
    Eye,
    EyeOff,
    Loader2,
    MessageSquare,
    Pencil,
    RefreshCw,
    Reply,
    Trash2,
} from 'lucide-vue-next';
import StarRating from './StarRating.vue';

const props = defineProps({
    book: {
        type: Object,
        required: true,
    },
});

const emit = defineEmits(['pending-count-changed', 'notify']);

const isLoading = ref(false);
const isLoadingMore = ref(false);
const loadError = ref('');

const summary = ref({
    rating_avg: 0,
    rating_count: 0,
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
});
const counts = ref({ all: 0, pending: 0, replied: 0, hidden: 0 });
const reviews = ref([]);
const pagination = ref({ current_page: 1, last_page: 1, total: 0, has_more: false });

const statusFilter = ref('all'); // 'all' | 'pending' | 'replied' | 'hidden'
const ratingFilter = ref(0);

// Estado por tarjeta
const replyingId = ref(null);
const replyDraft = ref('');
const isSavingReply = ref(false);
const replyError = ref('');
const confirmRemoveReplyId = ref(null);
const confirmHideId = ref(null);
const busyReviewId = ref(null);

const indexUrl = computed(() => props.book?.reviews_index_url || `/admin/libros/${props.book?.id}/resenas`);
const formattedAvg = computed(() => {
    const avg = Number(summary.value.rating_avg || 0);
    return avg > 0 ? avg.toFixed(1).replace('.', ',') : '0,0';
});

function barPercentage(star) {
    const total = Number(summary.value.rating_count || 0);
    if (total <= 0) return 0;
    return Math.round((Number(summary.value.breakdown?.[star] || 0) / total) * 100);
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
        const params = { status: statusFilter.value, page };
        if (ratingFilter.value >= 1 && ratingFilter.value <= 5) {
            params.rating = ratingFilter.value;
        }
        const { data } = await axios.get(indexUrl.value, { params });
        summary.value = data.summary || summary.value;
        counts.value = data.counts || counts.value;
        pagination.value = data.pagination || pagination.value;
        reviews.value = append ? [...reviews.value, ...(data.reviews || [])] : data.reviews || [];

        emit('pending-count-changed', {
            bookId: props.book.id,
            pending_reviews_count: Number(counts.value.pending || 0),
        });
    } catch (error) {
        loadError.value = error?.response?.data?.message || 'No se pudieron cargar las reseñas.';
    } finally {
        isLoading.value = false;
        isLoadingMore.value = false;
    }
}

function openReplyBox(review) {
    replyingId.value = review.id;
    replyDraft.value = review.admin_reply || '';
    replyError.value = '';
    confirmRemoveReplyId.value = null;
}

function cancelReplyBox() {
    replyingId.value = null;
    replyDraft.value = '';
    replyError.value = '';
}

async function submitReply(review) {
    const text = replyDraft.value.trim();
    if (!text) {
        replyError.value = 'Escribe una respuesta antes de publicar.';
        return;
    }

    isSavingReply.value = true;
    replyError.value = '';

    try {
        const { data } = await axios.put(`/admin/resenas/${review.id}/respuesta`, {
            reply: text,
        });
        syncUpdatedReview(data.review);
        emit('pending-count-changed', {
            bookId: props.book.id,
            pending_reviews_count: data.pending_reviews_count,
        });
        emit('notify', 'success', 'Respuesta publicada', data.message);
        cancelReplyBox();
        await fetchReviews({ page: 1 });
    } catch (error) {
        replyError.value = error?.response?.data?.message || 'No se pudo guardar la respuesta.';
    } finally {
        isSavingReply.value = false;
    }
}

async function removeReply(review) {
    if (confirmRemoveReplyId.value !== review.id) {
        confirmRemoveReplyId.value = review.id;
        return;
    }

    busyReviewId.value = review.id;
    try {
        const { data } = await axios.delete(`/admin/resenas/${review.id}/respuesta`);
        syncUpdatedReview(data.review);
        confirmRemoveReplyId.value = null;
        emit('pending-count-changed', {
            bookId: props.book.id,
            pending_reviews_count: data.pending_reviews_count,
        });
        emit('notify', 'success', 'Respuesta quitada', data.message);
        await fetchReviews({ page: 1 });
    } catch (error) {
        emit('notify', 'error', 'Error', error?.response?.data?.message || 'No se pudo quitar la respuesta.');
    } finally {
        busyReviewId.value = null;
    }
}

async function toggleVisibility(review) {
    if (!review.is_hidden && confirmHideId.value !== review.id) {
        confirmHideId.value = review.id;
        return;
    }

    busyReviewId.value = review.id;
    try {
        const { data } = await axios.patch(`/admin/resenas/${review.id}/visibilidad`, {
            hidden: !review.is_hidden,
        });
        syncUpdatedReview(data.review);
        if (data.summary) summary.value = data.summary;
        confirmHideId.value = null;
        emit('pending-count-changed', {
            bookId: props.book.id,
            pending_reviews_count: data.pending_reviews_count,
        });
        emit('notify', 'success', review.is_hidden ? 'Reseña visible' : 'Reseña ocultada', data.message);
        await fetchReviews({ page: 1 });
    } catch (error) {
        emit('notify', 'error', 'Error', error?.response?.data?.message || 'No se pudo cambiar la visibilidad.');
    } finally {
        busyReviewId.value = null;
    }
}

function syncUpdatedReview(updated) {
    if (!updated) return;
    const idx = reviews.value.findIndex((r) => Number(r.id) === Number(updated.id));
    if (idx !== -1) {
        reviews.value[idx] = updated;
    }
}

function setStatusFilter(status) {
    statusFilter.value = status;
    fetchReviews({ page: 1 });
}

function toggleRatingFilter(star) {
    ratingFilter.value = ratingFilter.value === star ? 0 : star;
    fetchReviews({ page: 1 });
}

watch(
    () => props.book?.id,
    () => {
        statusFilter.value = 'all';
        ratingFilter.value = 0;
        replyingId.value = null;
        confirmRemoveReplyId.value = null;
        confirmHideId.value = null;
        fetchReviews({ page: 1 });
    },
    { immediate: true }
);
</script>

<template>
    <div class="space-y-4 sm:space-y-5">
        <!-- Resumen + barras -->
        <div class="bg-surface border border-border rounded-brand p-4 sm:p-5">
            <div class="flex flex-col sm:flex-row sm:items-center gap-5">
                <div class="flex items-center gap-4 sm:pr-6 sm:border-r border-border shrink-0">
                    <div class="text-center">
                        <p class="font-serif text-4xl font-semibold text-foreground tabular-nums leading-none">
                            {{ formattedAvg }}
                        </p>
                        <div class="mt-2">
                            <StarRating :model-value="summary.rating_avg" readonly size="sm" />
                        </div>
                        <p class="mt-1 text-xs text-muted tabular-nums">
                            {{ summary.rating_count }} {{ summary.rating_count === 1 ? 'reseña visible' : 'reseñas visibles' }}
                        </p>
                    </div>
                </div>

                <div class="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
                    <button
                        v-for="star in [5, 4, 3, 2, 1]"
                        :key="star"
                        type="button"
                        class="flex items-center gap-2 text-xs rounded-md px-1.5 py-0.5 transition-colors"
                        :class="ratingFilter === star ? 'bg-primary/10 text-primary font-semibold' : 'text-muted hover:text-foreground'"
                        @click="toggleRatingFilter(star)"
                    >
                        <span class="w-5 text-right font-mono tabular-nums shrink-0">{{ star }}★</span>
                        <span class="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
                            <span
                                class="block h-full rounded-full bg-gold transition-all duration-300"
                                :style="{ width: `${barPercentage(star)}%` }"
                            />
                        </span>
                        <span class="w-7 text-right font-mono tabular-nums shrink-0">
                            {{ summary.breakdown?.[star] || 0 }}
                        </span>
                    </button>
                </div>
            </div>
        </div>

        <!-- Filtros por estado -->
        <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
                <button
                    v-for="chip in [
                        { id: 'all', label: 'Todas', count: counts.all },
                        { id: 'pending', label: 'Sin responder', count: counts.pending },
                        { id: 'replied', label: 'Respondidas', count: counts.replied },
                        { id: 'hidden', label: 'Ocultas', count: counts.hidden },
                    ]"
                    :key="chip.id"
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors"
                    :class="
                        statusFilter === chip.id
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-surface border-border text-muted hover:text-foreground'
                    "
                    @click="setStatusFilter(chip.id)"
                >
                    <span>{{ chip.label }}</span>
                    <span class="font-mono text-[11px] tabular-nums opacity-85">{{ chip.count }}</span>
                </button>
            </div>

            <button
                v-if="ratingFilter > 0"
                type="button"
                class="text-xs font-semibold text-primary hover:underline"
                @click="toggleRatingFilter(ratingFilter)"
            >
                Quitar filtro {{ ratingFilter }}★
            </button>
        </div>

        <!-- Carga -->
        <div v-if="isLoading" class="space-y-3">
            <div v-for="n in 3" :key="n" class="bg-surface border border-border rounded-brand p-4 space-y-2 animate-pulse">
                <div class="h-4 w-48 rounded bg-border" />
                <div class="h-3 w-full rounded bg-border" />
            </div>
        </div>

        <!-- Error -->
        <div v-else-if="loadError" class="bg-surface border border-rose-500/30 rounded-brand p-6 text-center space-y-2">
            <AlertCircle class="h-6 w-6 text-rose-500 mx-auto" />
            <p class="text-sm text-rose-600 dark:text-rose-400">{{ loadError }}</p>
            <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-brand border border-border bg-background px-3.5 py-2 text-xs font-semibold"
                @click="fetchReviews({ page: 1 })"
            >
                <RefreshCw class="h-3.5 w-3.5" />
                <span>Reintentar</span>
            </button>
        </div>

        <!-- Vacío -->
        <div v-else-if="reviews.length === 0" class="bg-surface border border-border rounded-brand p-10 text-center space-y-2">
            <MessageSquare class="h-7 w-7 text-muted mx-auto" />
            <p class="text-sm font-semibold text-foreground">No hay reseñas en esta vista</p>
            <p class="text-xs text-muted">Cuando los estudiantes califiquen este libro aparecerán aquí.</p>
        </div>

        <!-- Listado -->
        <div v-else class="space-y-3">
            <article
                v-for="review in reviews"
                :key="review.id"
                class="bg-surface border rounded-brand p-4 sm:p-5 space-y-3"
                :class="review.is_hidden ? 'border-amber-500/35 opacity-80' : 'border-border'"
            >
                <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div class="flex items-start gap-3 min-w-0">
                        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                            {{ review.author_initials }}
                        </span>
                        <div class="min-w-0">
                            <div class="flex flex-wrap items-center gap-2">
                                <p class="text-sm font-semibold text-foreground truncate">{{ review.user_name }}</p>
                                <span v-if="review.user_email" class="text-xs text-muted truncate">{{ review.user_email }}</span>
                                <span
                                    v-if="review.is_hidden"
                                    class="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-400"
                                >
                                    Oculta
                                </span>
                            </div>
                            <div class="flex flex-wrap items-center gap-2 mt-1">
                                <StarRating :model-value="review.rating" readonly size="sm" />
                                <span class="text-xs text-muted">
                                    {{ review.created_at_human }}
                                    <template v-if="review.edited_at"> · editada</template>
                                </span>
                            </div>
                        </div>
                    </div>

                    <div class="flex items-center gap-2 shrink-0">
                        <button
                            v-if="!review.admin_reply && replyingId !== review.id"
                            type="button"
                            class="inline-flex items-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-3 py-1.5 text-xs font-semibold transition-colors"
                            @click="openReplyBox(review)"
                        >
                            <Reply class="h-3.5 w-3.5" />
                            <span>Responder</span>
                        </button>

                        <button
                            type="button"
                            :disabled="busyReviewId === review.id"
                            class="inline-flex items-center gap-1.5 rounded-brand border px-3 py-1.5 text-xs font-medium transition-colors"
                            :class="
                                confirmHideId === review.id
                                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'border-border bg-background text-muted hover:text-foreground'
                            "
                            @click="toggleVisibility(review)"
                        >
                            <Eye v-if="review.is_hidden" class="h-3.5 w-3.5" />
                            <EyeOff v-else class="h-3.5 w-3.5" />
                            <span>
                                {{
                                    review.is_hidden
                                        ? 'Mostrar'
                                        : confirmHideId === review.id
                                          ? 'Confirmar ocultar'
                                          : 'Ocultar'
                                }}
                            </span>
                        </button>
                    </div>
                </div>

                <p v-if="review.comment" class="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
                    {{ review.comment }}
                </p>
                <p v-else class="text-xs italic text-muted">
                    Calificación sin comentario escrito.
                </p>

                <!-- Respuesta publicada -->
                <div
                    v-if="review.admin_reply && replyingId !== review.id"
                    class="ml-3 pl-3.5 border-l border-primary/40 space-y-1.5"
                >
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-1.5 text-xs">
                            <span class="font-semibold text-primary">Tu respuesta</span>
                            <span class="text-muted">· {{ review.replied_at_human }}</span>
                            <span
                                v-if="review.replied_before_edit"
                                class="text-amber-600 dark:text-amber-400"
                            >
                                · respondida antes de la edición
                            </span>
                        </div>
                        <div class="flex items-center gap-1">
                            <button
                                type="button"
                                class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:text-foreground hover:bg-background"
                                @click="openReplyBox(review)"
                            >
                                <Pencil class="h-3 w-3" />
                                <span>Editar</span>
                            </button>
                            <button
                                type="button"
                                :disabled="busyReviewId === review.id"
                                class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors"
                                :class="
                                    confirmRemoveReplyId === review.id
                                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                        : 'text-muted hover:text-rose-600 hover:bg-background'
                                "
                                @click="removeReply(review)"
                            >
                                <Trash2 class="h-3 w-3" />
                                <span>{{ confirmRemoveReplyId === review.id ? 'Confirmar' : 'Quitar' }}</span>
                            </button>
                        </div>
                    </div>
                    <p class="text-sm text-foreground/85 leading-relaxed whitespace-pre-line">
                        {{ review.admin_reply }}
                    </p>
                </div>

                <!-- Caja inline para responder o editar respuesta -->
                <form
                    v-if="replyingId === review.id"
                    class="ml-3 pl-3.5 border-l border-primary/40 space-y-2.5 pt-1"
                    @submit.prevent="submitReply(review)"
                >
                    <textarea
                        v-model="replyDraft"
                        rows="3"
                        maxlength="1500"
                        placeholder="Escribe una respuesta oficial para el estudiante..."
                        aria-label="Respuesta del administrador"
                        class="w-full rounded-brand border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                    />
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span v-if="replyError" class="text-xs text-rose-600 dark:text-rose-400">{{ replyError }}</span>
                        <span v-else class="text-xs text-muted tabular-nums">{{ replyDraft.length }} / 1.500</span>

                        <div class="flex items-center gap-2">
                            <button
                                type="button"
                                class="rounded-brand border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
                                @click="cancelReplyBox"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                :disabled="isSavingReply"
                                class="inline-flex items-center gap-1.5 rounded-brand bg-primary hover:bg-primary-hover text-primary-foreground px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50"
                            >
                                <Loader2 v-if="isSavingReply" class="h-3.5 w-3.5 animate-spin" />
                                <Check v-else class="h-3.5 w-3.5" />
                                <span>Publicar respuesta</span>
                            </button>
                        </div>
                    </div>
                </form>
            </article>

            <div v-if="pagination.has_more" class="pt-2 flex justify-center">
                <button
                    type="button"
                    :disabled="isLoadingMore"
                    class="inline-flex items-center gap-1.5 rounded-brand border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground hover:border-primary/40"
                    @click="fetchReviews({ append: true, page: pagination.current_page + 1 })"
                >
                    <Loader2 v-if="isLoadingMore" class="h-3.5 w-3.5 animate-spin" />
                    <span>Ver más reseñas</span>
                </button>
            </div>
        </div>
    </div>
</template>
