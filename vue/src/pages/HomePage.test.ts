import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { routes } from '../router';
import HomePage from './HomePage.vue';

describe('HomePage', () => {
  it('mostra o destaque do catálogo local', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes });
    await router.push('/');
    await router.isReady();
    const wrapper = mount(HomePage, { global: { plugins: [createPinia(), router] } });
    await flushPromises();
    expect(wrapper.text()).toContain('Cidade de Deus');
    expect(wrapper.text()).toContain('Modo demonstração: sem chave da TMDB, o Cartaz usa um catálogo local.');
    expect(wrapper.text()).toContain('Carregar mais');
  });
});
