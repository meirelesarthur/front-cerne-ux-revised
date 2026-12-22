// src/constants/languages/languageEsEs/languageTaxReformCredits.ts
// Parte 05-I (CONTRATO-05, 3.8): textos de la pantalla "Crédito presunto" (OBFI5130). Misma forma que la fuente pt-BR.
// Etiquetas y agrupación siguen la captura del ERP: lista (Id, Descripción, vigencia), Ley complementaria y Configuraciones.
import type { ModuleTaxReformCredits } from '@/@types/language/module-tax-reform';

export const languageTaxReformCredits: ModuleTaxReformCredits = {
  title: 'Crédito presunto',
  subtitle: 'Crédito presunto de CBS e IBS, con vigencia y configuraciones (OBFI5130).',
  tableName: 'Crédito presunto',
  fields: {
    code: 'Id',
    description: 'Descripción',
    ibs_valid_from: 'Fecha inicio IBS',
    ibs_valid_until: 'Fecha final IBS',
    cbs_valid_from: 'Fecha inicio CBS',
    cbs_valid_until: 'Fecha final CBS',
    lc_reference: 'Ley complementaria',
    referenced_classification: 'Clase tributaria',
    cbs_presumed_rate: '(%) Crédito presunto CBS',
    ibs_presumed_rate: '(%) Crédito presunto IBS',
    ibs_transition_reduction: '(%) Red. transición IBS',
    ibs_rate: '(%) IBS',
    cbs_rate: '(%) CBS',
    appropriates_via_nfe: '¿Apropia NF-e?',
    appropriates_via_event: '¿Apropia evento?',
    deducts_presumed_credit: '¿Deduce crédito presunto?',
    has_cbs_group: '¿CBS crédito presunto?',
    has_ibs_group: '¿IBS crédito presunto?',
  },
  classHint: 'Código de la clase tributaria referenciada, como 410014.',
  notUsedOnce:
    'Aún no usado por Cerne: ningún campo de esta tabla entra en el cálculo. La tabla es solo registro, como en el ERP recibido.',
  detail: {
    title: 'Ley complementaria y configuraciones',
    forCredit: 'Crédito {code}',
    select: 'Elija un crédito en la lista para ver su ley complementaria y configuraciones.',
    loadError: 'No se pudo cargar el crédito.',
    lawTitle: 'Ley complementaria',
    settingsTitle: 'Configuraciones',
    noLaw: 'Sin texto de ley complementaria.',
  },
};
