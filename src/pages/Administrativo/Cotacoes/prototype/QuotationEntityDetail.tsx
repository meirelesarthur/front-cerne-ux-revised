// src/pages/Administrativo/Cotacoes/prototype/QuotationEntityDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 4) — detalhe da
// COTAÇÃO: etapas do perfil no topo, dados (fazenda, comprador, data, prazo de
// resposta, Operação, perfil), a ORIGEM (link para a Solicitação ou "Cotação
// direta") e as abas:
//   - Fornecedores: a mesma aba de cotações da Solicitação (`RequestQuotationTab`),
//     com o envio da Onda 3 e o mapa de cotações; trabalha pelo uuid do próprio
//     pedido (~~registro de apoio `support_uuid`~~, 02/12/2026);
//   - Itens;
//   - Ordens de compra: as Ordens que a Cotação gerou e os itens em ordem
//     (`itemCoverage`). A Cotação mostra as Ordens; a Ordem mostra a Cotação.
// Rodapé: "Finalizar e gerar ordens" (`FinishQuotationDialog`) e, desde a Onda 5
// (02/12/2026, sobra da Onda 4), "Cancelar cotação" (com justificativa), só
// enquanto não finalizada: a Cotação fica Cancelada e não gera Ordens.
// Onda 6 (02/12/2026): bloco "Faixa de cotação e alçada" (o mínimo de cotações
// respondidas da faixa do valor e quem vai aprovar); "Finalizar e gerar ordens"
// só habilita com o mínimo; acima da aprovação automática a Cotação fica
// "Aguardando aprovação" com os aprovadores da alçada (`QuotationApprovalPanel`).
// Fusão com Autorizadores (02/12/2026): no perfil Completo, antes, "Aguardando
// ciência" com os encarregados do solicitante (`QuotationScienceStage`); a
// Ciência é a etapa de verdade entre Cotação e Aprovação na faixa do topo.
// Decisão do dono (02/12/2026, objeto único): a Cotação é a etapa Cotação do
// pedido — mesmo uuid e código da Solicitação. A Operação vem da Solicitação e
// pode ser trocada enquanto Aberta (ou Em análise). A origem é a etapa
// Solicitação do mesmo pedido (data e solicitante, com link). Finalizada, o
// pedido anda para a Ordem: a tela fica para leitura, com o aviso "Este pedido
// agora está em Ordem de compra" (`StageNotice`), e a aba das Ordens mostra o
// pedido e os filhos por fornecedor ("0022-2"…).
// 29/12/2026 (front oficial): ~~a operação trocava no cabeçalho~~, agora é "Corrigir operação" por item
// (`EditItemOperationDialog`); "Itens pendentes" (`PendingItemsBlock`) com as três saídas dos itens que ficaram sem
// fornecedor; "Nova rodada de cotação" no rodapé, quando a regra libera; o item diz para onde foi (nova rodada,
// encerrado ou em aprovação) e a aba das Ordens mostra em qual ordem cada item saiu. O endereço aceita
// `?acao=nova-rodada` (abre o diálogo, vindo da lista) e `?aba=mapa` (rola até o mapa de propostas).
// Rota `/administrativo/ordens-de-compra/cotacoes/:uuid`.
// -----------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { IconButtonTable } from '@/components/IconButtonTable';
import { FormContainer } from '@/components/Layout/FormContainer';
import { Icon } from '@/components/ui/Icon';
import {
  SimpleTable,
  type SimpleTableColumn,
  type SimpleTableRow,
} from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { columnsForm } from '@/constants/coluns-form';

import { PrototypeJustifyDialog } from '../../Solicitacao/prototype/PrototypeOrderActions';
import {
  CodeLink,
  ProcessParty,
  ProcessStepsBar,
} from '../../Solicitacao/prototype/PurchaseOrderProcessBar';
import { quotationSteps } from '../../Solicitacao/prototype/purchaseOrderSteps';
import { StageNotice } from '../../Solicitacao/prototype/StageNotice';
import { RequestQuotationTab } from '../../Solicitacao/RequestQuotationTab';
import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import {
  purchaseOrderEntityPath,
  purchaseOrderStatusColor,
} from '../../OrdensCompra/prototype/purchaseOrderEntity';

