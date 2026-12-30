// Fatia 01-C (CONTRATO-01, critério 14) — erros do servidor no campo certo: CST sem classe, par fora de vigência e
// Operação de outra empresa chegam como mensagem por campo (422 plano ou `errors.fields`). Não executado pelo autor.
import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';

import { languagePtBr } from '@/constants/languages/languagePtBr';

import { readIbsCbsDefaultError } from './ibsCbsDefaultErrors';

const text = languagePtBr.BR.ibsCbsDefaults;
const texts = { text, reasonRequired: 'Informe o motivo.', forbidden: 'Sem permissão.' };

function apiError(status: number, body: Record<string, unknown>) {
  const response = { status, data: body, statusText: '', headers: {}, config: {} } as AxiosResponse;
  return new AxiosError('falhou', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

describe('readIbsCbsDefaultError', () => {
  it('422 plano: Operação de outra empresa vai para o campo da Operação de saída', () => {
    const problem = readIbsCbsDefaultError(
      apiError(422, { errors: { outbound_operation_uuid: ['Operação de outra empresa.'] } }),
      texts
    );
    expect(problem.fields.outbound_operation).toBe('Operação de outra empresa.');
    expect(problem.message).toBe('Operação de outra empresa.');
    expect(problem.reason).toBe(false);
  });

  it('Operação de entrada e CST sem classe das notas antigas vão cada um ao seu campo', () => {
    const problem = readIbsCbsDefaultError(
      apiError(422, {
        errors: {
          inbound_operation_uuid: ['Operação inválida.'],
          legacy_classification_uuid: ['Escolha a classe.'],
        },
      }),
      texts
    );
    expect(problem.fields.inbound_operation).toBe('Operação inválida.');
    expect(problem.fields.legacy_classification_uuid).toBe('Escolha a classe.');
  });

  it('exceção com `code` de par inexistente e `errors.fields`: mensagem no campo indicado', () => {
    const problem = readIbsCbsDefaultError(
      apiError(422, {
        code: 'ibs_cbs_default.pair_not_found',
        errors: { fields: { legacy_classification_uuid: ['Par fora de vigência.'] } },
      }),
      texts
    );
    expect(problem.fields.legacy_classification_uuid).toBe('Par fora de vigência.');
    expect(problem.fields.classification_uuid).toBeUndefined();
  });

  it('`pair_not_found` sem campo na resposta cai na classe padrão, com o texto do idioma', () => {
    const problem = readIbsCbsDefaultError(
      apiError(422, { code: 'ibs_cbs_default.pair_not_found', errors: null }),
      texts
    );
    expect(problem.fields.classification_uuid).toBe(text.errors.pairNotFound);
  });

  it('RPA recusado (`calc_rpa`) aparece no bloco "Onde calcular"', () => {
    const problem = readIbsCbsDefaultError(
      apiError(422, {
        code: 'ibs_cbs_default.rpa_unavailable',
        errors: { fields: { calc_rpa: ['RPA ainda não está disponível.'] } },
      }),
      texts
    );
    expect(problem.fields.documents).toBe('RPA ainda não está disponível.');
  });

  it('RPA recusado sem campo na resposta usa o texto do idioma', () => {
    const problem = readIbsCbsDefaultError(
      apiError(422, { code: 'ibs_cbs_default.rpa_unavailable', errors: null }),
      texts
    );
    expect(problem.fields.documents).toBe(text.errors.rpaUnavailable);
  });

  it('par das notas antigas fora de vigência, sem campo na resposta, cai na classe das notas antigas', () => {
    const problem = readIbsCbsDefaultError(
      apiError(422, { code: 'ibs_cbs_default.legacy_pair_not_found', errors: null }),
      texts
    );
    expect(problem.fields.legacy_classification_uuid).toBe(text.errors.pairNotFound);
  });

  it('"somente emissão própria" recusado vai para a própria linha', () => {
    const problem = readIbsCbsDefaultError(
      apiError(422, { errors: { calc_nfe_in_own_only: ['Valor inválido.'] } }),
      texts
    );
    expect(problem.fields.nfe_in_own_only).toBe('Valor inválido.');
  });

  it('motivo obrigatório vai para o campo do motivo, não para um campo da tela', () => {
    const problem = readIbsCbsDefaultError(
      apiError(422, { code: 'ibs_cbs_default.reason_required' }),
      texts
    );
    expect(problem.reason).toBe(true);
    expect(problem.fields).toEqual({});
  });

  it('403 sem campo mostra a mensagem de falta de permissão', () => {
    const problem = readIbsCbsDefaultError(apiError(403, { message: 'Proibido' }), texts);
    expect(problem.message).toBe('Sem permissão.');
  });

  it('erro que não é da API cai na mensagem genérica do idioma', () => {
    expect(readIbsCbsDefaultError(new Error('rede'), texts).message).toBe(text.errors.generic);
  });
});
