// src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproversList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (fusão de Autorizadores com as Parametrizações, decisões do dono de
// 02/12/2026) — lista de APROVADORES (menu Suprimentos › Parametrizações ›
// Aprovadores, `adm-sup-apr`). Substitui Cadastros Base › Pessoas ›
// Autorizadores (`cad-pes-aut`), que sai do menu com o protótipo ligado.
// Colunas (29/12/2026, front oficial): pessoa, fazendas que controla, ordenador
// de despesas e situação, com Abrir e Excluir na linha. ~~De quem é encarregado
// e onde aprova~~ ficam só na ficha.
// Busca por pessoa ou fazenda; clique na linha abre a ficha (`ApproverForm`).
// Dados de demonstração (`/prototype/purchase-parameters/approvers`).
// Rota `/administrativo/ordens-de-compra/parametros/aprovadores`.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { Icon } from '@/components/ui/Icon';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { PageHeader } from '@/components/ui/PageHeader';
import { toaster } from '@/components/ui/toaster';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { type Approver, filterApprovers, requestersLeftWithoutSupervisor } from './approvers';
import {
  APPROVER_NEW_PATH,
  approverPath,
  deleteApprover,
  fetchApproverOptions,
  fetchApprovers,
  purchaseParametersQueryKey,
} from './purchaseParametersService';

export default function ApproversList() {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.parameters.approvers;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const [search, setSearch] = useState('');

  const { data: approvers = [], isLoading } = useQuery({
    queryKey: purchaseParametersQueryKey.approvers,
    queryFn: fetchApprovers,
  });
  const { data: options } = useQuery({
    queryKey: purchaseParametersQueryKey.approverOptions,
    queryFn: fetchApproverOptions,
  });
  const [toDelete, setToDelete] = useState<Approver | null>(null);
  const [deleting, setDeleting] = useState(false);

  const farmName = (uuid: string) => options?.farms.find((f) => f.uuid === uuid)?.description ?? uuid;
  const personName = (uuid: string) => options?.people.find((p) => p.uuid === uuid)?.name ?? uuid;

  // Lista pequena (cadastro de aprovadores): ordena e filtra a cada render, sem memo.
  const rowsData = [...approvers]
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((approver) => ({ ...approver, farm_names: approver.farm_uuids.map(farmName) }));
  const visible = filterApprovers(rowsData, search);

  const columns: SimpleTableColumn[] = [
    { key: 'person', header: text.columns.person },
    { key: 'farms', header: text.columns.farms },
    { key: 'organizer', header: text.columns.organizer },
    { key: 'status', header: text.columns.status },
    { key: 'actions', header: text.columns.actions, align: 'right', stickyEnd: true },
  ];

  // Quem fica sem encarregado se a pessoa sair (mesmo aviso da ficha).
  const orphans = toDelete
    ? requestersLeftWithoutSupervisor(
        approvers,
        approvers.filter((a) => a.user_uuid !== toDelete.user_uuid)
      ).map(personName)
    : [];

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteApprover(toDelete.user_uuid);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseParametersQueryKey.approvers }),
        // O encarregado e as fazendas mudam a ciência e a alçada das Cotações (como na ficha).
        queryClient.invalidateQueries({ queryKey: ['prototype-quotations'] }),
      ]);
      toaster.success({ title: text.deleted });
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.notFound });
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  const rows: SimpleTableRow[] = visible.map((approver) => {
    return {
      key: approver.user_uuid,
      cells: {
        person: (
          <Text fontWeight="medium" minW="160px">
            {approver.name}
          </Text>
        ),
        farms: (
          <Text minW="160px" lineClamp="2" title={approver.farm_names.join(', ')}>
            {approver.farm_names.join(', ') || '—'}
          </Text>
        ),
        organizer: approver.expense_organizer ? text.yes : text.no,
        status: (
          <StatusTag
            size="sm"
            label={approver.active ? text.active : text.inactive}
            color={approver.active ? 'green.600' : 'semanticNeutral.400'}
          />
        ),
        actions: (
          // A linha abre a ficha: o clique no menu não pode chegar nela.
          <Flex justify="flex-end" onClick={(event) => event.stopPropagation()}>
            <Actions size="sm">
              <Actions.Item
                icon={<Icon name={can('request-authorizers_edit') ? 'edit' : 'view'} size="sm" />}
                onClick={() => navigate(approverPath(approver.user_uuid))}
              >
                {text.open}
              </Actions.Item>
              {can('request-authorizers_delete') && (
                <>
                  <Actions.Separator />
                  <Actions.Item
                    icon={<Icon name="delete" size="sm" />}
                    tone="danger"
                    onClick={() => setToDelete(approver)}
                  >
                    {text.delete}
                  </Actions.Item>
                </>
              )}
            </Actions>
          </Flex>
        ),
      },
    };
  });

  return (
    <ContainerGrid>
      <Flex mb={2} justify="space-between" align="flex-start" gap={4} wrap="wrap">
        <PageHeader title={text.listTitle} description={text.listSubtitle} count={visible.length} />
        <Flex gap={4} align="center">
          {/* Onda F1 da fila fiscal (02/12/2026): glossário "O que significa?" (ESP-07, aceite 4). */}
          {FISCAL_PROTOTYPE && <GlossaryLink />}
          {can('request-authorizers_create') && (
            <Button title={text.newButton} type="button" onClick={() => navigate(APPROVER_NEW_PATH)} />
          )}
        </Flex>
      </Flex>
      <ListToolbar search={search} onSearch={setSearch} searchPlaceholder={text.searchPlaceholder} />
      <Box mt={3}>
        {isLoading ? (
          <Flex justify="center" py={10}>
            <Spinner />
          </Flex>
        ) : rows.length ? (
          <SimpleTable
            columns={columns}
            rows={rows}
            ariaLabel={text.listTitle}
            onRowClick={(userUuid) => navigate(approverPath(userUuid))}
          />
        ) : (
          <Text color="fg.muted" py={6} textAlign="center">
            {text.empty}
          </Text>
        )}
      </Box>
      <DeleteConfirmDialog
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        isLoading={deleting}
        title={`${text.delete}: ${toDelete?.name ?? ''}`}
        description={text.deleteText}
        warningText={orphans.length ? text.orphanWarning.replace('{names}', orphans.join(', ')) : ''}
        hideQuestionMark
        tone="danger"
      />
    </ContainerGrid>
  );
}
