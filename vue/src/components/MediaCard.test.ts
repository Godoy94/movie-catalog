import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import type { MediaSummary } from '../catalog/models';
import { routes } from '../router';
import MediaCard from './MediaCard.vue';

const item: MediaSummary = {
  id: 1001,
  mediaType: 'movie',
  title: 'Cidade de Deus',
  overview: 'Rio',
  releaseDate: '2002-01-01',
  voteAverage: 8.6,
  genreIds: [80, 18],
  posterPath: null,
  backdropPath: null,
};

describe('MediaCard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('mostra título, nota e alterna o favorito', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes });
    const wrapper = mount(MediaCard, {
      props: { item },
      global: { plugins: [createPinia(), router] },
    });
    expect(wrapper.text()).toContain('Cidade de Deus');
    expect(wrapper.text()).toContain('8,6');
    await wrapper.get('button').trigger('click');
    expect(wrapper.get('button').attributes('aria-label')).toBe('Remover dos favoritos');
  });
});
