// Fatia 05-I (CONTRATO-05, 3.8 e 6.6; FORMATO-05, 6.4) — configuração da tela 5130: campos do contrato na ordem do
// print (imagem 14), só o primeiro bloco como coluna, classe por código na entrada, percentuais e indicadores como dado
// da lei, tudo "ainda não usado pelo Cerne". Funções puras. Escrito sem execução (regra da esteira 116).
import { describe, expect, it } from 'vitest';

import { languageEnUs } from '@/constants/languages/languageEnUs';
import { languageEsEs } from '@/constants/languages/languageEsEs';
import { languagePtBr } from '@/constants/languages/languagePtBr';

import {
  CREDIT_DATE_FIELDS,
  CREDIT_FLAG_FIELDS,
  CREDIT_PERCENT_FIELDS,
  buildCreditsConfig,
  referencedClassificationCode,
} from './creditsConfig';

import {
  buildFormValues,
  buildPayload,
  changedFields,
  formFieldFromApi,
  isFieldLaw,
  isFieldUnused,
  validateForm,
} from '../shared/taxReformFields';
import { makeRow } from '../shared/taxReformTestUtils';

const T = languagePtBr.BR.taxReform.credits;
const config = buildCreditsConfig(T);

const fullRow = makeRow({
  uuid: 'c1',
  code: 1,
  description: 'CREDITO PRESUMIDO DA AQUISICAO DE BENS E SERVICOS DE PRODUTOR RURAL',
  lc_reference: 'ART 168 O CONTRIBUINTE DE IBS E DE CBS...',
  ibs_valid_from: '2027-01-01',
  ibs_valid_until: null,
  cbs_valid_from: '2027-01-01',
  cbs_valid_until: null,
  referenced_classification: { code: '410014', name: 'FORNECIMENTO DE PRODUTOR RURAL' },
  cbs_presumed_rate: 0,
  ibs_presumed_rate: 0,
  ibs_transition_reduction: 0,
  ibs_rate: 0,
  cbs_rate: 0,
  appropriates_via_nfe: true,
  appropriates_via_event: true,
  deducts_presumed_credit: false,
  has_cbs_group: true,
  has_ibs_group: true,
});

describe('5130 — campos do contrato, na ordem do print (imagem 14)', () => {
  it('Id, Descrição, quatro vigências, Lei complementar, Classe, cinco percentuais, cinco Sim/Não', () => {
    expect(config.resource).toBe('credits');
    expect(config.fields.map((field) => field.name)).toEqual([
      'code',
      'description',
      'ibs_valid_from',
      'ibs_valid_until',
      'cbs_valid_from',
      'cbs_valid_until',
      'lc_reference',
      'referenced_classification',
      'cbs_presumed_rate',
      'ibs_presumed_rate',
      'ibs_transition_reduction',
      'ibs_rate',
      'cbs_rate',
      'appropriates_via_nfe',
      'appropriates_via_event',
      'deducts_presumed_credit',
      'has_cbs_group',
      'has_ibs_group',
    ]);
  });

  it('todos os 18 campos do FORMATO-05 (6.4) estão cobertos', () => {
    const names = new Set(config.fields.map((field) => field.inputName ?? field.name));
    [
      'code',
      'description',
      'lc_reference',
      'ibs_valid_from',
      'ibs_valid_until',
      'cbs_valid_from',
      'cbs_valid_until',
      'referenced_classification_code',
      'cbs_presumed_rate',
      'ibs_presumed_rate',
      'ibs_transition_reduction',
      'ibs_rate',
      'cbs_rate',
      'appropriates_via_nfe',
      'appropriates_via_event',
      'deducts_presumed_credit',
      'has_cbs_group',
      'has_ibs_group',
    ].forEach((name) => expect(names.has(name), name).toBe(true));
  });

  it('PT: rótulos iguais ao print', () => {
    expect(config.fields.map((field) => field.label)).toEqual([
      'Id',
      'Descrição',
      'Dt. início IBS',
      'Dt. final IBS',
      'Dt. início CBS',
      'Dt. final CBS',
      'Lei complementar',
      'Classe tributária',
      '(%) Crédito presumido CBS',
      '(%) Crédito presumido IBS',
      '(%) Red. transição IBS',
      '(%) IBS',
      '(%) CBS',
      'Apropria NF-e?',
      'Apropria evento?',
      'Deduz crédito presumido?',
      'CBS crédito presumido?',
      'IBS crédito presumido?',
    ]);
  });

  it('a LISTA mostra só o primeiro bloco do print: Id, Descrição e as quatro datas', () => {
    const columns = config.fields.filter((field) => field.inColumn !== false);
    expect(columns.map((field) => field.name)).toEqual([
      'code',
      'description',
      ...CREDIT_DATE_FIELDS,
    ]);
  });

  it('Id é a chave digitada (obrigatória, sem dica de "próximo número"); descrição obrigatória (500); datas aceitam vazio; percentuais nascem em 0,000', () => {
    const byName = Object.fromEntries(config.fields.map((field) => [field.name, field]));
    expect(byName.code).toMatchObject({ key: true, required: true });
    expect(byName.code.generated).toBeUndefined();
    expect(byName.code.hint).toBeUndefined();
    expect(JSON.stringify(languagePtBr.BR.taxReform.credits)).not.toContain('próximo número');
    expect(byName.description).toMatchObject({ required: true, maxLength: 500 });
    CREDIT_DATE_FIELDS.forEach((name) => {
      expect(byName[name].kind).toBe('date');
      expect(byName[name].required).toBeUndefined();
    });
    CREDIT_PERCENT_FIELDS.forEach((name) => {
      expect(byName[name]).toMatchObject({ kind: 'percent', defaultValue: '0,000' });
    });
    CREDIT_FLAG_FIELDS.forEach((name) => expect(byName[name].kind).toBe('bool'));
  });
});

