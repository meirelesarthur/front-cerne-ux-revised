// Pré-validação da NF-e (C-06; ESP-15 regra 10, aceites 6 e 7; onda F6 da fila fiscal, 03/12/2026).
import { describe, expect, it } from 'vitest';

import {
  blockingIssues,
  canTransmit,
  groupIssues,
  type NfeIssueTexts,
  nfeIssueMessage,
  nfePreValidation,
  type NfePreValidationInput,
  type NfePreValidationItem,
} from './nfePreValidation';

const TODAY = '2026-12-03';

const item = (over: Partial<NfePreValidationItem> = {}): NfePreValidationItem => ({
  key: 'i1',
  position: 1,
  product_uuid: 'p-soja',
  product_name: 'Soja em grão',
  quantity: 30000,
  unit_price: 2.1,
  accepted: true,
  issues_invoice: true,
  fiscal_missing: [],
  cfop: '6101',
  tax_missing: [],
  message_length: 80,
  message_over_limit: false,
  ...over,
});

const ready = (over: Partial<NfePreValidationInput> = {}): NfePreValidationInput => ({
  today: TODAY,
  issuer: {
    uuid: 'e1',
    name: 'Fazenda Santa Rita',
    certificate_valid_until: '2027-08-31',
    has_series: true,
  },
  operation: {
    uuid: 'op17',
    name: 'Venda de soja — Tocantins',
    is_enabled: true,
    unsupported: null,
  },
  recipient: {
    name: 'Cooperativa Agroindustrial Vale Verde',
    document: '51.927.364/0001-52',
    foreign: false,
    contributor: true,
    state_registration: '104998877',
    email: 'fiscal@valeverde.test',
  },
  scope: 'fora',
  operation_cfop: '6101',
  items: [item()],
  financial: {
    generates: true,
    total: 63000,
    installments: [{ due_date: '2027-01-02', value: 63000 }],
    apportionment_problem: null,
  },
  ...over,
});

const codes = (input: NfePreValidationInput) => nfePreValidation(input).map((i) => i.code);

describe('vínculos, tipo da nota, pagamento e guia (29/12/2026, front oficial)', () => {
  const links = {
    ref_nfe: null,
    order_number: null,
    vehicle_plate: null,
    note_type_required: false,
    note_type: null,
    payment_type: '15',
    type_guide: null,
    uf_guide: null,
    number_guide: null,
  };
  const operation = { uuid: 'op', name: 'Remessa', is_enabled: true, unsupported: null };

  it('a Operação exige nota de origem, pedido e veículo: cada falta impede, com o campo', () => {
    const input = ready({ operation: { ...operation, requires: { invoice: true, order: true, vehicle: true } }, links });
    const found = nfePreValidation(input).filter((i) => i.blocking);
    expect(found.map((i) => i.code)).toEqual(['invoice_link_missing', 'order_link_missing', 'vehicle_link_missing']);
    expect(found.map((i) => (i.target.kind === 'field' ? i.target.field : null))).toEqual([
      'ref_nfe',
      'order_number',
      'vehicle_plate',
    ]);
    expect(
      codes({ ...input, links: { ...links, ref_nfe: '1'.repeat(44), order_number: '12', vehicle_plate: 'ABC1D23' } })
    ).toEqual([]);
  });

  it('nota de débito ou crédito sem o tipo e nota sem forma de pagamento são impedidas', () => {
    expect(codes(ready({ links: { ...links, note_type_required: true } }))).toEqual(['note_type_missing']);
    expect(codes(ready({ links: { ...links, payment_type: null } }))).toEqual(['payment_missing']);
    // Nota gravada antes de o campo existir não vira pendência.
    expect(codes(ready({ links: { ...links, payment_type: undefined } }))).toEqual([]);
  });

  it('guia com tipo pede a UF e o número', () => {
    expect(codes(ready({ links: { ...links, type_guide: '1' } }))).toEqual(['guide_uf_missing', 'guide_number_missing']);
    expect(codes(ready({ links: { ...links, type_guide: '1', uf_guide: 'TO', number_guide: '9' } }))).toEqual([]);
  });
});

