<script setup>
import { computed, ref } from 'vue';
import { Star } from 'lucide-vue-next';

const props = defineProps({
    modelValue: {
        type: Number,
        default: 0,
    },
    readonly: {
        type: Boolean,
        default: false,
    },
    size: {
        type: String,
        default: 'md', // 'xs' | 'sm' | 'md' | 'lg'
    },
    label: {
        type: String,
        default: 'Calificación del libro',
    },
});

const emit = defineEmits(['update:modelValue']);

const RATING_LABELS = {
    1: 'Necesita mejorar',
    2: 'Regular',
    3: 'Bueno',
    4: 'Muy bueno',
    5: 'Excelente',
};

const hoverValue = ref(0);
const activeDisplayValue = computed(() =>
    !props.readonly && hoverValue.value > 0 ? hoverValue.value : Number(props.modelValue || 0)
);

const activeLabel = computed(() => RATING_LABELS[activeDisplayValue.value] || '');

const iconSizeClass = computed(() => {
    switch (props.size) {
        case 'xs':
            return 'h-3 w-3';
        case 'sm':
            return 'h-3.5 w-3.5';
        case 'lg':
            return 'h-6 w-6';
        default:
            return 'h-4 w-4';
    }
});

function selectRating(val) {
    if (props.readonly) return;
    emit('update:modelValue', val);
}

function handleKeydown(event, currentStar) {
    if (props.readonly) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
        event.preventDefault();
        emit('update:modelValue', Math.min(5, (props.modelValue || currentStar) + 1));
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
        event.preventDefault();
        emit('update:modelValue', Math.max(1, (props.modelValue || currentStar) - 1));
    } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        emit('update:modelValue', currentStar);
    }
}
</script>

<template>
    <div v-if="readonly" class="inline-flex items-center gap-0.5" :aria-label="`${Number(modelValue || 0)} de 5 estrellas`">
        <Star
            v-for="n in 5"
            :key="n"
            :class="[
                iconSizeClass,
                n <= Math.round(Number(modelValue || 0))
                    ? 'fill-gold text-amber-500 dark:text-gold'
                    : 'fill-transparent text-border',
            ]"
        />
    </div>

    <div v-else class="flex flex-wrap items-center gap-2">
        <div
            role="radiogroup"
            :aria-label="label"
            class="inline-flex items-center gap-0.5"
            @mouseleave="hoverValue = 0"
        >
            <button
                v-for="n in 5"
                :key="n"
                type="button"
                role="radio"
                :aria-checked="Number(modelValue) === n"
                :aria-label="`${n} ${n === 1 ? 'estrella' : 'estrellas'} - ${RATING_LABELS[n]}`"
                class="flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-150 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                @mouseenter="hoverValue = n"
                @focus="hoverValue = n"
                @blur="hoverValue = 0"
                @click="selectRating(n)"
                @keydown="handleKeydown($event, n)"
            >
                <Star
                    class="h-6 w-6 transition-colors"
                    :class="
                        n <= activeDisplayValue
                            ? 'fill-gold text-amber-500 dark:text-gold'
                            : 'fill-transparent text-muted/50 hover:text-amber-500/70'
                    "
                />
            </button>
        </div>

        <span
            v-if="activeLabel"
            class="text-xs font-semibold text-foreground"
        >
            {{ activeLabel }}
        </span>
    </div>
</template>