describe('5130 — classe tributária referenciada', () => {
  it('na resposta é objeto `{ code, name }`; no formulário vale o código; na entrada vai `referenced_classification_code`', () => {
    expect(referencedClassificationCode(fullRow)).toBe('410014');
    const values = buildFormValues(config.fields, fullRow);
    expect(values.referenced_classification).toBe('410014');
    const payload = buildPayload(config.fields, values, 'edit');
    expect(payload.referenced_classification_code).toBe('410014');
    expect(payload).not.toHaveProperty('referenced_classification');
  });

  it('sem classe: texto vazio no formulário e `null` na entrada', () => {
    const row = makeRow({ uuid: 'c2', code: 2, referenced_classification: null });
    expect(referencedClassificationCode(row)).toBe('');
    const payload = buildPayload(config.fields, buildFormValues(config.fields, row), 'edit');
    expect(payload.referenced_classification_code).toBeNull();
  });

  it('aceita a referência como texto solto', () => {
    expect(
      referencedClassificationCode(makeRow({ uuid: 'c3', referenced_classification: '000001' }))
    ).toBe('000001');
  });

  it('erro 422 em `referenced_classification_code` cai no campo da classe', () => {
    expect(formFieldFromApi(config.fields, 'referenced_classification_code')).toBe(
      'referenced_classification'
    );
  });
});

