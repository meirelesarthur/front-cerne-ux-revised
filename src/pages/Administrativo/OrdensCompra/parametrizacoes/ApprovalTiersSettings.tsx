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
// Onda F10 da fila fiscal (03/12/2026; só com `FISCAL_PROTOTYPE`; ESP-24): salvar pergunta "Vale a partir de" e o
// motivo (C-15; as compras aguardando aprovação seguem com a alçada de quando foram enviadas), o aviso da alteração
// agendada no topo e o histórico (C-04) embaixo (`ParameterVersioning.tsx`); no estado vazio, os modelos por porte
// (`tierSizeTemplate`, sem aprovador); sem `tenant-parameters_edit`, só leitura. A tabela das alçadas NÃO muda
// (regra do dono: "a UI de Alçadas é uma tabela com os campos acima dela; não mude esse desenho").
// -----------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import { ChoiceCardGroup } from '@/components/ui/ChoiceCardGroup';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { HintIcon } from '@/components/ui/HintIcon';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { isPurchaseType } from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { listOperationTypeOptions, operationTypeQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import { ApprovalRuleLevels, type LevelEntry, NEW_LEVEL_ENTRY } from './ApprovalRuleLevels';
import {
  type ApprovalRule,
  type MissingSupervisor,
  normalizeBands,
  TIER_SIZE_TEMPLATES,
  type TierSizeTemplate,
  tierSizeTemplate,
  tiersMissingSupervisor,
  validateApprovalRules,
} from './purchaseParameters';
import { ParameterHistory, ParameterSaveDialog, ScheduledNotice } from './ParameterVersioning';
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
  const [saving, setSaving] = useState(false);
  const [sizeChoice, setSizeChoice] = useState<TierSizeTemplate>('medium');
  const { can } = usePermissions();
  // Onda F10: só quem altera os parâmetros da empresa muda as alçadas (sem a flag, como antes).
  const canEdit = !FISCAL_PROTOTYPE || can('tenant-parameters_edit');
  const TPL = languageGB.governance.purchase.templates;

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

  // O que vai gravado: o nível de cima vai aberto, como o servidor grava (o "até" dele só vale com um nível sem limite).
  const toSave = () => rules.map((rule) => ({ ...rule, tiers: normalizeBands(rule.tiers) }));
  const refreshRules = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: purchaseParametersQueryKey.approvalRules }),
      queryClient.invalidateQueries({ queryKey: ['prototype-quotations'] }),
    ]);

  async function save() {
    setTried(true);
    if (footerError) return;
    // Onda F10: com a flag, salvar pergunta a vigência e o motivo (C-15) e entra no histórico (C-04).
    if (FISCAL_PROTOTYPE) {
      setSaving(true);
      return;
    }
    setBusy(true);
    try {
      await saveApprovalRules(toSave());
      await refreshRules();
      toaster.success({ title: shared.saved });
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.pageTitle });
    } finally {
      setBusy(false);
    }
  }

  // Onda F10 (ESP-24): no estado vazio, as alçadas sugeridas pelo porte para cada tipo de compra, sem aprovador.
  function applySizeTemplate() {
    const next = tierSizeTemplate(sizeChoice, entryTypes.map((t) => t.uuid));
    setRows(next.map((rule) => ({ key: `r${nextKey.current++}`, rule })));
    setEntries({});
    toaster.success({ title: TPL.appliedToast });
  }

  return (
    <FormContainer
      title={text.pageTitle}
      subtitle={text.pageSubtitle}
      // Onda F1 da fila fiscal (02/12/2026): glossário "O que significa?" (ESP-07, aceite 4). Onda F10: sem
      // permissão de alterar, a tela fica só de leitura (o motivo no hint).
      headerActions={
        FISCAL_PROTOTYPE ? (
          <Flex align="center" gap={2}>
            {!canEdit && <HintIcon label={languageGB.governance.purchase.effective.readOnly} size={14} />}
            <GlossaryLink />
          </Flex>
        ) : undefined
      }
      footer={
        <Flex gap={3} align="center" w="full" justify="flex-end" wrap="wrap">
          {tried && footerError && (
            <Text fontSize="sm" color="fg.error" mr="auto">
              {footerError}
            </Text>
          )}
          <Button title={shared.cancel} variant="secondary" type="button" onClick={() => navigate(-1)} />
          {canEdit && <Button title={shared.save} type="button" onClick={save} loading={busy} disabled={busy} />}
        </Flex>
      }
    >
      {FISCAL_PROTOTYPE && <ScheduledNotice kind="tiers" />}
      {/* 02/12 (alta fidelidade): a regra da ordem de aprovação e de onde vêm os aprovadores ficam no hint
          do título; o link para os Aprovadores, à direita. ~~Faixa "Protótipo para apresentação", parágrafo
          da regra e o bloco "De onde vêm os aprovadores"~~. */}
      <Box maxW="1040px">
        <RequestTabHeader title={text.rulesTitle} hint={text.rulesHint}>
          <Button
            title={text.openAuthorizers}
            variant="outline"
            size="sm"
            type="button"
            onClick={() => navigate(APPROVERS_PATH)}
          />
        </RequestTabHeader>
      </Box>

      <Flex
        as="fieldset"
        {...({ disabled: !canEdit } as Record<string, boolean>)}
        direction="column"
        gap={5}
        maxW="1040px"
        border="none"
        p={0}
        m={0}
        minW={0}
      >
        {rows.length === 0 && <RequestTabEmpty>{text.empty}</RequestTabEmpty>}
        {FISCAL_PROTOTYPE && canEdit && rows.length === 0 && entryTypes.length > 0 && (
          <Box borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="xl" px={4} py={4}>
            <RequestTabHeader title={TPL.title} hint={TPL.description} />
            <ChoiceCardGroup
              ariaLabel={TPL.title}
              options={TIER_SIZE_TEMPLATES.map((size) => ({
                key: size,
                title: TPL.sizes[size].name,
                value: TPL.sizes[size].description,
              }))}
              value={sizeChoice}
              onChange={(key) => setSizeChoice(key as TierSizeTemplate)}
            />
            <Flex justify="flex-end" mt={4}>
              <Button title={TPL.use} type="button" onClick={applySizeTemplate} />
            </Flex>
          </Box>
        )}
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

      {FISCAL_PROTOTYPE && (
        <Box maxW="1040px" mt={8}>
          <ParameterHistory kind="tiers" />
        </Box>
      )}
      {FISCAL_PROTOTYPE && (
        <ParameterSaveDialog
          kind="tiers"
          isOpen={saving}
          onClose={() => setSaving(false)}
          savedTitle={shared.saved}
          onSave={async (meta) => {
            await saveApprovalRules(toSave(), meta);
            await refreshRules();
            // A tela mostra o que vale hoje: com vigência futura, a resposta é igual à de antes (o cache não muda e o
            // efeito não roda), então o formulário volta ao que está valendo.
            const current = queryClient.getQueryData<ApprovalRule[]>(purchaseParametersQueryKey.approvalRules);
            if (current) {
              setRows(current.map((rule) => ({ key: `r${nextKey.current++}`, rule })));
              setEntries({});
            }
          }}
        />
      )}
    </FormContainer>
  );
}
