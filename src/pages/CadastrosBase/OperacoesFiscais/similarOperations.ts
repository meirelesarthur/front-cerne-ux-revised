// src/pages/CadastrosBase/OperacoesFiscais/similarOperations.ts
// -----------------------------------------------------------------------------
// Regras PURAS das Operações parecidas (ESP-08, regra 10 e aceite 7; T-05, estado de exceção). Onda F5 da fila
// fiscal (03/12/2026). Portável.
//   - parecidas = ATIVAS com o mesmo tipo de operação, a mesma direção e o mesmo CFOP do cenário principal
//     (dentro do estado; na falta, para outro estado);
//   - ao criar ou salvar, o sistema avisa e sugere reutilizar; a lista destaca os grupos e permite desativar as
//     cópias (fica a escolhida; as outras são desativadas, nunca excluídas).
// -----------------------------------------------------------------------------

export interface SimilarCandidate {
  uuid: string;
  name: string;
  is_enabled: boolean;
  operation_type_uuid: string | null;
  direction: 'entrada' | 'saida' | null;
  /** CFOP do cenário principal. */
  cfop: string | null;
}

/** Chave do grupo (tipo + direção + CFOP); `null` quando falta algum dos três. */
export function similarityKey(op: Pick<SimilarCandidate, 'operation_type_uuid' | 'direction' | 'cfop'>): string | null {
  if (!op.operation_type_uuid || !op.direction || !op.cfop) return null;
  return `${op.operation_type_uuid}|${op.direction}|${op.cfop}`;
}

/** As outras Operações ativas parecidas com a candidata (ela mesma fica de fora pelo uuid). */
export function findSimilarOperations<T extends SimilarCandidate>(
  candidate: Pick<SimilarCandidate, 'operation_type_uuid' | 'direction' | 'cfop'> & { uuid?: string | null },
  operations: readonly T[]
): T[] {
  const key = similarityKey(candidate);
  if (!key) return [];
  return operations
    .filter((op) => op.is_enabled && op.uuid !== candidate.uuid && similarityKey(op) === key)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/** Os grupos de parecidas (2 ou mais ativas com a mesma chave), cada um em ordem de nome. */
export function similarOperationGroups<T extends SimilarCandidate>(operations: readonly T[]): { key: string; operations: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const op of operations) {
    const key = op.is_enabled ? similarityKey(op) : null;
    if (!key) continue;
    groups.set(key, [...(groups.get(key) ?? []), op]);
  }
  return [...groups.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([key, list]) => ({ key, operations: [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')) }))
    .sort((a, b) => a.operations[0].name.localeCompare(b.operations[0].name, 'pt-BR'));
}

/** "Desativar cópias": fica a escolhida; as outras do grupo são desativadas. */
export function copiesToDeactivate(group: readonly Pick<SimilarCandidate, 'uuid'>[], keepUuid: string): string[] {
  if (!group.some((op) => op.uuid === keepUuid)) return [];
  return group.filter((op) => op.uuid !== keepUuid).map((op) => op.uuid);
}
