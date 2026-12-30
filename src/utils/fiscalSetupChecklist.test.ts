// Onda F9 da fila fiscal (03/12/2026): passos do assistente de implantação e checklist de configuração (ESP-14,
// regras 2, 3 e 10; aceites 3, 5 e 6; T-02, T-03).

import { describe, expect, it } from 'vitest';

import {
  type ChecklistFacts,
  type ChecklistIssuerFacts,
  checklistNotIssuing,
  firstSetupAccountantMessage,
  firstSetupCertificateMessage,
  firstSetupIssuerMessage,
  fiscalSetupChecklist,
  nextSetupStep,
  notApplicableMessage,
  notApplicableProblem,
  previousSetupStep,
  reachableSetupStep,
  type SetupIssuerInput,
  setupIssuerErrors,
  setupRegistrationDiffers,
  setupStateRegistration,
  setupStepNumber,
} from './fiscalSetupChecklist';

const DOCUMENT_TEXTS = {
  required: 'Informe o CPF ou o CNPJ.',
  length: 'O documento precisa ter 11 ou 14 dígitos.',
  cpf_digit: 'CPF inválido.',
  cnpj_digit: 'CNPJ inválido.',
  registration_required: 'Informe a inscrição estadual.',
  registration_format: 'A inscrição tem de {min} a {max} dígitos.',
  registration_duplicate: 'Inscrição repetida.',
};

const ISSUER_TEXTS = {
  name: 'Informe o nome.',
  issues_invoice: 'Responda se vai emitir nota.',
  regime: 'Escolha o regime.',
  uf: 'Escolha a UF.',
  document: DOCUMENT_TEXTS,
  extra: {
    city: 'Escolha o município.',
    street: 'Informe a rua.',
    street_number: 'Informe o número.',
    district: 'Informe o bairro.',
    zip_code: 'Informe o CEP.',
    email: 'E-mail inválido.',
    perc_pis_padrao: 'Informe o PIS.',
    perc_cofins_padrao: 'Informe a COFINS.',
  },
};

const issuerInput = (extra: Partial<SetupIssuerInput> = {}): SetupIssuerInput => ({
  name: 'Antônio Carlos Mendes',
  document: '315.842.796-64',
  issues_invoice: true,
  regime: 'normal',
  uf: 'MT',
  state_registration: '13145896201',
  ...extra,
});

const CERTIFICATE_TEXTS = {
  certificate_missing: 'Envie o certificado digital.',
  certificate_expired: 'O certificado venceu em {date}. Envie um certificado válido.',
  series: {
    default_count: 'Uma série padrão.',
    number: 'Série de 1 a 999.',
    duplicate: 'Série repetida.',
    last_number: 'Último número inválido.',
    last_number_decreased: 'Último número não volta.',
  },
};

const TODAY = '2026-12-03';
const SERIES = [{ number: 1, last_number: 0, is_default: true, is_active: true }];

const issuer = (extra: Partial<ChecklistIssuerFacts> = {}): ChecklistIssuerFacts => ({
  uuid: 'emissor-1',
  name: 'Fazenda Nova Esperança',
  is_enabled: true,
  issues_invoice: true,
  series_ok: true,
  certificate: 'valid',
  has_accountant: true,
  has_test_invoice: true,
  in_production: true,
  ...extra,
});

const facts = (extra: Partial<ChecklistFacts> = {}): ChecklistFacts => ({
  issuers: [issuer()],
  not_issuing: false,
  package_accepted: true,
  operations_incomplete: 0,
  messages_active: 3,
  products_incomplete: 0,
  categories_needing_dre: 0,
  centers_receiving: 2,
  ...extra,
});

const NA_TEXTS = {
  admin: 'Só o administrador marca.',
  required: 'Item obrigatório não aceita "Não se aplica".',
  reason: 'Diga o motivo.',
};

describe('passos do assistente (ESP-14, regra 2)', () => {
  it('sete passos, nesta ordem', () => {
    expect(setupStepNumber('issuer')).toBe(1);
    expect(setupStepNumber('production')).toBe(7);
    expect(nextSetupStep('package')).toBe('accountant');
    expect(previousSetupStep('issuer')).toBeNull();
    expect(nextSetupStep('production')).toBeNull();
  });

  it('"não vou emitir nota" encerra no passo 1 (regra 3)', () => {
    expect(reachableSetupStep('package', false)).toBe('issuer');
    expect(reachableSetupStep('package', true)).toBe('package');
  });
});