describe('nfePreValidation', () => {
  it('nota completa: nenhuma pendência, pode transmitir', () => {
    const issues = nfePreValidation(ready());
    expect(issues).toEqual([]);
    expect(canTransmit(issues)).toBe(true);
  });

  it('aceite 7 (H-05): os três erros plantados são apontados antes da transmissão, cada um no seu grupo', () => {
    const issues = nfePreValidation(
      ready({
        recipient: {
          name: 'Armazéns Serra Azul Ltda',
          document: '47.293.618/0001-50',
          foreign: false,
          contributor: true,
          state_registration: '12345',
          email: 'x@serraazul.test',
        },
        scope: 'fora',
        operation_cfop: '6101',
        items: [item({ product_name: 'Milho em grão', fiscal_missing: ['NCM'], cfop: '5101' })],
      })
    );
    expect(issues.map((i) => i.code)).toEqual([
      'recipient_ie_invalid',
      'product_incomplete',
      'cfop_scope',
    ]);
    expect(issues.every((i) => i.blocking)).toBe(true);
    expect(canTransmit(issues)).toBe(false);
    expect(groupIssues(issues).map((g) => g.group)).toEqual(['recipient', 'items']);
  });

  it('aceite 6: produto sem NCM leva ao painel lateral do produto (sem sair da nota)', () => {
    const [found] = nfePreValidation(ready({ items: [item({ fiscal_missing: ['NCM'] })] }));
    expect(found.code).toBe('product_incomplete');
    expect(found.target).toEqual({ kind: 'product', key: 'i1', product_uuid: 'p-soja' });
    expect(found.params.missing).toBe('NCM');
  });

  it('bloqueia só o que impede a emissão: certificado perto de vencer e destinatário sem e-mail são avisos', () => {
    const issues = nfePreValidation(
      ready({
        issuer: {
          uuid: 'e2',
          name: 'Boa Vista Grãos',
          certificate_valid_until: '2026-12-23',
          has_series: true,
        },
        recipient: { ...ready().recipient!, email: null },
      })
    );
    expect(issues.map((i) => [i.code, i.blocking])).toEqual([
      ['certificate_expiring', false],
      ['recipient_email', false],
    ]);
    expect(canTransmit(issues)).toBe(true);
    expect(blockingIssues(issues)).toEqual([]);
  });

  it('certificado vencido e emissor sem série bloqueiam', () => {
    expect(
      codes(
        ready({
          issuer: {
            uuid: 'e1',
            name: 'X',
            certificate_valid_until: '2026-12-01',
            has_series: false,
          },
        })
      )
    ).toEqual(['certificate_expired', 'series_missing']);
    expect(codes(ready({ issuer: null }))).toEqual(['issuer_missing']);
  });

  it('cenário que o Cerne não emite é bloqueado já no rascunho', () => {
    const issues = nfePreValidation(
      ready({
        operation: {
          uuid: 'op',
          name: 'Venda com ST',
          is_enabled: true,
          unsupported: 'substitution',
        },
      })
    );
    expect(issues[0].code).toBe('operation_unsupported');
    expect(issues[0].params.reason).toBe('substitution');
  });

  it('Operação sem CFOP para o destino (ex.: exportação não habilitada) aponta a Operação', () => {
    const [found] = nfePreValidation(
      ready({ scope: 'exterior', operation_cfop: null, items: [item({ cfop: null })] })
    );
    expect(found.code).toBe('cfop_missing');
    expect(found.target).toEqual({ kind: 'operation', operation_uuid: 'op17' });
  });

  it('CFOP de entrada numa saída e CFOP de outro destino são apontados no item', () => {
    expect(codes(ready({ items: [item({ cfop: '1101' })] }))).toEqual(['cfop_direction']);
    const [scope] = nfePreValidation(ready({ items: [item({ cfop: '5101' })] }));
    expect(scope.code).toBe('cfop_scope');
    expect(scope.params).toMatchObject({ cfop: '5101', scope: 'fora', expected: '6101' });
  });

  it('produto que não sai com nota ou que a Operação não aceita; quantidade e preço zerados', () => {
    expect(codes(ready({ items: [item({ issues_invoice: false })] }))).toEqual([
      'product_not_issuing',
    ]);
    expect(codes(ready({ items: [item({ accepted: false })] }))).toEqual(['product_not_accepted']);
    expect(codes(ready({ items: [item({ quantity: 0, unit_price: 0 })] }))).toEqual([
      'item_quantity',
      'item_price',
    ]);
    expect(codes(ready({ items: [] }))).toEqual(['items_empty']);
  });

  it('tributação incompleta e mensagem acima do limite por item viram pendência (nada é cortado)', () => {
    expect(
      codes(
        ready({
          items: [item({ tax_missing: ['ICMS'], message_over_limit: true, message_length: 612 })],
        })
      )
    ).toEqual(['tax_missing', 'message_over_limit']);
  });

  it('destinatário: documento inválido, contribuinte sem inscrição; não contribuinte e exterior não pedem inscrição', () => {
    expect(
      codes(ready({ recipient: { ...ready().recipient!, document: '11.111.111/1111-11' } }))
    ).toEqual(['recipient_document']);
    expect(
      codes(ready({ recipient: { ...ready().recipient!, state_registration: null } }))
    ).toEqual(['recipient_ie_missing']);
    expect(
      codes(
        ready({
          recipient: {
            ...ready().recipient!,
            document: '729.384.615-00',
            contributor: false,
            state_registration: null,
          },
        })
      )
    ).toEqual([]);
    expect(
      codes(
        ready({
          recipient: {
            ...ready().recipient!,
            document: null,
            foreign: true,
            contributor: false,
            state_registration: null,
          },
        })
      )
    ).toEqual([]);
    expect(codes(ready({ recipient: null }))).toEqual(['recipient_missing']);
  });

  it('financeiro: só confere parcelas e rateio quando a nota gera financeiro', () => {
    const off = ready({
      financial: { generates: false, total: 63000, installments: [], apportionment_problem: 'x' },
    });
    expect(codes(off)).toEqual([]);
    const wrong = ready({
      financial: {
        generates: true,
        total: 63000,
        installments: [{ due_date: null, value: 60000 }],
        apportionment_problem: 'Linha 1: escolha a categoria.',
      },
    });
    expect(codes(wrong)).toEqual(['installment_due', 'installments_sum', 'apportionment']);
  });

  it('rateio sem categoria financeira é aviso: não impede a emissão (decisão do dono, 07/12/2026)', () => {
    const base = ready({});
    const warned = nfePreValidation({
      ...base,
      financial: {
        ...base.financial,
        generates: true,
        apportionment_problem: null,
        apportionment_category_warning: 'Linha 1: escolha a categoria financeira.',
      },
    });
    const warning = warned.find((i) => i.code === 'apportionment_category');
    expect(warning).toMatchObject({
      blocking: false,
      group: 'financial',
      target: { kind: 'field', field: 'apportionment' },
    });
    expect(warned.filter((i) => i.blocking && i.group === 'financial' && i.code !== 'installments_sum' && i.code !== 'installment_due')).toEqual([]);
  });
});

