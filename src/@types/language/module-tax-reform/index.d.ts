// src/@types/language/module-tax-reform/index.d.ts
// Fatia 05-G — tipos do módulo `taxReform` (tabelas da reforma). A forma de cada parte vem do dicionário pt-BR (fonte);
// EN e ES são conferidos contra estes tipos. As quatro telas das partes 05-H e 05-I têm arquivo de textos próprio
// (`languageTaxReform{Rules,Choice,Recipients,Credits}`): o tipo acompanha o arquivo pt-BR de cada uma.
import type { languageTaxReform } from '@/constants/languages/languagePtBr/languageTaxReform';
import type { languageTaxReformChoice } from '@/constants/languages/languagePtBr/languageTaxReformChoice';
import type { languageTaxReformCredits } from '@/constants/languages/languagePtBr/languageTaxReformCredits';
import type { languageTaxReformRecipients } from '@/constants/languages/languagePtBr/languageTaxReformRecipients';
import type { languageTaxReformRules } from '@/constants/languages/languagePtBr/languageTaxReformRules';

type DeepStrings<T> = { [K in keyof T]: T[K] extends string ? string : DeepStrings<T[K]> };

export type ModuleTaxReformBase = DeepStrings<typeof languageTaxReform>;
export type ModuleTaxReformRules = DeepStrings<typeof languageTaxReformRules>;
export type ModuleTaxReformChoice = DeepStrings<typeof languageTaxReformChoice>;
export type ModuleTaxReformRecipients = DeepStrings<typeof languageTaxReformRecipients>;
export type ModuleTaxReformCredits = DeepStrings<typeof languageTaxReformCredits>;

/** `languageGB.taxReform`: comum + 5050/5060/5070/5080 (esta parte) + `rules`, `choice`, `recipients`, `credits`. */
export type ModuleTaxReform = ModuleTaxReformBase & {
  rules: ModuleTaxReformRules;
  choice: ModuleTaxReformChoice;
  recipients: ModuleTaxReformRecipients;
  credits: ModuleTaxReformCredits;
};
