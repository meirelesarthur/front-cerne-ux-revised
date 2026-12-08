# Onboarding · Criar conta

Atualizado em 08/12/2026 · Status: em uso (tela do front oficial com ajustes de clareza; demonstração sem backend)

Relacionados: [contratacao-plano.md](contratacao-plano.md), [onboarding-tour.md](onboarding-tour.md),
[login.md](login.md), [../sincronizacao-com-o-oficial.md](../sincronizacao-com-o-oficial.md)

## Regras vigentes

- **08/12/2026 (dono): o checkout do revisado parte do front oficial**, trazido como está para a branch `checkout`.
- ~~Protótipo com pagamento simulado, sem validação e etapas livres (29/10/2026).~~ Substituída em 08/12/2026: as
  etapas, a validação, a retomada do pedido e o pagamento (Stripe Embedded Checkout) são os do oficial.
- Rota pública `/criar-conta` (dentro do `AuthLayout`, com `PublicRoute`) e `/criar-conta/confirmar?token=` (fora de
  `PublicRoute`, em layout isolado).
- Quatro etapas na URL (`?etapa=plano|conta|contratante|pagamento`): só dá para ir a etapas já alcançadas.
- A chave publicável do Stripe vem da API (`GET /public/billing/config`); cartão nunca passa pelo nosso código.
- A Contratação (etapa Plano e tela de planos logada) é a do oficial, **por quantidade** de cabeças e hectares. Isso
  substitui as faixas M1 a M5 do revisado; ver pendência de decisão 1.
