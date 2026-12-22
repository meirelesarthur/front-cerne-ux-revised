// src/constants/languages/languageEnUs/languageTaxReformRules.ts
// -----------------------------------------------------------------------------
// Part 05-H (CONTRATO-05, 3.5) — texts of the "CST x class and allowed documents" screen (OBFI5090) in en-US. Same shape
// as the pt-BR source (parity test). Shared texts live in `languageTaxReform.common`. NFAg keeps only its acronym: the
// ERP translates it as "agribusiness" and the official source does not confirm it (TO BE CONFIRMED).
// -----------------------------------------------------------------------------
import type { ModuleTaxReformRules } from '@/@types/language/module-tax-reform';

export const languageTaxReformRules: ModuleTaxReformRules = {
  title: 'CST x Tax class',
  subtitle:
    'Pairs of CST and tax class, with validity, reductions and allowed documents (OBFI5090).',
  tableName: 'CST x Tax class',
  note: 'On an invoice, the Active row of the pair with the latest start date up to the document date applies. A row in Editing or Inactive does not apply.',
  filters: { cst: 'CST', classification: 'Class' },
  fields: {
    cst: 'CST',
    classification: 'Class',
    valid_from: 'Start date',
    valid_until: 'End date',
    ibs_reduction_percent: '(%) IBS red.',
    cbs_reduction_percent: '(%) CBS red.',
    deferred_reduction_percent: '(%) Deferral red.',
    has_g_trib_regular: 'Regular tax?',
    has_cred_pres_oper: 'Oper. credit?',
    has_mono_padrao: 'Mono standard?',
    has_mono_reten: 'Mono withheld?',
    has_mono_retorn: 'Mono returned?',
    has_estorno_credito: 'Credit reversal?',
    has_gp_bio_diferenca: 'Biofuel?',
    rbsn_type: 'RBSN?',
    is_donation: 'Donation?',
    applicable_documents: 'Allowed documents',
  },
  hints: {
    cst: 'CBS/IBS CST code, such as 000.',
    classification: 'Tax class code, such as 000001.',
    validFrom:
      'The start date does not change once created. For another validity of the pair, create another row.',
    rbsn: 'From 0 to 9. Only 1 has a confirmed meaning; the other values await confirmation.',
    documents: 'Tick the documents where this pair may be used.',
  },
  rbsnOne: '1 - Full/normal taxation',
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
    title: 'Chosen row detail',
    select:
      'Choose a row in the table to see the groups and the allowed documents, and to open the pair choice rules.',
    forRow: '{cst} · class {classification} · since {date}',
    loadError: 'Could not load the row detail.',
    groups: 'Groups',
    documents: 'Allowed documents',
    other: 'Other',
    allowed: 'Allowed',
    notAllowed: 'Not allowed',
    noDocuments: 'No document ticked: the pair is not valid in any document.',
  },
  choice: {
    button: 'Choice rules',
    aria: 'Open the choice rules of {cst} / {classification}',
    counts: 'NCM {ncm} · Groups {group} · Recipients {recipient} · CFOP {cfop}',
    empty: 'No choice rule registered for this pair.',
    hint: 'Opens the choice rules screen already on this pair.',
    rowAction: 'Open the choice rules of the pair',
  },
};
