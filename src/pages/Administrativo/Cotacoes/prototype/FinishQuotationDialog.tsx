// src/pages/Administrativo/Cotacoes/prototype/FinishQuotationDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO — "Finalizar e gerar ordens" da Cotação.
// ~~Onda 4 (01/12/2026): cada item vinha com o fornecedor de menor preço já
// escolhido e o comprador trocava item a item (`suggestAward`).~~ Substituída em
// 08/12/2026 (decisão do dono): a unidade de aprovação é a PROPOSTA do fornecedor.
//   - As propostas aparecem lado a lado (itens cotados, total, frete, prazo,
//     condição, validade e "Aceita fornecimento parcial") e a pessoa marca as
//     que aprova. Aprovar leva TODOS os itens da proposta para a mesma Ordem, com
//     o preço, o frete e a condição cotados. "Ver itens" abre os itens da
//     proposta, com busca, sem editar linha a linha.
//   - Barra de cobertura sempre visível: itens cobertos, Ordens e total.
//   - Item cotado por mais de uma proposta aprovada é um conflito: a pessoa
//     escolhe com qual proposta ele fica; ele só SAI de proposta que aceita
//     fornecimento parcial. Duas que cotaram o mesmo item e não aceitam não podem
//     ser aprovadas juntas (aviso no ato).
//   - "Aceita fornecimento parcial" é campo da proposta: o fornecedor responde no
//     link público ou o comprador marca aqui. Padrão: não.
//   - "Usar a sugestão de menor custo": a combinação de propostas de menor custo
//     total que cobre o maior número de itens (`suggestLowestCost`).
//   - Item sem cobertura vai para uma nova rodada de cotação (o servidor cria o
//     filho na etapa Cotação); as Ordens das aprovadas não esperam.
// Regras puras em `@/utils/quotationProposals.ts` (com teste).
// Onda 6 (02/12/2026): pelo total aprovado, diz o caminho — gera direto (Simples
// ou dentro da aprovação automática) ou vai para a alçada ("Enviar para
// aprovação"). Fusão com Autorizadores (02/12/2026): só contam os aprovadores da
// faixa que controlam a fazenda; no perfil Completo, a ciência vem antes. O valor
// que vale é o TOTAL DAS PROPOSTAS APROVADAS (`finishPlan`): faixa de cotação
// (mínimo), alçada e aprovação automática, recalculados a cada marcação.
// Objeto único (02/12/2026): ao gerar, o PEDIDO anda para a etapa Ordem com a
// proposta de maior valor (mesmo código); cada outra vira um pedido-filho
// ("0022-2"…) — premissa `splitOrdersBySupplier`.
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Select } from '@/components/Form/Select';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { Checkbox } from '@/components/ui/checkbox';
import { HintIcon } from '@/components/ui/HintIcon';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';
import {
  blockingProposal,
  buildProposalPlan,
  type ProposalKeep,
  proposalItemsTotal,
  proposalTotal,
  suggestLowestCost,
  validateProposalPlan,
} from '@/utils/quotationProposals';
import { searchGroupItems } from '@/utils/supplierGroups';

import { queryKey } from '@/constants/query-key';

import { fetchQuotationMap } from '../../Solicitacao/prototype/QuotationMapDialog';
import { buildQuotationMap } from '../../Solicitacao/prototype/quotationMap';
import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import { purchaseOrderEntityQueryKey } from '../../OrdensCompra/prototype/purchaseOrderEntity';
import { ParameterNotice } from '../../OrdensCompra/parametrizacoes/ApprovalRoundPanel';
import { bandRange, finishPlan } from '../../OrdensCompra/parametrizacoes/purchaseParameters';
import {
  bandLabel,
  fetchApprovalRules,
  fetchApprovers,
  fetchQuoteBands,
  purchaseParametersQueryKey,
} from '../../OrdensCompra/parametrizacoes/purchaseParametersService';

import { mapItemUuids, proposalsFromMap } from './quotationAward';
import {
  finishQuotation,
  quotationEntityQueryKey,
  type QuotationEntity,
  setProposalAcceptsPartial,
} from './quotationEntity';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

interface FinishQuotationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  quotation: QuotationEntity;
  /** Depois de gerar as Ordens (ex.: abrir a aba das Ordens). */
  onDone?: () => void;
}

const money = (value: number) => formatCurrencyBRL(value);

