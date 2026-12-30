// src/utils/nfePreValidation.ts
// -----------------------------------------------------------------------------
// Regra PURA da PRÉ-VALIDAÇÃO da NF-e (C-06; ESP-15, regra 10 e aceites 6 e 7; onda F6 da fila fiscal, 03/12/2026).
// Portável: não depende de tela nem de simulador. A tela (C-06) e o simulador (`mocks/dev-api/handlers/nfeDemo.ts`)
// rodam esta mesma conferência sobre os fatos da nota já resolvida (Operação, emissor, destinatário, itens com
// CFOP e tributação, mensagens, financeiro) e recusam com a mesma frase (`nfeIssueMessage`; critério geral 11).
//
//   - lista AGRUPADA (emissor, Operação, destinatário, itens, financeiro), na ordem em que aparecem na tela;
//   - cada pendência diz se BLOQUEIA a emissão (só o que impede a emissão bloqueia) e para onde levar a pessoa
//     ("Ir para o campo"; produto incompleto abre o painel lateral; Operação abre o cadastro);
//   - confere tudo o que a transmissão confere: cenário que o Cerne não emite, CFOP coerente com a direção e o
//     destino, produto aceito pela Operação, classificação fiscal do produto, tributação, limite das mensagens
//     por item e o fechamento do financeiro;
//   - rateio sem categoria financeira é AVISO, não impede a emissão (decisão do dono, 07/12/2026; substitui a
//     presunção 12 de 04/12/2026, em que bloqueava): `apportionment_category`. O resto do rateio (soma, centro,
//     linha repetida) continua impedindo.
// As frases moram no i18n da tela (`languageGB.nfeEmission.issues`); o simulador usa as de PT-BR.
// -----------------------------------------------------------------------------

import { documentNumberProblem, stateRegistrationProblems } from './documentNumberRules';
import { cfopFacts, type FiscalScope } from './fiscalCodeRules';
import { certificateStatus } from './issuerActivation';
import { installmentsSumMatches } from './nfePayable';
import type { ProductFiscalField } from './productFiscalCompleteness';
import type { TaxField } from './taxPrecedence';

/** Cenário que o Cerne não emite (mesmas razões da Operação; ESP-08, regra 12). */
export type NfeUnsupportedReason = 'substitution' | 'import' | 'difal' | 'suframa';

export type NfeIssueGroup = 'issuer' | 'operation' | 'recipient' | 'items' | 'financial';

export const NFE_ISSUE_GROUPS: readonly NfeIssueGroup[] = [
  'issuer',
  'operation',
  'recipient',
  'items',
  'financial',
];

export type NfeIssueCode =
  | 'issuer_missing'
  | 'certificate_missing'
  | 'certificate_expired'
  | 'certificate_expiring'
  | 'series_missing'
  | 'operation_missing'
  | 'operation_inactive'
  | 'operation_unsupported'
  | 'cfop_missing'
  | 'invoice_link_missing'
  | 'order_link_missing'
  | 'note_type_missing'
  | 'payment_missing'
  | 'vehicle_link_missing'
  | 'guide_uf_missing'
  | 'guide_number_missing'
  | 'recipient_missing'
  | 'recipient_document'
  | 'recipient_ie_missing'
  | 'recipient_ie_invalid'
  | 'recipient_email'
  | 'items_empty'
  | 'item_quantity'
  | 'item_price'
  | 'product_not_accepted'
  | 'product_not_issuing'
  | 'product_incomplete'
  | 'tax_missing'
  | 'cfop_direction'
  | 'cfop_scope'
  | 'message_over_limit'
  | 'installments_sum'
  | 'installment_due'
  | 'apportionment'
  | 'apportionment_category';

/** Campos do cabeçalho e do financeiro para onde o "Ir para o campo" leva. */
export type NfeField =
  | 'issuer'
  | 'operation'
  | 'recipient'
  | 'state_registration'
  | 'installments'
  | 'apportionment'
  // 29/12/2026 (front oficial): vínculos exigidos pela Operação, tipo da nota de débito ou crédito e guia.
  | 'ref_nfe'
  | 'order_number'
  | 'note_type'
  | 'payment_type'
  | 'vehicle_plate'
  | 'uf_guide'
  | 'number_guide';

