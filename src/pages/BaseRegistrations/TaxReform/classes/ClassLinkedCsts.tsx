// src/pages/BaseRegistrations/TaxReform/classes/ClassLinkedCsts.tsx
// -----------------------------------------------------------------------------
// Classe tributária (OBFI5080) — "CSTs ligados" (porte do front oficial, ajustes fiscais 18-21/12/2026; decisão do dono
// 19/12 "A" e ajuste de 21/12). Aparece embaixo da tabela (classe escolhida) e na EDIÇÃO da classe (seção "CSTs
// ligados" do diálogo de alterar), para ligar e desligar sem sair da tela.
//   - Lista derivada das regras da CST x Classe da empresa (`GET /tax-reform/rules?classification_code=`), sem as
//     inativas. Colunas: Id, Descrição, Vigência, Situação e Ações ("Desligar" por linha) — item 6 do documento.
//   - "Ligar CST": `POST /tax-reform/classes/{uuid}/csts` (`cst_code`, `valid_from`, `reason`). O seletor só oferece CST
//     cujo par com a classe existe no padrão da GB (`GET /fiscal/ibs-cbs/cst-classifications`).
//   - "Desligar": diálogo com Motivo obrigatório e a nota "Desligar exclui a ligação criada pela empresa e inativa a que
//     veio do padrão da GB. Se o CST estiver em uso, o sistema recusa e mostra onde." A recusa `tax_reform.pair_in_use`
//     traz `errors.usages` e aparece como lista legível: "Este CST está em uso e não pode ser desligado." / "Em uso em:"
//     / uma linha "{lugar} ({quantidade})" por lugar / o que fazer.
// Só quem tem `tax-reform_edit` (e cópia pronta) vê "Ligar CST" e "Desligar"; sem ela, a mesma lista sem a coluna Ações.
// Estados: sem classe, carregando, erro (tentar de novo), vazio, com CST; diálogos com erro de campo, do motivo e do
// servidor. Kit: `SimpleTable`, `StatusTag`, `Button`, `CustomDialog`, `Select`, `Input`, `Textarea`, `BlockNotice`.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { Textarea } from '@/components/Form/Textarea';
import { QueryErrorState } from '@/components/QueryErrorState';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { queryKey } from '@/constants/query-key';

import { listTaxReformStandardPairCsts, type TaxReformUnlinkResult } from '@/services/v2/TaxReform/tax-reform-service';

import { parseFiscalApiError } from '@/utils/fiscalApiError';

import type { ModuleTaxReformBase } from '@/@types/language/module-tax-reform';
import type { TaxReformRow, TaxReformStatus } from '@/@types/v2/TaxReform';

import { TaxReformReasonDialog } from '../shared/TaxReformDialogs';
import { readTaxReformError, readTaxReformPairUsages, TAX_REFORM_ERROR_CODES, type TaxReformPairUsage } from '../shared/taxReformErrors';
import { formatYmd } from '../shared/taxReformFormat';
import { StatusBadge } from '../shared/TaxReformMarks';
import { useTaxReformList, useTaxReformMutations } from '../shared/useTaxReform';
import { useTaxReformContext } from '../shared/useTaxReformContext';

const todayYmd = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

// Campos do diálogo de ligar, só para o servidor apontar o erro no campo certo. `classification_code` é o campo da
// recusa `tax_reform.pair_not_in_standard` (o par não existe no padrão): a mensagem aparece no campo do CST.
const LINK_FIELDS = [
  { name: 'cst_code', label: '', kind: 'text' as const },
  { name: 'valid_from', label: '', kind: 'date' as const },
  { name: 'classification_code', label: '', kind: 'text' as const },
];

const cstOf = (rule: TaxReformRow): { code: string; description: string } => {
  const value = rule.cst as { code?: unknown; description?: unknown } | null | undefined;
  return {
    code: value?.code === undefined || value?.code === null ? '' : String(value.code),
    description: value?.description ? String(value.description) : '',
  };
};

