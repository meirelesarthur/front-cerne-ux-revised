// src/components/ui/FieldNote.tsx
// Nota de campo (nota de entrada, 04/12/2026; pedido do dono: o destino do item empurrava o campo "Armazém" uma linha
// para baixo). O texto discreto que acompanha um campo de formulário vai EMBAIXO dele, como as etiquetas de origem
// (C-01) — ex.: o destino do item, "Estoque · Fica em estoque e entra no custo quando sair" —, com a explicação na
// dica (C-07). Assim os campos da mesma linha ficam alinhados.
//
// Com `label`, a nota ocupa o lugar de um campo sem controle (o item sem armazém): o rótulo é o do `Field`, na mesma
// altura do rótulo dos campos vizinhos, e o texto fica centrado na altura do campo. Portável.
//
// Estados: nota (embaixo do campo); no lugar de um campo (com rótulo); com ou sem dica.

import { Flex, Text } from '@chakra-ui/react';

import { Field } from '@/components/Form/Field';

import { HintIcon } from './HintIcon';

/** Altura do campo de formulário do DS (o mesmo do `Select` e do `Input`): o texto sem controle centra nela. */
const FIELD_HEIGHT = '38px';

export interface FieldNoteProps {
  /** O texto da nota (curto; a explicação vai na dica). */
  text: string;
  /** Explicação curta, no ícone de ajuda ao lado do texto. */
  hint?: string;
  /** Rótulo: a nota ocupa o lugar de um campo (rótulo do `Field` + texto na altura do campo). */
  label?: string;
}

export function FieldNote({ text, hint, label }: FieldNoteProps) {
  const line = (
    <Flex align="center" gap={1} minW={0} minH={label ? FIELD_HEIGHT : undefined}>
      <Text fontSize={label ? 'md' : 'sm'} color={label ? 'strongText' : 'fg.muted'} lineHeight="1.4">
        {text}
      </Text>
      {hint && <HintIcon label={hint} />}
    </Flex>
  );
  return label ? <Field label={label}>{line}</Field> : line;
}

export default FieldNote;
