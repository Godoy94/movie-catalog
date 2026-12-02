import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Poster } from './poster';

describe('Poster', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Poster],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('mostra a inicial quando não há imagem', async () => {
    const fixture = TestBed.createComponent(Poster);
    fixture.componentRef.setInput('title', '  água');
    fixture.componentRef.setInput('posterPath', null);
    fixture.componentRef.setInput('toneId', 1);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Á');
    expect(root.querySelector('img')).toBeNull();
  });

  it('usa a url e cai para a inicial se o arquivo falha', async () => {
    const fixture = TestBed.createComponent(Poster);
    fixture.componentRef.setInput('title', 'Bacurau');
    fixture.componentRef.setInput('posterPath', 'https://cdn.example/a.jpg');
    fixture.componentRef.setInput('toneId', 3);
    fixture.componentRef.setInput('alt', 'Pôster de Bacurau');
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const image = root.querySelector('img');
    expect(image?.getAttribute('src')).toBe('https://cdn.example/a.jpg');
    expect(image?.getAttribute('alt')).toBe('Pôster de Bacurau');

    fixture.componentRef.setInput('posterPath', '/poster.jpg');
    await fixture.whenStable();
    const next = root.querySelector('img');
    expect(next?.getAttribute('src')).toBe('https://image.tmdb.org/t/p/w500/poster.jpg');
    next?.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(root.querySelector('img')).toBeNull();
    expect(root.textContent).toContain('B');
  });

  it('não desenha a marca quando o fundo é só o tom', async () => {
    const fixture = TestBed.createComponent(Poster);
    fixture.componentRef.setInput('title', 'A');
    fixture.componentRef.setInput('posterPath', null);
    fixture.componentRef.setInput('toneId', 4);
    fixture.componentRef.setInput('mark', false);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent?.trim()).toBe('');
    expect(root.querySelector('img')).toBeNull();
  });
});
