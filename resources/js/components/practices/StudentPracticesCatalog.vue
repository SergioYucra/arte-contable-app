<template>
  <div class="space-y-6">
    <!-- Toolbar: Search + Filter Tabs -->
    <div class="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="relative flex-1 max-w-md">
        <svg
          class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
        </svg>
        <input
          ref="searchInput"
          v-model="search"
          type="search"
          placeholder="Buscar por código, título o tema..."
          aria-label="Buscar prácticas"
          class="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-14 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <kbd
          class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted"
        >
          ⌘K
        </kbd>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="tab in filterTabs"
          :key="tab.key"
          type="button"
          class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
          :class="
            activeFilter === tab.key
              ? 'bg-primary text-white'
              : 'bg-background text-muted hover:text-foreground border border-border'
          "
          @click="activeFilter = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-if="filteredPractices.length === 0"
      class="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center"
    >
      <p class="font-serif text-lg font-semibold text-foreground">
        No encontramos prácticas con esos criterios
      </p>
      <p class="mt-1 text-sm text-muted">
        Prueba limpiando el buscador o cambiando el filtro de formato.
      </p>
      <button
        v-if="search || activeFilter !== 'all'"
        type="button"
        class="mt-4 rounded-lg border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-surface"
        @click="resetFilters"
      >
        Mostrar todas las prácticas
      </button>
    </div>

    <!-- Cards Grid -->
    <div v-else class="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      <article
        v-for="practice in filteredPractices"
        :key="practice.id"
        class="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-xs transition-shadow hover:shadow-md"
      >
        <div class="space-y-3">
          <!-- Top Meta: Code + Format Badges -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span
              v-if="practice.code"
              class="inline-flex items-center rounded bg-background px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted border border-border"
            >
              {{ practice.code }}
            </span>
            <span v-else class="text-[11px] font-medium text-muted">Práctica</span>

            <div class="flex items-center gap-1.5">
              <span
                v-if="practice.has_practice_file"
                class="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide"
                :class="kindBadgeClass(practice.practice_kind)"
              >
                {{ practice.practice_kind }} · {{ practice.practice_size_human }}
              </span>
              <span
                v-if="practice.has_resolution_file"
                class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold"
                :class="
                  practice.resolution_requires_membership && !hasActiveMembership
                    ? 'bg-amber-500/10 text-amber-700 border border-amber-500/20'
                    : 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20'
                "
              >
                {{ practice.resolution_requires_membership && !hasActiveMembership ? 'Resolución Membresía' : 'Con resolución' }}
              </span>
            </div>
          </div>

          <!-- Title & Description -->
          <div>
            <h2 class="font-serif text-lg font-bold leading-snug text-foreground">
              {{ practice.title }}
            </h2>
            <p
              v-if="practice.description"
              class="mt-1.5 text-sm leading-relaxed text-muted line-clamp-3"
            >
              {{ practice.description }}
            </p>
          </div>

          <!-- Rating Row -->
          <div class="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 -ml-1.5 text-left hover:bg-background transition-colors"
              @click="openReviews(practice)"
            >
              <StarRating
                :model-value="Math.round(Number(practice.rating_avg || 0))"
                readonly
                size="xs"
                :label="`Calificación ${Number(practice.rating_avg || 0).toFixed(1)}`"
              />
              <span class="font-mono text-xs font-semibold tabular-nums text-foreground">
                {{ Number(practice.rating_avg || 0).toFixed(1) }}
              </span>
              <span class="text-xs text-muted tabular-nums">
                ({{ practice.rating_count || 0 }})
              </span>
            </button>

            <button
              type="button"
              class="text-xs font-semibold text-primary hover:underline"
              @click="openReviews(practice)"
            >
              {{ practice.my_review ? 'Editar reseña' : 'Reseñar' }}
            </button>
          </div>
        </div>

        <!-- Download Actions -->
        <div class="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <a
            v-if="practice.has_practice_file"
            :href="practice.download_practice_url"
            class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary/90 transition-colors"
          >
            <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
            </svg>
            <span>Descargar práctica</span>
          </a>
          <span
            v-else
            class="inline-flex flex-1 items-center justify-center rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted"
          >
            Enunciado pendiente
          </span>

          <template v-if="practice.has_resolution_file">
            <a
              v-if="!practice.resolution_requires_membership || hasActiveMembership"
              :href="practice.download_resolution_url"
              class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface transition-colors"
            >
              <svg class="h-4 w-4 shrink-0 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Resolución ({{ practice.resolution_kind }})</span>
            </a>
            <button
              v-else
              type="button"
              class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-500/20 transition-colors"
              @click="openMembershipModal(practice)"
            >
              <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 11c1.1 0 2 .9 2 2v3a2 2 0 11-4 0v-3c0-1.1.9-2 2-2zm6-2h-1V7a5 5 0 00-10 0v2H6a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2v-8a2 2 0 00-2-2zm-3 0H9V7a3 3 0 016 0v2z" />
              </svg>
              <span>Resolución (Membresía)</span>
            </button>
          </template>
        </div>
      </article>
    </div>

    <!-- Reviews Drawer -->
    <PracticeReviewsDrawer
      v-model="reviewsDrawerOpen"
      :practice="activePractice"
      @updated="handleReviewUpdated"
      @toast="toast = $event"
    />

    <!-- Membership Required Modal -->
    <BaseModal v-model="membershipModalOpen" title="Resolución exclusiva para miembros" max-width="md">
      <div class="space-y-4">
        <p class="text-sm leading-relaxed text-foreground">
          El enunciado de <strong class="font-semibold">{{ lockedPractice?.title }}</strong> es de descarga gratuita, pero su resolución requiere una membresía activa.
        </p>
        <div class="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            class="rounded-lg border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-surface"
            @click="membershipModalOpen = false"
          >
            Cerrar
          </button>
          <a
            :href="membershipUrl"
            class="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90"
          >
            Ver membresías
          </a>
        </div>
      </div>
    </BaseModal>

    <BaseToast v-model="toast" />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import StarRating from '../books/StarRating.vue';
