import { describe, expect, it } from 'vitest';
import { exampleCsv, parseDeliveriesCsv } from '../src/lib/csv';

describe('importação de CSV', () => {
  it('aceita o CSV de exemplo', () => {
    const { deliveries, errors } = parseDeliveriesCsv(exampleCsv());
    expect(errors).toHaveLength(0);
    expect(deliveries).toHaveLength(3);
    expect(deliveries[0].id).toBe('ENT-001');
    expect(deliveries[0].region).toBe('centro');
    expect(deliveries[0].departPlanned).toBe(7 * 60 + 30);
  });

  it('rejeita cabeçalho incompleto', () => {
    const { deliveries, errors } = parseDeliveriesCsv('id,origem\nENT-001,cd-central');
    expect(deliveries).toHaveLength(0);
    expect(errors[0]).toMatch(/Cabeçalho incompleto/);
  });

  it('rejeita origem e região desconhecidas', () => {
    const csv = [
      'id,origem,regiao,partida_prevista,chegada_prevista,carga_unidades,custo_brl',
      'A,cd-inexistente,centro,07:00,08:00,10,20',
      'B,cd-central,marte,07:00,08:00,10,20',
    ].join('\n');
    const { deliveries, errors } = parseDeliveriesCsv(csv);
    expect(deliveries).toHaveLength(0);
    expect(errors).toHaveLength(2);
  });

  it('rejeita id duplicado, horário inválido e chegada antes da partida', () => {
    const csv = [
      'id,origem,regiao,partida_prevista,chegada_prevista,carga_unidades,custo_brl',
      'A,cd-central,centro,07:00,08:00,10,20',
      'A,cd-central,centro,07:00,08:00,10,20',
      'B,cd-central,centro,25:00,08:00,10,20',
      'C,cd-central,centro,09:00,08:00,10,20',
    ].join('\n');
    const { deliveries, errors } = parseDeliveriesCsv(csv);
    expect(deliveries).toHaveLength(1);
    expect(errors).toHaveLength(3);
  });

  it('rejeita carga e custo fora dos limites', () => {
    const csv = [
      'id,origem,regiao,partida_prevista,chegada_prevista,carga_unidades,custo_brl',
      'A,cd-central,centro,07:00,08:00,0,20',
      'B,cd-central,centro,07:00,08:00,10,-5',
    ].join('\n');
    const { deliveries, errors } = parseDeliveriesCsv(csv);
    expect(deliveries).toHaveLength(0);
    expect(errors).toHaveLength(2);
  });

  it('aceita ponto e vírgula como separador e higieniza marcação', () => {
    const csv = [
      'id;origem;regiao;partida_prevista;chegada_prevista;carga_unidades;custo_brl',
      'A<script>;cd-central;centro;07:00;08:00;10;20',
    ].join('\n');
    const { deliveries, errors } = parseDeliveriesCsv(csv);
    expect(errors).toHaveLength(0);
    expect(deliveries[0].id).not.toContain('<');
    expect(deliveries[0].id).not.toContain('>');
  });

  it('arquivo vazio retorna erro, não quebra', () => {
    const { deliveries, errors } = parseDeliveriesCsv('   \n');
    expect(deliveries).toHaveLength(0);
    expect(errors.length).toBeGreaterThan(0);
  });
});
