// src/pages/Planos/Contratacao/PlansOverview.tsx
// -----------------------------------------------------------------------------
// Visão "Resumo dos planos" da contratação — porte de
// front-cerne-ux-revised@3fb2a50c (`Planos/Contratacao/index.tsx`, bloco `overview`):
// escada de planos, tabela de preço por plano (base, incluído, preço do bloco graduado, desconto da
// mista, acessos, anual), níveis da GIA e matriz de módulos. Mesma fonte de dados do simulador
// (catálogo da API ou seed de referência); só o modelo por quantidade (UT-000982).
// Sem custo interno da GIA (D-FE-02): só níveis, janela e pacote extra.
// -----------------------------------------------------------------------------

import { Box, Flex, Grid, Text } from '@chakra-ui/react';

import { GiaTierCard } from '@/components/ui/GiaTierCard';
import { PlanTierCard } from '@/components/ui/PlanTierCard';
import { SimpleTable, type SimpleTableRow } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import { addonStepTable, formatBRL, RANK } from './pricing';
import { fill, n0 } from './text';

import type { CatalogModule, MeasureUnit, PlanTier, QuantityCatalog } from './catalog';
import type { AnyCatalogState } from './catalog-adapter';

interface PlansOverviewProps {
  catalogState: AnyCatalogState;
  tagline: Record<PlanTier, string>;
}