describe('passo 1 — emissor e regime (T-02)', () => {
  it('aceita o emissor completo', () => {
    expect(firstSetupIssuerMessage(issuerInput(), ISSUER_TEXTS)).toBeNull();
  });

  it('confere o dígito do documento', () => {
    expect(firstSetupIssuerMessage(issuerInput({ document: '315.842.796-65' }), ISSUER_TEXTS)).toBe(
      'CPF inválido.'
    );
  });

  it('pede regime, UF e inscrição só de quem emite nota', () => {
    const errors = setupIssuerErrors(
      issuerInput({ regime: null, uf: null, state_registration: '' }),
      ISSUER_TEXTS
    );
    expect(errors).toEqual({
      regime: 'Escolha o regime.',
      uf: 'Escolha a UF.',
      state_registration: 'Informe a inscrição estadual.',
    });
    expect(
      firstSetupIssuerMessage(
        issuerInput({ issues_invoice: false, regime: null, uf: null, state_registration: '' }),
        ISSUER_TEXTS
      )
    ).toBeNull();
  });

  it('29/12/2026: quem emite informa município, endereço e PIS e COFINS; zero vale e o e-mail é opcional', () => {
    const empty = { city: null, street: '', street_number: '', district: '', zip_code: '7889', email: '', perc_pis_padrao: null, perc_cofins_padrao: 0 };
    expect(Object.keys(setupIssuerErrors(issuerInput(empty), ISSUER_TEXTS)).sort()).toEqual(
      ['city', 'district', 'perc_pis_padrao', 'street', 'street_number', 'zip_code']
    );
    const full = { city: 'Sorriso', street: 'Estrada da Serra', street_number: '100', district: 'Zona rural', zip_code: '78890-000', email: 'nota', perc_pis_padrao: 1.655, perc_cofins_padrao: 7.6 };
    expect(setupIssuerErrors(issuerInput(full), ISSUER_TEXTS)).toEqual({ email: 'E-mail inválido.', perc_pis_padrao: 'Informe o PIS.' });
    expect(setupIssuerErrors(issuerInput({ ...empty, issues_invoice: false }), ISSUER_TEXTS)).toEqual({});
  });

  it('29/12/2026: a inscrição vazia herda a da fazenda; a diferente só avisa', () => {
    const farm = { farm_uuid: 'farm-1', farm_state_registration: '290000012' };
    expect(firstSetupIssuerMessage(issuerInput({ ...farm, state_registration: '' }), ISSUER_TEXTS)).toBeNull();
    expect(setupStateRegistration({ ...farm, state_registration: '' })).toBe('290000012');
    expect(setupRegistrationDiffers({ ...farm, state_registration: '13145896201' })).toBe(true);
    expect(setupRegistrationDiffers({ ...farm, state_registration: '29.000.001-2' })).toBe(false);
  });

  it('pede a resposta de "Vai emitir nota?" e confere o formato da inscrição', () => {
    expect(firstSetupIssuerMessage(issuerInput({ issues_invoice: null }), ISSUER_TEXTS)).toBe(
      'Responda se vai emitir nota.'
    );
    expect(
      firstSetupIssuerMessage(issuerInput({ state_registration: '12345' }), ISSUER_TEXTS)
    ).toBe('A inscrição tem de 8 a 14 dígitos.');
  });
});

describe('passo 2 — certificado e séries (aceite 3)', () => {
  it('certificado vencido impede seguir, com a data e a correção', () => {
    expect(
      firstSetupCertificateMessage(
        { certificate_valid_until: '2026-11-20', series: SERIES },
        CERTIFICATE_TEXTS,
        TODAY
      )
    ).toBe('O certificado venceu em 20/11/2026. Envie um certificado válido.');
  });

  it('sem certificado, pede o envio; vencendo ainda serve', () => {
    expect(
      firstSetupCertificateMessage(
        { certificate_valid_until: null, series: SERIES },
        CERTIFICATE_TEXTS,
        TODAY
      )
    ).toBe('Envie o certificado digital.');
    expect(
      firstSetupCertificateMessage(
        { certificate_valid_until: '2026-12-20', series: SERIES },
        CERTIFICATE_TEXTS,
        TODAY
      )
    ).toBeNull();
  });

  it('uma série padrão só', () => {
    const series = [{ number: 1, last_number: 0, is_default: false, is_active: true }];
    expect(
      firstSetupCertificateMessage(
        { certificate_valid_until: '2027-12-03', series },
        CERTIFICATE_TEXTS,
        TODAY
      )
    ).toBe('Uma série padrão.');
  });
});

describe('passo 5 — contador', () => {
  const texts = {
    accountant: 'Escolha o contador.',
    name: 'Informe o nome.',
    email: 'E-mail inválido.',
  };
  it('convite pede nome e e-mail; "depois" passa', () => {
    expect(
      firstSetupAccountantMessage(
        { choice: 'invite', accountant_uuid: null, name: 'Lúcia', email: 'lucia@' },
        texts
      )
    ).toBe('E-mail inválido.');
    expect(
      firstSetupAccountantMessage(
        { choice: 'invite', accountant_uuid: null, name: 'Lúcia', email: 'lucia@contabil.test' },
        texts
      )
    ).toBeNull();
    expect(
      firstSetupAccountantMessage(
        { choice: 'existing', accountant_uuid: null, name: '', email: '' },
        texts
      )
    ).toBe('Escolha o contador.');
    expect(
      firstSetupAccountantMessage(
        { choice: 'later', accountant_uuid: null, name: '', email: '' },
        texts
      )
    ).toBeNull();
  });
});

