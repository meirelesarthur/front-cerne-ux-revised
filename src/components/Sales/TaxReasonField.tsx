// src/components/Sales/TaxReasonField.tsx
// -----------------------------------------------------------------------------
// UT-001228/UT-001229 (DEC-534, P7) — "Motivo da alteração dos tributos". Aparece só quando o documento já passou do
// marco da foto fiscal (orçamento enviado, Pedido criado) E houve mudança fiscal. Composição do DS (UX-GAP de
// composição, sem layout novo): `BlockNotice` informativo com a explicação + `Textarea` do formulário, no padrão do
// `ChangeSaveDialog`. Limite lido do gerado (`FIELD_LIMITS.{BudgetRequest,OrderRequest}.tax_reason`), nunca fixo.
// Estados: visível com campo vazio (obrigatório), com erro (local ou 422 da API), preenchido. Tokens do tema.
// -----------------------------------------------------------------------------

import { forwardRef, type ChangeEvent, type FocusEvent } from 'react';

import { Box } from '@chakra-ui/react';

import { Textarea } from '@/components/Form/Textarea';
import { BlockNotice } from '@/components/ui/BlockNotice';

export interface TaxReasonFieldProps {
  name: string;
  label: string;
  hint: string;
  maxLength: number;
  error?: string;
  disabled?: boolean;
  onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  onBlur?: (event: FocusEvent<HTMLTextAreaElement>) => void;
  testId?: string;
}

export const TaxReasonField = forwardRef<HTMLTextAreaElement, TaxReasonFieldProps>(
  function TaxReasonField(
    { name, label, hint, maxLength, error, disabled, onChange, onBlur, testId },
    ref
  ) {
    return (
      <Box mt={6} data-testid={testId}>
        <BlockNotice tone="info" mt={0} reason={hint} />
        <Box mt={3}>
          <Textarea
            ref={ref}
            name={name}
            label={label}
            maxLength={maxLength}
            isRequired
            error={error}
            disabled={disabled}
            onChange={onChange}
            onBlur={onBlur}
          />
        </Box>
      </Box>
    );
  }
);

export default TaxReasonField;
