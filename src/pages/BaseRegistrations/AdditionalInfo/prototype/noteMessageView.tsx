// src/pages/BaseRegistrations/AdditionalInfo/prototype/noteMessageView.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — peças de leitura das Mensagens da
// nota (T-08): "Vale para" (UF e destino), escopo, data e o texto com as variáveis em destaque. A variável fora da
// lista fica marcada em vermelho no próprio texto (ESP-09, regra 2 e aceite 4).
// -----------------------------------------------------------------------------

import { Box, Text } from '@chakra-ui/react';

import { messageTokens, type NoteMessageDestination, type NoteMessageScopeKind } from '@/utils/noteMessages';

import type { ModuleNoteMessages } from '@/@types/language/module-note-messages';

/** AAAA-MM-DD → DD/MM/AAAA. */
export function ymdToBr(ymd: string | null | undefined): string {
  if (!ymd) return '';
  const [year, month, day] = ymd.slice(0, 10).split('-');
  return day && month && year ? `${day}/${month}/${year}` : ymd;
}

/** "TO · Para outro estado" ou "Todas as UFs · Dentro e fora do estado". */
export function appliesToLabel(text: ModuleNoteMessages, uf: string | null, destination: NoteMessageDestination): string {
  return text.appliesTo.replace('{uf}', uf ?? text.allUfs).replace('{destination}', text.destination[destination]);
}

/** "Toda a empresa", "Fazenda: Fazenda Santa Rita" ou "Emissor: Boa Vista Grãos". */
export function scopeLabel(text: ModuleNoteMessages, kind: NoteMessageScopeKind, name: string | null): string {
  if (kind === 'cliente' || !name) return text.scopeKind[kind];
  return text.scopeWith.replace('{kind}', text.scopeKind[kind]).replace('{name}', name);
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
