// src/pages/Invoices/prototype/EntryItemAsset.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026, front oficial; não portar) — bloco "Patrimônio" do item da nota de entrada que vira bem:
// descrição do bem (até 40 caracteres), família do bem (obrigatória; a última usada para o produto vem sugerida) e
// quantos bens nascem, um por unidade.
// -----------------------------------------------------------------------------

import { SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { DetailGrid } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { FieldNote } from '@/components/ui/FieldNote';

import type { ModuleReceivedDocuments } from '@/@types/language/module-received-documents';
import type { Option } from '@/@types/option';

import { ASSET_DESCRIPTION_MAX, type EntryCheckAsset } from '@/pages/Fiscal/prototype/entryInvoiceCheck';
import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';

import { fill } from '../../Fiscal/NfeEmitidas/prototype/nfeView';

export function EntryItemAsset({
  itemKey,
  asset,
  families,
  editable,
  showErrors,
  onChange,
  text,
}: {
  itemKey: string;
  asset: EntryCheckAsset;
  families: readonly { uuid: string; name: string }[];
  editable: boolean;
  /** Mostra o que falta (depois de tentar confirmar). */
  showErrors: boolean;
  onChange: (asset: { description: string; family_uuid: string | null }) => void;
  text: ModuleReceivedDocuments;
}) {
  const A = text.entry.asset;
  const options: Option<string>[] = families.map((family) => ({ value: family.uuid, label: family.name }));
  const family = options.find((option) => option.value === asset.family_uuid) ?? null;

  return (
    <Stack gap={3} borderTopWidth="1px" borderColor="semanticNeutral.200" pt={3}>
      <Text fontWeight="semibold">{A.title}</Text>
      {editable ? (
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="start">
          <Stack gap={1}>
            <Input
              name={`items.${itemKey}.asset.description`}
              label={A.description}
              maxLength={ASSET_DESCRIPTION_MAX}
              value={asset.description}
              onChange={(event) => onChange({ description: event.target.value, family_uuid: asset.family_uuid })}
            />
            <FieldNote text={fill(A.descriptionMax, { max: ASSET_DESCRIPTION_MAX })} />
          </Stack>
          <Stack gap={1}>
            <Select
              name={`items.${itemKey}.asset.family`}
              label={A.family}
              placeholder={A.familyPlaceholder}
              isRequired
              options={options}
              value={family}
              onChange={(selected) =>
                onChange({ description: asset.description, family_uuid: (selected as Option<string> | null)?.value ?? null })
              }
              error={showErrors && !family ? A.familyPlaceholder : undefined}
            />
            {asset.suggested && <FieldNote text={A.suggested} />}
          </Stack>
        </SimpleGrid>
      ) : (
        <DetailGrid
          columns={{ base: 1, md: 2 }}
          gap={4}
          items={[
            { itemKey: 'asset-description', label: A.description, value: asset.description || '—' },
            { itemKey: 'asset-family', label: A.family, value: family?.label ?? '—' },
          ]}
        />
      )}
      <BlockNotice tone="info" mt={0} reason={A.notice} nextStep={countLabel(asset.units, A.unitsOne, A.unitsMany)} />
    </Stack>
  );
}
