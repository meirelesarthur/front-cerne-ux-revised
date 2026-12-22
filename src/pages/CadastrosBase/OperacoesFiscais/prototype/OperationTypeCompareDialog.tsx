// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeCompareDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (04/12/2026; não portar enquanto a API não existir) — "Comparar com o modelo" do Tipo de operação
// (decisão do dono de 04/12/2026: o Padrão Cerne publica versões novas dos modelos e a empresa escolhe se passa a
// usar). Campo a campo, o valor deste tipo e o do modelo na versão atual, com as diferenças marcadas, e a nota da
// versão (o que o Cerne mudou). "Usar o modelo" só com diferença na regra e permissão de editar; a gravação passa
// pelo `ChangeSaveDialog` da ficha. Mesma composição do `OperationCompareDialog` (CustomDialog + SimpleTable + Badge).
// -----------------------------------------------------------------------------

import { Flex, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Badge } from '@/components/ui/Badge';
import { SimpleTable } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import {
  characteristicsOf,
  compareWithModel,
  type OperationTypeField,
  type OperationTypeModel,
  sameRuleAsModel,
} from '@/utils/operationTypeModels';

import type { ModuleFiscalOperations } from '@/@types/language/module-fiscal-operations';

import type { OperationTypeCharacteristics, PurchaseUse } from '../operationRules';
import { purchaseUseText } from '../OperationTypeFacts';
import { ymdToBr } from './OperationDetailView';

type CompareValues = {
  name: string;
  description: string | null;
  purchase_use: PurchaseUse | null;
  moves_stock: boolean;
  characteristics?: OperationTypeCharacteristics;
};

/** O valor do campo no idioma (vazio vira "—"). 18–21/12/2026: uso da compra, estoque e as 14 características. */
export function operationTypeFieldValue(field: OperationTypeField, values: CompareValues, options: ModuleFiscalOperations['options']): string {
  switch (field) {
    case 'name':
      return values.name;
    case 'description':
      return values.description || '—';
    case 'purchase_use':
      return purchaseUseText(values, options) || '—';
    case 'moves_stock':
      return values.moves_stock ? options.yes : options.no;
    default:
      return characteristicsOf(values)[field] ? options.yes : options.no;
  }
}

export interface OperationTypeCompareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  current: CompareValues;
  model: OperationTypeModel;
  canUse: boolean;
  onUse: () => void;
}

export function OperationTypeCompareDialog({ isOpen, onClose, current, model, canUse, onUse }: OperationTypeCompareDialogProps) {
  const { languageGB } = useLanguage();
  const fiscal = languageGB.fiscalOperations;
  const C = fiscal.operationType.compare;
  const labels: Record<string, string> = { ...fiscal.operationType.historyFields, ...fiscal.operationType.detail.characteristicLabels };
  const rows = compareWithModel(current, model);
  const differing = rows.filter((row) => row.differs);
  const ruleDiffers = !sameRuleAsModel(current, model);

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={C.title}
      size="lg"
      footer={
        <Flex gap={3} justify="flex-end">
          <Button title={C.close} variant="secondary" type="button" onClick={onClose} />
          {canUse && ruleDiffers && <Button title={C.use} type="button" onClick={onUse} />}
        </Flex>
      }
    >
      <Stack gap={4}>
        {model.change_note && (
          <Text fontSize="sm" color="fg.muted">
            {C.note
              .replace('{version}', String(model.version))
              .replace('{date}', ymdToBr(model.published_at))
              .replace('{note}', model.change_note)}
          </Text>
        )}
        {!differing.length && <Text color="fg.muted">{C.none}</Text>}
        <SimpleTable
          ariaLabel={C.title}
          columns={[
            { key: 'field', header: C.columns.field, minWidth: '180px' },
            { key: 'current', header: C.columns.current, minWidth: '200px' },
            { key: 'model', header: C.columns.model, minWidth: '200px' },
            { key: 'differs', header: '', align: 'right' },
          ]}
          rows={rows.map((row) => ({
            key: row.field,
            cells: {
              field: (
                <Text as="span" fontWeight={row.differs ? '600' : undefined}>
                  {labels[row.field]}
                </Text>
              ),
              current: operationTypeFieldValue(row.field, current, fiscal.options),
              model: operationTypeFieldValue(row.field, model, fiscal.options),
              differs: row.differs ? <Badge label={C.differs} variant="warning" /> : null,
            },
          }))}
        />
      </Stack>
    </CustomDialog>
  );
}
