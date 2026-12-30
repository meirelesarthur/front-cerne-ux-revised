// src/pages/BaseRegistrations/TaxReform/shared/TaxReformListPanel.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma (porte do front oficial, ajustes fiscais 18-21/12/2026) — a lista de UMA tabela, igual para as
// oito telas, com o kit do ux-revised:
//   - `ListToolbar`: busca, filtros próprios da tabela (texto ou lista), situação e [Todas | Só o que alterei | O padrão
//     mudou (n)] (`SegmentedControl`); à direita "Adotar o padrão em todas" e "Nova linha";
//   - `SimpleTable`: uma linha por registro, campos na ordem do ERP; texto longo QUEBRA LINHA com largura máxima de
//     360px (o texto completo segue no `title`), como no oficial (item 9 do documento de 18-21/12);
//   - origem da linha (`Badge`), situação (`StatusTag`) e as ações da linha no menu `Actions` (Alterar, Ativar ou
//     Inativar, Ver diferença, Adotar o padrão, Histórico da linha e as extras da tela);
//   - filtros e paginação do SERVIDOR; resumo "1 a 25 de 40" e Anterior/Próxima.
// Quem só consulta (`tax-reform_edit` ausente) não vê nenhuma ação de gravar; comparar segue aberto. Cópia da empresa
// ainda não pronta (`meta.copy.status` ≠ `ready` ou 409): aviso C-16 e edição desligada.
// Estados: carregando, erro (tentar de novo), sem acesso, cópia não pronta, vazio, vazio com filtro, lista.
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';

import { Actions } from '@/components/Action';
import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { FormSection } from '@/components/FormSection';
import { Input } from '@/components/Form/Input';
import { Select } from '@/components/Form/Select';
import { QueryErrorState } from '@/components/QueryErrorState';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { HintIcon } from '@/components/ui/HintIcon';
import { Icon } from '@/components/ui/Icon';
import type { IconName } from '@/components/ui/Icon';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SimpleTable, type SimpleTableColumn } from '@/components/ui/SimpleTable';

import type { TaxReformListParams, TaxReformRow, TaxReformRowState, TaxReformStatus } from '@/@types/v2/TaxReform';

import { TaxReformAdoptDialog, TaxReformDiffDialog, TaxReformStatusDialog } from './TaxReformDialogs';
import { isCopyNotReadyError, isForbiddenError } from './taxReformErrors';
import { isFieldUnused, readFieldValue, type TaxReformField, type TaxReformResourceConfig } from './taxReformFields';
import { formatFieldValue } from './taxReformFormat';
import { TaxReformHistory } from './TaxReformHistory';
import { OriginBadge, StatusBadge } from './TaxReformMarks';
import { TaxReformRowDialog, type TaxReformRowDialogProps } from './TaxReformRowDialog';
import { useTaxReformList } from './useTaxReform';
import { useTaxReformContext } from './useTaxReformContext';

const DEBOUNCE_MS = 300;
/** Texto longo quebra linha a partir desta largura (item 9 do documento de 18-21/12). */
const LONG_TEXT_MAX_W = '360px';

export interface TaxReformFilterField {
  /** Nome do parâmetro de lista (`year`, `uf`, `ibge_code`, `ncm`...). */
  name: string;
  label: string;
  placeholder?: string;
  maxLength?: number;
  /** Com opções, o filtro é uma lista; sem, é texto. A primeira opção (valor vazio) = todas. */
  options?: { value: string; label: string }[];
}

/** Ação extra de uma linha, no mesmo menu das ações padrão (ex.: "Abrir as regras de escolha do par"). */
export interface TaxReformRowAction {
  key: string;
  label: string;
  icon: IconName;
  onClick: () => void;
}

export interface TaxReformListPanelProps {
  config: TaxReformResourceConfig;
  /** Título da seção (quando a tela tem mais de uma tabela). */
  heading?: string;
  /** Texto de apoio sob o título. */
  note?: string;
  extraFilters?: TaxReformFilterField[];
  pageSize?: number;
  /** Linha escolhida (a tela mostra o detalhe dela abaixo, como as classes e os CST ligados). */
  selectedUuid?: string | null;
  onSelectRow?: (row: TaxReformRow) => void;
  /** Linha que não pode ser inativada (ex.: a do ano da alíquota): some a ação de situação. */
  isProtectedRow?: (row: TaxReformRow) => boolean;
  /** Campos travados ao alterar esta linha, além da chave. */
  lockedFieldsFor?: (row: TaxReformRow) => string[];
  /** Ações extras de cada linha, antes das padrão. */
  rowExtraActions?: (row: TaxReformRow) => TaxReformRowAction[];
  /** Parâmetros que valem sempre na lista (o par CST x classe das listas da 5110). */
  fixedParams?: Record<string, string>;
  /** Conteúdo extra do passo de confirmação da gravação. */
  confirmExtra?: TaxReformRowDialogProps['confirmExtra'];
  /** Esconde a nota "Ainda não usado pelo Cerne" nos cabeçalhos (a tela já diz isso uma vez, como no Crédito presumido). */
  hideUnusedInHeader?: boolean;
  testId?: string;
}

