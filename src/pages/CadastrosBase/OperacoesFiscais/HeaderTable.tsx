// src/pages/CadastrosBase/OperacoesFiscais/HeaderTable.tsx
// PROTÓTIPO (01/12/2026, não portar) — botão "Novo(a)" das listas de Operações e Tipos de operação e
// abertura da edição ao clicar na linha (mesmo padrão de CadastrosBase/ServicosAgricolas/HeaderTable.tsx).

import { useEffect } from 'react';

import { useNavigate } from 'react-router-dom';

import { ButtonAdd } from '@/components/ButtonAdd';

import { usePermissions } from '@/hooks/usePermissions';
import { useTable } from '@/hooks/useTable';

import { LanguageDate } from '@/@types/language';

interface HeaderTableProps {
  languageGB: LanguageDate;
  /** Rota base da lista (`/novo` e `/:uuid` saem dela). */
  route: string;
}

export function HeaderTable({ languageGB, route }: HeaderTableProps) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const { table } = useTable();

  useEffect(() => {
    const selected = table?.getSelectedRowModel()?.rows[0]?.original as { uuid?: string } | undefined;
    if (selected?.uuid && can('natop_edit')) navigate(`${route}/${selected.uuid}`);
  }, [table?.getSelectedRowModel()?.rows[0]?.original]);

  return <>{can('natop_create') && <ButtonAdd onClick={() => navigate(`${route}/novo`)} languageGB={languageGB} />}</>;
}
