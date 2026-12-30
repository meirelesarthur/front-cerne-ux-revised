// Fatia 05-G — regras puras do formulário das tabelas da reforma (FORMATO-05, 6.4): valores iniciais, conferência
// local, corpo do POST e do PUT (chave natural só ao criar; código gerado vazio sai omitido), percentual com vírgula,
// campos alterados para o "antes → depois" e marcas de "dado da lei" e "ainda não usado". Escrito sem execução.
import { describe, expect, it } from 'vitest';

import { languagePtBr } from '@/constants/languages/languagePtBr';

import {
  buildFormValues,
  buildPayload,
  changedFields,
  formFieldFromApi,
  isFieldLaw,
  isFieldUnused,
  parseDecimal,
  percentToInput,
  touchesLawField,
  validateForm,
  yearOf,
} from './taxReformFields';
import { formatFieldValue, formatPercent, formatYmd, localeFromLanguage } from './taxReformFormat';
import { makeRow } from './taxReformTestUtils';

import { buildClassesConfig } from '../classes/classesConfig';
import { buildCstsConfig } from '../csts/cstsConfig';
import { buildGroupsConfig } from '../groups/groupsConfig';
import {
  buildCityRatesConfig,
  buildRatesConfig,
  buildStateRatesConfig,
} from '../rates/ratesConfig';

const T = languagePtBr.BR.taxReform;
const rates = buildRatesConfig(T.rates);
const groups = buildGroupsConfig(T.groups);
const csts = buildCstsConfig(T.csts);

describe('vigência só pelo ano (IBS estadual e municipal)', () => {
  it('as duas tabelas pedem Ano (kind year) na chave `valid_from`, sem data', () => {
    [buildStateRatesConfig(T.rates), buildCityRatesConfig(T.rates)].forEach((config) => {
      const field = config.fields.find((f) => f.name === 'valid_from')!;
      expect(field).toMatchObject({
        kind: 'year',
        label: T.rates.fields.year,
        key: true,
        required: true,
        maxLength: 4,
      });
    });
  });

  it('lê o ano da data da API e mostra só o ano na lista e na confirmação', () => {
    expect(yearOf('2027-01-01')).toBe('2027');
    expect(yearOf('2027')).toBe('2027');
    expect(yearOf(null)).toBe('');
    const field = buildStateRatesConfig(T.rates).fields.find((f) => f.name === 'valid_from')!;
    const ctx = { locale: 'pt-BR', yes: 'Sim', no: 'Não' };
    expect(formatFieldValue(field, '2027-01-01', ctx)).toBe('2027');
    expect(formatFieldValue(field, null, ctx)).toBe('—');
  });
});

describe('percentual com vírgula', () => {
  it('mostra 3 casas com vírgula e lê vírgula, ponto e milhar', () => {
    expect(percentToInput(0.9)).toBe('0,900');
    expect(percentToInput('10.4')).toBe('10,400');
    expect(percentToInput(null)).toBe('');
    expect(parseDecimal('10,4')).toBe(10.4);
    expect(parseDecimal('10.4')).toBe(10.4);
    expect(parseDecimal('1.234,5')).toBe(1234.5);
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('')).toBeNull();
  });
});

describe('valores iniciais', () => {
  it('linha nova: percentual nasce em 0,000 (o padrão do ERP) e Sim/Não em Não', () => {
    const values = buildFormValues(rates.fields, null);
    expect(values).toMatchObject({
      year: '',
      cbs_rate: '0,000',
      ibs_state_rate: '0,000',
      sums_into_invoice_total: false,
    });
  });

  it('linha existente: lê a resposta da API, inclusive referência em objeto', () => {
    const state = buildStateRatesConfig(T.rates);
    const values = buildFormValues(
      state.fields,
      makeRow({
        uuid: 's1',
        state: { uf: 'AC', name: 'ACRE' },
        valid_from: '2026-01-01',
        rate: 0.5,
      })
    );
    // a vigência do IBS estadual é só o ano: a data `2026-01-01` da API vira `2026` no formulário
    expect(values).toMatchObject({ uf: 'AC', valid_from: '2026', rate: '0,500' });
    // o nome do estado é só leitura: não entra no formulário
    expect('state_name' in values).toBe(false);
  });
});