export function PlansOverview({ catalogState, tagline }: PlansOverviewProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.subscription;
  const ov = text.overview;
  const { catalog, planHighlights } = catalogState;
  const qtyCatalog: QuantityCatalog = catalogState.catalog;

  const priceRange = (tier: PlanTier) =>
    fill(ov.priceFrom, { a: formatBRL(qtyCatalog.basePrice[tier]) });

  const chipsFor = (tier: PlanTier) => {
    const seats = catalog.seatsIncluded[tier];
    return [
      seats === Infinity ? ov.unlimited : fill(ov.accesses, { n: seats }),
      ...(catalog.extraSeatPrice[tier]
        ? [fill(ov.extraSeat, { n: catalog.extraSeatPrice[tier] })]
        : []),
    ];
  };

  const addonLinesFor = (tier: PlanTier) =>
    catalog.tiers
      .filter((t) => RANK[t] > RANK[tier])
      .flatMap((t) => {
        const prices = catalog.modules
          .filter((m) => m.includedIn === t && m.price !== null)
          .map((m) => m.price as number);
        // avulsos "do plano t": inclui os de planos intermediários que também ficam abaixo de t
        const upTo = catalog.modules
          .filter(
            (m) =>
              RANK[m.includedIn] <= RANK[t] && RANK[m.includedIn] > RANK[tier] && m.price !== null
          )
          .map((m) => m.price as number);
        const set = upTo.length ? upTo : prices;
        if (set.length === 0) return [];
        return [fill(ov.addonLine, { plan: t, a: Math.min(...set), b: Math.max(...set) })];
      });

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
  const matrixCell = (tier: PlanTier, m: CatalogModule) =>
    RANK[tier] >= RANK[m.includedIn] ? dot : m.price === null ? na : ring;

  const matrixRows: SimpleTableRow[] = [
    { key: 'g-base', kind: 'group', label: ov.groupBase },
    { key: 'base-fin', cells: { module: ov.baseFinance, Pro: dot, Deluxe: dot, Enterprise: dot } },
    { key: 'base-rep', cells: { module: ov.baseReports, Pro: dot, Deluxe: dot, Enterprise: dot } },
  ];
  let lastGroup = '';
  catalog.modules.forEach((m) => {
    const g =
      m.includedIn === 'Deluxe'
        ? ov.groupDeluxe
        : m.includedIn === 'Enterprise'
          ? ov.groupEnterprise
          : text.modules.groupAny;
    if (g !== lastGroup) {
      matrixRows.push({ key: `g-${g}`, kind: 'group', label: g });
      lastGroup = g;
    }
    matrixRows.push({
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
        Pro: matrixCell('Pro', m),
        Deluxe: matrixCell('Deluxe', m),
        Enterprise: matrixCell('Enterprise', m),
      },
    });
  });
  matrixRows.push(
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

  // Modelo `quantity`: tabela de preço por plano (colunas = planos). Valores sempre do catálogo.
  const stepsText = (tier: PlanTier, measure: MeasureUnit, cat: QuantityCatalog) => {
    const info = cat.sizeUnits[measure];
    const steps = addonStepTable(tier, measure, false, cat);
    return steps
      .map((st) =>
        st.upToTotal === null
          ? steps.length === 1
            ? formatBRL(st.unitCents / 100)
            : fill(ov.qtyStepAbove, { price: formatBRL(st.unitCents / 100) })
          : fill(ov.qtyStepUpTo, {
              price: formatBRL(st.unitCents / 100),
              upTo: n0(st.upToTotal),
              unit: info.short,
            })
      )
      .join(' · ');
  };

  const perPlan = (fn: (tier: PlanTier) => string | number) =>
    Object.fromEntries(catalog.tiers.map((t) => [t, fn(t)]));

  const quantityRows: SimpleTableRow[] = [
    {
      key: 'q-base-single',
      cells: {
        item: ov.qtyRowBaseSingle,
        ...perPlan((t) => formatBRL(qtyCatalog.basePrice[t])),
      },
    },
    {
      key: 'q-base-mixed',
      cells: {
        item: ov.qtyRowBaseMixed,
        ...perPlan((t) => formatBRL(qtyCatalog.mixedBasePrice[t])),
      },
    },
    {
      key: 'q-inc-cab',
      cells: {
        item: ov.qtyRowIncludedCab,
        ...perPlan((t) => `${n0(qtyCatalog.included[t].cab)} ${qtyCatalog.sizeUnits.cab.short}`),
      },
    },
    {
      key: 'q-inc-ha',
      cells: {
        item: ov.qtyRowIncludedHa,
        ...perPlan((t) => `${n0(qtyCatalog.included[t].ha)} ${qtyCatalog.sizeUnits.ha.short}`),
      },
    },
    {
      key: 'q-add-cab',
      cells: {
        item: fill(ov.qtyRowAddon, {
          block: n0(qtyCatalog.sizeUnits.cab.blockSize),
          unit: qtyCatalog.sizeUnits.cab.short,
        }),
        ...perPlan((t) => stepsText(t, 'cab', qtyCatalog)),
      },
    },
    {
      key: 'q-add-ha',
      cells: {
        item: fill(ov.qtyRowAddon, {
          block: n0(qtyCatalog.sizeUnits.ha.blockSize),
          unit: qtyCatalog.sizeUnits.ha.short,
        }),
        ...perPlan((t) => stepsText(t, 'ha', qtyCatalog)),
      },
    },
    {
      key: 'q-mixed-discount',
      cells: {
        item: ov.qtyRowMixedDiscount,
        ...perPlan(() =>
          fill(ov.qtyMixedDiscount, {
            n: Math.round((1 - qtyCatalog.mixedAddonFactor) * 100),
          })
        ),
      },
    },
    {
      key: 'q-seats',
      cells: {
        item: ov.rowSeats,
        ...perPlan((t) =>
          qtyCatalog.seatsIncluded[t] === Infinity ? ov.unlimitedShort : qtyCatalog.seatsIncluded[t]
        ),
      },
    },
    {
      key: 'q-extra-seat',
      cells: {
        item: ov.rowExtra,
        ...Object.fromEntries(
          catalog.tiers.map((t) => [
            t,
            qtyCatalog.extraSeatPrice[t] ? formatBRL(qtyCatalog.extraSeatPrice[t]) : na,
          ])
        ),
      },
    },
    {
      key: 'q-annual',
      cells: {
        item: ov.qtyRowAnnual,
        ...perPlan(() => fill(ov.qtyAnnualMonths, { n: qtyCatalog.annualBilledMonths })),
      },
    },
  ];

  const planChip = (tier: PlanTier) => (
    <Box
      as="span"
      px="9px"
      py="4px"
      borderRadius="full"
      fontSize="xs"
      fontWeight="semibold"
      color="onPlan"
      style={{ background: catalog.accent[tier] }}
    >
      {tier}
    </Box>
  );
  const planCol = (tier: PlanTier) => ({
    key: tier,
    header: planChip(tier),
    align: 'center' as const,
  });

  const statusLabel = {
    available: text.gia.statusAvailable,
    build: text.gia.statusBuild,
    decide: text.gia.statusDecide,
  } as const;

  return (
    <Flex direction="column" gap={6}>
      <Box>
        <Text fontSize="xl" fontWeight="bold" color="strongText">
          {ov.titleQty}
        </Text>
        <Text fontSize="base" color="fg.muted" mt="6px" maxW="72ch" lineHeight="1.5">
          {ov.subtitleQty}
        </Text>
      </Box>

      <Box
        borderWidth="1.5px"
        borderStyle="dashed"
        borderColor="green.600"
        borderRadius="xl"
        px={5}
        py={4}
        bg="selectedBG"
      >
        <Box
          as="span"
          px="9px"
          py="3px"
          borderRadius="full"
          bg="selectedChipBG"
          color="selectedText"
          fontSize="xs"
          fontWeight="bold"
          textTransform="uppercase"
          letterSpacing="0.06em"
        >
          {ov.entryTag}
        </Box>
        <Text fontSize="lg" fontWeight="bold" color="selectedText" mt="8px">
          {ov.entryTitle}
        </Text>
        <Text fontSize="base" color="fg.muted" mt="4px">
          {ov.entryBody}
        </Text>
      </Box>

      <Grid
        templateColumns={{ base: '1fr', xl: 'repeat(3, minmax(0, 1fr))' }}
        gap={3}
        alignItems="stretch"
      >
        {catalog.tiers.map((tier) => {
          const hl = planHighlights[tier];
          const lines = addonLinesFor(tier);
          return (
            <PlanTierCard
              key={tier}
              name={tier}
              tagline={tagline[tier]}
              accent={catalog.accent[tier]}
              priceRange={priceRange(tier)}
              priceNote={ov.priceNoteQty}
              chips={chipsFor(tier)}
              listLabel={hl.inherits ? fill(ov.inheritsList, { plan: hl.inherits }) : ov.baseList}
              items={hl.items}
              addonsLabel={lines.length ? ov.addonsAvailable : ov.addonsNone}
              addonLines={lines.length ? lines : [ov.addonsAll]}
              addonsAllIncluded={lines.length === 0}
            />
          );
        })}
      </Grid>

      <Box data-testid="quantity-price-table">
        <Text fontSize="lg" fontWeight="semibold" mb={2}>
          {ov.qtyTableTitle}
        </Text>
        <Text fontSize="base" color="fg.muted" mb={2} maxW="72ch" lineHeight="1.5">
          {ov.qtyIntro}
        </Text>
        <SimpleTable
          ariaLabel={ov.qtyTableTitle}
          columns={[
            { key: 'item', header: ov.qtyColItem },
            ...catalog.tiers.map(planCol).map((c) => ({ ...c, align: 'right' as const })),
          ]}
          rows={quantityRows}
        />
        <Text fontSize="sm" color="fg.muted" mt="6px">
          {ov.priceTableNote}
        </Text>
      </Box>

      {catalog.gia.levels.length > 0 && (
        <Box>
          <Text fontSize="lg" fontWeight="semibold" mb={2}>
            {text.gia.overviewTitle}
          </Text>
          <Grid
            templateColumns={{ base: '1fr', lg: 'repeat(3, minmax(0, 1fr))' }}
            gap="12px"
            alignItems="stretch"
          >
            {catalog.gia.levels.map((g, i) => {
              const all = g.scope === 'all';
              return (
                <GiaTierCard
                  key={g.level}
                  name={g.level}
                  tag={all ? text.gia.allPlans : text.gia.futureTag}
                  accent={all ? catalog.accent[catalog.tiers[i === 0 ? 0 : 1]] : undefined}
                  metrics={
                    all
                      ? [
                          {
                            label: text.gia.window,
                            value: fill(text.gia.windowValue, { n: catalog.gia.tiers.Pro.window }),
                          },
                          {
                            label: text.gia.extraPack,
                            value: fill(text.gia.extraPackValue, {
                              p: formatBRL(catalog.gia.extraPackPrice),
                              n: n0(catalog.gia.extraPackMessages),
                            }),
                          },
                        ]
                      : []
                  }
                  capabilities={g.capabilities.map((cap) => ({
                    title: cap.title,
                    text: cap.text,
                    tone: cap.status,
                    statusLabel: statusLabel[cap.status],
                  }))}
                />
              );
            })}
          </Grid>
          <Text fontSize="sm" color="fg.muted" mt="6px">
            {text.gia.overviewNote}
          </Text>
        </Box>
      )}

      <Box>
        <Text fontSize="lg" fontWeight="semibold" mb={2}>
          {ov.matrixTitle}
        </Text>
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
          columns={[{ key: 'module', header: ov.colModule }, ...catalog.tiers.map(planCol)]}
          rows={matrixRows}
        />
      </Box>
    </Flex>
  );
}

export default PlansOverview;
