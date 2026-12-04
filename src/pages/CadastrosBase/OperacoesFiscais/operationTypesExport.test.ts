import { describe, expect, it } from 'vitest';

import { buildCsv, csvCell } from './operationTypesExport';

// O "Exportar" da lista de Tipos de operação saiu (decisão do dono, 04/12/2026, presunção 22); fica o gerador de CSV.
describe('gerador de CSV', () => {
  it('escapa aspas, separador e quebra de linha', () => {
    expect(csvCell('simples')).toBe('simples');
    expect(csvCell('com ; ponto e vírgula')).toBe('"com ; ponto e vírgula"');
    expect(csvCell('diz "olá"')).toBe('"diz ""olá"""');
    expect(csvCell('duas\nlinhas')).toBe('"duas\nlinhas"');
    expect(csvCell(null)).toBe('');
    expect(buildCsv(['a', 'b'], [['1', '2']])).toBe('﻿a;b\r\n1;2');
  });
});
