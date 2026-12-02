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
// Níveis como cadastro + tabela (pedido do dono de 02/12/2026): dentro de cada
// alçada, a linha de cadastro acima da tabela dos níveis (`ApprovalRuleLevels`);
// os avisos de encarregado aparecem na linha do nível. ~~Um cartão por nível
// com os campos editáveis em linha e o quadro de avisos embaixo da tela~~.
// Grava nos dados de demonstração (`/prototype/purchase-parameters/approval-rules`).
// Rota `/administrativo/ordens-de-compra/parametros/alcadas`.
// -----------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import { Icon } from '@/components/ui/Icon';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { isPurchaseType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { listOperationTypeOptions, operationTypeQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import { ApprovalRuleLevels, type LevelEntry, NEW_LEVEL_ENTRY } from './ApprovalRuleLevels';
import {
  type ApprovalRule,
  type MissingSupervisor,
  normalizeBands,
  tiersMissingSupervisor,
  validateApprovalRules,
} from './purchaseParameters';
import {
  APPROVERS_PATH,
  fetchApprovalRules,
  fetchApprovers,
  purchaseParametersQueryKey,
  saveApprovalRules,
} from './purchaseParametersService';

/** Alçada na tela, com uma chave estável (a linha de cadastro de cada uma não se perde ao trocar o tipo). */
interface RuleRow {
  key: string;
  rule: ApprovalRule;
}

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
  const nextKey = useRef(0);
  const [rows, setRows] = useState<RuleRow[]>([]);
  const [entries, setEntries] = useState<Record<string, LevelEntry>>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!saved) return;
    setRows(saved.map((rule) => ({ key: `r${nextKey.current++}`, rule })));
    setEntries({});
  }, [saved]);

  if (isLoading || !saved) {
    return (
      <Flex justify="center" py={16}>
        <Spinner />
      </Flex>
    );
  }

  const rules = rows.map((row) => row.rule);
  // Tipos que pedem alçada: os de COMPRA (entrada com "Uso da compra") que geram financeiro — bonificação não
  // passa por aprovação; devolução de venda, transferência e simples remessa não são compra (02/12/2026).
  const entryTypes = types.filter((t) => isPurchaseType(t) && t.generates_financial);

  // Alçada com um nível em edição: o salvar da tela espera o "Salvar nível" ou o "Cancelar".
  const editingRule = rows.findIndex((row) => (entries[row.key]?.editing ?? null) !== null);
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
  const footerError =
    editingRule >= 0
      ? text.errors.editing.replace('{n}', String(editingRule + 1))
      : error
        ? errorText
        : missing.length
          ? missingText(missing[0])
          : '';

  const setRule = (index: number, change: (rule: ApprovalRule) => ApprovalRule) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, rule: change(row.rule) } : row)));
  const setEntry = (key: string, entry: LevelEntry) => setEntries((current) => ({ ...current, [key]: entry }));

  function addRule() {
    const used = new Set(rules.map((r) => r.operation_type_uuid));
    const free = entryTypes.find((t) => !used.has(t.uuid));
    const key = `r${nextKey.current++}`;
    setRows((current) => [...current, { key, rule: { operation_type_uuid: free?.uuid ?? '', tiers: [] } }]);
  }

  function removeRule(index: number) {
    const key = rows[index]?.key;
    setRows((current) => current.filter((_row, i) => i !== index));
    if (key) setEntries(({ [key]: _removed, ...rest }) => rest);
  }

  async function save() {
    setTried(true);
    if (footerError) return;
    setBusy(true);
    try {
      // O nível de cima vai aberto, como o servidor grava (o "até" dele só vale com um nível sem limite).
      await saveApprovalRules(rules.map((rule) => ({ ...rule, tiers: normalizeBands(rule.tiers) })));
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
          {tried && footerError && (
            <Text fontSize="sm" color="fg.error" mr="auto">
              {footerError}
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
        {rows.length === 0 && <RequestTabEmpty>{text.empty}</RequestTabEmpty>}
        {rows.map(({ key, rule }, ruleIndex) => {
          const typeOptions = entryTypes
            .filter((t) => t.uuid === rule.operation_type_uuid || !rules.some((r) => r.operation_type_uuid === t.uuid))
            .map((t) => ({ value: t.uuid, label: t.name }));
          return (
            <Box key={key} borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="xl" px={4} py={4}>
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
                  onClick={() => removeRule(ruleIndex)}
                />
              </Flex>
              <ApprovalRuleLevels
                ruleIndex={ruleIndex}
                tiers={rule.tiers}
                entry={entries[key] ?? NEW_LEVEL_ENTRY}
                approvers={approvers}
                onTiersChange={(tiers) => setRule(ruleIndex, (r) => ({ ...r, tiers }))}
                onEntryChange={(entry) => setEntry(key, entry)}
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
