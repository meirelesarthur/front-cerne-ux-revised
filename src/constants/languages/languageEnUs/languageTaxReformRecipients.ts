// src/constants/languages/languageEnUs/languageTaxReformRecipients.ts
// Part 05-I (CONTRACT-05, 3.7): texts of the "Recipient classification" screen (OBFI5120). Same shape as the pt-BR
// source. Field labels follow the ERP print; shared texts live in `languageTaxReform.common`.
import type { ModuleTaxReformRecipients } from '@/@types/language/module-tax-reform';

export const languageTaxReformRecipients: ModuleTaxReformRecipients = {
  title: 'Recipient classification',
  subtitle:
    'Classifications used on people to choose the tax reform rule (OBFI5120). The classification is chosen on each person.',
  tableName: 'Recipient classification',
  fields: {
    code: 'Id',
    description: 'Description',
    is_taxpayer: 'Taxpayer?',
    is_rural_producer: 'Producer?',
    is_simples_national: 'Simplified tax regime?',
    is_cooperative: 'Cooperative?',
    declares_presumed_credit: 'Declares presumed credit?',
  },
  codeHint: 'If left blank, the system uses the next number.',
  protectedNote:
    'Standard classifications 1, 3 and 6 cannot be deactivated or renumbered: the issuer-condition calculation depends on them.',
};
