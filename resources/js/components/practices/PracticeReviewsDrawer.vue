<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="modelValue && practice"
        class="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
        :aria-label="`Reseñas de ${practice.title}`"
        @click.self="close"
      >
        <div
          class="relative flex h-full w-full max-w-xl flex-col bg-surface text-foreground shadow-2xl border-l border-border"
        >
          <!-- Header -->
          <div class="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span
                  v-if="practice.code"
                  class="inline-flex items-center rounded bg-background px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted border border-border"
                >
                  {{ practice.code }}
                </span>
                <span class="text-xs font-medium text-muted">Reseñas y calificación</span>
              </div>
              <h2 class="mt-1 font-serif text-lg font-bold leading-snug text-foreground line-clamp-2">
                {{ practice.title }}
              </h2>
            </div>
            <button
              type="button"
              class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground transition-colors"
              aria-label="Cerrar panel de reseñas"
              @click="close"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Body -->
          <div class="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            <!-- Summary + Breakdown -->
            <div class="rounded-xl border border-border bg-background/70 p-4">
              <div class="flex flex-col sm:flex-row sm:items-center gap-5">
                <div class="flex flex-col items-start sm:items-center sm:min-w-[120px]">
                  <span class="font-mono text-3xl font-bold tabular-nums text-foreground">
                    {{ Number(summary.rating_avg || 0).toFixed(1) }}
                  </span>
                  <StarRating
                    :model-value="Math.round(Number(summary.rating_avg || 0))"
                    readonly
                    size="sm"
                    label="Calificación promedio"
                  />
                  <span class="mt-1 text-xs text-muted tabular-nums">
                    {{ summary.rating_count || 0 }}
                    {{ Number(summary.rating_count || 0) === 1 ? 'reseña' : 'reseñas' }}
                  </span>
                </div>

                <div class="flex-1 space-y-1.5">
                  <button
                    v-for="star in [5, 4, 3, 2, 1]"
                    :key="star"
                    type="button"
                    class="flex w-full items-center gap-2 rounded px-1.5 py-0.5 text-xs transition-colors"
                    :class="
                      selectedRating === star
                        ? 'bg-primary/10 text-primary font-semibold'
                        : 'text-muted hover:bg-surface'
                    "
                    @click="toggleRatingFilter(star)"
                  >
                    <span class="w-7 text-left font-mono tabular-nums">{{ star }}★</span>
                    <div class="h-2 flex-1 overflow-hidden rounded-full bg-border/60">
                      <div
                        class="h-full rounded-full bg-gold transition-all"
                        :style="{ width: `${breakdownPercent(star)}%` }"
                      />
                    </div>
                    <span class="w-8 text-right font-mono tabular-nums">
                      {{ summary.rating_breakdown?.[star] || 0 }}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <!-- My Review Form -->
            <div class="rounded-xl border border-border bg-surface p-4 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-semibold text-foreground">
                  {{ myReview ? 'Tu reseña' : 'Califica esta práctica' }}
                </h3>
                <button
                  v-if="myReview"
                  type="button"
                  :disabled="submitting"
                  class="text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
                  @click="deleteMyReview"
                >
                  Eliminar reseña
                </button>
              </div>

              <div class="flex items-center gap-3">
                <StarRating
                  v-model="form.rating"
                  size="lg"
                  label="Tu calificación"
                />
                <span class="text-xs font-medium text-muted tabular-nums">
                  {{ form.rating > 0 ? `${form.rating} de 5 estrellas` : 'Selecciona una calificación' }}
                </span>
              </div>

              <div>
                <label class="sr-only" for="practice-review-comment">Comentario opcional</label>
                <textarea
                  id="practice-review-comment"
                  v-model="form.comment"
                  rows="3"
                  maxlength="2000"
                  placeholder="Comparte qué te pareció la práctica o su resolución (opcional)..."
                  class="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <div class="mt-1 flex items-center justify-between text-[11px] text-muted tabular-nums">
                  <span>{{ form.comment.length }}/2000</span>
                  <button
                    type="button"
                    :disabled="submitting || form.rating < 1"
                    class="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-50 transition-colors"
                    @click="submitReview"
                  >
                    {{ submitting ? 'Guardando...' : myReview ? 'Actualizar reseña' : 'Publicar reseña' }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Filter & Sort Bar -->
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div class="flex items-center gap-2 text-xs text-muted">
                <span>Mostrando {{ reviews.length }}</span>
                <button
                  v-if="selectedRating > 0"
                  type="button"
                  class="rounded bg-primary/10 px-2 py-0.5 font-medium text-primary hover:bg-primary/20"
                  @click="toggleRatingFilter(selectedRating)"
                >
                  Filtro: {{ selectedRating }}★ ×
                </button>
              </div>
              <select
                v-model="sort"
                aria-label="Ordenar reseñas"
                class="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:border-primary focus:outline-none"
                @change="loadReviews(1)"
              >
                <option value="recent">Más recientes</option>
                <option value="highest">Mejor calificadas</option>
                <option value="replied">Con respuesta oficial</option>
              </select>
            </div>

            <!-- Reviews List -->
            <div v-if="loading" class="py-10 text-center text-sm text-muted">
              Cargando reseñas...
            </div>
            <div
              v-else-if="reviews.length === 0"
              class="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted"
            >
              Aún no hay reseñas para mostrar con este filtro.
            </div>
            <div v-else class="space-y-4">
              <article
                v-for="review in reviews"
                :key="review.id"
                class="rounded-xl border border-border bg-background/50 p-4 space-y-2.5"
              >
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="text-sm font-semibold text-foreground">{{ review.user_name }}</span>
                      <span
                        v-if="review.is_mine"
                        class="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary"
                      >
                        Tú
                      </span>
                    </div>
                    <span class="text-[11px] text-muted">{{ formatDate(review.created_at) }}</span>
                  </div>
                  <StarRating
                    :model-value="review.rating"
                    readonly
                    size="xs"
                    :label="`${review.rating} estrellas`"
                  />
                </div>

                <p v-if="review.comment" class="text-sm leading-relaxed text-foreground whitespace-pre-line">
                  {{ review.comment }}
                </p>

                <!-- Admin Reply -->
                <div
                  v-if="review.admin_reply"
                  class="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-1"
                >
                  <div class="flex items-center justify-between gap-2 text-[11px] font-semibold text-primary">
                    <span>Respuesta oficial · {{ review.admin_replier_name || 'Docente' }}</span>
                    <span v-if="review.admin_replied_at" class="font-normal text-muted">
                      {{ formatDate(review.admin_replied_at) }}
                    </span>
                  </div>
                  <p class="text-xs leading-relaxed text-foreground whitespace-pre-line">
                    {{ review.admin_reply }}
                  </p>
                </div>
              </article>

              <div v-if="pagination.current_page < pagination.last_page" class="pt-2 text-center">
                <button
                  type="button"
                  :disabled="loadingMore"
                  class="rounded-lg border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground hover:bg-background disabled:opacity-50"
                  @click="loadMore"
                >
                  {{ loadingMore ? 'Cargando...' : 'Cargar más reseñas' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, watch } from 'vue';
import axios from 'axios';
import StarRating from '../books/StarRating.vue';

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  practice: { type: Object, default: null },
});

