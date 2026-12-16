/** Regressão 16/12/2026: página 3D pesada estourou timeout (bundle
 * único de 3,2 MB com three.js). Cena preguiçosa + casca inicial. */
import { describe, expect, it } from 'vitest';
import app from '../src/App.tsx?raw';
import index from '../index.html?raw';
describe('carga da cena 3D', () => {
  it('Scene3D é lazy com fallback nomeado', () => {
    expect(app).toContain("lazy(() => import('./components/Scene3D'))");
    expect(app).toContain('Carregando o pátio 3D');
  });
  it('casca inicial nunca é tela vazia', () => {
    expect(index).toContain('VivaLog — torre de controle logística');
  });
});
