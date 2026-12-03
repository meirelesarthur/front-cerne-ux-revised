// src/pages/CadastrosBase/Categorias/prototype/DefaultSplitTab.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar) — aba "Rateio padrão" da categoria (ESP-31, regra 7; o
// item "Rateios / Categorias" abre aqui). Por fazenda: centros da fazenda, hectares (opcional) e percentual;
// "Calcular pelos hectares" reparte pela área; a soma fecha 100%, com o saldo à vista e a recusa apontando a
// linha (a mesma regra do simulador, `checkDefaultShares`). Em leitura, uma tabela por fazenda.
// -----------------------------------------------------------------------------

import { Box, Flex, Grid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { RemainingBalance } from '@/components/ui/RemainingBalance';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { SimpleTable } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import { checkDefaultShares, type DefaultShare, defaultSharesMessage, percentsFromHectares } from '@/utils/financialCategoryRules';

import type { ManagementReference, RefName } from '@/pages/Fiscal/prototype/managementStructureService';

export interface FarmSplitDraft {
  farm_uuid: string;
  shares: DefaultShare[];
}

const percentText = (value: number) => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
const hectaresText = (value: number | null) => (value == null ? '—' : value.toLocaleString('pt-BR', { maximumFractionDigits: 2 }));

/** Centros que o rateio padrão da fazenda aceita: analíticos, ativos e ligados a ela. */
export function farmCenters(reference: ManagementReference | undefined, farmUuid: string) {
  return (reference?.centers ?? []).filter((c) => c.analytic && c.active && c.farm_uuids.includes(farmUuid));
}

/** A primeira recusa entre as fazendas (a mesma frase do simulador); `null` = todas fecham. */
export function defaultSplitProblem(
  drafts: FarmSplitDraft[],
  reference: ManagementReference | undefined,
  texts: Parameters<typeof defaultSharesMessage>[2]
): string | null {
  for (const draft of drafts) {
    const farm = reference?.farms.find((f) => f.uuid === draft.farm_uuid);
    const allowed = farmCenters(reference, draft.farm_uuid).map((c) => c.uuid);
    const message = defaultSharesMessage(checkDefaultShares(draft.shares, allowed), farm?.name ?? '', texts);
    if (message) return message;
  }
  return null;
}

export function DefaultSplitView({ splits }: { splits: { farm: RefName; shares: { cost_center: RefName; hectares: number | null; percent: number }[] }[] }) {
  const { languageGB } = useLanguage();
  const text = languageGB.managementStructure.categories.defaultSplit;
  if (splits.length === 0) {
    return (
      <Text fontSize="sm" color="fg.muted">
        {text.empty}
      </Text>
    );
  }
  return (
    <Stack gap={6}>
      {splits.map((split) => (
        <Box key={split.farm.uuid}>
          <Text fontWeight="semibold" color="strongText" mb={2}>
            {text.farmTitle.replace('{farm}', split.farm.name)}
          </Text>
          <SimpleTable
            ariaLabel={split.farm.name}
            columns={[
              { key: 'center', header: text.center, minWidth: '220px' },
              { key: 'hectares', header: text.hectares, align: 'right' },
              { key: 'percent', header: text.percent, align: 'right' },
            ]}
            rows={split.shares.map((share) => ({
              key: share.cost_center.uuid,
              cells: { center: share.cost_center.name, hectares: hectaresText(share.hectares), percent: percentText(share.percent) },
            }))}
          />
        </Box>
      ))}
    </Stack>
  );
}

export function DefaultSplitEditor({
  drafts,
  onChange,
  reference,
}: {
  drafts: FarmSplitDraft[];
  onChange: (drafts: FarmSplitDraft[]) => void;
  reference: ManagementReference | undefined;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.managementStructure.categories.defaultSplit;
  const farms = reference?.farms ?? [];

  const sharesOf = (farmUuid: string) => drafts.find((d) => d.farm_uuid === farmUuid)?.shares ?? [];
  const setShares = (farmUuid: string, shares: DefaultShare[]) => {
    const others = drafts.filter((d) => d.farm_uuid !== farmUuid);
    onChange([...others, { farm_uuid: farmUuid, shares }].sort((a, b) => farms.findIndex((f) => f.uuid === a.farm_uuid) - farms.findIndex((f) => f.uuid === b.farm_uuid)));
  };

  return (
    <Stack gap={8}>
      {farms.map((farm) => {
        const shares = sharesOf(farm.uuid);
        const centers = farmCenters(reference, farm.uuid);
        const options = centers.map((c) => ({ label: c.name, value: c.uuid }));
        const allowed = centers.map((c) => c.uuid);
        const check = checkDefaultShares(shares, allowed);
        const message = defaultSharesMessage(check, farm.name, text.errors);
        const withHectares = shares.length > 0 && shares.every((s) => Number(s.hectares) > 0);
        const update = (index: number, patch: Partial<DefaultShare>) =>
          setShares(
            farm.uuid,
            shares.map((s, i) => (i === index ? { ...s, ...patch } : s))
          );
        return (
          <Box key={farm.uuid}>
            <Flex justify="space-between" align="center" gap={3} wrap="wrap" mb={3}>
              <Text fontWeight="semibold" color="strongText">
                {text.farmTitle.replace('{farm}', farm.name)}
              </Text>
              {withHectares && (
                <Button
                  title={text.fromHectares}
                  variant="secondary"
                  type="button"
                  onClick={() => setShares(farm.uuid, percentsFromHectares(shares))}
                />
              )}
            </Flex>
            <RepeaterList
              count={shares.length}
              rowKey={(index) => `${farm.uuid}-${index}`}
              onAdd={() => setShares(farm.uuid, [...shares, { cost_center_uuid: '', hectares: null, percent: Math.max(0, check.diff) }])}
              onRemove={(index) => setShares(farm.uuid, shares.filter((_, i) => i !== index))}
              addLabel={text.add}
              removeLabel={text.remove}
              emptyText={text.empty}
              align="start"
              renderRow={(index) => {
                const share = shares[index];
                return (
                  <Grid templateColumns={{ base: '1fr', md: 'minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr)' }} gap={4}>
                    <Select
                      name={`split_center_${farm.uuid}_${index}`}
                      label={text.center}
                      options={options}
                      value={options.find((o) => o.value === share.cost_center_uuid) ?? null}
                      onChange={(option) => update(index, { cost_center_uuid: option?.value ?? '' })}
                      isRequired
                    />
                    <MaskedInput
                      kind="quantity"
                      name={`split_hectares_${farm.uuid}_${index}`}
                      label={text.hectares}
                      value={share.hectares}
                      onValueChange={(value) => update(index, { hectares: value })}
                      min={0}
                    />
                    <MaskedInput
                      kind="percent"
                      name={`split_percent_${farm.uuid}_${index}`}
                      label={text.percent}
                      value={share.percent || null}
                      onValueChange={(value) => update(index, { percent: value ?? 0 })}
                      min={0}
                      max={100}
                    />
                  </Grid>
                );
              }}
            />
            {shares.length > 0 && (
              <Box mt={3}>
                <RemainingBalance total={100} allocated={check.total} format={percentText} labels={text.balance} />
              </Box>
            )}
            {message && (
              <Text fontSize="sm" color="fg.error" mt={2} role="alert">
                {message}
              </Text>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}
