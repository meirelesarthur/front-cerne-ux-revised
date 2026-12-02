# Centro de Custo

Atualizado em 28/10/2026 · Status: feito
Relacionados: [onboarding-tour.md](onboarding-tour.md) (fluxo "Adicione um centro de custo")

## Regras vigentes

- Os campos de dados ficam na seção "Dados do centro de custo", na ordem do DS: Condição | Descrição | Ativo | Apontamento → Tipo → Antecessor.
- O **Rateio** (o DS não tem) vem depois do Antecessor e só aparece quando Tipo = Rateado, na caixa de borda já usada no módulo.
- Ativo e Apontamento são Select Sim/Não (decisão anterior D2; o DS usa o mesmo padrão).
- Criar centro de **topo** exige a permissão `costcenters_create` e o papel `Gestor_Plataf` (regra da tela). Criar **descendente** e **editar** usam o `can_edit` do registro.

## O que mudou

**Onde fica:** telas `/cadastros-base/centros-custo` (lista), `/novo` (topo), `/novo/:parentUuid` (descendente), `/:uuid` (editar) · código `src/pages/CadastrosBase/CentroCusto/` · referência DS `centros-custo/CentroCustoCadastro.tsx`.

**Formulário alinhado ao DS (onda 5)**
- Campos de dados (Condição, Descrição, Ativo, Apontamento, Tipo, Antecessor) agrupados em `FormSection` ("Dados do centro de custo"), na ordem do DS.
- Rateio passa a vir depois do Antecessor, só com Tipo = Rateado.
- Mantidos: Ativo/Apontamento como Select Sim/Não (D2); caixa de Código/Classe e árvore de Categorias Financeiras (já existiam).
- i18n: `form.sectionData` (PtBr/EnUs/EsEs).

**API local de dev — escrita simulada (não portar)**
- `scripts/dev-db/resources/writes.mjs`: `POST/PUT/DELETE /cost-centers` em memória (lista, detalhe e opções refletem a camada).
- Código gerado (raiz = próximo inteiro; filho = `pai.N`), classe derivada do antecessor, rateio com código/descrição resolvidos.
- Erro 422 para descrição (≤ 40), condição, tipo, rateio vazio e antecessor não sintético; exclusão bloqueada se houver filhos.

## Como validar

1. O usuário de dev não tem `costcenters_create` + `Gestor_Plataf`, então a criação de topo fica somente leitura. Use **descendente** (`/cadastros-base/centros-custo/novo/<uuid-de-um-centro-sintético>`) e **edição** (`/cadastros-base/centros-custo/<uuid>`).
2. Validado na tela: criar descendente (código 2.1) e editar.
3. Validado pela API de dev: rateio, erros 422 e exclusão com filhos.

Testes automáticos: —

## A fazer

—

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 28/10/2026 | ffe55ee | Onda 5 · Formulário com `FormSection` na ordem do DS; escrita simulada de centros de custo na API de dev. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
