// 29/12/2026 (front oficial): "Em compra" e "Recebimento" saíram do hub (são da Ordem de compra), "Para eu aprovar"
// aparece para qualquer pessoa e "Todas"/"Criadas por mim" pedem o escopo. Os casos antigos mudaram por isso.
import { describe, expect, it } from 'vitest';

import {
  PURCHASE_ORDER_PERMISSIONS,
  PURCHASE_ORDER_VIEWS,
  purchaseOrderViewPath,
  resolvePurchaseOrderView,
  visiblePurchaseOrderViews,
} from './purchaseOrderViews';

const canOnly = (...perms: string[]) => (permission: string) => perms.includes(permission);
const byKey = Object.fromEntries(PURCHASE_ORDER_VIEWS.map((view) => [view.key, view]));

describe('purchaseOrderViews', () => {
  it('tem 7 visões, na ordem do oficial, sem "Em compra" nem "Recebimento"', () => {
    expect(PURCHASE_ORDER_VIEWS.map((view) => view.key)).toEqual([
      'todas',
      'minhas',
      'responsabilidade',
      'aprovar',
      'cotacao',
      'rejeitadas',
      'canceladas',
    ]);
    expect(new Set(PURCHASE_ORDER_VIEWS.map((view) => view.legacyPath)).size).toBe(5);
  });

  it('abre em "Todas" por padrão, com os pedidos do contratante; "Criadas por mim" só os da pessoa', () => {
    expect(resolvePurchaseOrderView(null, visiblePurchaseOrderViews(() => true))).toBe('todas');
    expect(byKey.todas.fixedFilter).toEqual({ scope: 'tenant' });
    expect(byKey.minhas.fixedFilter).toEqual({ scope: 'mine' });
  });

  it('rejeitadas e canceladas fixam a situação na mesma lista', () => {
    expect(byKey.rejeitadas.fixedFilter).toEqual({ status: 5 });
    expect(byKey.canceladas.fixedFilter).toEqual({ status: 10 });
  });

  it('link antigo ?visao=encerradas abre Rejeitadas', () => {
    expect(resolvePurchaseOrderView('encerradas', visiblePurchaseOrderViews(() => true))).toBe('rejeitadas');
  });

  it('as permissões do menu são as das visões com perfil', () => {
    expect(PURCHASE_ORDER_PERMISSIONS).toEqual([
      'request-purchases_view',
      'request-quotation_view',
      'rejected-requests_view',
    ]);
  });

  it('"Para eu aprovar" aparece sem perfil nenhum', () => {
    expect(visiblePurchaseOrderViews(() => false).map((view) => view.key)).toEqual(['aprovar']);
  });

  it('request-purchases_view libera Todas, Criadas por mim e Sob minha responsabilidade', () => {
    const visible = visiblePurchaseOrderViews(canOnly('request-purchases_view'));
    expect(visible.map((view) => view.key)).toEqual(['todas', 'minhas', 'responsabilidade', 'aprovar']);
  });

  it('respeita a visão da URL quando permitida; senão, a primeira permitida', () => {
    expect(resolvePurchaseOrderView('aprovar', visiblePurchaseOrderViews(() => true))).toBe('aprovar');
    const visible = visiblePurchaseOrderViews(canOnly('request-quotation_view'));
    expect(resolvePurchaseOrderView('todas', visible)).toBe('aprovar');
    expect(resolvePurchaseOrderView('compra', visible)).toBe('aprovar');
    expect(resolvePurchaseOrderView('cotacao', visible)).toBe('cotacao');
    expect(resolvePurchaseOrderView('minhas', [])).toBeUndefined();
  });

  it('monta o link da visão', () => {
    expect(purchaseOrderViewPath('aprovar')).toBe('/administrativo/ordens-de-compra?visao=aprovar');
  });
});
