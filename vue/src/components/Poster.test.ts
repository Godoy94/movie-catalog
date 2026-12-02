import { fireEvent, render, screen } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import Poster from './Poster.vue';

describe('Poster', () => {
  it('mostra a inicial quando não há imagem', () => {
    render(Poster, { props: { title: '  água', posterPath: null, toneId: 1 } });
    expect(screen.getByText('Á')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('usa a url e cai para a inicial se o arquivo falha', async () => {
    const view = render(Poster, {
      props: { title: 'Bacurau', posterPath: 'https://cdn.example/a.jpg', toneId: 3, alt: 'Pôster de Bacurau' },
    });
    expect(screen.getByRole('img', { name: 'Pôster de Bacurau' }).getAttribute('src')).toBe('https://cdn.example/a.jpg');

    await view.rerender({ title: 'Bacurau', posterPath: '/poster.jpg', toneId: 3, alt: 'Pôster de Bacurau' });
    const image = screen.getByRole('img', { name: 'Pôster de Bacurau' });
    expect(image.getAttribute('src')).toBe('https://image.tmdb.org/t/p/w500/poster.jpg');
    await fireEvent.error(image);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('B')).toBeTruthy();
  });

  it('não desenha a marca quando o fundo é só o tom', () => {
    const { container } = render(Poster, { props: { title: 'A', posterPath: null, toneId: 4, mark: false } });
    expect(container.querySelector('span')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });
});
