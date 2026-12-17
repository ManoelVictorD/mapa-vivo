// Tema VivaLog/WareTrack: garante que a paleta e os tokens usados pela
// cena 3D, pelo mapa e pela UI continuam os do sistema de design.
import { describe, expect, it } from 'vitest';
import { BRAND, CLAY, MAP_COLORS, STATUS_COLOR, UI } from '../src/lib/theme';

const HEX = /^#[0-9a-f]{6}$/i;

describe('tema VivaLog (WareTrack)', () => {
  it('marca é fictícia e distinta do WareTrack', () => {
    expect(BRAND.name).toBe('VivaLog');
    expect(BRAND.name.toLowerCase()).not.toContain('waretrack');
  });

  it('paleta 3D usa os hex exatos do WareTrack', () => {
    expect(CLAY.sky).toBe('#eef1fa');
    expect(CLAY.ground).toBe('#e3e7f3');
    expect(CLAY.lot).toBe('#edf0f8');
    expect(CLAY.road).toBe('#c6cff0');
    expect(CLAY.grass).toBe('#d5f0de');
    expect(CLAY.blue).toBe('#2f5bea');
    expect(CLAY.blueDark).toBe('#2347c9');
    expect(CLAY.forkYellow).toBe('#f5b72e');
    expect(CLAY.forkBlue).toBe('#3d5af1');
    expect(CLAY.select).toBe('#3b5bdb');
  });

  it('todos os hex da paleta 3D são válidos', () => {
    for (const [key, value] of Object.entries(CLAY)) {
      expect(value, key).toMatch(HEX);
    }
  });

  it('tokens de UI usam os valores do WareTrack', () => {
    expect(UI.blue).toBe('#2f5bea');
    expect(UI.green).toBe('#1c6b3c'); // verde escurecido p/ contraste AA (axe), mesma família WareTrack
    expect(UI.orange).toBe('#e07b18');
    expect(UI.red).toBe('#ef3b45');
    expect(UI.text).toBe('#151a2d');
    expect(UI.text2).toBe('#5d6579');
    expect(UI.bgCard).toBe('rgba(255, 255, 255, 0.94)');
  });

  it('cores de status cobrem todos os status de caminhão e entrega', () => {
    for (const s of ['parado', 'carregando', 'em_rota', 'descarregando', 'retornando', 'atrasada', 'entregue', 'agendada']) {
      expect(STATUS_COLOR[s]).toBeDefined();
    }
  });

  it('rampa do mapa vai do azul ao vermelho e os arcos usam azul/âmbar/vermelho', () => {
    expect(MAP_COLORS.arcSource).toEqual([47, 91, 234]);
    expect(MAP_COLORS.arcTargetOnTime).toEqual([224, 123, 24]);
    expect(MAP_COLORS.arcTargetLate).toEqual([239, 59, 69]);
    expect(MAP_COLORS.hexRange[0]).toEqual([143, 166, 245]);
    expect(MAP_COLORS.hexRange[MAP_COLORS.hexRange.length - 1]).toEqual([239, 59, 69]);
  });
});
