# Origem da mercadoria

Atualizado em 22/12/2026 · Status: protótipo (tela e serviço portáveis; flag, rota condicionada e mock não portar)

Relacionados: [tabelas-da-reforma.md](tabelas-da-reforma.md), [kit-fiscal.md](kit-fiscal.md),
[menu-por-processo.md](menu-por-processo.md)

## Regras vigentes

- **21/12/2026 — decisão do dono ("B"; o fiscal do Cerne o mais próximo possível do ERP):** a tela é a tabela
  ORIGEM_MERCADORIA do ERP. Lista as nove origens da NF-e (0 a 8) com Código, Descrição, Marca (Nacional ou Importado) e
  Ações. Os nomes de tela, colunas e textos são os do front oficial (nada renomeado).
- Quando a empresa trocou a marca padrão, a linha mostra o selo **"Alterado pela empresa"** e, embaixo, **"Padrão:
  {marca}"**.
- **Alterar** abre o diálogo com a Marca (Nacional | Importado) e o **Motivo** (obrigatório); "Salvar" fica desligado
  enquanto a marca não muda. **Restaurar padrão** só aparece em linha alterada e pede só o Motivo.
- **22/12/2026 (refino de UX, decisão para o dono validar):** Alterar e Restaurar padrão ficam no menu "⋮" da linha
  (`Actions`), como nas Tabelas da reforma. ~~Dois botões soltos na coluna Ações~~ (substituído em 22/12/2026: em
  1280px a coluna Ações ficava fora da tela, com rolagem horizontal, e a Descrição espremida em 4 a 5 linhas).
- O texto da descrição do título ("Diz se cada origem da NF-e conta como mercadoria nacional ou importada, como no ERP.
  Ainda não entra no cálculo do ICMS…") é o `help` do `languageGoodsOrigins.ts` do oficial, palavra por palavra, e o
  oficial o mostra na tela: fica como está (conferido em 22/12/2026).
- A frase **"Ainda não entra no cálculo do ICMS (o ICMS está por item)."** aparece na descrição do título, como no
  oficial (o oficial mostra o texto ao usuário).
- Entra com `tax-rules_view`; `tax-rules_edit` libera Alterar e Restaurar padrão. Sem `tax-rules_edit`: a mesma lista,
  sem a coluna Ações, com a linha "Você pode consultar as origens, mas não alterá-las.".
- Estados: carregando, erro com "Tentar de novo", vazio, sem acesso (403) e só leitura.
- Menu (22/12/2026, este pacote): Fiscal › Configuração, por último na lista, colada ao grupo Tabelas da reforma (no
  oficial fica logo depois das Tabelas da reforma). Só com o protótipo fiscal ligado.
- **Decisão de UX para o dono validar:** a recusa do servidor vai para o campo certo (motivo, marca) ou para o rodapé
  do diálogo; o aviso de "só leitura" é uma linha discreta com cadeado, e não um aviso de bloqueio (C-16), porque não
  há o que destravar na tela.

## O que mudou

- **Tela nova** `src/pages/BaseRegistrations/GoodsOrigins/index.tsx` (rota `/cadastros-base/origem-da-mercadoria`,
  item `cad-fis-ori`), com o kit: `PageHeader`, `SimpleTable`, `Badge` (selo), `Button` com `iconName`,
  `CustomDialog`, `SegmentedControl` (marca), `Textarea` (motivo), `BlockNotice` (restaurar e sem acesso),
  `QueryErrorState` (erro com "Tentar de novo") e `Icon` (cadeado do só leitura).
- **Leitura das recusas** `GoodsOrigins/goodsOriginErrors.ts` (cópia do oficial) e `src/utils/fiscalApiError.ts`
  (parte do oficial: `parseFiscalApiError` e `firstFieldMessage`).
- **Serviço e tipos** iguais aos do oficial: `src/services/v2/GoodsOrigins/goods-origin-service.ts` (`GET
  /goods-origins`, `PUT /goods-origins/{code}`, `POST /goods-origins/{code}/restore`) e
  `src/@types/v2/GoodsOrigins/index.d.ts`.
- **Textos** `languageGoodsOrigins.ts` nos 3 idiomas (do oficial) + tipo `src/@types/language/module-goods-origins`,
  registrados nos 3 índices e em `src/@types/language/index.d.ts`; chave `queryKey.goodsOrigins.list`.
- **Menu e busca:** `navigationTree.ts` (`cad-fis-ori`, ícone `globe`, atrás de `FISCAL_PROTOTYPE`), `menuLayout.ts`
  (Fiscal › Configuração), `navigationPermissions.ts` (`tax-rules_view`), rótulo, descrição do cartão da central e
  apelidos (`ORIGEM_MERCADORIA`, origem, mercadoria nacional/importada, importado, origem do ICMS, NF-e) nos 3 idiomas.
- **Rota** em `src/router/index.tsx` (só com `FISCAL_PROTOTYPE`).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/goodsOriginsDemo.ts` com a tabela oficial de origem (0 a 8)
  e a origem 8 já alterada pela empresa (Nacional → Importado); recusa motivo vazio e marca inválida como a API.
  `MockResult` ganhou `code` e `errorContext` (aditivos) para devolver `code` e `errors.fields` como a API.
- **Refino de 22/12/2026:** ações da linha no menu `Actions` ("⋮", itens Alterar e Restaurar padrão com ícone);
  Descrição com largura mínima de 320px e sem limite de largura; Marca com 160px. Chave nova `actions.rowActions`
  ("Ações da origem {code}", rótulo do botão "⋮") nos 3 idiomas. Cabe em 1280px sem rolagem horizontal.

## Como validar

1. `yarn dev` com os mocks. Fiscal › Configuração › Origem da mercadoria (ou buscar "importado" ou
   "ORIGEM_MERCADORIA"): nove linhas; a 8 com "Importado", o selo "Alterado pela empresa" e "Padrão: Nacional".
2. Em 1280px a coluna Ações aparece sem rolar. "⋮" da origem 1 › Alterar: "Salvar" desligado até trocar a marca; sem motivo, o campo pede "Informe o motivo da
   alteração."; com motivo, a lista atualiza e a linha ganha o selo.
3. Restaurar padrão na 8: diálogo com "A origem volta à marca padrão: Nacional." e o motivo; o selo some.
4. Entrar com `contador@cerne-demo.test`: a lista sem a coluna Ações e com a linha de só leitura.
5. Testes: `npx tsc --noEmit -p .`.

## A fazer

- [ ] **Front (navegador):** conferir a tela clara e escura, 1280 e 768 px, e os estados de erro e vazio (validação
  visual central).
- [ ] **Backend:** a marca da origem ainda não entra no cálculo do ICMS (o ICMS está por item); quando entrar, revisar a
  frase da descrição.

**Pendências de decisão:** —

## Registro de edições

| Data | Commit | O que mudou |
| --- | --- | --- |
| 22/12/2026 | (commit do pacote P1) | Doc novo: tela portada do front oficial com o kit do ux-revised, menu, busca e simulador. |
| 22/12/2026 | (refino R1, a commitar) | Ações da linha no menu "⋮" e larguras revistas: a tabela cabe em 1280px; texto do subtítulo conferido com o oficial (mantido). |
| 22/12/2026 | (varredura de interface, a commitar) | O texto de ajuda ("…como no ERP. Ainda não entra no cálculo do ICMS…") saiu da descrição do `PageHeader` (alta fidelidade); a chave `help` continua no idioma, sem uso na tela. |