type RowStateFilter = 'all' | 'changed' | 'default_changed';

const nextStatusTarget = (status: TaxReformStatus): TaxReformStatus => (status === 'active' ? 'inactive' : 'active');

export function TaxReformListPanel({
  config,
  heading,
  note,
  extraFilters = [],
  pageSize = 25,
  selectedUuid,
  onSelectRow,
  isProtectedRow,
  lockedFieldsFor,
  rowExtraActions,
  fixedParams,
  confirmExtra,
  hideUnusedInHeader,
  testId = `tax-reform-panel-${config.resource}`,
}: TaxReformListPanelProps) {
  const { text, canEdit, format } = useTaxReformContext();

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [rowState, setRowState] = useState<RowStateFilter>('all');
  const [status, setStatus] = useState<TaxReformStatus | ''>('');
  const [extra, setExtra] = useState<Record<string, string>>({});

  const [editing, setEditing] = useState<{ row: TaxReformRow | null } | null>(null);
  const [statusAction, setStatusAction] = useState<{ row: TaxReformRow; target: TaxReformStatus } | null>(null);
  const [diffRow, setDiffRow] = useState<TaxReformRow | null>(null);
  const [historyRow, setHistoryRow] = useState<TaxReformRow | null>(null);
  const [adopt, setAdopt] = useState<{ row: TaxReformRow | null } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const params: TaxReformListParams = { page, per_page: pageSize };
  if (config.defaultOrder) params.order = config.defaultOrder;
  if (search) params.search = search;
  if (rowState !== 'all') params.row_state = rowState;
  if (status) params.status = status;
  Object.entries(extra).forEach(([name, value]) => {
    if (value.trim()) params[name] = value.trim();
  });
  if (fixedParams) Object.assign(params, fixedParams);

  const list = useTaxReformList(config.resource, params);
  const data = list.data;
  const forbidden = isForbiddenError(list.error);
  const copyBlocked = isCopyNotReadyError(list.error);
  const copyStatus = data?.copy?.status;
  const copyNotReady = copyBlocked || (!!copyStatus && copyStatus !== 'ready');
  const canWrite = canEdit && !copyNotReady;

  const unused = data?.unusedFields ?? config.fallbackUnused ?? [];
  const law = data?.lawFields ?? config.fallbackLaw ?? [];
  const changedCount = data?.counts?.default_changed ?? 0;
  const filtersActive = !!search || rowState !== 'all' || !!status || Object.values(extra).some((v) => v.trim());

  const fieldColumns = config.fields.filter((field) => field.inColumn !== false);
  const showStatus = config.showStatus !== false;
  const originText = text.origin as Record<TaxReformRowState, string>;
  const statusText = text.status as Record<TaxReformStatus, string>;

  function changeFilter(update: () => void) {
    update();
    setPage(1);
  }

  const isNumeric = (field: TaxReformField) => field.kind === 'percent' || field.kind === 'integer';
  // Refino de 22/12/2026: código e texto curto (chave ou até 20 caracteres, ex.: o Id da classe "000001") não quebram
  // linha; antes a coluna estreita partia o código em duas linhas ("0000" / "01").
  const isLongText = (field: TaxReformField) =>
    field.kind === 'textarea' || (field.kind === 'text' && !field.key && (field.maxLength ?? Infinity) > 20);

  function header(field: TaxReformField): ReactNode {
    const unusedField = !hideUnusedInHeader && isFieldUnused(field, unused);
    if (!unusedField) return field.label;
    // Refino de 22/12/2026: no cabeçalho da lista, "Ainda não usado pelo Cerne" vira hint ao lado do rótulo (a nota
    // em texto repetida em quase todas as colunas deixava o cabeçalho com 3 a 4 linhas e alargava a tabela). No
    // diálogo de alterar a nota continua escrita (`TaxReformRowDialog`).
    return (
      <Flex
        as="span"
        align="center"
        justify={isNumeric(field) ? 'flex-end' : 'flex-start'}
        gap={1}
        data-testid={`col-${field.name}`}
      >
        {field.label}
        <HintIcon label={text.notUsed} />
      </Flex>
    );
  }

  const columns: SimpleTableColumn[] = [
    ...fieldColumns.map((field, index) => ({
      key: field.name,
      header: header(field),
      align: field.align ?? (isNumeric(field) ? ('right' as const) : ('left' as const)),
      minWidth: field.minWidth,
      // Refino de 22/12/2026: a primeira coluna (o código) fica fixa ao rolar as tabelas largas na horizontal.
      sticky: index === 0,
    })),
    ...(showStatus ? [{ key: '__status', header: text.columns.status }] : []),
    { key: '__origin', header: text.columns.origin },
    // Refino de 22/12/2026 (R3): as tabelas largas (Classe tributária, Classificação do destinatário) ainda rolam em
    // 1280px com o menu secundário aberto; o menu da linha fica preso à direita (`stickyEnd`), sempre à mão.
    { key: '__actions', header: '', align: 'right' as const, stickyEnd: true },
  ];

  function rowActions(row: TaxReformRow) {
    const protectedRow = isProtectedRow?.(row) ?? false;
    const hasStandard = row.row_state !== 'created';
    const canAdoptRow = canWrite && (row.row_state === 'default_changed' || row.row_state === 'customized');
    const extras = rowExtraActions?.(row) ?? [];
    const label = config.rowLabel(row);
    return (
      <Flex justify="flex-end" onClick={(event) => event.stopPropagation()} data-testid={`row-actions-${row.uuid}`}>
        <Actions size="sm" tooltipLabel={`${text.actions.rowActions}: ${label}`}>
          {extras.map((action) => (
            <Actions.Item key={action.key} icon={<Icon name={action.icon} />} onClick={action.onClick}>
              {action.label}
            </Actions.Item>
          ))}
          {canWrite && (
            <Actions.Item icon={<Icon name="edit" />} onClick={() => setEditing({ row })}>
              {text.actions.edit}
            </Actions.Item>
          )}
          {canWrite && showStatus && !protectedRow && (
            <Actions.Item
              icon={<Icon name={row.status === 'active' ? 'deactivate' : 'activate'} />}
              onClick={() => setStatusAction({ row, target: nextStatusTarget(row.status) })}
            >
              {row.status === 'active' ? text.actions.deactivate : text.actions.activate}
            </Actions.Item>
          )}
          {hasStandard && (
            <Actions.Item icon={<Icon name="git-compare" />} onClick={() => setDiffRow(row)}>
              {text.actions.compare}
            </Actions.Item>
          )}
          {canAdoptRow && (
            <Actions.Item icon={<Icon name="undo" />} onClick={() => setAdopt({ row })}>
              {text.actions.adopt}
            </Actions.Item>
          )}
          <Actions.Item icon={<Icon name="clock" />} onClick={() => setHistoryRow(row)}>
            {text.actions.history}
          </Actions.Item>
        </Actions>
      </Flex>
    );
  }

  function cell(field: TaxReformField, row: TaxReformRow, first: boolean): ReactNode {
    const raw = readFieldValue(field, row);
    // Vazio com valor efetivo (ex.: início da vigência = 01/01 do ano): mostra o efetivo apagado.
    const effective = raw === null || raw === undefined || raw === '' ? (field.emptyText?.(row) ?? null) : null;
    const shown = effective ?? formatFieldValue(field, raw, format);
    const long = isLongText(field);
    const content = (
      <Text
        as="span"
        display="block"
        maxW={long ? LONG_TEXT_MAX_W : undefined}
        whiteSpace={long ? 'normal' : 'nowrap'}
        wordBreak={long ? 'break-word' : undefined}
        title={long ? String(raw ?? '') : undefined}
        fontWeight={first ? 'medium' : undefined}
        color={effective ? 'fg.muted' : undefined}
        data-testid={`cell-${field.name}`}
      >
        {shown}
      </Text>
    );
    if (!first || !onSelectRow) return content;
    return (
      <Flex align="center" gap={2}>
        <Box color={selectedUuid === row.uuid ? 'green.600' : 'semanticNeutral.300'} flexShrink={0}>
          <Icon name={selectedUuid === row.uuid ? 'check-circle' : 'circle'} size={14} />
        </Box>
        {content}
      </Flex>
    );
  }

  const tableRows = (data?.items ?? []).map((row) => ({
    key: row.uuid,
    cells: {
      ...Object.fromEntries(fieldColumns.map((field, index) => [field.name, cell(field, row, index === 0)])),
      ...(showStatus ? { __status: <StatusBadge status={row.status} label={statusText[row.status] ?? row.status} /> } : {}),
      __origin: <OriginBadge state={row.row_state} label={originText[row.row_state] ?? row.row_state} />,
      __actions: rowActions(row),
    },
  }));

  const from = data && data.total > 0 ? (data.page - 1) * data.perPage + 1 : 0;
  const to = data && data.items.length > 0 ? from + data.items.length - 1 : 0;

  let body: ReactNode;
  if (forbidden) {
    body = <BlockNotice reason={text.noAccess.title} nextStep={text.noAccess.reason} mt={0} />;
  } else if (copyBlocked) {
    body = null; // o aviso de cópia não pronta já está acima
  } else if (list.isLoading) {
    body = (
      <Flex justify="center" py={10} aria-busy="true" aria-label={text.loading} data-testid={`${testId}-loading`}>
        <Spinner />
      </Flex>
    );
  } else if (list.isError || !data) {
    body = (
      <Box data-testid={`${testId}-error`}>
        <QueryErrorState message={text.loadError} onRetry={() => list.refetch()} isRetrying={list.isFetching} retryLabel={text.retry} />
      </Box>
    );
  } else if (data.items.length === 0) {
    body = (
      <Stack gap={1} py={8} align="center" textAlign="center" data-testid={`${testId}-empty`}>
        <Text fontWeight="medium">{filtersActive ? text.emptyFiltered : text.empty}</Text>
      </Stack>
    );
  } else {
    body = (
      <Stack gap={3}>
        <Box opacity={list.isPlaceholderData ? 0.6 : 1} data-testid={`${testId}-table`}>
          <SimpleTable
            ariaLabel={heading ?? config.tableName}
            columns={columns}
            rows={tableRows}
            onRowClick={
              onSelectRow
                ? (uuid) => {
                    const row = data.items.find((item) => item.uuid === uuid);
                    if (row) onSelectRow(row);
                  }
                : undefined
            }
          />
        </Box>
        <Flex align="center" justify="space-between" gap={3} wrap="wrap">
          <Text fontSize="sm" color="fg.muted" data-testid={`${testId}-summary`}>
            {text.pagination.summary
              .replace('{from}', String(from))
              .replace('{to}', String(to))
              .replace('{total}', String(data.total))}
          </Text>
          {data.lastPage > 1 && (
            <Flex align="center" gap={2}>
              <Button
                title={text.pagination.previous}
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || list.isFetching}
                data-testid={`${testId}-prev`}
              />
              <Text fontSize="sm" color="fg.muted">
                {text.pagination.page.replace('{page}', String(data.page)).replace('{last}', String(data.lastPage))}
              </Text>
              <Button
                title={text.pagination.next}
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setPage((current) => Math.min(data.lastPage, current + 1))}
                disabled={page >= data.lastPage || list.isFetching}
                data-testid={`${testId}-next`}
              />
            </Flex>
          )}
        </Flex>
      </Stack>
    );
  }

  const statusOptions = [
    { value: '', label: text.filters.statusAll },
    { value: 'active', label: text.status.active },
    { value: 'draft', label: text.status.draft },
    { value: 'inactive', label: text.status.inactive },
  ];

  const quickFilters = (
    <Flex gap={3} align="center" wrap="wrap">
      {extraFilters.map((filter) =>
        filter.options ? (
          <Box key={filter.name} minW="200px" data-testid={`${testId}-filter-${filter.name}`}>
            <Select
              name={`${testId}-filter-${filter.name}`}
              ariaLabel={filter.label}
              options={filter.options}
              value={filter.options.find((option) => option.value === (extra[filter.name] ?? '')) ?? filter.options[0]}
              onChange={(option) =>
                changeFilter(() => setExtra((current) => ({ ...current, [filter.name]: option?.value ?? '' })))
              }
              noClearable
            />
          </Box>
        ) : (
          <Box key={filter.name} w="140px">
            <Input
              name={`${testId}-filter-${filter.name}`}
              aria-label={filter.label}
              placeholder={filter.placeholder ?? filter.label}
              maxLength={filter.maxLength}
              value={extra[filter.name] ?? ''}
              onChange={(event) =>
                changeFilter(() => setExtra((current) => ({ ...current, [filter.name]: event.target.value })))
              }
              data-testid={`${testId}-filter-${filter.name}`}
            />
          </Box>
        )
      )}
      {showStatus && (
        <Box minW="200px" data-testid={`${testId}-status`}>
          <Select
            name={`${testId}-status`}
            ariaLabel={text.filters.statusLabel}
            options={statusOptions}
            value={statusOptions.find((option) => option.value === status) ?? statusOptions[0]}
            onChange={(option) => changeFilter(() => setStatus((option?.value ?? '') as TaxReformStatus | ''))}
            noClearable
          />
        </Box>
      )}
      <SegmentedControl<RowStateFilter>
        ariaLabel={text.filters.rowStateLabel}
        value={rowState}
        onChange={(key) => changeFilter(() => setRowState(key))}
        options={[
          { key: 'all', label: text.filters.all },
          { key: 'changed', label: text.filters.changed },
          { key: 'default_changed', label: text.filters.defaultChanged.replace('{count}', String(changedCount)) },
        ]}
      />
    </Flex>
  );

  const toolbarActions =
    canWrite ? (
      <Flex gap={2} wrap="wrap">
        {canWrite && changedCount > 0 && (
          <Button
            title={text.actions.adoptAll}
            variant="outline"
            type="button"
            onClick={() => setAdopt({ row: null })}
            data-testid={`${testId}-adopt-all`}
          />
        )}
        {canWrite && (
          <Button title={text.actions.new} iconName="add" type="button" onClick={() => setEditing({ row: null })} data-testid={`${testId}-new`} />
        )}
      </Flex>
    ) : undefined;

  const content = (
    <Stack gap={4} aria-label={heading ?? config.tableName} data-testid={testId}>
      {copyNotReady && !forbidden && (
        <Box data-testid={`${testId}-copy-not-ready`}>
          <BlockNotice
            reason={text.copy.pendingTitle}
            nextStep={copyStatus === 'failed' ? text.copy.failedReason : text.copy.pendingReason}
            mt={0}
          />
        </Box>
      )}

      {!forbidden && !copyBlocked && (
        <ListToolbar
          search={searchInput}
          onSearch={setSearchInput}
          searchPlaceholder={text.filters.searchPlaceholder}
          quickFilters={quickFilters}
          actions={toolbarActions}
        />
      )}

      {body}

      {canEdit && (
        <>
          <TaxReformRowDialog
            isOpen={!!editing}
            onClose={() => setEditing(null)}
            config={config}
            row={editing?.row ?? null}
            unusedFields={unused}
            lawFields={law}
            lockedFields={editing?.row ? lockedFieldsFor?.(editing.row) : undefined}
            confirmExtra={confirmExtra}
          />
          <TaxReformStatusDialog
            isOpen={!!statusAction}
            onClose={() => setStatusAction(null)}
            config={config}
            row={statusAction?.row ?? null}
            target={statusAction?.target ?? 'active'}
          />
          <TaxReformAdoptDialog
            isOpen={!!adopt}
            onClose={() => setAdopt(null)}
            config={config}
            row={adopt?.row ?? null}
            count={changedCount}
          />
        </>
      )}
      <TaxReformDiffDialog
        isOpen={!!diffRow}
        onClose={() => setDiffRow(null)}
        config={config}
        row={diffRow}
        canAdopt={canWrite}
        onAdopt={(row) => {
          setDiffRow(null);
          setAdopt({ row });
        }}
      />
      <CustomDialog
        isOpen={!!historyRow}
        onClose={() => setHistoryRow(null)}
        title={historyRow ? text.history.rowTitle.replace('{row}', config.rowLabel(historyRow)) : ''}
        size="lg"
        footer={<Button title={text.actions.close} variant="secondary" type="button" onClick={() => setHistoryRow(null)} />}
      >
        {historyRow && <TaxReformHistory configs={[config]} rowUuid={historyRow.uuid} />}
      </CustomDialog>
    </Stack>
  );

  if (!heading) return content;
  return (
    // 22/12/2026 (varredura de interface): a nota do bloco é dica do título, não subtítulo (alta fidelidade).
    <FormSection title={heading} hint={note} columns={1}>
      {content}
    </FormSection>
  );
}

export default TaxReformListPanel;
