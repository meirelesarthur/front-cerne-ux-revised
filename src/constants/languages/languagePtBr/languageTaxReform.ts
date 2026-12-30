// src/constants/languages/languagePtBr/languageTaxReform.ts
// -----------------------------------------------------------------------------
// Fatia 05-G (CONTRATO-05) — textos das tabelas da reforma (telas 5050 a 5130 do ERP) em pt-BR, FONTE do tipo
// `ModuleTaxReformBase` (EN e ES seguem a mesma forma; há teste de paridade).
//   - `common`: tudo que as oito telas dividem (origem da linha, motivo, avisos, comparação, histórico, erros).
//     As partes 05-H e 05-I usam `languageGB.taxReform.common` e escrevem só o que é da tela delas nos arquivos
//     próprios (`languageTaxReformRules`, `...Choice`, `...Recipients`, `...Credits`).
//   - `groups`, `rates`, `csts`, `classes`: as quatro telas desta parte.
// Nomes de campo e ordem iguais aos prints do ERP (imagens 6 a 10); "Ainda não usado pelo Cerne" é marca discreta. O
// selo "Dado da lei" saiu em 29/12/2026 (front oficial); o aviso ao gravar um valor da lei continua.
// -----------------------------------------------------------------------------

export const languageTaxReform = {
  common: {
    title: 'Tabelas da reforma',
    tabs: { data: 'Dados', history: 'Histórico' },
    readOnly:
      'Você pode consultar as tabelas, mas não alterá-las. Para alterar, peça a permissão de edição das tabelas da reforma.',
    noAccess: {
      title: 'Sem acesso às tabelas da reforma',
      reason:
        'Você não tem permissão para ver estas tabelas. Peça acesso a quem administra a sua conta.',
    },
    loadError: 'Não foi possível carregar a tabela.',
    retry: 'Tentar de novo',
    loading: 'Carregando a tabela',
    pending: {
      title: 'Esta tela ainda não foi entregue',
      reason:
        'O item do menu já está no lugar, mas a tela desta tabela entra numa próxima entrega. Enquanto isso, as outras tabelas da reforma já podem ser consultadas.',
    },
    empty: 'Nenhuma linha nesta tabela.',
    emptyFiltered: 'Nenhuma linha com esses filtros.',
    yes: 'Sim',
    no: 'Não',
    noValue: '—',
    notUsed: 'Ainda não usado pelo Cerne',
    footnote:
      'Cada empresa edita a sua cópia. O que você altera vale só para esta empresa; o padrão da GB e as outras empresas não mudam.',
    copy: {
      pendingTitle: 'A cópia das tabelas da reforma desta empresa ainda não terminou',
      pendingReason:
        'Enquanto a cópia não termina, o cálculo usa o padrão da GB e a edição fica desligada. Tente de novo em alguns minutos.',
      failedReason:
        'A cópia falhou e será refeita. Enquanto isso o cálculo usa o padrão da GB e a edição fica desligada. Se o aviso continuar, fale com o suporte.',
      standardVersion: 'Padrão da GB: {version}',
      appliedVersion: 'Sua cópia: {version}',
    },
    origin: {
      standard: 'Padrão',
      customized: 'Alterada por você',
      created: 'Criada por você',
      default_changed: 'O padrão mudou',
    },
    status: { inactive: 'Inativo', active: 'Ativo', draft: 'Editando' },
    columns: { origin: 'Origem', status: 'Situação', actions: 'Ações' },
    filters: {
      searchLabel: 'Buscar',
      searchPlaceholder: 'Código ou descrição',
      all: 'Todas',
      changed: 'Só o que alterei',
      defaultChanged: 'O padrão mudou ({count})',
      statusLabel: 'Situação',
      statusAll: 'Todas as situações',
      rowStateLabel: 'Linhas',
    },
    pagination: {
      summary: '{from} a {to} de {total}',
      previous: 'Anterior',
      next: 'Próxima',
      page: 'Página {page} de {last}',
    },
    actions: {
      new: 'Nova linha',
      edit: 'Alterar',
      continue: 'Continuar',
      back: 'Voltar',
      save: 'Gravar',
      cancel: 'Cancelar',
      close: 'Fechar',
      activate: 'Ativar',
      deactivate: 'Inativar',
      backToDraft: 'Voltar a Editando',
      compare: 'Ver diferença',
      adopt: 'Adotar o padrão',
      adoptAll: 'Adotar o padrão em todas',
      history: 'Histórico da linha',
      rowActions: 'Ações da linha',
    },
    form: {
      newTitle: '{table}: nova linha',
      editTitle: '{table}: alterar linha',
      keyLocked: 'A chave não muda depois de criada.',
      generated: 'Em branco, o sistema usa o próximo número.',
      fieldErrors: {
        required: 'Preencha este campo.',
        integer: 'Use só números inteiros.',
        number: 'Use um número, como 10,4.',
        range: 'Use um valor de 0 a 100.',
        date: 'Use uma data válida.',
        year: 'Use um ano com 4 dígitos, como 2027.',
      },
      standardSelect: 'Escolha',
      municipalityPlaceholder: 'Busque pelo nome ou pelo código do município',
    },
    confirm: {
      title: 'Confirmar a gravação',
      changesTitle: 'O que muda',
      change: '{field}: {before} → {after}',
      createLine: '{field}: {value}',
      noChanges: 'Nenhum campo foi alterado.',
      scope: 'A mudança vale só para esta empresa. O padrão da GB e as outras empresas não mudam.',
      checking: 'Conferindo os avisos',
      checkFailed: 'Não foi possível conferir os avisos agora. Você ainda pode gravar.',
      warningsTitle: 'Avisos (não impedem a gravação)',
    },
    warnings: {
      law: 'Este valor vem da lei: {source}. O seu será usado em todas as notas novas desta empresa, e a SEFAZ pode recusar a nota.',
      lawNoSource:
        'Este valor vem da lei. O seu será usado em todas as notas novas desta empresa, e a SEFAZ pode recusar a nota.',
      lawFields: 'Campos da lei alterados: {fields}.',
      tie: 'Empate: há mais de uma linha ativa no mesmo nível. Como no ERP, as duas são descartadas e a nota segue para o próximo nível, até o par padrão da empresa.',
      commonSaleCfop:
        'O CFOP {cfop} é de venda comum: esta regra vem antes do NCM e do grupo fiscal.',
      pairHasLists: 'O par também tem lista de {lists}: a regra só vale quando tudo combina.',
      yearFallback: 'A sua cópia não tem o ano {year}: o cálculo usa a linha do padrão da GB.',
    },
    statusChange: {
      title: 'Mudar a situação',
      impact: '{row}: situação {from} → {to}',
      activateNote: 'Linha ativa passa a valer no cálculo das notas novas desta empresa.',
      deactivateNote: 'Linha inativa ou em edição não vale no cálculo.',
    },
    diff: {
      title: 'Comparar com o padrão da GB',
      field: 'Campo',
      standard: 'Padrão da GB',
      mine: 'Sua cópia',
      changed: 'Diferente',
      same: 'Igual',
      loadError: 'Não foi possível comparar com o padrão.',
      noDifferences: 'Esta linha está igual ao padrão da GB.',
      createdNote:
        'Esta linha foi criada pela empresa e não existe no padrão da GB: não há o que comparar.',
      changedBanner:
        'O padrão da GB mudou depois da sua última alteração. Veja a diferença e decida.',
    },
    adopt: {
      rowTitle: 'Adotar o padrão',
      allTitle: 'Adotar o padrão em todas as linhas avisadas',
      rowImpact: '{row} volta ao valor do padrão da GB.',
      allImpact: '{count} linhas voltam ao valor do padrão da GB.',
      replaces:
        'O que a empresa alterou nelas é substituído. O histórico guarda o antes e o depois.',
      fieldLine: '{field}: {before} → {after}',
    },
    history: {
      title: 'Histórico',
      empty: 'Nenhuma alteração registrada.',
      error: 'Não foi possível carregar o histórico.',
      resourceLabel: 'Tabela',
      allTables: 'Todas as tabelas',
      by: '{name}',
      unknownAuthor: 'Sistema',
      loadMore: 'Carregar mais',
      restore: 'Restaurar',
      restoreTitle: 'Restaurar esta alteração',
      restoreImpact: 'O valor volta ao que estava antes desta alteração.',
      defaultUpdate: 'Atualização do padrão da GB',
      events: {
        created: 'Criada',
        updated: 'Alterada',
        status: 'Situação',
        adopted: 'Padrão adotado',
        restored: 'Restaurada',
        default_update: 'Atualização do padrão da GB',
      },
      noChanges: 'Sem campos alterados.',
      reason: 'Motivo: {reason}',
      ariaLabel: 'Histórico de alterações das tabelas da reforma',
      rowTitle: 'Histórico de {row}',
    },
    toasts: {
      created: 'Linha criada.',
      saved: 'Linha gravada.',
      statusChanged: 'Situação alterada.',
      adopted: 'Padrão adotado.',
      adoptedAll: '{count} linhas voltaram ao padrão.',
      restored: 'Alteração restaurada.',
      linked: 'CST ligado à classe.',
    },
    errors: {
      reasonRequired: 'Escreva o motivo da alteração.',
      notFound: 'A linha não existe mais nesta empresa. Atualize a lista.',
      copyNotReady:
        'A cópia das tabelas desta empresa ainda não terminou. Tente de novo em alguns minutos.',
      duplicateKey: 'Já existe uma linha com esta chave.',
      protectedRow:
        'Esta linha não pode ser renumerada nem inativada: o cálculo das notas depende dela.',
      inUse:
        'Esta linha está em uso em parâmetros, Operação, produto ou pessoa. Troque o uso antes de inativar.',
      ownerMismatch: 'O grupo ou a classificação escolhida é de outra empresa.',
      standardReadonly: 'O padrão da GB não é editado por aqui.',
      statusNotAllowed:
        'Esta tabela não tem situação: não dá para ativar nem inativar suas linhas.',
      duplicateRecipientCombination:
        'Já existe uma classificação com essa combinação de marcas (mesmo inativa). Edite a existente.',
      referenceNotFound:
        'O registro escolhido não existe mais. Atualize a lista e escolha de novo.',
      keyImmutable:
        'Ao alterar, a chave da linha não muda (CFOP, Operação e par). Para outra chave, inclua uma linha nova.',
      forbidden: 'Você não tem permissão para esta ação.',
      generic: 'Não foi possível gravar agora. Tente de novo.',
    },
  },
  groups: {
    title: 'Grupo fiscal de produto',
    subtitle:
      'Grupos que classificam o produto para a regra da reforma. O grupo é escolhido em cada produto.',
    tableName: 'Grupo fiscal de produto',
    fields: { code: 'Id', description: 'Descrição' },
    codeHint: 'Em branco, o sistema usa o próximo número.',
    note: 'A situação do grupo só filtra o seletor do produto; o cálculo não a usa.',
  },
  rates: {
    title: 'Alíquotas e transição',
    subtitle:
      'Parâmetros da CBS e do IBS por ano, transição tributária e alíquotas por estado e município.',
    sections: {
      general: 'Parâmetros gerais (CBS/IS/IBS)',
      transitions: 'Transição tributária',
      states: 'IBS estadual',
      cities: 'IBS municipal',
    },
    tableNames: {
      general: 'Parâmetros gerais',
      transitions: 'Transição tributária',
      states: 'IBS estadual',
      cities: 'IBS municipal',
    },
    fields: {
      year: 'Ano',
      starts_on: 'Início da vigência',
      cbs_rate: '(%) CBS',
      is_rate: '(%) IS',
      ibs_state_rate: '(%) IBS UF',
      ibs_municipal_rate: '(%) IBS Mun.',
      sums_into_invoice_total: 'Soma no total da NF?',
      icms_percent: '(%) ICMS',
      iss_percent: '(%) ISS',
      ibs_percent: '(%) IBS',
      uf: 'UF',
      state: 'Estado',
      valid_from: 'Início da vigência',
      rate: '(%) IBS',
      ibge_code: 'Código IBGE',
      city: 'Município',
    },
    filters: { year: 'Ano', uf: 'UF', ibge: 'Código IBGE' },
    startsOnHint: 'Vazio = a partir de 1º de janeiro do ano. Em 2027 o padrão começa em 01/03/2027.',
    startsOnOtherYear: 'A data é de outro ano que o da linha ({year}).',
    startsOnDefault: '01/01/{year}',
    yearProtected:
      'A linha do ano não pode ser excluída nem inativada, só alterada: sem ela o cálculo cai no padrão da GB e a nota avisa.',
    onlyRecord:
      'Estado, município e transição ficam só como registro até a lei publicar e o cálculo passar a usá-los.',
  },
  csts: {
    title: 'CST do CBS/IBS',
    subtitle:
      'Códigos de situação tributária da CBS e do IBS e os indicadores de cada um.',
    tableName: 'CST do CBS/IBS',
    fields: {
      code: 'Id',
      description: 'Descrição',
      has_redutor_bc: 'Redutor BC?',
      has_g_ibs_cbs: 'Ind. CBS/IBS?',
      has_g_ibs_cbs_mono: 'Ind. IBS/CBS mono?',
      has_g_red: 'Ind. redução?',
      has_g_dif: 'Ind. diferido?',
      has_g_transf_cred: 'Ind. transf. créd.?',
      has_g_cred_pres_ibs_zfm: 'Ind. créd. pres. IBS ZFM?',
      has_g_ajuste_compet: 'Ind. ajuste compet.?',
    },
    codeHint: 'Até 5 caracteres.',
  },
  classes: {
    title: 'Classe tributária',
    subtitle: 'Classes tributárias da lei e os CST ligados a cada uma.',
    tableName: 'Classe tributária',
    fields: {
      code: 'Id',
      name: 'Nome',
      description: 'Descrição',
      lc_text: 'Redação LC',
      lc_reference: 'LC',
      valid_from: 'Dt. início',
      valid_until: 'Dt. final',
    },
    codeHint: '6 dígitos, como 000001.',
    linked: {
      title: 'CST do CBS/IBS ligados à classe',
      forClass: 'Classe {code}',
      id: 'Id',
      description: 'Descrição',
      empty: 'Nenhum CST ligado a esta classe.',
      select: 'Escolha uma classe na tabela para ver os CST ligados a ela.',
      showLinked: 'CST ligados',
      link: 'Ligar CST',
      linkTitle: 'Ligar um CST à classe {code}',
      cstLabel: 'CST',
      cstPlaceholder: 'Escolha o CST',
      validFromLabel: 'Vigência a partir de',
      linkNote:
        'Ligar cria a regra da tela CST × classe em Editando, com os padrões do banco. Desligar exclui a ligação criada pela empresa e inativa a que veio do padrão da GB.',
      loadError: 'Não foi possível carregar os CST.',
      required: 'Escolha o CST e a data de início.',
      sectionTitle: 'CSTs ligados',
      validFrom: 'Vigência',
      status: 'Situação',
      actions: 'Ações',
      unlink: 'Desligar',
      unlinkTitle: 'Desligar o CST {cst} da classe {code}',
      unlinkNote:
        'Desligar exclui a ligação criada pela empresa e inativa a que veio do padrão da GB. Se o CST estiver em uso, o sistema recusa e mostra onde.',
      unlinked: 'CST desligado da classe.',
      unlinkedSummary: 'CST desligado: {parts}.',
      unlinkedDeletedOne: '{count} regra excluída',
      unlinkedDeletedMany: '{count} regras excluídas',
      unlinkedInactivatedOne: '{count} regra inativada',
      unlinkedInactivatedMany: '{count} regras inativadas',
      inUseTitle: 'Este CST está em uso e não pode ser desligado.',
      inUseLead: 'Em uso em:',
      inUseItem: '{label} ({count})',
      inUseHelp: 'Tire o uso nesses lugares antes de desligar o CST da classe.',
      noStandardPairs: 'O padrão da GB não tem nenhum CST que forme par com esta classe.',
      pairsLoadError: 'Não foi possível carregar os CST do padrão para esta classe.',
    },
  },
};
