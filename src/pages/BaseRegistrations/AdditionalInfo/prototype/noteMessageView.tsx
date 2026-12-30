// src/pages/BaseRegistrations/AdditionalInfo/prototype/noteMessageView.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — peças de leitura das Mensagens da
// nota (T-08): data, origem, produtos e o texto com as variáveis em destaque. A variável fora da lista fica marcada em
// vermelho no próprio texto (ESP-09, regra 2 e aceite 4).
// 29/12/2026 (front oficial): entram o aviso fixo do texto com fundamento legal, a origem ("Do modelo M01" ou "Em
// branco") e "Todos os produtos"/"3 produtos"; "Vale para" e escopo saíram.
// -----------------------------------------------------------------------------

import { Box, Text } from '@chakra-ui/react';

import { BlockNotice } from '@/components/ui/BlockNotice';

import { useLanguage } from '@/hooks/useLanguage';

import { messageTokens } from '@/utils/noteMessages';

import type { ModuleNoteMessages } from '@/@types/language/module-note-messages';

import type { NoteMessageDetail, NoteMessageRef } from '@/pages/Fiscal/prototype/noteMessageService';

/** AAAA-MM-DD → DD/MM/AAAA. */
export function ymdToBr(ymd: string | null | undefined): string {
  if (!ymd) return '';
  const [year, month, day] = ymd.slice(0, 10).split('-');
  return day && month && year ? `${day}/${month}/${year}` : ymd;
}

/** Aviso fixo, sem fechar, na lista e na ficha (também em leitura). */
export function NoteMessagesLegalNotice() {
  const { languageGB } = useLanguage();
  return (
    <Box data-testid="note-messages-legal-notice">
      <BlockNotice tone="info" mt={0} reason={languageGB.noteMessages.legalNotice} />
    </Box>
  );
}

/** "Do modelo M01" ou "Em branco". */
export const originLabel = (text: ModuleNoteMessages, template: Pick<NonNullable<NoteMessageDetail['template']>, 'code'> | null): string =>
  template ? text.origin.template.replace('{code}', template.code) : text.origin.blank;

/** "Todos os produtos", o nome do produto ou "3 produtos". */
export function productsLabel(text: ModuleNoteMessages, products: readonly NoteMessageRef[]): string {
  if (products.length === 0) return text.allProducts;
  if (products.length === 1) return products[0].name;
  return text.list.productsMany.replace('{count}', String(products.length));
}

/** O texto com as variáveis em destaque (as da lista em azul; as fora da lista em vermelho, sublinhadas). */
export function VariableText({ value, ariaLabel }: { value: string; ariaLabel?: string }) {
  const tokens = messageTokens(value);
  const parts: { key: string; text: string; kind: 'plain' | 'valid' | 'invalid' }[] = [];
  let cursor = 0;
  tokens.forEach((token, index) => {
    if (token.start > cursor) parts.push({ key: `p${index}`, text: value.slice(cursor, token.start), kind: 'plain' });
    parts.push({ key: `t${index}`, text: value.slice(token.start, token.end), kind: token.valid ? 'valid' : 'invalid' });
    cursor = token.end;
  });
  if (cursor < value.length) parts.push({ key: 'end', text: value.slice(cursor), kind: 'plain' });

  return (
    <Text fontSize="md" whiteSpace="pre-wrap" wordBreak="break-word" aria-label={ariaLabel}>
      {parts.map((part) =>
        part.kind === 'plain' ? (
          <Box as="span" key={part.key}>
            {part.text}
          </Box>
        ) : (
          <Box
            as="span"
            key={part.key}
            px="3px"
            borderRadius="sm"
            fontWeight="medium"
            bg={part.kind === 'valid' ? 'feedBack.info' : 'feedBack.error'}
            color={part.kind === 'valid' ? 'feedBack.infoMain' : 'feedBack.errorMain'}
            textDecoration={part.kind === 'invalid' ? 'underline wavy' : undefined}
            data-variable={part.kind}
          >
            {part.text}
          </Box>
        )
      )}
    </Text>
  );
}
