// src/utils/supplierRecordRules.ts
// -----------------------------------------------------------------------------
// Regras PURAS da ficha do fornecedor com abas (decisão do dono de 08/12/2026: ficha no padrão do projeto, a mesma
// para detalhe, edição e criação). Portável: não depende de tela nem de mock. A tela e o simulador
// (`mocks/dev-api/handlers/suppliersDemo.ts`) recusam o mesmo, pelo mesmo código de problema.
//
// Abas: Geral · Endereços e contatos · Condições comerciais · Produtos fornecidos · Cotações e ordens · Dados
// bancários · Histórico. "Produtos fornecidos" é a visão inversa do vínculo produto ↔ fornecedor da ficha do produto
// (D-50): a mesma fonte, só de leitura aqui. Regra do dono: NENHUMA ABA VISÍVEL VAZIA — no detalhe, a aba sem conteúdo
// some (`supplierRecordTabs`); na edição e na criação aparecem as abas que a pessoa preenche.
// -----------------------------------------------------------------------------

import { isValidCnpj, isValidCpf, onlyDigits } from '@/utils/masks/document';

export type SupplierPerson = 'PJ' | 'PF';
export type SupplierTaxRegime = 'simples' | 'presumido' | 'real' | 'mei' | 'produtor_rural' | 'pessoa_fisica';
export type SupplierCategory = 'insumos' | 'pecas' | 'combustivel' | 'maquinas' | 'servicos' | 'frete' | 'veterinaria';
export type SupplierFreight = 'CIF' | 'FOB';
export type SupplierAddressKind = 'sede' | 'entrega' | 'cobranca';
export type SupplierAccountKind = 'corrente' | 'poupanca';
export type SupplierPixKind = 'documento' | 'email' | 'telefone' | 'aleatoria';

export const SUPPLIER_TAX_REGIMES: readonly SupplierTaxRegime[] = [
  'simples',
  'presumido',
  'real',
  'mei',
  'produtor_rural',
  'pessoa_fisica',
];
export const SUPPLIER_CATEGORIES: readonly SupplierCategory[] = [
  'insumos',
  'pecas',
  'combustivel',
  'maquinas',
  'servicos',
  'frete',
  'veterinaria',
];
export const SUPPLIER_FREIGHTS: readonly SupplierFreight[] = ['CIF', 'FOB'];
export const SUPPLIER_ADDRESS_KINDS: readonly SupplierAddressKind[] = ['sede', 'entrega', 'cobranca'];
export const SUPPLIER_ACCOUNT_KINDS: readonly SupplierAccountKind[] = ['corrente', 'poupanca'];
export const SUPPLIER_PIX_KINDS: readonly SupplierPixKind[] = ['documento', 'email', 'telefone', 'aleatoria'];

export interface SupplierAddress {
  key: string;
  kind: SupplierAddressKind;
  zip: string | null;
  street: string | null;
  number: string | null;
  district: string | null;
  city: string | null;
  /** UF (2 letras). */
  state: string | null;
}

export interface SupplierContact {
  key: string;
  name: string | null;
  /** Cargo (ex.: Vendedor, Financeiro). */
  role: string | null;
  email: string | null;
  phone: string | null;
  /** O contato que recebe o link de cotação (um só por fornecedor). */
  receives_quotation: boolean;
}

export interface SupplierCommercial {
  /** Condição de pagamento padrão (ex.: "30/60 dias"). */
  payment_terms: string | null;
  /** Prazo médio de entrega, em dias. */
  lead_time_days: number | null;
  freight: SupplierFreight | null;
  /** Pedido mínimo, em reais. */
  minimum_order: number | null;
  /** Padrão do "Aceita fornecimento parcial": pré-preenche a proposta do fornecedor na cotação. */
  accepts_partial: boolean;
}

export interface SupplierBankAccount {
  key: string;
  bank: string | null;
  agency: string | null;
  account: string | null;
  kind: SupplierAccountKind;
  pix_kind: SupplierPixKind | null;
  pix_key: string | null;
  /** A conta usada nos pagamentos (uma só). */
  is_default: boolean;
}