export function FinishQuotationDialog({ isOpen, onClose, quotation, onDone }: FinishQuotationDialogProps) {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = proto.quotationEntity;
  const labels = text.proposals;
  const templates = { ...proto.parameters, any: proto.parameters.anyValue };
  const queryClient = useQueryClient();
  // 08/12/2026: as propostas aprovadas e, em cada item em conflito, a proposta que fica com ele.
  const [approved, setApproved] = useState<string[]>([]);
  const [keep, setKeep] = useState<ProposalKeep>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [blockedMessage, setBlockedMessage] = useState('');
  const [savingPartial, setSavingPartial] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  // 02/12/2026 (objeto único): o mapa é o do próprio pedido (~~registro de apoio `support_uuid`~~).
  const mapKey = ['prototype-quotation-map', quotation.uuid];
  const { data, isLoading } = useQuery({
    queryKey: mapKey,
    queryFn: () => fetchQuotationMap(quotation.uuid),
    enabled: isOpen,
  });
  const map = useMemo(() => (data ? buildQuotationMap(data) : null), [data]);
  // Só as propostas com preço por item podem ser aprovadas (quem respondeu só o total fica de fora).
  const proposals = useMemo(() => (map ? proposalsFromMap(map).filter((p) => p.items.length > 0) : []), [map]);
  const itemUuids = useMemo(() => (map ? mapItemUuids(map) : []), [map]);

  // Abre sem nada aprovado: a sugestão é um ponto de partida que a pessoa escolhe usar.
  useEffect(() => {
    if (!isOpen) return;
    setApproved([]);
    setKeep({});
    setExpanded(null);
    setSearch('');
    setBlockedMessage('');
    setTried(false);
  }, [isOpen]);

  const plan = buildProposalPlan(itemUuids, proposals, approved, keep);
  const error = validateProposalPlan(plan);
  const suggestion = useMemo(() => suggestLowestCost(itemUuids, proposals), [itemUuids, proposals]);
  const nameOf = (uuid: string) => proposals.find((p) => p.uuid === uuid)?.supplier ?? '';
  const itemOf = (uuid: string) => map?.items.find((item) => item.uuid === uuid);
  const itemName = (uuid: string) => itemOf(uuid)?.product ?? itemOf(uuid)?.description ?? '';

  // Onda 6 (02/12): pelo total aprovado, gera direto (Simples ou dentro da aprovação automática) ou vai
  // para a alçada do tipo de operação; sem alçada para o tipo, não finaliza. Mesma regra do servidor.
  const { data: rules = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.approvalRules,
    queryFn: fetchApprovalRules,
    enabled: isOpen,
  });
  // 02/12: o aprovador só vale nas fazendas que controla (cadastro de Aprovadores).
  const { data: approvers = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.approvers,
    queryFn: fetchApprovers,
    enabled: isOpen,
  });
  const { data: quoteBands = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.quoteBands,
    queryFn: fetchQuoteBands,
    enabled: isOpen,
  });
  // Regra vigente (02/12): vale o TOTAL DAS ESCOLHAS — desde 08/12/2026, o total das propostas aprovadas,
  // com o frete e o desconto cotados. Ele define a faixa de cotação (mínimo), a alçada e a aprovação
  // automática; recalcula a cada marcação. Mesma regra do servidor.
  const parameters = quotation.parameters;
  const route = parameters
    ? finishPlan({
        profile: quotation.flow_profile,
        value: plan.total,
        approvedInWindow: parameters.auto.used,
        auto: parameters.auto,
        rules,
        operationTypeUuid: parameters.approval.operation_type?.uuid,
        farmUuid: quotation.farm.uuid,
        approvers,
        quoteBands,
        answered: quotation.answered,
        supervisorUuids: parameters.science.supervisors.map((p) => p.uuid),
      })
    : null;
  const decision = route?.decision ?? null;
  const blocked = route?.path === 'quotes' || route?.path === 'noRule' || route?.path === 'noApprover';
  const quoteBandText = route
    ? route.quote.required === 0
      ? text.quoteNoMinimum
      : text.finishChosenBand
          .replace('{band}', route.quote.bandIndex >= 0 ? bandLabel(bandRange(quoteBands, route.quote.bandIndex), templates, money) : '—')
          .replace('{required}', String(route.quote.required))
          .replace('{answered}', String(quotation.answered))
    : '';
  const routeTemplate = route
    ? {
        direct: text.finishRoutes.direct,
        auto: text.finishRoutes.auto,
        science: text.finishScience,
        approval: text.finishRoutes.approval,
        quotes: text.finishQuotes,
        noRule: text.finishRoutes.noRule,
        noApprover: text.finishRoutes.noApprover,
      }[route.path]
    : '';
  const routeText = route
    ? routeTemplate
        .replace('{names}', (parameters?.science.supervisors ?? []).map((p) => p.name).join(', '))
        .replace('{required}', String(route.path === 'quotes' ? route.quote.required : route.decision.required))
        .replace('{missing}', String(route.quote.missing))
        .replace('{band}', route.quote.bandIndex >= 0 ? bandLabel(bandRange(quoteBands, route.quote.bandIndex), templates, money) : '—')
    : '';

  /** Marca ou desmarca a proposta; duas que cotaram o mesmo item e não aceitam parcial não vão juntas. */
  function toggleApproved(uuid: string) {
    setBlockedMessage('');
    if (approved.includes(uuid)) {
      setApproved(approved.filter((other) => other !== uuid));
      return;
    }
    const block = blockingProposal(proposals, approved, uuid);
    if (block) {
      setBlockedMessage(
        labels.blocked
          .replace('{a}', nameOf(uuid))
          .replace('{b}', nameOf(block.proposalUuid))
          .replace('{count}', String(block.itemUuids.length))
      );
      return;
    }
    setApproved([...approved, uuid]);
  }

  function applySuggestion() {
    if (!suggestion) return;
    setBlockedMessage('');
    setApproved(suggestion.approved);
    setKeep(suggestion.keep);
  }

  /** "Aceita fornecimento parcial" marcado pelo comprador: grava na proposta e recarrega o mapa. */
  async function togglePartial(uuid: string, value: boolean) {
    setSavingPartial(uuid);
    setBlockedMessage('');
    try {
      await setProposalAcceptsPartial(quotation.uuid, uuid, value);
      await queryClient.invalidateQueries({ queryKey: mapKey });
    } finally {
      setSavingPartial(null);
    }
  }

  async function confirm() {
    setTried(true);
    if (error || blocked) return;
    setBusy(true);
    try {
      const result = await finishQuotation(quotation.uuid, plan.orders);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list }),
        queryClient.invalidateQueries({ queryKey: purchaseOrderEntityQueryKey.list }),
        // 02/12/2026: o pedido mudou de etapa ("Criadas por mim" mostra a etapa).
        queryClient.invalidateQueries({ queryKey: [queryKey.requestPurchases.requestPurchasesList] }),
      ]);
      onClose();
      if (result.status === 'aguardando_ciencia') {
        toaster.success({ title: text.finishSentToScience });
        return;
      }
      if (result.status === 'aguardando_aprovacao') {
        toaster.success({
          title: text.finishSentToApproval.replace('{required}', String(result.approval?.required ?? 0)),
        });
        return;
      }
      toaster.success({ title: text.finishDone.replace('{count}', String(result.orders.length || plan.orders.length)) });
      onDone?.();
    } finally {
      setBusy(false);
    }
  }

  // ---- Propostas lado a lado: uma coluna por proposta, uma linha por atributo ---------------------
  const supplierOf = (uuid: string) => map?.suppliers.find((s) => s.uuid === uuid);
  const columns: SimpleTableColumn[] = [
    { key: 'attribute', header: labels.attribute, sticky: true, minWidth: '200px' },
    ...proposals.map((proposal) => ({
      key: proposal.uuid,
      minWidth: '200px',
      header: (
        <Checkbox
          checked={approved.includes(proposal.uuid)}
          onCheckedChange={() => toggleApproved(proposal.uuid)}
          aria-label={`${labels.approve}: ${proposal.supplier}`}
        >
          <Text as="span" fontWeight="semibold" textTransform="none" letterSpacing="normal" fontSize="sm" color="strongText">
            {proposal.supplier}
          </Text>
        </Checkbox>
      ),
    })),
  ];
  const line = (key: string, label: ReactNode, cell: (uuid: string) => ReactNode, total = false): SimpleTableRow => ({
    key,
    kind: total ? 'total' : undefined,
    cells: { attribute: label, ...Object.fromEntries(proposals.map((proposal) => [proposal.uuid, cell(proposal.uuid)])) },
  });
  const proposalOf = (uuid: string) => proposals.find((p) => p.uuid === uuid)!;
  const rows: SimpleTableRow[] = [
    line('quoted', labels.quotedItems, (uuid) =>
      labels.quotedOf.replace('{quoted}', String(proposalOf(uuid).items.length)).replace('{total}', String(itemUuids.length))
    ),
    line('itemsTotal', labels.itemsTotal, (uuid) => money(proposalItemsTotal(proposalOf(uuid)))),
    line('freight', labels.freight, (uuid) => money(proposalOf(uuid).freight)),
    line('discount', labels.discount, (uuid) =>
      proposalOf(uuid).discount ? `− ${money(proposalOf(uuid).discount)}` : money(0)
    ),
    line('total', labels.total, (uuid) => money(proposalTotal(proposalOf(uuid))), true),
    line('delivery', labels.delivery, (uuid) => {
      const days = supplierOf(uuid)?.delivery_days;
      return days !== null && days !== undefined ? labels.days.replace('{value}', String(days)) : '—';
    }),
    line('payment', labels.payment, (uuid) => supplierOf(uuid)?.payment_condition ?? '—'),
    line('validUntil', labels.validUntil, (uuid) => {
      const until = supplierOf(uuid)?.valid_until;
      return until ? formatDate(until) : '—';
    }),
    line(
      'partial',
      <Flex align="center" gap={1}>
        <Text as="span" fontSize="inherit">
          {labels.acceptsPartial}
        </Text>
        <HintIcon label={labels.acceptsPartialHint} />
      </Flex>,
      (uuid) => (
        <Checkbox
          checked={proposalOf(uuid).acceptsPartial}
          onCheckedChange={() => togglePartial(uuid, !proposalOf(uuid).acceptsPartial)}
          disabled={savingPartial !== null || busy}
          aria-label={`${labels.acceptsPartial}: ${proposalOf(uuid).supplier}`}
        >
          {proposalOf(uuid).acceptsPartial ? labels.yes : labels.no}
        </Checkbox>
      )
    ),
    line('items', text.itemsTitle, (uuid) => (
      <Button
        title={expanded === uuid ? labels.hideItems : labels.viewItems}
        action={expanded === uuid ? 'hide' : 'view'}
        variant="outline"
        size="sm"
        type="button"
        onClick={() => {
          setExpanded(expanded === uuid ? null : uuid);
          setSearch('');
        }}
      />
    )),
  ];

  // ---- Conflitos: item cotado por mais de uma proposta aprovada ------------------------------------
  const conflictColumns: SimpleTableColumn[] = [
    { key: 'item', header: text.item },
    { key: 'keep', header: labels.conflictKeep },
    { key: 'leaves', header: labels.conflictLeaves },
  ];
  const conflictRows: SimpleTableRow[] = plan.conflicts.map((conflict) => {
    const options = conflict.keepOptions.map((uuid) => {
      const price = proposalOf(uuid).items.find((row) => row.itemUuid === conflict.itemUuid)?.unitPrice ?? 0;
      return { value: uuid, label: `${nameOf(uuid)} — ${money(price)}` };
    });
    const leaving = conflict.kept ? conflict.proposalUuids.filter((uuid) => uuid !== conflict.kept).map(nameOf) : [];
    return {
      key: conflict.itemUuid,
      cells: {
        item: (
          <Text fontWeight="medium" minW="200px">
            {itemName(conflict.itemUuid)}
          </Text>
        ),
        keep: (
          <Box minW="280px">
            <Select
              name={`keep_${conflict.itemUuid}`}
              options={options}
              value={options.find((option) => option.value === conflict.kept) ?? null}
              onChange={(option) => option && setKeep((current) => ({ ...current, [conflict.itemUuid]: option.value }))}
              placeholder={labels.conflictChoose}
              isDisabled={options.length < 2}
              noClearable
            />
          </Box>
        ),
        leaves: leaving.length ? leaving.join(', ') : '—',
      },
    };
  });

  // ---- Itens da proposta aberta ("Ver itens"), com busca -------------------------------------------
  const open = expanded ? proposals.find((p) => p.uuid === expanded) : undefined;
  const openItems = open
    ? searchGroupItems(
        open.items.map((row) => ({
          uuid: row.itemUuid,
          name: itemName(row.itemUuid),
          quantity: row.quantity,
          amount: row.quantity * row.unitPrice,
          defaultSupplierUuid: null,
        })),
        search
      )
    : [];
  const openColumns: SimpleTableColumn[] = [
    { key: 'item', header: text.item },
    { key: 'quantity', header: text.quantity, align: 'right' },
    { key: 'price', header: labels.unitPrice, align: 'right' },
    { key: 'total', header: labels.total, align: 'right' },
    { key: 'destination', header: labels.destination },
  ];
  const openRows: SimpleTableRow[] = openItems.map((item) => {
    const conflict = plan.conflicts.find((c) => c.itemUuid === item.uuid);
    const isApproved = !!open && approved.includes(open.uuid);
    const leaves = isApproved && !!conflict?.kept && conflict.kept !== open?.uuid;
    return {
      key: item.uuid,
      cells: {
        item: <Text fontWeight="medium">{item.name}</Text>,
        quantity: qty(item.quantity),
        price: money(item.quantity ? item.amount / item.quantity : 0),
        total: money(item.amount),
        destination: !isApproved ? '—' : leaves ? <Text color="orange.600">{labels.leaves}</Text> : labels.inOrder,
      },
    };
  });

  const pendingNames = plan.pendingItemUuids.map(itemName).join(', ');

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.finishTitle}
      subtitle={quotation.code}
      size="form"
      footer={
        <ActionFooter
          info={
            tried && error ? (
              <Text fontSize="sm" color="fg.error">
                {labels.errors[error]}
              </Text>
            ) : null
          }
        >
          <Button title={text.finishCancel} action="cancel" variant="secondary" type="button" onClick={onClose} />
          <Button
            title={
              decision?.route === 'approval' && plan.orders.length > 0
                ? text.finishConfirmApproval
                : text.finishConfirm.replace('{count}', String(plan.orders.length))
            }
            action={decision?.route === 'approval' && plan.orders.length > 0 ? 'send' : 'finish'}
            type="button"
            onClick={confirm}
            loading={busy}
            disabled={busy || !map || blocked || plan.orders.length === 0}
          />
        </ActionFooter>
      }
    >
      {isLoading || !map ? (
        <Flex justify="center" py={8}>
          <Spinner />
        </Flex>
      ) : proposals.length === 0 ? (
        <Text color="fg.muted">{labels.noProposals}</Text>
      ) : (
        <>
          {/* Barra de cobertura, sempre visível (fica presa no topo ao rolar o diálogo). */}
          <Flex
            position="sticky"
            top={0}
            zIndex={2}
            mb={4}
            px={4}
            py={3}
            gap={3}
            align="center"
            justify="space-between"
            wrap="wrap"
            borderWidth="1px"
            borderColor="semanticNeutral.200"
            borderRadius="xl"
            bg="cardBG"
            boxShadow="cardShadow"
            role="status"
            aria-live="polite"
          >
            <Text fontWeight="semibold" color="strongText">
              {labels.coverage
                .replace('{covered}', String(plan.coveredItemUuids.length))
                .replace('{total}', String(itemUuids.length))
                .replace('{orders}', String(plan.orders.length))
                .replace('{value}', money(plan.total))}
            </Text>
            <Button
              title={labels.useSuggestion}
              action="use-suggestion"
              variant="outline"
              type="button"
              onClick={applySuggestion}
              disabled={!suggestion || busy}
            />
          </Flex>

          <SimpleTable columns={columns} rows={rows} ariaLabel={text.finishTitle} />

          {blockedMessage && (
            <ParameterNotice tone="warn">
              <Text fontSize="sm" fontWeight="medium">
                {blockedMessage}
              </Text>
            </ParameterNotice>
          )}

          {plan.conflicts.length > 0 && (
            <Box mt={6}>
              <RequestTabHeader title={labels.conflictsTitle} count={plan.conflicts.length} />
              <SimpleTable columns={conflictColumns} rows={conflictRows} ariaLabel={labels.conflictsTitle} />
            </Box>
          )}

          {open && (
            <Box mt={6}>
              <RequestTabHeader title={labels.itemsOf.replace('{supplier}', open.supplier)} count={open.items.length} />
              <ListToolbar search={search} onSearch={setSearch} searchPlaceholder={labels.itemsSearch} />
              {openRows.length ? (
                <Box maxH="320px" overflowY="auto">
                  <SimpleTable columns={openColumns} rows={openRows} ariaLabel={labels.itemsOf.replace('{supplier}', open.supplier)} />
                </Box>
              ) : (
                <Text color="fg.muted">{labels.itemsEmpty}</Text>
              )}
            </Box>
          )}

          {approved.length > 0 && plan.pendingItemUuids.length > 0 && (
            <Text fontSize="sm" color="orange.600" mt={4} lineClamp="2" title={pendingNames}>
              {labels.pending.replace('{count}', String(plan.pendingItemUuids.length)).replace('{items}', pendingNames)}
            </Text>
          )}

          {routeText && plan.orders.length > 0 && (
            // 02/12: faixa de cotação e caminho pelo TOTAL APROVADO (recalcula a cada marcação). Aviso comum
            // com a Ordem avulsa (`ParameterNotice`).
            <ParameterNotice tone={blocked ? 'warn' : 'ok'}>
              <Text fontSize="sm" mb={1}>
                {quoteBandText}
              </Text>
              <Text fontSize="sm" fontWeight="medium">
                {routeText}
              </Text>
            </ParameterNotice>
          )}
        </>
      )}
    </CustomDialog>
  );
}
