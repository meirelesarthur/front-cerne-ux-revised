# Usuários

Atualizado em 28/10/2026 · Status: feito
Relacionados: [onboarding-tour.md](onboarding-tour.md) (fluxo "Convide sua equipe")

## Regras vigentes

- Página única (sem wizard), como o DS, com três seções: *Identificação*, *Conta* e *Acesso*. O front mantém a seção *Conta* porque tem campos que o DS não modela (senha, ativo, foto).
- Interruptores usam o `ToggleRow` do kit.
- Regras de senha só valem na criação.
- O formulário exige ao menos uma fazenda para salvar.
- O diálogo de visualização (`UserViewDialog`) usa as mesmas chaves de título das seções.
- Preservados: campos, validações, seletores de perfis/fazendas/encarregados, upload e remoção de foto.

## O que mudou

**Onde fica:** rotas `/cadastros-base/usuarios` (lista) · `/cadastros-base/usuarios/novo` · `/cadastros-base/usuarios/:uuid` · código `src/pages/CadastrosBase/Usuarios/` · referência DS `cerne/src/pages/cadastros/usuarios/UsuarioCadastro.tsx` (página única com `FormSection` *Identificação* e *Acesso*).

**Seções do DS — UX-usuarios-001, 28/10/2026**

| Antes | Agora |
|---|---|
| Títulos soltos ("Pessoa", "Conta", "Vínculos") separados por linhas | **`FormSection`**: *Identificação* (CPF/CNPJ, nome, e-mail, telefone, cidade, endereço) · *Conta* (senha e confirmação, ativo, conferente de compras, foto) · *Acesso* (perfis, fazendas, encarregados) com apoio "Perfis e escopos concedidos ao usuário." |
| Interruptores com rótulo solto | `ToggleRow` do kit (mesmo visual dos demais formulários) |

- Textos: `users.user.form.sectionPerson/sectionLinks` renomeados ("Identificação", "Acesso") e `sectionLinksHint` novo, em PT/EN/ES.

**API local de dev (não portar)** — escrita em memória de usuários e perfis, com envio multipart, 28/10/2026.

## Como validar

1. Abrir `/cadastros-base/usuarios/novo`: as três seções e o texto de apoio aparecem, sem separadores soltos; os dois interruptores aparecem; Cancelar/Salvar seguem no rodapé.
2. Com a API local (validado em 28/10/2026): editar (nome alterado, lista atualizada), criar pela tela (CPF, e-mail, cidade "Sorriso — MT", perfil, fazenda, senha) e a busca inline (`search=bruno` → 1 de 1; limpar → 4).
3. Conferir que salvar sem fazenda é bloqueado (comportamento esperado: o usuário de exemplo só salvou depois de ganhar fazendas).

Testes automáticos: `npx tsc --noEmit -p .` sem erros (verificado em 28/10/2026).

## A fazer

- [ ] Conferir o diálogo de visualização (`UserViewDialog`) no navegador (não verificado no primeiro teste; a validação com a API não o cita).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 28/10/2026 | 43b2f21 | UX-usuarios-001 · Formulário com seções `FormSection` e `ToggleRow` como no DS. |
| 28/10/2026 | a7cfb14 | Validação com a API local: escrita em memória de usuários e perfis; criar, editar e buscar validados. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
| 22/12/2026 | (revisão visual das capturas, a commitar) | Lista (`Usuarios/index.tsx`): o avatar fica junto do nome e a coluna "Foto" sai. |
