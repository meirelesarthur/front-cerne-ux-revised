// src/pages/Planos/Contratacao/PlanModuleMatrix.tsx
// -----------------------------------------------------------------------------
// "O que cada plano inclui, módulo a módulo": uma linha por módulo, uma coluna por plano (incluído, pode adicionar
// pelo preço ao lado do nome, ou não disponível), mais a base de todos os planos e os acessos. Linhas agrupadas por
// ÁREA (gestão, pecuária, agricultura, operação; ver `moduleAreas.ts`), não por plano: as colunas já dizem o
// plano. Usada no "Resumo dos planos" e no painel "Comparar planos" do Criar conta (08/12/2026). Mesma fonte do
// simulador (catálogo da API ou seed).
// -----------------------------------------------------------------------------

import { Box, Flex, Text } from '@chakra-ui/react';

import { SimpleTable, type SimpleTableRow } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import { groupByArea } from './moduleAreas';
import { RANK } from './pricing';
import { fill } from './text';

import type { CatalogModule, PlanTier, QuantityCatalog } from './catalog';

interface PlanModuleMatrixProps {
  catalog: QuantityCatalog;
  /** Módulos que a tela não oferece (não entram na tabela). */
  hiddenKeys?: ReadonlySet<string>;
  /** Mostra o título acima da legenda (no painel, o título já está no cabeçalho). */
  showTitle?: boolean;
  /** Cabeçalho fixo ao rolar o contêiner de fora (painel lateral). */
  stickyHeader?: boolean;
}

export function PlanModuleMatrix({
  catalog,
  hiddenKeys,
  showTitle = true,
  stickyHeader = false,
}: PlanModuleMatrixProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.subscription;
  const ov = text.overview;

  const dot = (
    <Box
      as="span"
      display="inline-block"
      boxSize="12px"
      borderRadius="full"
      bg="green.600"
      aria-label={ov.legendIncluded}
    />
  );
  const ring = (
    <Box
      as="span"
      display="inline-block"
      boxSize="12px"
      borderRadius="full"
      borderWidth="2px"
      borderColor="addonText"
      aria-label={ov.legendAddon}
    />
  );
  const na = (
    <Text as="span" color="fg.muted" aria-label={ov.legendNa}>
      —
    </Text>
  );
  const cell = (tier: PlanTier, m: CatalogModule) =>
    RANK[tier] >= RANK[m.includedIn] ? dot : m.price === null ? na : ring;
  const allTiers = (node: React.ReactNode) =>
    Object.fromEntries(catalog.tiers.map((t) => [t, node]));

  const rows: SimpleTableRow[] = [
    { key: 'g-base', kind: 'group', label: ov.groupBase },
    { key: 'base-fin', cells: { module: ov.baseFinance, ...allTiers(dot) } },
    { key: 'base-rep', cells: { module: ov.baseReports, ...allTiers(dot) } },
  ];
  const visible = catalog.modules.filter((m) => !hiddenKeys?.has(m.key));
  groupByArea(visible).forEach((group) => {
    rows.push({ key: `g-${group.area}`, kind: 'group', label: text.modules.areas[group.area] });
    group.items.forEach((m) =>
      rows.push({
        key: m.key,
        cells: {
          module: (
            <Flex wrap="wrap" gap="4px 10px" align="center">
              <span>{m.name}</span>
              {m.price !== null && (
                <Box
                  as="span"
                  px="7px"
                  py="2px"
                  borderRadius="full"
                  bg="addonSoftBG"
                  color="addonText"
                  fontSize="xs"
                  fontWeight="semibold"
                >
                  {fill(ov.addonPrice, { n: m.price })}
                </Box>
              )}
            </Flex>
          ),
          ...Object.fromEntries(catalog.tiers.map((t) => [t, cell(t, m)])),
        },
      })
    );
  });
  rows.push(
    { key: 'g-seats', kind: 'group', label: ov.groupSeats },
    {
      key: 'seats',
      cells: {
        module: ov.rowSeats,
        ...Object.fromEntries(
          catalog.tiers.map((t) => [
            t,
            catalog.seatsIncluded[t] === Infinity ? ov.unlimitedShort : catalog.seatsIncluded[t],
          ])
        ),
      },
    },
    {
      key: 'extra',
      cells: {
        module: ov.rowExtra,
        ...Object.fromEntries(
          catalog.tiers.map((t) => [
            t,
            catalog.extraSeatPrice[t] ? `+${catalog.extraSeatPrice[t]}` : na,
          ])
        ),
      },
    }
  );

  const planChip = (tier: PlanTier) => (
    <Box
      as="span"
      display="inline-block"
      px="10px"
      py="3px"
      borderRadius="full"
      fontSize="xs"
      fontWeight="semibold"
      color="onPlan"
      style={{ background: catalog.accent[tier] }}
    >
      {tier}
    </Box>
  );

  return (
    <Box data-testid="plan-module-matrix">
      {showTitle && (
        <Text fontSize="lg" fontWeight="semibold" mb={2}>
          {ov.matrixTitle}
        </Text>
      )}
      <Flex wrap="wrap" gap="6px 20px" fontSize="sm" color="fg.muted" mb={2}>
        <Flex align="center" gap="7px">
          {dot}
          {ov.legendIncluded}
        </Flex>
        <Flex align="center" gap="7px">
          {ring}
          {ov.legendAddon}
        </Flex>
        <Flex align="center" gap="7px">
          {na}
          {ov.legendNa}
        </Flex>
      </Flex>
      <SimpleTable
        ariaLabel={ov.matrixTitle}
        stickyHeader={stickyHeader}
        columns={[
          { key: 'module', header: ov.colModule },
          ...catalog.tiers.map((tier) => ({
            key: tier,
            header: planChip(tier),
            align: 'center' as const,
          })),
        ]}
        rows={rows}
      />
    </Box>
  );
}

export default PlanModuleMatrix;
