# Produtos (catálogo)

Atualizado em 27/10/2026 · Status: feito
Relacionados: —

## Regras vigentes

- Formulário em 3 etapas: **Identificação · Estoque e Financeiro · Fiscal**. Diferença deliberada para o DS (que tem *Identificação · Estoque e unidades · Financeiro e operação*): o front mantém **Estoque e Financeiro** (já agrupa unidades, estoque e preços) e **Fiscal** (não existe no DS).
- Validação por etapa: "Próximo" com campos vazios fica na etapa e marca os erros.
- Navegação livre clicando no stepper; as 3 etapas continuam montadas (só ocultas); mesma lógica de `useProductFormController`.
- Rodapé: Cancelar na 1ª etapa, Anterior nas demais, Salvar na última, com "Etapa X de 3".
- Na etapa Fiscal, as seções *Fiscal Clássico*, *Reforma Tributária — IBS/CBS/IS* e *Zona Franca de Manaus / Doação* só aparecem com "Produto Fiscal = Sim".

## O que mudou

**Onde fica:** rotas `/cadastros-base/produtos` (lista) · `/cadastros-base/produtos/novo` · `/cadastros-base/produtos/:uuid` · código `src/pages/CadastrosBase/Produtos/Catalogo/` · referência DS `cerne/src/pages/cadastros/produtos/ProdutoForm.tsx` (wizard de 3 etapas com `FormSection`).

**Formulário em etapas (DS) — UX-produtos-001, 27/10/2026**

| Antes | Agora |
|---|---|
| 3 abas (Identificação · Estoque e Financeiro · Fiscal), campos soltos numa grade | **Stepper de 3 etapas** (mesmo `ui/steps` de Fazendas/Pessoas), título de etapa (`StepHeader`) e **seções** (`FormSection`): *Dados essenciais* e *Classificação* |
| Rodapé Cancelar/Anterior/Próximo/Salvar montado à mão | `ui/StepFooter` com "Etapa X de 3" (Cancelar na 1ª etapa, Anterior nas demais, Salvar na última) |
| Grupo no fim da 2ª linha e NCM em 3 colunas | Grupo abre a seção *Classificação* (Grupo · Categoria · Classe · Ativo / É Equipamento · Controla Lote · NCM em 2 colunas) |

- Textos novos (`form.stepTitles`, `form.sections`, `form.stepCounter`) em PT/EN/ES.

**Seções nas etapas 2 e 3 — UX-produtos-002, 27/10/2026**

Etapas organizadas com `FormSection` (título + grade, sem divisor), como o DS:

| Etapa | Seções |
|---|---|
| 2 · Estoque e financeiro | **Controle de estoque** (mín., controla estoque, valor de referência, custo médio) · **Informações adicionais** (princípio ativo) · **Financeiro e armazenagem** (categoria financeira, armazém, centro de custo, endereçamento) · **Cultura e qualidade** · **Embalagens** |
| 3 · Dados fiscais | **Tributação do produto** (produto fiscal, regra fiscal…) · **Fiscal Clássico** · **Reforma Tributária — IBS/CBS/IS** · **Zona Franca de Manaus / Doação** (as três últimas aparecem com "Produto Fiscal = Sim") |

- As três seções fiscais já tinham título; trocou o título solto + caixa com borda pelo `FormSection` (mesmo visual das demais). Nenhum campo, regra ou ordem de campos mudou.
- Textos novos: `form.stockSections` e `form.fiscalGeneral` (PT/EN/ES).

## Como validar

1. Abrir `/cadastros-base/produtos/novo`: conferir título, seções e rodapé.
2. Clicar "Próximo" com tudo vazio: fica na 1ª etapa com 6 campos inválidos.
3. Clicar em "Fiscal" no stepper: mostra "Dados fiscais" e "Etapa 3 de 3" com Anterior/Salvar.
4. Etapa 2 mostra as 5 seções; etapa 3, com Produto Fiscal = Sim, mostra as 4 seções.

Testes automáticos: os 9 testes de Produtos e `npx tsc --noEmit -p .` sem erros — verificados em 27/10/2026.

## A fazer

- [ ] O modal "Criar produto" (`ProductFormModal`) herda o stepper, mas manteve o rodapé antigo.
- [ ] Conferir o salvamento ponta a ponta.
- [ ] Conferir o modal "Criar produto" no navegador.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 27/10/2026 | cd40283 | UX-produtos-001 · Formulário em etapas (Steps, `StepHeader`, `FormSection`, `StepFooter`) como no DS. |
| 27/10/2026 | 0f48ea1 | UX-produtos-002 · Seções `FormSection` nas etapas Estoque/Financeiro e Fiscal. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
