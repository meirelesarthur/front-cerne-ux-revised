// src/constants/languages/languageEnUs/languageTaxReformChoice.ts
// -----------------------------------------------------------------------------
// Part 05-H (CONTRATO-05, 3.6 and 5.4 to 5.6) — texts of the "Choice rules" screen (OBFI5110) in en-US. Same shape as the
// pt-BR source (parity test). Shared texts live in `languageTaxReform.common`.
// -----------------------------------------------------------------------------
import type { ModuleTaxReformChoice } from '@/@types/language/module-tax-reform';

export const languageTaxReformChoice: ModuleTaxReformChoice = {
  title: 'Choice rules',
  subtitle: 'How the CST x class pair is chosen: by CFOP, tax group, recipient and NCM (OBFI5110).',
  tableName: 'Choice rules',
  openRules: 'Open CST x class',
  picker: {
    title: 'CST x class pair',
    cst: 'CST',
    classification: 'Class',
    cstPlaceholder: 'Choose the CST',
    classificationPlaceholder: 'Choose the class',
    noClasses: 'No class is linked to this CST.',
    loadError: 'Could not load the CSTs and classes.',
  },
  empty: {
    title: 'Choose the pair to see the rules',
    reason:
      'The choice rule says when the CST x class pair applies: by CFOP, product tax group, recipient and NCM. Choose the CST and the class above, or open this screen from the "Choice rules" button on the CST x class screen.',
  },
  pair: { heading: '{cst} / {classification}' },
  order:
    'Choice order: Operation, CFOP, NCM, group and recipient alone; then the combinations. If the pair has a list, it only applies when all of them match. Tie: both rules are discarded, the choice moves to the next level and ends at the company default pair, with a notice on the invoice.',
  blocks: {
    cfop: {
      title: 'CST × class parameters (CFOP / Operation)',
      note: 'Each row applies to one CFOP or to one Operation, as in the ERP.',
      tableName: 'CST × class parameters (CFOP / Operation)',
      fields: { cfop: 'CFOP', operation: 'Operation' },
      hint: 'Four digits, such as 5101. The row has the CFOP or the Operation: enter one of the two.',
      operationHint:
        'Active Operation of the company (inbound or outbound). The row has the CFOP or the Operation: enter one of the two.',
      atLeastOne: 'Enter one of the two: the CFOP or the Operation.',
      operationFilterAll: 'All Operations',
      mode: { label: 'Enter', cfop: 'By CFOP', operation: 'By Operation' },
      standardNoOperation: 'The GB standard has no Operation: it only exists in the company rows.',
    },
    operations: {
      title: 'Operations with their own rule',
      note: 'Read only. The Operation’s own rule beats the general CFOP rule. To change it, open the Operation.',
      columns: { operation: 'Operation', cfop: 'CFOP', status: 'Status' },
      anyCfop: 'Any CFOP',
      active: 'Active',
      inactive: 'Inactive',
      empty: 'No Operation has its own rule for this pair.',
      loadError: 'Could not load the Operations with their own rule.',
      retry: 'Try again',
    },
    groups: {
      title: 'Product tax classification groups',
      note: 'The group is chosen on each product.',
      tableName: 'Tax group rule',
      fields: { group: 'Id', description: 'Description' },
      select: 'Choose the group',
    },
    recipients: {
      title: 'Recipient classification',
      note: 'The person assessed depends on the Operation’s Tax origin: L (Store) assesses the other party of the document; E (Issuer) assesses the company itself.',
      tableName: 'Recipient rule',
      fields: { recipient: 'Id', description: 'Description' },
      select: 'Choose the classification',
    },
    ncm: {
      title: 'NCM',
      note: 'An Active row with a condition only applies with the group chosen on the product. A row in Editing never applies: it awaits an expert’s answer.',
      tableName: 'NCM rule',
      fields: {
        ncm: 'NCM',
        description: 'Description',
        requires_group: 'Requires group?',
        condition_text: 'Condition',
        source_reference: 'Source',
        review_note: 'Reason for draft',
      },
      hints: {
        ncm: 'Eight digits, no dots.',
        condition:
          'When blank in your copy, the GB default text applies. Once you write one, the company has its own.',
      },
      filters: {
        ncm: 'NCM (starts with)',
        requiresGroup: 'Requires group?',
        all: 'All',
        yes: 'Yes',
        no: 'No',
      },
      inherited: 'GB default text',
    },
  },
  reach: {
    title: 'Reach of this CFOP rule',
    needCfop: 'Type the four-digit CFOP to see how many Operations the rule reaches.',
    loading: 'Calculating the reach',
    error: 'Could not calculate the reach now. You can still save.',
    reached: 'Operations the rule reaches: {count}',
    ownRule: 'Operations with their own rule, left out: {count}',
    none: 'No Operation of this company uses this CFOP.',
    moreItems: 'and {count} more',
    commonSale:
      'CFOP {cfop} is a common sale: this rule comes before the NCM and the product tax group. Check that this is what you want.',
    pairHasLists:
      'This pair also has a list of {lists}: the CFOP alone is not enough, the rule only applies when everything matches.',
    lists: { ncm: 'NCM', group: 'group', recipient: 'recipient' },
  },
  tie: {
    title: 'Tie with another active rule',
    reason: 'Once active, this row ties at the same level with:',
    rule: 'pair {cst} / {classification}',
    outcome:
      'Both are discarded, the choice moves to the next level and ends at the company default pair. The invoice shows the notice.',
  },
};
