// src/utils/requisitionCostCenter.ts
// -----------------------------------------------------------------------------
// CENTRO DE CUSTO OBRIGATÓRIO NA SAÍDA (onda F7b da fila fiscal, 03/12/2026): ESP-34, regras 5 e 6 e aceite 3. O
// item de estoque entra no custo quando sai, no centro de custo informado na saída; a saída sem centro não é
// concluída (C-16, com a explicação e o campo a preencher). Regra pura, sem React: a mesma da tela da Requisição
// e do simulador (`requisitionsDemo.ts`), com a mesma frase.
// -----------------------------------------------------------------------------

/** Item da saída como a regra lê: só o centro de custo importa. */
export interface RequisitionCostLine {
  cost_center: string | null | undefined;
}

export interface RequisitionCostProblem {
  /** Itens sem centro, base 1 (na ordem da tela). */
  rows: number[];
}

/** Itens da saída sem centro de custo; `null` = todos têm. Saída sem item não é assunto desta regra. */
export function requisitionCostCenter(items: readonly RequisitionCostLine[]): RequisitionCostProblem | null {
  const rows = items.map((item, index) => (String(item.cost_center ?? '').trim() ? 0 : index + 1)).filter((row) => row > 0);
  return rows.length > 0 ? { rows } : null;
}

/** Textos (do i18n da tela; o simulador usa os de PT-BR). Marcas: {row} e {count}. */
export interface RequisitionCostTexts {
  one: string;
  many: string;
}

/** A recusa em frase, a mesma na tela e no simulador. */
export function requisitionCostCenterText(problem: RequisitionCostProblem, texts: RequisitionCostTexts): string {
  return problem.rows.length === 1
    ? texts.one.replace('{row}', String(problem.rows[0]))
    : texts.many.replace('{count}', String(problem.rows.length));
}