interface Props {
  /** Classe escolhida; `null` = nenhuma. */
  classUuid: string | null;
  classCode: string | null;
  texts: ModuleTaxReformBase['classes']['linked'];
  /** Prefixo dos `data-testid` (a mesma lista pode estar embaixo da tabela e no diálogo de alterar). */
  idPrefix?: string;
  /** Título da seção; padrão: o da lista embaixo da tabela. */
  title?: string;
}

export function ClassLinkedCsts({ classUuid, classCode, texts, idPrefix = 'class', title }: Props) {
  const { text, kit, canEdit } = useTaxReformContext();
  const classMutations = useTaxReformMutations('classes');
  const heading = title ?? texts.title;
  const id = (suffix: string) => `${idPrefix}-${suffix}`;

  const [open, setOpen] = useState(false);
  const [cstCode, setCstCode] = useState('');
  const [validFrom, setValidFrom] = useState(todayYmd());
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ cst?: string; date?: string; reason?: string; server?: string }>({});

  const [unlinking, setUnlinking] = useState<TaxReformRow | null>(null);
  const [usages, setUsages] = useState<TaxReformPairUsage[] | null>(null);

  // As regras da CST x Classe desta classe (a fonte dos CST ligados).
  const rules = useTaxReformList('rules', { classification_code: classCode ?? '', per_page: 100 }, !!classUuid && !!classCode);
  // CST do padrão que formam par com esta classe: só quando o diálogo de ligar abre.
  const pairs = useQuery({
    queryKey: [queryKey.taxReform.options, 'standard-pairs', classCode],
    queryFn: () => listTaxReformStandardPairCsts(classCode as string),
    enabled: open && !!classCode,
    refetchOnWindowFocus: false,
  });

  const linked = (rules.data?.items ?? [])
    .filter((rule) => rule.status !== 'inactive')
    .sort((a, b) => {
      const byCode = cstOf(a).code.localeCompare(cstOf(b).code);
      return byCode !== 0 ? byCode : String(a.valid_from ?? '').localeCompare(String(b.valid_from ?? ''));
    });
  const copyReady = !rules.data?.copy || rules.data.copy.status === 'ready';
  const cstOptions = (pairs.data ?? []).map((item) => ({ value: item.code, label: `${item.code} - ${item.description}` }));
  const canChange = canEdit && copyReady;

  function openDialog() {
    setCstCode('');
    setValidFrom(todayYmd());
    setReason('');
    setErrors({});
    setOpen(true);
  }

  async function link() {
    const next: typeof errors = {};
    if (!cstCode) next.cst = texts.required;
    if (!validFrom) next.date = texts.required;
    if (!reason.trim()) next.reason = kit.changeLog.errors.reason;
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }
    try {
      await classMutations.linkCst.mutateAsync({
        classUuid: classUuid as string,
        cst_code: cstCode,
        valid_from: validFrom,
        reason: reason.trim(),
      });
      toaster.success({ title: heading, description: text.toasts.linked });
      setOpen(false);
    } catch (error) {
      const problem = readTaxReformError(error, LINK_FIELDS, text.errors);
      if (problem.reason) {
        setErrors({ reason: kit.changeLog.errors.reason });
        return;
      }
      const cstError = problem.fields.cst_code ?? problem.fields.classification_code;
      setErrors({
        cst: cstError,
        date: problem.fields.valid_from,
        server: cstError || problem.fields.valid_from ? undefined : problem.message,
      });
    }
  }

  // "CST desligado: 1 regra excluída, 1 regra inativada." (só as partes com quantidade; nenhuma → texto simples).
  function unlinkSummary(result: TaxReformUnlinkResult): string {
    const parts: string[] = [];
    if (result.deleted_rules > 0) {
      parts.push(
        (result.deleted_rules === 1 ? texts.unlinkedDeletedOne : texts.unlinkedDeletedMany).replace('{count}', String(result.deleted_rules))
      );
    }
    if (result.inactivated_rules > 0) {
      parts.push(
        (result.inactivated_rules === 1 ? texts.unlinkedInactivatedOne : texts.unlinkedInactivatedMany).replace(
          '{count}',
          String(result.inactivated_rules)
        )
      );
    }
    return parts.length > 0 ? texts.unlinkedSummary.replace('{parts}', parts.join(', ')) : texts.unlinked;
  }

  function openUnlink(rule: TaxReformRow) {
    setUsages(null);
    setUnlinking(rule);
  }

  async function unlink(unlinkReason: string) {
    if (!unlinking) return null;
    setUsages(null);
    try {
      const result = await classMutations.unlinkCst.mutateAsync({
        classUuid: classUuid as string,
        cst_code: cstOf(unlinking).code,
        reason: unlinkReason,
      });
      toaster.success({ title: heading, description: unlinkSummary(result) });
      setUnlinking(null);
      return null;
    } catch (error) {
      const problem = readTaxReformError(error, [], text.errors);
      if (problem.reason) return { reason: kit.changeLog.errors.reason };
      if (problem.code === TAX_REFORM_ERROR_CODES.PAIR_IN_USE) {
        setUsages(readTaxReformPairUsages(error));
        return {};
      }
      // Par protegido e par padrão dos parâmetros: a explicação é da API (diz qual par e por quê).
      if (problem.code === TAX_REFORM_ERROR_CODES.PROTECTED_ROW || problem.code === TAX_REFORM_ERROR_CODES.DEFAULT_PAIR_LOCKED) {
        return { server: parseFiscalApiError(error).message ?? problem.message };
      }
      return { server: problem.message };
    }
  }

  let content;
  if (!classUuid) {
    content = (
      <Text fontSize="md" color="fg.muted" data-testid={id('linked-select')}>
        {texts.select}
      </Text>
    );
  } else if (rules.isLoading) {
    content = (
      <Flex justify="center" py={6} aria-busy="true">
        <Spinner />
      </Flex>
    );
  } else if (rules.isError) {
    content = (
      <Box data-testid={id('linked-error')}>
        <QueryErrorState message={texts.loadError} onRetry={() => rules.refetch()} isRetrying={rules.isFetching} retryLabel={text.retry} />
      </Box>
    );
  } else if (linked.length === 0) {
    content = (
      <Text fontSize="md" color="fg.muted" data-testid={id('linked-empty')}>
        {texts.empty}
      </Text>
    );
  } else {
    content = (
      <Box data-testid={id('linked-table')}>
        <SimpleTable
          ariaLabel={heading}
          columns={[
            { key: 'id', header: texts.id },
            { key: 'description', header: texts.description, minWidth: '240px' },
            { key: 'validFrom', header: texts.validFrom },
            { key: 'status', header: texts.status },
            ...(canChange ? [{ key: 'actions', header: texts.actions, align: 'right' as const }] : []),
          ]}
          rows={linked.map((rule) => {
            const cst = cstOf(rule);
            const status = (rule.status ?? 'active') as TaxReformStatus;
            return {
              key: rule.uuid,
              cells: {
                id: (
                  <Text fontWeight="medium" data-testid={id(`linked-${cst.code}`)}>
                    {cst.code}
                  </Text>
                ),
                description: (
                  <Text maxW="360px" whiteSpace="normal" wordBreak="break-word">
                    {cst.description}
                  </Text>
                ),
                validFrom: rule.valid_from ? formatYmd(String(rule.valid_from)) : text.noValue,
                status: <StatusBadge status={status} label={text.status[status] ?? String(rule.status ?? '')} />,
                actions: (
                  <Button
                    title={texts.unlink}
                    iconName="unlink"
                    variant="outline"
                    size="sm"
                    type="button"
                    onClick={() => openUnlink(rule)}
                    data-testid={id(`linked-unlink-${rule.uuid}`)}
                  />
                ),
              },
            };
          })}
        />
      </Box>
    );
  }

  const unlinkCst = unlinking ? cstOf(unlinking).code : '';

  return (
    <Stack as="section" gap={3} aria-label={heading} data-testid={id('linked')}>
      <Flex align="center" justify="space-between" gap={3} wrap="wrap">
        <Box>
          <Text fontSize="lg" fontWeight="semibold" color="strongText">
            {heading}
          </Text>
          {classCode && (
            <Text fontSize="sm" color="fg.muted">
              {texts.forClass.replace('{code}', classCode)}
            </Text>
          )}
        </Box>
        {canEdit && classUuid && (
          <Button
            title={texts.link}
            iconName="link"
            variant="outline"
            type="button"
            onClick={openDialog}
            disabled={!copyReady}
            data-testid={id('linked-link')}
          />
        )}
      </Flex>
      {content}

      <CustomDialog
        isOpen={open}
        onClose={() => setOpen(false)}
        title={texts.linkTitle.replace('{code}', classCode ?? '')}
        size="md"
        preventCloseOnOutside
        footer={
          <Flex gap={3}>
            <Button title={text.actions.cancel} variant="secondary" type="button" onClick={() => setOpen(false)} />
            <Button
              title={text.actions.save}
              type="button"
              onClick={link}
              loading={classMutations.linkCst.isPending}
              disabled={classMutations.linkCst.isPending || !copyReady}
              data-testid={id('link-confirm')}
            />
          </Flex>
        }
      >
        <Stack gap={4}>
          <BlockNotice tone="ok" reason={texts.linkNote} mt={0} />
          <Box data-testid={id('link-cst')}>
            <Select
              name={id('link-cst')}
              label={texts.cstLabel}
              ariaLabel={texts.cstLabel}
              placeholder={texts.cstPlaceholder}
              isRequired
              options={cstOptions}
              value={cstOptions.find((option) => option.value === cstCode) ?? null}
              onChange={(option) => setCstCode(option?.value ?? '')}
              loading={pairs.isLoading}
              error={errors.cst ?? (pairs.isError ? texts.pairsLoadError : undefined)}
              helperText={pairs.isSuccess && cstOptions.length === 0 ? texts.noStandardPairs : undefined}
              disablePortal
            />
          </Box>
          <Box maxW="220px">
            <Input
              name={id('link-date')}
              type="date"
              label={texts.validFromLabel}
              isRequired
              value={validFrom}
              onChange={(event) => setValidFrom(event.target.value)}
              error={errors.date}
              data-testid={id('link-date')}
            />
          </Box>
          <Textarea
            name={id('link-reason')}
            label={kit.changeLog.reasonLabel}
            placeholder={kit.changeLog.reasonPlaceholder}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            isRequired
            error={errors.reason}
            rows={3}
            maxLength={500}
            data-testid={id('link-reason')}
          />
          {errors.server && (
            <Text fontSize="sm" color="fg.error" role="alert" data-testid={id('link-server-error')}>
              {errors.server}
            </Text>
          )}
        </Stack>
      </CustomDialog>

      <TaxReformReasonDialog
        isOpen={!!unlinking}
        onClose={() => setUnlinking(null)}
        title={texts.unlinkTitle.replace('{cst}', unlinkCst).replace('{code}', classCode ?? '')}
        notice={texts.unlinkNote}
        confirmLabel={texts.unlink}
        confirmDisabled={!copyReady}
        onConfirm={unlink}
        testId={id('unlink')}
        after={
          usages && (
            <Box data-testid={id('unlink-in-use')}>
              <BlockNotice
                reason={texts.inUseTitle}
                items={
                  usages.length > 0
                    ? usages.map((usage) => ({
                        key: `${usage.type}-${usage.label}`,
                        text: `${texts.inUseLead} ${texts.inUseItem.replace('{label}', usage.label).replace('{count}', String(usage.count))}`,
                      }))
                    : undefined
                }
                nextStep={texts.inUseHelp}
                mt={0}
              />
            </Box>
          )
        }
      />
    </Stack>
  );
}

export default ClassLinkedCsts;
