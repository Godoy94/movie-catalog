import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Poster } from './Poster';

describe('Poster', () => {
  it('mostra a inicial quando não há imagem', () => {
    render(<Poster title="  água" posterPath={null} toneId={1} />);
    expect(screen.getByText('Á')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('usa a url absoluta e cai para a inicial se o arquivo falha', () => {
    const { rerender } = render(
      <Poster title="Bacurau" posterPath="https://cdn.example/a.jpg" toneId={3} alt="Pôster de Bacurau" />,
    );
    expect(screen.getByRole('img', { name: 'Pôster de Bacurau' })).toHaveAttribute('src', 'https://cdn.example/a.jpg');

    rerender(<Poster title="Bacurau" posterPath="/poster.jpg" toneId={3} alt="Pôster de Bacurau" />);
    const image = screen.getByRole('img', { name: 'Pôster de Bacurau' });
    expect(image).toHaveAttribute('src', 'https://image.tmdb.org/t/p/w500/poster.jpg');
    fireEvent.error(image);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
  });

  it('não desenha a marca quando o fundo é só o tom', () => {
    const { container } = render(<Poster title="A" posterPath={null} toneId={4} mark={false} />);
    expect(container.querySelector('span')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });
});
