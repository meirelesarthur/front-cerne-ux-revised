import { describe, expect, it } from 'vitest';

import { buildCsv, csvCell, operationTypesCsv, type OperationTypeExportFormat } from './operationTypesExport';

interface Row {
  name: string;
  description: string | null;
  direction: 'entrada' | 'saida';
  links?: { kind: 'desfaz' | 'desfeito_por'; name: string }[];
  operations?: { name: string; is_enabled: boolean }[];
}

const format: OperationTypeExportFormat<Row> = {
  header: {
    name: 'Tipo de operação',
    description: 'Descrição',
    direction: 'Direção',
    itemKind: 'Produto ou serviço',
    purchaseUse: 'Uso da compra',
    effects: 'Gera',
    productTypes: 'Tipos de produto aceitos',
    links: 'Vínculos',
    operations: 'Operações',
  },
  direction: (t) => (t.direction === 'entrada' ? 'Entrada' : 'Saída'),
  itemKind: () => 'Produto',
  purchaseUse: () => '',
  effects: () => 'Financeiro, Estoque',
  productTypes: () => 'Produção própria',
  linkKind: (kind) => (kind === 'desfaz' ? 'Desfaz' : 'Desfeito por'),
  inactive: '(inativa)',
};

describe('exportação dos Tipos de operação (ESP-03, aceite 5)', () => {
  it('uma linha por tipo, com vínculos e Operações do cliente', () => {
    const csv = operationTypesCsv(
      [
        {
          name: 'Venda de produção',
          description: 'Saída da produção própria vendida.',
          direction: 'saida',
          links: [{ kind: 'desfeito_por', name: 'Devolução de venda' }],
          operations: [
            { name: 'Venda de milho', is_enabled: true },
            { name: 'Venda de soja', is_enabled: false },
          ],
        },
      ],
      format
    );
    const [header, row] = csv.replace('﻿', '').split('\r\n');
    expect(csv.startsWith('﻿')).toBe(true);
    expect(header).toBe(
      'Tipo de operação;Descrição;Direção;Produto ou serviço;Uso da compra;Gera;Tipos de produto aceitos;Vínculos;Operações'
    );
    expect(row).toBe(
      'Venda de produção;Saída da produção própria vendida.;Saída;Produto;;Financeiro, Estoque;Produção própria;' +
        'Desfeito por: Devolução de venda;Venda de milho, Venda de soja (inativa)'
    );
  });

  it('vários tipos de vínculo viram uma célula entre aspas (o separador aparece no texto)', () => {
    const csv = operationTypesCsv(
      [
        {
          name: 'Compra',
          description: null,
          direction: 'entrada',
          links: [
            { kind: 'desfeito_por', name: 'Devolução de compra' },
            { kind: 'desfaz', name: 'Outra' },
          ],
        },
      ],
      format
    );
    expect(csv.split('\r\n')[1]).toContain('"Desfaz: Outra; Desfeito por: Devolução de compra"');
  });

  it('escapa aspas, separador e quebra de linha', () => {
    expect(csvCell('simples')).toBe('simples');
    expect(csvCell('com ; ponto e vírgula')).toBe('"com ; ponto e vírgula"');
    expect(csvCell('diz "olá"')).toBe('"diz ""olá"""');
    expect(csvCell('duas\nlinhas')).toBe('"duas\nlinhas"');
    expect(csvCell(null)).toBe('');
    expect(buildCsv(['a', 'b'], [['1', '2']])).toBe('﻿a;b\r\n1;2');
  });
});
