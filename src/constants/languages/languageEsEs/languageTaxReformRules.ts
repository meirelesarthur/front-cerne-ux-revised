// src/constants/languages/languageEsEs/languageTaxReformRules.ts
// -----------------------------------------------------------------------------
// Parte 05-H (CONTRATO-05, 3.5) — textos de la pantalla "CST x clase y documentos permitidos" (OBFI5090) en es-ES. Misma
// forma que la fuente pt-BR (prueba de paridad). Los textos comunes viven en `languageTaxReform.common`. NFAg queda solo
// con la sigla: el ERP la traduce como "agronegocio" y la fuente oficial no lo confirma (A CONFIRMAR).
// -----------------------------------------------------------------------------
import type { ModuleTaxReformRules } from '@/@types/language/module-tax-reform';

export const languageTaxReformRules: ModuleTaxReformRules = {
  title: 'CST x Clase tributaria',
  subtitle:
    'Pares de CST y clase tributaria, con vigencia, reducciones y documentos permitidos (OBFI5090).',
  tableName: 'CST x Clase tributaria',
  note: 'En la factura vale la línea Activa del par con la mayor fecha de inicio hasta la fecha del documento. Una línea en Edición o Inactiva no vale.',
  filters: { cst: 'CST', classification: 'Clase' },
  fields: {
    cst: 'CST',
    classification: 'Clase',
    valid_from: 'Fecha inicio',
    valid_until: 'Fecha final',
    ibs_reduction_percent: '(%) Red. IBS',
    cbs_reduction_percent: '(%) Red. CBS',
    deferred_reduction_percent: '(%) Red. dif.',
    has_g_trib_regular: '¿Trib. regular?',
    has_cred_pres_oper: '¿Créd. oper.?',
    has_mono_padrao: '¿Mono estándar?',
    has_mono_reten: '¿Mono retenido?',
    has_mono_retorn: '¿Mono devuelto?',
    has_estorno_credito: '¿Reversión de crédito?',
    has_gp_bio_diferenca: '¿Biocombustible?',
    rbsn_type: '¿RBSN?',
    is_donation: '¿Donación?',
    applicable_documents: 'Documentos permitidos',
  },
  hints: {
    cst: 'Código del CST de CBS/IBS, como 000.',
    classification: 'Código de la clase tributaria, como 000001.',
    validFrom:
      'La fecha de inicio no cambia una vez creada. Para otra vigencia del par, cree otra línea.',
    rbsn: 'De 0 a 9. Solo el 1 tiene el significado confirmado; el de los otros valores espera confirmación.',
    documents: 'Marque los documentos en los que este par puede usarse.',
  },
  rbsnOne: '1 - Tributación integral/normal',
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
    title: 'Detalle de la línea elegida',
    select:
      'Elija una línea de la tabla para ver los grupos y los documentos permitidos, y abrir las reglas de elección del par.',
    forRow: '{cst} · clase {classification} · desde {date}',
    loadError: 'No se pudo cargar el detalle de la línea.',
    groups: 'Grupos',
    documents: 'Documentos permitidos',
    other: 'Otros',
    allowed: 'Permitido',
    notAllowed: 'No permitido',
    noDocuments: 'Ningún documento marcado: el par no vale en ningún documento.',
  },
  choice: {
    button: 'Reglas de elección',
    aria: 'Abrir las reglas de elección de {cst} / {classification}',
    counts: 'NCM {ncm} · Grupos {group} · Destinatarios {recipient} · CFOP {cfop}',
    empty: 'Ninguna regla de elección registrada para este par.',
    hint: 'Abre la pantalla de reglas de elección ya en este par.',
    rowAction: 'Abrir las reglas de elección del par',
  },
};
