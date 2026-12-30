// src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalRuleLevels.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (pedido do dono de 02/12/2026) — os níveis de UMA alçada de
// aprovação como cadastro + tabela: a linha de cadastro em cima (Até (valor) ·
// Aprovadores, seleção múltipla · Aprovadores necessários · Adicionar) e, embaixo,
// a tabela dos níveis (Nível · Faixa · Aprovadores · Necessários · editar e
// remover). "Cadastrou, cai pra tabela; o sistema se resolve por trás": ordena
// pelo valor, recalcula as faixas e junta valor repetido (regras puras em
// `approvalTierLevels.ts`, com teste). Editar carrega o nível nos campos de cima
// ("Salvar nível" + "Cancelar"). Os avisos de hoje (encarregado na dupla
// aprovação; inativo; sem fazenda) aparecem na linha do nível, com o link para a
// ficha do aprovador; só o de encarregado bloqueia o salvar da tela.
// ~~Um cartão por nível com os três campos editáveis em linha e a lixeira
// (`RepeaterList`)~~. Estado controlado pela tela (`ApprovalTiersSettings.tsx`).
// -----------------------------------------------------------------------------

import { Box, Flex, Text } from '@chakra-ui/react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/Button';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { Select } from '@/components/Form/Select';
import { IconButtonTable } from '@/components/IconButtonTable';
import { Icon } from '@/components/ui/Icon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { RequestTabEmpty } from '../../Solicitacao/RequestTabParts';

import {
  closedTopLimit,
  EMPTY_TIER_DRAFT,
  editTier,
  openTopFrom,
  removeTier,
  type TierDraft,
  type TierIssue,
  tierIssues,
  tierRanges,
  tierToDraft,
  upsertTier,
  validateTierDraft,
} from './approvalTierLevels';
import type { Approver } from './approvers';
import { type ApprovalTier, MAX_REQUIRED_APPROVALS, requiredApprovers } from './purchaseParameters';
import { approverPath, bandLabel } from './purchaseParametersService';

/** Estado da linha de cadastro de uma alçada. */
export interface LevelEntry {
  draft: TierDraft;
  /** Índice do nível em edição (`null` = adicionando). */
  editing: number | null;
  /** Tentou adicionar/salvar com a linha inválida (mostra o erro). */
  tried: boolean;
  /** Nível que recebeu a junção da última linha (aviso "já tinha nível"). */
  mergedInto: number | null;
}

export const NEW_LEVEL_ENTRY: LevelEntry = { draft: EMPTY_TIER_DRAFT, editing: null, tried: false, mergedInto: null };

interface ApprovalRuleLevelsProps {
  /** Posição da alçada na tela (nomes dos campos e rótulo da tabela). */
  ruleIndex: number;
  tiers: ApprovalTier[];
  entry: LevelEntry;
  /** Cadastro de Aprovadores (ativos e inativos). */
  approvers: Approver[];
  onTiersChange: (tiers: ApprovalTier[]) => void;
  onEntryChange: (entry: LevelEntry) => void;
}

