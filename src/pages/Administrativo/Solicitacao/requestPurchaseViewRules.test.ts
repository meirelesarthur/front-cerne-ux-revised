import { describe, expect, it } from 'vitest';

import {
  canFinishRequest,
  classificationLabel,
  hasAuthorizationData,
  isLegacyWithoutOperation,
  showQuotationsTab,
  showReceiptSection,
} from './requestPurchaseViewRules';

const labels = { N: 'Não Classificado', C: 'CAPEX', O: 'OPEX' };

describe('requestPurchaseViewRules (execução 081, FE-05)', () => {
  it('classificação ausente ou N mostra "Não Classificado"', () => {
    expect(classificationLabel(null, labels)).toBe('Não Classificado');
    expect(classificationLabel(undefined, labels)).toBe('Não Classificado');
    expect(classificationLabel('N', labels)).toBe('Não Classificado');
  });

  it('classificação C e O mostram CAPEX e OPEX', () => {
    expect(classificationLabel('C', labels)).toBe('CAPEX');
    expect(classificationLabel('O', labels)).toBe('OPEX');
  });

  it('Recebimento só no status 8', () => {
    expect(showReceiptSection(8)).toBe(true);
    expect(showReceiptSection(7)).toBe(false);
    expect(showReceiptSection(9)).toBe(false);
    expect(showReceiptSection(undefined)).toBe(false);
  });
});

describe('requestPurchaseViewRules (29/12/2026, front oficial)', () => {
  it('Autorização só aparece com algum dado de autorização', () => {
    expect(hasAuthorizationData({})).toBe(false);
    expect(hasAuthorizationData({ classification: 'N' })).toBe(false);
    expect(hasAuthorizationData({ classification: 'O' })).toBe(true);
    expect(hasAuthorizationData({ authorizer: { name: 'Marina' } })).toBe(true);
    expect(hasAuthorizationData({ financial_due_date: '2026-12-30' })).toBe(true);
  });

  it('Cotações só aparece com cotação ou na etapa Cotação', () => {
    expect(showQuotationsTab(null)).toBe(false);
    expect(showQuotationsTab({ stage: 'solicitacao', quotations_count: 0 })).toBe(false);
    expect(showQuotationsTab({ stage: 'solicitacao', quotations_count: 1 })).toBe(true);
    expect(showQuotationsTab({ stage: 'cotacao' })).toBe(true);
  });

  it('Finalizar: Cotação em andamento com proposta aprovada, ou Ordem comprada ou recebida', () => {
    expect(canFinishRequest(null)).toBe(false);
    expect(canFinishRequest({ stage: 'solicitacao', status: 7, approved_quotations_count: 1 })).toBe(false);
    expect(canFinishRequest({ stage: 'cotacao', status: 2 })).toBe(false);
    expect(canFinishRequest({ stage: 'cotacao', status: 2, approved_quotations_count: 1 })).toBe(true);
    expect(canFinishRequest({ stage: 'ordem', status: 6 })).toBe(false);
    expect(canFinishRequest({ stage: 'ordem', status: 7 })).toBe(true);
    expect(canFinishRequest({ stage: 'ordem', status: 8 })).toBe(true);
    expect(canFinishRequest({ stage: 'ordem', status: 9 })).toBe(false);
  });

  it('pedido sem Operação é anterior a ela: só leitura', () => {
    expect(isLegacyWithoutOperation(null)).toBe(false);
    expect(isLegacyWithoutOperation({ operation: null })).toBe(true);
    expect(isLegacyWithoutOperation({ operation: { uuid: 'op' } })).toBe(false);
  });
});
