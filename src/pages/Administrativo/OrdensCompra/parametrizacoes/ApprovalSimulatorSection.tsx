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
// 29/12/2026 (front oficial): Origem (Cotação ou Ordem avulsa), Quem pede, data só de hoje em diante, motivo de cada
// aprovador fora da compra, quem dá a ciência e o aviso de alteração não salva na tela de trás.
// Composição: campos do formulário + `SettingsPanel` (resultado), sem peça nova.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { SettingsPanel, SettingsPanelCard } from '@/components/ui/SettingsPanel';

import { useLanguage } from '@/hooks/useLanguage';

import type { ApprovalSimulationKind } from '@/utils/approvalSimulator';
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

import { autoApprovalLimit } from '../../Solicitacao/prototype/autoApprovalWindow';

import {
  type ApprovalSimulationView,
  bandLabel,
  fetchApproverOptions,
  purchaseParametersQueryKey,
  simulateApprovalRoute,
} from './purchaseParametersService';

const SIMULATION_KINDS: ApprovalSimulationKind[] = ['quotation', 'standalone'];

/** `unsavedNotice` = a tela tem alteração não salva: a simulação usa o que está gravado (29/12/2026). */
export function ApprovalSimulatorSection({ unsavedNotice }: { unsavedNotice?: string } = {}) {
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
  const [kind, setKind] = useState<ApprovalSimulationKind>('quotation');
  /** Vazio = quem está logado. */
  const [requesterUuid, setRequesterUuid] = useState<string | null>(null);
  // Só hoje ou adiante (o servidor recusa data passada): data futura serve para ver alçadas e faixas agendadas.
  const today = todayYmd();
  const [date, setDate] = useState(today);
  const datePast = !!date && date < today;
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
  const kindOptions: Option[] = SIMULATION_KINDS.map((item) => ({ value: item, label: S.kinds[item] }));
  const requesterOptions: Option[] = (options?.people ?? []).map((person) => ({
    value: person.uuid,
    label: person.name,
  }));
  const ready = value !== null && value > 0 && !!typeUuid && !!farmUuid && !!date && !datePast;

  const run = async () => {
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      setResult(
        await simulateApprovalRoute({
          value: value as number,
          operation_type_uuid: typeUuid as string,
          farm_uuid: farmUuid as string,
          date,
          kind,
          requester_uuid: requesterUuid ?? undefined,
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
    // Automática desligada (sem limite): não há "passou do limite" a explicar.
    if (r.route === 'approval') {
      return autoApprovalLimit(r.auto) === null ? null : fill(S.reasons.approval, params);
    }
    return S.reasons[r.route];
  };
  /**
   * Linha da ciência; `null` = não aparece (perfil sem ciência, compra que não vai para a alçada ou Ordem avulsa, que
   * não passa por ciência). No Completo, só não acontece quando quem pede não tem encarregado aprovador ativo.
   */
  const scienceText = (r: ApprovalSimulationView) => {
    if (r.route !== 'approval' || r.profile !== 'completo' || r.kind === 'standalone') return null;
    return r.science ? fill(S.scienceBy, { names: r.science_by.map((p) => p.name).join(', ') }) : S.scienceNo;
  };
  const quotesText = (r: ApprovalSimulationView) => {
    if (r.quotes_required === null) return S.quotesNotApply;
    return r.quotes_required > 0 ? String(r.quotes_required) : S.noQuotes;
  };
  const why = result ? reason(result) : null;
  const science = result ? scienceText(result) : null;

  return (
    <Stack gap={6}>
      {unsavedNotice && <BlockNotice mt={0} title={S.unsavedTitle} reason={unsavedNotice} />}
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
            tooltip={S.dateHint}
            value={date}
            min={today}
            error={datePast ? S.datePastError : undefined}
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
          <Select
            name="simulate_kind"
            label={S.kind}
            options={kindOptions}
            value={kindOptions.find((o) => o.value === kind) ?? null}
            onChange={(selected) =>
              setKind(((selected as Option | null)?.value as ApprovalSimulationKind | undefined) ?? 'quotation')
            }
            noClearable
          />
          <Select
            name="simulate_requester"
            label={S.requester}
            placeholder={S.requesterPlaceholder}
            tooltip={S.requesterHint}
            options={requesterOptions}
            value={requesterOptions.find((o) => o.value === requesterUuid) ?? null}
            onChange={(selected) => setRequesterUuid((selected as Option | null)?.value ?? null)}
          />
        </SimpleGrid>
        <Box>
          <Button title={S.run} type="button" onClick={run} loading={busy} disabled={busy || !ready} />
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
                {why && (
                  <Text fontSize="base" color="fg.muted" lineHeight="1.45">
                    {why}
                  </Text>
                )}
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
                      {/* Sem encarregado acima, na dupla aprovação ele não consegue começar. */}
                      {person.has_chain ? person.name : `${person.name} (${S.withoutChain})`}
                    </Text>
                  ))}
                  {/* 29/12/2026: cada pessoa fora desta compra com o motivo. */}
                  {result.excluded.map((person, index) => (
                    <ResultRow
                      key={person.uuid}
                      label={index === 0 ? S.rows.excluded : ''}
                      value={person.reason ? `${person.name} · ${S.excludedReasons[person.reason]}` : person.name}
                    />
                  ))}
                  {/* A ciência do encarregado é etapa à parte e não entra em "Aprovações necessárias" (a regra fica no
                      hint da seção, alta fidelidade). */}
                  {science && <ResultRow label={S.rows.science} value={science} />}
                </Stack>
              </SettingsPanelCard>
            )}
            <SettingsPanelCard>
              <Stack gap={2}>
                <ResultRow label={S.rows.kind} value={S.kinds[result.kind]} />
                <ResultRow label={S.rows.requester} value={result.requester.name} />
                <ResultRow label={S.rows.quotes} value={quotesText(result)} />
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