/** Campos do item. */
export type NfeItemField = 'product' | 'quantity' | 'unit_price' | 'cfop' | 'taxes' | 'messages';

export type NfeIssueTarget =
  | { kind: 'field'; field: NfeField }
  | { kind: 'item'; key: string; field: NfeItemField }
  /** Produto incompleto: completa no painel lateral, sem sair da nota (ESP-15, regra 10). */
  | { kind: 'product'; key: string; product_uuid: string }
  /** A causa está na Operação: abre o cadastro dela. */
  | { kind: 'operation'; operation_uuid: string };

export type NfeIssueParams = Record<string, string | number>;

export interface NfeIssue {
  code: NfeIssueCode;
  group: NfeIssueGroup;
  /** Impede a emissão? Os demais são avisos. */
  blocking: boolean;
  target: NfeIssueTarget;
  params: NfeIssueParams;
}

export interface NfePreValidationItem {
  key: string;
  /** Posição do item na nota (base 1). */
  position: number;
  product_uuid: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  /** O tipo do produto é aceito pela Operação? */
  accepted: boolean;
  /** O produto sai com nota? */
  issues_invoice: boolean;
  /** O que falta na classificação fiscal do produto (rótulos já traduzidos). */
  fiscal_missing: string[];
  /** Campos da classificação que faltam (para o painel lateral). */
  fiscal_missing_fields?: ProductFiscalField[];
  /** CFOP que vai na nota (da Operação pelo destino ou alterado à mão). */
  cfop: string | null;
  /** Campos de tributação sem valor (rótulos já traduzidos). */
  tax_missing: string[];
  tax_missing_fields?: TaxField[];
  message_length: number;
  message_over_limit: boolean;
}

export interface NfePreValidationInput {
  /** Data de referência (AAAA-MM-DD). */
  today: string;
  /** Nota complementar (finalidade 2). */
  complementary?: boolean;
  issuer: {
    uuid: string;
    name: string;
    certificate_valid_until: string | null;
    /** Há série padrão ativa? */
    has_series: boolean;
  } | null;
  operation: {
    uuid: string;
    name: string;
    is_enabled: boolean;
    unsupported: NfeUnsupportedReason | null;
    /** Vínculos que a Operação exige (nota de origem, pedido, veículo); sem eles a nota não é emitida. */
    requires?: { invoice: boolean; order: boolean; vehicle: boolean };
  } | null;
  /** Vínculos, tipo da nota e guia informados (29/12/2026). Ausente = nota sem esses campos. */
  links?: {
    ref_nfe: string | null;
    order_number: string | null;
    vehicle_plate: string | null;
    /** A finalidade pede o tipo de débito ou de crédito? */
    note_type_required: boolean;
    note_type: string | null;
    /** `null` = falta escolher; ausente = nota gravada antes de o campo existir (não é pendência). */
    payment_type?: string | null;
    type_guide: string | null;
    uf_guide: string | null;
    number_guide: string | null;
  };
  recipient: {
    name: string;
    document: string | null;
    /** Destinatário no exterior (sem CPF ou CNPJ). */
    foreign: boolean;
    /** Contribuinte do ICMS (precisa de inscrição estadual). */
    contributor: boolean;
    state_registration: string | null;
    email: string | null;
  } | null;
  /** Destino da nota (dentro do estado, outro estado, exterior); `null` sem emissor ou destinatário. */
  scope: FiscalScope | null;
  /** CFOP da Operação para o destino (`null` = a Operação não tem CFOP para este cenário). */
  operation_cfop: string | null;
  items: NfePreValidationItem[];
  financial: {
    generates: boolean;
    /** Total que as parcelas fecham: o total a receber (igual ao da nota quando a regra do ano não soma IBS/CBS). */
    total: number;
    installments: { due_date: string | null; value: number }[];
    /** Recusa do rateio (C-18), já em frase; `null` = fecha. */
    apportionment_problem: string | null;
    /** Linha do rateio sem categoria financeira (aviso, 07/12/2026), já em frase; ausente ou `null` = nenhuma. */
    apportionment_category_warning?: string | null;
  };
}

