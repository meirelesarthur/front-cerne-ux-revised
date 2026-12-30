// Fatia 05-G — leitura das recusas (FORMATO-05, 6.5) e dos avisos (`meta.warnings`) das tabelas da reforma: 422 plano por
// campo vai para o campo certo (nome de entrada → campo da tela), `code` estável vira o texto do idioma, motivo é
// separado, 409 de cópia não pronta e 403 são reconhecidos; aviso vira texto por `code` e nunca impede nada.
// Escrito sem execução (regra da esteira 116).
import { describe, expect, it } from 'vitest';

import { languagePtBr } from '@/constants/languages/languagePtBr';

import {
  TAX_REFORM_ERROR_CODES,
  isCopyNotReadyError,
  isForbiddenError,
  readTaxReformError,
  readTaxReformPairUsages,
} from './taxReformErrors';
import { axiosError } from './taxReformTestUtils';
import { TAX_REFORM_WARNING_CODES, warningKey, warningText } from './taxReformWarnings';

import { buildClassesConfig } from '../classes/classesConfig';
import { buildCreditsConfig } from '../credits/creditsConfig';
import { buildCstsConfig } from '../csts/cstsConfig';
import { buildRatesConfig, buildStateRatesConfig } from '../rates/ratesConfig';
import { buildRulesConfig } from '../rules/rulesConfig';

const C = languagePtBr.BR.taxReform.common;
const fields = buildStateRatesConfig(languagePtBr.BR.taxReform.rates).fields;

