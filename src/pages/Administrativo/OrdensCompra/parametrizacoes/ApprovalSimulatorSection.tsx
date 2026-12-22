// src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalSimulatorSection.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F10, 03/12/2026; não portar enquanto a API não existir) — "Simular aprovação" (ESP-24,
// regra 6 e aceite 2). Desde 07/12/2026 (decisão do dono) é o corpo do painel lateral aberto pelo botão "Simular
// aprovação" das Alçadas e do Fluxo de compra (`ApprovalSimulatorButton.tsx`); ~~seção embutida no Fluxo de compra,
// depois de "Quem aprova"~~. Uma coluna só (campos em cima, resultado embaixo), para caber no painel. Dados o valor, o tipo de operação, a fazenda e a
// data, responde o caminho da compra com as regras EM VIGOR NAQUELA DATA: gera a ordem direto (Simples), aprovada
// automaticamente e por quê (o limite já usado no prazo), vai para a alçada (faixa, quem aprova, quantas aprovações,
// ciência do encarregado à parte — "ciência" não conta como aprovação) ou não tem alçada/aprovador.
// A decisão é a mesma do envio da Cotação e da Ordem avulsa (`utils/approvalSimulator.ts` → `finishDecision`); o
// simulador do mock (`/prototype/purchase-orders/approval-simulation`) usa os mesmos dados da compra.
// Composição: campos do formulário + `SummaryPanel` (resultado), sem peça nova.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { SettingsPanel, SettingsPanelCard } from '@/components/ui/SettingsPanel';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { todayYmd } from '@/utils/fiscalCodeRules';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import type { Option } from '@/@types/option';