export interface SupplierRecordData {
  code: string | null;
  /** Razão social (pessoa jurídica) ou nome completo (pessoa física). */
  name: string;
  /** Nome fantasia (ou apelido). */
  nickname: string | null;
  person: SupplierPerson;
  /** CNPJ ou CPF, com máscara. */
  document: string | null;
  /** Inscrição estadual; `null` com `state_registration_exempt` = isento. */
  state_registration: string | null;
  state_registration_exempt: boolean;
  tax_regime: SupplierTaxRegime | null;
  is_enabled: boolean;
  categories: SupplierCategory[];
  email: string | null;
  phone: string | null;
  addresses: SupplierAddress[];
  contacts: SupplierContact[];
  commercial: SupplierCommercial;
  bank_accounts: SupplierBankAccount[];
}

export const EMPTY_SUPPLIER_COMMERCIAL: SupplierCommercial = {
  payment_terms: null,
  lead_time_days: null,
  freight: null,
  minimum_order: null,
  accepts_partial: false,
};

export const EMPTY_SUPPLIER_RECORD: SupplierRecordData = {
  code: null,
  name: '',
  nickname: null,
  person: 'PJ',
  document: null,
  state_registration: null,
  state_registration_exempt: false,
  tax_regime: null,
  is_enabled: true,
  categories: [],
  email: null,
  phone: null,
  addresses: [],
  contacts: [],
  commercial: { ...EMPTY_SUPPLIER_COMMERCIAL },
  bank_accounts: [],
};

// ---- abas -----------------------------------------------------------------------------------------------------

export type SupplierRecordTab = 'general' | 'contacts' | 'commercial' | 'products' | 'purchases' | 'bank' | 'history';

export const SUPPLIER_RECORD_TABS: readonly SupplierRecordTab[] = [
  'general',
  'contacts',
  'commercial',
  'products',
  'purchases',
  'bank',
  'history',
];

/** O que cada aba de leitura tem para mostrar (contagens que vêm do detalhe). */
export interface SupplierTabContent {
  products: number;
  /** Propostas pedidas + ordens do fornecedor. */
  purchases: number;
  history: number;
}

const hasCommercial = (c: SupplierCommercial) =>
  !!c.payment_terms || c.lead_time_days !== null || !!c.freight || c.minimum_order !== null || c.accepts_partial;

/**
 * As abas da ficha. Detalhe (`view`): só as que têm conteúdo — nenhuma aba visível vazia (regra do dono). Edição:
 * as que a pessoa preenche e as de leitura que têm conteúdo. Criação: só as que a pessoa preenche (os vínculos
 * com produtos nascem na ficha do produto; cotações, ordens e histórico ainda não existem).
 */
export function supplierRecordTabs(
  mode: 'view' | 'edit' | 'create',
  data: SupplierRecordData,
  content: SupplierTabContent
): SupplierRecordTab[] {
  const editable: SupplierRecordTab[] = ['general', 'contacts', 'commercial', 'bank'];
  if (mode === 'create') return editable;
  const filled: Record<SupplierRecordTab, boolean> = {
    general: true,
    contacts: mode === 'edit' || data.addresses.length > 0 || data.contacts.length > 0,
    commercial: mode === 'edit' || hasCommercial(data.commercial),
    products: content.products > 0,
    purchases: content.purchases > 0,
    bank: mode === 'edit' || data.bank_accounts.length > 0,
    history: content.history > 0,
  };
  return SUPPLIER_RECORD_TABS.filter((tab) => filled[tab]);
}

// ---- conferência ----------------------------------------------------------------------------------------------

export type SupplierRecordProblem =
  | 'required'
  | 'invalid_document'
  | 'invalid_email'
  | 'invalid_state'
  | 'not_positive'
  | 'negative'
  | 'one_quotation_contact'
  | 'quotation_contact_channel'
  | 'one_default_account'
  | 'pix_key_required';

export type SupplierRecordProblems = Record<string, SupplierRecordProblem>;

const blank = (value: string | null | undefined) => !value || !value.trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATES = new Set(
  'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
);

/** CNPJ para pessoa jurídica, CPF para pessoa física (dígitos verificadores conferidos). */
export function isValidSupplierDocument(person: SupplierPerson, document: string | null | undefined): boolean {
  const digits = onlyDigits(document ?? '');
  return person === 'PJ' ? digits.length === 14 && isValidCnpj(digits) : digits.length === 11 && isValidCpf(digits);
}

