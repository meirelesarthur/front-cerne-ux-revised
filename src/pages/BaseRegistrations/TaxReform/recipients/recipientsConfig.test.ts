// Fatia 05-I (CONTRATO-05, 3.7 e 6.2) — configuração da tela 5120 e a regra que identifica as classificações 1, 3 e 6
// do PADRÃO. Decisão do dono 19/12 ("A"; Silvio, reunião de 19/12): cinco marcas — Contribuinte, Produtor, Simples
// Nacional, Cooperativa e Declara crédito presumido. Funções puras. Escrito sem execução (regra da esteira 116).
import { describe, expect, it } from 'vitest';

import { languageEnUs } from '@/constants/languages/languageEnUs';
import { languageEsEs } from '@/constants/languages/languageEsEs';
import { languagePtBr } from '@/constants/languages/languagePtBr';

import { makeRow } from '../shared/taxReformTestUtils';
import { buildFormValues, buildPayload, validateForm } from '../shared/taxReformFields';
import {
  PROTECTED_RECIPIENT_CODES,
  RECIPIENT_FLAGS,
  buildRecipientsConfig,
  duplicateCombinationField,
  hideRecipientStatusToggle,
  isStandardProtectedRecipient,
} from './recipientsConfig';

const T = languagePtBr.BR.taxReform.recipients;
const config = buildRecipientsConfig(T);

describe('5120 — campos na ordem da decisão de 19/12', () => {
  it('Id, Descrição, Contribuinte?, Produtor?, Simples Nacional?, Cooperativa?, Decl. créd. presum.?', () => {
    expect(config.resource).toBe('recipients');
    expect(config.fields.map((field) => field.name)).toEqual([
      'code',
      'description',
      'is_taxpayer',
      'is_rural_producer',
      'is_simples_national',
      'is_cooperative',
      'declares_presumed_credit',
    ]);
    expect(config.fields.map((field) => field.label)).toEqual([
      'Id',
      'Descrição',
      'Contribuinte?',
      'Produtor?',
      'Simples Nacional?',
      'Cooperativa?',
      'Decl. créd. presum.?',
    ]);
  });

  it('os rótulos novos existem nos três idiomas', () => {
    [T, languageEnUs.US.taxReform.recipients, languageEsEs.ES.taxReform.recipients].forEach(
      (text) => {
        expect(text.fields.is_simples_national.trim()).not.toBe('');
        expect(text.fields.is_cooperative.trim()).not.toBe('');
      }
    );
  });

  it('o código é a chave, gerado quando vem vazio; descrição obrigatória até 100; cinco Sim/Não', () => {
    const [code, description, ...flags] = config.fields;
    expect(code).toMatchObject({ key: true, generated: true, kind: 'integer' });
    expect(description).toMatchObject({ required: true, maxLength: 100 });
    expect(flags.map((flag) => flag.kind)).toEqual(['bool', 'bool', 'bool', 'bool', 'bool']);
  });

  it('os cinco Sim/Não nascem em Não (padrão do ERP e do banco)', () => {
    const values = buildFormValues(config.fields, null);
    expect(values).toEqual({
      code: '',
      description: '',
      is_taxpayer: false,
      is_rural_producer: false,
      is_simples_national: false,
      is_cooperative: false,
      declares_presumed_credit: false,
    });
  });

  it('nenhum dos cinco campos é dado da lei; os cinco são "ainda não usado pelo Cerne" (FORMATO-05, 6.6)', () => {
    expect(config.fallbackLaw).toEqual([]);
    expect(config.fallbackUnused).toEqual([...RECIPIENT_FLAGS]);
  });

  it('422 de combinação repetida: primeiro marcador ligado na ordem da regra; nenhum → Contribuinte', () => {
    expect(duplicateCombinationField({})).toBe('is_taxpayer');
    expect(duplicateCombinationField({ is_rural_producer: true, is_cooperative: true })).toBe(
      'is_rural_producer'
    );
    expect(
      duplicateCombinationField({ is_simples_national: true, declares_presumed_credit: true })
    ).toBe('is_simples_national');
    expect(
      duplicateCombinationField({ is_cooperative: true, declares_presumed_credit: true })
    ).toBe('is_cooperative');
    expect(duplicateCombinationField({ declares_presumed_credit: true })).toBe(
      'declares_presumed_credit'
    );
  });

  it('nova classificação: código em branco é omitido; a tela não bloqueia combinação (quem recusa é a API, 422)', () => {
    const values = {
      ...buildFormValues(config.fields, null),
      description: 'CONTRIBUINTE - OUTRA LINHA',
      is_taxpayer: true,
    };
    expect(validateForm(config.fields, values, 'create')).toEqual({});
    expect(buildPayload(config.fields, values, 'create')).toEqual({
      description: 'CONTRIBUINTE - OUTRA LINHA',
      is_taxpayer: true,
      is_rural_producer: false,
      is_simples_national: false,
      is_cooperative: false,
      declares_presumed_credit: false,
    });
  });

  it('"Simples Nacional" e "Cooperativa" vão no corpo da criação e da alteração', () => {
    const created = {
      ...buildFormValues(config.fields, null),
      description: 'COOPERATIVA',
      is_cooperative: true,
    };
    expect(buildPayload(config.fields, created, 'create')).toMatchObject({
      is_simples_national: false,
      is_cooperative: true,
    });
    const row = makeRow({
      uuid: 'r6',
      code: 6,
      description: 'SIMPLES NACIONAL',
      is_taxpayer: true,
      is_rural_producer: false,
      is_simples_national: true,
      is_cooperative: false,
      declares_presumed_credit: false,
    });
    expect(buildFormValues(config.fields, row)).toMatchObject({ is_simples_national: true });
    const edited = { ...buildFormValues(config.fields, row), is_cooperative: true };
    expect(buildPayload(config.fields, edited, 'edit')).toMatchObject({
      is_simples_national: true,
      is_cooperative: true,
    });
  });

  it('descrição vazia é recusada no campo certo', () => {
    const values = buildFormValues(config.fields, null);
    expect(validateForm(config.fields, values, 'create')).toEqual({ description: 'required' });
  });

  it('ao alterar, o PUT não leva a chave (renumerar não existe)', () => {
    const row = makeRow({
      uuid: 'r1',
      code: 2,
      description: 'X',
      is_taxpayer: false,
      is_rural_producer: false,
      declares_presumed_credit: false,
    });
    const values = { ...buildFormValues(config.fields, row), description: 'Y' };
    expect(Object.keys(buildPayload(config.fields, values, 'edit'))).not.toContain('code');
  });
});

