// src/pages/Planos/Contratacao/OrderChoicesSummary.tsx
// -----------------------------------------------------------------------------
// "O que você escolheu" (08/12/2026, resumo do Criar conta e da contratação): uma linha por escolha, com o valor à
// direita e, embaixo do rótulo, de onde ele vem. Plano, tamanho (uma linha por medida), acessos, módulos avulsos e
// os módulos que já vêm no plano. Substitui os grupos "Plano" e "Acessos" com 3 a 6 linhas cada, que repetiam
// incluído/contratado/extras sem dizer o que a pessoa escolheu. Usado no resumo do configurador e no resumo do
// pedido das etapas seguintes (os dois montam a mesma entrada).
// -----------------------------------------------------------------------------

import { Box, Flex, Text } from '@chakra-ui/react';

import { Icon } from '@/components/ui/Icon';
import { SummaryGroup, SummaryRow } from '@/components/ui/SummaryPanel';

import { useLanguage } from '@/hooks/useLanguage';

import { formatBRL } from './pricing';
import { fill, n0 } from './text';

import type { MeasureUnit, PlanTier } from './catalog';

export interface OrderChoices {
  plan: PlanTier;
  base: number;
  addons: {
    measure: MeasureUnit;
    included: number;
    blocks: number;
    blockSize: number;
    contracted: number;
    total: number;
  }[];
  users: number;
  /** `Infinity` = ilimitados. */
  seatsIncluded: number;
  extraSeats: number;
  extraSeatsTotal: number;
  modules: { key: string; name: string; price: number | null }[];
  /** Nomes dos módulos que o plano já traz. */
  includedModules: string[];
  /** Palavra por medida (ex.: "cabeças", "hectares"). */
  words: Record<MeasureUnit, string>;
  /** Linha embaixo do plano (ex.: "Gerencial e custos · Assistente GIA 137 msg/dia por pessoa"). */
  planDetail?: string;
  /**
   * O que vem no plano, como no cartão ("Tudo do Pro, mais:" + itens; 08/12/2026). Com ele, o bloco "O que vem no
   * <plano>" substitui a linha "N módulos inclusos".
   */
  planIncludes?: { label: string; items: string[] };
}

const SHOWN_INCLUDED = 3;

export function OrderChoicesSummary({ choices }: { choices: OrderChoices }) {
  const { languageGB } = useLanguage();
  const sm = languageGB.subscription.summary;
  const andMore = languageGB.subscription.messages.andMore;
  const c = choices;

  const extraPrice = c.extraSeats > 0 ? c.extraSeatsTotal / c.extraSeats : 0;
  const unlimited = !Number.isFinite(c.seatsIncluded);
  const includedNames = c.includedModules.slice(0, SHOWN_INCLUDED).join(', ');
  const includedRest = c.includedModules.length - SHOWN_INCLUDED;

  const includes = c.planIncludes && c.planIncludes.items.length > 0 ? c.planIncludes : null;

  return (
    <>
      <SummaryGroup title={sm.choices}>
        <SummaryRow
          label={fill(sm.planLine, { plan: c.plan })}
          detail={c.planDetail ?? sm.planDetail}
          value={formatBRL(c.base)}
        />
        {c.addons.map((a) => (
          <SummaryRow
            key={a.measure}
            label={fill(sm.qtyLine, { n: n0(a.contracted), word: c.words[a.measure] })}
            detail={
              a.blocks > 0
                ? fill(sm.qtyDetailAddon, {
                    inc: n0(a.included),
                    blocks: n0(a.blocks),
                    block: n0(a.blockSize),
                  })
                : sm.withinPlan
            }
            value={a.blocks > 0 ? `+ ${formatBRL(a.total)}` : sm.includedValue}
            tone={a.blocks > 0 ? 'added' : 'included'}
          />
        ))}
        <SummaryRow
          label={fill(sm.accessesLine, { n: n0(c.users) })}
          detail={
            unlimited
              ? sm.accessesUnlimited
              : c.extraSeats > 0
                ? fill(sm.accessesDetailExtra, {
                    inc: n0(c.seatsIncluded),
                    extra: n0(c.extraSeats),
                    price: formatBRL(extraPrice),
                  })
                : sm.withinPlan
          }
          value={c.extraSeats > 0 ? `+ ${formatBRL(c.extraSeatsTotal)}` : sm.includedValue}
          tone={c.extraSeats > 0 ? 'added' : 'included'}
        />
        {c.modules.map((m) => (
          <SummaryRow
            key={m.key}
            label={m.name}
            detail={sm.moduleAddon}
            value={`+ ${formatBRL(m.price ?? 0)}`}
            tone="added"
          />
        ))}
        {!includes && c.includedModules.length > 0 && (
          <SummaryRow
            label={fill(sm.includedModules, { n: c.includedModules.length, plan: c.plan })}
            detail={
              includedRest > 0
                ? `${includedNames} ${fill(andMore, { n: includedRest })}`
                : includedNames
            }
            value={sm.includedValue}
            tone="included"
          />
        )}
      </SummaryGroup>
      {includes && (
        <SummaryGroup title={fill(sm.planIncludesTitle, { plan: c.plan })}>
          <Text fontSize="sm" color="summaryFaint" data-testid="summary-plan-includes-label">
            {includes.label}
          </Text>
          <Flex
            as="ul"
            direction="column"
            gap="4px"
            listStyleType="none"
            data-testid="summary-plan-includes"
          >
            {includes.items.map((item) => (
              <Flex
                as="li"
                key={item}
                align="flex-start"
                gap="7px"
                fontSize="sm"
                color="white"
                lineHeight="1.35"
              >
                <Box as="span" color="summaryPositive" mt="1px" flexShrink={0} aria-hidden="true">
                  <Icon name="check" size="sm" />
                </Box>
                <span>{item}</span>
              </Flex>
            ))}
          </Flex>
        </SummaryGroup>
      )}
    </>
  );
}

export default OrderChoicesSummary;
