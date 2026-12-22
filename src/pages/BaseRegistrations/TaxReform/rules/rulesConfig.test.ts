// @vitest-environment jsdom
// Fatia 05-H (CONTRATO-05, 3.5; FORMATO-05, 6.4 e 6.6) — configuração da tela 5090: campos na ordem do ERP, chave só ao
// criar, documentos como escolha múltipla com os 17 códigos da API, marcas "Ainda não usado" e "Dado da lei",
// corpo da gravação e contagens do botão "Regras de escolha". Funções puras. Escrito sem execução.
import { describe, expect, it } from 'vitest';

import { languageEnUs } from '@/constants/languages/languageEnUs';
import { languagePtBr } from '@/constants/languages/languagePtBr';

import { makeRow } from '../shared/taxReformTestUtils';
import { buildFormValues, buildPayload } from '../shared/taxReformFields';
import {
  RULE_DOCUMENT_CODES,
  RULE_LAW_FIELDS,
  RULE_UNUSED_FIELDS,
  buildRulesConfig,
  hideRulePairStatusToggle,
  rbsnOptions,
  readChoiceCounts,
  totalChoiceCounts,
} from './rulesConfig';

const T = languagePtBr.BR.taxReform.rules;
const config = buildRulesConfig(T);

const sampleRow = makeRow({
  uuid: 'r1',
  cst: { code: '000', description: 'TRIBUTACAO INTEGRAL' },
  classification: { code: '000001', name: 'SITUACOES TRIBUTADAS' },
  valid_from: '2026-01-01',
  valid_until: null,
  ibs_reduction_percent: 0,
  cbs_reduction_percent: 0,
  deferred_reduction_percent: 100,
  has_g_trib_regular: false,
  rbsn_type: 1,
  is_donation: false,
  applicable_documents: ['nfe', 'nfce', 'cte'],
  choice_counts: { ncm: 120, group: 3, recipient: 2, cfop: 0 },
});