describe('recusa da gravação', () => {
  it('validação 422 plana: a mensagem vai para o campo da tela, com o nome de entrada da API', () => {
    const problem = readTaxReformError(
      axiosError(422, { errors: { uf: ['UF inexistente.'], rate: ['Máximo 100.'] } }),
      fields,
      C.errors
    );
    expect(problem.fields).toEqual({ uf: 'UF inexistente.', rate: 'Máximo 100.' });
    expect(problem.reason).toBe(false);
    expect(problem.message).toBe('UF inexistente.');
  });

  it('motivo: por `code` ou por campo `reason`, separado dos campos', () => {
    expect(
      readTaxReformError(
        axiosError(422, { code: TAX_REFORM_ERROR_CODES.REASON_REQUIRED }),
        fields,
        C.errors
      )
    ).toMatchObject({ reason: true, message: C.errors.reasonRequired, fields: {} });
    expect(
      readTaxReformError(
        axiosError(422, { errors: { reason: ['Obrigatório.'] } }),
        fields,
        C.errors
      )
    ).toMatchObject({ reason: true, message: 'Obrigatório.' });
  });

  it('chave repetida cai no campo-chave quando a API não aponta campo', () => {
    const problem = readTaxReformError(
      axiosError(422, { code: TAX_REFORM_ERROR_CODES.DUPLICATE_KEY }),
      fields,
      C.errors
    );
    expect(problem.fields).toEqual({ uf: C.errors.duplicateKey });
  });

  it('chave repetida com o campo apontado pela API (início da vigência das alíquotas) fica só nesse campo', () => {
    const rates = buildRatesConfig(languagePtBr.BR.taxReform.rates).fields;
    const message = 'Já existe nesta empresa a linha de 2027 começando em 01/03/2027. Escolha outra data de início.';
    const problem = readTaxReformError(
      axiosError(422, { code: TAX_REFORM_ERROR_CODES.DUPLICATE_KEY, errors: { fields: { starts_on: [message] } } }),
      rates,
      C.errors
    );
    expect(problem.fields).toEqual({ starts_on: message });
  });

  it('Id repetido do CST: cai no campo Id, com o texto do idioma ou o da API', () => {
    const csts = buildCstsConfig(languagePtBr.BR.taxReform.csts).fields;
    expect(
      readTaxReformError(
        axiosError(422, { code: TAX_REFORM_ERROR_CODES.DUPLICATE_KEY }),
        csts,
        C.errors
      ).fields
    ).toEqual({ code: C.errors.duplicateKey });
    expect(
      readTaxReformError(
        axiosError(422, { errors: { fields: { key: ['Já existe um CST com este código.'] } } }),
        csts,
        C.errors
      ).fields
    ).toEqual({ code: 'Já existe um CST com este código.' });
  });

  it('Id da classe fora do formato de 6 dígitos: a mensagem da API vai para o campo Id', () => {
    const classes = buildClassesConfig(languagePtBr.BR.taxReform.classes).fields;
    const problem = readTaxReformError(
      axiosError(422, { errors: { code: ['O Id da classe deve ter 6 dígitos.'] } }),
      classes,
      C.errors
    );
    expect(problem.fields).toEqual({ code: 'O Id da classe deve ter 6 dígitos.' });
    expect(problem.message).toBe('O Id da classe deve ter 6 dígitos.');
  });

  it('par CST x classe que não existe no padrão: a recusa vai para o campo apontado pela API', () => {
    const rules = buildRulesConfig(languagePtBr.BR.taxReform.rules).fields;
    const problem = readTaxReformError(
      axiosError(422, {
        code: 'tax_reform.reference_not_found',
        errors: { fields: { classification_code: ['Esta classe não existe para o CST 200.'] } },
      }),
      rules,
      C.errors
    );
    expect(problem.fields).toEqual({ classification: 'Esta classe não existe para o CST 200.' });
  });

  it('Id do crédito presumido que não existe no padrão da GB: mensagem no campo Id', () => {
    const credits = buildCreditsConfig(languagePtBr.BR.taxReform.credits).fields;
    const problem = readTaxReformError(
      axiosError(422, { errors: { fields: { code: ['O Id 14 não existe no padrão da GB.'] } } }),
      credits,
      C.errors
    );
    expect(problem.fields).toEqual({ code: 'O Id 14 não existe no padrão da GB.' });
  });

  it.each([
    [TAX_REFORM_ERROR_CODES.PROTECTED_ROW, 'protectedRow'],
    [TAX_REFORM_ERROR_CODES.IN_USE, 'inUse'],
    [TAX_REFORM_ERROR_CODES.OWNER_MISMATCH, 'ownerMismatch'],
    [TAX_REFORM_ERROR_CODES.NOT_FOUND, 'notFound'],
    [TAX_REFORM_ERROR_CODES.STANDARD_READONLY, 'standardReadonly'],
    [TAX_REFORM_ERROR_CODES.STATUS_NOT_ALLOWED, 'statusNotAllowed'],
    [TAX_REFORM_ERROR_CODES.DUPLICATE_RECIPIENT_COMBINATION, 'duplicateRecipientCombination'],
  ] as const)('código %s vira o texto do idioma', (code, key) => {
    const problem = readTaxReformError(axiosError(422, { code }), fields, C.errors);
    expect(problem.message).toBe(C.errors[key]);
    expect(problem.fields).toEqual({});
  });

  it('403 sem código usa o texto de permissão; erro sem nada usa a mensagem da API ou a genérica', () => {
    expect(readTaxReformError(axiosError(403, {}), fields, C.errors).message).toBe(
      C.errors.forbidden
    );
    expect(
      readTaxReformError(axiosError(500, { message: 'Falhou.' }), fields, C.errors).message
    ).toBe('Falhou.');
    expect(readTaxReformError(new Error('rede'), fields, C.errors).message).toBe(C.errors.generic);
  });

  it('reconhece cópia não pronta (409) e falta de permissão (403) na leitura', () => {
    expect(
      isCopyNotReadyError(axiosError(409, { code: TAX_REFORM_ERROR_CODES.COPY_NOT_READY }))
    ).toBe(true);
    expect(isCopyNotReadyError(axiosError(500, {}))).toBe(false);
    expect(isForbiddenError(axiosError(403, {}))).toBe(true);
    expect(isForbiddenError(axiosError(404, {}))).toBe(false);
  });
});

