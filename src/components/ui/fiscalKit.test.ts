import { describe, expect, it } from 'vitest';

import { completenessOf, confirmationLevel, impactIsEmpty, REINFORCED_ACTIONS, VALUE_ORIGINS } from './fiscalKit';

describe('C-05 confirmação proporcional (ESP-01, regra 4)', () => {
  it('reforçada só nas sete ações críticas (a importação que exclui contas entrou na F3)', () => {
    expect(REINFORCED_ACTIONS).toHaveLength(7);
    expect(confirmationLevel('import_deleting_accounts')).toBe('reinforced');
    REINFORCED_ACTIONS.forEach((action) => expect(confirmationLevel(action)).toBe('reinforced'));
  });

  it('qualquer ação reversível é simples', () => {
    ['delete_draft', 'deactivate_operation', 'remove_line', 'restore_default', ''].forEach((action) =>
      expect(confirmationLevel(action)).toBe('simple')
    );
  });
});

describe('C-01 origem do valor (ESP-01, regra 5)', () => {
  it('tem as seis etiquetas da especificação, "Do grupo" (07/12/2026) e, desde 22/12/2026, "Do emissor" e "Da Operação de devolução" (29/12/2026: "Condição do emissor" e "Reforma 2027"), do mais geral ao mais específico', () => {
    expect(VALUE_ORIGINS).toEqual([
      'reform_2027',
      'package',
      'issuer',
      'issuer_condition',
      'operation',
      'return_operation',
      'group',
      'product',
      'exception',
      'document',
      'changed',
    ]);
  });
});

describe('C-10 completude', () => {
  it('nada faltando = pronto; conta só o que tem rótulo', () => {
    expect(completenessOf([])).toEqual({ ready: true, count: 0 });
    expect(completenessOf(['NCM', '  '])).toEqual({ ready: false, count: 1 });
    expect(completenessOf(['NCM', 'Origem'])).toEqual({ ready: false, count: 2 });
  });
});

describe('C-03 impacto', () => {
  it('sem contagem e sem aviso, é uma linha só', () => {
    expect(impactIsEmpty([{ count: 0 }, { count: 0 }])).toBe(true);
    expect(impactIsEmpty([])).toBe(true);
    expect(impactIsEmpty([{ count: 0 }, { count: 2 }])).toBe(false);
    expect(impactIsEmpty([{ count: 0 }], ['Helena Prado'])).toBe(false);
  });
});
