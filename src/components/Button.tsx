// src/components/Button.tsx
//
// Botão do kit. Ícone (decisão do dono, 08/12/2026 — docs/ux/funcionalidades/rodape-e-botoes-de-acao.md):
//  - `action="save" | "next" | "cancel" | …` → o ícone e a posição vêm do mapa central
//    `design/actionIcons.ts`. É o caminho preferido: a tela diz a AÇÃO, não o desenho.
//  - sem `action`, o rótulo resolve a ação sozinho (`design/actionLabels.ts`): rótulo genérico
//    de `languageGB.defaltStrings` ("Salvar", "Cancelar", "Aplicar filtro"…) ou palavra que
//    abre o rótulo, de `defaltStrings.actionWords` ("Gerar parcelas", "Exportar dados",
//    "Voltar para a listagem", "Back to list"…), nos 3 idiomas — as telas herdam o ícone sem mudar.
//  - rótulo que não começa por uma ação conhecida ("Mapa de cotações") precisa de `action`.
//  - `iconName` → papel de `design/icons.ts`, para a ação que ainda não está no mapa.
//  - `icon` (legado, componente de `react-icons`) continua aceito.
//  - `action="none"` desliga o ícone automático.
// O ícone fica à ESQUERDA do rótulo; só "seguir adiante" (Próximo/Continuar) leva a seta à direita.
// Região com outro modo (`ButtonIconMode.tsx`): `legacy` em Relatórios e Dashboards (só o `icon`
// legado, à direita, como era antes) e `basic` nas telas públicas de login.

import { ElementType, forwardRef } from "react";

import {
  Button as ChakraButton,
  ButtonProps as ChakraButtonProps,
  Icon as ChakraIcon,
  Text,
} from "@chakra-ui/react";

import { Icon as KitIcon } from "@/components/ui/Icon";

import {
  type ActionIconPosition,
  type ActionName,
  getActionIcon,
} from "@/design/actionIcons";
import { actionFromLabel } from "@/design/actionLabels";
import type { IconName } from "@/design/icons";

import { useButtonIconMode } from "./ButtonIconMode";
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

export { actionFromLabel };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ title, action, iconName, iconPosition, icon, tooltip, ...rest }, ref) => {
    const iconMode = useButtonIconMode();
    // Relatórios e Dashboards (modo `legacy`): o botão como era antes do padrão —
    // só o `icon` legado, à direita; `action`, `iconName` e o rótulo não geram ícone.
    const legacy = iconMode === 'legacy';

    const explicitIcon = !legacy && (!!iconName || !!icon);
    const resolvedAction =
      legacy || action === 'none'
        ? undefined
        : action ??
          (explicitIcon ? undefined : actionFromLabel(title, iconMode === 'basic' ? 'basic' : 'full'));
    const fromAction = !explicitIcon && resolvedAction ? getActionIcon(resolvedAction) : undefined;

    const position: ActionIconPosition = legacy
      ? 'end'
      : iconPosition ?? fromAction?.position ?? 'start';
    const kitIconName = legacy ? undefined : iconName ?? fromAction?.icon;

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