/** A aba onde o problema aparece, pela chave do campo. */
export function supplierProblemTab(key: string): SupplierRecordTab {
  if (key.startsWith('addresses.') || key.startsWith('contacts')) return 'contacts';
  if (key.startsWith('commercial.')) return 'commercial';
  if (key.startsWith('bank_accounts')) return 'bank';
  return 'general';
}

export function supplierTabProblemCounts(keys: string[]): Partial<Record<SupplierRecordTab, number>> {
  const counts: Partial<Record<SupplierRecordTab, number>> = {};
  for (const key of keys) {
    const tab = supplierProblemTab(key);
    counts[tab] = (counts[tab] ?? 0) + 1;
  }
  return counts;
}

export function firstSupplierTabWithProblem(keys: string[]): SupplierRecordTab | null {
  const tabs = new Set(keys.map(supplierProblemTab));
  return SUPPLIER_RECORD_TABS.find((tab) => tabs.has(tab)) ?? null;
}

/** Confere a ficha inteira: chave do campo → problema. */
export function supplierRecordProblems(data: SupplierRecordData): SupplierRecordProblems {
  const problems: SupplierRecordProblems = {};
  if (blank(data.name)) problems.name = 'required';
  if (blank(data.document)) problems.document = 'required';
  else if (!isValidSupplierDocument(data.person, data.document)) problems.document = 'invalid_document';
  if (!data.tax_regime) problems.tax_regime = 'required';
  if (data.person === 'PJ' && !data.state_registration_exempt && blank(data.state_registration)) {
    problems.state_registration = 'required';
  }
  if (data.categories.length === 0) problems.categories = 'required';
  if (!blank(data.email) && !EMAIL.test((data.email as string).trim())) problems.email = 'invalid_email';

  data.addresses.forEach((address, index) => {
    const at = `addresses.${index}`;
    if (blank(address.street)) problems[`${at}.street`] = 'required';
    if (blank(address.city)) problems[`${at}.city`] = 'required';
    if (blank(address.state)) problems[`${at}.state`] = 'required';
    else if (!STATES.has((address.state as string).trim().toUpperCase())) problems[`${at}.state`] = 'invalid_state';
  });

  data.contacts.forEach((contact, index) => {
    const at = `contacts.${index}`;
    if (blank(contact.name)) problems[`${at}.name`] = 'required';
    if (!blank(contact.email) && !EMAIL.test((contact.email as string).trim())) problems[`${at}.email`] = 'invalid_email';
    // Quem recebe o link de cotação precisa de um canal: e-mail ou telefone.
    if (contact.receives_quotation && blank(contact.email) && blank(contact.phone)) {
      problems[`${at}.email`] = 'quotation_contact_channel';
    }
  });
  if (data.contacts.length > 0 && data.contacts.filter((c) => c.receives_quotation).length !== 1) {
    problems['contacts.quotation'] = 'one_quotation_contact';
  }

  const { commercial } = data;
  if (commercial.lead_time_days !== null && commercial.lead_time_days <= 0) {
    problems['commercial.lead_time_days'] = 'not_positive';
  }
  if (commercial.minimum_order !== null && commercial.minimum_order < 0) {
    problems['commercial.minimum_order'] = 'negative';
  }

  data.bank_accounts.forEach((account, index) => {
    const at = `bank_accounts.${index}`;
    if (blank(account.bank)) problems[`${at}.bank`] = 'required';
    if (blank(account.agency)) problems[`${at}.agency`] = 'required';
    if (blank(account.account)) problems[`${at}.account`] = 'required';
    if (account.pix_kind && blank(account.pix_key)) problems[`${at}.pix_key`] = 'pix_key_required';
  });
  if (data.bank_accounts.length > 0 && data.bank_accounts.filter((a) => a.is_default).length !== 1) {
    problems['bank_accounts.default'] = 'one_default_account';
  }
  return problems;
}

