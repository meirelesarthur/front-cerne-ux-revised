// src/@types/language/module-operation-fiscal-list/index.ts
// -----------------------------------------------------------------------------
// Textos da lista de Operações por intenção (T-05), de "Usar modelos" (pacote padrão, ESP-13), de "Desativar
// cópias" (Operações parecidas, ESP-08, regra 10) e da criação com o seletor por intenção (C-11). Onda F5 da fila
// fiscal (03/12/2026; protótipo, não portar enquanto a API não existir). Os rótulos comuns (grupos, direção,
// origem, situação, CFOP, completude, uso, recusas) ficam em `operationFiscal`.
// -----------------------------------------------------------------------------

export interface ModuleOperationFiscalList {
  pageSubtitle: string;
  actions: {
    useTemplates: string;
    newOperation: string;
    /** Botão do estado de erro da consulta. */
    retry: string;
  };
  /** Filtro rápido ao lado da busca (ESP-08, aceite 8). */
  quick: {
    ariaLabel: string;
    all: string;
    incomplete: string;
    unused: string;
  };
  /** Painel de filtros. */
  filter: {
    title: string;
    direction: string;
    directionAll: string;
    group: string;
    groupAll: string;
    status: string;
    statusAll: string;
  };
  table: {
    operation: string;
    direction: string;
    cfop: string;
    usage: string;
    /** Dica do cabeçalho "Uso em 90 dias". */
    usageHint: string;
    status: string;
    completeness: string;
    /** Coluna "Última alteração" (07/12/2026): data e quem alterou por último. */
    updated: string;
  };
  /** "Modelo: {name}". */
  templateOf: string;
  /** Dica da etiqueta de origem: o que é modelo, cópia renomeada e própria. */
  originHints: { template: string; renamed: string; own: string };
  /** Linha do grupo: "{group} · {count}". */
  groupRow: string;
  empty: {
    title: string;
    description: string;
    filteredTitle: string;
    filteredDescription: string;
    /** Dica da ação desabilitada para quem só consulta. */
    readOnlyHint: string;
  };
  /** Aviso das Operações parecidas (C-16). */
  similar: {
    /** "{count}" e "{names}". */
    reason: string;
    /** Vários grupos num aviso só: "{count}" = quantidade de grupos (sempre 2 ou mais). */
    groupsReason: string;
    nextStep: string;
    action: string;
  };
  /** Diálogo "Desativar cópias". */
  copies: {
    title: string;
    description: string;
    keep: string;
    willDeactivate: string;
    continue: string;
    cancel: string;
    saveTitle: string;
    confirm: string;
    impactOne: string;
    impactMany: string;
    draftsOne: string;
    draftsMany: string;
    doneOne: string;
    doneMany: string;
  };
  /** Diálogo "Usar modelos" (ESP-13). */
  package: {
    title: string;
    subtitle: string;
    cancel: string;
    confirmOne: string;
    confirmMany: string;
    confirmNone: string;
    inUse: string;
    allInUse: string;
    /** "{regime}: {status}". */
    readinessFor: string;
    /** Dica do selo "Incompleto". */
    incompleteHint: string;
    createdOne: string;
    createdMany: string;
    createdNone: string;
    selectAll: string;
    clearAll: string;
  };
  /** Criação a partir de um modelo (C-11). */
  create: {
    templateHint: string;
    /** Uma parecida: "{names}". */
    similarReason: string;
    /** Duas ou mais: "{count}" e "{names}". */
    similarReasonMany: string;
    similarNextStep: string;
    similarNextStepMany: string;
    /** "Abrir {name}". */
    openSimilar: string;
    createdToast: string;
  };
}
