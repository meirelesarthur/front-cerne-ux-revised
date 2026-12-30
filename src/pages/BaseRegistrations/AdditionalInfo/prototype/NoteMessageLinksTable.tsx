// src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageLinksTable.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar enquanto a API não existir) — "Onde esta mensagem sai", igual ao front
// oficial (`BaseRegistrations/NoteMessages/NoteMessageLinksTable.tsx`): mostra e edita as mesmas linhas da aba Mensagens
// da Operação, com as UFs agrupadas. Uma ligação por linha: Operação · UFs (vazio = Todas) · Fazenda (vazio = Todas) ·
// Tipo · Usada como (Mensagem ou Mensagem ST). Em leitura, a Operação é link. Peça do kit: `SimpleTable`.
// -----------------------------------------------------------------------------

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/Button';
import { Select } from '@/components/Form/Select';
import { SimpleTable, type SimpleTableColumn } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import { emptyMessageLink, NOTE_MESSAGE_LINK_ROLES, NOTE_MESSAGE_LINK_SCOPES, type NoteMessageLink } from '@/utils/noteMessageLinks';

import { ufOptions } from '@/constants/BaseRegistrations/options/uf-options';

import { OPERATIONS_ROUTE } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import type { NoteMessageOptions } from '@/pages/Fiscal/prototype/noteMessageService';

import type { NoteMessageFormErrors } from './noteMessageFormCheck';

type Option = { value: string; label: string };

export interface NoteMessageLinksTableProps {
  links: NoteMessageLink[];
  options: NoteMessageOptions | undefined;
  /** Ausente = só consulta. */
  onChange?: (links: NoteMessageLink[]) => void;
  errors?: NoteMessageFormErrors['links'];
}

export function NoteMessageLinksTable({ links, options, onChange, errors = {} }: NoteMessageLinksTableProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.noteMessages;
  const t = text.links;
  const editing = !!onChange;

  const scopeOptions = NOTE_MESSAGE_LINK_SCOPES.map((value) => ({ value, label: t.scopes[value] }));
  const roleOptions = NOTE_MESSAGE_LINK_ROLES.map((value) => ({ value, label: t.usedAs[value] }));
  const farmOptions: Option[] = (options?.farms ?? []).map((f) => ({ value: f.uuid, label: f.name }));
  const linked = new Set(links.map((link) => link.operation_uuid));
  const operationOptions: Option[] = (options?.operations ?? [])
    .filter((o) => o.is_enabled || linked.has(o.uuid))
    .map((o) => ({ value: o.uuid, label: o.is_enabled ? o.name : `${o.name} (${text.status.inactive})` }));

  const cellName = (column: string, index: number) => t.cell.replace('{column}', column).replace('{n}', String(index + 1));
  const patch = (index: number, change: Partial<NoteMessageLink>) => onChange?.(links.map((link, i) => (i === index ? { ...link, ...change } : link)));

  const columns: SimpleTableColumn[] = [
    { key: 'operation', header: t.columns.operation, minWidth: '240px' },
    { key: 'ufs', header: t.columns.ufs, minWidth: '180px' },
    { key: 'farm', header: t.columns.farm, minWidth: '180px' },
    { key: 'scope', header: t.columns.scope, minWidth: '150px' },
    { key: 'usedAs', header: t.columns.usedAs, minWidth: '150px' },
    ...(editing ? [{ key: 'actions', header: '', align: 'right' as const, stickyEnd: true }] : []),
  ];

  const rows = links.map((link, index) => {
    const operation = options?.operations.find((o) => o.uuid === link.operation_uuid);
    const farm = options?.farms.find((f) => f.uuid === link.farm_uuid);
    if (!editing) {
      return {
        key: String(index),
        cells: {
          operation: (
            <Link to={`${OPERATIONS_ROUTE}/${link.operation_uuid}`}>
              <Text as="span" fontSize="inherit" color="primaryMain" textDecoration="underline">
                {operation?.name ?? text.detail.none}
              </Text>
            </Link>
          ),
          ufs: link.ufs.join(', ') || t.allUfs,
          farm: farm?.name ?? t.allFarms,
          scope: t.scopes[link.scope],
          usedAs: t.usedAs[link.used_as],
        },
      };
    }
    return {
      key: String(index),
      cells: {
        operation: (
          <Select
            name={`links.${index}.operation`}
            ariaLabel={cellName(t.columns.operation, index)}
            placeholder={t.operationPlaceholder}
            options={operationOptions}
            value={operationOptions.find((o) => o.value === link.operation_uuid) ?? null}
            onChange={(o: Option | null) => patch(index, { operation_uuid: o?.value ?? '' })}
            error={errors[index]?.operation}
            noClearable
          />
        ),
        ufs: (
          <Select
            name={`links.${index}.ufs`}
            ariaLabel={cellName(t.columns.ufs, index)}
            placeholder={t.allUfs}
            multiple
            options={ufOptions}
            value={ufOptions.filter((o) => link.ufs.includes(o.value))}
            onChange={(selected: Option[] | null) => patch(index, { ufs: (selected ?? []).map((o) => o.value).sort() })}
            error={errors[index]?.ufs}
          />
        ),
        farm: (
          <Select
            name={`links.${index}.farm`}
            ariaLabel={cellName(t.columns.farm, index)}
            placeholder={t.allFarms}
            options={farmOptions}
            value={farmOptions.find((o) => o.value === link.farm_uuid) ?? null}
            onChange={(o: Option | null) => patch(index, { farm_uuid: o?.value ?? null })}
          />
        ),
        scope: (
          <Select
            name={`links.${index}.scope`}
            ariaLabel={cellName(t.columns.scope, index)}
            options={scopeOptions}
            value={scopeOptions.find((o) => o.value === link.scope) ?? null}
            onChange={(o: (typeof scopeOptions)[number] | null) => patch(index, { scope: o?.value ?? 'both' })}
            noClearable
          />
        ),
        usedAs: (
          <Select
            name={`links.${index}.used_as`}
            ariaLabel={cellName(t.columns.usedAs, index)}
            options={roleOptions}
            value={roleOptions.find((o) => o.value === link.used_as) ?? null}
            onChange={(o: (typeof roleOptions)[number] | null) => patch(index, { used_as: o?.value ?? 'message' })}
            noClearable
          />
        ),
        actions: (
          <Button
            title={t.remove}
            aria-label={t.removeRow.replace('{n}', String(index + 1))}
            variant="ghost"
            size="sm"
            type="button"
            onClick={() => onChange?.(links.filter((_, i) => i !== index))}
          />
        ),
      },
    };
  });

  return (
    <Stack gap={3} data-testid="note-message-links">
      {links.length === 0 ? (
        <Text fontSize="sm" color="fg.muted">
          {t.empty}
        </Text>
      ) : (
        <Box overflowX="auto">
          <SimpleTable ariaLabel={text.detail.sections.operations} columns={columns} rows={rows} density="compact" />
        </Box>
      )}
      {editing && (
        <Flex>
          <Button title={t.add} variant="secondary" size="sm" type="button" onClick={() => onChange?.([...links, emptyMessageLink()])} />
        </Flex>
      )}
    </Stack>
  );
}

export default NoteMessageLinksTable;
