# Catálogo do plano de contas (plataforma)

Atualizado em 03/12/2026 · Status: protótipo (não portar)
Relacionados: [plano-de-contas.md](plano-de-contas.md) (o plano da empresa, T-30, e as premissas PF3-1 a PF3-16),
[categorias-financeiras.md](categorias-financeiras.md), [kit-fiscal.md](kit-fiscal.md),
[fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F3)

> Fontes (fora deste repositório): Doc. 2 v1.6 (T-31; ESP-32, regras 1, 5 a 8, 10, 13 e 19; aceites 2, 3, 4 e 6),
> Doc. 3 (esboço 0.2, 341 linhas); decisões D-14, D-20, Q-24, Q-26. O texto delas não é repetido aqui.

## Regras vigentes

- **Quem usa (D-20, Q-26; PF3-8):** só a equipe do Cerne, pelo papel `Gestor_Plataf` (o mesmo de Logs do sistema). O
  item "Catálogo do plano de contas" fica em Configurações, onde estão os itens da plataforma, enquanto a D-14 não muda o
  menu; nenhum usuário de empresa vê o item, e a rota mostra "Acesso negado".
- **Rota:** `/configuracoes/catalogo-plano-de-contas`, só com a flag `FISCAL_PROTOTYPE`.
- **Contas (T-31):** lista plana por código com recuo por nível (PF3-9): código, conta, classe, natureza, "Nas empresas"
  (em quantas empresas ligadas ao catálogo a conta está igual, foi personalizada ou foi excluída; a dica explica) e
  situação. O que está em rascunho aparece destacado: "Nova no rascunho", "Alterada no rascunho", "Retirada no
  rascunho"; a conta já retirada aparece como "Retirada".
- **Rascunho (regra 13):** criar ("Nova conta debaixo", só em grupo), editar (nome e natureza) e retirar (só conta
  analítica, PF3-5) ficam no rascunho até a publicação; nada chega às empresas antes. O código e a classe são do sistema
  (regra 19; PF3-3). A edição que volta ao que está publicado sai do rascunho; retirar uma conta nova do rascunho é o
  mesmo que desfazer (PF3-13). Cada alteração tem "Desfazer".
- **Prévia do alcance (regra 13; critério de UX da T-31):** a aba Rascunho mostra quantas empresas e quantas contas serão
  alcançadas e, por empresa, quantas recebem e quais não recebem, com o motivo: personalizada, excluída pela empresa,
  código ocupado (vira aviso), grupo excluído (vira aviso), não está no plano. Plano próprio aparece como "Plano
  próprio, sem ligação com o catálogo" (Q-24).
- **Publicar (aceite 6; PF3-12):** confirmação simples com o alcance e uma nota opcional; a publicação só conclui com a
  prévia do mesmo rascunho. A alteração chega só à conta que a empresa não mexeu (aceite 2); a excluída não volta
  (aceite 3); a conta nova com código ocupado não sobrescreve e vira aviso para a empresa (aceite 4); a retirada continua
  em quem já copiou (regra 8). Cada conta alcançada ganha a entrada no histórico com o autor "Catálogo do Cerne"
  (PF3-11).
- **Publicações (critério de UX da T-31):** histórico com número, data e hora, quem publicou, empresas e contas
  alcançadas, avisos gerados, a nota e o que mudou.
- **Descartar rascunho:** confirmação simples; o catálogo publicado não muda. Sem rascunho, "Publicar" e "Descartar
  rascunho" ficam desabilitados e a aba Rascunho diz "Nenhuma alteração para publicar".
- **Fora desta onda:** o campo "tipo" da conta (PF3-2) e a ligação da categoria do catálogo com a conta (PF3-6).

## O que mudou

- **Tela (`src/pages/Configuracoes/CatalogoPlanoContas/prototype/`):** `CatalogoPlanoContas.tsx` (cabeçalho com
  "Descartar rascunho" e "Publicar"; abas Contas, Rascunho e Publicações) e `CatalogDialogs.tsx` (conta nova ou
  edição no rascunho, com o código do sistema; publicação com o alcance e a nota). Peças do kit: `PageHeader`,
  `ListToolbar`, `Table`/`Actions`, `Badge`, `StatusTag`, `HintIcon`, `DetailGrid`, `SimpleTable`, `EventTimeline`,
  `CustomDialog`, `ProportionalConfirmDialog`, `Input`, `Select`, `Textarea`, `QueryErrorState`.
