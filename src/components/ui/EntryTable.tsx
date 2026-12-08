// src/components/ui/EntryTable.tsx
// Cadastro em linha + tabela que acumula (08/12/2026; padrão das Alçadas de compra, `ApprovalRuleLevels`): os campos
// de uma linha em cima com "Adicionar"; adicionou, a linha cai na tabela embaixo e os campos ficam limpos. Editar uma
// linha devolve os valores para os campos de cima (o botão vira "Salvar alteração" + "Cancelar"); remover tira a
// linha. Em leitura (`readOnly`), só a tabela, sem a linha de campos nem as ações. Apresentacional: a tela guarda o
// rascunho, valida e diz qual linha está em edição; aqui ficam a moldura, os botões, a coluna de ações, a marca
// "em edição" e o estado vazio. Uma célula pode trazer um controle na própria linha (ex.: o `Switch` da situação,
// que muda o valor direto, sem abrir a edição): a tela o põe em `cells`, e a peça não o trata como edição. Portável. (As Alçadas ainda não usam esta peça: têm aviso de junção e faixa aberta
// próprios; ver `docs/ux/componentes-ds.md`.)

import type { ReactNode } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { IconButtonTable } from '@/components/IconButtonTable';

import { Icon } from './Icon';
import { SimpleTable, type SimpleTableColumn } from './SimpleTable';

export interface EntryTableRow {
  key: string;
  cells: Record<string, ReactNode>;
  /** Nome curto da linha para as ações ("Editar {name}"). */
  name: string;
}

export interface EntryTableProps {
  /** Os campos da linha de cadastro (não aparecem em leitura). */
  fields: ReactNode;
  /** Índice da linha em edição (`null` = adicionando). */
  editingIndex: number | null;
  onSubmit: () => void;
  onCancel: () => void;
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
  /** Mensagem sob a linha de campos (ex.: erro geral). */
  message?: ReactNode;
  columns: SimpleTableColumn[];
  rows: EntryTableRow[];
  ariaLabel: string;
  emptyText: string;
  readOnly?: boolean;
  /**
   * Onde ficam Adicionar / Salvar alteração + Cancelar: `inline` (à direita dos campos, para poucos campos, como nas
   * Alçadas) ou `below` (embaixo, à direita, para uma grade de vários campos não ficar espremida). Padrão `inline`.
   */
  actionsPlacement?: 'inline' | 'below';
  labels: {
    add: string;
    save: string;
    cancel: string;
    actions: string;
    /** "Em edição", sob a primeira célula da linha em edição. */
    editing: string;
    /** "Editar {name}" / "Remover {name}". */
    edit: string;
    remove: string;
  };
}

export function EntryTable({
  fields,
  editingIndex,
  onSubmit,
  onCancel,
  onEdit,
  onRemove,
  message,
  columns,
  rows,
  ariaLabel,
  emptyText,
  readOnly = false,
  actionsPlacement = 'inline',
  labels,
}: EntryTableProps) {
  const below = actionsPlacement === 'below';
  const firstKey = columns[0]?.key;
  const allColumns: SimpleTableColumn[] = readOnly
    ? columns
    : [...columns, { key: '__actions', header: labels.actions, align: 'right', minWidth: '96px' }];

  const tableRows = rows.map((row, index) => {
    const cells: Record<string, ReactNode> = { ...row.cells };
    if (!readOnly && firstKey && editingIndex === index) {
      cells[firstKey] = (
        <Box>
          {row.cells[firstKey]}
          <Text fontSize="xs" color="fg.muted">
            {labels.editing}
          </Text>
        </Box>
      );
    }
    if (!readOnly) {
      const edit = labels.edit.replace('{name}', row.name);
      const remove = labels.remove.replace('{name}', row.name);
      cells.__actions = (
        <Flex justify="flex-end" gap={1}>
          <IconButtonTable
            aria-label={edit}
            mensegerTooltip={edit}
            size="sm"
            variant="ghost"
            type="button"
            disabled={editingIndex === index}
            onClick={() => onEdit(index)}
          >
            <Icon name="edit" />
          </IconButtonTable>
          <IconButtonTable
            aria-label={remove}
            mensegerTooltip={remove}
            size="sm"
            variant="ghost"
            color="feedBack.errorMain"
            type="button"
            onClick={() => onRemove(index)}
          >
            <Icon name="delete" />
          </IconButtonTable>
        </Flex>
      );
    }
    return { key: row.key, cells };
  });

  return (
    <Flex direction="column" gap={3}>
      {!readOnly && (
        <Flex align="flex-start" gap={3} wrap="wrap" direction={below ? 'column' : 'row'}>
          <Box flex="1" minW={0} w={below ? 'full' : undefined}>
            {fields}
          </Box>
          {/* Ao lado, os botões alinham com a caixa dos campos (rótulo de 20px + espaço de 6px acima). */}
          <Flex gap={2} pt={below ? 0 : '26px'} alignSelf={below ? 'flex-end' : undefined}>
            {editingIndex !== null && <Button title={labels.cancel} variant="secondary" type="button" onClick={onCancel} />}
            <Button title={editingIndex === null ? labels.add : labels.save} type="button" onClick={onSubmit} />
          </Flex>
        </Flex>
      )}
      {!readOnly && message}

      {rows.length === 0 ? (
        <Box px={4} py={6} borderWidth="1px" borderStyle="dashed" borderColor="semanticNeutral.200" borderRadius="xl" textAlign="center">
          <Text fontSize="sm" color="fg.muted">
            {emptyText}
          </Text>
        </Box>
      ) : (
        <SimpleTable columns={allColumns} rows={tableRows} ariaLabel={ariaLabel} />
      )}
    </Flex>
  );
}

export default EntryTable;
