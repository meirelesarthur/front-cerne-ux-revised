# Sincronização do front revisado com o front oficial

Atualizado em 29/12/2026 · Status: em uso (porte por funcionalidade; o levantamento de 02/12 fica como histórico)

Relacionados: [PORTING.md](PORTING.md) (como aplicar o design no oficial),
[funcionalidades/tipos-de-servico-e-servicos.md](funcionalidades/tipos-de-servico-e-servicos.md) (esteira 115 já alinhada
na branch `suprimentos-servicos`)

> Levantamento só de leitura feito em 02/12/2026: oficial `GB.Cerne.FrontEnd` develop `e79144dd` (27/11), API
> `GB.Cerne.Api` develop `91bd3bcd7`, revisado `main` `36d29f1` e `suprimentos` `a01f938`. A simulação do merge foi
> feita lendo os arquivos, sem alterar nenhum repositório.

## Regras vigentes

- **29/12/2026 — onde fica o oficial:** `cerne-oficial-referencia/GB.Cerne.FrontEnd`, `.../GB.Cerne.Api` e
  `.../banco` (dump atualizado em 29/12/2026), na pasta do projeto, fora deste repositório. API e front são cópias de 29/12, sem
  histórico do git. Os commits citados abaixo valem só para o levantamento de 02/12.
- **29/12/2026 — o oficial é a regra** (pedido do dono): nome e posição no menu, Compras e Fiscal seguem o que o front
  oficial tem. A apresentação continua a do kit deste repositório.
- **29/12/2026 — porte por funcionalidade, sem copiar por cima.** `src/` tem 1.510 arquivos só no oficial, 2.092
  diferentes e 691 só aqui. ~~Trazer o develop inteiro numa branch de integração~~ (proposta de 02/12, não aplicada).
- **Banco:** `gbcerne_atualizado_2026-12-29.dump` é o dump de 21/12 com as 24 migrations de `2026_12_21_190000` a
  `2026_12_28_230000` aplicadas (nenhuma pendente). O original de 21/12 continua na mesma pasta.

- **De onde o revisado partiu:** a tag `ux-baseline` é exatamente o commit **`cc565eac`** do oficial (15/10/2026,
  branch `feature/102-ut-795-796-fidelidade-legado`), com 0 arquivos diferentes em `src/` (certeza muito alta). As
  únicas sobras são cerca de 150 caminhos que mudam só maiúscula/minúscula, ajustados no commit da baseline.
- **Volume no oficial desde então:** 449 commits (262 de código), de 15/10 a 27/11; 1.809 arquivos de `src/`
  (660 novos, 1.038 alterados, 79 removidos, 16 renomeados), +134,7 mil / −29,6 mil linhas.
- **Cruzamento:** o revisado mudou 1.003 arquivos de `src/`; **363 mudaram nos dois lados**. Na simulação: 243 entram
  sem conflito, 53 têm conflito de trecho (133 blocos), 40 foram criados nos dois lados com conteúdo diferente e 21 são
  "removido de um lado × alterado do outro". 1.446 arquivos só existem no oficial e entram sem conflito.
- **Branch `suprimentos`:** só 7 arquivos também mudaram no oficial (menu, permissões, rotas, `languageSidebar` nos 3
  idiomas e `ui/SimpleTable.tsx`). O oficial não mexeu em Solicitação, Cotação nem Ordem de compra.

### Levantamento de 02/12: mudanças do oficial, por grupo

| Grupo | Commits | Arquivos `src/` | Comum com o revisado | Leitura |
|---|---|---|---|---|
| Contrato de API e renomeação (esteira 115) | 9 | 162 | 42 | Risco alto; já quebra o revisado |
| Remoção da OS | 2 | 88 | 23 | Aceitar a remoção (DEC-003, 24/11) |
| Comercial (assinatura, Stripe, precificação, onboarding, login) | 40 | 506 | 121 (36 criados nos dois lados) | Duas versões divergentes do mesmo kit |
| GIA (assistente) | 54 | 87 | 21 | Mexe na estrutura da página; pacote privado |
| Funcionalidade incremental | 13 | 130 | 43 | Porte fácil a médio |
| Correções e regras de negócio | 121 | 748 | 144 | Muitos arquivos, conflitos pequenos |
| Validação de formulários (limites, emoji, erro no campo) | 11 | 546 | 171 | Mecânico |
| Menu e permissões | 2 | 10 | 6 | Pouco código, arquivos disputados |
| Infra (Vite 5.4.21 de segurança, nginx) | 10 | 8 | 1 | Porte direto |

### Mudanças de contrato que já quebram o revisado contra a API atual

