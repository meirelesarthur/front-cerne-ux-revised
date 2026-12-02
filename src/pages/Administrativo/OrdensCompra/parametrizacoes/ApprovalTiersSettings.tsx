// src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalTiersSettings.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 6) — "Alçadas de
// aprovação" (menu Suprimentos › Parametrizações): por TIPO de operação (os
// tipos de entrada que geram financeiro, do cadastro de Tipos de operação), as
// faixas de valor, os APROVADORES de cada faixa e QUANTOS precisam aprovar.
// Acima da aprovação automática, a Cotação espera os aprovadores da alçada do
// tipo da sua Operação e da faixa do valor.
// Fusão com Autorizadores (02/12/2026): os aprovadores vêm do cadastro de
// Aprovadores (`ApproversList.tsx`; só os ativos entram para escolha — um
// inativo que já estava na faixa aparece marcado "(inativo)" para poder ser
// tirado) e só valem nas fazendas que controlam. ~~Autorizadores
// (`cad-pes-aut`) e "2 = dupla ciência"~~. Detalhe em
// `docs/ux/funcionalidades/aprovadores-e-alcadas-fusao.md`.
// Grava nos dados de demonstração (`/prototype/purchase-parameters/approval-rules`).
// Rota `/administrativo/ordens-de-compra/parametros/alcadas`.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import { Icon } from '@/components/ui/Icon';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { listOperationTypeOptions, operationTypeQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import {
  addBand,
  type ApprovalRule,
  type ApprovalTier,
  bandRange,
  type MissingSupervisor,
  removeBand,
  setBandLimit,
  tiersMissingSupervisor,
  validateApprovalRules,
} from './purchaseParameters';
import {
  approverPath,
  APPROVERS_PATH,
  bandLabel,
  fetchApprovalRules,
  fetchApprovers,
  purchaseParametersQueryKey,
  saveApprovalRules,
} from './purchaseParametersService';

const NEW_TIER: ApprovalTier = { up_to: null, approver_uuids: [], required: 1 };

