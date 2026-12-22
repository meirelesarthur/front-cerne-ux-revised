// @vitest-environment jsdom
// Fatia 05-H (CONTRATO-05, 3.6 e 5.4 a 5.6; FORMATO-05, 6.4) — configuração das quatro listas da 5110: o par vai no corpo
// ao criar e como filtro fixo da lista; grupo e destinatário escolhidos entre os da empresa; destinatário sem
// papel (decisão 21/12); NCM com condição, "Exige grupo?", fonte e o motivo só nas linhas em rascunho. Funções puras. Sem execução.
import { describe, expect, it } from 'vitest';

import { languagePtBr } from '@/constants/languages/languagePtBr';

import { buildFormValues, buildPayload } from '../shared/taxReformFields';
import { makeRow } from '../shared/taxReformTestUtils';
import { buildChoiceConfigs, choiceParams, pairPayload, toOptions } from './choiceConfigs';

const T = languagePtBr.BR.taxReform.choice;
const pair = { cst: '200', classification: '200036' };
const options = {
  groups: toOptions([makeRow({ uuid: 'g', code: 3, description: 'PRODUTOS DOMISSANITARIOS' })]),
  recipients: toOptions([makeRow({ uuid: 'p', code: 1, description: 'CONTRIBUINTE' })]),
};
const configs = buildChoiceConfigs(T, pair, options);

describe('par', () => {
  it('filtro fixo e corpo de criação usam `cst_code` e `classification_code`', () => {
    expect(choiceParams(pair)).toEqual({ cst_code: '200', classification_code: '200036' });
    expect(pairPayload(pair)).toEqual({ cst_code: '200', classification_code: '200036' });
    expect(pairPayload(null)).toEqual({});
  });

  it('as quatro listas apontam para os recursos da API', () => {
    expect(
      [configs.cfop, configs.groups, configs.recipients, configs.ncm].map((c) => c.resource)
    ).toEqual(['cfop-rules', 'group-rules', 'recipient-rules', 'ncm-rules']);
    [configs.cfop, configs.groups, configs.recipients, configs.ncm].forEach((config) => {
      expect(config.fixedPayload).toEqual(pairPayload(pair));
      expect(config.tableName).toContain('200/200036');
    });
  });

  it('o formulário não pede o par: ele entra sozinho ao criar e não vai no PUT', () => {
    const create = buildPayload(
      configs.cfop.fields,
      { cfop: '5101' },
      'create',
      configs.cfop.fixedPayload
    );
    // A função pura monta todos os campos do formulário; a escolha "Por CFOP / Por Operação" do diálogo é que tira o
    // campo escondido do corpo (ver `TaxReformChoice.test.tsx`).
    expect(create).toEqual({
      cst_code: '200',
      classification_code: '200036',
      cfop: '5101',
      operation_uuid: null,
    });
    expect(configs.cfop.fields.map((f) => f.name)).not.toContain('cst');
  });
});

// Decisão "A" do dono (20/12/2026): parâmetros CST × classe por CFOP OU por Operação, nunca os dois na mesma linha.
describe('CFOP / Operação', () => {
  const operations = [
    { value: 'op-1', label: '510201 - VENDA' },
    { value: 'op-2', label: '110201 - COMPRA' },
  ];
  const withOperations = buildChoiceConfigs(
    T,
    { cst: '200', classification: '200036' },
    {
      groups: [],
      recipients: [],
      operations,
    }
  );

  it('escolha exclusiva "Por CFOP / Por Operação": uma opção por campo, CFOP primeiro', () => {
    const choice = withOperations.cfop.exclusiveChoice;
    expect(choice).toEqual({
      label: T.blocks.cfop.mode.label,
      hint: T.blocks.cfop.note,
      options: [
        { value: 'cfop', label: T.blocks.cfop.mode.cfop, field: 'cfop' },
        { value: 'operation', label: T.blocks.cfop.mode.operation, field: 'operation' },
      ],
    });
    expect(T.blocks.cfop.note).toBe(
      'Cada linha vale para um CFOP ou para uma Operação, como no ERP.'
    );
    expect(T.blocks.cfop.hint).toContain('informe um dos dois');
    expect(T.blocks.cfop.operationHint).toContain('informe um dos dois');
    expect(T.blocks.cfop.note).not.toContain('os dois casos');
  });

  it('CFOP e Operação são chave; a Operação é um seletor que vai em `operation_uuid`', () => {
    const [cfop, operation, operationLabel] = withOperations.cfop.fields;
    expect(cfop).toMatchObject({ name: 'cfop', key: true, maxLength: 4, required: false });
    expect(operation).toMatchObject({
      name: 'operation',
      inputName: 'operation_uuid',
      kind: 'select',
      key: true,
      required: false,
      inColumn: false,
      options: operations,
    });
    // A coluna mostra "código - descrição" da Operação da linha.
    expect(operationLabel).toMatchObject({ name: 'operation_label', inForm: false });
    expect(
      operationLabel.read?.(
        makeRow({ uuid: 'x', operation: { uuid: 'op-1', code: 510201, description: 'VENDA' } })
      )
    ).toBe('510201 - VENDA');
    expect(operationLabel.read?.(makeRow({ uuid: 'x', operation: null }))).toBeNull();
  });

  it('só Operação: o corpo leva `operation_uuid` e `cfop` nulo', () => {
    const create = buildPayload(
      withOperations.cfop.fields,
      { cfop: '', operation: 'op-1' },
      'create',
      withOperations.cfop.fixedPayload
    );
    expect(create).toEqual({ ...PAIR_BODY, cfop: null, operation_uuid: 'op-1' });
  });

  it('ao alterar, nenhum dos dois vai (chave imutável)', () => {
    const row = makeRow({
      uuid: 'x',
      cfop: '5101',
      operation: { uuid: 'op-1', code: 510201, description: 'VENDA' },
    });
    const values = buildFormValues(withOperations.cfop.fields, row);
    expect(values).toMatchObject({ cfop: '5101', operation: 'op-1' });
    const edit = buildPayload(withOperations.cfop.fields, values, 'edit');
    expect(edit).not.toHaveProperty('cfop');
    expect(edit).not.toHaveProperty('operation_uuid');
  });

  it('rótulo da linha: CFOP, Operação ou os dois', () => {
    const label = T.blocks.cfop.fields.operation;
    expect(withOperations.cfop.rowLabel(makeRow({ uuid: 'x', cfop: '5101' }))).toBe('CFOP 5101');
    expect(
      withOperations.cfop.rowLabel(
        makeRow({ uuid: 'x', cfop: null, operation: { uuid: 'o', code: 7, description: 'VENDA' } })
      )
    ).toBe(`${label} 7 - VENDA`);
    expect(
      withOperations.cfop.rowLabel(
        makeRow({
          uuid: 'x',
          cfop: '5101',
          operation: { uuid: 'o', code: 7, description: 'VENDA' },
        })
      )
    ).toBe(`CFOP 5101 · ${label} 7 - VENDA`);
  });

  it('título renomeado e texto de ajuda do ERP', () => {
    expect(T.blocks.cfop.title).toBe('Parâmetros CST × classe (CFOP / Operação)');
    expect(T.blocks.cfop.note).toBe(
      'Cada linha vale para um CFOP ou para uma Operação, como no ERP.'
    );
  });
});