describe('5120 — classificações 1, 3 e 6 do padrão são protegidas (a 8, Cooperativa, não)', () => {
  it('os códigos são exatamente 1, 3 e 6', () => {
    expect([...PROTECTED_RECIPIENT_CODES]).toEqual([1, 3, 6]);
  });

  it.each([1, 3, 6])(
    'o código %i vindo do padrão (Padrão, Alterada ou O padrão mudou) é protegido',
    (code) => {
      (['standard', 'customized', 'default_changed'] as const).forEach((rowState) => {
        expect(
          isStandardProtectedRecipient(makeRow({ uuid: 'x', code, row_state: rowState }))
        ).toBe(true);
      });
    }
  );

  it.each([2, 4, 5, 7, 8, 9, 12])('o código %i do padrão não é protegido', (code) => {
    expect(isStandardProtectedRecipient(makeRow({ uuid: 'x', code }))).toBe(false);
  });

  it('linha CRIADA pela empresa nunca é protegida, mesmo com código 1, 3 ou 6', () => {
    [1, 3, 6].forEach((code) => {
      expect(
        isStandardProtectedRecipient(
          makeRow({ uuid: 'x', code, row_state: 'created', standard_uuid: null })
        )
      ).toBe(false);
    });
  });

  it('sem `standard_uuid` a identificação não é segura: não protege (e a tela não esconde nada)', () => {
    expect(isStandardProtectedRecipient(makeRow({ uuid: 'x', code: 1, standard_uuid: null }))).toBe(
      false
    );
  });

  it('aceita o código como texto ("6") e rejeita lixo', () => {
    expect(isStandardProtectedRecipient(makeRow({ uuid: 'x', code: '6' }))).toBe(true);
    expect(isStandardProtectedRecipient(makeRow({ uuid: 'x', code: '' }))).toBe(false);
    expect(isStandardProtectedRecipient(makeRow({ uuid: 'x', code: 'abc' }))).toBe(false);
    expect(isStandardProtectedRecipient(makeRow({ uuid: 'x', code: 1.5 }))).toBe(false);
    expect(isStandardProtectedRecipient(makeRow({ uuid: 'x' }))).toBe(false);
  });

  it('esconde só a INATIVAÇÃO: protegida ativa não tem o botão; protegida em edição ou inativa pode ser ativada', () => {
    expect(hideRecipientStatusToggle(makeRow({ uuid: 'x', code: 1, status: 'active' }))).toBe(true);
    expect(hideRecipientStatusToggle(makeRow({ uuid: 'x', code: 1, status: 'draft' }))).toBe(false);
    expect(hideRecipientStatusToggle(makeRow({ uuid: 'x', code: 1, status: 'inactive' }))).toBe(
      false
    );
    expect(hideRecipientStatusToggle(makeRow({ uuid: 'x', code: 2, status: 'active' }))).toBe(
      false
    );
  });
});

describe('5120 — textos nos 3 idiomas', () => {
  it('PT: rótulos iguais ao print do ERP', () => {
    expect(Object.values(T.fields)).toEqual([
      'Id',
      'Descrição',
      'Contribuinte?',
      'Produtor?',
      'Simples Nacional?',
      'Cooperativa?',
      'Decl. créd. presum.?',
    ]);
    expect(T.protectedNote).toContain('1, 3 e 6');
  });

  it('EN e ES têm os mesmos campos e a nota das classificações protegidas', () => {
    [languageEnUs.US.taxReform.recipients, languageEsEs.ES.taxReform.recipients].forEach((text) => {
      expect(Object.keys(text.fields)).toEqual(Object.keys(T.fields));
      expect(text.protectedNote.trim()).not.toBe('');
      expect(text.tableName.trim()).not.toBe('');
    });
  });
});
