// Textos compartilhados da Operação completa (onda F5 da fila fiscal, 03/12/2026; protótipo, não portar). O
// simulador (`mocks/dev-api/handlers/operationFiscalDemo.ts`) recusa com as frases de `errors`.
import type { ModuleOperationFiscal } from '@/@types/language/module-operation-fiscal';
import { operationRecordHistoryLabels } from '@/utils/operationHistoryLabels';

import { languageOperationRecord } from './languageOperationRecord';

const REGIMES = { normal: 'Regime normal', simples: 'Simples Nacional' };

export const languageOperationFiscal: ModuleOperationFiscal = {
  pageTitle: 'Operações',
  intentGroups: {
    vender: 'Vender',
    comprar: 'Comprar e receber',
    remessas: 'Remessas e retornos',
    parceria: 'Parceria rural',
    armazem: 'Armazém e depósito',
    ativo: 'Ativo imobilizado',
    devolucoes: 'Devoluções',
    bonificacoes: 'Bonificações, amostras e brindes',
    outras: 'Outras',
  },
  directions: { entrada: 'Entrada', saida: 'Saída' },
  originKind: { template: 'Modelo', renamed: 'Cópia renomeada', own: 'Própria' },
  status: { active: 'Ativa', inactive: 'Inativa' },
  regimes: REGIMES,
  taxFields: {
    icms_cst: 'Situação tributária do ICMS (CST)',
    icms_csosn: 'Situação tributária do ICMS (CSOSN)',
    icms_rate: 'Alíquota do ICMS',
    pis_cst: 'Situação tributária do PIS',
    cofins_cst: 'Situação tributária da COFINS',
    ipi_cst: 'Situação tributária do IPI',
  },
  cfopFields: { inside: 'estadual para contribuinte', outside: 'interestadual para contribuinte', export: 'de exportação' },
  missing: {
    cfop: 'CFOP {field}',
    finality: 'Finalidade da NF-e',
    ufRule: 'Tributação para {uf}',
  },
  effects: {
    receivable: 'Ao emitir, cria um título a receber.',
    payable: 'Ao lançar a nota, cria um título a pagar.',
    noFinancial: 'Não gera financeiro.',
    stockOut: 'Ao emitir, baixa o estoque.',
    stockIn: 'Ao lançar a nota, dá entrada no estoque.',
    stockToThirdParty: 'Ao emitir, passa para o estoque com terceiro, sem sair do patrimônio da fazenda.',
    stockFromThirdParty: 'Ao lançar a nota, volta do estoque com terceiro para o estoque da fazenda.',
    noStock: 'Não movimenta estoque.',
  },
  unsupported: {
    title: 'O Cerne ainda não emite este cenário',
    reasons: {
      substitution: 'Situações tributárias com substituição tributária não são emitidas pelo Cerne.',
      import: 'Notas de importação não são emitidas pelo Cerne.',
      difal: 'Operações com diferencial de alíquota não são emitidas pelo Cerne.',
      suframa: 'Operações com benefício da Suframa não são emitidas pelo Cerne.',
    },
    nextStep: 'Emita esta nota no sistema do seu contador e escolha outra situação ou outro modelo aqui.',
    badge: 'Indisponível',
  },
  readiness: { ready: 'Pronto', incomplete: 'Incompleto', unavailable: 'Indisponível' },
  usage: { none: 'Sem uso', one: '1 nota', many: '{count} notas' },
  packageDefault: 'Padrão Cerne',
  validatedBy: 'Validado por {name} em {date}',
  notValidated: 'Sem validação registrada',
  errors: {
    nameRequired: 'Informe o nome da Operação.',
    nameTaken: 'Já existe uma Operação com este nome. Use outro nome ou abra a existente.',
    templateRequired: 'Escolha o modelo da Operação.',
    templateUnavailable: 'O Cerne ainda não emite este cenário. Escolha outro modelo.',
    noTemplate: 'Esta Operação não nasceu de um modelo, então não há padrão para restaurar.',
    fixBefore: 'Corrija os campos destacados antes de salvar.',
    inUse: 'Esta Operação já tem notas. Desative em vez de excluir.',
    keepRequired: 'Escolha a Operação que continua ativa.',
    nothingToDeactivate: 'Não há cópias para desativar neste grupo.',
    packageEmpty: 'Escolha ao menos um modelo.',
    notFound: 'Operação não encontrada.',
  },
  historyFields: {
    // 29/12/2026: os rótulos dos campos da ficha saem dos textos da própria ficha (fonte única).
    ...operationRecordHistoryLabels(languageOperationRecord, REGIMES),
    description: 'Observação',
    cfop_export: 'CFOP de exportação',
    export_enabled: 'Exportação',
    taxField: '{uf} · {field}',
    ufRule: 'Regra de {uf}',
  },
  historyValues: {
    yes: 'Sim',
    no: 'Não',
    ruleOn: 'Com regra por UF',
    ruleOff: 'Sem regra por UF',
  },
};
