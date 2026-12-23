<template>
  <div class="space-y-8">
    <!-- Asiento destacado del día -->
    <section
      v-if="featuredDream"
      class="relative overflow-hidden rounded-2xl border-2 border-gold/80 bg-[#0d3b36] text-white shadow-lg"
      aria-label="Asiento destacado del día"
    >
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-gold/30 px-6 py-4">
        <div class="flex items-center gap-3">
          <span class="flex h-10 w-10 items-center justify-center rounded-full border border-gold/70 bg-white/10 font-serif text-base font-semibold text-white">
            {{ featuredDream.author_initial }}
          </span>
          <div>
            <div class="flex items-center gap-2">
              <strong class="text-sm font-semibold text-white">{{ featuredDream.author_name }}</strong>
              <span class="rounded-full bg-gold/20 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e5c16c]">
                Destacado del día
              </span>
            </div>
            <span class="block font-mono text-xs text-emerald-100/80">{{ featuredDream.entry_code }}</span>
          </div>
        </div>
        <span class="text-xs text-emerald-100/85">{{ featuredDream.created_date_label }}</span>
      </div>

      <div class="grid grid-cols-1 divide-y divide-gold/30 md:grid-cols-2 md:divide-x md:divide-y-0">
        <div class="flex flex-col items-center justify-center px-6 py-7 text-center sm:px-8">
          <span class="text-xs font-bold uppercase tracking-[0.18em] text-[#e5c16c]">DEBE</span>
          <span class="mt-0.5 text-xs text-emerald-100/80">Mi compromiso</span>
          <blockquote class="mt-3 font-serif text-xl leading-snug text-white">
            “{{ featuredDream.commitment }}”
          </blockquote>
        </div>
        <div class="flex flex-col items-center justify-center px-6 py-7 text-center sm:px-8">
          <span class="text-xs font-bold uppercase tracking-[0.18em] text-[#e5c16c]">HABER</span>
          <span class="mt-0.5 text-xs text-emerald-100/80">Mi sueño</span>
          <blockquote class="mt-3 font-serif text-xl leading-snug text-white">
            “{{ featuredDream.dream }}”
          </blockquote>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-4 border-t border-gold/30 px-6 py-3.5">
        <div class="inline-flex items-center gap-2 text-sm text-white">
          <svg class="h-5 w-5 text-rose-400" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
          <span class="font-semibold tabular-nums">{{ featuredDream.supports_count }}</span>
          <span class="text-emerald-100/90">personas apoyan este sueño</span>
        </div>

        <button
          type="button"
          :disabled="togglingId === featuredDream.id"
          class="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-xl border border-gold/60 px-4 py-1.5 text-xs font-semibold transition disabled:opacity-50"
          :class="featuredDream.is_supported ? 'bg-gold text-[#0d3b36]' : 'bg-white text-[#0d3b36] hover:bg-paper'"
          @click="toggleSupport(featuredDream)"
        >
          <svg class="h-4 w-4" :class="featuredDream.is_supported ? 'text-rose-600' : 'text-[#0d3b36]'" viewBox="0 0 24 24" :fill="featuredDream.is_supported ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          <span>{{ featuredDream.is_supported ? 'Sueño apoyado' : 'Apoyar este sueño' }}</span>
        </button>
      </div>
    </section>

    <!-- Mi asiento / Formulario -->
    <section class="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-xs">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <h2 class="font-serif text-lg font-bold text-foreground">
              {{ myDream ? 'Tu asiento registrado' : 'Registra tu asiento en el Libro Diario' }}
            </h2>
            <span
              v-if="myDream"
              class="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary"
            >
              {{ myDream.entry_code }}
            </span>
          </div>
          <p class="mt-0.5 text-xs text-muted">
            {{ myDream ? 'Puedes actualizar tu compromiso o tu sueño cuando lo necesites.' : 'Al guardar se te asignará automáticamente tu número de asiento correlativo.' }}
          </p>
        </div>

        <button
          v-if="myDream && !editingMine"
          type="button"
          class="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-surface transition-colors"
          @click="startEditMine"
        >
          Editar mi asiento
        </button>
      </div>

      <!-- Vista resumen de mi asiento -->
      <div v-if="myDream && !editingMine" class="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-border bg-background/60 p-4 md:grid-cols-2">
        <div>
          <span class="font-mono text-[11px] font-bold uppercase tracking-wider text-primary">DEBE · Mi compromiso</span>
          <p class="mt-1 font-serif text-base text-foreground">“{{ myDream.commitment }}”</p>
        </div>
        <div>
          <span class="font-mono text-[11px] font-bold uppercase tracking-wider text-primary">HABER · Mi sueño</span>
          <p class="mt-1 font-serif text-base text-foreground">“{{ myDream.dream }}”</p>
        </div>
      </div>

      <!-- Formulario DEBE / HABER -->
      <form v-else class="mt-4 space-y-4" @submit.prevent="saveMyDream">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div class="flex items-center justify-between">
              <label for="dream-commitment" class="text-xs font-bold uppercase tracking-wider text-foreground">
                DEBE · Mi compromiso
              </label>
              <span class="font-mono text-[11px] text-muted tabular-nums">{{ form.commitment.length }}/200</span>
            </div>
            <textarea
              id="dream-commitment"
              v-model="form.commitment"
              rows="3"
              maxlength="200"
              required
              placeholder="Ej: Seguir capacitándome y ganar experiencia profesional."
              class="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div>
            <div class="flex items-center justify-between">
              <label for="dream-goal" class="text-xs font-bold uppercase tracking-wider text-foreground">
                HABER · Mi sueño
              </label>
              <span class="font-mono text-[11px] text-muted tabular-nums">{{ form.dream.length }}/200</span>
            </div>
            <textarea
              id="dream-goal"
              v-model="form.dream"
              rows="3"
              maxlength="200"
              required
              placeholder="Ej: Tener mi propia oficina contable."
              class="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        <div class="flex items-center justify-end gap-2">
          <button
            v-if="myDream"
            type="button"
            class="rounded-lg border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-surface"
            @click="editingMine = false"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="saving"
            class="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {{ saving ? 'Guardando...' : myDream ? 'Guardar cambios' : 'Registrar mi asiento' }}
          </button>
        </div>
      </form>
    </section>

    <!-- Todos los asientos de la comunidad -->
    <section class="space-y-4">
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
            v-model="search"
            type="search"
            placeholder="Buscar por nombre, asiento, compromiso o sueño..."
            aria-label="Buscar asientos"
            class="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            @input="debouncedFetch"
          />
        </div>

        <div class="flex items-center gap-2">
          <span class="text-xs text-muted tabular-nums">{{ pagination.total }} asientos</span>
          <select
            v-model="sort"
            aria-label="Ordenar asientos"
            class="rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
            @change="fetchDreams(1)"
          >
            <option value="recent">Más recientes</option>
            <option value="top">Más apoyados</option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="py-12 text-center text-sm text-muted">
        Cargando asientos...
      </div>

      <div
        v-else-if="dreams.length === 0"
        class="rounded-2xl border border-dashed border-border bg-surface py-12 text-center text-sm text-muted"
      >
        Aún no hay asientos que coincidan con tu búsqueda.
      </div>

      <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <article
          v-for="item in dreams"
          :key="item.id"
          class="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-xs transition-shadow hover:shadow-md"
        >
          <div class="space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background border border-border text-xs font-semibold text-foreground">
                  {{ item.author_initial }}
                </span>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <strong class="truncate text-xs font-semibold text-foreground">{{ item.author_name }}</strong>
                    <span
                      v-if="item.is_mine"
                      class="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-primary"
                    >
                      Tú
                    </span>
                  </div>
                  <span class="block font-mono text-[11px] text-muted">{{ item.entry_code }}</span>
                </div>
              </div>
              <span class="text-[11px] text-muted">{{ item.created_date_label }}</span>
            </div>

            <div class="space-y-2.5 rounded-xl border border-border/70 bg-background/50 p-3.5">
              <div>
                <span class="font-mono text-[10px] font-bold uppercase tracking-wider text-primary">HABER · Sueño</span>
                <p class="mt-0.5 font-serif text-base leading-snug text-foreground">“{{ item.dream }}”</p>
              </div>
              <div class="border-t border-border/60 pt-2">
                <span class="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">DEBE · Compromiso</span>
                <p class="mt-0.5 text-xs leading-relaxed text-muted">“{{ item.commitment }}”</p>
              </div>
            </div>
          </div>

          <div class="mt-4 flex items-center justify-between border-t border-border pt-3">
            <span class="text-xs text-muted tabular-nums">
              {{ item.supports_count }} {{ item.supports_count === 1 ? 'apoyo' : 'apoyos' }}
            </span>

            <button
              type="button"
              :disabled="togglingId === item.id"
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50"
              :class="
                item.is_supported
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-700'
                  : 'border-border bg-background text-foreground hover:bg-surface'
              "
              @click="toggleSupport(item)"
            >
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" :fill="item.is_supported ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              <span>{{ item.is_supported ? 'Apoyado' : 'Apoyar' }}</span>
            </button>
          </div>
        </article>
      </div>

      <!-- Paginación simple -->
      <div v-if="pagination.last_page > 1" class="flex items-center justify-center gap-2 pt-2">
        <button
          type="button"
          :disabled="pagination.current_page <= 1 || loading"
          class="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-background disabled:opacity-40"
          @click="fetchDreams(pagination.current_page - 1)"
        >
          Anterior
        </button>
        <span class="font-mono text-xs text-muted tabular-nums">
          Página {{ pagination.current_page }} de {{ pagination.last_page }}
        </span>
        <button
          type="button"
          :disabled="pagination.current_page >= pagination.last_page || loading"
          class="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-background disabled:opacity-40"
          @click="fetchDreams(pagination.current_page + 1)"
        >
          Siguiente
        </button>
      </div>
    </section>

    <BaseToast v-model="toast" />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';
