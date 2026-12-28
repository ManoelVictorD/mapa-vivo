import { describe, expect, it } from 'vitest';
import { exampleCsv, parseDeliveriesCsv } from '../src/lib/csv';

// ESP-14, teste baseado em lista de verificação (ISTQB CTFL v4.0,
// seção 4.4.3), passada de 2026-12-28. Regra central: o CSV de
// entregas importado na torre de controle só entra linha válida,
// com erro nomeado por linha. Cobertura declarada: a lista cobre 7
// de 7 itens da regra, sendo exemplo aceito inteiro, arquivo vazio,
// cabeçalho incompleto, coluna duplicada, id duplicado, origem e
// região desconhecidas e chegada antes da partida.
const CABECALHO =
  'id,origem,regiao,partida_prevista,chegada_prevista,carga_unidades,custo_brl';

const LISTA = [
  {
    item: 'CSV de exemplo entra inteiro, sem erro',
    verificar: () => {
      const r = parseDeliveriesCsv(exampleCsv());
      expect(r.errors).toHaveLength(0);
      expect(r.deliveries).toHaveLength(3);
      expect(r.deliveries[0]?.id).toBe('ENT-001');
    },
  },
  {
    item: 'arquivo vazio é recusado com motivo nomeado',
    verificar: () => {
      const r = parseDeliveriesCsv('   ');
      expect(r.deliveries).toHaveLength(0);
      expect(r.errors[0]).toContain('vazio');
    },
  },
  {
    item: 'cabeçalho incompleto nomeia a coluna que falta',
    verificar: () => {
      const r = parseDeliveriesCsv('id,origem\nENT-001,cd-central');
      expect(r.deliveries).toHaveLength(0);
      expect(r.errors[0]).toContain('Cabeçalho incompleto');
    },
  },
  {
    item: 'coluna duplicada no cabeçalho é recusada',
    verificar: () => {
      const r = parseDeliveriesCsv(`${CABECALHO},id`);
      expect(r.deliveries).toHaveLength(0);
      expect(r.errors[0]).toContain('duplicada');
    },
  },
  {
    item: 'id duplicado entra uma vez e a repetição vira erro de linha',
    verificar: () => {
      const csv = [
        CABECALHO,
        'A,cd-central,centro,07:00,08:00,10,20',
        'A,cd-central,centro,07:00,08:00,10,20',
      ].join('\n');
      const r = parseDeliveriesCsv(csv);
      expect(r.deliveries).toHaveLength(1);
      expect(r.errors.join(' ')).toContain('duplicado');
    },
  },
  {
    item: 'origem e região desconhecidas são recusadas por linha',
    verificar: () => {
      const csv = [
        CABECALHO,
        'A,cd-inexistente,centro,07:00,08:00,10,20',
        'B,cd-central,marte,07:00,08:00,10,20',
      ].join('\n');
      const r = parseDeliveriesCsv(csv);
      expect(r.deliveries).toHaveLength(0);
      expect(r.errors).toHaveLength(2);
    },
  },
  {
    item: 'chegada antes da partida e horário impossível são recusados',
    verificar: () => {
      const csv = [
        CABECALHO,
        'A,cd-central,centro,09:00,08:00,10,20',
        'B,cd-central,centro,25:00,08:00,10,20',
      ].join('\n');
      const r = parseDeliveriesCsv(csv);
      expect(r.deliveries).toHaveLength(0);
      expect(r.errors).toHaveLength(2);
    },
  },
];

describe('ESP-14 lista de verificação da importação de entregas', () => {
  for (const caso of LISTA) {
    it(caso.item, caso.verificar);
  }
  it('a lista executada tem os 7 itens declarados', () => {
    expect(LISTA).toHaveLength(7);
  });
});