describe('conferência local', () => {
  it('ano obrigatório e inteiro; percentual de 0 a 100; data válida', () => {
    const values = buildFormValues(rates.fields, null);
    expect(validateForm(rates.fields, values, 'create')).toEqual({ year: 'required' });
    expect(validateForm(rates.fields, { ...values, year: '20a6' }, 'create')).toEqual({
      year: 'integer',
    });
    expect(
      validateForm(rates.fields, { ...values, year: '2027', cbs_rate: '101' }, 'create')
    ).toEqual({ cbs_rate: 'range' });
    expect(
      validateForm(rates.fields, { ...values, year: '2027', cbs_rate: 'x' }, 'create')
    ).toEqual({ cbs_rate: 'number' });
    const city = buildCityRatesConfig(T.rates);
    const cityValues = { ...buildFormValues(city.fields, null), ibge_code: '5103403', rate: '0,1' };
    expect(validateForm(city.fields, { ...cityValues, valid_from: '27' }, 'create')).toEqual({
      valid_from: 'year',
    });
    expect(
      validateForm(city.fields, { ...cityValues, valid_from: '2027-01-01' }, 'create')
    ).toEqual({ valid_from: 'year' });
    expect(validateForm(city.fields, { ...cityValues, valid_from: '1999' }, 'create')).toEqual({
      valid_from: 'year',
    });
    expect(validateForm(city.fields, { ...cityValues, valid_from: '2027' }, 'create')).toEqual({});
    expect(validateForm(city.fields, { ...cityValues, valid_from: '' }, 'create')).toEqual({
      valid_from: 'required',
    });
  });

  it('data comum (classe, CST x classe) segue pedindo data válida', () => {
    const classes = buildClassesConfig(T.classes);
    const values = {
      ...buildFormValues(classes.fields, null),
      code: '000001',
      name: 'X',
      valid_from: '2027-13-45',
    };
    expect(validateForm(classes.fields, values, 'create')).toEqual({ valid_from: 'date' });
  });

  it('ao alterar, a chave natural não é conferida nem exigida', () => {
    const values = { ...buildFormValues(rates.fields, null), cbs_rate: '10,4' };
    expect(validateForm(rates.fields, values, 'edit')).toEqual({});
  });

  it('código gerado (grupo fiscal) pode ficar em branco ao criar', () => {
    const values = { code: '', description: 'NOVO' };
    expect(validateForm(groups.fields, values, 'create')).toEqual({});
    expect(validateForm(groups.fields, { code: '', description: '' }, 'create')).toEqual({
      description: 'required',
    });
  });
});

describe('corpo da gravação', () => {
  it('POST leva a chave e os valores como número; PUT não leva a chave natural', () => {
    const values = {
      year: '2027',
      cbs_rate: '10,4',
      is_rate: '0,000',
      ibs_state_rate: '0,050',
      ibs_municipal_rate: '0,050',
      sums_into_invoice_total: true,
    };
    expect(buildPayload(rates.fields, values, 'create')).toEqual({
      year: 2027,
      // Início da vigência vazio vai nulo (= 01/01 do ano na API).
      starts_on: null,
      cbs_rate: 10.4,
      is_rate: 0,
      ibs_state_rate: 0.05,
      ibs_municipal_rate: 0.05,
      sums_into_invoice_total: true,
    });
    expect(buildPayload(rates.fields, values, 'edit')).not.toHaveProperty('year');
  });

  it('código gerado em branco sai omitido; preenchido vai como número', () => {
    expect(buildPayload(groups.fields, { code: '', description: 'NOVO' }, 'create')).toEqual({
      description: 'NOVO',
    });
    expect(buildPayload(groups.fields, { code: '12', description: 'NOVO' }, 'create')).toEqual({
      code: 12,
      description: 'NOVO',
    });
  });

  it('referência segue o nome de ENTRADA (`uf`, `ibge_code`) e Sim/Não vai como booleano', () => {
    const state = buildStateRatesConfig(T.rates);
    // a tela pede só o ano; a API recebe a data de 1º de janeiro daquele ano
    expect(
      buildPayload(state.fields, { uf: 'AC', valid_from: '2027', rate: '0,05' }, 'create')
    ).toEqual({ uf: 'AC', valid_from: '2027-01-01', rate: 0.05 });
    const city = buildCityRatesConfig(T.rates);
    expect(
      buildPayload(city.fields, { ibge_code: '5103403', valid_from: '2029', rate: '0,1' }, 'create')
    ).toEqual({ ibge_code: 5103403, valid_from: '2029-01-01', rate: 0.1 });
    // alterar: a chave (ano) não vai no PUT
    expect(
      buildPayload(state.fields, { uf: 'AC', valid_from: '2027', rate: '0,05' }, 'edit')
    ).toEqual({ rate: 0.05 });
    expect(
      buildPayload(
        csts.fields,
        { ...buildFormValues(csts.fields, null), code: '000', description: 'X' },
        'create'
      )
    ).toMatchObject({ has_g_ibs_cbs: false });
  });
});

