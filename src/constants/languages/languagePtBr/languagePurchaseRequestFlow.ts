// Textos da Solicitação trazidos do front oficial em 29/12/2026 (ver `purchase-request-flow.ts` no tipo).
import type { ModulePurchaseRequestFlow } from '@/@types/language/module-request-purchases/purchase-request-flow';

export const languagePurchaseRequestFlow: ModulePurchaseRequestFlow = {
  items: {
    addButton: 'Adicionar Item',
    clearButton: 'Limpar',
    chooseOperation: 'Escolha a operação para adicionar itens.',
    hint: 'A operação do item define os produtos da lista e o que é obrigatório; vazia, vale a de Dados Gerais.',
    tableLabel: 'Itens da solicitação',
    operation: 'Operação',
    sameOperation: 'Mesma da solicitação',
  },
  attachments: {
    hint: 'Anexos são opcionais: use para enviar documentos de apoio ao pedido.',
    tableLabel: 'Anexos da solicitação',
    clearButton: 'Limpar',
  },
  duplicate: {
    action: 'Duplicar',
    title: 'Duplicar solicitação',
    subtitle: 'Cópia da solicitação {code}',
    description:
      'Escolha os itens que vão para a nova solicitação. Nada é gravado até você clicar em "Salvar". Código, situação, anexos, cotações e histórico não são copiados.',
    items: 'Itens',
    quantity: 'Qtd.',
    confirm: 'Abrir nova solicitação',
    cancel: 'Cancelar',
    empty: 'Esta solicitação não tem itens para duplicar.',
    loadError: 'Não foi possível carregar a solicitação. Tente de novo.',
    sourceNotice: 'Cópia da solicitação {code}. Confira os dados e clique em "Salvar" para criar a nova solicitação.',
    leaveTitle: 'Sair sem salvar a cópia?',
    leaveDescription:
      'A nova solicitação ainda não foi criada. Se sair agora, a cópia da solicitação {code} e o que você alterou serão descartados.',
  },
  leave: {
    title: 'Sair sem salvar?',
    description: 'Você alterou esta solicitação e ainda não salvou. Se sair agora, as alterações serão descartadas.',
    stay: 'Continuar editando',
    discard: 'Sair e descartar',
  },
  moreActions: 'Mais ações',
  finish: {
    title: 'Finalizar a solicitação?',
    description: 'A solicitação será encerrada e não poderá mais seguir o fluxo de compra.',
    confirm: 'Finalizar',
    keep: 'Voltar',
  },
  accept: {
    unsavedTitle: 'Alterações não salvas',
    unsavedDescription:
      'Você alterou esta solicitação e ainda não salvou. O aceite usa os dados salvos: salve antes de continuar.',
    saveAndContinue: 'Salvar e continuar',
    backToEditing: 'Voltar à edição',
    generateOrders: 'Aceitar e gerar ordens',
  },
  legacy: {
    reason: 'Registro anterior à Operação',
    nextStep: 'A edição está indisponível: o registro abre só para leitura.',
  },
  pendingApproval: {
    proposal: 'Proposta',
    phases: { science: 'Ciência', approval: 'Aprovação' },
    empty: 'Nada aguardando sua decisão.',
    notFound: 'Pedido não encontrado. Ele pode ter sido excluído.',
  },
};