describe('texto dos avisos', () => {
  const label = (field: string) => (field === 'has_g_red' ? 'Ind. redução?' : field);

  it('dado da lei: com a fonte e com os campos; sem fonte, o texto curto', () => {
    expect(
      warningText(
        {
          code: TAX_REFORM_WARNING_CODES.LAW_VALUE,
          message: 'x',
          source: 'Nota Técnica 2025.002 v1.61',
          fields: ['has_g_red'],
        },
        C.warnings,
        label
      )
    ).toBe(
      `${C.warnings.law.replace('{source}', 'Nota Técnica 2025.002 v1.61')} ${C.warnings.lawFields.replace('{fields}', 'Ind. redução?')}`
    );
    expect(
      warningText({ code: TAX_REFORM_WARNING_CODES.LAW_VALUE, message: 'x' }, C.warnings)
    ).toBe(C.warnings.lawNoSource);
  });

  it('empate, CFOP de venda comum, par com listas e ano sem alíquota', () => {
    expect(warningText({ code: TAX_REFORM_WARNING_CODES.TIE, message: 'x' }, C.warnings)).toBe(
      C.warnings.tie
    );
    expect(
      warningText(
        { code: TAX_REFORM_WARNING_CODES.COMMON_SALE_CFOP, message: 'x', cfop: '5102' },
        C.warnings
      )
    ).toContain('5102');
    expect(
      warningText(
        { code: TAX_REFORM_WARNING_CODES.PAIR_HAS_LISTS, message: 'x', lists: ['ncm', 'group'] },
        C.warnings
      )
    ).toContain('ncm, group');
    // Com os nomes do idioma, a pessoa não lê o código da lista.
    expect(
      warningText(
        { code: TAX_REFORM_WARNING_CODES.PAIR_HAS_LISTS, message: 'x', lists: ['ncm', 'group'] },
        C.warnings,
        undefined,
        languagePtBr.BR.taxReform.choice.reach.lists
      )
    ).toContain('NCM, grupo');
    expect(
      warningText(
        { code: TAX_REFORM_WARNING_CODES.YEAR_FALLBACK, message: 'x', year: 2027 },
        C.warnings
      )
    ).toContain('2027');
  });

  it('código desconhecido usa a mensagem do servidor; a chave do aviso é estável', () => {
    const unknown = { code: 'tax_reform.novo', message: 'Texto do servidor.' };
    expect(warningText(unknown, C.warnings)).toBe('Texto do servidor.');
    expect(warningKey(unknown, 0)).toBe(warningKey(unknown, 0));
    expect(warningKey(unknown, 0)).not.toBe(warningKey(unknown, 1));
  });
});

// Decisão "A" (19/12/2026), 5110 por CFOP / Operação: códigos novos sem campo viram o texto do idioma.
describe('referência inexistente e chave imutável', () => {
  it.each([
    [TAX_REFORM_ERROR_CODES.REFERENCE_NOT_FOUND, C.errors.referenceNotFound],
    [TAX_REFORM_ERROR_CODES.KEY_IMMUTABLE, C.errors.keyImmutable],
  ])('%s', (code, expected) => {
    expect(readTaxReformError(axiosError(422, { code, message: 'x' }), [], C.errors).message).toBe(
      expected
    );
  });

  it('com campo, a mensagem vai para o campo da Operação (`operation_uuid` → `operation`)', () => {
    const problem = readTaxReformError(
      axiosError(422, {
        code: TAX_REFORM_ERROR_CODES.REFERENCE_NOT_FOUND,
        errors: { operation_uuid: ['A Operação não existe.'] },
      }),
      [{ name: 'operation', inputName: 'operation_uuid', label: 'Operação', kind: 'select' }],
      C.errors
    );
    expect(problem.fields).toEqual({ operation: 'A Operação não existe.' });
  });
});

// Decisão do dono 19/12 ("A"): "Desligar" CST da classe recusado porque o par está em uso.
describe('par em uso (`tax_reform.pair_in_use`)', () => {
  it('lê `errors.usages` com label e quantidade; item sem label é ignorado', () => {
    const error = axiosError(422, {
      code: TAX_REFORM_ERROR_CODES.PAIR_IN_USE,
      errors: {
        usages: [
          { type: 'product_fiscal', label: 'Produtos', count: 3 },
          { type: 'x', count: 1 },
          { type: 'operation_rule', label: 'Regras por Operação', count: '2' },
        ],
      },
    });
    expect(readTaxReformError(error, [], C.errors).code).toBe('tax_reform.pair_in_use');
    expect(readTaxReformPairUsages(error)).toEqual([
      { type: 'product_fiscal', label: 'Produtos', count: 3 },
      { type: 'operation_rule', label: 'Regras por Operação', count: 2 },
    ]);
  });

  it('sem `errors.usages` (ou erro que não é do axios) devolve lista vazia', () => {
    expect(readTaxReformPairUsages(axiosError(422, { code: 'tax_reform.pair_in_use' }))).toEqual(
      []
    );
    expect(readTaxReformPairUsages(new Error('x'))).toEqual([]);
  });
});
