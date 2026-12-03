// src/pages/Administrativo/OrdensCompra/PurchaseOrderFlowSettings.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO — "Fluxo de compra" (menu Suprimentos › Parametrizações). Desde a
// Onda 6 (reunião de 01/12/2026, 02/12/2026) só cuida de:
//   1. diagrama do fluxo: uma linha de etapas por perfil (`StepTrack`) e as
//      exceções que valem em qualquer perfil;
//   2. perfil do fluxo (Simples, Padrão, Completo) — ao trocar, o aviso "o que
//      está pendente segue no fluxo novo";
//   3. aprovação automática por valor, prazo e contagem (`autoApprovalWindow.ts`)
//      e o resumo "Quem aprova", LIDO das Alçadas de aprovação cadastradas
//      (nível por nível), com o link para a tela delas.
// Fusão com Autorizadores (02/12/2026): o perfil Completo diz que a ciência é
// do encarregado do solicitante, depois da cotação (vínculo "É encarregado de"
// do cadastro de Aprovadores), com o link para os Aprovadores.
// ~~Cotação por faixa de valor e a tabela fixa de alçada~~ — saíram para as telas
// "Faixas de cotação" e "Alçadas de aprovação" (Onda 6).
// Onda F10 da fila fiscal (03/12/2026; só com `FISCAL_PROTOTYPE`): "Simular aprovação" depois de "Quem aprova"
// (`parametrizacoes/ApprovalSimulatorSection.tsx`; ESP-24, aceite 2).
// Só aparece com `PURCHASE_ORDER_PROTOTYPE`. "Salvar" grava nos dados de
// demonstração (`/prototype/purchase-parameters/flow`). Rota
// `/administrativo/ordens-de-compra/parametros`.
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import { GlossaryLink } from '@/components/ui/GlossaryLink';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { HintIcon } from '@/components/ui/HintIcon';
import { Icon } from '@/components/ui/Icon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { StepTrack } from '@/components/ui/StepTrack';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import type { IconName } from '@/design/icons';

import { listOperationTypeOptions, operationTypeQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import {
  APPROVAL_COUNTINGS,
  APPROVAL_PERIODS,
  type ApprovalCounting,
  type ApprovalPeriod,
  approvalWindowStart,
  type AutoApprovalRule,
} from '../Solicitacao/prototype/autoApprovalWindow';
import {
  type PurchaseOrderFlowProfile,
  profilePath,
} from '../Solicitacao/prototype/purchaseOrderSteps';
import { RequestTabEmpty, RequestTabHeader } from '../Solicitacao/RequestTabParts';

import { ApprovalSimulatorSection } from './parametrizacoes/ApprovalSimulatorSection';
import { bandRange } from './parametrizacoes/purchaseParameters';
import {
  APPROVAL_TIERS_PATH,
  APPROVERS_PATH,
  bandLabel,
  fetchApprovalRules,
  fetchApprovers,
  fetchFlowParameters,
  purchaseParametersQueryKey,
  saveFlowParameters,
} from './parametrizacoes/purchaseParametersService';

const PROFILES: PurchaseOrderFlowProfile[] = ['simples', 'padrao', 'completo'];

/** Seção da tela: título com a explicação no ícone de ajuda (alta fidelidade, 02/12/2026). */
function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <Box mb={8}>
      <RequestTabHeader title={title} hint={hint} />
      {children}
    </Box>
  );
}

