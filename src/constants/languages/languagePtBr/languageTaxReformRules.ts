// src/constants/languages/languagePtBr/languageTaxReformRules.ts
// -----------------------------------------------------------------------------
// Fatia 05-H (CONTRATO-05, 3.5) — textos da tela "CST x classe e documentos permitidos" (OBFI5090) em pt-BR, FONTE do
// tipo `ModuleTaxReformRules` (EN e ES seguem a mesma forma; há teste de paridade). Os textos comuns (origem da linha,
// motivo, avisos, comparação, histórico, erros) ficam em `languageTaxReform.common`.
// Rótulos iguais aos do print do ERP (imagem 11): "Dt. Início", "(%) Red. IBS", "(%) Red. CBS", "(%) Red. Dif.",
// "Trib. Regular?", "Cred. Oper.?", "Mono Padrão?", "Mono Reten?", "Mono Ret?", "Estorno Crédito?", documentos, "RBSN?"
// e "Doação?". NFAg fica só pela sigla: o ERP a traduz como "agronegócio", e a fonte oficial não confirma (A CONFIRMAR).
// -----------------------------------------------------------------------------
export const languageTaxReformRules = {
  title: 'CST x Classe Tributária',
  subtitle:
    'Pares de CST e classe tributária, com vigência, reduções e documentos permitidos (OBFI5090).',
  tableName: 'CST x Classe Tributária',
  note: 'Na nota vale a linha Ativa do par com a maior data de início até a data do documento. Linha em Editando ou Inativa não vale.',
  filters: { cst: 'CST', classification: 'Classe' },
  fields: {
    cst: 'CST',
    classification: 'Classe',
    valid_from: 'Dt. início',
    valid_until: 'Dt. final',
    ibs_reduction_percent: '(%) Red. IBS',
    cbs_reduction_percent: '(%) Red. CBS',
    deferred_reduction_percent: '(%) Red. dif.',
    has_g_trib_regular: 'Trib. regular?',
    has_cred_pres_oper: 'Cred. oper.?',
    has_mono_padrao: 'Mono padrão?',
    has_mono_reten: 'Mono reten?',
    has_mono_retorn: 'Mono ret?',
    has_estorno_credito: 'Estorno crédito?',
    has_gp_bio_diferenca: 'Bio comb.?',
    rbsn_type: 'RBSN?',
    is_donation: 'Doação?',
    applicable_documents: 'Documentos permitidos',
  },
  hints: {
    cst: 'Código do CST do CBS/IBS, como 000.',
    classification: 'Código da classe tributária, como 000001.',
    validFrom:
      'A data de início não muda depois de criada. Para outra vigência do par, crie outra linha.',
    rbsn: 'De 0 a 9. Só o 1 tem o significado confirmado; o dos outros valores aguarda confirmação.',
    documents: 'Marque os documentos em que este par pode ser usado.',
  },
  rbsnOne: '1 - Tributação integral/normal',
  documents: {
    nfe: 'NF-e',
    nfce: 'NFC-e',
    nfe_abi: 'NF-e ABI',
    nfag: 'NFAg',
    nf3e: 'NF3-e',
    nfcom: 'NFCom',
    nfgas: 'NFGas',
    nfse: 'NFS-e',
    nfse_via: 'NFS-e Via',
    cte: 'CT-e',
    cte_os: 'CT-e OS',
    bpe: 'BP-e',
    bpe_ta: 'BP-e TA',
    bpe_tm: 'BP-e TM',
    dere: 'DERE',
    dir: 'DIR',
    duimp: 'DUIMP',
  },
  detail: {
    title: 'Detalhe da linha escolhida',
    select:
      'Escolha uma linha da tabela para ver os grupos, os documentos permitidos e abrir as regras de escolha do par.',
    forRow: '{cst} · classe {classification} · desde {date}',
    loadError: 'Não foi possível carregar o detalhe da linha.',
    groups: 'Grupos',
    documents: 'Documentos permitidos',
    other: 'Outros',
    allowed: 'Permitido',
    notAllowed: 'Não permitido',
    noDocuments: 'Nenhum documento marcado: o par não vale em nenhum documento.',
  },
  choice: {
    button: 'Regras de escolha',
    aria: 'Abrir as regras de escolha de {cst} / {classification}',
    counts: 'NCM {ncm} · Grupos {group} · Destinatários {recipient} · CFOP {cfop}',
    empty: 'Nenhuma regra de escolha cadastrada para este par.',
    hint: 'Abre a tela de regras de escolha já neste par.',
    rowAction: 'Abrir as regras de escolha do par',
  },
};
