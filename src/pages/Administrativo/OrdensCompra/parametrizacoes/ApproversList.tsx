// src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproversList.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (fusão de Autorizadores com as Parametrizações, decisões do dono de
// 02/12/2026) — lista de APROVADORES (menu Suprimentos › Parametrizações ›
// Aprovadores, `adm-sup-apr`). Substitui Cadastros Base › Pessoas ›
// Autorizadores (`cad-pes-aut`), que sai do menu com o protótipo ligado.
// Colunas: pessoa, fazendas que controla, de quem é encarregado (quantos),
// onde aprova (resumo lido das Alçadas), ordenador de despesas e situação.
// Busca por pessoa ou fazenda; clique na linha abre a ficha (`ApproverForm`).
// Dados de demonstração (`/prototype/purchase-parameters/approvers`).
// Rota `/administrativo/ordens-de-compra/parametros/aprovadores`.
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ContainerGrid } from '@/components/ContainerGrid';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { GlossaryLink } from '@/components/ui/GlossaryLink';
import { PageHeader } from '@/components/ui/PageHeader';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { listOperationTypeOptions, operationTypeQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { filterApprovers } from './approvers';
import { approverPlaces, approverRuleTypes } from './purchaseParameters';
import {
  APPROVER_NEW_PATH,
  approverPath,
  fetchApprovalRules,
  fetchApproverOptions,
  fetchApprovers,
  purchaseParametersQueryKey,
} from './purchaseParametersService';

export default function ApproversList() {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.parameters.approvers;
  const navigate = useNavigate();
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
  const { data: rules = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.approvalRules,
    queryFn: fetchApprovalRules,
  });
  const { data: types = [] } = useQuery({
    queryKey: [operationTypeQueryKey.options],
    queryFn: listOperationTypeOptions,
  });

  const farmName = (uuid: string) => options?.farms.find((f) => f.uuid === uuid)?.description ?? uuid;
  const personName = (uuid: string) => options?.people.find((p) => p.uuid === uuid)?.name ?? uuid;
  const typeName = (uuid: string) => types.find((t) => t.uuid === uuid)?.name ?? uuid;

  // Lista pequena (cadastro de aprovadores): ordena e filtra a cada render, sem memo.
  const rowsData = [...approvers]
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((approver) => ({ ...approver, farm_names: approver.farm_uuids.map(farmName) }));
  const visible = filterApprovers(rowsData, search);

  const columns: SimpleTableColumn[] = [
    { key: 'person', header: text.columns.person },
    { key: 'farms', header: text.columns.farms },
    { key: 'supervises', header: text.columns.supervises },
    { key: 'places', header: text.columns.places },
    { key: 'organizer', header: text.columns.organizer },
    { key: 'status', header: text.columns.status },
  ];

  const rows: SimpleTableRow[] = visible.map((approver) => {
    const places = approverPlaces(rules, approver.user_uuid);
    const ruleTypes = approverRuleTypes(rules, approver.user_uuid).map(typeName);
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
        supervises: approver.supervises.length ? (
          <Box minW="160px">
            <Text>{text.supervisesCount.replace('{count}', String(approver.supervises.length))}</Text>
            <Text fontSize="sm" color="fg.muted" lineClamp="1" title={approver.supervises.map(personName).join(', ')}>
              {approver.supervises.map(personName).join(', ')}
            </Text>
          </Box>
        ) : (
          <Text color="fg.muted">{text.nobody}</Text>
        ),
        places: places.length ? (
          <Text minW="200px" lineClamp="2" title={ruleTypes.join(', ')}>
            {text.placesSummary.replace('{count}', String(places.length)).replace('{types}', ruleTypes.join(', '))}
          </Text>
        ) : (
          <Text color="fg.muted">{text.noPlaces}</Text>
        ),
        organizer: approver.expense_organizer ? text.yes : text.no,
        status: (
          <StatusTag
            size="sm"
            label={approver.active ? text.active : text.inactive}
            color={approver.active ? 'green.600' : 'semanticNeutral.400'}
          />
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
    </ContainerGrid>
  );
}