const PAIR_BODY = { cst_code: '200', classification_code: '200036' };

describe('grupo e destinatário', () => {
  it('grupo é um seletor da lista da empresa; o código vira `group_code` e a descrição é só coluna', () => {
    const [group, description] = configs.groups.fields;
    expect(group).toMatchObject({ kind: 'select', key: true, inputName: 'group_code' });
    expect(group.options).toEqual([{ value: '3', label: '3 - PRODUTOS DOMISSANITARIOS' }]);
    const row = makeRow({ uuid: 'r', group: { code: 3, description: 'PRODUTOS DOMISSANITARIOS' } });
    expect(group.read?.(row)).toBe(3);
    expect(description.read?.(row)).toBe('PRODUTOS DOMISSANITARIOS');
    expect(description.inForm).toBe(false);
    expect(
      buildPayload(configs.groups.fields, { group: '3' }, 'create', configs.groups.fixedPayload)
    ).toEqual({
      cst_code: '200',
      classification_code: '200036',
      group_code: '3',
    });
  });

  it('destinatário não tem papel (decisão 21/12, como no ERP): a chave é só a classificação no par', () => {
    expect(configs.recipients.fields.find((f) => f.name === 'role')).toBeUndefined();
    expect(configs.recipients.fields.filter((f) => f.key).map((f) => f.name)).toEqual([
      'recipient',
    ]);
    const payload = buildPayload(
      configs.recipients.fields,
      { recipient: '1' },
      'create',
      configs.recipients.fixedPayload
    );
    expect(payload).toEqual({ ...PAIR_BODY, recipient_code: '1' });
    const row = makeRow({ uuid: 'p', recipient: { code: 1, description: 'CONTRIBUINTE' } });
    expect(configs.recipients.rowLabel(row)).toBe('1 - CONTRIBUINTE');
  });
});

describe('NCM', () => {
  const draft = makeRow({
    uuid: 'n1',
    status: 'draft',
    ncm: { code: '04012090', description: 'Leite cru' },
    requires_group: true,
    condition_text: 'Só leite pasteurizado.',
    condition_inherited: true,
    source_reference: 'LC 214/2025, art. 138',
    review_note: 'Aguarda o especialista.',
  });
  const active = { ...draft, status: 'active' as const };

  it('colunas: NCM, descrição, exige grupo, condição, fonte e motivo do rascunho', () => {
    expect(configs.ncm.fields.filter((f) => f.inColumn !== false).map((f) => f.name)).toEqual([
      'ncm',
      'ncm_description',
      'requires_group',
      'condition_text',
      'source_reference',
      'review_note',
    ]);
    expect(configs.ncm.fields[0].read?.(draft)).toBe('04012090');
  });

  it('o motivo só aparece na linha em rascunho (Editando)', () => {
    const reviewNote = configs.ncm.fields.find((f) => f.name === 'review_note');
    expect(reviewNote?.read?.(draft)).toBe('Aguarda o especialista.');
    expect(reviewNote?.read?.(active)).toBeNull();
  });

  it('só NCM, "Exige grupo?" e condição vão na entrada; fonte e motivo são só leitura', () => {
    const formNames = configs.ncm.fields.filter((f) => f.inForm !== false).map((f) => f.name);
    expect(formNames).toEqual(['ncm', 'requires_group', 'condition_text']);
  });

  it('nova linha nasce exigindo grupo (padrão do banco)', () => {
    expect(buildFormValues(configs.ncm.fields, null)).toMatchObject({ requires_group: true });
    const payload = buildPayload(
      configs.ncm.fields,
      { ncm: '04012090', requires_group: true, condition_text: '' },
      'create',
      configs.ncm.fixedPayload
    );
    expect(payload).toMatchObject({ ncm: '04012090', requires_group: true, cst_code: '200' });
  });

  it('alterar mostra a condição efetiva (a da cópia ou a herdada do padrão)', () => {
    expect(buildFormValues(configs.ncm.fields, draft).condition_text).toBe(
      'Só leite pasteurizado.'
    );
  });
});