export default function ApprovalTiersSettings() {
  const { languageGB } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const shared = proto.parameters;
  const text = shared.approvalTiers;

  const { data: saved, isLoading } = useQuery({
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
  const [rules, setRules] = useState<ApprovalRule[]>([]);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (saved) setRules(saved);
  }, [saved]);

  if (isLoading || !saved) {
    return (
      <Flex justify="center" py={16}>
        <Spinner />
      </Flex>
    );
  }

  // Tipos que pedem alçada: os de ENTRADA que geram financeiro (bonificação não passa por aprovação).
  const entryTypes = types.filter((t) => t.direction === 'entrada' && t.generates_financial);
  // 02/12: só os aprovadores ativos entram para escolha; o inativo que já está na faixa aparece
  // marcado, para dar para tirar (ele não aprova enquanto estiver inativo).
  const approverOptionsFor = (selected: string[]) =>
    approvers
      .filter((a) => a.active || selected.includes(a.user_uuid))
      .map((a) => ({
        value: a.user_uuid,
        label: a.active ? a.name : text.inactiveApprover.replace('{name}', a.name),
      }));
  const money = (value: number) => formatCurrencyBRL(value);
  const templates = { ...shared, any: shared.anyValue };

  const error = validateApprovalRules(rules);
  const errorText = error
    ? (text.errors[error.code] ?? '').replace('{n}', String(error.rule + 1)).replace('{t}', String(error.tier + 1))
    : '';
  // 02/12 (regra vigente): na dupla aprovação, todo aprovador da faixa precisa de encarregado vinculado.
  const nameOf = (uuid: string) => approvers.find((a) => a.user_uuid === uuid)?.name ?? uuid;
  const missing = error ? [] : tiersMissingSupervisor(rules, approvers);
  const missingText = (item: MissingSupervisor) =>
    (item.required > 2 ? text.errors.supervisorChain : text.errors.supervisor)
      .replace('{name}', nameOf(item.user_uuid))
      .replace('{n}', String(item.rule + 1))
      .replace('{t}', String(item.tier + 1))
      .replace('{levels}', String(item.required - 1))
      .replace('{required}', String(item.required));

  const setRule = (index: number, change: (rule: ApprovalRule) => ApprovalRule) =>
    setRules((current) => current.map((rule, i) => (i === index ? change(rule) : rule)));
  const setTier = (ruleIndex: number, tierIndex: number, change: Partial<ApprovalTier>) =>
    setRule(ruleIndex, (rule) => ({
      ...rule,
      tiers: rule.tiers.map((tier, i) => (i === tierIndex ? { ...tier, ...change } : tier)),
    }));

  function addRule() {
    const used = new Set(rules.map((r) => r.operation_type_uuid));
    const free = entryTypes.find((t) => !used.has(t.uuid));
    setRules((current) => [...current, { operation_type_uuid: free?.uuid ?? '', tiers: [NEW_TIER] }]);
  }

  async function save() {
    setTried(true);
    if (error || missing.length) return;
    setBusy(true);
    try {
      await saveApprovalRules(rules);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseParametersQueryKey.approvalRules }),
        queryClient.invalidateQueries({ queryKey: ['prototype-quotations'] }),
      ]);
      toaster.success({ title: shared.saved });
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
      footer={
        <Flex gap={3} align="center" w="full" justify="flex-end" wrap="wrap">
          {tried && error && (
            <Text fontSize="sm" color="fg.error" mr="auto">
              {errorText}
            </Text>
          )}
          {tried && !error && missing.length > 0 && (
            <Text fontSize="sm" color="fg.error" mr="auto">
              {missingText(missing[0])}
            </Text>
          )}
          <Button title={shared.cancel} variant="secondary" type="button" onClick={() => navigate(-1)} />
          <Button title={shared.save} type="button" onClick={save} loading={busy} disabled={busy} />
        </Flex>
      }
    >
      <Flex align="center" gap={2} mb={6} px={4} py={3} borderRadius="lg" bg="secondary" color="green.700">
        <Icon name="info" size="sm" />
        <Text fontSize="sm" fontWeight="medium">
          {proto.settings.prototypeNote}
        </Text>
      </Flex>

      <RequestTabHeader title={text.rulesTitle} />
      <Text fontSize="sm" color="fg.muted" mt={-2} mb={4}>
        {text.rulesHint}
      </Text>

      <Flex direction="column" gap={5} maxW="1040px">
        {rules.length === 0 && <RequestTabEmpty>{text.empty}</RequestTabEmpty>}
        {rules.map((rule, ruleIndex) => {
          const typeOptions = entryTypes
            .filter((t) => t.uuid === rule.operation_type_uuid || !rules.some((r) => r.operation_type_uuid === t.uuid))
            .map((t) => ({ value: t.uuid, label: t.name }));
          return (
            <Box
              key={`${rule.operation_type_uuid}-${ruleIndex}`}
              borderWidth="1px"
              borderColor="semanticNeutral.200"
              borderRadius="xl"
              px={4}
              py={4}
            >
              <Flex align="flex-end" gap={3} mb={4} wrap="wrap">
                <Box flex="1" minW="260px" maxW="420px">
                  <Select
                    name={`rule_type_${ruleIndex}`}
                    label={text.operationType}
                    placeholder={text.operationTypePlaceholder}
                    options={typeOptions}
                    value={typeOptions.find((o) => o.value === rule.operation_type_uuid) ?? null}
                    onChange={(option) => setRule(ruleIndex, (r) => ({ ...r, operation_type_uuid: option?.value ?? '' }))}
                    noClearable
                  />
                </Box>
                <Button
                  title={text.removeRule}
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setRules((current) => current.filter((_r, i) => i !== ruleIndex))}
                />
              </Flex>
              <RepeaterList
                count={rule.tiers.length}
                rowKey={(index) => String(index)}
                onAdd={() => setRule(ruleIndex, (r) => ({ ...r, tiers: addBand(r.tiers, NEW_TIER) }))}
                onRemove={(index) => setRule(ruleIndex, (r) => ({ ...r, tiers: removeBand(r.tiers, index) }))}
                addLabel={shared.addBand}
                removeLabel={shared.removeBand}
                align="start"
                renderRow={(tierIndex) => {
                  const tier = rule.tiers[tierIndex];
                  const last = tierIndex === rule.tiers.length - 1;
                  const approverOptions = approverOptionsFor(tier.approver_uuids);
                  return (
                    <Box borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" px={4} py={3}>
                      <Text fontWeight="semibold" mb={3}>
                        {text.level.replace('{n}', String(tierIndex + 1))} ·{' '}
                        {bandLabel(bandRange(rule.tiers, tierIndex), templates, money)}
                      </Text>
                      <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
                        {last ? (
                          <Box>
                            <Text fontSize="sm" fontWeight="medium" mb={2}>
                              {shared.limitLabel}
                            </Text>
                            <Text fontSize="sm" color="fg.muted">
                              {shared.lastBandHint}
                            </Text>
                          </Box>
                        ) : (
                          <MaskedInput
                            kind="currency"
                            name={`tier_limit_${ruleIndex}_${tierIndex}`}
                            label={shared.limitLabel}
                            value={tier.up_to}
                            onValueChange={(value) =>
                              setRule(ruleIndex, (r) => ({ ...r, tiers: setBandLimit(r.tiers, tierIndex, value) }))
                            }
                            min={0}
                          />
                        )}
                        <Select
                          name={`tier_approvers_${ruleIndex}_${tierIndex}`}
                          label={text.approvers}
                          placeholder={text.approversPlaceholder}
                          options={approverOptions}
                          multiple
                          value={approverOptions.filter((o) => tier.approver_uuids.includes(o.value))}
                          onChange={(options: { value: string }[] | null) =>
                            setTier(ruleIndex, tierIndex, { approver_uuids: (options ?? []).map((o) => o.value) })
                          }
                        />
                        <MaskedInput
                          kind="integer"
                          name={`tier_required_${ruleIndex}_${tierIndex}`}
                          label={text.required}
                          helperText={text.requiredHint}
                          value={tier.required}
                          onValueChange={(value) => setTier(ruleIndex, tierIndex, { required: value })}
                          min={1}
                        />
                      </SimpleGrid>
                    </Box>
                  );
                }}
              />
            </Box>
          );
        })}
        <Flex>
          <Button
            title={text.addRule}
            variant="outline"
            type="button"
            onClick={addRule}
            disabled={entryTypes.length > 0 && rules.length >= entryTypes.length}
          />
        </Flex>
      </Flex>

      {/* 02/12 (regra vigente): dupla aprovação sem encarregado vinculado — bloqueia o salvar; uma linha por
          pessoa, com o link para a ficha dela em Aprovadores. */}
      {tried && !error && missing.length > 0 && (
        <Flex direction="column" gap={2} mt={6} maxW="1040px" px={4} py={3} borderRadius="lg" bg="feedBack.warn" color="feedBack.warnMain">
          {missing.map((item) => (
            <Flex key={`${item.rule}-${item.tier}-${item.user_uuid}`} align="center" gap={3} wrap="wrap">
              <Text fontSize="sm" fontWeight="medium" flex="1" minW="240px">
                {missingText(item)}
              </Text>
              <Button
                title={text.openApproverFile.replace('{name}', nameOf(item.user_uuid))}
                variant="outline"
                size="sm"
                type="button"
                onClick={() => navigate(approverPath(item.user_uuid))}
              />
            </Flex>
          ))}
        </Flex>
      )}

      {/* 02/12: os aprovadores vêm da tela Aprovadores (pessoa, fazendas, encarregado de); a alçada mora aqui. */}
      <Box mt={8} maxW="1040px">
        <RequestTabHeader title={text.authorizersTitle} />
        <Text fontSize="sm" color="fg.muted" mt={-2} mb={3}>
          {text.authorizersText}
        </Text>
        <Button
          title={text.openAuthorizers}
          variant="outline"
          size="sm"
          type="button"
          onClick={() => navigate(APPROVERS_PATH)}
        />
      </Box>
    </FormContainer>
  );
}
