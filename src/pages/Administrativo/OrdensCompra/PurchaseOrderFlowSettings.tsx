// src/pages/Administrativo/OrdensCompra/PurchaseOrderFlowSettings.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO — "Fluxo de compra" (menu Suprimentos › Parametrizações). Desde a
// Onda 6 (reunião de 01/12/2026, 02/12/2026) só cuida de:
//   1. diagrama do fluxo: uma linha de etapas por perfil (`StepTrack`) e as
//      exceções que valem em qualquer perfil;
//   2. perfil do fluxo (Simples, Padrão, Completo) — ao trocar, o aviso "o que
//      está pendente segue no fluxo novo". Desde 08/12/2026 (decisão do dono) o
//      próprio diagrama é a escolha (`RadioCardGroup`: borda verde, "Em uso" no
//      gravado, "Selecionado" no escolhido não salvo) e as áreas ficam em caixa
//      cinza (`SettingsPanel`); ~~seção separada "Perfil do fluxo"~~;
//   3. aprovação automática por valor, prazo e contagem (`autoApprovalWindow.ts`)
//      e o resumo "Quem aprova", LIDO das Alçadas de aprovação cadastradas
//      (nível por nível), com o link para a tela delas.
// Fusão com Autorizadores (02/12/2026): o perfil Completo diz que a ciência é
// do encarregado do solicitante, depois da cotação (vínculo "É encarregado de"
// do cadastro de Aprovadores), com o link para os Aprovadores.
// ~~Cotação por faixa de valor e a tabela fixa de alçada~~ — saíram para as telas
// "Faixas de cotação" e "Alçadas de aprovação" (Onda 6).
// Onda F10 da fila fiscal (03/12/2026; só com `FISCAL_PROTOTYPE`): "Simular aprovação" (ESP-24, aceite 2).
// Desde 07/12/2026 (decisão do dono) é um botão na barra de ações do topo, que abre o simulador num painel lateral
// (`parametrizacoes/ApprovalSimulatorButton.tsx`); ~~seção embutida depois de "Quem aprova"~~.
// 29/12/2026 (front oficial): chave liga/desliga da aprovação automática (desligar guarda os valores), confirmação da
// troca de perfil, aviso de saída sem salvar, tipos de compra sem alçada e, no Simples, as regras guardadas recolhidas.
// Só aparece com `PURCHASE_ORDER_PROTOTYPE`. "Salvar" grava nos dados de
// demonstração (`/prototype/purchase-parameters/flow`). Rota
// `/administrativo/ordens-de-compra/parametros`.
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';

import { Button } from '@/components/Button';
import { ConfirmLeaveDialog } from '@/components/ConfirmLeaveDialog';
import { CustomDialog } from '@/components/CustomDialog';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { HintIcon } from '@/components/ui/HintIcon';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { Icon } from '@/components/ui/Icon';
import { RadioCardGroup } from '@/components/ui/RadioCardGroup';
import { SettingsPanel, SettingsPanelCard } from '@/components/ui/SettingsPanel';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { StepTrack } from '@/components/ui/StepTrack';
import { toaster } from '@/components/ui/toaster';

import { queryKey } from '@/constants/query-key';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import type { IconName } from '@/design/icons';

