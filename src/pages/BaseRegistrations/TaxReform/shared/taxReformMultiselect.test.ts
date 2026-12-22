// @vitest-environment jsdom
// Fatia 05-H — extensões ADITIVAS da base: campo de escolha múltipla (documentos permitidos da 5090) e `fixedPayload`
// (par CST x classe das listas da 5110). Nada do comportamento anterior muda. Funções puras. Escrito sem execução.
import { describe, expect, it } from 'vitest';

import { makeRow } from './taxReformTestUtils';
import {
  type TaxReformField,
  buildFormValues,
  buildPayload,
  changedFields,
  joinMultiselect,
  multiselectCodes,
  validateForm,
} from './taxReformFields';
import { formatFieldValue, formatFormValue } from './taxReformFormat';

const options = [
  { value: 'nfe', label: 'NF-e' },
  { value: 'nfce', label: 'NFC-e' },
  { value: 'nfse', label: 'NFS-e' },
];
const docs: TaxReformField = {
  name: 'applicable_documents',
  label: 'Documentos',
  kind: 'multiselect',
  options,
};
const key: TaxReformField = {
  name: 'cfop',
  label: 'CFOP',
  kind: 'text',
  key: true,
  required: true,
};
const ctx = { locale: 'pt-BR', yes: 'Sim', no: 'Não' };

describe('escolha múltipla', () => {
  it('lê e junta os códigos na ordem das opções, não na ordem do clique', () => {
    expect(multiselectCodes('nfe, nfse')).toEqual(['nfe', 'nfse']);
    expect(multiselectCodes('')).toEqual([]);
    expect(multiselectCodes(true)).toEqual([]);
    expect(joinMultiselect(['nfse', 'nfe'], options)).toBe('nfe,nfse');
    expect(joinMultiselect(['zzz', 'nfe'], options)).toBe('nfe,zzz');
  });

  it('o formulário nasce do array da resposta (alterar) ou vazio (nova)', () => {
    const row = makeRow({ uuid: 'r', applicable_documents: ['nfe', 'nfse'] });
    expect(buildFormValues([docs], row)).toEqual({ applicable_documents: 'nfe,nfse' });
    expect(buildFormValues([docs], null)).toEqual({ applicable_documents: '' });
    expect(buildFormValues([docs], makeRow({ uuid: 'r', applicable_documents: null }))).toEqual({
      applicable_documents: '',
    });
  });

  it('o corpo da gravação volta a ser lista, inclusive vazia (desmarcar tudo)', () => {
    expect(buildPayload([docs], { applicable_documents: 'nfe,nfce' }, 'edit')).toEqual({
      applicable_documents: ['nfe', 'nfce'],
    });
    expect(buildPayload([docs], { applicable_documents: '' }, 'edit')).toEqual({
      applicable_documents: [],
    });
  });

  it('lista e confirmação mostram o rótulo de cada documento', () => {
    expect(formatFieldValue(docs, ['nfe', 'nfse'], ctx)).toBe('NF-e, NFS-e');
    expect(formatFieldValue(docs, [], { ...ctx, empty: '—' })).toBe('—');
    expect(formatFormValue(docs, 'nfe,nfce', ctx)).toBe('NF-e, NFC-e');
  });

  it('marcar ou desmarcar um documento aparece em "O que muda"', () => {
    const changes = changedFields(
      [docs],
      { applicable_documents: 'nfe' },
      { applicable_documents: 'nfe,nfse' },
      'edit'
    );
    expect(changes).toHaveLength(1);
    expect(changes[0].after).toBe('nfe,nfse');
  });

  it('sem documento marcado não é erro de formulário (o servidor decide)', () => {
    expect(validateForm([docs], { applicable_documents: '' }, 'create')).toEqual({});
  });
});

describe('`fixedPayload` (par da 5110)', () => {
  const fixed = { cst_code: '000', classification_code: '000001' };

  it('entra no corpo ao CRIAR, antes dos campos do formulário', () => {
    expect(buildPayload([key], { cfop: '5101' }, 'create', fixed)).toEqual({
      cst_code: '000',
      classification_code: '000001',
      cfop: '5101',
    });
  });

  it('não entra ao alterar (o PUT não muda a chave) nem quando não foi pedido', () => {
    expect(buildPayload([{ ...key, key: false }], { cfop: '5101' }, 'edit', fixed)).toEqual({
      cfop: '5101',
    });
    expect(buildPayload([key], { cfop: '5101' }, 'create')).toEqual({ cfop: '5101' });
  });
});