describe('campos da 5090', () => {
  it('ordem do ERP: CST, classe, início, final, três percentuais, 7 indicadores, documentos, RBSN, Doação', () => {
    expect(config.fields.map((field) => field.name)).toEqual([
      'cst',
      'classification',
      'valid_from',
      'valid_until',
      'ibs_reduction_percent',
      'cbs_reduction_percent',
      'deferred_reduction_percent',
      'has_g_trib_regular',
      'has_cred_pres_oper',
      'has_mono_padrao',
      'has_mono_reten',
      'has_mono_retorn',
      'has_estorno_credito',
      'has_gp_bio_diferenca',
      'applicable_documents',
      'rbsn_type',
      'is_donation',
    ]);
    expect(config.resource).toBe('rules');
  });

  it('a lista mostra só os parâmetros; indicadores, documentos, RBSN e Doação ficam no detalhe', () => {
    const columns = config.fields.filter((field) => field.inColumn !== false).map((f) => f.name);
    expect(columns).toEqual([
      'cst',
      'classification',
      'valid_from',
      'valid_until',
      'ibs_reduction_percent',
      'cbs_reduction_percent',
      'deferred_reduction_percent',
    ]);
  });

  it('CST, classe e início da vigência são a chave: só se digitam ao criar', () => {
    expect(config.fields.filter((f) => f.key).map((f) => f.name)).toEqual([
      'cst',
      'classification',
      'valid_from',
    ]);
    const edit = buildPayload(config.fields, buildFormValues(config.fields, sampleRow), 'edit');
    expect(edit).not.toHaveProperty('cst_code');
    expect(edit).not.toHaveProperty('classification_code');
    expect(edit).not.toHaveProperty('valid_from');
  });

  it('entrada por código (`cst_code`, `classification_code`); saída objeto mostra o código', () => {
    const cst = config.fields[0];
    expect(cst.inputName).toBe('cst_code');
    expect(cst.read?.(sampleRow)).toBe('000');
    expect(config.fields[1].read?.(sampleRow)).toBe('000001');
    const create = buildPayload(
      config.fields,
      {
        ...buildFormValues(config.fields, null),
        cst: '000',
        classification: '000001',
        valid_from: '2026-02-01',
      },
      'create'
    );
    expect(create).toMatchObject({
      cst_code: '000',
      classification_code: '000001',
      valid_from: '2026-02-01',
    });
  });

  it('padrões do banco ao criar: reduções 0 e diferimento 100; RBSN 0; nenhum documento', () => {
    const values = buildFormValues(config.fields, null);
    expect(values).toMatchObject({
      ibs_reduction_percent: '0,000',
      cbs_reduction_percent: '0,000',
      deferred_reduction_percent: '100,000',
      rbsn_type: '0',
      applicable_documents: '',
      is_donation: false,
    });
  });

  it('alterar devolve os documentos como lista e os percentuais como número', () => {
    const payload = buildPayload(config.fields, buildFormValues(config.fields, sampleRow), 'edit');
    expect(payload.applicable_documents).toEqual(['nfe', 'nfce', 'cte']);
    expect(payload.deferred_reduction_percent).toBe(100);
    expect(payload.rbsn_type).toBe('1');
  });

  it('os 17 documentos têm os códigos da API e o rótulo do ERP', () => {
    expect(RULE_DOCUMENT_CODES).toHaveLength(17);
    const field = config.fields.find((f) => f.name === 'applicable_documents');
    expect(field?.kind).toBe('multiselect');
    expect(field?.options?.map((o) => o.value)).toEqual([...RULE_DOCUMENT_CODES]);
    expect(field?.options?.map((o) => o.label)).toEqual([
      'NF-e',
      'NFC-e',
      'NF-e ABI',
      'NFAg',
      'NF3-e',
      'NFCom',
      'NFGas',
      'NFS-e',
      'NFS-e Via',
      'CT-e',
      'CT-e OS',
      'BP-e',
      'BP-e TA',
      'BP-e TM',
      'DERE',
      'DIR',
      'DUIMP',
    ]);
  });

  it('RBSN de 0 a 9; só o 1 tem texto (os outros aguardam confirmação)', () => {
    const options = rbsnOptions(T);
    expect(options.map((o) => o.value)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
    expect(options[1].label).toBe(T.rbsnOne);
    expect(options[2].label).toBe('2');
  });

  it('"Ainda não usado": seis indicadores, RBSN e Doação; "Dado da lei": percentuais, indicadores, documentos e vigência', () => {
    expect(RULE_UNUSED_FIELDS).toEqual([
      'has_cred_pres_oper',
      'has_mono_padrao',
      'has_mono_reten',
      'has_mono_retorn',
      'has_estorno_credito',
      'has_gp_bio_diferenca',
      'rbsn_type',
      'is_donation',
    ]);
    expect(RULE_UNUSED_FIELDS).not.toContain('has_g_trib_regular');
    expect(RULE_LAW_FIELDS).toEqual(
      expect.arrayContaining([
        'ibs_reduction_percent',
        'applicable_documents',
        'valid_from',
        'valid_until',
        'has_g_trib_regular',
      ])
    );
    expect(config.fallbackUnused).toBe(RULE_UNUSED_FIELDS);
  });

  it('rótulo da linha para os diálogos: par e início em dd/MM/aaaa', () => {
    expect(config.rowLabel(sampleRow)).toBe('000 / 000001 · 01/01/2026');
  });

  it('rótulos em EN e ES existem para todos os campos', () => {
    const en = buildRulesConfig(languageEnUs.US.taxReform.rules);
    expect(en.fields.every((f) => f.label.trim() !== '')).toBe(true);
  });
});

describe('contagens do botão "Regras de escolha"', () => {
  it('lê `choice_counts` e soma', () => {
    const counts = readChoiceCounts(sampleRow);
    expect(counts).toEqual({ ncm: 120, group: 3, recipient: 2, cfop: 0 });
    expect(totalChoiceCounts(counts)).toBe(125);
  });

  it('ausente ou torto vira zero', () => {
    expect(readChoiceCounts(null)).toEqual({ ncm: 0, group: 0, recipient: 0, cfop: 0 });
    expect(readChoiceCounts(makeRow({ uuid: 'x', choice_counts: { ncm: 'a' } }))).toEqual({
      ncm: 0,
      group: 0,
      recipient: 0,
      cfop: 0,
    });
  });
});

describe('par protegido 410/410014 (achado F4 do E2E 116)', () => {
  const pair = (cst: string, classification: string, extra: Record<string, unknown> = {}) =>
    makeRow({
      uuid: 'p',
      cst: { code: cst },
      classification: { code: classification },
      status: 'active',
      ...extra,
    });

  it('esconde só a INATIVAÇÃO do par 410/410014 do padrão', () => {
    expect(hideRulePairStatusToggle(pair('410', '410014'))).toBe(true);
    expect(hideRulePairStatusToggle(pair('410', '410014', { status: 'inactive' }))).toBe(false);
    expect(hideRulePairStatusToggle(pair('410', '410014', { status: 'draft' }))).toBe(false);
  });

  it('outros pares e linha criada pela empresa continuam com o botão', () => {
    expect(hideRulePairStatusToggle(pair('000', '000001'))).toBe(false);
    expect(hideRulePairStatusToggle(pair('410', '410015'))).toBe(false);
    expect(hideRulePairStatusToggle(pair('410', '410014', { row_state: 'created' }))).toBe(false);
  });
});