describe('campos alterados e marcas', () => {
  it('alterar lista só o que mudou; criar lista o que foi preenchido', () => {
    const row = makeRow({ uuid: 'c1', code: '000', description: 'A', has_g_red: false });
    const initial = buildFormValues(csts.fields, row);
    const current = { ...initial, description: 'B', has_g_red: true };
    expect(changedFields(csts.fields, initial, current, 'edit').map((c) => c.field.name)).toEqual([
      'description',
      'has_g_red',
    ]);
    const blank = buildFormValues(csts.fields, null);
    expect(
      changedFields(csts.fields, blank, { ...blank, code: '999', description: 'N' }, 'create').map(
        (c) => c.field.name
      )
    ).toEqual(['code', 'description']);
  });

  it('dado da lei e "ainda não usado" vêm do `meta`; a chave API de entrada também vale', () => {
    const description = csts.fields.find((f) => f.name === 'description')!;
    const redutor = csts.fields.find((f) => f.name === 'has_redutor_bc')!;
    expect(isFieldLaw(redutor, ['has_redutor_bc'])).toBe(true);
    expect(isFieldLaw(description, ['has_redutor_bc'])).toBe(false);
    expect(isFieldUnused(redutor, ['has_g_ajuste_compet'])).toBe(false);
    const state = buildStateRatesConfig(T.rates);
    const uf = state.fields.find((f) => f.name === 'uf')!;
    expect(isFieldUnused(uf, ['uf'])).toBe(true);

    const initial = buildFormValues(
      csts.fields,
      makeRow({ uuid: 'c1', code: '0', description: 'A' })
    );
    const changes = changedFields(
      csts.fields,
      initial,
      { ...initial, has_redutor_bc: true },
      'edit'
    );
    expect(touchesLawField(changes, csts.fallbackLaw ?? [])).toBe(true);
    expect(touchesLawField(changes, [])).toBe(false);
  });

  it('"Início da vigência" das alíquotas: opcional, logo depois do Ano, com o efetivo e o aviso de outro ano', () => {
    const names = rates.fields.map((field) => field.name);
    expect(names.indexOf('starts_on')).toBe(names.indexOf('year') + 1);
    const field = rates.fields.find((item) => item.name === 'starts_on')!;
    expect(field).toMatchObject({ kind: 'date', label: T.rates.fields.starts_on, hint: T.rates.startsOnHint });
    expect(field.required).toBeFalsy();
    expect(field.emptyText!(makeRow({ uuid: 'r', year: 2027 }))).toBe('01/01/2027');
    expect(field.warning!({ year: '2027', starts_on: '2027-03-01' })).toBeNull();
    expect(field.warning!({ year: '2027', starts_on: '' })).toBeNull();
    expect(field.warning!({ year: '2027', starts_on: '2028-01-01' })).toBe(T.rates.startsOnOtherYear.replace('{year}', '2027'));
    // Só avisa: outra data não impede gravar.
    const values = { ...buildFormValues(rates.fields, null), year: '2027', starts_on: '2028-01-01' };
    expect(validateForm(rates.fields, values, 'create')).toEqual({});
    expect(buildPayload(rates.fields, values, 'create')).toMatchObject({ starts_on: '2028-01-01' });
  });

  it('as marcas de reserva seguem o FORMATO-05 (6.6)', () => {
    expect(rates.fallbackUnused).toEqual(['is_rate', 'sums_into_invoice_total']);
    expect(rates.fallbackLaw).toEqual(['cbs_rate', 'ibs_state_rate', 'ibs_municipal_rate']);
    expect(csts.fallbackUnused).toEqual([
      'has_g_ibs_cbs_mono',
      'has_g_transf_cred',
      'has_g_cred_pres_ibs_zfm',
      'has_g_ajuste_compet',
    ]);
    expect(csts.fallbackLaw).toHaveLength(8);
    expect(groups.fallbackLaw).toEqual([]);
  });

  it('nome do campo da API aponta para o campo da tela', () => {
    const state = buildStateRatesConfig(T.rates);
    expect(formFieldFromApi(state.fields, 'uf')).toBe('uf');
    expect(formFieldFromApi(state.fields, 'rate')).toBe('rate');
    expect(formFieldFromApi(state.fields, 'inexistente')).toBeNull();
  });
});

describe('formatação', () => {
  const ctx = { locale: 'pt-BR', yes: 'Sim', no: 'Não', empty: '—' };

  it('percentual com 3 casas, data dd/MM/aaaa, Sim/Não e referência em objeto', () => {
    const rate = rates.fields.find((f) => f.name === 'cbs_rate')!;
    expect(formatFieldValue(rate, 0.9, ctx)).toBe('0,900');
    expect(formatPercent(10.4, 'en-US')).toBe('10.400');
    expect(formatYmd('2026-01-01')).toBe('01/01/2026');
    expect(formatFieldValue(null, true, ctx)).toBe('Sim');
    expect(formatFieldValue(null, false, ctx)).toBe('Não');
    expect(formatFieldValue(null, null, ctx)).toBe('—');
    expect(formatFieldValue(null, { code: '000', description: 'TRIBUTACAO INTEGRAL' }, ctx)).toBe(
      '000 - TRIBUTACAO INTEGRAL'
    );
  });

  it('idioma da tela escolhe o formato numérico', () => {
    expect(localeFromLanguage('BR')).toBe('pt-BR');
    expect(localeFromLanguage('US')).toBe('en-US');
    expect(localeFromLanguage('ES')).toBe('es-ES');
    expect(localeFromLanguage(undefined)).toBe('pt-BR');
  });
});
