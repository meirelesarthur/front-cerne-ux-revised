// src/pages/Administrativo/Solicitacao/prototype/quotationSendContacts.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (Onda 3, reunião de Suprimentos de 01/12/2026) — regras do modal
// "Enviar cotação a <fornecedor>" (`QuotationSendDialog.tsx`):
//   - contatos = o fornecedor (contato principal) + cada vendedor dele;
//   - e-mail só para contato com e-mail válido (sem e-mail, a caixa fica travada);
//   - WhatsApp só para contato com telefone (sem telefone, sem botão de WhatsApp);
//   - o e-mail vai de uma vez para os contatos marcados, com o MESMO link;
//   - a mensagem do e-mail avisa a regra da senha (4 primeiros dígitos do
//     CNPJ/CPF do fornecedor), sem escrever a senha.
// Util PURO (sem React, sem `window`).
// -----------------------------------------------------------------------------

import type { RequestQuotationProviderRef } from '@/@types/v2/RequestQuotations';

export type QuotationSendContactKind = 'provider' | 'seller';

export interface QuotationSendContact {
  /** `provider` para o fornecedor; o uuid do vendedor para os demais. */
  key: string;
  kind: QuotationSendContactKind;
  name: string;
  phone: string | null;
  email: string | null;
  canEmail: boolean;
  canWhatsApp: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** E-mail preenchido e com formato de e-mail. */
export function hasUsableEmail(email: string | null | undefined): boolean {
  return EMAIL_PATTERN.test((email ?? '').trim());
}

/** Telefone com DDD (10 ou 11 dígitos, sem o 55). */
export function hasUsablePhone(phone: string | null | undefined): boolean {
  const digits = (phone ?? '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 11;
}

function contactOf(
  key: string,
  kind: QuotationSendContactKind,
  name: string | null | undefined,
  phone: string | null | undefined,
  email: string | null | undefined
): QuotationSendContact {
  const cleanEmail = (email ?? '').trim() || null;
  const cleanPhone = (phone ?? '').trim() || null;
  return {
    key,
    kind,
    name: (name ?? '').trim() || '—',
    phone: cleanPhone,
    email: cleanEmail,
    canEmail: hasUsableEmail(cleanEmail),
    canWhatsApp: hasUsablePhone(cleanPhone),
  };
}

/** Fornecedor (celular ou, sem ele, telefone) e cada vendedor, nessa ordem. */
export function buildQuotationSendContacts(
  provider: Pick<RequestQuotationProviderRef, 'name' | 'email' | 'cellphone' | 'phone' | 'sellers'> | null | undefined
): QuotationSendContact[] {
  if (!provider) return [];
  return [
    contactOf('provider', 'provider', provider.name, provider.cellphone ?? provider.phone ?? null, provider.email),
    ...(provider.sellers ?? []).map((seller) => contactOf(seller.uuid, 'seller', seller.name, seller.phone, seller.email)),
  ];
}

/** Marca ou desmarca o contato para o e-mail; contato sem e-mail nunca entra. */
export function toggleEmailRecipient(selected: string[], contact: QuotationSendContact): string[] {
  if (selected.includes(contact.key)) return selected.filter((key) => key !== contact.key);
  if (!contact.canEmail) return selected;
  return [...selected, contact.key];
}

/** Destinatários do e-mail: os marcados que têm e-mail, na ordem da lista. */
export function emailRecipientsOf(
  contacts: QuotationSendContact[],
  selected: string[]
): { name: string; email: string }[] {
  return contacts
    .filter((contact) => contact.canEmail && selected.includes(contact.key))
    .map((contact) => ({ name: contact.name, email: contact.email as string }));
}

export interface QuotationEmailTexts {
  messageTitle: string;
  invitationText: string;
  formLinkLabel: string;
  passwordNotice: string;
  fillInstructions: string;
  regardsLabel: string;
}

/**
 * Assunto e corpo do e-mail (um só para todos os contatos marcados; o link é o
 * mesmo). No protótipo o simulador só registra o envio; no sistema real o
 * servidor manda este texto (ver doc `cotacao-publica-fornecedor.md`).
 */
export function buildQuotationEmailMessage(
  input: { purchaseCode: string | null; formUrl: string; creatorName: string | null },
  text: QuotationEmailTexts
): { subject: string; body: string } {
  const subject = input.purchaseCode ? `${text.messageTitle} — ${input.purchaseCode}` : text.messageTitle;
  const body = [
    text.invitationText,
    `${text.formLinkLabel} ${input.formUrl}`,
    text.passwordNotice,
    text.fillInstructions,
    `${text.regardsLabel}\n${input.creatorName ?? ''}`.trim(),
  ].join('\n\n');
  return { subject, body };
}