import BaseToast from '../ui/BaseToast.vue';

const props = defineProps({
  dailyBoard: { type: Object, default: () => ({ featured: null, community: [], total_count: 0 }) },
  initialMyDream: { type: Object, default: null },
  initialDreams: { type: Array, default: () => [] },
  initialPagination: { type: Object, default: () => ({ current_page: 1, last_page: 1, total: 0 }) },
  upsertUrl: { type: String, required: true },
  indexUrl: { type: String, required: true },
});

const featuredDream = ref(props.dailyBoard?.featured ? { ...props.dailyBoard.featured } : null);
const myDream = ref(props.initialMyDream ? { ...props.initialMyDream } : null);
const dreams = ref(props.initialDreams.map((item) => ({ ...item })));
const pagination = ref({ ...props.initialPagination });

const editingMine = ref(!myDream.value);
const form = ref({
  commitment: myDream.value?.commitment || '',
  dream: myDream.value?.dream || '',
});
const saving = ref(false);
const togglingId = ref(null);
const loading = ref(false);
const search = ref('');
const sort = ref('recent');
const toast = ref(null);
let searchTimer = null;

function startEditMine() {
  form.value = {
    commitment: myDream.value?.commitment || '',
    dream: myDream.value?.dream || '',
  };
  editingMine.value = true;
}