const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

const issue = (
  code: NfeIssueCode,
  group: NfeIssueGroup,
  target: NfeIssueTarget,
  params: NfeIssueParams = {},
  blocking = true
): NfeIssue => ({ code, group, blocking, target, params });

/**
 * Pendências da nota, agrupadas e na ordem da tela. Vazia = pronta para emitir. Avisos (`blocking: false`) não
 * impedem a emissão.
 */
export function nfePreValidation(input: NfePreValidationInput): NfeIssue[] {
  const issues: NfeIssue[] = [];

  // ---- emissor ----
  if (!input.issuer) {
    issues.push(issue('issuer_missing', 'issuer', { kind: 'field', field: 'issuer' }));
  } else {
    const certificate = certificateStatus(input.issuer.certificate_valid_until, input.today);
    const date = input.issuer.certificate_valid_until ?? '';
    if (certificate.status === 'missing') {
      issues.push(
        issue(
          'certificate_missing',
          'issuer',
          { kind: 'field', field: 'issuer' },
          { issuer: input.issuer.name }
        )
      );
    } else if (certificate.status === 'expired') {
      issues.push(
        issue(
          'certificate_expired',
          'issuer',
          { kind: 'field', field: 'issuer' },
          { issuer: input.issuer.name, date }
        )
      );
    } else if (certificate.status === 'expiring') {
      issues.push(
        issue(
          'certificate_expiring',
          'issuer',
          { kind: 'field', field: 'issuer' },
          { issuer: input.issuer.name, date },
          false
        )
      );
    }
    if (!input.issuer.has_series) {
      issues.push(
        issue(
          'series_missing',
          'issuer',
          { kind: 'field', field: 'issuer' },
          { issuer: input.issuer.name }
        )
      );
    }
  }

  // ---- Operação ----
  if (!input.operation) {
    issues.push(issue('operation_missing', 'operation', { kind: 'field', field: 'operation' }));
  } else if (!input.operation.is_enabled) {
    issues.push(
      issue(
        'operation_inactive',
        'operation',
        { kind: 'field', field: 'operation' },
        { operation: input.operation.name }
      )
    );
  } else if (input.operation.unsupported) {
    issues.push(
      issue(
        'operation_unsupported',
        'operation',
        { kind: 'field', field: 'operation' },
        { operation: input.operation.name, reason: input.operation.unsupported }
      )
    );
  } else if (input.scope && !input.operation_cfop) {
    issues.push(
      issue(
        'cfop_missing',
        'operation',
        { kind: 'operation', operation_uuid: input.operation.uuid },
        { operation: input.operation.name, scope: input.scope }
      )
    );
  }

  // ---- vínculos exigidos, tipo da nota e guia (29/12/2026, front oficial) ----
  const empty = (value: string | null | undefined) => !(value ?? '').trim();
  const requires = input.operation?.requires;
  const links = input.links;
  const operationName = { operation: input.operation?.name ?? '' };
  if (requires?.invoice && empty(links?.ref_nfe)) {
    issues.push(
      issue(
        'invoice_link_missing',
        'operation',
        { kind: 'field', field: 'ref_nfe' },
        operationName
      )
    );
  }
  if (requires?.order && empty(links?.order_number)) {
    issues.push(
      issue(
        'order_link_missing',
        'operation',
        { kind: 'field', field: 'order_number' },
        operationName
      )
    );
  }
  if (links?.note_type_required && empty(links.note_type)) {
    issues.push(
      issue('note_type_missing', 'operation', { kind: 'field', field: 'note_type' }, operationName)
    );
  }
  if (links && links.payment_type !== undefined && empty(links.payment_type)) {
    issues.push(
      issue('payment_missing', 'recipient', { kind: 'field', field: 'payment_type' })
    );
  }
  if (requires?.vehicle && empty(links?.vehicle_plate)) {
    issues.push(
      issue(
        'vehicle_link_missing',
        'recipient',
        { kind: 'field', field: 'vehicle_plate' },
        operationName
      )
    );
  }
  if (links && !empty(links.type_guide)) {
    if (empty(links.uf_guide))
      issues.push(
        issue('guide_uf_missing', 'recipient', { kind: 'field', field: 'uf_guide' })
      );
    if (empty(links.number_guide))
      issues.push(
        issue('guide_number_missing', 'recipient', { kind: 'field', field: 'number_guide' })
      );
  }

  // ---- destinatário ----
  const recipient = input.recipient;
  if (!recipient) {
    issues.push(issue('recipient_missing', 'recipient', { kind: 'field', field: 'recipient' }));
  } else {
    if (!recipient.foreign && documentNumberProblem(recipient.document)) {
      issues.push(
        issue(
          'recipient_document',
          'recipient',
          { kind: 'field', field: 'recipient' },
          { recipient: recipient.name }
        )
      );
    }
    if (recipient.contributor) {
      const registration = (recipient.state_registration ?? '').trim();
      if (!registration) {
        issues.push(
          issue(
            'recipient_ie_missing',
            'recipient',
            { kind: 'field', field: 'state_registration' },
            { recipient: recipient.name }
          )
        );
      } else if (stateRegistrationProblems([registration], true).items[0]) {
        issues.push(
          issue(
            'recipient_ie_invalid',
            'recipient',
            { kind: 'field', field: 'state_registration' },
            { recipient: recipient.name, value: registration }
          )
        );
      }
    }
    if (!(recipient.email ?? '').trim()) {
      issues.push(
        issue(
          'recipient_email',
          'recipient',
          { kind: 'field', field: 'recipient' },
          { recipient: recipient.name },
          false
        )
      );
    }
  }

  // ---- itens ----
  if (input.items.length === 0) {
    issues.push(issue('items_empty', 'items', { kind: 'field', field: 'operation' }));
  }
  for (const item of input.items) {
    const base = { position: item.position, product: item.product_name };
    if (!item.issues_invoice) {
      issues.push(
        issue(
          'product_not_issuing',
          'items',
          { kind: 'item', key: item.key, field: 'product' },
          base
        )
      );
    } else if (!item.accepted) {
      issues.push(
        issue(
          'product_not_accepted',
          'items',
          { kind: 'item', key: item.key, field: 'product' },
          { ...base, operation: input.operation?.name ?? '' }
        )
      );
    }
    if (item.fiscal_missing.length > 0) {
      issues.push(
        issue(
          'product_incomplete',
          'items',
          { kind: 'product', key: item.key, product_uuid: item.product_uuid },
          { ...base, missing: item.fiscal_missing.join(', '), count: item.fiscal_missing.length }
        )
      );
    }
    // A complementar leva só o valor a mais: quantidade e preço podem ir zerados (29/12/2026, front oficial).
    if (!input.complementary && !(Number(item.quantity) > 0)) {
      issues.push(
        issue('item_quantity', 'items', { kind: 'item', key: item.key, field: 'quantity' }, base)
      );
    }
    if (!input.complementary && !(Number(item.unit_price) > 0)) {
      issues.push(
        issue('item_price', 'items', { kind: 'item', key: item.key, field: 'unit_price' }, base)
      );
    }
    if (item.cfop && input.scope) {
      const facts = cfopFacts(item.cfop);
      if (facts && facts.direction !== 'saida') {
        issues.push(
          issue(
            'cfop_direction',
            'items',
            { kind: 'item', key: item.key, field: 'cfop' },
            { ...base, cfop: item.cfop }
          )
        );
      } else if (facts && facts.scope !== input.scope) {
        issues.push(
          issue(
            'cfop_scope',
            'items',
            { kind: 'item', key: item.key, field: 'cfop' },
            { ...base, cfop: item.cfop, scope: input.scope, expected: input.operation_cfop ?? '' }
          )
        );
      }
    }
    if (item.tax_missing.length > 0) {
      issues.push(
        issue(
          'tax_missing',
          'items',
          { kind: 'item', key: item.key, field: 'taxes' },
          { ...base, fields: item.tax_missing.join(', '), count: item.tax_missing.length }
        )
      );
    }
    if (item.message_over_limit) {
      issues.push(
        issue(
          'message_over_limit',
          'items',
          { kind: 'item', key: item.key, field: 'messages' },
          { ...base, length: item.message_length }
        )
      );
    }
  }

  // ---- financeiro ----
  if (input.financial.generates) {
    const missingDue = input.financial.installments.findIndex((i) => !i.due_date);
    if (missingDue >= 0) {
      issues.push(
        issue(
          'installment_due',
          'financial',
          { kind: 'field', field: 'installments' },
          { position: missingDue + 1 }
        )
      );
    }
    const sum = round2(
      input.financial.installments.reduce((acc, i) => acc + (Number(i.value) || 0), 0)
    );
    const diff = round2(round2(input.financial.total) - sum);
    const count = input.financial.installments.length;
    if (count === 0 || !installmentsSumMatches(sum, count, round2(input.financial.total))) {
      issues.push(
        issue(
          'installments_sum',
          'financial',
          { kind: 'field', field: 'installments' },
          { sum, total: round2(input.financial.total), diff }
        )
      );
    }
    if (input.financial.apportionment_problem) {
      issues.push(
        issue(
          'apportionment',
          'financial',
          { kind: 'field', field: 'apportionment' },
          { problem: input.financial.apportionment_problem }
        )
      );
    }
    if (input.financial.apportionment_category_warning) {
      issues.push(
        issue(
          'apportionment_category',
          'financial',
          { kind: 'field', field: 'apportionment' },
          { problem: input.financial.apportionment_category_warning },
          false
        )
      );
    }
  }

  return issues;
}

