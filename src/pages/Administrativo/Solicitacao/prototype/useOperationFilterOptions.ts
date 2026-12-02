// src/pages/Administrativo/Solicitacao/prototype/useOperationFilterOptions.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO — decisão do dono (02/12/2026): listas e filtros de Suprimentos
// filtram pela OPERAÇÃO (o "tipo" da Solicitação), no lugar do filtro de Tipo
// (~~só Produto/Serviço, Onda 4~~). Fonte única das opções do filtro: as
// Operações ativas de entrada (`listOperationOptions`, as mesmas do campo da
// Solicitação, da Cotação e da Ordem). O filtro vai à API como `operation_uuid`
// (proposta; os serviços já repassam). Sem o protótipo, não busca nada.
// -----------------------------------------------------------------------------

import { useQuery } from '@tanstack/react-query';

import { PURCHASE_ORDER_PROTOTYPE } from '@/config/v2/purchaseOrderPrototype';

import type { Option } from '@/@types/option';

import { listOperationOptions, operationQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

function useOperationOptionsQuery(enabled = true): Option<string>[] {
  const { data = [] } = useQuery({
    queryKey: [operationQueryKey.options, 'entrada'],
    queryFn: () => listOperationOptions('entrada'),
    enabled,
    refetchOnWindowFocus: false,
  });
  return data.map((option) => ({ label: option.name, value: option.uuid }));
}

const NO_OPTIONS: Option<string>[] = [];
const useNoOperationOptions = (_enabled?: boolean): Option<string>[] => NO_OPTIONS;

/**
 * Opções do filtro de Operação. Sem o protótipo, nem consulta (a escolha é fixa no carregamento do
 * módulo, então a ordem dos hooks não muda; os filtros de produção seguem sem React Query).
 */
export const useOperationFilterOptions: (enabled?: boolean) => Option<string>[] = PURCHASE_ORDER_PROTOTYPE
  ? useOperationOptionsQuery
  : useNoOperationOptions;

/** Opção do filtro a partir do que foi aplicado (o rótulo guardado evita esperar as opções). */
export function operationFilterOption(
  uuid: string | null | undefined,
  label: string | null | undefined,
  options: Option<string>[]
): Option<string> | null {
  if (!uuid) return null;
  return options.find((option) => option.value === uuid) ?? { value: uuid, label: label ?? uuid };
}