export function ApprovalRuleLevels({
  ruleIndex,
  tiers,
  entry,
  approvers,
  onTiersChange,
  onEntryChange,
}: ApprovalRuleLevelsProps) {
  const { languageGB } = useLanguage();
  const shared = languageGB.requestPurchases.requestPurchase.form.prototype.parameters;
  const text = shared.approvalTiers;
  const { draft, editing } = entry;

  const money = (value: number) => formatCurrencyBRL(value);
  const templates = { ...shared, any: shared.anyValue };
  const byUuid = new Map(approvers.map((a) => [a.user_uuid, a]));
  const nameOf = (uuid: string) => {
    const person = byUuid.get(uuid);
    if (!person) return uuid;
    return person.active ? person.name : text.inactiveApprover.replace('{name}', person.name);
  };
  // Só os ativos entram para escolha; o inativo que já está no nível aparece marcado, para dar para tirar.
  const approverOptions = approvers
    .filter((a) => a.active || draft.approver_uuids.includes(a.user_uuid))
    .map((a) => ({ value: a.user_uuid, label: nameOf(a.user_uuid) }));

  const draftError = validateTierDraft(draft);
  const ranges = tierRanges(tiers);
  // 29/12/2026 (front oficial): o limite do último nível vale; sem nível aberto, acima dele a compra é bloqueada.
  const closedTop = closedTopLimit(tiers);
  const openTop = openTopFrom(tiers);
  const topHint = closedTop !== null ? text.closedTopHint : openTop !== null ? text.openTopHint : null;

  const setDraft = (change: Partial<TierDraft>) =>
    onEntryChange({ ...entry, draft: { ...draft, ...change }, mergedInto: null });

  function submit() {
    if (draftError) {
      onEntryChange({ ...entry, tried: true, mergedInto: null });
      return;
    }
    const result = editing === null ? upsertTier(tiers, draft) : editTier(tiers, editing, draft);
    onTiersChange(result.tiers);
    onEntryChange({ ...NEW_LEVEL_ENTRY, mergedInto: result.merged ? result.index : null });
  }

  function remove(index: number) {
    onTiersChange(removeTier(tiers, index));
    if (editing === index) onEntryChange(NEW_LEVEL_ENTRY);
    else onEntryChange({ ...entry, editing: editing !== null && editing > index ? editing - 1 : editing, mergedInto: null });
  }

  const issueText = (issue: TierIssue, tier: ApprovalTier) => {
    if (issue.code !== 'supervisor') return text.issues[issue.code];
    const required = requiredApprovers(tier);
    return (required > 2 ? text.issues.supervisorChain : text.issues.supervisor)
      .replace('{levels}', String(required - 1))
      .replace('{required}', String(required));
  };

  const columns: SimpleTableColumn[] = [
    // Mínimos somando ~680px: cabe no cartão a partir de 1280px com os dois menus abertos; abaixo, rola.
    { key: 'level', header: text.columns.level, sticky: true, minWidth: '64px' },
    { key: 'range', header: text.columns.range, minWidth: '190px' },
    { key: 'approvers', header: text.columns.approvers, minWidth: '220px' },
    { key: 'required', header: text.columns.required, align: 'center', minWidth: '110px' },
    { key: 'actions', header: text.columns.actions, align: 'right', minWidth: '96px' },
  ];

  const rows: SimpleTableRow[] = tiers.map((tier, index) => {
    const issues = tierIssues(tier, approvers);
    const level = String(index + 1);
    return {
      key: `${index}-${tier.up_to ?? 'open'}`,
      cells: {
        level: (
          <Box>
            <Text fontWeight="semibold">{level}</Text>
            {editing === index && (
              <Text fontSize="xs" color="fg.muted">
                {text.editing}
              </Text>
            )}
          </Box>
        ),
        range: bandLabel(ranges[index], templates, money),
        approvers: (
          <Flex direction="column" gap={2}>
            {tier.approver_uuids.map((uuid) => (
              <Box key={uuid}>
                <Text>{nameOf(uuid)}</Text>
                {issues
                  .filter((issue) => issue.user_uuid === uuid)
                  .map((issue) => (
                    <Flex
                      key={issue.code}
                      align="flex-start"
                      gap={1}
                      mt={1}
                      fontSize="sm"
                      color={issue.blocking ? 'feedBack.errorMain' : 'feedBack.warnMain'}
                    >
                      <Box flexShrink={0} pt="2px">
                        <Icon name="warning" size="xs" />
                      </Box>
                      <Text fontSize="inherit">
                        {issueText(issue, tier)}{' '}
                        <Link
                          to={approverPath(uuid)}
                          aria-label={text.openApproverFile.replace('{name}', byUuid.get(uuid)?.name ?? uuid)}
                        >
                          <Text as="span" fontSize="inherit" color="primaryMain" textDecoration="underline">
                            {text.openFile}
                          </Text>
                        </Link>
                      </Text>
                    </Flex>
                  ))}
              </Box>
            ))}
          </Flex>
        ),
        required: tier.required ?? '—',
        actions: (
          <Flex justify="flex-end" gap={1}>
            <IconButtonTable
              aria-label={text.editLevel.replace('{t}', level)}
              mensegerTooltip={text.editLevel.replace('{t}', level)}
              size="sm"
              variant="ghost"
              type="button"
              disabled={editing === index}
              onClick={() => onEntryChange({ draft: tierToDraft(tier), editing: index, tried: false, mergedInto: null })}
            >
              <Icon name="edit" />
            </IconButtonTable>
            <IconButtonTable
              aria-label={text.removeLevel.replace('{t}', level)}
              mensegerTooltip={text.removeLevel.replace('{t}', level)}
              size="sm"
              variant="ghost"
              color="feedBack.errorMain"
              type="button"
              onClick={() => remove(index)}
            >
              <Icon name="delete" />
            </IconButtonTable>
          </Flex>
        ),
      },
    };
  });

  return (
    <Flex direction="column" gap={3}>
      {/* Linha de cadastro: os campos acima da tabela. */}
      <Flex align="flex-end" gap={3} wrap="wrap">
        <Box w={{ base: 'full', md: '180px' }}>
          <MaskedInput
            kind="currency"
            name={`tier_limit_${ruleIndex}`}
            label={shared.limitLabel}
            tooltip={text.limitTooltip}
            placeholder={text.noLimitPlaceholder}
            value={draft.up_to}
            onValueChange={(value) => setDraft({ up_to: value })}
            min={0}
          />
        </Box>
        <Box flex="1" minW={{ base: 'full', md: '220px' }}>
          <Select
            name={`tier_approvers_${ruleIndex}`}
            label={text.approvers}
            placeholder={text.approversPlaceholder}
            options={approverOptions}
            multiple
            value={approverOptions.filter((o) => draft.approver_uuids.includes(o.value))}
            onChange={(options: { value: string }[] | null) =>
              setDraft({ approver_uuids: (options ?? []).map((o) => o.value) })
            }
          />
        </Box>
        <Box w={{ base: 'full', md: '170px' }}>
          <MaskedInput
            kind="integer"
            name={`tier_required_${ruleIndex}`}
            label={text.required}
            tooltip={text.requiredHint}
            value={draft.required}
            onValueChange={(value) => setDraft({ required: value })}
            min={1}
            max={MAX_REQUIRED_APPROVALS}
          />
        </Box>
        <Flex gap={2}>
          {editing !== null && (
            <Button title={shared.cancel} variant="secondary" type="button" onClick={() => onEntryChange(NEW_LEVEL_ENTRY)} />
          )}
          <Button title={editing === null ? text.addLevel : text.saveLevel} type="button" onClick={submit} />
        </Flex>
      </Flex>
      {entry.tried && draftError && (
        <Text fontSize="sm" color="fg.error">
          {text.draftErrors[draftError]}
        </Text>
      )}
      {entry.mergedInto !== null && (
        <Text fontSize="sm" color="green.700" role="status">
          {text.merged.replace('{t}', String(entry.mergedInto + 1))}
        </Text>
      )}
      {/* 02/12 (alta fidelidade): ~~"Cadastrou, cai na tabela…" sob a linha de cadastro~~. */}

      {/* Tabela dos níveis. */}
      {tiers.length === 0 ? (
        <RequestTabEmpty>{text.noLevels}</RequestTabEmpty>
      ) : (
        <SimpleTable
          columns={columns}
          rows={rows}
          ariaLabel={text.levelsAriaLabel.replace('{n}', String(ruleIndex + 1))}
        />
      )}
      {topHint && (
        <Text fontSize="sm" color="fg.muted">
          {topHint.replace('{value}', money(closedTop ?? openTop ?? 0)).replace('{t}', String(tiers.length))}
        </Text>
      )}
    </Flex>
  );
}

export default ApprovalRuleLevels;
