import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Semanal 28/12, frente C: nenhum controle da barra superior fora da
// tela sem rolagem que o alcance; toque de 44px no estreito.
const css = readFileSync('src/index.css', 'utf8');

describe('barra superior sem controle fora da tela', () => {
  it('ate 1180px a barra quebra em linhas com altura automatica', () => {
    const bloco = css.slice(css.indexOf('@media (max-width: 1180px)'));
    expect(bloco).toContain('flex-wrap: wrap');
    expect(bloco).toContain('height: auto');
  });
  it('controles essenciais com alvo de 44px ate 900px', () => {
    expect(css).toContain('--alvo-toque: 44px');
    expect(css).toContain('.timectl__btn { width: var(--alvo-toque); height: var(--alvo-toque); }');
    expect(css).toContain('.view-switch button { min-height: var(--alvo-toque); }');
    expect(css).toContain('.tb-btn { height: var(--alvo-toque); }');
  });
});
