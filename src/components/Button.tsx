// src/components/Button.tsx
//
// Botão do kit. Ícone (decisão do dono, 08/12/2026 — docs/ux/funcionalidades/rodape-e-botoes-de-acao.md):
//  - `action="save" | "next" | "cancel" | …` → o ícone e a posição vêm do mapa central
//    `design/actionIcons.ts`. É o caminho preferido: a tela diz a AÇÃO, não o desenho.
//  - sem `action`, o rótulo genérico de `languageGB.defaltStrings` ("Salvar", "Cancelar",
//    "Voltar", "Próximo", "Anterior", "Concluir", "Fechar", "Confirmar", "Continuar",
//    "Deletar") já resolve a ação sozinho — os formulários herdam o ícone sem mudar.
//  - `iconName` → papel de `design/icons.ts`, para a ação que ainda não está no mapa.
//  - `icon` (legado, componente de `react-icons`) continua aceito.
//  - `action="none"` desliga o ícone automático.
// O ícone fica à ESQUERDA do rótulo; só "seguir adiante" (Próximo/Continuar) leva a seta à direita.

import { ElementType, forwardRef } from "react";

import {
  Button as ChakraButton,
  ButtonProps as ChakraButtonProps,
  Icon as ChakraIcon,
  Text,
} from "@chakra-ui/react";

import { Icon as KitIcon } from "@/components/ui/Icon";

import { languages } from "@/constants/languages";
import {
  type ActionIconPosition,
  type ActionName,
  defaultLabelActions,
  getActionIcon,
} from "@/design/actionIcons";
import type { IconName } from "@/design/icons";

import { Tooltip } from "./TooLtip";

/** Variantes do recipe do projeto (`styles/recipes/button.ts`) — o typegen do Chakra não as conhece. */
export type ButtonVariant =
  | 'solid'
  | 'secondary'
  | 'secondary_semanticNeutral'
  | 'outline'
  | 'ghost'
  | 'ghost_danger'
  | 'ghost_warning'
  | 'solid_danger'
  | 'outline_danger'
  | 'outline_warn'
  | 'solid_warn'
  | 'buttonMenu'
  | 'destructive';

interface ButtonProps extends Omit<ChakraButtonProps, 'variant'> {
  variant?: ButtonVariant | ChakraButtonProps['variant'];
  title: string;
  /** Ação do botão: define ícone e posição pelo mapa central. `"none"` = sem ícone automático. */
  action?: ActionName | 'none';
  /** Papel de ícone de `design/icons.ts` (use quando a ação não está no mapa central). */
  iconName?: IconName;
  /** Posição do `iconName`/`icon`. Default: `start` (esquerda). */
  iconPosition?: ActionIconPosition;
  /** Legado: componente de ícone (`react-icons`). Prefira `action` ou `iconName`. */
  icon?: ElementType;
  tooltip?: string;
}

/** Rótulo genérico (nos 3 idiomas) → ação. Montado uma vez, na primeira consulta. */
let labelActions: Map<string, ActionName> | null = null;

export function actionFromLabel(title: string): ActionName | undefined {
  if (!labelActions) {
    labelActions = new Map();
    try {
      for (const language of Object.values(languages)) {
        const defaults = (language as unknown as { defaltStrings?: Record<string, unknown> } | undefined)
          ?.defaltStrings;
        if (!defaults) continue;
        for (const [key, action] of Object.entries(defaultLabelActions)) {
          const label = defaults[key];
          if (typeof label === 'string' && label && !labelActions.has(label)) {
            labelActions.set(label, action);
          }
        }
      }
    } catch {
      // Idiomas indisponíveis (ex.: teste com o módulo trocado): segue sem ícone automático.
    }
  }
  return labelActions.get(title.trim());
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ title, action, iconName, iconPosition, icon, tooltip, ...rest }, ref) => {
    const explicitIcon = !!iconName || !!icon;
    const resolvedAction =
      action === 'none' ? undefined : action ?? (explicitIcon ? undefined : actionFromLabel(title));
    const fromAction = !explicitIcon && resolvedAction ? getActionIcon(resolvedAction) : undefined;

    const position: ActionIconPosition = iconPosition ?? fromAction?.position ?? 'start';
    const kitIconName = iconName ?? fromAction?.icon;

    const glyph = kitIconName ? (
      <KitIcon name={kitIconName} size="sm" />
    ) : icon ? (
      <ChakraIcon as={icon} fontSize="2xl" />
    ) : null;

    return (
      <Tooltip label={tooltip} content={tooltip} display={tooltip ? "initial" : "none"}>
        <ChakraButton {...(rest as ChakraButtonProps)} ref={ref}>
          {position === 'start' && glyph}
          <Text as="span">{title}</Text>
          {position === 'end' && glyph}
        </ChakraButton>
      </Tooltip>
    );
  },
);

Button.displayName = "Button";
