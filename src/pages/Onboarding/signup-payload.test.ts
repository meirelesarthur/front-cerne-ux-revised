// F5 — `buildSignupPayload`: mapeamento `OnboardingOrder → selection`, PF/PJ pelo documento,
// `cityIbge`, honeypot `website:""` SEMPRE presente, senha nunca no rascunho.
import { describe, expect, it } from 'vitest';

import { buildSignupPayload, orderToSelection, toDraft } from './signup-payload';
import {
  EMPTY_CONTRACTOR,
  EMPTY_DRAFT,
  personTypeFromDocument,
  type AccountData,
  type ContractorData,
} from './types';

import type { OnboardingOrder } from '@/pages/Planos/Contratacao/order';

const order = (over: Partial<OnboardingOrder> = {}): OnboardingOrder => ({
  plan: 'Deluxe',
  unit: 'cab',
  size: 1200,
  users: 8,
  base: 1000,
  seatsIncluded: 5,
  extraSeats: 3,
  extraSeatsTotal: 150,
  modules: [{ key: 'fiscal', name: 'Fiscal', price: 99 }],
  consult: null,
  billing: 'monthly',
  softwareMonth: 1898,
  totalMonth: 1898,
  chargeNow: 1898,
  ...over,
});

const account: AccountData = {
  name: ' Maria Produtora ',
  email: ' Maria@Exemplo.com.br ',
  password: 'Senha2026',
  passwordConfirmation: 'Senha2026',
};

const contractor: ContractorData = {
  ...EMPTY_CONTRACTOR,
  document: '12.345.678/0001-95',
  legalName: 'Agropecuária Santa Fé Ltda',
  tradeName: '',
  cellphone: '(65) 99999-0000',
  zip: '78000-000',
  street: 'Rodovia MT-010, km 12',
  number: 'S/N',
  cityIbge: '5103403',
  cityLabel: 'Cuiabá — MT',
};

const consents = { termsVersion: '2026-10-30', privacyVersion: '2026-10-30', marketing: false };

describe('orderToSelection', () => {
  it('cabeças: plan→tier, unit→measure, size→heads, modules por chave, consult null', () => {
    expect(orderToSelection(order(), '2026-10-28-ref')).toEqual({
      tier: 'Deluxe',
      measure: 'cab',
      heads: 1200,
      users: 8,
      modules: ['fiscal'],
      consult: null,
      billingCycle: 'monthly',
      catalogVersion: '2026-10-28-ref',
      expectedTotalMonth: 1898,
    });
  });

  it('hectares: size→hectares (sem heads); mista: heads=size e hectares=sizeHa', () => {
    const ha = orderToSelection(order({ unit: 'ha', size: 900 }));
    expect(ha.hectares).toBe(900);
    expect(ha).not.toHaveProperty('heads');

    const mix = orderToSelection(order({ unit: 'mix', size: 1200, sizeHa: 900 }));
    expect(mix).toMatchObject({ measure: 'mix', heads: 1200, hectares: 900 });
  });

  it('consult.key, billing anual e total reconfirmado (QUOTE_CHANGED)', () => {
    const s = orderToSelection(
      order({ consult: { key: 'basic', name: 'Básico', price: 100 }, billing: 'annual' }),
      undefined,
      2000
    );
    expect(s).toMatchObject({ consult: 'basic', billingCycle: 'annual', expectedTotalMonth: 2000 });
    expect(s).not.toHaveProperty('catalogVersion');
  });
});

describe('buildSignupPayload', () => {
  const payload = buildSignupPayload({
    order: order(),
    catalogVersion: 'v1',
    account,
    contractor,
    consents,
  });

  it('honeypot `website` é SEMPRE "" e não há captchaToken sem token', () => {
    expect(payload.website).toBe('');
    expect(JSON.parse(JSON.stringify(payload))).toHaveProperty('website', '');
    expect(payload).not.toHaveProperty('captchaToken');
  });

  it('captchaToken só quando informado', () => {
    expect(
      buildSignupPayload({ order: order(), account, contractor, consents, captchaToken: 'tok' })
        .captchaToken
    ).toBe('tok');
  });

  it('conta normalizada e confirmação enviada; contactName padrão = nome da conta', () => {
    expect(payload.account).toEqual({
      name: 'Maria Produtora',
      email: 'maria@exemplo.com.br',
      password: 'Senha2026',
      passwordConfirmation: 'Senha2026',
    });
    expect(payload.contractor.contactName).toBe('Maria Produtora');
  });

  it('contratante: documento e cityIbge; opcionais vazios viram null; sem e-mail de contato', () => {
    expect(payload.contractor).toMatchObject({
      document: '12.345.678/0001-95',
      legalName: 'Agropecuária Santa Fé Ltda',
      tradeName: null,
      phone: null,
      cellphone: '(65) 99999-0000',
    });
    expect(payload.contractor.address).toEqual({
      zip: '78000-000',
      street: 'Rodovia MT-010, km 12',
      number: 'S/N',
      complement: null,
      district: null,
      cityIbge: '5103403',
    });
    expect(payload.contractor).not.toHaveProperty('contactEmail');
  });

  it('consents com as versões do legal e marketing separado', () => {
    expect(payload.consents).toEqual(consents);
    expect(
      buildSignupPayload({
        order: order(),
        account,
        contractor,
        consents: { ...consents, marketing: true },
      }).consents.marketing
    ).toBe(true);
  });
});

describe('personTypeFromDocument', () => {
  it('11 dígitos = PF; 14 = PJ; outro = null', () => {
    expect(personTypeFromDocument('123.456.789-09')).toBe('pf');
    expect(personTypeFromDocument('12.345.678/0001-95')).toBe('pj');
    expect(personTypeFromDocument('123')).toBeNull();
  });
});

describe('toDraft — LGPD: só plano, nome e e-mail no rascunho', () => {
  it('documento, celular, telefone e endereço NÃO vão ao rascunho', () => {
    const full = {
      ...EMPTY_DRAFT,
      step: 'contractor' as const,
      order: order(),
      account: { name: 'Maria', email: 'maria@exemplo.com.br' },
      marketing: true,
      contractor: { ...contractor, phone: '(65) 3333-0000' },
    };
    const serialized = JSON.stringify(toDraft(full));

    for (const secret of [
      '12.345.678/0001-95',
      '(65) 99999-0000',
      '(65) 3333-0000',
      '78000-000',
      'Rodovia MT-010',
      'S/N',
      '5103403',
      'Santa Fé',
    ]) {
      expect(serialized).not.toContain(secret);
    }
    const parsed = JSON.parse(serialized);
    expect(parsed.contractor).toEqual(EMPTY_CONTRACTOR);
    expect(parsed.marketing).toBe(false);
    expect(parsed.order.plan).toBe('Deluxe');
    expect(parsed.account).toEqual({ name: 'Maria', email: 'maria@exemplo.com.br' });
  });
});

describe('toDraft — nada sensível no rascunho', () => {
  it('remove qualquer senha/confirmação mesmo que o objeto as carregue', () => {
    const dirty = { ...EMPTY_DRAFT, account: { ...account } } as unknown as typeof EMPTY_DRAFT;
    const serialized = JSON.stringify(toDraft(dirty));
    expect(serialized).not.toContain('Senha2026');
    expect(serialized).not.toContain('password');
    expect(JSON.parse(serialized).account).toEqual({ name: account.name, email: account.email });
  });
});
