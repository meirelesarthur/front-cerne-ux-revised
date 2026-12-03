import type { ModuleFiscalReturn } from '@/@types/language/module-fiscal-return';

export const languageFiscalReturn: ModuleFiscalReturn = {
  pageTitle: 'Devolução',
  title: 'Devolução da {document}',
  subtitleEntry: 'Compra de {partner} · emitida em {date}',
  subtitleSale: 'Venda para {partner} · emitida em {date}',
  kinds: { entry: 'Devolução de compra', sale: 'Devolução de venda' },
  sections: {
    source: 'Nota de origem',
    operation: 'Operação e parceiro',
    items: 'Itens a devolver',
    taxes: 'Impostos da devolução',
    transport: 'Transporte e motivo',
    returns: 'Devoluções desta nota',
  },
  fields: {
    document: 'Número e série',
    supplier: 'Fornecedor',
    customer: 'Cliente',
    issuedAt: 'Emissão',
    farm: 'Fazenda',
    value: 'Valor da nota',
    issuer: 'Emissor',
    operation: 'Operação',
    cfop: 'CFOP',
    reason: 'Motivo da devolução',
    notes: 'Observação',
    freight: 'Frete',
    partnerReason: 'Motivo da troca do parceiro',
    changePartner: 'Trocar parceiro',
  },
  placeholders: {
    operation: 'Escolha a Operação',
    reason: 'Ex.: produto entregue em excesso',
    notes: 'Vai nas informações complementares da nota',
    partner: 'Escolha o parceiro',
    partnerReason: 'Ex.: a devolução vai para outra filial do parceiro',
  },
  hints: {
    operation: 'Só aparecem as Operações que desfazem a Operação da nota de origem.',
    taxes: 'Os impostos são os da nota de origem, na proporção da quantidade devolvida.',
    partner: 'O parceiro é o da nota de origem. Trocar exige permissão e fica registrado com o motivo.',
    partnerLocked: 'Você não tem permissão para trocar o parceiro da devolução.',
    quantity: 'Informe quanto devolver de cada item, até o saldo.',
  },
  balance: {
    item: 'Item',
    bought: 'Comprado',
    sold: 'Vendido',
    returned: 'Já devolvido',
    balance: 'Saldo',
    toReturn: 'Devolver',
    toReturnAria: 'Quantidade a devolver de {item}',
    zeroHint: 'Todo o item já foi devolvido.',
    fieldErrors: { overBalance: 'Passa do saldo.', invalid: 'Quantidade inválida.' },
  },
  taxes: {
    columns: {
      item: 'Item',
      quantity: 'Quantidade',
      products: 'Produtos',
      icms: 'ICMS',
      ipi: 'IPI',
      pis: 'PIS',
      cofins: 'COFINS',
    },
    total: 'Total',
  },
  returns: {
    ariaLabel: 'Devoluções desta nota',
    empty: 'Nenhuma devolução desta nota.',
    columns: { number: 'NF-e', date: 'Data', operation: 'Operação', total: 'Total', status: 'Situação' },
    statuses: { processing: 'Enviando', authorized: 'Autorizada', rejected: 'Rejeitada', cancelled: 'Cancelada' },
    numberPending: 'Em envio',
    cancel: 'Cancelar devolução',
  },
  emptyState: 'Todos os itens desta nota já foram devolvidos.',
  blocks: {
    cancelled: {
      reason: 'A nota de origem está cancelada.',
      nextStep: 'Não há o que devolver de uma nota cancelada.',
    },
    notLaunched: {
      reason: 'A nota de origem ainda não foi lançada.',
      nextStep: 'Confirme a entrada da nota e volte para devolver.',
    },
    exhausted: {
      reason: 'Todos os itens desta nota já foram devolvidos.',
      nextStep: 'Para devolver de novo, cancele uma devolução desta nota.',
    },
    overBalance: {
      reason: 'A quantidade de {item} passa do saldo de {balance} {unit}.',
      nextStep: 'Devolva no máximo o saldo do item.',
    },
    invalid: {
      reason: 'A quantidade de {item} não é válida.',
      nextStep: 'Informe um número positivo, com até 3 casas decimais.',
    },
    empty: {
      reason: 'Nenhum item a devolver.',
      nextStep: 'Informe a quantidade de ao menos um item.',
    },
    noOperation: {
      reason: 'Falta a Operação da devolução.',
      nextStep: 'Escolha a Operação.',
    },
    operation: {
      reason: 'A Operação {operation} não desfaz a Operação da nota de origem.',
      nextStep: 'Escolha uma das Operações oferecidas.',
    },
    partnerPermission: {
      reason: 'Você não tem permissão para trocar o parceiro da devolução.',
      nextStep: 'Volte ao parceiro da nota de origem ou peça a quem tem a permissão.',
    },
    partnerReason: {
      reason: 'Falta o motivo da troca do parceiro.',
      nextStep: 'Informe por que a devolução vai para outro parceiro.',
    },
    reason: {
      reason: 'Falta o motivo da devolução.',
      nextStep: 'Informe o motivo.',
    },
    reasonLength: {
      reason: 'O motivo passa de {max} caracteres.',
      nextStep: 'Resuma o motivo.',
    },
  },
  actions: {
    back: 'Voltar',
    check: 'Conferir e emitir',
    openSource: 'Abrir a nota de origem',
    cancel: 'Cancelar devolução',
  },
  cancel: {
    summaryReturn: 'Devolução NF-e {number} · {partner} · {total}',
    summaryBalance: 'O saldo dos itens volta para a nota de origem.',
  },
  toasts: {
    authorized: 'Devolução autorizada: NF-e {number}.',
    cancelled: 'Devolução cancelada. O saldo voltou para a nota de origem.',
  },
  errors: {
    notFound: 'Nota de origem não encontrada.',
    notAuthorized: 'Só a devolução autorizada pode ser cancelada.',
  },
};
