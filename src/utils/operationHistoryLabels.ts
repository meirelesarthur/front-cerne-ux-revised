// src/utils/operationHistoryLabels.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026) — os rótulos do histórico dos campos novos da ficha da Operação saem dos próprios
// rótulos da tela (fonte única): a aba Histórico e o Histórico de alterações geral mostram o mesmo nome. Chaves:
// `settings.*`, `financial_tax.*`, `cfop_*`, `special_cfops.<tipo>`, `pis_cofins.*` e
// `tax_default.<regime>.<campo>` (o padrão do regime).
// -----------------------------------------------------------------------------

import type { ModuleOperationRecord } from '@/@types/language/module-operation-record';

const TAX_COLUMNS = ['icms_cst', 'icms_csosn', 'icms_rate', 'ipi_cst', 'pis_cst', 'cofins_cst'] as const;

export function operationRecordHistoryLabels(text: ModuleOperationRecord, regimes: { normal: string; simples: string }): Record<string, string> {
  const F = text.fields;
  const labels: Record<string, string> = {
    name: F.name,
    document_situation_code: F.documentType,
    operation_type: F.operationType,
    finality: F.finality,
    direction: F.direction,
    is_enabled: F.status,
    export_enabled: text.cfop.kinds.export,
    'settings.is_accounting': F.accounting,
    'settings.is_fiscal': F.fiscal,
    'settings.is_fiscal_closing': F.fiscalClosing,
    requires_purchase_order: F.requiresPurchaseOrder,
    'settings.requires_invoice_link': F.requiresInvoiceLink,
    'settings.requires_order_link': F.requiresOrderLink,
    'settings.requires_cte_link': F.requiresCteLink,
    'settings.requires_vehicle_link': F.requiresVehicleLink,
    'settings.service_kind': F.serviceKind,
    'settings.price_type': F.priceType,
    'settings.stock_movement_code': F.stockMovement,
    'settings.stock_control_code': F.stockControl,
    'financial_tax.sped_payment_code': F.spedPayment,
    'financial_tax.generates_payable': F.generatesPayable,
    'financial_tax.generates_receivable': F.generatesReceivable,
    financial_category: F.financialCategory,
    'financial_tax.debit_note_type': F.debitNoteType,
    'financial_tax.credit_note_type': F.creditNoteType,
    'financial_tax.apportions_source': F.apportionsSource,
    'financial_tax.tax_origin': F.taxOrigin,
    'financial_tax.tax_direction': F.taxDirection,
    'financial_tax.zero_simples_values': F.zeroSimplesValues,
    'financial_tax.simples_return_cst': F.simplesReturnCst,
    'financial_tax.sends_to_reinf': F.sendsToReinf,
    'pis_cofins.calculates': F.calculates,
    messages: text.tabs.messages,
  };
  for (const [field, label] of Object.entries(text.cfop.fields)) labels[`cfop_${field}`] = `CFOP · ${label}`;
  for (const [kind, label] of Object.entries(text.cfop.kinds)) labels[`special_cfops.${kind}`] = `${text.blocks.specialCfops} · ${label}`;
  for (const [kind, label] of Object.entries(text.options.specialCst)) labels[`pis_cofins.special_csts.${kind}`] = `${text.blocks.specialCsts} · ${label}`;
  for (const [regime, name] of Object.entries(regimes)) {
    for (const field of TAX_COLUMNS) labels[`tax_default.${regime}.${field}`] = `${name} · ${text.taxation.columns[field]}`;
  }
  return labels;
}
