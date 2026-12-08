import { forwardRef } from "react";

import {
  Button as ChakraButton,
  ButtonProps as ChakraButtonProps,
} from "@chakra-ui/react";
import { FieldNamesMarkedBoolean } from "react-hook-form";

import { Icon } from "@/components/ui/Icon";

import { LanguageDate } from "@/@types/language";
import { getActionIcon } from "@/design/actionIcons";

interface ButtonSaveAndNextProps extends ChakraButtonProps {
  dirtyFields: Partial<Readonly<FieldNamesMarkedBoolean<any>>>;
  create: boolean;
  languageGB: LanguageDate;
}

export const ButtonSaveAndNext = forwardRef<
  HTMLButtonElement,
  ButtonSaveAndNextProps
>(
  (
    { dirtyFields, create, languageGB, ...rest }: ButtonSaveAndNextProps,
    ref,
  ) => {
    // Formulário único (CRUD comum): o botão é SEMPRE "Salvar". O comportamento
    // "Próximo" pertence exclusivamente a telas com abas/steps, que têm rodapé
    // próprio e não usam este componente. `dirtyFields`/`create` são mantidos na
    // interface por compatibilidade com os ~51 pontos de uso.
    void dirtyFields;
    void create;

    // Ícone da ação pelo mapa central (decisão do dono, 08/12/2026). `minWidth` no lugar
    // de `width` fixo: com o ícone, "Salvar"/"Guardar" não pode ser cortado.
    const saveIcon = getActionIcon('save');

    return (
      <ChakraButton {...rest} ref={ref} minWidth={24}>
        {saveIcon && <Icon name={saveIcon.icon} size="sm" />}
        {languageGB.defaltStrings.save}
      </ChakraButton>
    );
  },
);

ButtonSaveAndNext.displayName = "ButtonSaveAndNext";
