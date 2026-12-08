// src/components/ui/CompletenessIndicator.tsx
// C-10 — Indicador de completude (ESP-01; onda F1 da fila fiscal, 02/12/2026). Mostra o que falta num produto,
// Operação, emissor ou item do checklist: "Pronto para nota" ou "Faltam N informações", com a lista do que
// falta na dica. Quem usa a peça numa lista também oferece o filtro "incompletos" (aceite da C-10). Código que
// saiu de vigência vira pendência aqui, não erro silencioso na emissão (ESP-02, regra 6). Portável.
//
// Composição: `Badge` do kit. Estados: pronto, incompleto (com dica e foco), carregando.

import { Box, Skeleton } from '@chakra-ui/react';

import { useLanguage } from '@/hooks/useLanguage';

import { Tooltip } from '../TooLtip';
import { Badge } from './Badge';
import { type CompletenessLevel, completenessOf } from './fiscalKit';

export interface CompletenessIndicatorProps {
  /** O que falta (rótulos já traduzidos); vazio = pronto. */
  missing: string[];
  /** Rótulo do estado pronto (padrão "Pronto para nota"). */
  readyLabel?: string;
  /**
   * Onda F4 (03/12/2026, aditivo): o registro não precisa de nota (ex.: "Não sai com nota" no produto). Com o
   * rótulo, a peça mostra o estado neutro no lugar de pronto ou incompleto.
   */
  notApplicableLabel?: string;
  /**
   * 07/12/2026: o que falta barra a nota (`blocking`, padrão: "Falta para emitir"; ex.: produto) ou é só indicado
   * (`recommended`: "Recomendado"; ex.: Operação). A mesma peça, para a pessoa entender pelo rótulo o que bloqueia.
   */
  level?: CompletenessLevel;
  /**
   * Rótulo do que falta, com "{count}", quando o que se barra não é a emissão (ex.: a nota de entrada diz "Falta para
   * lançar · {count}"). Padrão: o do nível ("Falta para emitir" ou "Recomendado").
   */
  missingLabel?: string;
  loading?: boolean;
}

export function CompletenessIndicator({ missing, readyLabel, notApplicableLabel, level = 'blocking', missingLabel, loading }: CompletenessIndicatorProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.completeness;

  if (loading) return <Skeleton height="22px" width="120px" borderRadius="full" />;
  if (notApplicableLabel) return <Badge label={notApplicableLabel} variant="neutral" />;

  const { ready, count } = completenessOf(missing);
  if (ready) return <Badge label={readyLabel ?? text.ready} variant="success" />;

  const recommended = level === 'recommended';
  // 08/12/2026 (dono): rótulo em frase ("Falta 1 informação", "Faltam 3 informações"), não "Falta para emitir · 1".
  const phrase = recommended
    ? count === 1
      ? text.recommendedOne
      : text.recommendedMany
    : count === 1
      ? text.missingOne
      : text.missingMany;
  const label = (missingLabel ?? phrase).replace('{count}', String(count));
  const tip = (recommended ? text.recommendedList : text.missingList).replace('{items}', missing.filter((m) => m.trim()).join(', '));
  return (
    <Tooltip label={tip}>
      <Box as="span" display="inline-flex" tabIndex={0} aria-label={`${label}. ${tip}`} cursor="help" borderRadius="full" _focusVisible={{ outline: '2px solid', outlineColor: 'focusGlow' }}>
        <Badge label={label} variant={recommended ? 'info' : 'warning'} />
      </Box>
    </Tooltip>
  );
}

export default CompletenessIndicator;
