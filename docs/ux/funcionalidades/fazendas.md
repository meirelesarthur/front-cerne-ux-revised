# Fazendas

Atualizado em 28/10/2026 · Status: feito
Relacionados: [onboarding-tour.md](onboarding-tour.md) (fluxo "Cadastre sua primeira fazenda")

## Regras vigentes

- Wizard de 6 etapas, iguais ao DS: Identificação, Documentação, Endereço, Demarcação, Financeiro, Configurações.
- Títulos de etapa são os do DS ("Identificação da Fazenda", "Documentação Rural", "Endereço", "Demarcação de Área", "Dados Financeiros", "Centros de Custo e Configurações"); o stepper mantém os rótulos curtos.
- Mantido do front (não existe no DS): "Nome completo" e "Logo" na Identificação, ID do contratante, upload de imagem.
- Logo da fazenda: clicar na área de upload ou em "Trocar imagem" abre a modal "Editar imagem"; ao salvar, gera um PNG 512×512 que passa pela mesma validação de tipo e tamanho (2 MB).
- Botão "Novo(a)" da lista some só para o papel `Gestor_Plataf` (regra existente).
- Campos de formulário (global, vale para todos os formulários): texto 16px, contorno 1.5px `#e5e7eb`, fundo `#fafafa`, rótulo 13px medium.
- Seletores (global): altura 38px, raio 8, contorno 1.5px `#e5e7eb`, fundo `#fafafa`, texto 16px, foco verde com brilho; opção selecionada em verde suave.
- Permissões envolvidas: `farms_view` (demais a levantar no código).

## O que mudou

**Onde fica:** rota `/cadastros-base/fazendas` (lista), formulário via `CreateOrUpdateFarm` · código `src/pages/CadastrosBase/Fazendas/`.

**Resumo por ação (levantamento aberto em 19/10/2026)**

| Ação | Situação hoje (problemas) | Melhorias aplicadas | Status |
|------|---------------------------|---------------------|--------|
| Listar | _a levantar_ | — | — |
| Filtrar / buscar | _a levantar_ | — | — |
| Adicionar | _a levantar_ | — | — |
| Editar | _a levantar_ | — | — |
| Excluir | _a levantar_ | — | — |
| Áreas (acessadas via Fazendas) | _a levantar_ | — | — |

**Wizard alinhado ao DS — UX-fazendas-001, 26/10/2026**

Comparado com `cerne/src/pages/cadastros/fazendas` (6 etapas iguais: Identificação, Documentação, Endereço, Demarcação, Financeiro, Configurações).
- **Já estava alinhado** (ondas anteriores): stepper, rodapé "Etapa X de Y" + Voltar/Próximo, título 24px, Cancelar/botões.
- **Títulos de etapa** passam a ser os do DS; o stepper mantém os rótulos curtos. Chave nova `farms.farm.form.stepsTitle` (PT/EN/ES).
- **Campos (global):** texto 16px, contorno 1.5px `#e5e7eb`, fundo `#fafafa`, rótulo 13px medium — via recipe `input` e `Field`.
- **Mantido do front (não existe no DS):** "Nome completo" e "Logo" na Identificação, ID do contratante, upload de imagem.

**Seletores no estilo de campo do DS — UX-fazendas-002, 26/10/2026 (global)**
- `Select` (Chakra) e `SelectAsyncPaginate`/react-select (`styles/components/SelectComponent.ts`): altura 38px, raio 8, contorno 1.5px `#e5e7eb`, fundo `#fafafa`, texto 16px, foco verde com glow.
- Menu: fundo do cartão, raio 8, contorno neutro; opção selecionada em verde suave (texto verde), hover neutro (antes: preenchimento verde/azul escuro); itens 14px com padding 9×14.
- O seletor de "Linhas por página" (`SelectPagination`, token próprio) ficou como está.

**Logo da fazenda — modal "Editar imagem" (28/10/2026)**
- Novo kit `components/ui/ImageEditorDialog.tsx`: prévia quadrada do recorte, **escala** (1×–3×), **girar** à esquerda/direita, **Procurar** (outro arquivo), Cancelar/Salvar. Tudo em canvas (sem dependência); ao salvar entrega um PNG 512×512 recortado.
- `ImageUpload` ganhou a prop opcional `editor` (textos da modal): com ela, clicar na área de upload ou em "Trocar imagem" abre a modal; o PNG passa pela mesma validação de tipo/tamanho (2 MB). Sem a prop nada muda para os outros módulos.
- Usado na etapa Identificação (`StepIdentificacao`); textos em `image.editor` (PtBr/EnUs/EsEs).
- **Infraestrutura de dev (não portar):** o usuário de dev voltou a ser `Administrador`, com papel configurável (ver `docs/ux/README.md`, `dev-auth-roles`).

## Como validar

1. Abrir `/cadastros-base/fazendas` e o formulário de nova fazenda: conferir as 6 etapas com os títulos do DS.
2. Na etapa Identificação, clicar na área de upload do logo: a modal "Editar imagem" abre com escala, girar e Procurar.
3. Seletores: conferir o gatilho do `Select` (Status no filtro) e o controle/menu do react-select (verificados no navegador em 26/10/2026).

Testes automáticos: —

## A fazer

- [ ] Levantar a situação de hoje por ação (Listar, Filtrar/buscar, Adicionar, Editar, Excluir, Áreas) — tabela "Resumo por ação".
- [ ] Levantar no código as demais permissões além de `farms_view`.
- [ ] Validar visualmente a etapa Demarcação (mapa).
- [ ] Validar visualmente a etapa Configurações (centros de custo).
- [x] ~~Seletores (react-select) ainda no estilo antigo~~ — feito em UX-fazendas-002 (26/10/2026).
- [ ] Aviso de alterações não salvas.
- [ ] Conferir as linhas de opção do react-select (a API local não tem catálogo de unidades de medida → "Sem opções").

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 19/10/2026 | d6eae93 | Doc criado (resumo por ação a levantar). |
| 26/10/2026 | 379c639 | UX-fazendas-001 · Wizard com títulos do DS e campos de formulário no padrão do DS (16px, 1.5px, fundo neutro). |
| 26/10/2026 | ff9f131 | UX-fazendas-002 · Seletores (Select e react-select) no estilo de campo do DS (global). |
| 28/10/2026 | 1d55972 | Logo da fazenda · modal "Editar imagem" (escala, girar, procurar); papel de dev configurável (Administrador por padrão) para o botão Novo. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