function debouncedFetch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => fetchDreams(1), 280);
}

async function fetchDreams(page = 1) {
  loading.value = true;
  try {
    const { data } = await axios.get(props.indexUrl, {
      params: {
        page,
        search: search.value.trim(),
        sort: sort.value,
      },
      headers: { Accept: 'application/json' },
    });
    dreams.value = data.dreams || [];
    pagination.value = data.pagination || { current_page: page, last_page: 1, total: 0 };
    if (data.my_dream !== undefined) {
      myDream.value = data.my_dream;
    }
  } catch {
    toast.value = { type: 'error', title: 'Error', message: 'No se pudieron cargar los asientos.' };
  } finally {
    loading.value = false;
  }
}

async function saveMyDream() {
  saving.value = true;
  try {
    const { data } = await axios.put(props.upsertUrl, {
      commitment: form.value.commitment.trim(),
      dream: form.value.dream.trim(),
    });
    myDream.value = data.dream;
    editingMine.value = false;
    toast.value = { type: 'success', title: 'Asiento guardado', message: data.message || 'Guardado correctamente.' };
    if (featuredDream.value && featuredDream.value.id === data.dream.id) {
      featuredDream.value = { ...data.dream };
    }
    await fetchDreams(1);
  } catch (err) {
    const msg = err.response?.data?.message || 'Revisa los campos e intenta nuevamente.';
    toast.value = { type: 'error', title: 'No se pudo guardar', message: msg };
  } finally {
    saving.value = false;
  }
}

async function toggleSupport(item) {
  if (!item?.id) return;
  togglingId.value = item.id;
  try {
    const { data } = await axios.post(`/suenos/${item.id}/apoyar`);
    const patch = (target) => {
      if (!target || target.id !== item.id) return;
      target.is_supported = !!data.supported;
      target.supports_count = data.supports_count ?? target.supports_count;
    };
    patch(featuredDream.value);
    patch(myDream.value);
    dreams.value.forEach(patch);
  } catch {
    toast.value = { type: 'error', title: 'Error', message: 'No se pudo registrar tu apoyo.' };
  } finally {
    togglingId.value = null;
  }
}
</script>
