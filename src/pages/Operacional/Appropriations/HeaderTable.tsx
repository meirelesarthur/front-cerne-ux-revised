// src/pages/Operacional/Appropriations/HeaderTable.tsx
// -----------------------------------------------------------------------------
// Header de AÇÕES da grid de Apontamentos (Appropriation) — TASK-FE-2706.
// "Adicionar Novo" (`ButtonAdd`, gate `appropriations_create`) +
// `GridSettingsFloatingPanel` (regra 8 do protocolo v2) + `ButtonFilter` +
// 2 botões desabilitados "Saiba +"/"Pagamentos" (D4 do contrato de API —
// geração de Contas a Pagar deferida; "Saiba +" abre vídeo externo, fora de
// escopo desta execução). Ambos entram DESABILITADOS com tooltip "Disponível
// em breve", mirror o padrão já usado em `TASK-FE-2702` para Selects
// bloqueados por Gap — não é Gap de frontend, é escopo de produto deferido.
// -----------------------------------------------------------------------------

import { ButtonAdd } from '@/components/ButtonAdd';
import { ButtonFilter } from '@/components/ButtonFilter';
import { GridSettingsFloatingPanel } from '@/components/GridSettings/GridSettingsFloatingPanel';
import type { GridSettingsFloatingPanelProps } from '@/components/GridSettings/GridSettingsFloatingPanel';
import type { LanguageDate } from '@/@types/language';

interface HeaderTableProps {
  onOpenFilter: () => void;
  filtersApplied: number;
  languageGB: LanguageDate;
  canCreate: boolean;
  onCreate: () => void;
  gridSettings: GridSettingsFloatingPanelProps['gridSettings'];
}

export function HeaderTable({
  onOpenFilter,
  filtersApplied,
  languageGB,
  canCreate,
  onCreate,
  gridSettings,
}: HeaderTableProps) {
  const text = languageGB.appropriations.appropriation.list;

  return (
    <>
      {canCreate && <ButtonAdd onClick={onCreate} languageGB={languageGB} />}

      {/* 22/12/2026 (varredura de interface): "Saiba mais" e "Pagamentos" desligados com "Disponível em breve" saíram
          da tela (alta fidelidade); voltam quando existirem. */}
      <GridSettingsFloatingPanel
        gridSettings={gridSettings}
        triggerLabel={languageGB.defaltStrings.gridSettings.trigger}
      />
      <ButtonFilter filtersApplied={filtersApplied} onClick={onOpenFilter} />
    </>
  );
}
