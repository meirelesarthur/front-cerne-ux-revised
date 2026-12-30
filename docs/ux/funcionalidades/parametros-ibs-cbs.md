# Parâmetros de cálculo IBS/CBS

Atualizado em 29/12/2026 · Status: protótipo (tela, serviço e textos portáveis; flag e mock não portar)

Relacionados: [tabelas-da-reforma.md](tabelas-da-reforma.md), [regras-fiscais.md](regras-fiscais.md),
[kit-fiscal.md](kit-fiscal.md)

## Regras vigentes

- **29/12/2026 — a empresa diz em quais documentos o IBS e a CBS são calculados**, como no front oficial: pedido e nota
  de saída, nota de entrada (com "somente emissão própria"), CT-e, NFS-e e ordem de compra. O RPA aparece travado em
  "Não".
- A tela guarda também as Operações de referência (saída e entrada), o CST e a classe tributária das notas antigas e o
  par padrão, usado quando nenhuma regra define outro.
- Só entram pares de CST e classe que valem hoje na tabela da empresa.
- Salvar pede o motivo. Deixar todos os documentos em "Não" é aceito, com aviso.
- A recusa do servidor aparece no campo certo.
- `tax-rules_view` abre a tela; `tax-rules_edit` libera Salvar.

## O que mudou

- **Tela** `src/pages/BaseRegistrations/IbsCbsDefaults/` (`/cadastros-base/ibs-cbs-padrao`, só com `FISCAL_PROTOTYPE`),
  item `cad-fis-ibscbs` em Fiscal › Configuração. Abas de dados e histórico.
- **`PairCodeSelect.tsx`** (local): seletor de CST e classe que grava o identificador da tabela da empresa, sobre o
  `SelectCombobox`. O `FiscalCodeSelect` do kit grava o código e por isso não serve aqui.
- **Kit (aditivo):** `BlockNotice` ganhou `title` e o tom `info`; quem já usava não muda.
- **Serviço e tipos** `src/services/v2/IbsCbsDefaults/` e `src/@types/v2/IbsCbsDefaults/`; textos
  `languageIbsCbsDefaults.ts` nos 3 idiomas.
- **Simulador (não portar):** `src/mocks/dev-api/handlers/ibsCbsDefaultsDemo.ts`, com as recusas da API.

## Como validar

1. Fiscal › Configuração › Parâmetros de cálculo IBS/CBS.
2. Trocar um documento, salvar sem motivo (recusa) e com motivo; conferir a aba de histórico.
3. Pôr todos os documentos em "Não": a tela avisa e deixa salvar.
4. Testes: `npx vitest run src/pages/BaseRegistrations/IbsCbsDefaults`.

## A fazer

—

## Registro de edições

| Data | Commit | O que mudou |
| --- | --- | --- |
| 29/12/2026 | (a commitar) | Tela portada do front oficial, adaptada ao kit deste repositório. |
