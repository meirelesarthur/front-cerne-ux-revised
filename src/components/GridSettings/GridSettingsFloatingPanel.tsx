import { useEffect, useRef, useState } from 'react';

import { IconButton } from '@chakra-ui/react';

import { Icon as UiIcon } from '@/components/ui/Icon';
import { LIST_CONTROL_HEIGHT } from '@/components/ui/listControl';
import { SidePanel } from '@/components/ui/SidePanel';

import { useLanguage } from '@/hooks/useLanguage';

import { GridSettingsPanelBody } from './GridSettingsPanelBody';

import { useGridSettings } from '../../hooks/useGridSettings';

/**
 * Deriva o tipo de retorno do hook sem depender de um export nomeado da
 * interface (o arquivo do hook é de ownership fechada de uma etapa anterior e
 * não expõe `UseGridSettingsResult`). Estruturalmente idêntico: mesmo shape,
 * só muda a forma de obtenção do tipo.
 */
type UseGridSettingsResult = ReturnType<typeof useGridSettings>;

export interface GridSettingsFloatingPanelProps {
  gridSettings: Pick<
    UseGridSettingsResult,
    | 'columnOptions'
    | 'draftLayout'
    | 'draftPresetId'
    | 'draftPresets'
    | 'isDraftDirty'
    | 'canCreatePreset'
    | 'beginDraft'
    | 'cancelDraft'
    | 'applyDraft'
    | 'setDraftColumnState'
    | 'resetDraft'
    | 'selectPreset'
    | 'createPreset'
    | 'renamePreset'
    | 'deletePreset'
    | 'updatePresetFromDraft'
  >;
  /** Obrigatório: rótulo acessível do gatilho — sem default silencioso. */
  triggerLabel: string;
  /** Default: chave já existente `gridSettings.title` — não cria chave nova. */
  title?: string;
  /**
   * Abertura controlada (opcional). Quando `open` é informado, o consumidor
   * controla o estado e recebe `onOpenChange`; caso contrário o painel gere o
   * próprio estado interno (`defaultOpen` só define o valor inicial). Existe
   * para permitir controle externo e tornar o painel testável de forma
   * determinística — o comportamento em produção (uncontrolled) não muda.
   */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Painel de personalização da grid V2. Decisão do dono (08/12/2026): abre na LATERAL, igual aos Filtros (o
 * `SidePanel` do kit, com o mesmo visual do `FilterSide`), no lugar do painel flutuante arrastável. É só o casco:
 * gatilho (moldura igual à do "Filtros", mesma altura da busca) e o `GridSettingsPanelBody` (presets +
 * reordenar/ocultar colunas + rodapé Restaurar/Cancelar/Aplicar), que concentra a lógica. O nome do componente
 * ficou o mesmo para não mexer nas telas que o usam. Foco preso e Esc ficam com o Drawer do `SidePanel`.
 * @return {JSX.Element} O gatilho + painel lateral de configurações da grid.
 */
export function GridSettingsFloatingPanel({
  gridSettings,
  triggerLabel,
  title,
  open: openProp,
  defaultOpen,
  onOpenChange,
}: GridSettingsFloatingPanelProps) {
  const { languageGB } = useLanguage();
  const resolvedTitle = title ?? languageGB.defaltStrings.gridSettings.title;

  const isControlled = openProp !== undefined;
  const [internalOpen, setInternalOpen] = useState(defaultOpen ?? false);
  const open = isControlled ? openProp : internalOpen;
  const wasOpenRef = useRef(false);

  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  // `beginDraft` só na transição fechado -> aberto (guardado por ref), também na abertura controlada/`defaultOpen`.
  useEffect(() => {
    if (open && !wasOpenRef.current) gridSettings.beginDraft();
    wasOpenRef.current = open;
  }, [open]);

  const handleCancel = () => {
    gridSettings.cancelDraft();
    setOpen(false);
  };

  const handleApply = () => {
    gridSettings.applyDraft();
    setOpen(false);
  };

  return (
    <>
      {/* Botão das colunas (25/11): ícone `columns-settings` e moldura igual à do "Filtros". */}
      <IconButton
        aria-label={triggerLabel}
        title={triggerLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        variant="outline"
        h={LIST_CONTROL_HEIGHT}
        minW={LIST_CONTROL_HEIGHT}
        w={LIST_CONTROL_HEIGHT}
        borderRadius="8px"
        borderWidth="1.5px"
        borderColor="semanticNeutral.300"
        bg="cardBG"
        color="fg.default"
        _hover={{ borderColor: 'semanticNeutral.400', bg: 'semanticNeutral.100' }}
        onClick={() => setOpen(true)}
      >
        <UiIcon name="columns-settings" size="sm" />
      </IconButton>

      {/* Fechar (X ou Esc) descarta o rascunho, como o Cancelar. */}
      <SidePanel isOpen={open} onClose={handleCancel} title={resolvedTitle} size="lg" bodyFlush>
        <GridSettingsPanelBody
          gridSettings={gridSettings}
          onCancel={handleCancel}
          onApply={handleApply}
        />
      </SidePanel>
    </>
  );
}
