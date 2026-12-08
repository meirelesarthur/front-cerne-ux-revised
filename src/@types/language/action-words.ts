import type { ActionName } from '@/design/actionIcons';

/**
 * Palavras que abrem o rótulo de um botão e já dizem qual é a ação ("Gerar parcelas",
 * "Exportar dados", "Voltar para a listagem"). Uma entrada por ação do mapa central
 * `design/actionIcons.ts`; alternativas separadas por `|`, em minúsculas. A expressão
 * mais longa vence ("cancelar saldo" antes de "cancelar").
 *
 * Não é texto de tela: é o vocabulário que o `Button` usa para dar o ícone sozinho
 * (`design/actionLabels.ts`). Fica nos arquivos de idioma porque muda com o idioma.
 */
export type ActionWords = Partial<Record<ActionName, string>>;