import { isPurchaseOperationType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { listOperationTypeOptions, operationTypeQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import {
  APPROVAL_COUNTINGS,
  APPROVAL_PERIODS,
  type ApprovalCounting,
  type ApprovalPeriod,
  approvalWindowStart,
  autoApprovalLimit,
  type AutoApprovalRule,
} from '../Solicitacao/prototype/autoApprovalWindow';
import {
  type PurchaseOrderFlowProfile,
  profilePath,
} from '../Solicitacao/prototype/purchaseOrderSteps';
import { RequestTabEmpty, RequestTabHeader } from '../Solicitacao/RequestTabParts';

import { ApprovalSimulatorButton } from './parametrizacoes/ApprovalSimulatorButton';
import { bandRange, typesWithoutRule } from './parametrizacoes/purchaseParameters';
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
import { TypesWithoutRuleNotice } from './parametrizacoes/TypesWithoutRuleNotice';

const PROFILES: PurchaseOrderFlowProfile[] = ['simples', 'padrao', 'completo'];
const DEFAULT_AUTO: AutoApprovalRule = { enabled: true, value: 10000, period: 'mensal', counting: 'fechado' };

const sameAuto = (a: AutoApprovalRule, b: AutoApprovalRule) =>
  (a.enabled !== false) === (b.enabled !== false) &&
  (a.value ?? 0) === (b.value ?? 0) &&
  a.period === b.period &&
  a.counting === b.counting;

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
  const [auto, setAuto] = useState<AutoApprovalRule>(DEFAULT_AUTO);
  const [busy, setBusy] = useState(false);
  // 29/12/2026 (front oficial): trocar o perfil pede confirmação; salvar só a automática, não.
  const [confirmingProfile, setConfirmingProfile] = useState(false);
  /** Perfil Simples: as regras de aprovação guardadas ficam recolhidas. */
  const [showSavedRules, setShowSavedRules] = useState(false);
  const { can } = usePermissions();
  // Mesma permissão das Faixas e das Alçadas (sem a flag fiscal, como antes).
  const canEdit = !FISCAL_PROTOTYPE || can('tenant-parameters_edit');

  const discard = () => {
    if (!saved) return;
    setProfile(saved.profile);
    setAuto(saved.auto_approval);
  };
  useEffect(discard, [saved]);

  const dirty = !!saved && (profile !== saved.profile || !sameAuto(auto, saved.auto_approval));
  // Fechar a aba e os botões que levam a outra tela pedem confirmação com alteração não salva.
  const leaveGuard = useUnsavedChangesGuard(dirty);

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

  // 22/12/2026 (varredura de interface): o que vale "em qualquer perfil" (recusa, recebimento parcial, cancelamento)
  // saiu do corpo da tela e fica na dica do título do fluxo (alta fidelidade). ~~Reabertura~~: saiu em 29/12/2026.
  const exceptionsHint = [text.exceptions.rejected, text.exceptions.partial, text.exceptions.cancel].join(' ');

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

  // ---- Aprovação automática (29/12/2026, front oficial): ligar exige valor; desligar guarda valor, prazo e contagem.
  const autoEnabled = auto.enabled !== false;
  const hasValue = (auto.value ?? 0) > 0;
  const missingValue = autoEnabled && !hasValue;
  const simple = profile === 'simples';
  // No Simples a compra não passa por aprovação: as regras ficam guardadas, bloqueadas.
  const approvalLocked = !canEdit || simple;
  /** "aprovação automática ligada até R$ X (mensal)" ou "desligada". */
  const autoSummary = (rule: AutoApprovalRule) => {
    const limit = autoApprovalLimit(rule);
    return limit === null
      ? text.simpleSavedAutoOff
      : text.simpleSavedAutoOn
          .replace('{value}', money(limit))
          .replace('{period}', text.autoPeriods[rule.period].toLowerCase());
  };
  const rulesSummary =
    rules.length === 0
      ? text.simpleSavedRulesNone
      : rules.length === 1
        ? text.simpleSavedRulesOne
        : text.simpleSavedRulesMany.replace('{count}', String(rules.length));
  const uncovered = simple ? [] : typesWithoutRule(types.filter((t) => isPurchaseOperationType(t)), rules);

  // O simulador usa o que está gravado: com alteração não salva, avisa qual configuração vale.
  const unsavedNotice = dirty
    ? languageGB.governance.purchase.simulator.unsavedText
        .replace('{profile}', steps.profiles[saved.profile])
        .replace('{auto}', autoSummary(saved.auto_approval))
    : undefined;

  const requestSave = () => (saved && profile !== saved.profile ? setConfirmingProfile(true) : save());

  async function save() {
    setConfirmingProfile(false);
    setBusy(true);
    try {
      const result = await saveFlowParameters({ profile, auto_approval: auto });
      const moved = result.pending_moved ?? 0;
      const movedText =
        moved === 0
          ? ''
          : (moved === 1 ? text.pendingMovedOne : text.pendingMovedMany)
              .replace('{count}', String(moved))
              .replace('{profile}', steps.profiles[result.profile]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseParametersQueryKey.flow }),
        // O perfil novo vale para o que está pendente: a lista e o detalhe das Cotações recarregam.
        queryClient.invalidateQueries({ queryKey: ['prototype-quotations'] }),
        // O perfil muda as ações das Solicitações ("Aceitar e cotar" ou "Aceitar e gerar ordens").
        ...Object.values(queryKey.requestPurchases).map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      ]);
      toaster.success({ title: text.toastTitle, description: movedText || text.toastDescription });
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.pageTitle });
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormContainer
      title={text.pageTitle}
      subtitle={text.pageSubtitle}
      // Onda F1 da fila fiscal (02/12/2026): glossário "O que significa?" (ESP-07, aceite 4).
      headerActions={
        FISCAL_PROTOTYPE ? (
          <Flex align="center" gap={2}>
            {!canEdit && <HintIcon label={languageGB.governance.purchase.effective.readOnly} size={14} />}
            <ApprovalSimulatorButton unsavedNotice={unsavedNotice} />
            <GlossaryLink />
          </Flex>
        ) : undefined
      }
      footer={
        canEdit ? (
          <>
            {/* 29/12/2026 (front oficial): "Cancelar" descarta as alterações e fica na tela. */}
            <Button
              title={languageGB.defaltStrings.cancel}
              variant="secondary"
              type="button"
              onClick={discard}
              disabled={!dirty || busy}
            />
            <Button
              title={text.save}
              type="button"
              onClick={requestSave}
              loading={busy}
              disabled={busy || !dirty || missingValue}
            />
          </>
        ) : undefined
      }
    >
      {/* 08/12/2026 (decisão do dono): o próprio fluxo é clicável — os cartões com a linha de etapas são a escolha
          do perfil (~~seção separada "Perfil do fluxo"~~). Caixa cinza (`SettingsPanel`) com os cartões brancos. */}
      <SettingsPanel title={text.flowTitle} subtitle={text.flowSubtitle} hint={`${text.flowHint} ${text.profileHint} ${text.exceptionsTitle}: ${exceptionsHint}`}>
        <RadioCardGroup
          ariaLabel={text.flowTitle}
          value={profile}
          onChange={(next) => canEdit && setProfile(next)}
          options={flow.map((row) => {
            const isSaved = row.key === saved.profile;
            const isPending = row.key === profile && !isSaved;
            return {
              key: row.key,
              title: steps.profiles[row.key],
              caption: text.flowCaption[row.key],
              // Descrição longa do perfil em hint (alta fidelidade); no Completo, também quem dá a Ciência (02/12).
              hint: row.key === 'completo' ? `${text.profiles[row.key]} ${text.scienceNote}` : text.profiles[row.key],
              // "Em uso" = gravado; "Selecionado" = escolhido e ainda não salvo (vale no Salvar do rodapé).
              badge: isSaved ? (
                <StatusTag size="sm" label={text.selected} color={row.key === profile ? 'green.600' : 'secondaryMain'} />
              ) : isPending ? (
                <StatusTag size="sm" label={text.pendingSelection} color="green.600" />
              ) : undefined,
              children: <StepTrack items={row.items} ariaLabel={`${steps.profiles[row.key]}: ${text.flowCaption[row.key]}`} />,
            };
          })}
        />
        {/* Reunião de 01/12: ao trocar o perfil, o que está pendente segue no fluxo novo. */}
        {profile !== saved.profile && (
          <Flex align="flex-start" gap={2} mt={3} px={4} py={3} borderRadius="lg" bg="feedBack.warn" color="feedBack.warnMain">
            <Box pt="2px">
              <Icon name="info" size="sm" />
            </Box>
            <Text fontSize="sm" fontWeight="medium">
              {text.profileChanged.replace('{profile}', steps.profiles[profile])}
            </Text>
          </Flex>
        )}
      </SettingsPanel>

      {/* 29/12/2026 (front oficial): no Simples não há aprovação; as regras guardadas ficam recolhidas e bloqueadas. */}
      {simple && (
        <BlockNotice
          mt={6}
          tone="info"
          title={text.simpleNoApprovalTitle}
          reason={text.simpleNoApprovalText}
          nextStep={text.simpleSavedSummary.replace('{auto}', autoSummary(auto)).replace('{rules}', rulesSummary)}
          action={{
            label: showSavedRules ? text.simpleHideSaved : text.simpleShowSaved,
            onClick: () => setShowSavedRules((open) => !open),
          }}
        />
      )}

      {(!simple || showSavedRules) && (
        <>
          {/* 08/12/2026: a aprovação automática em caixa cinza própria, com os campos num cartão branco. */}
          <Box mt={6} mb={8}>
            <SettingsPanel title={text.approvalTitle}>
              <SettingsPanelCard>
                <ToggleRow
                  label={text.autoSwitch}
                  hint={text.autoApproveHint}
                  checked={autoEnabled}
                  disabled={approvalLocked}
                  onChange={(enabled) => setAuto((current) => ({ ...current, enabled }))}
                />
                {autoEnabled ? (
                  <>
                    {/* 26/11: Valor + Prazo + Contagem (`autoApprovalWindow.ts`). */}
                    <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} mt={4}>
                      <MaskedInput
                        kind="currency"
                        name="auto_approve_value"
                        label={text.autoValue}
                        value={auto.value}
                        onValueChange={(value) => setAuto((current) => ({ ...current, value }))}
                        min={0}
                        disabled={approvalLocked}
                        error={missingValue ? text.autoValueRequired : undefined}
                      />
                      <Select
                        name="auto_approve_period"
                        label={text.autoPeriod}
                        options={periodOptions}
                        value={periodOptions.find((o) => o.value === auto.period) ?? null}
                        onChange={(option) =>
                          setAuto((current) => ({
                            ...current,
                            period: (option?.value as ApprovalPeriod) ?? current.period,
                          }))
                        }
                        isDisabled={approvalLocked}
                        noClearable
                      />
                      <Select
                        name="auto_approve_counting"
                        label={text.autoCounting}
                        options={countingOptions}
                        value={countingOptions.find((o) => o.value === auto.counting) ?? null}
                        onChange={(option) =>
                          setAuto((current) => ({
                            ...current,
                            counting: (option?.value as ApprovalCounting) ?? current.counting,
                          }))
                        }
                        isDisabled={approvalLocked}
                        noClearable
                      />
                    </SimpleGrid>
                    {hasValue && (
                      <Text fontSize="sm" color="fg.muted" mt={3} aria-live="polite">
                        {text.autoWindowExample
                          .replace('{start}', formatDate(approvalWindowStart(today, auto.period, auto.counting)))
                          .replace('{today}', formatDate(today))}
                      </Text>
                    )}
                  </>
                ) : (
                  <Box mt={3}>
                    <Text fontSize="sm" color="fg.muted">
                      {text.autoOffLabel}{' '}
                      <Text as="span" fontSize="inherit" fontWeight="semibold" color="feedBack.warnMain">
                        {text.autoOff}
                      </Text>
                    </Text>
                    {hasValue && (
                      <Text fontSize="sm" color="fg.muted" mt={1}>
                        {text.autoSavedValue
                          .replace('{value}', money(auto.value ?? 0))
                          .replace('{period}', text.autoPeriods[auto.period].toLowerCase())}
                      </Text>
                    )}
                  </Box>
                )}
              </SettingsPanelCard>
            </SettingsPanel>
          </Box>

          <Section title={text.whoTitle} hint={text.whoHint}>
            {uncovered.length > 0 && (
              <Box mb={4}>
                <TypesWithoutRuleNotice types={uncovered} />
              </Box>
            )}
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
                onClick={() => leaveGuard.guardedNavigate(APPROVAL_TIERS_PATH)}
              />
              <Button
                title={text.openApprovers}
                variant="outline"
                size="sm"
                type="button"
                onClick={() => leaveGuard.guardedNavigate(APPROVERS_PATH)}
              />
            </Flex>
          </Section>
        </>
      )}

      {/* 29/12/2026 (front oficial): confirmação só da TROCA de perfil. */}
      <CustomDialog
        isOpen={confirmingProfile}
        onClose={() => setConfirmingProfile(false)}
        title={text.profileConfirm.title}
        size="md"
        footer={
          <>
            <Button
              title={text.profileConfirm.keep}
              variant="secondary"
              type="button"
              onClick={() => setConfirmingProfile(false)}
            />
            <Button title={text.profileConfirm.confirm} type="button" autoFocus onClick={save} />
          </>
        }
      >
        <Text fontSize="md" color="fg.muted">
          {text.profileConfirm.description
            .replaceAll('{from}', steps.profiles[saved.profile])
            .replaceAll('{to}', steps.profiles[profile])}
        </Text>
      </CustomDialog>
      <ConfirmLeaveDialog
        isOpen={leaveGuard.isConfirmOpen}
        onStay={leaveGuard.cancelNavigation}
        onLeave={leaveGuard.confirmNavigation}
        title={text.leave.title}
        description={text.leave.description}
        stayLabel={text.leave.stay}
        leaveLabel={text.leave.leave}
      />
    </FormContainer>
  );
}
