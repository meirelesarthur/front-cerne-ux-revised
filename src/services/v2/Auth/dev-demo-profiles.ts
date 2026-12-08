// -----------------------------------------------------------------------------
// DEV ONLY (não portar) — usuários de DEMONSTRAÇÃO por perfil (base da ESP-05; onda F1 da fila fiscal,
// 02/12/2026). Com `FISCAL_PROTOTYPE`, o login de demonstração (`dev-auth-bypass.ts`) olha o e-mail digitado:
// os três abaixo entram com o perfil correspondente; qualquer outro e-mail continua como antes (usuário de
// dev com todas as permissões). Senha: qualquer uma (o login de demonstração não confere senha).
//
//   responsavel.fiscal@cerne-demo.test → Helena Prado, Responsável fiscal (configura o fiscal; tudo liberado)
//   faturista@cerne-demo.test          → Caio Nunes, Faturista (consulta tudo e opera os documentos fiscais;
//                                        não altera Operações, regras fiscais nem emissores)
//   contador@cerne-demo.test           → Sérgio Bastos, Contador (consulta: só ver, relatórios e arquivos;
//                                        nenhuma ação de gravação — critério geral 5, ESP-05 aceite 3)
//   gestor.plataforma@cerne-demo.test  → Renata Lobo, gestora da plataforma (papel `Gestor_Plataf`; tudo
//                                        liberado e o Catálogo do plano de contas, onda F3)
//   implantacao@cerne-demo.test        → Antônio Carlos Mendes, Administrador do contratante NOVO (Fazenda Nova
//                                        Esperança: sem emissor, sem Operação, sem mensagem; onda F9). Entra com o
//                                        contratante `nova-esperanca` (`tenant`) e com os Primeiros passos ligados
//
//   ana.ribeiro@cerne-demo.test        → Ana Paula Ribeiro, Gerente (onda F10): o modelo "Gerente" dos Perfis
//                                        (`utils/profileTasks.ts`): vê tudo, pede e aprova compras e gerencia
//                                        usuários e perfis, sem configurar o fiscal. É aprovadora nas alçadas de
//                                        demonstração (avisos de aprovação pendente) e não concede o que não tem.
//
// Perfil com `tenant` troca o contratante dos dados de demonstração (`mocks/dev-api/handlers/demoTenant.ts`); ao
// sair, ou ao entrar com outro e-mail, volta o de sempre (Santa Rita).
// As permissões saem do catálogo (`permissionsCatalog.json`) por sufixo e prefixo; o mapa tarefa → permissões
// de verdade é da UT-05 (F10). Pessoas e e-mails fictícios.
// -----------------------------------------------------------------------------

import { templatePermissions } from '@/utils/profileTasks';

export type DemoProfileKey = 'responsavel_fiscal' | 'faturista' | 'contador' | 'gestor_plataforma' | 'implantacao' | 'gerente';

export interface DemoProfile {
  key: DemoProfileKey;
  email: string;
  name: string;
  role: string;
  /** Contratante dos dados de demonstração (sem = o de sempre). */
  tenant?: string;
  /** Entra com os Primeiros passos ligados (como quem acabou de criar a conta). */
  tour?: boolean;
  /** Onda F10: a pessoa já existe nos dados de demonstração (ex.: aprovadora das alçadas) — o mesmo uuid. */
  uuid?: string;
}

export const DEMO_PROFILES: readonly DemoProfile[] = [
  // Onda F10: o mesmo uuid de quem grava nos dados de demonstração (`DEMO_CHANGE_AUTHOR`, usuária do emissor), para
  // a segunda checagem reconhecer a própria mudança.
  {
    key: 'responsavel_fiscal',
    email: 'responsavel.fiscal@cerne-demo.test',
    name: 'Helena Prado',
    role: 'Responsável fiscal',
    uuid: 'demo-user-fiscal',
  },
  { key: 'faturista', email: 'faturista@cerne-demo.test', name: 'Caio Nunes', role: 'Faturista' },
  { key: 'contador', email: 'contador@cerne-demo.test', name: 'Sérgio Bastos', role: 'Contador' },
  // Onda F3 (02/12/2026): o papel da plataforma, o mesmo que abre os Logs do Sistema (`RequireRole`).
  { key: 'gestor_plataforma', email: 'gestor.plataforma@cerne-demo.test', name: 'Renata Lobo', role: 'Gestor_Plataf' },
  // Onda F9 (03/12/2026): o administrador do contratante novo, para o assistente de implantação fiscal.
  { key: 'implantacao', email: 'implantacao@cerne-demo.test', name: 'Antônio Carlos Mendes', role: 'Administrador', tenant: 'nova-esperanca', tour: true },
  // Onda F10 (03/12/2026): a aprovadora das alçadas de demonstração (`purchaseParametersDemo.ts`, `demo-user-ana`).
  { key: 'gerente', email: 'ana.ribeiro@cerne-demo.test', name: 'Ana Paula Ribeiro', role: 'Gerente', uuid: 'demo-user-ana' },
];

/** Perfil pelo e-mail digitado no login (sem caixa e sem espaços); `null` = usuário de dev de sempre. */
export function demoProfileByEmail(email: string | null | undefined): DemoProfile | null {
  const normalized = (email ?? '').trim().toLowerCase();
  return DEMO_PROFILES.find((p) => p.email === normalized) ?? null;
}

export function demoProfileByKey(key: string | null | undefined): DemoProfile | null {
  return DEMO_PROFILES.find((p) => p.key === key) ?? null;
}

/** Só consulta: ver, relatórios e arquivos (DANFE, XML, exportação). */
const READ_SUFFIXES = ['_view', '_report', '_danfe', '_xml', '_export', '_get'];
/** Documentos fiscais que o Faturista opera (emitir, manifestar, lançar). */
const DOCUMENT_PREFIXES = ['nfe_', 'nfse_', 'cte_', 'mdfe_', 'dfe_', 'invoices_', 'invoicedocument_'];

/**
 * 07/12/2026 (decisão do dono): "Alterar tributação na nota" (`nfe_tax_edit`) é permissão própria, só do Responsável
 * fiscal; o Faturista opera a nota sem ela, apesar do prefixo `nfe_`.
 */
const FISCAL_ONLY = ['nfe_tax_edit'];

const isRead = (permission: string) => READ_SUFFIXES.some((suffix) => permission.endsWith(suffix));

/** As permissões do perfil a partir do catálogo inteiro. */
export function permissionsForProfile(key: DemoProfileKey, catalog: readonly string[]): string[] {
  if (key === 'responsavel_fiscal' || key === 'gestor_plataforma' || key === 'implantacao') return [...catalog];
  if (key === 'gerente') return templatePermissions('gerente', catalog);
  if (key === 'contador') return catalog.filter(isRead);
  return catalog.filter(
    (p) => !FISCAL_ONLY.includes(p) && (isRead(p) || DOCUMENT_PREFIXES.some((prefix) => p.startsWith(prefix)))
  );
}
