// src/pages/CadastrosBase/TiposOcorrencia/HeaderTable.tsx
// PROTÓTIPO (28/12/2026; não portar) — botão "Novo(a)" e abertura da edição ao clicar na linha.

import { useEffect } from 'react';

import { useNavigate } from 'react-router-dom';

import { ButtonAdd } from '@/components/ButtonAdd';

import { usePermissions } from '@/hooks/usePermissions';
import { useTable } from '@/hooks/useTable';

import type { LanguageDate } from '@/@types/language';

import { OCCURRENCE_TYPES_ROUTE } from './occurrenceTypeRoutes';

export function HeaderTable({ languageGB }: { languageGB: LanguageDate }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const { table } = useTable();
  const selected = table?.getSelectedRowModel()?.rows[0]?.original as { uuid?: string } | undefined;

  useEffect(() => {
    if (selected?.uuid && can('occurrence-types_edit')) navigate(`${OCCURRENCE_TYPES_ROUTE}/${selected.uuid}`);
  }, [selected]);

  if (!can('occurrence-types_create')) return null;
  return <ButtonAdd onClick={() => navigate(`${OCCURRENCE_TYPES_ROUTE}/novo`)} languageGB={languageGB} />;
}
