// src/@types/language/module-goods-origins/index.d.ts
// Decisão do dono de 21/12 ("B") — tipo espelhado do módulo `goodsOrigins` (tela "Origem da mercadoria"). A forma vem
// do dicionário pt-BR (fonte); EN e ES são conferidos contra este tipo.
import type { languageGoodsOrigins } from '@/constants/languages/languagePtBr/languageGoodsOrigins';

type DeepStrings<T> = { [K in keyof T]: T[K] extends string ? string : DeepStrings<T[K]> };

export type ModuleGoodsOrigins = DeepStrings<typeof languageGoodsOrigins>;
