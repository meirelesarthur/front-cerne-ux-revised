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
//
// As permissões saem do catálogo (`permissionsCatalog.json`) por sufixo e prefixo; o mapa tarefa → permissões
// de verdade é da UT-05 (F10). Pessoas e e-mails fictícios.
// -----------------------------------------------------------------------------

export type DemoProfileKey = 'responsavel_fiscal' | 'faturista' | 'contador' | 'gestor_plataforma';

export interface DemoProfile {
  key: DemoProfileKey;
  email: string;
  name: string;
  role: string;
}

export const DEMO_PROFILES: readonly DemoProfile[] = [
  { key: 'responsavel_fiscal', email: 'responsavel.fiscal@cerne-demo.test', name: 'Helena Prado', role: 'Responsável fiscal' },
  { key: 'faturista', email: 'faturista@cerne-demo.test', name: 'Caio Nunes', role: 'Faturista' },
  { key: 'contador', email: 'contador@cerne-demo.test', name: 'Sérgio Bastos', role: 'Contador' },
  // Onda F3 (02/12/2026): o papel da plataforma, o mesmo que abre os Logs do Sistema (`RequireRole`).
  { key: 'gestor_plataforma', email: 'gestor.plataforma@cerne-demo.test', name: 'Renata Lobo', role: 'Gestor_Plataf' },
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

const isRead = (permission: string) => READ_SUFFIXES.some((suffix) => permission.endsWith(suffix));

/** As permissões do perfil a partir do catálogo inteiro. */
export function permissionsForProfile(key: DemoProfileKey, catalog: readonly string[]): string[] {
  if (key === 'responsavel_fiscal' || key === 'gestor_plataforma') return [...catalog];
  if (key === 'contador') return catalog.filter(isRead);
  return catalog.filter((p) => isRead(p) || DOCUMENT_PREFIXES.some((prefix) => p.startsWith(prefix)));
}
