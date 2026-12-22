// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeCreateDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (04/12/2026; não portar enquanto a API não existir) — "Novo tipo" da lista de Tipos de operação
// (decisão do dono de 04/12/2026): começar A PARTIR DE UM MODELO do Padrão Cerne (fluxo de cópia: a ficha abre com
// os valores do modelo e o tipo fica "Personalizado", ligado ao modelo) ou EM BRANCO ("Próprio", sem modelo).
// Continuar abre a ficha em criação: `/cadastros-base/tipos-de-operacao/novo` ou `/novo?modelo=<uuid>`.
// Compõe `CustomDialog`, `ChoiceCardGroup` e `Select` do kit.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Flex, Stack } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Select } from '@/components/Form/Select';
import { ChoiceCardGroup } from '@/components/ui/ChoiceCardGroup';

import { useLanguage } from '@/hooks/useLanguage';

import type { Option } from '@/@types/option';

import { listOperationTypeModels, OPERATION_TYPES_ROUTE, operationTypeQueryKey } from '../operationService';

type Start = 'model' | 'blank';

export function OperationTypeCreateDialog({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  const fiscal = languageGB.fiscalOperations;
  const T = fiscal.operationType.create;

  const [start, setStart] = useState<Start>('model');
  const [modelUuid, setModelUuid] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (!isOpen) return;
    setStart('model');
    setModelUuid(null);
    setError(undefined);
  }, [isOpen]);

  const modelsQuery = useQuery({
    queryKey: [operationTypeQueryKey.models],
    queryFn: listOperationTypeModels,
    enabled: isOpen,
    refetchOnWindowFocus: false,
  });
  const modelOptions: Option[] = (modelsQuery.data ?? []).map((model) => ({
    value: model.uuid,
    // 19/12/2026: o Tipo não tem direção; o modelo aparece só pelo nome.
    label: model.name,
  }));

  function proceed() {
    if (start === 'model' && !modelUuid) {
      setError(T.modelRequired);
      return;
    }
    const query = start === 'model' && modelUuid ? `?modelo=${encodeURIComponent(modelUuid)}` : '';
    onClose();
    navigate(`${OPERATION_TYPES_ROUTE}/novo${query}`);
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={T.title}
      size="md"
      footer={
        <Flex gap={3} justify="flex-end">
          <Button title={T.cancel} variant="secondary" type="button" onClick={onClose} />
          <Button title={T.continue} type="button" onClick={proceed} />
        </Flex>
      }
    >
      <Stack gap={4}>
        <ChoiceCardGroup
          ariaLabel={T.title}
          value={start}
          onChange={(key) => setStart(key as Start)}
          options={[
            { key: 'model', title: T.fromModel, value: T.fromModelDescription },
            { key: 'blank', title: T.blank, value: T.blankDescription },
          ]}
        />
        {start === 'model' && (
          <Select
            name="model"
            label={T.model}
            placeholder={T.modelPlaceholder}
            isRequired
            options={modelOptions}
            loading={modelsQuery.isLoading}
            value={modelOptions.find((o) => o.value === modelUuid) ?? null}
            onChange={(selected) => {
              setModelUuid(((selected as Option | null)?.value as string | undefined) ?? null);
              setError(undefined);
            }}
            error={error}
          />
        )}
      </Stack>
    </CustomDialog>
  );
}

export default OperationTypeCreateDialog;
