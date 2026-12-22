// src/constants/languages/languagePtBr/languageTaxReformCredits.ts
// Fatia 05-I (CONTRATO-05, 3.8) — textos da tela "Crédito presumido" (OBFI5130), FONTE do tipo
// `ModuleTaxReformCredits` (EN e ES seguem a mesma forma). Rótulos e agrupamento iguais ao print do ERP (imagem 14):
// lista (Id, Descrição, vigências), Lei complementar e Configurações. Os textos comuns ficam em `languageTaxReform.common`.
export const languageTaxReformCredits = {
  title: 'Crédito presumido',
  subtitle: 'Crédito presumido da CBS e do IBS, com vigência e configurações (OBFI5130).',
  tableName: 'Crédito presumido',
  fields: {
    code: 'Id',
    description: 'Descrição',
    ibs_valid_from: 'Dt. início IBS',
    ibs_valid_until: 'Dt. final IBS',
    cbs_valid_from: 'Dt. início CBS',
    cbs_valid_until: 'Dt. final CBS',
    lc_reference: 'Lei complementar',
    referenced_classification: 'Classe tributária',
    cbs_presumed_rate: '(%) Crédito presumido CBS',
    ibs_presumed_rate: '(%) Crédito presumido IBS',
    ibs_transition_reduction: '(%) Red. transição IBS',
    ibs_rate: '(%) IBS',
    cbs_rate: '(%) CBS',
    appropriates_via_nfe: 'Apropria NF-e?',
    appropriates_via_event: 'Apropria evento?',
    deducts_presumed_credit: 'Deduz crédito presumido?',
    has_cbs_group: 'CBS crédito presumido?',
    has_ibs_group: 'IBS crédito presumido?',
  },
  classHint: 'Código da classe tributária referenciada, como 410014.',
  notUsedOnce:
    'Ainda não usado pelo Cerne: nenhum campo desta tabela entra no cálculo. A tabela é só registro, como no ERP recebido.',
  detail: {
    title: 'Lei complementar e configurações',
    forCredit: 'Crédito {code}',
    select: 'Escolha um crédito na lista para ver a lei complementar e as configurações.',
    loadError: 'Não foi possível carregar o crédito.',
    lawTitle: 'Lei complementar',
    settingsTitle: 'Configurações',
    noLaw: 'Sem texto de lei complementar.',
  },
};
