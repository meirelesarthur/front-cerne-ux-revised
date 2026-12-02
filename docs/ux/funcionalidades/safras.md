# Safras

Atualizado em 28/10/2026 · Status: feito
Relacionados: —

## Regras vigentes

- Formulário em 2 etapas, como o DS: **Etapa 1 · Dados Gerais** (descrição, controle de rebanho, ativo, evolução, datas, 1º/2º semestre) e **Etapa 2 · Semanas** (Código Visual de Semanas). Os semestres ficam antes das semanas.
- Rodapé "Etapa X de 2": Cancelar → Próximo (valida a etapa 1) → Anterior / Salvar.
- As duas etapas continuam montadas (a 2ª só oculta): é um único formulário.
- Interruptores usam o `ToggleRow` do kit.
- Preservados: os campos reais do backend (`herd_control` individual/lote, booleanos como interruptor, meses 1–12, contador /100), regeneração das semanas ao mudar as datas, cores por semana, erro 422 mostrado por campo.
- Diferenças deliberadas para o DS: o DS tem 3 passos no stepper ("Concluído" após salvar) e Status/Evolução como seletores; o front mantém 2 passos e interruptores (valores booleanos reais). A etapa 2 usa o `WeeksCanvas` do front (grade por semana com cores e "reiniciar ciclo").

## O que mudou

**Onde fica:** rotas `/cadastros-base/safras` (lista) · `/cadastros-base/safras/novo` · `/cadastros-base/safras/:uuid` · código `src/pages/CadastrosBase/Safra/` · referência DS `cerne/src/pages/cadastros/safras/SafraCadastro.tsx` (wizard Dados Gerais → Semanas).

**Formulário em 2 etapas (DS) — UX-safras-001, 28/10/2026**

| Antes | Agora |
|---|---|
| Página única: campos, caixa de Semanas e, **depois** das semanas, os semestres | **Etapa 1 · Dados Gerais** (descrição, controle de rebanho, ativo, evolução, datas, 1º/2º semestre) e **Etapa 2 · Semanas** (Código Visual de Semanas) — semestres ficam antes das semanas, como no DS |
| Rodapé Cancelar / Salvar | `StepFooter` "Etapa X de 2": Cancelar → Próximo (valida a etapa 1) → Anterior / Salvar |
| Interruptores soltos em linha | `ToggleRow` do kit (interruptor + rótulo, mesmo visual dos demais formulários) |

- Textos novos `harvests.harvest.form.steps/stepTitles/weeksSubtitle/stepCounter` (PT/EN/ES).

**API local de dev (não portar)** — escrita em memória de safras (com semanas), 28/10/2026.

## Como validar

1. Abrir `/cadastros-base/safras/novo` e clicar "Próximo" vazio: fica na etapa 1 com 4 campos inválidos.
2. Preencher descrição e datas (01/09/2026–31/08/2027): avança para "Código Visual de Semanas" com 53 semanas geradas, rodapé "Etapa 2 de 2" com Anterior/Salvar. "Anterior" volta com os dados preservados.
3. Com a API local (validado em 28/10/2026): criar pela tela (01/11–31/12/2026 → 10 semanas), editar (descrição alterada, 53 semanas preservadas) e excluir com confirmação; a lista reflete. Erros 422 do servidor ficam por campo.

Testes automáticos: `npx tsc --noEmit -p .` sem erros (verificado em 28/10/2026).

## A fazer

- [ ] Conferir na tela o erro 422 por campo (não foi provocado).
- [ ] Conferir a tela de detalhe (não verificada no primeiro teste; a validação com a API não a cita — a confirmar).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 28/10/2026 | 9545f74 | UX-safras-001 · Formulário em 2 etapas (Dados Gerais e Semanas) como no DS. |
| 28/10/2026 | a7cfb14 | Validação com a API local: escrita em memória de safras (com semanas); salvar, editar e excluir validados. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