- **08/12/2026 (dono): plano claro e módulos como sugestão** (caminhos A e B da análise de referências). Vale para o
  Criar conta e para a tela de planos logada, que usam o mesmo configurador:
  - **Cartão de plano diz o que o plano traz:** "Inclui" no Pro e "Tudo do Pro, mais:" e "Tudo do Deluxe, mais:"
    nos outros, com até 4 itens e "+ N itens". Os itens vêm do catálogo (`planHighlights`, da API); o que é igual em
    todos os planos (a GIA) não entra no cartão. Por quê: a HubSpot e as páginas de preço B2B listam no cartão só o
    que o plano acrescenta ao anterior; antes, a diferença entre os planos só aparecia na etapa de módulos.
  - **"Comparar planos, módulo a módulo"** abre um painel lateral com a matriz (incluído, avulso com o preço, não
    disponível), agrupada por área, com o cabeçalho dos planos fixo ao rolar. Por quê: na pesquisa da Baymard, 44%
    dos SaaS ficam "medianos ou piores" na tabela de planos e o cabeçalho fixo ajuda a comparar; a tabela fica fora
    do caminho principal (quem já sabe o que quer não é obrigado a ler).
  - **Módulos por área, não por plano** (Gestão, finanças e fiscal; Pecuária; Agricultura e fruta; Operação e
    equipe). A pessoa procura por assunto; o plano em que o módulo já vem aparece na própria linha ("Incluso no
    Deluxe"). Por quê: as tabelas B2B agrupam por tema; o Aegro mostra "incluso" e "adicional" por plano.
  - **A atividade da etapa 1 decide a ordem:** primeiro até 3 "Mais usados em <atividade>", depois as áreas que
    servem à atividade; os módulos de outras atividades ficam recolhidos em "Módulos de outras atividades (N)" e
    nunca somem se estiverem marcados. Por quê: estudo acadêmico com uma empresa SaaS B2B (Springer, 2025) mostrou
    que oferecer mais adicionais na entrada **reduz a retenção** por excesso de complexidade; poucos e com contexto.
  - **Aviso de troca que vale a pena**, junto da lista: com avulsos pagos que o plano de cima inclui, a tela compara
    na hora e oferece "Mudar para o <plano>" num clique. Dois tons: oferta ("Seus módulos avulsos somam R$ 199/mês.
    Por mais R$ 2/mês, o Deluxe inclui estes e mais 9 módulos.") e economia ("O Deluxe sai R$ 97/mês mais barato…").
    Um aviso só por vez; na etapa de módulos ele substitui a sugestão do resumo. Por quê: mostrar o total na hora e o
    preço ao lado do plano é o padrão das calculadoras de preço (HubSpot, estudo da Orb com 167 páginas); a troca
    num clique tira o atrito sem empurrar a compra.
  - As sugestões por atividade e o mapa de áreas são da tela (`moduleAreas.ts`); módulo novo da API cai em "Outros".
- **08/12/2026 (dono): etapa Plano sem as duas faixas de cabeçalho.** No Criar conta, a faixa das sub-etapas
  ("Fazenda e plano" e "Módulos", 72px) e a faixa do título "Resumo da configuração" saíram: as etapas do cadastro já
  estão no topo da página. ~~As sub-etapas viraram um seletor compacto no início do conteúdo~~ (substituída em
  08/12/2026 pela regra seguinte), e o resumo começa direto no Plano. Na tela de planos logada, as faixas continuam.
- **08/12/2026 (dono): um botão só, na direita, com os módulos obrigatórios antes da conta.** No Criar conta saem o
  botão "Continuar" da coluna esquerda e o seletor de sub-etapas. O botão do resumo diz "Escolher módulos →" no plano
  e "Continuar →" nos módulos: a pessoa sempre vê os módulos e as sugestões de troca antes de contratar. Nos módulos
  fica só o "Voltar para plano e acessos". O painel escuro ocupa toda a altura do cartão.
- **08/12/2026 (dono): o resumo mostra o que a pessoa escolheu, uma linha por escolha.** Um bloco só, "O que você
  escolheu", no lugar dos grupos "Plano" (6 linhas de incluído/contratado e um parágrafo) e "Acessos" (um cartão
  inteiro): Plano X com o valor base; "1.500 cabeças" com "1.000 no plano + 5 blocos de 100" e o valor do
  adicional; "12 acessos" com "10 no plano + 2 extras de R$ 25" e o valor (ou "incluído"); cada módulo avulso com o
  preço; ~~"N módulos inclusos no <plano>" com os 3 primeiros nomes~~ (substituída em 08/12/2026: o plano traz o
  posicionamento e a GIA embaixo do nome, e um bloco "O que vem no <plano>" lista, como no cartão, "Inclui" ou "Tudo
  do X, mais:" e os itens). Vale para o resumo da etapa Plano e para o resumo do pedido de Conta, Contratante e
  Pagamento, e também para a tela de planos logada (mesmo configurador). O total, o anual e a comparação com o plano
  atual não mudam.
- **08/12/2026 (dono): Conta com uma senha só.** Sem "Confirmar senha" (o campo já tem mostrar/ocultar); as regras
  ("Pelo menos 8 caracteres", "Uma letra", "Um número") ficam verdes enquanto se digita. A API continua recebendo
  `passwordConfirmation`, igual à senha. O resumo do pedido também perdeu a faixa do título.
- **08/12/2026 (dono): Contratante com menos digitação.** Pessoa física já vem com o nome da conta (sai sozinho se o
  documento virar CNPJ e o nome não foi mexido); o responsável é uma linha "Responsável pela conta: <nome>" com
  "Outra pessoa responde pela conta" para editar; Telefone, Nome fantasia, Complemento e Bairro dizem "(opcional)".
- Demonstração sem backend (`src/mocks/dev-api/handlers/signupDemo.ts`, **não portar**): o catálogo cai no catálogo
  local, a lista de cidades é curta e a sessão de pagamento é fictícia.

## O que mudou

**Leva 1 (checkout do oficial)**

- Pastas trazidas do oficial sem alteração: `pages/Onboarding/**` e `pages/Planos/Contratacao/**`, com os serviços
  `services/v2/Signup`, `Subscription` e `Billing`, `lib/stripe.ts`, hooks `useBrandLogo` e `useMySubscription`,
  `components/ui/QuantityField.tsx`, `QuantityStepper.tsx` e `PaymentSuccessOverlay.tsx`, e os textos
  `languageSubscription` nos 3 idiomas (o bloco `tour` do revisado foi mantido).
- Kit, só props novas e opcionais: `StepIndicator` (`idPrefix`, `compactOnMobile`), `Select` e `SelectCombobox`
  (`ariaLabel`; o combo também `serverFilter` e `onSearchChange`).
- `AuthContext` e `useAuth`: `completeExternalLogin`, para a entrada automática depois do pagamento.
- Rota `/criar-conta/confirmar` em `router/index.tsx`; pacotes `@stripe/stripe-js` 10.2.0 e `@stripe/react-stripe-js`
  7.0.1 em `package.json` e `yarn.lock`.
- Mocks: `handlers/signupDemo.ts` e `installDevMocks` nas instâncias públicas de cadastro e assinatura.

**Leva 2 (plano claro e módulos como sugestão)**

- Etapa Plano: cartões com a lista do que o plano traz e o botão "Comparar planos, módulo a módulo"
  (`pages/Planos/Contratacao/Configurator.tsx`).
- Painel de comparação: `SidePanel` do kit com `PlanModuleMatrix` (novo, `pages/Planos/Contratacao/PlanModuleMatrix.tsx`),
  que também passou a ser a matriz do "Resumo dos planos" (`PlansOverview.tsx`, agora agrupada por área).
- Etapa Módulos: "Mais usados", áreas e outras atividades recolhidas, com o mapa em
  `pages/Planos/Contratacao/moduleAreas.ts`; aviso de troca com `UpgradeHint` (novo no kit).
- Kit, props novas e opcionais: `PlanOptionCard` (`listLabel`, `items`, `maxItems`, `moreLabel`; nome acessível
  passa a ser só nome e preço, a lista entra como descrição), `CheckOptionRow` (`note`), `SimpleTable`
  (`stickyHeader`). Componente novo: `components/ui/UpgradeHint.tsx` (tons `offer` e `saving`, tokens
  `addonSoftBG`, `addonText`, `selectedBG`, `selectedText`).
- Textos novos em `subscription.plan` e `subscription.modules` nos 3 idiomas e no tipo.

**Leva 3 (mais espaço na etapa Plano)**

- `Configurator.tsx`: no modo Criar conta, sem a faixa do `StepIndicator` das sub-etapas; no lugar, `SegmentedControl`
  do kit dentro do conteúdo (`data-testid="config-substeps"`).
- `SummaryPanel` (kit): prop opcional `hideHeader` (o título continua como nome acessível do painel), usada só no
  Criar conta.

**Leva 4 (resumo com as escolhas)**

- Novo `pages/Planos/Contratacao/OrderChoicesSummary.tsx`, usado no resumo do `Configurator.tsx` e no resumo do
  pedido de `pages/Onboarding/index.tsx` (os dois montam a mesma entrada).
- `SummaryRow` (kit): prop opcional `detail` (linha curta abaixo do rótulo).
- Textos novos em `subscription.summary` (`choices`, `planLine`, `qtyLine`, `qtyDetailAddon`, `withinPlan`,
  `accessesLine`, `accessesDetailExtra`, `includedModules` e outros) nos 3 idiomas e no tipo.

**Leva 5 (um botão só, Conta e Contratante)**

- `Configurator.tsx`: no Criar conta, sem o botão da coluna esquerda e sem o seletor de sub-etapas; o botão do resumo
  usa `subscription.nav.toModules` no plano. `OrderChoicesSummary`: `planDetail` e `planIncludes` (bloco "O que vem
  no <plano>", mesmos `planHighlights` dos cartões). `SummaryPanel`: ocupa a altura toda da coluna.
- `steps/StepAccount.tsx`: sem "Confirmar senha", com `PasswordChecklist` (novo no kit, `components/ui/PasswordChecklist.tsx`).
- `steps/StepContractor.tsx`: nome pré-preenchido (pessoa física), responsável em uma linha, rótulos "(opcional)".
- Textos novos: `signup.account.passwordRules`, `passwordRulesLabel`, `passwordRuleMet`; `signup.contractor.optional`,
  `contactLine`, `contactChange`; `summary.planIncludesTitle`; `nav.toModules` (3 idiomas e tipo).

## Como validar

1. `preview_start gb-cerne-checkout` (porta 5185) e abrir `/criar-conta`.
2. Etapa Plano: cada cartão mostra "Inclui" ou "Tudo do X, mais:"; "Comparar planos" abre o painel com a matriz por
   área e o cabeçalho dos planos fica fixo ao rolar.
3. Etapa Módulos com Pecuária: "Mais usados em pecuária" (Confinamento, Reprodução, Conciliação bancária); Balança e
   Carregamento só aparecem em "Módulos de outras atividades (2)".
4. Marcar Confinamento: aviso de oferta (R$ 199 de avulsos, R$ 2 a mais pelo Deluxe). Marcar Reprodução: aviso de
   economia (Deluxe R$ 97 mais barato). "Mudar para o Deluxe" troca o plano e trava os módulos que passam a vir
   incluídos.
5. Percorrer Conta, Contratante (CPF `529.982.247-25`, CEP `01310-100`) e Pagamento. No Pagamento o painel do Stripe
   fica vazio sem chave e sessão reais.
6. Testes: `npx vitest run src/pages/Onboarding src/pages/Planos src/components/ui` (todos passam, com os 8 de
   `Configurator.clarity.test.tsx`) e `npx tsc --noEmit -p .` (sem erros).

## A fazer

- [ ] **Front:** caminho C da análise, recomendação guiada (perguntar o que a fazenda faz e sugerir o plano com o
      motivo).
- [ ] **Front:** conferir o visual da etapa Conta e do Contratante com o kit do revisado.
- [ ] **Produto:** validar com 5 pessoas do perfil se entendem a diferença entre os planos sem ajuda e quantos
      módulos marcam (sem clientes reais, não há teste A/B).

**Pendências de decisão**

1. Contratação do revisado (faixas M1 a M5) ou do oficial (por quantidade)? Hoje vale a do oficial.
2. O pagamento da demonstração deve ter um painel simulado no lugar do Stripe?
3. As 3 sugestões por atividade (`RECOMMENDED_BY_ACTIVITY`) foram escolhidas pela tela; confirmar com o comercial.
4. Caminho D: vender pacotes por atividade (Pecuária de corte, Grãos, Fruta) no lugar de módulos soltos?

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 29/10/2026 | UX-onboarding-001 | Protótipo de Criar conta com pagamento simulado |
| 08/12/2026 | c2de06e | Checkout e Criar conta do oficial trazidos para o revisado, com demonstração sem backend |
| 08/12/2026 | 99a5521 | Plano claro (cartões, comparar planos) e módulos como sugestão (áreas, atividade, aviso de troca) |
| 08/12/2026 | 17dfc45 | Etapa Plano sem as faixas de 72px das sub-etapas e do resumo; sub-etapas em seletor compacto |
| 08/12/2026 | a448e86 | Resumo "O que você escolheu": uma linha por escolha, no configurador e no resumo do pedido |
| 08/12/2026 | (este commit) | Um botão só com módulos obrigatórios, painel na altura toda e "O que vem no plano"; Conta com uma senha e regras ao vivo; Contratante com menos digitação |
