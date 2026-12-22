// src/pages/Fiscal/NfeEmitidas/prototype/NfeItemIbsCbsSection.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (22/12/2026; ajustes fiscais de 18 a 21/12, tela 16; não portar enquanto a API não existir) —
// bloco IBS/CBS do item da NF-e, como o `NfeItemIbsCbsBlock` do front oficial, com o kit: CST e classificação, nível
// e fonte da regra ("Parâmetro da Operação", "Parâmetro do CFOP", "Padrão da empresa"…), de quem é a regra, ano da
// alíquota, base, CBS, IBS estadual e IBS municipal (alíquota efetiva e valor). Seção RECOLHIDA com o selo "Ainda não
// obrigatório para você" e a ajuda "Conforme orientação do seu contador" enquanto a obrigação não vale (decisão da
// API); obrigatória, aberta e sem selo. Embaixo, as pendências do motor (`PendencyList`), com a frase do idioma
// (`taxEngineWarningText`; código desconhecido mostra a frase da API).
// -----------------------------------------------------------------------------

import { Stack, Text } from '@chakra-ui/react';

import { AdvancedSection } from '@/components/ui/AdvancedSection';
import { PendencyList } from '@/components/ui/PendencyList';
import { SimpleTable } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import type { NfeIbsCbsGroup, NfeItemIbsCbs, NfeTaxPendency } from '@/pages/Fiscal/prototype/nfeService';

import { taxEngineWarningText } from '../taxEngineWarnings';
import { ibsCodeLabel, percentText } from './nfeItemTaxation';
import { fill, money } from './nfeView';

export function NfeItemIbsCbsSection({ ibs, itemKey }: { ibs: NfeItemIbsCbs; itemKey: string }) {
  const { languageGB } = useLanguage();
  const T = languageGB.nfeEmission.ibsCbs;
  const empty = languageGB.nfeEmission.details.empty;

  const group = (value: NfeIbsCbsGroup | null) =>
    value ? `${percentText(value.effective_rate)} · ${money(value.value)}` : empty;

  const rows = [
    { key: 'cst', field: T.cst, value: ibs.cst ?? empty },
    { key: 'classification', field: T.classification, value: ibs.classification ?? empty },
    { key: 'base', field: T.base, value: money(ibs.base) },
    { key: 'cbs', field: T.cbs, value: group(ibs.cbs) },
    { key: 'ibs_state', field: T.ibsState, value: group(ibs.ibs_state) },
    { key: 'ibs_municipal', field: T.ibsMunicipal, value: group(ibs.ibs_municipal) },
  ].map((row) => ({ key: row.key, cells: { field: row.field, value: row.value } }));

  // 22/12/2026 (varredura de interface): de onde a regra veio (nível, fonte, de quem é, ano da alíquota) sai da tabela
  // e fica na dica do título; o selo "Ainda não obrigatório para você" sai (a seção recolhida já diz).
  const origin = [
    ibs.level === null ? null : `${T.level}: ${fill(T.levelValue, { level: ibs.level })}`,
    ibs.source ? `${T.source}: ${ibsCodeLabel(ibs.source, T.sources as Record<string, string>) ?? empty}` : null,
    ibs.rule_origin
      ? `${T.ruleOrigin}: ${ibsCodeLabel(ibs.rule_origin, T.ruleOrigins as Record<string, string>) ?? empty}`
      : null,
    ibs.rates_year === null ? null : `${T.ratesYear}: ${ibs.rates_year}`,
  ].filter(Boolean);
  const hint = [ibs.mandatory ? null : T.accountantHint, ...(ibs.status === 'calculated' ? origin : [])]
    .filter(Boolean)
    .join(' · ');

  return (
    <AdvancedSection
      title={T.title}
      hint={hint || undefined}
      defaultOpen={ibs.mandatory}
    >
      {ibs.status === 'calculated' ? (
        <SimpleTable
          ariaLabel={`${T.title} · ${itemKey}`}
          columns={[
            { key: 'field', header: languageGB.nfeEmission.details.columns.field, minWidth: '160px' },
            { key: 'value', header: languageGB.nfeEmission.details.columns.value, minWidth: '200px' },
          ]}
          rows={rows}
        />
      ) : (
        <Text fontSize="md" color="fg.muted">
          {ibs.status === 'not_applicable' ? T.notApplicable : T.missingParameter}
        </Text>
      )}
    </AdvancedSection>
  );
}

/** Pendências do motor no item, com a frase do idioma (só aviso; não impedem emitir). */
export function NfeItemTaxPendencies({ pendencies }: { pendencies: NfeTaxPendency[] }) {
  const { languageGB } = useLanguage();
  const items = pendencies.map(
    (pendency) => taxEngineWarningText(pendency, languageGB.nfeEmission) ?? pendency.message
  );
  return <PendencyList title={languageGB.nfeEmission.ibsCbs.pendencies} items={items} />;
}

export function NfeItemTaxationExtras({
  ibs,
  pendencies,
  itemKey,
}: {
  ibs: NfeItemIbsCbs | null | undefined;
  pendencies: NfeTaxPendency[] | undefined;
  itemKey: string;
}) {
  if (!ibs && !pendencies?.length) return null;
  return (
    <Stack gap={4}>
      {ibs && <NfeItemIbsCbsSection ibs={ibs} itemKey={itemKey} />}
      {!!pendencies?.length && <NfeItemTaxPendencies pendencies={pendencies} />}
    </Stack>
  );
}
