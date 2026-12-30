// Fatia 01-C (CONTRATO-01 + FORMATO-01A) — tradução API ↔ formulário dos "Parâmetros IBS/CBS": critérios de aceite 1
// (valores do print), 7 (a ordem de compra não muda ao salvar), 10 (RPA nunca é enviado) e 14 (pares e Operações
// viajam como uuid). Funções puras; sem chamada de rede. Não executado pelo autor (a execução é do Tester).
import { describe, expect, it } from 'vitest';

import type { IbsCbsDefault } from '@/@types/v2/IbsCbsDefaults';

import { allDocumentsOff, toForm, toPayload } from './ibsCbsDefaultForm';

const code = (uuid: string, value: string) => ({ uuid, code: value, description: null });

// Valores do print do ERP (ordem de compra "como está": aqui, desligada).
function printDefault(overrides: Partial<IbsCbsDefault> = {}): IbsCbsDefault {
  return {
    configured: true,
    calc_nfe_out: true,
    calc_nfe_in: true,
    calc_nfe_in_own_only: true,
    calc_cte: false,
    calc_nfse: false,
    calc_rpa: false,
    calc_purchase_order: false,
    outbound_operation: { uuid: 'op-out', code: 510298, name: 'Venda a prazo' },
    inbound_operation: null,
    legacy_cst: code('cst-410', '410'),
    legacy_classification: code('cls-410031', '410031'),
    cst: code('cst-000', '000'),
    classification: code('cls-000001', '000001'),
    updated_by: { name: 'Ana' },
    updated_at: '2026-12-16T10:00:00Z',
    ...overrides,
  };
}

describe('toForm', () => {
  it('lê as respostas do print: saída e entrada Sim, somente própria Sim, CT-e e NFS-e Não', () => {
    const form = toForm(printDefault());
    expect(form).toMatchObject({
      nfe_out: true,
      nfe_in: true,
      nfe_in_own_only: true,
      cte: false,
      nfse: false,
      purchase_order: false,
      legacy_cst_uuid: 'cst-410',
      legacy_classification_uuid: 'cls-410031',
      cst_uuid: 'cst-000',
      classification_uuid: 'cls-000001',
    });
    expect(form.outbound_operation).toEqual({ value: 'op-out', label: '510298 - Venda a prazo' });
    expect(form.inbound_operation).toBeNull();
  });

  it('ordem de compra aparece como a empresa tem hoje', () => {
    expect(toForm(printDefault({ calc_purchase_order: true })).purchase_order).toBe(true);
    expect(toForm(printDefault({ calc_purchase_order: false })).purchase_order).toBe(false);
  });

  it('RPA não existe no formulário, mesmo que a API traga `true` por engano', () => {
    expect(Object.keys(toForm(printDefault({ calc_rpa: true })))).not.toContain('rpa');
  });
});

describe('toPayload', () => {
  it('ordem de compra intocada: a chave `calc_purchase_order` não vai (desligada)', () => {
    const loaded = toForm(printDefault());
    const payload = toPayload({ ...loaded, cte: true }, 'Conferido', loaded);
    expect(payload).not.toBeNull();
    expect(Object.keys(payload ?? {})).not.toContain('calc_purchase_order');
  });

  it('ordem de compra intocada: a chave `calc_purchase_order` não vai (ligada)', () => {
    const loaded = toForm(printDefault({ calc_purchase_order: true }));
    const payload = toPayload({ ...loaded, cte: true }, 'Conferido', loaded);
    expect(Object.keys(payload ?? {})).not.toContain('calc_purchase_order');
  });

  it('ordem de compra trocada pela pessoa: a chave vai com o novo valor', () => {
    const loaded = toForm(printDefault());
    expect(toPayload({ ...loaded, purchase_order: true }, 'x', loaded)?.calc_purchase_order).toBe(
      true
    );
    const on = toForm(printDefault({ calc_purchase_order: true }));
    expect(toPayload({ ...on, purchase_order: false }, 'x', on)?.calc_purchase_order).toBe(false);
  });

  it('nunca envia `calc_rpa`', () => {
    const loaded = toForm(printDefault());
    expect(Object.keys(toPayload(loaded, 'x', loaded) ?? {})).not.toContain('calc_rpa');
  });

  it('CT-e e NFS-e editáveis viajam como `calc_cte` e `calc_nfse`', () => {
    const loaded = toForm(printDefault());
    expect(toPayload({ ...loaded, cte: true, nfse: true }, 'x', loaded)).toMatchObject({
      calc_cte: true,
      calc_nfse: true,
    });
  });

  it('monta o estado completo: booleanos, uuids, chaves `legacy_*` e de Operação sempre presentes', () => {
    const loaded = toForm(printDefault());
    expect(toPayload(loaded, 'Motivo', loaded)).toEqual({
      calc_nfe_out: true,
      calc_nfe_in: true,
      calc_nfe_in_own_only: true,
      calc_cte: false,
      calc_nfse: false,
      cst_uuid: 'cst-000',
      classification_uuid: 'cls-000001',
      legacy_cst_uuid: 'cst-410',
      legacy_classification_uuid: 'cls-410031',
      outbound_operation_uuid: 'op-out',
      inbound_operation_uuid: null,
      reason: 'Motivo',
    });
  });

  it('par das notas antigas aceita vazio, mas as chaves seguem no envio (com `null`)', () => {
    const loaded = toForm(printDefault());
    const form = { ...loaded, legacy_cst_uuid: null, legacy_classification_uuid: null };
    const payload = toPayload(form, 'x', loaded);
    expect(payload).toMatchObject({ legacy_cst_uuid: null, legacy_classification_uuid: null });
    expect(Object.keys(payload ?? {})).toEqual(
      expect.arrayContaining(['legacy_cst_uuid', 'legacy_classification_uuid'])
    );
  });

  it('sem o par padrão não monta o envio (campo obrigatório)', () => {
    const loaded = toForm(printDefault());
    expect(toPayload({ ...loaded, classification_uuid: null }, 'x', loaded)).toBeNull();
    expect(toPayload({ ...loaded, cst_uuid: null }, 'x', loaded)).toBeNull();
  });

  it('não leva `id` nem a lista antiga `calc_documents`', () => {
    const loaded = toForm(printDefault());
    const keys = Object.keys(toPayload(loaded, 'x', loaded) ?? {});
    expect(keys).not.toContain('id');
    expect(keys).not.toContain('calc_documents');
  });
});

describe('todos os documentos em "Não"', () => {
  it('é aceito (gera envio) e dispara o aviso', () => {
    const loaded = toForm(printDefault());
    const off = { ...loaded, nfe_out: false, nfe_in: false };
    expect(allDocumentsOff(off)).toBe(true);
    expect(toPayload(off, 'x', loaded)).toMatchObject({ calc_nfe_out: false, calc_nfe_in: false });
  });

  it('com a ordem de compra ligada, não é "todos em Não"', () => {
    const loaded = toForm(printDefault({ calc_purchase_order: true }));
    expect(allDocumentsOff({ ...loaded, nfe_out: false, nfe_in: false })).toBe(false);
  });
});