describe('checklist (T-03; ESP-14, aceites 5 e 6)', () => {
  it('chega a 100% com emissor ativo, pacote aceito, nota de teste autorizada e produção ativada', () => {
    const result = fiscalSetupChecklist(facts());
    expect(result.percent).toBe(100);
    expect(result.complete).toBe(true);
  });

  it('sem a produção ativada, não chega a 100%', () => {
    const result = fiscalSetupChecklist(facts({ issuers: [issuer({ in_production: false })] }));
    expect(result.complete).toBe(false);
    const production = result.items.find((i) => i.key === 'production');
    expect(production).toMatchObject({
      status: 'pending',
      required: true,
      pending_issuers: ['Fazenda Nova Esperança'],
    });
    expect(production?.target).toEqual({
      kind: 'wizard',
      step: 'production',
      issuer_uuid: 'emissor-1',
    });
  });

  it('sem pacote aceito, as Operações ficam pendentes e "Resolver" leva às atividades', () => {
    const result = fiscalSetupChecklist(facts({ package_accepted: false }));
    expect(result.items.find((i) => i.key === 'operations')).toMatchObject({
      status: 'pending',
      target: { kind: 'wizard', step: 'activities' },
    });
  });

  it('contratante novo, sem emissor: tudo pendente, nada automático', () => {
    const result = fiscalSetupChecklist(
      facts({ issuers: [], package_accepted: false, messages_active: 0 })
    );
    expect(checklistNotIssuing(facts({ issuers: [] }))).toBe(false);
    expect(result.items.find((i) => i.key === 'issuer')).toMatchObject({
      status: 'pending',
      target: { kind: 'wizard', step: 'issuer', issuer_uuid: null },
    });
    expect(result.items.every((i) => !i.automatic_not_applicable)).toBe(true);
  });

  it('"não vou emitir nota": os itens de emissão viram "não se aplica" e o checklist chega a 100%', () => {
    const result = fiscalSetupChecklist(
      facts({
        issuers: [issuer({ issues_invoice: false, has_test_invoice: false, in_production: false })],
        not_issuing: true,
        package_accepted: false,
        messages_active: 0,
      })
    );
    expect(result.items.filter((i) => i.automatic_not_applicable).map((i) => i.key)).toEqual([
      'series',
      'accountant',
      'test_invoice',
      'production',
      'certificate',
      'operations',
      'operations_complete',
      'messages',
      'products',
    ]);
    expect(result.percent).toBe(100);
  });

  it('"não se aplica" marcado vale só em item recomendado e entra fora da conta', () => {
    const base = facts({ messages_active: 0 });
    expect(fiscalSetupChecklist(base).percent).toBeLessThan(100);
    const marks = {
      messages: {
        reason: 'As notas saem sem mensagem.',
        by: 'Antônio',
        at: '2026-12-03T10:00:00Z',
      },
    };
    const result = fiscalSetupChecklist(base, marks);
    expect(result.items.find((i) => i.key === 'messages')).toMatchObject({
      status: 'not_applicable',
      manual: marks.messages,
    });
    expect(result.percent).toBe(100);
    // Marca antiga em item que virou obrigatório não vale (aceite 6).
    const stale = fiscalSetupChecklist(facts({ issuers: [issuer({ certificate: 'expired' })] }), {
      certificate: marks.messages,
    });
    expect(stale.items.find((i) => i.key === 'certificate')).toMatchObject({
      status: 'pending',
      manual: null,
    });
  });

  it('item obrigatório não aceita "não se aplica"; só o administrador marca, com motivo (aceite 6)', () => {
    const base = facts();
    expect(
      notApplicableProblem({ key: 'certificate', reason: 'Não temos', is_admin: true }, base)
    ).toBe('required');
    expect(notApplicableProblem({ key: 'issuer', reason: 'Não temos', is_admin: true }, base)).toBe(
      'required'
    );
    expect(
      notApplicableProblem({ key: 'messages', reason: 'Sem mensagem', is_admin: false }, base)
    ).toBe('admin');
    expect(notApplicableProblem({ key: 'messages', reason: '  ', is_admin: true }, base)).toBe(
      'reason'
    );
    expect(
      notApplicableProblem({ key: 'messages', reason: 'Sem mensagem', is_admin: true }, base)
    ).toBeNull();
    expect(notApplicableMessage('required', NA_TEXTS)).toBe(NA_TEXTS.required);
  });
});
