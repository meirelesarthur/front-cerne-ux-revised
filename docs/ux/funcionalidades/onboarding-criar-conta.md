# Onboarding · Criar conta

Atualizado em 08/12/2026 · Status: em uso (tela do front oficial; demonstração sem backend)

Relacionados: [onboarding-tour.md](onboarding-tour.md), [login.md](login.md), [../sincronizacao-com-o-oficial.md](../sincronizacao-com-o-oficial.md)

## Regras vigentes

- **08/12/2026 (dono): o checkout do revisado é o do front oficial**, trazido como está para a branch `checkout`, para
  só depois ajustarmos a área de criar conta. Nenhum ajuste visual foi feito nesta leva.
- ~~Protótipo com pagamento simulado, sem validação e etapas livres (29/10/2026).~~ Substituída em 08/12/2026: as
  etapas, a validação, a retomada do pedido e o pagamento (Stripe Embedded Checkout) são os do oficial.
- Rota pública `/criar-conta` (dentro do `AuthLayout`, com `PublicRoute`) e `/criar-conta/confirmar?token=` (fora de
  `PublicRoute`, em layout isolado).
- Quatro etapas na URL (`?etapa=plano|conta|contratante|pagamento`): só dá para ir a etapas já alcançadas.
- A chave publicável do Stripe vem da API (`GET /public/billing/config`); cartão nunca passa pelo nosso código.
- A Contratação (etapa Plano e tela de planos logada) é a do oficial, **por quantidade** de cabeças e hectares. Isso
  substitui as faixas M1 a M5 do revisado; ver pendência de decisão 1.
- Demonstração sem backend (`src/mocks/dev-api/handlers/signupDemo.ts`, **não portar**): o catálogo cai no catálogo
  local, a lista de cidades é curta e a sessão de pagamento é fictícia.

## O que mudou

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

## Como validar

1. `preview_start gb-cerne-checkout` (porta 5185) e abrir `/criar-conta`.
2. Percorrer Plano, Conta (aceitar os termos), Contratante (CPF `529.982.247-25`, CEP `01310-100`) e Pagamento.
3. Esperado: as quatro etapas andam. No Pagamento o painel do Stripe fica vazio sem chave e sessão reais, e o console
   mostra "Unable to parse client secret".
4. Testes: `npx vitest run src/pages/Onboarding src/pages/Planos/Contratacao src/services/v2/Signup` (417 passam) e
   `npx tsc --noEmit -p .` (sem erros).

## A fazer

- [ ] **Front:** ajustar a área de criar conta (próxima frente, a pedido do dono).
- [ ] **Front:** conferir o visual da etapa Conta e do Contratante com o kit do revisado.
- [ ] **Front:** a tela de planos logada ainda usa a Contratação do oficial; decidir se volta ao modelo por faixas.

**Pendências de decisão**

1. Contratação do revisado (faixas M1 a M5) ou do oficial (por quantidade)? Hoje vale a do oficial.
2. O pagamento da demonstração deve ter um painel simulado no lugar do Stripe?

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 29/10/2026 | UX-onboarding-001 | Protótipo de Criar conta com pagamento simulado |
| 08/12/2026 | (este commit) | Checkout e Criar conta do oficial trazidos para o revisado, com demonstração sem backend |
