// src/pages/CadastrosBase/OperacoesFiscais/HeaderTable.tsx
// PROTÓTIPO (01/12/2026, revisto em 02/12/2026; não portar) — botão "Novo(a)" da lista de Operações e
// abertura da linha clicada (mesmo padrão de CadastrosBase/ServicosAgricolas/HeaderTable.tsx).
// Com `readOnly` (Tipos de operação, lista fixa da plataforma desde 02/12/2026): sem "Novo(a)", e a linha
// abre a ficha só leitura para quem pode ver.

import { useEffect } from 'react';

import { useNavigate } from 'react-router-dom';

import { ButtonAdd } from '@/components/ButtonAdd';

import { FISCAL_PROTOTYPE } from '@/config/v2/fiscalPrototype';

import { usePermissions } from '@/hooks/usePermissions';
import { useTable } from '@/hooks/useTable';

import { LanguageDate } from '@/@types/language';

interface HeaderTableProps {
  languageGB: LanguageDate;
  /** Rota base da lista (`/novo` e `/:uuid` saem dela). */
  route: string;
  /** Lista só de consulta: sem "Novo(a)"; a linha abre a ficha (`natop_view`). */
  readOnly?: boolean;
}

export function HeaderTable({ languageGB, route, readOnly }: HeaderTableProps) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const { table } = useTable();
  // Onda F1 da fila fiscal (02/12/2026): quem só consulta abre a Operação em modo leitura (critério geral 5;
  // ESP-05, regra 4: nenhuma tela exige permissão de edição para abrir). Sem a flag, como antes.
  const canOpen = readOnly || FISCAL_PROTOTYPE ? can('natop_view') : can('natop_edit');

  useEffect(() => {
    const selected = table?.getSelectedRowModel()?.rows[0]?.original as { uuid?: string } | undefined;
    if (selected?.uuid && canOpen) navigate(`${route}/${selected.uuid}`);
  }, [table?.getSelectedRowModel()?.rows[0]?.original]);

  if (readOnly) return null;
  return <>{can('natop_create') && <ButtonAdd onClick={() => navigate(`${route}/novo`)} languageGB={languageGB} />}</>;
}
