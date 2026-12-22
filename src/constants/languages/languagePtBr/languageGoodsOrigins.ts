// src/constants/languages/languagePtBr/languageGoodsOrigins.ts
// Decisão do dono de 21/12 ("B") — tela "Origem da mercadoria" (como a tabela ORIGEM_MERCADORIA do ERP): marca
// Nacional/Importado de cada origem da NF-e, por empresa. Este arquivo é a FONTE do tipo `ModuleGoodsOrigins` (EN e ES
// seguem a mesma forma). Placeholders entre chaves são trocados na tela.

export const languageGoodsOrigins = {
  title: 'Origem da mercadoria',
  help: 'Diz se cada origem da NF-e conta como mercadoria nacional ou importada, como no ERP. Ainda não entra no cálculo do ICMS (o ICMS está por item).',
  readOnly: 'Você pode consultar as origens, mas não alterá-las.',
  noAccess: {
    title: 'Sem acesso à origem da mercadoria',
    reason:
      'Você não tem permissão para consultar esta tabela. Peça acesso a quem administra a sua conta.',
  },
  loading: 'Carregando as origens da mercadoria',
  loadError: 'Não foi possível carregar as origens da mercadoria.',
  retry: 'Tentar de novo',
  empty: 'Nenhuma origem da mercadoria cadastrada.',
  tableLabel: 'Origens da mercadoria',
  columns: {
    code: 'Código',
    description: 'Descrição',
    flag: 'Marca',
    actions: 'Ações',
  },
  flags: {
    N: 'Nacional',
    I: 'Importado',
  },
  overrideBadge: 'Alterado pela empresa',
  defaultHint: 'Padrão: {flag}',
  actions: {
    edit: 'Alterar',
    editAria: 'Alterar a marca da origem {code}',
    restore: 'Restaurar padrão',
    restoreAria: 'Restaurar o padrão da origem {code}',
    rowActions: 'Ações da origem {code}',
  },
  dialog: {
    editTitle: 'Alterar a marca da origem {code}',
    restoreTitle: 'Restaurar o padrão da origem {code}',
    flagLabel: 'Marca',
    restoreInfo: 'A origem volta à marca padrão: {flag}.',
    reasonLabel: 'Motivo',
    reasonPlaceholder: 'Por que a marca está mudando?',
    cancel: 'Cancelar',
    confirmEdit: 'Salvar',
    confirmRestore: 'Restaurar padrão',
  },
  toast: {
    saved: 'Marca da origem {code} salva.',
    restored: 'Padrão da origem {code} restaurado.',
  },
  errors: {
    reasonRequired: 'Informe o motivo da alteração.',
    notFound: 'Esta origem não existe mais. Atualize a lista.',
    flagInvalid: 'Escolha Nacional ou Importado.',
    forbidden: 'Você não tem permissão para esta alteração.',
    generic: 'Não foi possível salvar. Tente de novo.',
  },
};
