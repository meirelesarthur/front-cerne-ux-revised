// Última alteração no simulador (07/12/2026; não portar): a coluna das listas de Operações e de Tipos de operação lê a
// gravação mais nova do histórico; sem ela, a criação na sessão; sem as duas, a data em que os dados nasceram.
import { describe, expect, it } from 'vitest';

import { DEMO_RECORDS_BORN_AT, demoLastChange, markDemoCreated } from './changeLogDemo';

describe('última alteração (07/12/2026)', () => {
  it('sem histórico nem criação: a data em que os dados nasceram, sem autor', () => {
    expect(demoLastChange('operation', 'demo-op-sem-historico')).toEqual({
      updated_at: DEMO_RECORDS_BORN_AT,
      updated_by: null,
    });
  });

  it('criado na sessão: a data da criação e quem criou', () => {
    markDemoCreated('operation_type', 'demo-ot-criado-agora');
    const last = demoLastChange('operation_type', 'demo-ot-criado-agora');
    expect(last.updated_at).not.toBe(DEMO_RECORDS_BORN_AT);
    expect(Number.isNaN(Date.parse(last.updated_at))).toBe(false);
    expect(last.updated_by).toBeTruthy();
    // A criação é por área: o mesmo uuid em outra área não conta.
    expect(demoLastChange('operation', 'demo-ot-criado-agora').updated_by).toBeNull();
  });
});