export default function PurchaseOrderFlowSettings() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = proto.settings;
  const shared = proto.parameters;
  const steps = languageGB.requestPurchases.requestPurchase.form.statusBar;

  const { data: saved, isLoading } = useQuery({
    queryKey: purchaseParametersQueryKey.flow,
    queryFn: fetchFlowParameters,
  });
  const { data: rules = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.approvalRules,
    queryFn: fetchApprovalRules,
  });
  const { data: approvers = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.approvers,
    queryFn: fetchApprovers,
  });
  const { data: types = [] } = useQuery({
    queryKey: [operationTypeQueryKey.options],
    queryFn: listOperationTypeOptions,
  });

  const [profile, setProfile] = useState<PurchaseOrderFlowProfile>('padrao');
  // Aprovação automática (26/11): valor, prazo e contagem (`autoApprovalWindow.ts`).
  const [auto, setAuto] = useState<AutoApprovalRule>({ value: 10000, period: 'mensal', counting: 'fechado' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (saved) {
      setProfile(saved.profile);
      setAuto(saved.auto_approval);
    }
  }, [saved]);

  if (isLoading || !saved) {
    return (
      <Flex justify="center" py={16}>
        <Spinner />
      </Flex>
    );
  }

  const today = format(new Date(), 'yyyy-MM-dd');
  const periodOptions = APPROVAL_PERIODS.map((p) => ({ label: text.autoPeriods[p], value: p }));
  const countingOptions = APPROVAL_COUNTINGS.map((c) => ({ label: text.autoCountings[c], value: c }));

  // ---- 1. diagrama (27/11): o caminho de cada perfil, numerado (todas "a fazer").
  const flow = PROFILES.map((key) => ({
    key,
    items: profilePath(key).map((step) => ({
      key: step,
      label: steps.steps[step],
      state: 'todo' as const,
    })),
  }));

  const exceptions: { icon: IconName; text: string }[] = [
    { icon: 'close', text: text.exceptions.rejected },
    { icon: 'package-check', text: text.exceptions.partial },
    { icon: 'error', text: text.exceptions.cancel },
    { icon: 'rotate-back', text: text.exceptions.reopen },
  ];

  // ---- 3. "Quem aprova" (Onda 6): lido das Alçadas de aprovação, nível por nível.
  const money = (value: number) => formatCurrencyBRL(value);
  const typeName = (uuid: string) => types.find((t) => t.uuid === uuid)?.name ?? uuid;
  const personName = (uuid: string) => approvers.find((a) => a.user_uuid === uuid)?.name ?? uuid;
  const levelColumns: SimpleTableColumn[] = [
    { key: 'type', header: text.typeColumn },
    { key: 'level', header: text.levelColumn },
    { key: 'range', header: text.rangeColumn },
    { key: 'who', header: text.whoColumn },
    { key: 'required', header: text.requiredColumn, align: 'right' },
  ];
  const levelRows: SimpleTableRow[] = rules.flatMap((rule) =>
    rule.tiers.map((tier, index) => ({
      key: `${rule.operation_type_uuid}-${index}`,
      cells: {
        type: index === 0 ? <Text fontWeight="semibold">{typeName(rule.operation_type_uuid)}</Text> : null,
        level: <Text color="fg.muted">{index + 1}</Text>,
        range: bandLabel(bandRange(rule.tiers, index), { ...shared, any: shared.anyValue }, money),
        who: tier.approver_uuids.map(personName).join(', '),
        required: text.requiredOf
          .replace('{required}', String(tier.required ?? 1))
          .replace('{total}', String(tier.approver_uuids.length)),
      },
    }))
  );

  async function save() {
    setBusy(true);
    try {
      await saveFlowParameters({ profile, auto_approval: auto });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseParametersQueryKey.flow }),
        // O perfil novo vale para o que está pendente: a lista e o detalhe das Cotações recarregam.
        queryClient.invalidateQueries({ queryKey: ['prototype-quotations'] }),
      ]);
      toaster.success({ title: text.toastTitle, description: text.toastDescription });
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormContainer
      title={text.pageTitle}
      subtitle={text.pageSubtitle}
      // Onda F1 da fila fiscal (02/12/2026): glossário "O que significa?" (ESP-07, aceite 4).
      headerActions={FISCAL_PROTOTYPE ? <GlossaryLink /> : undefined}
      footer={
        <>
          <Button title={languageGB.defaltStrings.cancel} variant="secondary" type="button" onClick={() => navigate(-1)} />
          <Button title={text.save} type="button" onClick={save} loading={busy} disabled={busy} />
        </>
      }
    >
      <Section title={text.flowTitle} hint={text.flowHint}>
        <Flex direction="column" gap={3}>
          {flow.map((row) => {
            const active = row.key === profile;
            return (
              // 27/11: nome do perfil em cima e a linha de etapas na largura toda.
              <Flex
                key={row.key}
                direction="column"
                gap={3}
                px={4}
                py={3}
                borderWidth={active ? '2px' : '1px'}
                borderColor={active ? 'green.600' : 'semanticNeutral.200'}
                borderRadius="xl"
                bg="cardBG"
                minW={0}
              >
                <Flex align="center" gap={2} wrap="wrap">
                  <Text fontWeight="semibold" color={active ? 'green.700' : 'strongText'}>
                    {steps.profiles[row.key]}
                  </Text>
                  {active && <StatusTag size="sm" label={text.selected} color="green.600" />}
                  <Text fontSize="sm" color="fg.muted">
                    · {text.flowCaption[row.key]}
                  </Text>
                  {/* 02/12 (fusão com Autorizadores): quem dá a Ciência, no Completo — em hint (alta fidelidade). */}
                  {row.key === 'completo' && <HintIcon label={text.scienceNote} />}
                </Flex>
                <Box minW={0}>
                  <StepTrack items={row.items} ariaLabel={`${text.flowTitle}: ${steps.profiles[row.key]}`} />
                </Box>
              </Flex>
            );
          })}
        </Flex>
        <Text fontSize="sm" fontWeight="semibold" mt={5} mb={2}>
          {text.exceptionsTitle}
        </Text>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={2}>
          {exceptions.map((item) => (
            <Flex key={item.icon} align="flex-start" gap={2} fontSize="sm" color="strongText">
              <Box color="fg.muted" pt="2px">
                <Icon name={item.icon} size="xs" />
              </Box>
              <Text>{item.text}</Text>
            </Flex>
          ))}
        </SimpleGrid>
      </Section>

      <Section title={text.profileTitle} hint={text.profileHint}>
        <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
          {PROFILES.map((key) => {
            const active = key === profile;
            return (
              <Box
                key={key}
                as="button"
                {...({ type: 'button' } as Record<string, string>)}
                onClick={() => setProfile(key)}
                textAlign="left"
                px={4}
                py={4}
                borderWidth={active ? '2px' : '1px'}
                borderColor={active ? 'green.600' : 'semanticNeutral.200'}
                borderRadius="xl"
                bg={active ? 'secondary' : 'cardBG'}
                _hover={{ borderColor: active ? 'green.600' : 'semanticNeutral.300' }}
                aria-pressed={active}
              >
                <Flex align="center" justify="space-between" mb={2}>
                  <Text fontWeight="semibold" fontSize="xl" color={active ? 'green.700' : 'strongText'}>
                    {steps.profiles[key]}
                  </Text>
                  {active && <StatusTag size="sm" label={text.selected} color="green.600" />}
                </Flex>
                <Text fontSize="sm" color="fg.muted">
                  {text.profiles[key]}
                </Text>
              </Box>
            );
          })}
        </SimpleGrid>
        {/* Reunião de 01/12: ao trocar o perfil, o que está pendente segue no fluxo novo. */}
        {profile !== saved.profile && (
          <Flex align="flex-start" gap={2} mt={4} px={4} py={3} borderRadius="lg" bg="feedBack.warn" color="feedBack.warnMain">
            <Box pt="2px">
              <Icon name="info" size="sm" />
            </Box>
            <Text fontSize="sm" fontWeight="medium">
              {text.profileChanged.replace('{profile}', steps.profiles[profile])}
            </Text>
          </Flex>
        )}
      </Section>

      <Section title={text.approvalTitle} hint={text.autoApproveHint}>
        {/* 26/11: Valor + Prazo + Contagem (`autoApprovalWindow.ts`). */}
        <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} maxW="960px">
          <MaskedInput
            kind="currency"
            name="auto_approve_value"
            label={text.autoValue}
            value={auto.value}
            onValueChange={(value) => setAuto((current) => ({ ...current, value }))}
            min={0}
          />
          <Select
            name="auto_approve_period"
            label={text.autoPeriod}
            options={periodOptions}
            value={periodOptions.find((o) => o.value === auto.period) ?? null}
            onChange={(option) =>
              setAuto((current) => ({ ...current, period: (option?.value as ApprovalPeriod) ?? current.period }))
            }
            noClearable
          />
          <Select
            name="auto_approve_counting"
            label={text.autoCounting}
            options={countingOptions}
            value={countingOptions.find((o) => o.value === auto.counting) ?? null}
            onChange={(option) =>
              setAuto((current) => ({ ...current, counting: (option?.value as ApprovalCounting) ?? current.counting }))
            }
            noClearable
          />
        </SimpleGrid>
        <Text fontSize="sm" color="fg.muted" mt={2}>
          {text.autoWindowExample
            .replace('{start}', formatDate(approvalWindowStart(today, auto.period, auto.counting)))
            .replace('{today}', formatDate(today))}
        </Text>
      </Section>

      <Section title={text.whoTitle} hint={text.whoHint}>
        {levelRows.length ? (
          <SimpleTable columns={levelColumns} rows={levelRows} ariaLabel={text.whoTitle} />
        ) : (
          <RequestTabEmpty>{text.noRules}</RequestTabEmpty>
        )}
        <Flex mt={3} gap={2} wrap="wrap">
          <Button
            title={text.openApprovalTiers}
            variant="outline"
            size="sm"
            type="button"
            onClick={() => navigate(APPROVAL_TIERS_PATH)}
          />
          <Button
            title={text.openApprovers}
            variant="outline"
            size="sm"
            type="button"
            onClick={() => navigate(APPROVERS_PATH)}
          />
        </Flex>
      </Section>

      {/* Onda F10 da fila fiscal (03/12/2026; ESP-24, aceite 2): simulador com as regras em vigor na data. */}
      {FISCAL_PROTOTYPE && (
        <Section
          title={languageGB.governance.purchase.simulator.title}
          hint={`${languageGB.governance.purchase.simulator.hint} ${languageGB.governance.purchase.simulator.scienceHint}`}
        >
          <ApprovalSimulatorSection />
        </Section>
      )}
    </FormContainer>
  );
}
