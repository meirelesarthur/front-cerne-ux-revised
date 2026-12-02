// src/pages/Administrativo/Solicitacao/prototype/quotationSendContacts.test.ts — Onda 3 (01/12/2026).

import { describe, expect, it } from 'vitest';

import { languagePtBr } from '@/constants/languages/languagePtBr';

import {
  buildQuotationEmailMessage,
  buildQuotationSendContacts,
  emailRecipientsOf,
  hasUsableEmail,
  hasUsablePhone,
  toggleEmailRecipient,
} from './quotationSendContacts';

const provider = {
  name: 'AgroVale Distribuidora',
  email: 'cotacao@agrovale.test',
  cellphone: null,
  phone: '(34) 3311-4400',
  sellers: [
    { uuid: 's-1', name: 'Renata Prado', email: 'renata@agrovale.test', phone: '(34) 99701-2233' },
    { uuid: 's-2', name: 'Otávio Reis', email: null, phone: '(34) 99702-4455' },
    { uuid: 's-3', name: 'Lúcia Moraes', email: 'lucia@agrovale.test', phone: null },
  ],
};

describe('hasUsableEmail e hasUsablePhone', () => {
  it('e-mail precisa ter formato de e-mail', () => {
    expect(hasUsableEmail('a@b.test')).toBe(true);
    expect(hasUsableEmail('  ')).toBe(false);
    expect(hasUsableEmail('sem-arroba')).toBe(false);
    expect(hasUsableEmail(null)).toBe(false);
  });

  it('telefone precisa de DDD + número (10 ou 11 dígitos)', () => {
    expect(hasUsablePhone('(34) 99701-2233')).toBe(true);
    expect(hasUsablePhone('(34) 3311-4400')).toBe(true);
    expect(hasUsablePhone('99701-2233')).toBe(false);
    expect(hasUsablePhone(null)).toBe(false);
  });
});

describe('buildQuotationSendContacts', () => {
  const contacts = buildQuotationSendContacts(provider);

  it('lista o fornecedor primeiro e depois cada vendedor', () => {
    expect(contacts.map((c) => [c.key, c.kind, c.name])).toEqual([
      ['provider', 'provider', 'AgroVale Distribuidora'],
      ['s-1', 'seller', 'Renata Prado'],
      ['s-2', 'seller', 'Otávio Reis'],
      ['s-3', 'seller', 'Lúcia Moraes'],
    ]);
  });

  it('sem celular, o fornecedor usa o telefone', () => {
    expect(contacts[0].phone).toBe('(34) 3311-4400');
    expect(contacts[0].canWhatsApp).toBe(true);
  });

  it('sem e-mail não recebe e-mail; sem telefone não recebe WhatsApp', () => {
    expect(contacts[2]).toMatchObject({ canEmail: false, canWhatsApp: true });
    expect(contacts[3]).toMatchObject({ canEmail: true, canWhatsApp: false });
  });

  it('sem fornecedor não há contatos', () => {
    expect(buildQuotationSendContacts(null)).toEqual([]);
  });
});

describe('seleção para o e-mail', () => {
  const contacts = buildQuotationSendContacts(provider);

  it('marca e desmarca contatos com e-mail', () => {
    const one = toggleEmailRecipient([], contacts[0]);
    const two = toggleEmailRecipient(one, contacts[1]);
    expect(two).toEqual(['provider', 's-1']);
    expect(toggleEmailRecipient(two, contacts[0])).toEqual(['s-1']);
  });

  it('contato sem e-mail não pode ser marcado', () => {
    expect(toggleEmailRecipient([], contacts[2])).toEqual([]);
  });

  it('destinatários são só os marcados com e-mail, na ordem da lista', () => {
    expect(emailRecipientsOf(contacts, ['s-3', 's-2', 'provider'])).toEqual([
      { name: 'AgroVale Distribuidora', email: 'cotacao@agrovale.test' },
      { name: 'Lúcia Moraes', email: 'lucia@agrovale.test' },
    ]);
  });
});

describe('buildQuotationEmailMessage', () => {
  const whatsApp = languagePtBr.BR.requestQuotations.requestQuotation.whatsApp;

  it('leva o link e a regra da senha, sem escrever a senha', () => {
    const { subject, body } = buildQuotationEmailMessage(
      { purchaseCode: '0022', formUrl: 'https://cerne.test/orcamento/demo-22-4', creatorName: 'Carlos Menezes' },
      whatsApp
    );
    expect(subject).toBe('Solicitação de orçamento — 0022');
    expect(body).toContain('https://cerne.test/orcamento/demo-22-4');
    expect(body).toContain(whatsApp.passwordNotice);
    expect(body).not.toContain('7143');
    expect(body.endsWith('Carlos Menezes')).toBe(true);
  });
});