/** A ficha como se grava: textos sem espaços nas pontas, UF em maiúsculas, isento sem inscrição. */
export function normalizeSupplierRecord(data: SupplierRecordData): SupplierRecordData {
  const text = (value: string | null | undefined) => (blank(value) ? null : (value as string).trim());
  return {
    ...data,
    name: data.name.trim(),
    nickname: text(data.nickname),
    document: text(data.document),
    state_registration: data.state_registration_exempt || data.person === 'PF' ? null : text(data.state_registration),
    state_registration_exempt: data.person === 'PF' ? false : data.state_registration_exempt,
    email: text(data.email),
    phone: text(data.phone),
    addresses: data.addresses.map((a) => ({
      ...a,
      zip: text(a.zip),
      street: text(a.street),
      number: text(a.number),
      district: text(a.district),
      city: text(a.city),
      state: text(a.state)?.toUpperCase() ?? null,
    })),
    contacts: data.contacts.map((c) => ({
      ...c,
      name: text(c.name),
      role: text(c.role),
      email: text(c.email),
      phone: text(c.phone),
    })),
    commercial: { ...data.commercial, payment_terms: text(data.commercial.payment_terms) },
    bank_accounts: data.bank_accounts.map((b) => ({
      ...b,
      bank: text(b.bank),
      agency: text(b.agency),
      account: text(b.account),
      pix_key: b.pix_kind ? text(b.pix_key) : null,
    })),
  };
}

/** Cidade/UF do endereço principal (a sede; sem sede, o primeiro), para a lista. */
export function supplierMainCity(data: Pick<SupplierRecordData, 'addresses'>): string | null {
  const main = data.addresses.find((a) => a.kind === 'sede') ?? data.addresses[0];
  if (!main?.city) return null;
  return main.state ? `${main.city}/${main.state}` : main.city;
}

// ---- cotações e ordens ----------------------------------------------------------------------------------------

export interface SupplierPurchaseStats {
  /** Cotações em que o fornecedor foi convidado. */
  invited: number;
  /** Propostas respondidas. */
  answered: number;
  /** Propostas que viraram ordem. */
  won: number;
  open_orders: number;
  concluded_orders: number;
  /** Entregas concluídas dentro da previsão / entregas concluídas com previsão. */
  on_time: number;
  deliveries: number;
}

/** Taxa de vitória: propostas que viraram ordem ÷ propostas respondidas (0 a 100; `null` sem resposta). */
export function supplierWinRate(stats: Pick<SupplierPurchaseStats, 'answered' | 'won'>): number | null {
  return stats.answered > 0 ? Math.round((stats.won / stats.answered) * 100) : null;
}

/** Entregas no prazo, em % (`null` sem entrega concluída com previsão). */
export function supplierOnTimeRate(stats: Pick<SupplierPurchaseStats, 'on_time' | 'deliveries'>): number | null {
  return stats.deliveries > 0 ? Math.round((stats.on_time / stats.deliveries) * 100) : null;
}

// ---- documentos fictícios -------------------------------------------------------------------------------------

const cnpjDigit = (digits: number[]) => {
  const weights = digits.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const rest = digits.reduce((sum, digit, index) => sum + digit * weights[index], 0) % 11;
  return rest < 2 ? 0 : 11 - rest;
};

/** CNPJ com máscara e os dígitos verificadores certos, a partir dos 12 primeiros dígitos (dados fictícios). */
export function cnpjWithCheckDigits(base12: string): string {
  const digits = onlyDigits(base12).slice(0, 12).split('').map(Number);
  const first = cnpjDigit(digits);
  const second = cnpjDigit([...digits, first]);
  const d = [...digits, first, second].join('');
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

const cpfDigit = (digits: number[]) => {
  const start = digits.length + 1;
  const rest = (digits.reduce((sum, digit, index) => sum + digit * (start - index), 0) * 10) % 11;
  return rest === 10 ? 0 : rest;
};

/** CPF com máscara e os dígitos verificadores certos, a partir dos 9 primeiros dígitos (dados fictícios). */
export function cpfWithCheckDigits(base9: string): string {
  const digits = onlyDigits(base9).slice(0, 9).split('').map(Number);
  const first = cpfDigit(digits);
  const second = cpfDigit([...digits, first]);
  const d = [...digits, first, second].join('');
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}
