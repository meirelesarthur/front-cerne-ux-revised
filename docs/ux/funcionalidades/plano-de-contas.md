# Plano de Contas

Atualizado em 02/12/2026 · Status: feito
Relacionados: [categorias-financeiras.md](categorias-financeiras.md) (onda F2: a conta contábil padrão fica na
categoria e aparece em leitura nos rateios, D-19), [rateio-unico.md](rateio-unico.md),
[fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (as telas do plano e do catálogo são da onda F3)

## Regras vigentes

- Formulário em página única, sem etapas (como o DS).
- Campos na seção **"Dados da conta"** (condição, descrição, ativo, tipo, conta-pai); a árvore de categorias mantém o título próprio.
- Linha de cima: Condição · Descrição (ocupa 2 colunas) · Ativo.
- "Ativo" usa o `ToggleRow` do kit.
- **Classe** e **Código** são gerados pelo servidor (DA-PA-01/02) e só exibidos — diferença deliberada para o DS, que deixa os dois editáveis.
- "Conta-pai" é assíncrono e bloqueado; subcontas nascem por "Criar descendente" — diferença deliberada para o DS, que usa "Antecessor" como select.
- Mantidos: cartão de código/classe gerados (somente leitura), banner do modo "subconta", conta-pai imutável, contador /150, seleção de categorias em três estados (`CategoryTreeSelector`), importação.

## O que mudou

**Onde fica:** rotas `/cadastros-base/plano-de-contas` (lista em árvore) · `/novo` · `/:uuid` · "Criar descendente" · código `src/pages/CadastrosBase/PlanAccount/` · referência DS `cerne/src/pages/cadastros/plano-contas/PlanoContaCadastro.tsx` (página única, sem etapas).

**Formulário (DS) — UX-plano-contas-001, 28/10/2026**

Comparação: o DS é uma página única com Código/Descrição, Condição/Classe/Ativo/Tipo, Antecessor e a árvore de categorias; **não há wizard**. O front já tinha esse conteúdo (e mais: prévia do código gerado no servidor, banner de conta-pai, `CategoryTreeSelector` em três estados), então o ajuste foi de forma:

| Antes | Agora |
|---|---|
| Interruptor "Ativo" solto, com rótulo em linha | `ToggleRow` do kit (igual aos demais formulários) |
| Condição · Descrição · Ativo em 3 colunas iguais, descrição apertada (206px) | **Descrição em 2 colunas** (436px) — Condição · Descrição ×2 · Ativo |
| Campos soltos | `FormSection` **"Dados da conta"** (condição, descrição, ativo, tipo, conta-pai); a árvore de categorias mantém o título próprio |

- Texto novo `planAccounts.planAccount.form.sectionAccount` (PT/EN/ES).
- **API de dev (não portar):** adicionada a prévia de código (`GET /plan-accounts/code-preview`) — sem ela a tela mostrava um erro falso ("Os dados informados são inválidos") no campo Conta-pai.

## Como validar

1. Abrir `/cadastros-base/plano-de-contas/novo`: a seção "Dados da conta" aparece, a descrição tem o dobro da largura, o código gerado aparece e não há erro falso no campo Conta-pai.
2. Abrir a edição de uma conta existente (`/cadastros-base/plano-de-contas/<uuid>`): carrega com a mesma estrutura.
3. Tipos: `npx tsc --noEmit -p .` sem erros (verificado em 28/10/2026).

Testes automáticos: —

## A fazer

- [ ] Conferir salvar (a API de dev lê o plano de contas do dump e não grava).
- [ ] Conferir "Criar descendente".
- [ ] **Front (F3):** "categorias ligadas" da conta passam a vir da conta padrão de cada categoria (onda F2, D-19); hoje
  a ligação ainda é editada aqui, de muitos para muitos, na tela de produção.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 28/10/2026 | df0d254 | UX-plano-contas-001 · Formulário com `FormSection`, `ToggleRow` e descrição em 2 colunas; prévia de código na API de dev. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
| 02/12/2026 | (commit da onda F2 fiscal) | Relacionados e "A fazer": a conta padrão passa a ficar na categoria (onda F2); a tela do plano não mudou |
