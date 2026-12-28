// Tradução PT-BR do PROTÓTIPO de Tipos de ocorrência (28/12/2026; não portar).

import type { ModuleOccurrenceTypes } from '@/@types/language/module-occurrence-types';

export const languageOccurrenceTypes: ModuleOccurrenceTypes = {
  singularLabel: 'Tipo de ocorrência',
  list: {
    pageTitle: 'Tipos de Ocorrência',
    pageSubtitle: 'Administre o que pode acontecer durante a execução de um apontamento.',
    deletedToast: 'Tipo de ocorrência removido com sucesso',
    table: {
      name: 'Nome',
      interrupts: 'Interrompe',
      asksItems: 'Pede itens',
      allowsPurchase: 'Permite compra',
      status: 'Status',
      active: 'Ativo',
      inactive: 'Inativo',
      yes: 'Sim',
      no: 'Não',
    },
    actions: { edit: 'Editar', delete: 'Excluir' },
    emptyState: {
      titleEmpty: 'Nenhum tipo de ocorrência cadastrado.',
      descriptionEmpty: 'Comece adicionando o primeiro tipo de ocorrência.',
      titleFiltered: 'Nenhum tipo de ocorrência encontrado.',
      descriptionFiltered: 'Tente limpar a busca.',
      cta: 'Novo Tipo de Ocorrência',
    },
  },
  form: {
    title: { create: 'Novo Tipo de Ocorrência', edit: 'Editar Tipo de Ocorrência' },
    fields: { name: 'Nome', description: 'Descrição', isEnabled: 'Status' },
    placeholders: { name: 'Ex.: Falta de material', description: 'Descrição opcional' },
    sections: { behavior: 'O que a ocorrência faz' },
    params: {
      interrupts_execution: 'Interrompe a execução',
      asks_items: 'Pede os itens em falta',
      allows_purchase_request: 'Permite solicitar compra',
      requires_diagnosis: 'Pede diagnóstico',
    },
    hints: {
      interrupts_execution:
        'O Apontamento sai de execução e fica "Interrompido" até o escritório resolver a ocorrência.',
      asks_items: 'Quem registra informa os produtos e as quantidades que faltaram.',
      allows_purchase_request:
        'O escritório abre a solicitação de compra a partir da ocorrência, já com os itens. Só com "Pede os itens em falta".',
      requires_diagnosis: 'Pede diagnóstico e recomendação. É a ocorrência que atende o Tipo de serviço que a exige.',
    },
    validation: { nameRequired: 'O nome é obrigatório' },
  },
};
