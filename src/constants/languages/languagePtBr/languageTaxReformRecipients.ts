// src/constants/languages/languagePtBr/languageTaxReformRecipients.ts
// Fatia 05-I (CONTRATO-05, 3.7) — textos da tela "Classificação do destinatário" (OBFI5120), FONTE do tipo
// `ModuleTaxReformRecipients` (EN e ES seguem a mesma forma). Rótulos iguais ao print do ERP (imagem 13). Os textos
// comuns (origem da linha, motivo, avisos, histórico) ficam em `languageTaxReform.common`.
export const languageTaxReformRecipients = {
  title: 'Classificação do destinatário',
  subtitle:
    'Classificações usadas nas pessoas para escolher a regra da reforma (OBFI5120). A classificação é escolhida em cada pessoa.',
  tableName: 'Classificação do destinatário',
  fields: {
    code: 'Id',
    description: 'Descrição',
    is_taxpayer: 'Contribuinte?',
    is_rural_producer: 'Produtor?',
    is_simples_national: 'Simples Nacional?',
    is_cooperative: 'Cooperativa?',
    declares_presumed_credit: 'Decl. créd. presum.?',
  },
  codeHint: 'Em branco, o sistema usa o próximo número.',
  protectedNote:
    'As classificações 1, 3 e 6 do padrão não podem ser inativadas nem renumeradas: o cálculo da condição do emissor depende delas.',
};