import BaseModal from '../ui/BaseModal.vue';
import BaseToast from '../ui/BaseToast.vue';
import PracticeReviewsDrawer from './PracticeReviewsDrawer.vue';

const props = defineProps({
  initialPractices: { type: Array, default: () => [] },
  hasActiveMembership: { type: Boolean, default: false },
  membershipUrl: { type: String, default: '/membresia' },
});

const practices = ref(props.initialPractices.map((item) => ({ ...item })));
const search = ref('');
const activeFilter = ref('all');
const searchInput = ref(null);
const reviewsDrawerOpen = ref(false);
const activePractice = ref(null);
const membershipModalOpen = ref(false);
const lockedPractice = ref(null);
const toast = ref(null);

const filterTabs = [
  { key: 'all', label: 'Todas' },
  { key: 'resolution', label: 'Con resolución' },
  { key: 'PDF', label: 'PDF' },
  { key: 'EXCEL', label: 'Excel' },
  { key: 'WORD', label: 'Word' },
];

const filteredPractices = computed(() => {
  const q = search.value.trim().toLowerCase();
  return practices.value.filter((p) => {
    if (activeFilter.value === 'resolution' && !p.has_resolution_file) return false;
    if (['PDF', 'EXCEL', 'WORD'].includes(activeFilter.value)) {
      const matchesKind =
        p.practice_kind === activeFilter.value || p.resolution_kind === activeFilter.value;
      if (!matchesKind) return false;
    }
    if (!q) return true;
    const haystack = `${p.code || ''} ${p.title || ''} ${p.description || ''}`.toLowerCase();
    return haystack.includes(q);
  });
});

function kindBadgeClass(kind) {
  if (kind === 'PDF') return 'bg-red-500/10 text-red-700 border border-red-500/20';
  if (kind === 'EXCEL') return 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20';
  if (kind === 'WORD') return 'bg-blue-500/10 text-blue-700 border border-blue-500/20';
  return 'bg-background text-muted border border-border';
}

function resetFilters() {
  search.value = '';
  activeFilter.value = 'all';
}

function openReviews(practice) {
  activePractice.value = practice;
  reviewsDrawerOpen.value = true;
}

function openMembershipModal(practice) {
  lockedPractice.value = practice;
  membershipModalOpen.value = true;
}

function handleReviewUpdated({ practiceId, summary, my_review }) {
  const idx = practices.value.findIndex((item) => item.id === practiceId);
  if (idx === -1) return;
  const updated = {
    ...practices.value[idx],
    rating_avg: summary.rating_avg,
    rating_count: summary.rating_count,
    rating_breakdown: summary.rating_breakdown,
    my_review,
  };
  practices.value.splice(idx, 1, updated);
  if (activePractice.value?.id === practiceId) {
    activePractice.value = updated;
  }
}

function handleKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    searchInput.value?.focus();
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>
