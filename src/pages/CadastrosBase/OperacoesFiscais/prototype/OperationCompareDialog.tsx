// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationCompareDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — "Comparar com o modelo" da
// Operação (T-06; ESP-08, aceite 9; ESP-13): campo a campo, o valor desta Operação e o do modelo do Padrão Cerne
// (finalidade, CFOP do cenário e tributação por UF), com as diferenças destacadas. "Restaurar padrão" só com
// diferença e permissão de editar; a gravação passa pelo `ChangeSaveDialog` da tela, que mostra o que volta
// (premissa PF5-18: nome, mensagens e situação ficam como estão).
// -----------------------------------------------------------------------------

import { Flex, Skeleton, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Badge } from '@/components/ui/Badge';
import { SimpleTable } from '@/components/ui/SimpleTable';

import { compareOperationWithTemplate, operationFiscalQueryKey } from '@/pages/Fiscal/prototype/operationFiscalService';

import type { ModuleOperationFiscal } from '@/@types/language/module-operation-fiscal';
import type { ModuleOperationFiscalDetail } from '@/@types/language/module-operation-fiscal-detail';

import { operationFieldLabel } from './OperationDetailView';

export interface OperationCompareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  operationUuid: string;
  canRestore: boolean;
  /** Abre a gravação do "Restaurar padrão" com os rótulos dos campos que voltam. */
  onRestore: (fields: string[]) => void;
  shared: ModuleOperationFiscal;
  text: ModuleOperationFiscalDetail;
}

export function OperationCompareDialog({ isOpen, onClose, operationUuid, canRestore, onRestore, shared, text }: OperationCompareDialogProps) {
  const C = text.compare;
  const query = useQuery({
    queryKey: [operationFiscalQueryKey.compare, operationUuid],
    queryFn: () => compareOperationWithTemplate(operationUuid),
    enabled: isOpen,
    refetchOnWindowFocus: false,
  });
  const rows = query.data ?? [];
  const differing = rows.filter((row) => row.differs);
  const empty = text.empty.value;

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={C.title}
      size="lg"
      footer={
        <Flex gap={3} justify="flex-end">
          <Button title={text.actions.close} variant="secondary" type="button" onClick={onClose} />
          {canRestore && differing.length > 0 && (
            <Button
              title={text.actions.restore}
              type="button"
              onClick={() => onRestore(differing.map((row) => operationFieldLabel(row.field, row.uf, shared)))}
            />
          )}
        </Flex>
      }
    >
      {query.isLoading && <Skeleton height="160px" borderRadius="md" />}
      {query.isError && <QueryErrorState error={query.error} onRetry={() => query.refetch()} isRetrying={query.isFetching} />}
      {query.data && (
        <Stack gap={4}>
          {!differing.length && <Text color="fg.muted">{C.none}</Text>}
          {rows.length > 0 && (
            <SimpleTable
              ariaLabel={C.title}
              columns={[
                { key: 'field', header: C.columns.field, minWidth: '180px' },
                { key: 'current', header: C.columns.current, minWidth: '200px' },
                { key: 'template', header: C.columns.template, minWidth: '200px' },
                { key: 'differs', header: '', align: 'right' },
              ]}
              rows={rows.map((row, index) => ({
                key: `${row.field}-${row.uf ?? ''}-${index}`,
                cells: {
                  field: (
                    <Text as="span" fontWeight={row.differs ? '600' : undefined}>
                      {operationFieldLabel(row.field, row.uf, shared)}
                    </Text>
                  ),
                  current: row.current ?? empty,
                  template: row.template ?? empty,
                  differs: row.differs ? <Badge label={C.differs} variant="warning" /> : null,
                },
              }))}
            />
          )}
        </Stack>
      )}
    </CustomDialog>
  );
}
