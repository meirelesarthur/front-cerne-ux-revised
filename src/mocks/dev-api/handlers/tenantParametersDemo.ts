// src/mocks/dev-api/handlers/tenantParametersDemo.ts
// -----------------------------------------------------------------------------
// DEMONSTRAÇÃO (não portar) — parâmetros da empresa (tela "Parâmetros comerciais", 29/12/2026), no contrato oficial:
//   GET /tenant-parameters   `{ calc_icms_desonerado, budget_default_operation }`
//   PUT /tenant-parameters   parcial: só muda o que vier; `budget_default_operation_uuid: null` limpa
// A Operação padrão preenche o orçamento novo (`GET /budgets/defaults`) e o Pedido novo; ela precisa ser de saída e
// estar ativa. Se for desligada depois, deixa de ser sugerida.
// -----------------------------------------------------------------------------

import type { MockRoute } from '../index';

import { demoOperationProblem, demoOperationReference, parseBody, refuseFields } from './salesFiscalDemo';

const INITIAL = { calc_icms_desonerado: false, operationUuid: 'demo-op-901' as string | null };

let parameters = { ...INITIAL };

/** Volta os dados ao estado inicial (testes). */
export function resetTenantParametersDemo(): void {
  parameters = { ...INITIAL };
}

/** Operação padrão que pode ser sugerida agora (de saída e ativa); senão `null`. */
export function demoBudgetDefaultOperation(): string | null {
  const uuid = parameters.operationUuid;
  return uuid && demoOperationProblem(uuid) === null ? uuid : null;
}

const view = () => ({
  calc_icms_desonerado: parameters.calc_icms_desonerado,
  budget_default_operation: demoOperationReference(parameters.operationUuid),
});

export const tenantParametersDemoRoutes: MockRoute[] = [
  { method: 'get', pattern: /^\/tenant-parameters$/, handler: () => ({ body: view() }) },
  {
    method: 'put',
    pattern: /^\/tenant-parameters$/,
    handler: ({ body }) => {
      const input = parseBody(body);
      const uuid = input.budget_default_operation_uuid;
      if (typeof uuid === 'string' && uuid) {
        const problem = demoOperationProblem(uuid);
        if (problem) {
          return refuseFields({
            budget_default_operation_uuid: [
              problem === 'not_found'
                ? 'Operação não encontrada nesta empresa.'
                : 'A Operação padrão do orçamento deve ser uma Operação de saída ativa.',
            ],
          });
        }
      }
      if (input.calc_icms_desonerado !== undefined) parameters.calc_icms_desonerado = !!input.calc_icms_desonerado;
      if (uuid !== undefined) parameters.operationUuid = uuid || null;
      return { body: view() };
    },
  },
];