import { isPurchaseOperationType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import {
  listOperationTypeOptions,
  operationTypeQueryKey,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import { dateBr, fill } from '@/pages/Fiscal/NfeEmitidas/prototype/nfeView';

import {
  type ApprovalSimulationView,
  bandLabel,
  fetchApproverOptions,
  purchaseParametersQueryKey,
  simulateApprovalRoute,
} from './purchaseParametersService';

export function ApprovalSimulatorSection() {
  const { languageGB } = useLanguage();
  const S = languageGB.governance.purchase.simulator;
  const shared = languageGB.requestPurchases.requestPurchase.form.prototype.parameters;

  const { data: types = [] } = useQuery({
    queryKey: [operationTypeQueryKey.options],
    queryFn: listOperationTypeOptions,
  });
  const { data: options } = useQuery({
    queryKey: purchaseParametersQueryKey.approverOptions,
    queryFn: fetchApproverOptions,
  });

  const [value, setValue] = useState<number | null>(null);
  const [typeUuid, setTypeUuid] = useState<string | null>(null);
  const [farmUuid, setFarmUuid] = useState<string | null>(null);
  const [date, setDate] = useState(todayYmd());
  const [result, setResult] = useState<ApprovalSimulationView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const typeOptions: Option[] = types
    // 18–21/12/2026: todo Tipo de compra (o Tipo não tem mais "Gera financeiro"), como as Alçadas.
    .filter((t) => isPurchaseOperationType(t))
    .map((t) => ({ value: t.uuid, label: t.name }));
  const farmOptions: Option[] = (options?.farms ?? []).map((farm) => ({
    value: farm.uuid,
    label: farm.description,
  }));
  const ready = value !== null && value > 0 && !!typeUuid && !!farmUuid && !!date;

  const run = async () => {
    if (!ready) {
      setError(S.empty);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setResult(
        await simulateApprovalRoute({
          value: value as number,
          operation_type_uuid: typeUuid as string,
          farm_uuid: farmUuid as string,
          date,
        })
      );
    } catch (err) {
      setResult(null);
      setError(extractApiErrorMessage(err) ?? S.empty);
    } finally {
      setBusy(false);
    }
  };

  const money = (amount: number) => formatCurrencyBRL(amount);
  const reason = (r: ApprovalSimulationView) => {
    const limit = r.auto.value === null ? S.none : money(r.auto.value);
    const params = { used: money(r.auto.used), limit, start: dateBr(r.auto.start) };
    if (r.route === 'auto') return fill(S.reasons.auto, params);
    if (r.route === 'approval') return fill(S.reasons.approval, params);
    return S.reasons[r.route];
  };

  return (
    <Stack gap={6}>
      <Stack gap={4}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <MaskedInput
            kind="currency"
            name="simulate_value"
            label={S.value}
            value={value}
            onValueChange={setValue}
            min={0}
          />
          <Input
            name="simulate_date"
            type="date"
            label={S.date}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
          <Select
            name="simulate_operation_type"
            label={S.operationType}
            placeholder={S.operationTypePlaceholder}
            options={typeOptions}
            value={typeOptions.find((o) => o.value === typeUuid) ?? null}
            onChange={(selected) => setTypeUuid((selected as Option | null)?.value ?? null)}
          />
          <Select
            name="simulate_farm"
            label={S.farm}
            placeholder={S.farmPlaceholder}
            options={farmOptions}
            value={farmOptions.find((o) => o.value === farmUuid) ?? null}
            onChange={(selected) => setFarmUuid((selected as Option | null)?.value ?? null)}
          />
        </SimpleGrid>
        <Box>
          <Button title={S.run} type="button" onClick={run} loading={busy} disabled={busy} />
        </Box>
      </Stack>
      {/* 08/12/2026 (dono): o resultado usa a caixa cinza com cartões brancos (o mesmo estilo do Fluxo e da Aprovação),
          no lugar do painel verde-escuro de resumo. */}
      <SettingsPanel title={S.resultTitle}>
        {!result ? (
          <SettingsPanelCard>
            <Text fontSize="md" color="fg.muted">
              {error ?? S.empty}
            </Text>
          </SettingsPanelCard>
        ) : (
          <Stack gap={3}>
            <SettingsPanelCard>
              <Stack gap={1}>
                <Text fontSize="md" fontWeight="semibold" color="strongText">
                  {S.routes[result.route]}
                </Text>
                <Text fontSize="base" color="fg.muted" lineHeight="1.45">
                  {reason(result)}
                </Text>
              </Stack>
            </SettingsPanelCard>
            {(result.route === 'approval' || result.route === 'noApprover') && (
              <SettingsPanelCard>
                <Stack gap={2}>
                  <Text fontSize="md" fontWeight="semibold" color="strongText">
                    {S.rows.approvers}
                  </Text>
                  {result.band && (
                    <ResultRow
                      label={S.rows.band}
                      value={bandLabel(result.band, { ...shared, any: shared.anyValue }, money)}
                    />
                  )}
                  <ResultRow
                    label={S.rows.required}
                    value={fill(S.requiredOf, {
                      required: result.required,
                      total: result.approvers.length,
                    })}
                  />
                  {result.approvers.map((person) => (
                    <Text key={person.uuid} fontSize="base" color="fg.muted">
                      {person.name}
                    </Text>
                  ))}
                  {result.excluded.length > 0 && (
                    <ResultRow
                      label={S.rows.excluded}
                      value={result.excluded.map((person) => person.name).join(', ')}
                    />
                  )}
                </Stack>
              </SettingsPanelCard>
            )}
            <SettingsPanelCard>
              <Stack gap={2}>
                {/* A ciência do encarregado é etapa à parte e não entra em "Aprovações necessárias" (a regra fica no
                    hint da seção, alta fidelidade). */}
                {result.science && <ResultRow label={S.rows.science} value={S.scienceYes} />}
                <ResultRow
                  label={S.rows.quotes}
                  value={result.quotes_required > 0 ? String(result.quotes_required) : S.noQuotes}
                />
                <ResultRow
                  label={S.rows.rulesFrom}
                  value={result.rules_from ? dateBr(result.rules_from) : S.none}
                />
              </Stack>
            </SettingsPanelCard>
          </Stack>
        )}
      </SettingsPanel>
    </Stack>
  );
}

/** Linha rótulo × valor do resultado, dentro do cartão branco. */
function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <Flex justify="space-between" align="baseline" gap={3}>
      <Text as="span" fontSize="base" color="fg.muted">
        {label}
      </Text>
      <Text as="span" fontSize="base" fontWeight="semibold" color="strongText" textAlign="right">
        {value}
      </Text>
    </Flex>
  );
}

export default ApprovalSimulatorSection;
