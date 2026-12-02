// src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalTiersSettings.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 6) — "Alçadas de
// aprovação" (menu Suprimentos › Parametrizações): por TIPO de operação (os
// tipos de entrada que geram financeiro, do cadastro de Tipos de operação), as
// faixas de valor, os APROVADORES de cada faixa e QUANTOS precisam aprovar
// (2 = dupla ciência). Acima da aprovação automática, a Cotação espera os
// aprovadores da alçada do tipo da sua Operação e da faixa do valor.
// Os aprovadores são as pessoas do cadastro de Autorizadores (`cad-pes-aut`);
// no protótipo, os autorizadores de demonstração. Como a junção fica no
// produto: `docs/ux/funcionalidades/parametrizacoes-de-compra.md`.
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

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { listOperationTypeOptions, operationTypeQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import {
  addBand,
  type ApprovalRule,
  type ApprovalTier,
  bandRange,
  removeBand,
  setBandLimit,
  validateApprovalRules,
} from './purchaseParameters';
import {
  bandLabel,
  fetchApprovalRules,
  fetchApprovers,
  purchaseParametersQueryKey,
  saveApprovalRules,
} from './purchaseParametersService';

/** Tela de Autorizadores (Cadastros › Pessoas), de onde vêm os aprovadores. */
const AUTHORIZERS_PATH = '/cadastros-base/autorizadores';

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
  const approverOptions = approvers.map((a) => ({ value: a.uuid, label: `${a.name} — ${a.role}` }));
  const money = (value: number) => formatCurrencyBRL(value);
  const templates = { ...shared, any: shared.anyValue };

  const error = validateApprovalRules(rules);
  const errorText = error
    ? (text.errors[error.code] ?? '').replace('{n}', String(error.rule + 1)).replace('{t}', String(error.tier + 1))
    : '';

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
    if (error) return;
    setBusy(true);
    try {
      await saveApprovalRules(rules);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseParametersQueryKey.approvalRules }),
        queryClient.invalidateQueries({ queryKey: ['prototype-quotations'] }),
      ]);
      toaster.success({ title: shared.saved });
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

      {/* Junção com "Autorizadores" (cad-pes-aut): de lá vêm as pessoas; a alçada mora aqui. */}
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
          onClick={() => navigate(AUTHORIZERS_PATH)}
        />
      </Box>
    </FormContainer>
  );
}