describe('5130 — formulário e entrada', () => {
  it('linha existente: datas, percentuais com vírgula e Sim/Não nos valores iniciais', () => {
    const values = buildFormValues(config.fields, fullRow);
    expect(values).toMatchObject({
      ibs_valid_from: '2027-01-01',
      ibs_valid_until: '',
      cbs_valid_from: '2027-01-01',
      cbs_presumed_rate: '0,000',
      appropriates_via_nfe: true,
      deducts_presumed_credit: false,
    });
  });

  // Decisão do dono de 18/12: o Id (cCredPres da SEFAZ) é digitado e obrigatório, não é mais gerado.
  it('nova linha: percentuais em 0,000 e indicadores em Não; Id e descrição são obrigatórios', () => {
    const values = buildFormValues(config.fields, null);
    CREDIT_PERCENT_FIELDS.forEach((name) => expect(values[name]).toBe('0,000'));
    CREDIT_FLAG_FIELDS.forEach((name) => expect(values[name]).toBe(false));
    expect(validateForm(config.fields, values, 'create')).toEqual({
      code: 'required',
      description: 'required',
    });
  });

  it('percentual fora de 0 a 100 ou texto, e data inválida, são recusados no campo certo', () => {
    const values = {
      ...buildFormValues(config.fields, null),
      code: '20',
      description: 'X',
      cbs_presumed_rate: '120',
      ibs_rate: 'abc',
      ibs_valid_from: '01/01/2027',
    };
    expect(validateForm(config.fields, values, 'create')).toEqual({
      cbs_presumed_rate: 'range',
      ibs_rate: 'number',
      ibs_valid_from: 'date',
    });
  });

  it('o corpo leva percentual como número, datas vazias como `null` e o código digitado', () => {
    const values = {
      ...buildFormValues(config.fields, null),
      code: '20',
      description: 'NOVO CREDITO',
      ibs_valid_from: '2027-01-01',
      cbs_presumed_rate: '12,5',
      has_cbs_group: true,
    };
    const payload = buildPayload(config.fields, values, 'create');
    expect(payload).toMatchObject({
      code: 20,
      description: 'NOVO CREDITO',
      ibs_valid_from: '2027-01-01',
      ibs_valid_until: null,
      cbs_valid_from: null,
      cbs_presumed_rate: 12.5,
      has_cbs_group: true,
      has_ibs_group: false,
    });
  });

  it('o antes e o depois da confirmação trazem só o que mudou', () => {
    const initial = buildFormValues(config.fields, fullRow);
    const current = { ...initial, appropriates_via_nfe: false, ibs_rate: '1,5' };
    const changes = changedFields(config.fields, initial, current, 'edit');
    expect(changes.map((change) => change.field.name)).toEqual([
      'ibs_rate',
      'appropriates_via_nfe',
    ]);
  });
});

describe('5130 — dado da lei e "ainda não usado pelo Cerne" (FORMATO-05, 6.6)', () => {
  it('percentuais, datas e indicadores são dado da lei; descrição, lei e classe não', () => {
    const byName = Object.fromEntries(config.fields.map((field) => [field.name, field]));
    const law = config.fallbackLaw ?? [];
    [...CREDIT_DATE_FIELDS, ...CREDIT_PERCENT_FIELDS, ...CREDIT_FLAG_FIELDS].forEach((name) =>
      expect(isFieldLaw(byName[name], law), name).toBe(true)
    );
    ['code', 'description', 'lc_reference', 'referenced_classification'].forEach((name) =>
      expect(isFieldLaw(byName[name], law), name).toBe(false)
    );
  });

  it('todos os campos são "ainda não usado", inclusive a classe pelo nome de entrada', () => {
    const unused = config.fallbackUnused ?? [];
    config.fields.forEach((field) => expect(isFieldUnused(field, unused), field.name).toBe(true));
    expect(isFieldUnused(config.fields[7], ['referenced_classification_code'])).toBe(true);
  });
});

describe('5130 — textos nos 3 idiomas', () => {
  it('EN e ES têm os mesmos campos, a nota única e os textos do detalhe', () => {
    [languageEnUs.US.taxReform.credits, languageEsEs.ES.taxReform.credits].forEach((text) => {
      expect(Object.keys(text.fields)).toEqual(Object.keys(T.fields));
      expect(Object.keys(text.detail)).toEqual(Object.keys(T.detail));
      expect(text.notUsedOnce.trim()).not.toBe('');
      expect(text.classHint.trim()).not.toBe('');
    });
  });

  it('a nota única fala de "Ainda não usado" nos 3 idiomas', () => {
    expect(T.notUsedOnce.startsWith('Ainda não usado pelo Cerne')).toBe(true);
    expect(languageEnUs.US.taxReform.credits.notUsedOnce.startsWith('Not yet used by Cerne')).toBe(
      true
    );
    expect(languageEsEs.ES.taxReform.credits.notUsedOnce.startsWith('Aún no usado por Cerne')).toBe(
      true
    );
  });
});
