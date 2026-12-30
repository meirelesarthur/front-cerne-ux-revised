// src/utils/modalityBcPauta.ts
// -----------------------------------------------------------------------------
// Modalidade da base de cálculo do ICMS "1 - Pauta (Valor)" (`modality_bc` = 1): o sistema não a calcula (o motor usaria
// o valor da operação e o ICMS sairia errado) e a API recusa. Igual ao front oficial (DEC-485; 29/12/2026): a opção
// continua à vista, desabilitada e com o motivo; um cadastro antigo que já tenha 1 mostra o valor e o aviso.
// -----------------------------------------------------------------------------

import type { Option } from '@/@types/option';

export const MODALITY_BC_PAUTA = 1;

export const isModalityBcPauta = (value: unknown): boolean =>
  value !== null && value !== undefined && value !== '' && Number(value) === MODALITY_BC_PAUTA;

/** As mesmas opções, com a Pauta desabilitada e o motivo no rótulo (sem tirar: o valor gravado precisa aparecer). */
export function withPautaDisabled<T extends string | number>(options: Option<T>[], reason: string): Option<T>[] {
  return options.map((option) =>
    isModalityBcPauta(option.value) ? { ...option, disabled: true, label: `${option.label} — ${reason}` } : option
  );
}
