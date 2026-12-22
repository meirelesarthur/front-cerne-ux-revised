// src/pages/BaseRegistrations/TaxReform/shared/taxReformRoutes.ts
// -----------------------------------------------------------------------------
// Fatia 05-G — as OITO telas das tabelas da reforma: id do item do menu, caminho e permissão. Fonte única para o
// menu (`navigationTree.ts`), o router (`router/taxReformRoutes.tsx`) e as telas das partes 05-H e 05-I.
// O menu é um grupo "Tabelas da reforma" (`cad-ref`) dentro de Configurações › Fiscal, junto de Parâmetros IBS/CBS.
// Como no ERP, a 5110 (regras de escolha) também abre pelo botão da 5090; aqui ela tem item próprio, a pedido do dono.
// -----------------------------------------------------------------------------

export const TAX_REFORM_VIEW_PERMISSION = 'tax-reform_view';
export const TAX_REFORM_EDIT_PERMISSION = 'tax-reform_edit';

export const TAX_REFORM_BASE_PATH = '/cadastros-base/tabelas-da-reforma';

/** Id do item-pai do menu (só expande); é o `navId` da moldura de configuração das oito telas. */
export const TAX_REFORM_MENU_ID = 'cad-ref';

export type TaxReformScreenKey =
  'groups' | 'rates' | 'csts' | 'classes' | 'rules' | 'choice' | 'recipients' | 'credits';

export interface TaxReformScreenInfo {
  key: TaxReformScreenKey;
  /** Número da tela no ERP (OBFI5xxx). */
  erp: string;
  /** Id do item no menu. */
  menuId: string;
  path: string;
  /** Pasta da tela em `pages/BaseRegistrations/TaxReform/` (o `index.tsx` dela é o componente da rota). */
  folder: TaxReformScreenKey;
}

/** Na ordem do menu (a do ERP). */
export const TAX_REFORM_SCREENS: TaxReformScreenInfo[] = [
  {
    key: 'groups',
    erp: '5050',
    menuId: 'cad-ref-gru',
    path: `${TAX_REFORM_BASE_PATH}/grupos-fiscais`,
    folder: 'groups',
  },
  {
    key: 'rates',
    erp: '5060',
    menuId: 'cad-ref-ali',
    path: `${TAX_REFORM_BASE_PATH}/aliquotas`,
    folder: 'rates',
  },
  {
    key: 'csts',
    erp: '5070',
    menuId: 'cad-ref-cst',
    path: `${TAX_REFORM_BASE_PATH}/cst`,
    folder: 'csts',
  },
  {
    key: 'classes',
    erp: '5080',
    menuId: 'cad-ref-cla',
    path: `${TAX_REFORM_BASE_PATH}/classes-tributarias`,
    folder: 'classes',
  },
  {
    key: 'rules',
    erp: '5090',
    menuId: 'cad-ref-par',
    path: `${TAX_REFORM_BASE_PATH}/cst-x-classe`,
    folder: 'rules',
  },
  {
    key: 'choice',
    erp: '5110',
    menuId: 'cad-ref-esc',
    path: `${TAX_REFORM_BASE_PATH}/regras-de-escolha`,
    folder: 'choice',
  },
  {
    key: 'recipients',
    erp: '5120',
    menuId: 'cad-ref-des',
    path: `${TAX_REFORM_BASE_PATH}/classificacao-destinatario`,
    folder: 'recipients',
  },
  {
    key: 'credits',
    erp: '5130',
    menuId: 'cad-ref-cre',
    path: `${TAX_REFORM_BASE_PATH}/credito-presumido`,
    folder: 'credits',
  },
];

/** Telas desta parte (05-G); as demais são das partes 05-H e 05-I e entram sozinhas quando a pasta ganhar o `index.tsx`. */
export const TAX_REFORM_OWN_SCREENS: TaxReformScreenKey[] = ['groups', 'rates', 'csts', 'classes'];

export function taxReformPath(key: TaxReformScreenKey): string {
  return (TAX_REFORM_SCREENS.find((screen) => screen.key === key) as TaxReformScreenInfo).path;
}