| Mudança | Onde quebra no revisado | Situação |
|---|---|---|
| `/operations` → `/service-types`; `/activities` → `/services` | Telas Operações e Atividades, combos de Contas a Pagar, Planejamento | Telas de Tipos de serviço/Serviços e Apontamento corrigidos na branch `suprimentos-servicos` (02/12); **Pastagem, Planejamentos, Rateios, Contas a Pagar, Notas de entrada e Áreas continuam** |
| `operation_uuid`/`activity_uuid` → `service_type_uuid`/`service_uuid` | 38 arquivos (Apontamento, Pastagem, Planejamentos, apropriação de Contas a Pagar, OS) | Apontamento corrigido; o resto continua |
| 12 permissões renomeadas (`operations_*`, `activities_*`, `service_*`) | Menus somem depois da migration | Tipos de serviço/Serviços corrigidos; Despesas de Serviço ainda usa `service_view` (o oficial usa `service-expenses_*`) |
| Rotas de tela (`/operacoes`, `/atividades`, `/servicos`) | Links e menu | Corrigido na `suprimentos-servicos` |
| Verificação de e-mail (rotas novas) | `auth-service.ts` | Sem efeito hoje (funções não chamadas) |
| Precificação só por quantidade (faixas removidas) | Contratação do revisado mostra faixas | Decisão de produto |
| Depreciação lê `accumulated` | Dashboard de depreciação | Dashboards não podem ser tocados sem decisão |

### Estratégia recomendada em 02/12 (substituída em 29/12/2026 pelo porte por funcionalidade)

1. **Agora: trazer o develop inteiro para o revisado numa branch de integração**, com a base fixada à mão em
   `cc565eac` (as histórias não têm ancestral comum). Regra de resolução: **lógica e contrato vêm do oficial;
   apresentação vem do revisado**. Nos 36 arquivos do kit comercial criados nos dois lados, partir do oficial
   (integração real com API e Stripe) e reaplicar o visual do revisado. Depois, marcar uma **nova baseline** em
   `e79144dd` (ou no develop do dia), para que `git diff <nova baseline> HEAD` volte a ser só design.
2. **Depois:** levar a `main` integrada para a `suprimentos` (7 arquivos em comum) e sincronizar em intervalos curtos
   (o oficial anda cerca de 6 commits de código por dia útil).
3. **Destino:** aplicar o design no oficial (`PORTING.md`); hoje só 11 telas do oficial usam o kit, contra 195 no
   revisado.
4. Porte pontual (cherry-pick) só para urgência antes da integração.

Esforço estimado: integração completa G (uma semana ou mais), sendo esteira 115 e OS M, comercial G, GIA M, correções
M, validação P a M, incremental/menu/infra P, Dashboards P.

### Prioridade

1. Esteira 115 e remoção da OS (é o que quebra contra a API; afeta Suprimentos).
2. Vite 5.4.21 (segurança).
3. Modelo comercial, se a apresentação mostrar contratação ou "Criar conta".
4. Correções em módulos de demonstração e vizinhos de Suprimentos (Recebimentos, Entrada de insumos, Autorização,
   Venda de animais).
5. Pode esperar: validação de formulários, GIA (pacote privado), Dashboards, infra e testes, PR 1235 (tooltip, ainda
   fora do develop).

## O que mudou

- Este documento. Nenhum código mudou por causa dele.

## Como validar

- Base: comparar `git ls-tree -r ux-baseline -- src` do revisado com `git ls-tree -r cc565eac -- src` do oficial.
- Volume: `git log --oneline cc565eac..develop` e `git diff --stat cc565eac develop -- src` no oficial.

## A fazer

- [ ] **Front:** branch de integração do develop no revisado, com base `cc565eac`, e nova baseline.
- [ ] **Front:** terminar a esteira 115 fora de Suprimentos (Pastagem, Planejamentos, Rateios, Contas a Pagar, Notas
      de entrada, Áreas) — entra sozinha na integração.
- [ ] **Front:** Vite 5.4.21.

**Pendências de decisão**

1. **Contratação na apresentação:** modelo do revisado (faixas M1 a M5, catálogo ilustrativo) ou do oficial
   (por quantidade, Stripe, catálogo real)?
2. **Dashboards:** aceitar as 10 alterações do oficial (sem conflito; inclui a correção de contrato da depreciação),
   apesar da regra de não tocar?
3. **Quando integrar:** antes ou depois de fechar a branch `suprimentos` (que conflita em só 7 arquivos).
4. **Credencial do pacote GIA** (feed privado) no build da demonstração.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | (este commit) | Levantamento do oficial desde a `ux-baseline` e proposta de sincronização |
| 29/12/2026 | (a commitar) | Novo local e versão do oficial; o porte passa a ser por funcionalidade: menu, Compras e Fiscal |
