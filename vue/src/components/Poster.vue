<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { imageUrl, initialOf, toneBackground } from '../catalog/format';

const props = withDefaults(
  defineProps<{
    title: string;
    posterPath: string | null;
    toneId: number;
    alt?: string;
    size?: 'w342' | 'w500' | 'w780' | 'w1280';
    mark?: boolean;
  }>(),
  { alt: '', size: 'w500', mark: true },
);

const failed = ref(false);
watch(
  () => props.posterPath,
  () => {
    failed.value = false;
  },
);
const src = computed(() => (failed.value ? null : imageUrl(props.posterPath, props.size)));
const background = computed(() => toneBackground(props.toneId));
</script>

<template>
  <div class="absolute inset-0" :style="{ background }">
    <img v-if="src" :src="src" :alt="alt" class="h-full w-full object-cover" @error="failed = true" />
    <div v-else-if="mark" class="flex h-full items-center justify-center">
      <span class="font-display text-6xl text-white/30">{{ initialOf(title) }}</span>
    </div>
  </div>
</template>