describe('nfeIssueMessage', () => {
  const texts = {
    cfop_scope:
      'Item {position} ({product}): o CFOP {cfop} não é de {scope}. A Operação usa {expected}.',
    installments_sum: 'As parcelas somam {sum}, mas a nota é de {total}.',
    certificate_expiring: 'O certificado de {issuer} vence em {date}.',
  } as unknown as NfeIssueTexts;
  const values = {
    scope: { dentro: 'dentro do estado', fora: 'outro estado', exterior: 'exportação' },
    unsupported: { substitution: 'ST', import: 'Importação', difal: 'DIFAL', suframa: 'Suframa' },
    date: (ymd: string) => ymd.split('-').reverse().join('/'),
    money: (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`,
  };

  it('troca as marcas pelos valores, com destino, data e dinheiro formatados', () => {
    const [scope] = nfePreValidation(ready({ items: [item({ cfop: '5101' })] }));
    expect(nfeIssueMessage(scope, texts, values)).toBe(
      'Item 1 (Soja em grão): o CFOP 5101 não é de outro estado. A Operação usa 6101.'
    );
    expect(
      nfeIssueMessage(
        { code: 'installments_sum', params: { sum: 60000, total: 63000 } },
        texts,
        values
      )
    ).toBe('As parcelas somam R$ 60000,00, mas a nota é de R$ 63000,00.');
    expect(
      nfeIssueMessage(
        { code: 'certificate_expiring', params: { issuer: 'Boa Vista', date: '2026-12-23' } },
        texts,
        values
      )
    ).toBe('O certificado de Boa Vista vence em 23/12/2026.');
  });
});
