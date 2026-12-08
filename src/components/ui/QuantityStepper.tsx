// src/components/ui/QuantityStepper.tsx
// Seletor de quantidade INTEIRA: régua (opcional) e − [número] + (campo editável) na mesma linha.
// Controlado; limita ao intervalo [min, max]. Rótulos acessíveis vêm por props (i18n fora).
// O campo guarda o texto digitado (rascunho) para qualquer `step`; largura em `ch` acompanha o `max`.
// Não usa `type="number"` (a vírgula decimal do pt-BR virava um número 10× maior, K-06): é texto
// com `inputMode="numeric"`. O `NumberInput` (máscara de casas decimais) é outro componente e não muda.

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { Box, Flex, Input, Text } from '@chakra-ui/react';

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

// Teclas que não fazem parte de uma contagem inteira (separadores, expoente e sinais).
const BLOCKED_KEYS = new Set([',', '.', 'e', 'E', '+', '-']);

export interface QuantityStepperProps {
  value: number;
  min?: number;
  /** Obrigatório: não há mais teto implícito. Acima dele o campo ajusta ao máximo (`onAdjustedToMax`). */
  max: number;
  onChange: (value: number) => void;
  labels: {
    decrease: string;
    increase: string;
    input: string;
    /** Aviso de "só números inteiros" (K-06); sem ele, o campo apenas descarta o separador. */
    integerOnly?: string;
  };
  /** Mostra a régua ao lado (limitada a `sliderMax`). */
  slider?: boolean;
  sliderMax?: number;
  /** Legenda da extremidade mínima da régua (ex.: "5 incluídos no Pro"): o piso não pode ser reduzido. */
  minLabel?: string;
  /**
   * Passo do − / + e da régua (padrão 1: comportamento dos acessos). Com passo > 1 os botões e a régua
   * andam na grade `min + n × step`; o campo aceita qualquer inteiro ≥ `min` e quem usa decide o que
   * fazer com um valor fora da grade (ver `onBlur`).
   */
  step?: number;
  /** Chamado ao sair do campo numérico (ex.: arredondar um valor fora do passo). */
  onBlur?: () => void;
  /** Ao sair do campo com valor abaixo do mínimo: o componente aplica `min` e avisa (K-07). */
  onAdjustedToMin?: (min: number) => void;
  /** Quando o valor digitado passa do máximo: o componente aplica `max` e avisa (K-08). */
  onAdjustedToMax?: (max: number) => void;
}

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  labels,
  slider = true,
  sliderMax = 60,
  minLabel,
  step = 1,
  onBlur,
  onAdjustedToMin,
  onAdjustedToMax,
}: QuantityStepperProps) {
  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(Number(v) || min)));

  // Rascunho sempre ativo: o campo guarda o texto, aceita ficar vazio e só aplica valores ≥ `min`
  // (digitar "1200" com `min` 500 ou "35" com `min` 20 não pode saltar para o piso já no 1º dígito).
  // Ao sair: vazio → volta ao valor aplicado; abaixo do mínimo → aplica o mínimo (K-07).
  const [draft, setDraft] = useState(String(value));
  const [intNote, setIntNote] = useState(false);
  useEffect(() => {
    setDraft((current) => (Number(current) === value ? current : String(value)));
  }, [value]);

  // Depois de uma vírgula/ponto digitado, os dígitos seguintes são a parte decimal descartada: sem
  // isso o "5" de "1250,5" entrava no número (12505). Vale até a pessoa apagar ou sair do campo.
  const afterSeparator = useRef(false);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey) return;
    if (e.key === 'Backspace' || e.key === 'Delete') {
      afterSeparator.current = false;
      return;
    }
    if (e.key === ',' || e.key === '.') {
      afterSeparator.current = true;
      e.preventDefault();
      setIntNote(true);
      return;
    }
    if (BLOCKED_KEYS.has(e.key)) {
      e.preventDefault();
      setIntNote(true);
      return;
    }
    if (afterSeparator.current && /^\d$/.test(e.key)) {
      // Texto selecionado: o dígito substitui a seleção (nova digitação), não é parte decimal.
      if (e.currentTarget.selectionStart !== e.currentTarget.selectionEnd) {
        afterSeparator.current = false;
        return;
      }
      e.preventDefault();
      setIntNote(true);
    }
  };

  const handleChange = (raw: string) => {
    // Colar/autofill: em pt-BR o ponto é separador de MILHAR ("1.250" → 1250, "1.000.000" → 1000000);
    // com vírgula, a parte decimal é ignorada ("1.250,5" → 1250) e o aviso de inteiros aparece.
    const comma = raw.indexOf(',');
    const intPart = (comma >= 0 ? raw.slice(0, comma) : raw).replace(/\./g, '');
    if (comma >= 0) setIntNote(true);
    else if (!afterSeparator.current) setIntNote(false);
    const digits = intPart.replace(/\D/g, '');
    if (digits === '') {
      setDraft('');
      return;
    }
    const parsed = Number(digits);
    if (parsed > max) {
      setDraft(String(max));
      if (max !== value) onChange(max);
      onAdjustedToMax?.(max);
      return;
    }
    setDraft(digits);
    if (parsed >= min && parsed !== value) onChange(parsed);
  };

  const handleBlur = () => {
    afterSeparator.current = false;
    const parsed = draft === '' ? null : Number(draft);
    if (parsed !== null && parsed < min) {
      setDraft(String(min));
      if (min !== value) onChange(min);
      onAdjustedToMin?.(min);
    } else {
      setDraft(String(value));
    }
    onBlur?.();
  };

  // Largura acompanha o maior valor possível (dígitos do `max` + 1), mínimo de 6ch (K-08).
  const fieldWidth = `${Math.max(6, String(max).length + 1)}ch`;

  // Próximo valor na grade `min + n × step` (passo 1 = ±1).
  const move = (delta: number) => {
    if (step === 1) return clamp(value + delta);
    const n = (value - min) / step;
    return clamp(min + (delta > 0 ? Math.floor(n) + 1 : Math.ceil(n) - 1) * step);
  };

  const stepButton = (symbol: string, label: string, delta: number) => (
    <Flex
      as="button"
      {...BUTTON_ATTRS}
      aria-label={label}
      {...({ disabled: (delta < 0 && value <= min) || (delta > 0 && value >= max) } as Record<
        string,
        boolean
      >)}
      onClick={() => onChange(move(delta))}
      align="center"
      justify="center"
      w="36px"
      bg="semanticNeutral.100"
      fontSize="xl"
      fontWeight="semibold"
      _hover={{ bg: 'semanticNeutral.200' }}
      _disabled={{ opacity: 0.4, cursor: 'not-allowed', _hover: { bg: 'semanticNeutral.100' } }}
    >
      {symbol}
    </Flex>
  );

  // Na horizontal: régua à esquerda (ocupa o espaço que sobrar) e − [número] + à direita.
  return (
    <Box>
      <Flex align="center" gap="14px">
        {slider && (
          <Box flex="1 1 80px" minW="80px">
            <input
              type="range"
              aria-label={labels.input}
              min={min}
              max={sliderMax}
              step={step}
              value={Math.min(sliderMax, value)}
              onChange={(e) => onChange(clamp(Number(e.target.value)))}
              style={{ width: '100%', accentColor: 'var(--chakra-colors-green-600)' }}
            />
            {minLabel && (
              <Text fontSize="xs" color="fg.muted" mt="2px">
                ▲ {minLabel}
              </Text>
            )}
          </Box>
        )}
        <Flex
          display="inline-flex"
          flexShrink={0}
          borderWidth="1px"
          borderColor="semanticNeutral.200"
          borderRadius="lg"
          overflow="hidden"
          bg="cardBG"
        >
          {stepButton('−', labels.decrease, -1)}
          <Input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            aria-label={labels.input}
            value={draft}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            // Largura em `ch` (relativa à fonte do próprio campo), calculada pelo `max`; padding
            // horizontal mínimo (token de espaço).
            w={fieldWidth}
            minW={fieldWidth}
            flexShrink={0}
            px={1}
            h="auto"
            py="10px"
            textAlign="center"
            fontSize="figure"
            fontWeight="bold"
            border="none"
            borderRadius={0}
            borderInline="1px solid"
            borderColor="semanticNeutral.200"
          />
          {stepButton('+', labels.increase, 1)}
        </Flex>
      </Flex>
      <Box aria-live="polite" role="status">
        {intNote && labels.integerOnly && (
          <Text
            fontSize="sm"
            color="feedBack.warnMain"
            mt="4px"
            data-testid="quantity-integer-note"
          >
            {labels.integerOnly}
          </Text>
        )}
      </Box>
    </Box>
  );
}

export default QuantityStepper;