export const blockingIssues = (issues: readonly NfeIssue[]) => issues.filter((i) => i.blocking);

export const canTransmit = (issues: readonly NfeIssue[]) => blockingIssues(issues).length === 0;

/** Pendências por grupo, na ordem da tela; grupo sem pendência não aparece. */
export function groupIssues(
  issues: readonly NfeIssue[]
): { group: NfeIssueGroup; issues: NfeIssue[] }[] {
  return NFE_ISSUE_GROUPS.map((group) => ({
    group,
    issues: issues.filter((i) => i.group === group),
  })).filter((g) => g.issues.length > 0);
}

/** Textos das pendências (do i18n da tela; o simulador usa os de PT-BR). Marcas `{nome}` = `params`. */
export type NfeIssueTexts = Record<NfeIssueCode, string>;

/** Textos das marcas que não são o próprio valor (destino, razão do cenário indisponível). */
export interface NfeIssueValueTexts {
  scope: Record<FiscalScope, string>;
  unsupported: Record<NfeUnsupportedReason, string>;
  /** Formata data AAAA-MM-DD e dinheiro para a frase. */
  date: (ymd: string) => string;
  money: (value: number) => string;
}

/** A frase da pendência (a mesma na tela e no simulador). */
export function nfeIssueMessage(
  item: Pick<NfeIssue, 'code' | 'params'>,
  texts: NfeIssueTexts,
  values: NfeIssueValueTexts
): string {
  const params: Record<string, string> = {};
  for (const [key, raw] of Object.entries(item.params)) {
    if (key === 'scope') params[key] = values.scope[raw as FiscalScope] ?? String(raw);
    else if (key === 'reason')
      params[key] = values.unsupported[raw as NfeUnsupportedReason] ?? String(raw);
    else if (key === 'date') params[key] = values.date(String(raw));
    else if (key === 'sum' || key === 'total' || key === 'diff')
      params[key] = values.money(Number(raw));
    else params[key] = String(raw);
  }
  return texts[item.code].replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? params[name] : whole
  );
}
