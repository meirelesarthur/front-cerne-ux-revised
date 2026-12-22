// src/constants/languages/languageEnUs/languageTaxReformCredits.ts
// Part 05-I (CONTRACT-05, 3.8): texts of the "Presumed credit" screen (OBFI5130). Same shape as the pt-BR source.
// Labels and grouping follow the ERP print: list (Id, Description, validity), Complementary law and Settings.
import type { ModuleTaxReformCredits } from '@/@types/language/module-tax-reform';

export const languageTaxReformCredits: ModuleTaxReformCredits = {
  title: 'Presumed credit',
  subtitle: 'CBS and IBS presumed credit, with validity and settings (OBFI5130).',
  tableName: 'Presumed credit',
  fields: {
    code: 'Id',
    description: 'Description',
    ibs_valid_from: 'IBS start date',
    ibs_valid_until: 'IBS end date',
    cbs_valid_from: 'CBS start date',
    cbs_valid_until: 'CBS end date',
    lc_reference: 'Complementary law',
    referenced_classification: 'Tax class',
    cbs_presumed_rate: '(%) CBS presumed credit',
    ibs_presumed_rate: '(%) IBS presumed credit',
    ibs_transition_reduction: '(%) IBS transition reduction',
    ibs_rate: '(%) IBS',
    cbs_rate: '(%) CBS',
    appropriates_via_nfe: 'Appropriated via NF-e?',
    appropriates_via_event: 'Appropriated via event?',
    deducts_presumed_credit: 'Deducts presumed credit?',
    has_cbs_group: 'CBS presumed credit?',
    has_ibs_group: 'IBS presumed credit?',
  },
  classHint: 'Code of the referenced tax class, such as 410014.',
  notUsedOnce:
    'Not yet used by Cerne: no field in this table enters the calculation. The table is a record only, as in the ERP received.',
  detail: {
    title: 'Complementary law and settings',
    forCredit: 'Credit {code}',
    select: 'Choose a credit in the list to see its complementary law and settings.',
    loadError: 'Could not load the credit.',
    lawTitle: 'Complementary law',
    settingsTitle: 'Settings',
    noLaw: 'No complementary law text.',
  },
};