const emit = defineEmits(['update:modelValue', 'updated', 'toast']);

const loading = ref(false);
const loadingMore = ref(false);
const submitting = ref(false);
const sort = ref('recent');
const selectedRating = ref(0);
const reviews = ref([]);
const pagination = ref({ current_page: 1, last_page: 1, total: 0 });
const summary = ref({ rating_avg: 0, rating_count: 0, rating_breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } });
const myReview = ref(null);
const form = ref({ rating: 0, comment: '' });

watch(
  () => [props.modelValue, props.practice?.id],
  ([open]) => {
    if (open && props.practice) {
      selectedRating.value = 0;
      sort.value = 'recent';
      summary.value = {
        rating_avg: props.practice.rating_avg || 0,
        rating_count: props.practice.rating_count || 0,
        rating_breakdown: props.practice.rating_breakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      };
      myReview.value = props.practice.my_review || null;
      form.value = {
        rating: myReview.value?.rating || 0,
        comment: myReview.value?.comment || '',
      };
      loadReviews(1);
    }
  },
  { immediate: true }
);

function close() {
  emit('update:modelValue', false);
}

function toggleRatingFilter(star) {
  selectedRating.value = selectedRating.value === star ? 0 : star;
  loadReviews(1);
}

function breakdownPercent(star) {
  const total = Number(summary.value.rating_count || 0);
  if (!total) return 0;
  const count = Number(summary.value.rating_breakdown?.[star] || 0);
  return Math.round((count / total) * 100);
}

async function loadReviews(page = 1) {
  if (!props.practice?.reviews_url) return;
  if (page === 1) {
    loading.value = true;
  } else {
    loadingMore.value = true;
  }
  try {
    const { data } = await axios.get(props.practice.reviews_url, {
      params: {
        page,
        sort: sort.value,
        rating: selectedRating.value,
      },
    });
    summary.value = data.summary || summary.value;
    myReview.value = data.my_review || null;
    if (page === 1) {
      reviews.value = data.reviews || [];
      form.value = {
        rating: myReview.value?.rating || 0,
        comment: myReview.value?.comment || '',
      };
    } else {
      reviews.value = [...reviews.value, ...(data.reviews || [])];
    }
    pagination.value = data.pagination || { current_page: page, last_page: page, total: reviews.value.length };
  } catch {
    emit('toast', { type: 'error', title: 'Error', message: 'No se pudieron cargar las reseñas.' });
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
}

function loadMore() {
  if (pagination.value.current_page < pagination.value.last_page) {
    loadReviews(pagination.value.current_page + 1);
  }
}

async function submitReview() {
  if (!props.practice?.reviews_url || form.value.rating < 1) return;
  submitting.value = true;
  try {
    const { data } = await axios.put(props.practice.reviews_url, {
      rating: form.value.rating,
      comment: form.value.comment.trim() || null,
    });
    summary.value = data.summary;
    myReview.value = data.my_review;
    emit('updated', {
      practiceId: props.practice.id,
      summary: data.summary,
      my_review: data.my_review,
    });
    emit('toast', { type: 'success', title: 'Guardado', message: data.message || 'Reseña guardada.' });
    await loadReviews(1);
  } catch (err) {
    const message = err.response?.data?.message || 'No se pudo guardar tu reseña.';
    emit('toast', { type: 'error', title: 'Error', message });
  } finally {
    submitting.value = false;
  }
}

async function deleteMyReview() {
  if (!props.practice?.reviews_url) return;
  submitting.value = true;
  try {
    const { data } = await axios.delete(props.practice.reviews_url);
    summary.value = data.summary;
    myReview.value = null;
    form.value = { rating: 0, comment: '' };
    emit('updated', {
      practiceId: props.practice.id,
      summary: data.summary,
      my_review: null,
    });
    emit('toast', { type: 'success', title: 'Eliminada', message: data.message || 'Reseña eliminada.' });
    await loadReviews(1);
  } catch {
    emit('toast', { type: 'error', title: 'Error', message: 'No se pudo eliminar tu reseña.' });
  } finally {
    submitting.value = false;
  }
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('es-BO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
</script>
