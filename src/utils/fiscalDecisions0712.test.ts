// Regras puras das melhorias de 07/12/2026 (decisões do dono sobre a análise do protótipo fiscal; portável):
// frase padrão do impacto, vigência só onde agenda, "Do grupo" como origem oficial, aviso do tipo atualizado pelo
// Padrão Cerne, cartão "Configuração fiscal incompleta" e fazenda no passo do emissor.
import { describe, expect, it } from 'vitest';

import { impactTotals, VALUE_ORIGINS } from '@/components/ui/fiscalKit';

import { schedulesEffectiveDate, SCHEDULING_AREAS } from './changeLogRules';
import { setupHomeCard, setupIssuerErrors, type SetupIssuerTexts } from './fiscalSetupChecklist';
import { standardUpdateDate } from './operationTypeModels';

describe('C-03 frase padrão do impacto', () => {
  it('a linha `drafts` conta notas em digitação; as demais contam cadastros', () => {
    expect(
      impactTotals([
        { key: 'drafts', count: 3 },
        { key: 'products', count: 2 },
        { key: 'operations', count: 4 },
        { key: 'messages', count: 0 },
      ])
    ).toEqual({ drafts: 3, records: 6 });
  });

  it('`kind` vence a chave; contagem zero ou negativa não entra', () => {
    expect(
      impactTotals([
        { key: 'notas', count: 2, kind: 'draft' },
        { key: 'drafts', count: 1, kind: 'record' },
        { key: 'x', count: -1 },
      ])
    ).toEqual({ drafts: 2, records: 1 });
    expect(impactTotals([])).toEqual({ drafts: 0, records: 0 });
  });
});

describe('C-01 origem do valor', () => {
  it('"Do grupo" é origem oficial, entre a Operação e o produto', () => {
    expect(VALUE_ORIGINS).toContain('group');
    expect(VALUE_ORIGINS.indexOf('group')).toBeGreaterThan(VALUE_ORIGINS.indexOf('operation'));
    expect(VALUE_ORIGINS.indexOf('group')).toBeLessThan(VALUE_ORIGINS.indexOf('product'));
  });
});

describe('C-15 vigência: a data só aparece onde agenda de verdade', () => {
  it('mensagem da nota, faixas e alçadas de compra agendam; o resto vale na hora', () => {
    expect([...SCHEDULING_AREAS].sort()).toEqual(['approval_tier', 'note_message', 'purchase_parameters']);
    expect(schedulesEffectiveDate('note_message')).toBe(true);
    expect(schedulesEffectiveDate('approval_tier')).toBe(true);
    (['operation', 'operation_type', 'issuer', 'tax_rule', 'product_fiscal', 'profile', 'financial_category'] as const).forEach((area) =>
      expect(schedulesEffectiveDate(area)).toBe(false)
    );
  });
});

describe('tipo de operação atualizado pelo Padrão Cerne (PT-1)', () => {
  const v2 = { version: 2, published_at: '2026-12-01' };

  it('avisa só o tipo que segue o modelo sem personalizar, a partir da versão 2', () => {
    expect(standardUpdateDate('standard', v2)).toBe('2026-12-01');
    expect(standardUpdateDate(undefined, v2)).toBe('2026-12-01');
    expect(standardUpdateDate('standard', { version: 1, published_at: '2026-11-20' })).toBeNull();
    expect(standardUpdateDate('customized', v2)).toBeNull();
    expect(standardUpdateDate('own', null)).toBeNull();
  });
});

describe('cartão "Configuração fiscal incompleta" no Início (ESP-14, regra 11)', () => {
  it('aparece enquanto falta item que se aplica e diz quantos', () => {
    expect(setupHomeCard({ done: 5, applicable: 8, complete: false })).toEqual({ show: true, missing: 3 });
  });

  it('checklist completo, ou sem item que se aplica, não mostra', () => {
    expect(setupHomeCard({ done: 8, applicable: 8, complete: true }).show).toBe(false);
    expect(setupHomeCard({ done: 0, applicable: 0, complete: false }).show).toBe(false);
  });
});

describe('passo do emissor: fazenda junto da inscrição estadual', () => {
  const document = { required: 'r', digits: 'd', invalid: 'i', registration_required: 'rr', registration_invalid: 'ri' } as unknown as SetupIssuerTexts['document'];
  const texts: SetupIssuerTexts = { name: 'nome', issues_invoice: 'emite', regime: 'regime', uf: 'uf', farm: 'Escolha a fazenda.', document, extra: {} as SetupIssuerTexts['extra'] };
  const base = { name: 'Fazenda Santa Rita', document: '', issues_invoice: true as const, regime: 'normal' as const, uf: 'TO', state_registration: '' };

  it('quem emite nota e não escolheu a fazenda é recusado com a frase da fazenda', () => {
    expect(setupIssuerErrors({ ...base, farm_uuid: null }, texts).farm_uuid).toBe('Escolha a fazenda.');
    expect(setupIssuerErrors({ ...base, farm_uuid: 'farm-1' }, texts).farm_uuid).toBeUndefined();
  });

  it('quem não emite nota, ou a chamada que não manda a fazenda, não é cobrado', () => {
    expect(setupIssuerErrors({ ...base, issues_invoice: false, farm_uuid: null }, texts).farm_uuid).toBeUndefined();
    expect(setupIssuerErrors(base, texts).farm_uuid).toBeUndefined();
  });
});