- **Menu:** item `cfg-cpc` em Configurações (`src/config/v2/navigationTree.ts`, só com a flag) com a regra
  `plan-accounts_view` + papel `Gestor_Plataf` (`navigationPermissions.ts`). Nenhum item existente mudou.
- **Rota (`router/index.tsx`):** `/configuracoes/catalogo-plano-de-contas` com `RequireRole` (`Gestor_Plataf`) e
  `RequirePermission` (`plan-accounts_view`), só com a flag.
- **Serviço e simulador (não portar):** `src/pages/Fiscal/prototype/chartOfAccountsService.ts` e
  `src/mocks/dev-api/handlers/chartOfAccountsDemo.ts` (catálogo com as 341 linhas do esboço 0.2; rascunho com três
  alterações; publicação nº 1 de 27/11; seis empresas de demonstração para o alcance). Regras puras em
  `src/utils/chartOfAccountsSync.ts` (`previewReach`, `reachOf`, `accountStanding`, `applyCatalogChanges`,
  `catalogAfter`, `draftFingerprint`).
- **Usuário de demonstração (não portar):** `gestor.plataforma@cerne-demo.test` (Renata Lobo, papel `Gestor_Plataf`) em
  `src/services/v2/Auth/dev-demo-profiles.ts`; `dev-auth-bypass.ts` ganhou o sufixo do perfil.
- **Textos:** seção `chartOfAccounts.catalog` do módulo novo `chartOfAccounts` (3 idiomas e tipo).

## Como validar

1. `yarn dev` com `VITE_DEV_MOCKS=true`. Entrar com `gestor.plataforma@cerne-demo.test` (qualquer senha):
   Configurações › Catálogo do plano de contas.
2. Aba Rascunho (3): três alterações; "Empresas alcançadas: 5 de 5 · Contas: 9"; Agro Três Irmãos não recebe a conta
   nova 4.1.1.01.005 (código ocupado, vira aviso); Agropecuária Santa Rita não recebe 4.1.3.02.001 (personalizada).
3. "Publicar", escrever a nota e confirmar: abre a aba Publicações com a nº 2, Renata Lobo, 5 empresas, 9 contas, 1
   aviso, a nota e as três mudanças; o rascunho fica vazio.
4. Aba Contas: no grupo 4.1.3.03, "Nova conta debaixo" já traz o código 4.1.3.03.006; "Guardar no rascunho" e a conta
   aparece como "Nova no rascunho". Em 4.1.3.03.004, "Retirar" → "Retirada no rascunho". "Descartar rascunho" limpa.
5. Entrar com `contador@cerne-demo.test` ou com o usuário de dev: o item não aparece em Configurações; a rota mostra
   "Acesso negado".
6. Flag desligada: sem o item e sem a rota.
7. Testes: `npx vitest run src/mocks/dev-api/handlers/chartOfAccountsDemo.test.ts src/utils/chartOfAccountsSync.test.ts
   src/services/v2/Auth`.

Conferido no navegador em 03/12/2026 (flag ligada): passos 1 a 5. A flag desligada foi conferida só pelo código.

## A fazer

- [ ] **Backend:** catálogo padrão sem contratante, mantido só pelo gestor da plataforma; rascunho, prévia do alcance,
  publicação com histórico e aplicação nas empresas (regras 5 a 8 e 10); carga por arquivo enquanto a tela não existe
  (regra 14); a empresa que só tem a cópia do modelo antigo passa a ter o catálogo novo (Q-24).
- [ ] **Front:** ligação da categoria do catálogo com a conta (PF3-6) e o campo "tipo" se a PF3-2 cair; levar o item para
  a Administração da plataforma quando a D-14 for decidida.
- [ ] **Produto:** conteúdo do catálogo validado (V1 a V13 do esboço, plano do ERP e contador).

**Pendências de decisão:** PF3-2, PF3-4 e PF3-7 (dono), em [plano-de-contas.md](plano-de-contas.md); D-14 (lugar do item).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F3 fiscal) | Doc novo: catálogo do plano de contas da plataforma (rascunho, prévia do alcance, publicar, descartar, histórico de publicações, acesso só do gestor da plataforma) |