import { EditItemOperationDialog } from './EditItemOperationDialog';
import { FinishQuotationDialog } from './FinishQuotationDialog';
import { PendingItemsBlock } from './PendingItemsBlock';
import {
  QuotationApprovalRound,
  QuotationAwardedSection,
  QuotationParametersBlock,
  QuotationScienceStage,
} from './QuotationApprovalPanel';
import { QuotationProposalsOverview } from './QuotationProposalsOverview';
import {
  cancelQuotation,
  fetchQuotation,
  QUOTATION_ENTITY_PATH,
  type QuotationEntityItem,
  quotationEntityPath,
  quotationEntityQueryKey,
  requestViewPath,
} from './quotationEntity';
import {
  canCancelQuotation,
  canFinishQuotation,
  legacyRequestStatusOf,
  quotationStatusColor,
} from './quotationEntityRules';
import { RequoteDialog } from './RequoteDialog';

const qty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** Pedidos da lista e de atalhos: `?acao=nova-rodada` e `?aba=mapa`, os mesmos do front oficial. */
const ACTION_PARAM = 'acao';
const TAB_PARAM = 'aba';

type QuotationTab = 'suppliers' | 'items' | 'orders';

export default function QuotationEntityDetail() {
  const { languageGB } = useLanguage();
  const form = languageGB.requestPurchases.requestPurchase.form;
  const text = form.prototype.quotationEntity;
  const flow = form.prototype.quotationFlow;
  const { uuid = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<QuotationTab>('suppliers');
  const [finishOpen, setFinishOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [requoteOpen, setRequoteOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<QuotationEntityItem | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: quotationEntityQueryKey.detail(uuid),
    queryFn: () => fetchQuotation(uuid),
    enabled: !!uuid,
  });

  // Pedido do endereço: abre a nova rodada (só se a regra liberar) ou rola até o mapa de propostas, uma vez, e tira o
  // parâmetro (voltar não reabre).
  const action = searchParams.get(ACTION_PARAM);
  const tabParam = searchParams.get(TAB_PARAM);
  useEffect(() => {
    if (!data || (!action && !tabParam)) return;
    if (action === 'nova-rodada' && data.can?.requote) setRequoteOpen(true);
    if (tabParam === 'mapa') mapRef.current?.scrollIntoView?.({ block: 'start' });
    setSearchParams(
      (params) => {
        params.delete(ACTION_PARAM);
        params.delete(TAB_PARAM);
        return params;
      },
      { replace: true }
    );
  }, [data, action, tabParam, setSearchParams]);

  if (isLoading || !data) {
    return (
      <Flex justify="center" py={16}>
        <Spinner />
      </Flex>
    );
  }

  // 29/12/2026 (front oficial): a operação corrige por item, com a cotação aberta (Aberta ou Em análise).
  const operationEditable =
    data.stage === 'cotacao' && (data.status === 'aberta' || data.status === 'em_analise');
  const itemName = (item: QuotationEntityItem) => item.product ?? item.description;
  /** Para onde foi o item que não está em ordem: nova rodada (com link), encerrado sem compra ou em aprovação. */
  const itemNote = (item: QuotationEntityItem) => {
    if (item.in_approval) {
      return (
        <Text fontSize="sm" fontWeight="medium" color="orange.600">
          {flow.detail.itemInApproval.replace('{provider}', item.in_approval)}
        </Text>
      );
    }
    if (item.round) {
      return (
        <CodeLink to={quotationEntityPath(item.round.uuid)}>
          {flow.detail.itemMovedTo.replace('{code}', item.round.code)}
        </CodeLink>
      );
    }
    if (item.closed) {
      return (
        <Text fontSize="sm" color="fg.muted">
          {flow.detail.itemCanceled.replace('{reason}', item.closed.reason)}
        </Text>
      );
    }
    return null;
  };

  const itemColumns: SimpleTableColumn[] = [
    { key: 'index', header: '#' },
    { key: 'item', header: text.item },
    { key: 'operation', header: text.operation },
    { key: 'quantity', header: text.quantity, align: 'right' },
  ];
  const itemRows: SimpleTableRow[] = data.items.map((item, index) => {
    const gone = !!item.round || !!item.closed;
    return {
      key: item.uuid,
      cells: {
        index: <Text color="fg.muted">{index + 1}</Text>,
        item: (
          <Box minW="220px">
            <Text
              fontWeight="medium"
              color={gone ? 'fg.muted' : undefined}
              textDecoration={gone ? 'line-through' : undefined}
            >
              {itemName(item)}
            </Text>
            {item.product && item.product !== item.description && (
              <Text fontSize="sm" color="fg.muted">
                {item.description}
              </Text>
            )}
            {itemNote(item)}
          </Box>
        ),
        operation: (
          <Flex align="center" gap={1}>
            <Text>{(item.operation ?? data.operation)?.name ?? '—'}</Text>
            {operationEditable && !gone && (
              <IconButtonTable
                aria-label={`${flow.detail.editItemOperation.button}: ${itemName(item)}`}
                mensegerTooltip={flow.detail.editItemOperation.button}
                size="sm"
                variant="ghost"
                type="button"
                onClick={() => setEditingItem(item)}
              >
                <Icon name="edit" size="sm" />
              </IconButtonTable>
            )}
          </Flex>
        ),
        quantity: qty(item.quantity),
      },
    };
  });

  const orderColumns: SimpleTableColumn[] = [
    { key: 'code', header: flow.detail.ordersCode },
    { key: 'provider', header: text.orderProvider },
    { key: 'items', header: text.orderItems, align: 'right' },
    { key: 'total', header: text.orderTotal, align: 'right' },
    { key: 'status', header: text.orderStatus },
  ];
  const orderRows: SimpleTableRow[] = data.orders.map((order) => ({
    key: order.uuid,
    cells: {
      code: <CodeLink to={purchaseOrderEntityPath(order.uuid)}>{order.code}</CodeLink>,
      provider: order.provider.name,
      items: order.items.length,
      total: <Text fontWeight="semibold">{formatCurrencyBRL(order.total)}</Text>,
      status: (
        <StatusTag
          size="sm"
          label={order.status_label}
          color={purchaseOrderStatusColor(order.status)}
        />
      ),
    },
  }));

  // Itens em ordem (29/12/2026, front oficial): se alguém cotou e em qual ordem o item saiu. ~~Quantidades cotada, em
  // ordem e sem ordem (`itemCoverage`)~~: o item vai inteiro para uma ordem só.
  const coverageColumns: SimpleTableColumn[] = [
    { key: 'item', header: flow.detail.coverageItem },
    { key: 'quoted', header: flow.detail.coverageQuoted },
    { key: 'ordered', header: flow.detail.coverageOrdered },
  ];
  const coverageRows: SimpleTableRow[] = data.items.map((item) => {
    const order = data.orders.find((o) => o.items.some((row) => row.request_item_uuid === item.uuid));
    return {
      key: item.uuid,
      cells: {
        item: itemName(item),
        quoted: item.priced ? flow.detail.yes : flow.detail.no,
        ordered: order ? <CodeLink to={purchaseOrderEntityPath(order.uuid)}>{order.code}</CodeLink> : '—',
      },
    };
  });

  // Aberta ou Em análise: ainda pode ser finalizada (com resposta e o mínimo da faixa).
  const awaitingFinish =
    (data.status === 'aberta' || data.status === 'em_analise') && data.answered > 0;

  const tabs: { key: QuotationTab; label: string; count?: number }[] = [
    { key: 'suppliers', label: text.suppliersTitle, count: data.invited },
    { key: 'items', label: text.itemsTitle, count: data.items.length },
    { key: 'orders', label: text.ordersTitle, count: data.orders.length },
  ];

  return (
    <FormContainer
      title={`${text.detailTitle} ${data.code}`}
      subtitle={text.detailSubtitle}
      headerActions={
        <StatusTag label={text.statuses[data.status]} color={quotationStatusColor(data.status)} />
      }
      footer={
        <>
          {/* 08/12/2026 (padrão de rodapé): perigo à esquerda do grupo, principal na ponta direita. */}
          {canCancelQuotation(data) && (
            <Button
              title={text.cancelButton}
              action="cancel"
              variant="outline_danger"
              type="button"
              onClick={() => setCancelOpen(true)}
            />
          )}
          <Button
            title={text.back}
            action="back"
            variant="secondary"
            type="button"
            onClick={() => navigate(QUOTATION_ENTITY_PATH)}
          />
          {data.can?.requote && (
            <Button
              title={flow.requote.title}
              variant="outline"
              type="button"
              onClick={() => setRequoteOpen(true)}
            />
          )}
          {/* Regra vigente de 02/12: o mínimo de cotações é o da faixa do TOTAL ESCOLHIDO, então o
              diálogo é quem decide (e bloqueia); o bloco "Faixa de cotação e alçada" só estima.
              ~~Desabilitado pelo mínimo da faixa do melhor preço de cada item (Onda 6).~~ */}
          {awaitingFinish && (
            <Button
              title={text.finishButton}
              action="finish"
              type="button"
              onClick={() => setFinishOpen(true)}
              disabled={!canFinishQuotation(data)}
            />
          )}
        </>
      }
    >
      {/* 02/12/2026 (objeto único): finalizada, o pedido anda para a Ordem — aqui fica para leitura. */}
      {data.stage !== 'cotacao' && <StageNotice stage={data.stage} uuid={data.uuid} />}
      <ProcessStepsBar
        steps={quotationSteps(data.status, data.flow_profile, {
          scienceSkipped: data.science_skipped,
        })}
        ariaLabel={text.stepsAriaLabel}
        parties={
          <>
            <ProcessParty label={text.buyer} value={data.buyer?.name} empty="—" />
            <ProcessParty
              label={text.columns.answered}
              value={text.answeredOf
                .replace('{answered}', String(data.answered))
                .replace('{invited}', String(data.invited))}
              empty="—"
            />
          </>
        }
      />

      {/* 29/12/2026 (front oficial): itens sem fornecedor logo abaixo das etapas, em destaque. */}
      <PendingItemsBlock quotation={data} onRequote={() => setRequoteOpen(true)} />

      <RequestTabHeader title={text.generalTitle} />
      <SimpleGrid columns={columnsForm.threeColumns} columnGap={5} rowGap={6}>
        <InputReadOnly label={text.description} value={data.description} />
        <InputReadOnly label={text.farm} value={data.farm.description} />
        {/* ~~Trocava aqui enquanto aberta (02/12/2026)~~: desde 29/12/2026, "Corrigir operação" é por item. */}
        <InputReadOnly label={text.operation} value={data.operation?.name ?? '—'} />
        <InputReadOnly label={text.date} value={formatDate(data.date)} />
        <InputReadOnly
          label={text.deadline}
          value={data.deadline ? formatDate(data.deadline) : text.noDeadline}
        />
        <InputReadOnly label={text.profile} value={form.statusBar.profiles[data.flow_profile]} />
        {data.status === 'cancelada' && data.cancel_note && (
          <InputReadOnly label={text.cancelNote} value={data.cancel_note} />
        )}
      </SimpleGrid>

      {/* "Cada um mostra só o passo anterior": a Cotação mostra a etapa Solicitação do mesmo pedido
          (02/12/2026: mesmo código; o link abre a Solicitação para leitura, com o aviso da etapa atual). */}
      <Box mt={8}>
        <RequestTabHeader title={text.originTitle} />
        {data.round_of ? (
          // 08/12/2026: nova rodada de cotação — os itens que nenhuma proposta aprovada do pai cobriu.
          <Flex gap={2} align="baseline" wrap="wrap">
            <Text>{text.proposals.roundOf}</Text>
            <CodeLink to={quotationEntityPath(data.round_of.uuid)}>{data.round_of.code}</CodeLink>
          </Flex>
        ) : data.origin ? (
          <Flex gap={2} align="baseline" wrap="wrap">
            <Text>{text.originFrom}</Text>
            <CodeLink to={requestViewPath(data.origin.uuid)}>{data.origin.code}</CodeLink>
            <Text color="fg.muted">
              —{' '}
              {text.originRequest
                .replace('{date}', data.origin.date ? formatDate(data.origin.date) : '—')
                .replace('{requester}', data.origin.requester?.name ?? '—')}
            </Text>
          </Flex>
        ) : (
          <RequestTabEmpty>{text.originDirect}</RequestTabEmpty>
        )}
      </Box>

      {/* Onda 6 (02/12): quantas cotações a faixa exige e a alçada que vai aprovar; depois de
          finalizar acima da aprovação automática, os aprovadores e as decisões. */}
      {(data.status === 'aberta' || data.status === 'em_analise') && (
        <QuotationParametersBlock quotation={data} />
      )}
      {/* 08/12/2026 (dono): cotando, as propostas lado a lado e o preço por item (só leitura). */}
      <Box ref={mapRef}>
        <QuotationProposalsOverview quotation={data} />
      </Box>
      {/* 08/12/2026 (dono): na ciência e na aprovação, o que está sendo aprovado, com os valores. */}
      <QuotationAwardedSection quotation={data} />
      {/* 02/12: ciência do encarregado do solicitante (perfil Completo), antes da aprovação. */}
      <QuotationScienceStage quotation={data} />
      <QuotationApprovalRound quotation={data} onDecided={() => setTab('orders')} />

      <Box mt={8}>
        {/* @ts-ignore - custom variant (mesmo uso da Solicitação) */}
        <Tabs.Root
          value={tab}
          onValueChange={(details: { value: string }) => setTab(details.value as QuotationTab)}
          variant="outline"
        >
          {/* @ts-ignore */}
          <Tabs.List>
            {tabs.map((t) => (
              // @ts-ignore
              <Tabs.Trigger key={t.key} value={t.key}>
                {t.count ? `${t.label} (${t.count})` : t.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {/* @ts-ignore */}
          <Tabs.Content value="suppliers">
            {/* Mesma aba da Solicitação, pelo uuid do próprio pedido (02/12/2026, objeto único; ~~registro
                de apoio~~): envio (Onda 3), mapa e respostas. */}
            <RequestQuotationTab
              requestPurchaseUuid={data.uuid}
              requestPurchaseStatus={legacyRequestStatusOf(data.status)}
              requestPurchaseCode={data.code}
              requestPurchaseDescription={data.description}
              requestPurchaseFarmDescription={data.farm.description}
              itemsLocked={data.status !== 'aberta' && data.status !== 'em_analise'}
            />
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="items">
            <Box pt={4}>
              <SimpleTable columns={itemColumns} rows={itemRows} ariaLabel={text.itemsTitle} />
            </Box>
          </Tabs.Content>
          {/* @ts-ignore */}
          <Tabs.Content value="orders">
            <Box pt={4}>
              {data.orders.length ? (
                <>
                  <SimpleTable
                    columns={orderColumns}
                    rows={orderRows}
                    ariaLabel={text.ordersTitle}
                  />
                  {/* 08/12/2026: as novas rodadas de cotação desta (desde 29/12/2026, abertas pelo comprador). */}
                  {(data.next_rounds ?? [])
                    .filter((round) => round.stage === 'cotacao')
                    .map((round) => (
                      <Flex key={round.uuid} gap={2} align="baseline" wrap="wrap" mt={4}>
                        <Text fontWeight="medium">{text.proposals.nextRound}</Text>
                        <CodeLink to={quotationEntityPath(round.uuid)}>{round.code}</CodeLink>
                        <Text color="fg.muted">
                          —{' '}
                          {text.proposals.nextRoundItems.replace(
                            '{count}',
                            String(round.items_count)
                          )}
                        </Text>
                      </Flex>
                    ))}
                  <Box mt={6}>
                    <RequestTabHeader title={text.coverageTitle} />
                    <SimpleTable
                      columns={coverageColumns}
                      rows={coverageRows}
                      ariaLabel={text.coverageTitle}
                    />
                  </Box>
                </>
              ) : (
                <RequestTabEmpty>{text.noOrders}</RequestTabEmpty>
              )}
            </Box>
          </Tabs.Content>
        </Tabs.Root>
      </Box>

      <FinishQuotationDialog
        isOpen={finishOpen}
        onClose={() => setFinishOpen(false)}
        quotation={data}
        onDone={() => setTab('orders')}
        onOpenRequote={() => setRequoteOpen(true)}
      />
      <RequoteDialog isOpen={requoteOpen} onClose={() => setRequoteOpen(false)} quotation={data} />
      <EditItemOperationDialog quotation={data} item={editingItem} onClose={() => setEditingItem(null)} />
      {/* Onda 5: cancelar com confirmação e justificativa; a lista e o detalhe recarregam juntos. */}
      <PrototypeJustifyDialog
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title={text.cancelTitle}
        description={text.cancelDescription}
        onConfirm={async (justify) => {
          await cancelQuotation(uuid, justify);
          await queryClient.invalidateQueries({ queryKey: quotationEntityQueryKey.list });
        }}
      />
    </FormContainer>
  );
}
