// src/@types/language/module-ibs-cbs-defaults/index.d.ts
// UT-001065 — tipo espelhado do módulo `ibsCbsDefaults` (tela "IBS/CBS padrão"). A forma vem do dicionário pt-BR
// (fonte); EN e ES são conferidos contra este tipo.
import type { languageIbsCbsDefaults } from '@/constants/languages/languagePtBr/languageIbsCbsDefaults';

type DeepStrings<T> = { [K in keyof T]: T[K] extends string ? string : DeepStrings<T[K]> };

export type ModuleIbsCbsDefaults = DeepStrings<typeof languageIbsCbsDefaults>;
