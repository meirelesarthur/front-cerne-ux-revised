// src/utils/supplierProductMemory.ts
// -----------------------------------------------------------------------------
// Memória do produto por fornecedor (ESP-19, regra 2 e aceite 2; onda F7a da fila fiscal, 03/12/2026). Regra
// pura, sem React; a mesma da tela e do simulador.
//
//   - A chave é o par FORNECEDOR + CÓDIGO DO ITEM NO FORNECEDOR (o `cProd` do XML). Conhecido o par, o produto
//     vem preenchido na próxima nota; senão, o usuário escolhe (ou cadastra) uma vez e o sistema memoriza.
//   - A memória guarda também a Operação escolhida para o item (premissa PF7-6), que vira a sugestão da próxima.
//   - Corrigir uma associação errada é permitido e fica registrado (antes e depois, quem e quando).
//   - Sem memória, a descrição com 90% ou mais de semelhança PREENCHE o produto, como o Cerne de hoje (API-13;
//     decisão do dono, 04/12/2026, presunção 23); abaixo disso, o usuário escolhe: `suggestByDescription`.
// -----------------------------------------------------------------------------

export interface MemoryProductRef {
  uuid: string;
  name: string;
}

export interface SupplierProductCorrection {
  at: string;
  by: string;
  from: MemoryProductRef;
  to: MemoryProductRef;
}

export interface SupplierProductMemoryEntry {
  supplier_uuid: string;
  supplier_code: string;
  product: MemoryProductRef;
  operation_uuid: string | null;
  learned_at: string;
  learned_by: string;
  /** Correções da associação, a mais nova por último. */
  corrections: SupplierProductCorrection[];
}

/** Código do fornecedor sem espaços nas pontas e sem caixa. */
export const normalizeSupplierCode = (code: string) => code.trim().toUpperCase();

/** Chave da memória: fornecedor + código do item no fornecedor. */
export function supplierMemoryKey(supplierUuid: string, supplierCode: string): string {
  return `${supplierUuid}::${normalizeSupplierCode(supplierCode)}`;
}

/** O produto memorizado para o par, ou `null`. */
export function recallProduct(
  entries: readonly SupplierProductMemoryEntry[],
  supplierUuid: string,
  supplierCode: string
): SupplierProductMemoryEntry | null {
  const key = supplierMemoryKey(supplierUuid, supplierCode);
  return entries.find((entry) => supplierMemoryKey(entry.supplier_uuid, entry.supplier_code) === key) ?? null;
}

export interface RememberInput {
  supplier_uuid: string;
  supplier_code: string;
  product: MemoryProductRef;
  operation_uuid?: string | null;
  by: string;
  at: string;
}

export type RememberChange = 'learned' | 'corrected' | 'unchanged';

/**
 * Memoriza o produto do par. Par novo: aprende. Mesmo produto: só atualiza a Operação. Produto diferente: é uma
 * CORREÇÃO, registrada com antes e depois. Devolve a memória nova (sem mudar a de entrada).
 */
export function rememberProduct(
  entries: readonly SupplierProductMemoryEntry[],
  input: RememberInput
): { entries: SupplierProductMemoryEntry[]; entry: SupplierProductMemoryEntry; change: RememberChange } {
  const current = recallProduct(entries, input.supplier_uuid, input.supplier_code);
  const operation = input.operation_uuid ?? null;
  if (!current) {
    const entry: SupplierProductMemoryEntry = {
      supplier_uuid: input.supplier_uuid,
      supplier_code: normalizeSupplierCode(input.supplier_code),
      product: { ...input.product },
      operation_uuid: operation,
      learned_at: input.at,
      learned_by: input.by,
      corrections: [],
    };
    return { entries: [...entries, entry], entry, change: 'learned' };
  }
  const corrected = current.product.uuid !== input.product.uuid;
  const entry: SupplierProductMemoryEntry = {
    ...current,
    product: corrected ? { ...input.product } : current.product,
    operation_uuid: operation ?? current.operation_uuid,
    corrections: corrected
      ? [...current.corrections, { at: input.at, by: input.by, from: current.product, to: { ...input.product } }]
      : current.corrections,
  };
  return {
    entries: entries.map((item) => (item === current ? entry : item)),
    entry,
    change: corrected ? 'corrected' : 'unchanged',
  };
}

const words = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, ' ')
    .split(' ')
    .filter((word) => word.length > 1);

/** Semelhança entre duas descrições (palavras em comum sobre as do produto), de 0 a 1. */
export function descriptionSimilarity(description: string, productName: string): number {
  const target = new Set(words(productName));
  if (target.size === 0) return 0;
  const source = new Set(words(description));
  let common = 0;
  target.forEach((word) => {
    if (source.has(word)) common += 1;
  });
  return Math.round((common / target.size) * 100) / 100;
}

/**
 * Semelhança mínima para a descrição preencher o produto: 90%, como o Cerne de hoje (API-13; decisão do dono,
 * 04/12/2026, presunção 23). Substitui a sugestão a partir de 60% (PF7-5).
 */
export const DESCRIPTION_MATCH_MIN = 0.9;

/**
 * Produto pela descrição do XML: o mais parecido, a partir do limite (90%). A tela preenche o produto com ele, com a
 * etiqueta de origem; abaixo do limite, nenhum (o usuário escolhe). A memória do fornecedor vem antes.
 */
export function suggestByDescription<T extends MemoryProductRef>(
  description: string,
  products: readonly T[],
  min = DESCRIPTION_MATCH_MIN
): { product: T; score: number } | null {
  let best: { product: T; score: number } | null = null;
  products.forEach((product) => {
    const score = descriptionSimilarity(description, product.name);
    if (score >= min && (!best || score > best.score)) best = { product, score };
  });
  return best;
}
