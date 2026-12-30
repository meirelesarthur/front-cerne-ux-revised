# Fiscal — fila de produção do protótipo (ondas F1 a F10)

Atualizado em 07/12/2026 · Status: proposta

Relacionados: [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md),
[parametrizacoes-de-compra.md](parametrizacoes-de-compra.md), [aprovadores-e-alcadas-fusao.md](aprovadores-e-alcadas-fusao.md),
[cotacao-de-compra.md](cotacao-de-compra.md), [tipos-de-servico-e-servicos.md](tipos-de-servico-e-servicos.md),
[plano-de-contas.md](plano-de-contas.md), [centro-de-custo.md](centro-de-custo.md), [produtos.md](produtos.md),
[../sincronizacao-com-o-oficial.md](../sincronizacao-com-o-oficial.md)

> **Fontes (fora deste repositório, em `CORE_WORKSPACE/`):** Doc. 1 e Doc. 2 na versão 1.6
> (`06-Propostas_Evolucao/referencia-erp-parametrizacao/01-…gestao.md` e `02-briefing-ux-design.md`), Doc. 3 esboço 0.2
> (`03-esboco-plano-de-contas-fazendas.md` + `.csv`), `06-Propostas_Evolucao/convergencia-suprimentos-fiscal.md`
> (seções 3 a 5.2), DEC-003 (emendas 2-A a 2-R), DEC-005, DEC-006, DEC-007 e CONT-005. Os códigos UT, ESP, T, C, F, P,
> D, Q, E, R e MEM são os desses documentos; o texto deles não é repetido aqui.
>
> **Atenção aos nomes:** as ondas **F1 a F10** desta fila não são as iniciativas F1 a F8 do Doc. 1 (§6.1) nem os
> fluxos F-01 a F-13 do Doc. 2 (§5). Os fluxos sempre aparecem com hífen (F-05).

## Regras vigentes

### Objetivo

Ao fim da fila, o protótipo de alta fidelidade (dados fictícios, atrás da flag) mostra o sistema fiscal como vai ser:
o contratante parametriza **Operações completas** (CFOP do cenário, tributação por regime e por UF com a origem de cada
valor, mensagens e exceções), **produtos e emissores**, a **estrutura gerencial** (categorias financeiras, centros de
custo, plano de contas copiado do catálogo e rateio único); a **NF-e** sai com pré-validação; o fluxo **ordem × nota de
entrada × estoque × contas a pagar** roda ponta a ponta, com devolução e entrega futura por saldo; o **assistente** deixa
um emissor pronto; e toda alteração fiscal tem vigência, motivo, impacto e histórico, com perfis por função. É o que o
dono testa e aprova antes de o time fazer backend, banco e API.

### Regras de execução (para quem implementar)

1. **Alta fidelidade** (decisão do dono, 02/12/2026; `CLAUDE.md`): nenhuma frase de protótipo, "dados de
   demonstração", "grava só na memória", "chega na próxima onda" ou explicação de regra na tela. Explicação para o
   usuário final só como `hint` (ícone de ajuda com dica). Seção que depende de onda futura **não aparece** até a onda
   chegar. Notas de protótipo só nos docs e em comentários.
2. **Flag `FISCAL_PROTOTYPE`** (recomendação da fila; criada na F1, 02/12/2026), em `src/config/v2/fiscalPrototype.ts`, valendo
   `PURCHASE_ORDER_PROTOTYPE && import.meta.env.VITE_FISCAL_PROTOTYPE !== 'false'`. Motivos: as ondas mexem em telas de
   produção (NF-e, Doc. Fiscal / Entrada, Produtos, Emissores, Categorias, Centros de custo, Plano de contas, Contas a
   Pagar) e precisam desligar sozinhas, sem desligar Suprimentos; a fronteira do que não se porta fica clara; e a
   dependência é real (o fiscal usa as Operações e a Ordem, que estão na flag de hoje). Operações, Tipos de operação e
   Suprimentos continuam em `PURCHASE_ORDER_PROTOTYPE`; tudo o que as ondas F1 a F10 criam ou mudam fica em
   `FISCAL_PROTOTYPE`. Sem a flag, toda tela de produção fica exatamente como está (o código de produção não é apagado,
   como foi feito com a Natureza de Operação). A F1 põe a flag na lista "não portar" do `CLAUDE.md`.
3. **Onde fica o código:** telas do protótipo em `prototype/` dentro da pasta da página (padrão de
   `Administrativo/Solicitacao/prototype/**`); dados em `src/mocks/dev-api/handlers/*Demo.ts`, rotas `/prototype/…`;
   regras em módulos puros (`*Rules.ts`) usados pela tela **e** pelo mock, que recusa o mesmo que a tela, com a mesma
   mensagem (é como o protótipo mostra o critério geral 11 do Doc. 2 §6.4).
4. **Kit primeiro:** as peças C-01 a C-18 vão para `src/components/ui/` na primeira onda que as usa (indicada em cada
   onda) e são reaproveitadas daí em diante; nenhuma tela cria versão própria (ESP-01, aceite 2). Procure antes no
   `MAPA-DE-MUDANCAS.md` §2 (`EventTimeline`, `SummaryPanel`, `StepIndicator`, `StepTrack`, `RemainingBalance`,
   `BreadcrumbTrail`, `CustomDialog`, `hint` de `Field`/`ToggleRow`).
5. **i18n:** todo texto nos 3 idiomas e no tipo (`src/@types/language/`); termos pela tabela da §7.9 do Doc. 2
   (ESP-07).
6. **Dados fictícios:** pessoas, empresas, fazendas e documentos inventados (e-mails `.test`; CPF/CNPJ inventados, com
   dígito válido onde a regra confere); nada do dump nem de cliente. Códigos de tabela oficial (CFOP, CST, NCM) podem
   aparecer com a descrição oficial; a escolha de código por Operação-modelo, alíquotas, mensagens-modelo e o "validado
   por" são de demonstração, não validados, e isso fica registrado só no doc. Nenhum fundamento legal nem prazo legal na
   tela (ESP-13, aceite 5; ESP-17, aceite 5).
7. **Menu congelado (D-14 aberta):** nenhum item sai do menu nem troca de grupo. Só entram itens novos, sob a flag, em
   grupos que já existem (lugar indicado em cada onda). Tela absorvida mantém o item, que passa a abrir o lugar novo.
   Renomear um item no mesmo lugar, para seguir o glossário (ESP-07), é permitido sob a flag.
8. **Modo leitura e histórico em toda tela fiscal ou de configuração** (critérios gerais 5 e 7 do Doc. 2 §6.4): quem só
   consulta (usuário de demonstração Contador, criado na F1) abre em leitura, sem "Salvar"; salvar parâmetro fiscal passa
   por vigência (C-15), motivo e impacto (C-03) e grava no registro de alterações da F1.
9. **Testes:** toda regra pura com teste vitest; `npx tsc --noEmit -p .` vazio; `npx vitest run <pastas tocadas>`;
   conferir cada tela também com a flag desligada.
10. **Doc por funcionalidade (lei 6)** no mesmo commit, com status "protótipo (não portar)" e o slug indicado em cada
    onda; ao fechar a onda, marcar a caixa em "A fazer" e lançar no "Registro de edições" deste arquivo; regenerar o
    mapa (`node scripts/ux-docs/gen-change-map.mjs`). Commits atômicos por funcionalidade (lei 4).
11. **Não tocar Dashboards e Relatórios** (inclui DRE, DRE Anual, Custo de Produção e os relatórios de estoque e de
    suprimentos). O que um aceite pedir nessas telas fica fora do protótipo (seção "Fora do protótipo").
12. **Decisão nova do dono** troca a premissa da tabela abaixo e o doc da funcionalidade no mesmo commit (nunca dois
    textos vigentes que se contradizem).

### Premissas para decisões e dúvidas abertas

Cada premissa vale para o protótipo e é revisável: decidida de outro jeito, muda a regra pura e a tela da onda indicada.

| Código | O que trava | Premissa do protótipo | Onda | Espera? |
|---|---|---|---|---|
| D-02, Q-01 | Ordem da tributação (ESP-08 regra 3, ESP-11, ESP-15) | Alternativa (a), a do ERP: regra da Operação para a UF do emissor; na falta, o produto | F4–F6 | Não |
| D-16, Q-04 | Regras por UF | Entram na primeira versão; a aba lista as UFs dos emissores de demonstração (TO e GO) | F5 | Não |
| Q-03 | CFOP por cenário | Dois campos (dentro do estado e para outro estado) + exportação quando habilitada | F5 | Não |
| D-03 | Destino das Regras Fiscais (T-07) | Camada de exceção (alternativa A da T-07); item e título seguem "Regras Fiscais" até a decisão; descrição do cartão corrigida. Desde 04/12/2026 (decisão do dono, presunção 6), a exceção não muda a nota até o especialista dizer onde ela entra na ordem do ERP. **Substituída em 29/12/2026:** as exceções saíram e voltam as Regras fiscais, como no front oficial | F5 | Sim (o lugar da exceção espera o especialista) |
| D-04 | Campos de escrituração | Não aparecem no emissor nem na Operação | F4, F5 | Não |
| D-11, Q-02 | Conteúdo do pacote padrão | Tributação, mensagens e "validado por" de demonstração | F5, F9 | Não (o conteúdo real espera o especialista) |
| D-18 | ICMS desonerado | Mantido, como opção do emissor | F4 | Não |
| CF-08 | Padrões fiscais guardados no emissor | Não aparecem | F4 | Não |
| Q-07 | Reforma tributária | Seções recolhidas com "Ainda não obrigatório para você"; códigos pelo seletor (C-02), nunca texto livre | F4–F6 | Não |
| Q-12 | Ativação da produção | Por emissor, sem chave geral | F4, F9 | Não |
| Q-06 | Operação de entrada; entrega futura do produtor | Sugerida pela Operação da linha da ordem, editável; efeitos da ESP-03 regra 6 | F7, F8 | Não |
| Q-27 | Linha de bonificação × nota | Premissas PR-7 e PR-8 do protótipo da Ordem (casa por produto + Operação, fora do valor da nota) | F7 | Não |
| PR-1 a PR-10 | Premissas da Ordem (rateio, vínculo da nota) | Seguem como estão | F7 | Não |
| D-08 | Segunda checagem | Alternativa (a): opcional por cliente, desligada por padrão | F10 | Não |
| D-01 | Nome de exibição e glossário do cliente (T-20) | Alternativa (a); é a primeira fatia a cortar se o dono não quiser | F10 | Não, mas por último |
| Q-19 | Vídeo de ajuda | Só `hint` de texto | todas | Não |
| ESP-34 (validação) e V1–V13 | Regra do custo no consumo; conteúdo do catálogo do plano | Q-22 decidida (só a tela); esboço 0.2 como catálogo de demonstração | F2, F3, F7 | Não |
| D-14 | Central de configurações (T-01), Administração da plataforma (T-23), lugar das parametrizações, do plano de contas e dos documentos recebidos | Menu congelado (regra 7) | todas | **Sim**: UT-06/ESP-06 fora da fila; aceites de menu ficam parciais (ESP-12 aceite 4, ESP-18 aceite 1, ESP-32 lugar no menu) |
| D-13 | Entrada de estoque única (ESP-21) | — | — | **Sim** (é decisão de árvore de navegação, e o menu está congelado) |
| Q-05 | IBPT (T-25) | Tela não é tocada | — | **Sim** |
| Q-14 | Nota complementar (ESP-16) | Fora; a F8 faz só a devolução | — | **Sim** |
| Q-16 | Unidade fiscal por UF | Campo não aparece | — | **Sim** |
| D-17, Q-13 | Consumo da própria produção, brinde, barter | ~~Fora da lista de 16 tipos~~. Em 04/12/2026 o dono manteve a lista de 25 tipos, com o tipo 24 "Bonificação, amostra ou brinde enviado" (presunções 1 e 2); consumo da própria produção e barter seguem fora | — | **Sim** (consumo da própria produção e barter) |
| D-05 (diária e empreita), Q-17 | Menu do Financeiro; "Fora dia" | Nada muda | — | **Sim** |
| D-09, Q-08 | Central de relatórios (T-22) | — | — | Fora (Relatórios não são tocados) |

### Fora do protótipo (só backend, infra ou telas que não se tocam)

- API, tabelas, migrações, permissões próprias no lugar de `natop_*` e a mesma recusa na API (critério geral 11).
- Carga do CFOP pelo script do time do ERP; manutenção das listas fiscais pela plataforma (T-23, ESP-02 regra 5).
- SEFAZ: transmissão, autorização, eventos, inutilização, captura de DF-e e NFS-e, manifestação; certificado digital real.
- Leitura e geração reais de XML e DANFE; PDF da ordem só autenticado (ESP-23, aceite 6).
- Cópia e publicação reais do catálogo do plano de contas para os contratantes; carga por arquivo (Q-26); lançamento
  contábil; exportação real ao contador.
- DRE, DRE Anual e Custo de Produção seguindo o custo no consumo (ESP-34, aceites 1, 2 e 4) e a Central de relatórios
  (T-22, ESP-28, UT-28).
- Retirar do banco "Condição" e "Gera obrigação ou direito" (Q-21); `services.type` derivado (DEC-003, 2-Q).
- Auditoria exposta pela API, edição concorrente (ESP-04, regra 8), canais novos de aviso (e-mail, push).
- Porte para o front oficial (`docs/ux/PORTING.md`) e integração com o develop (`sincronizacao-com-o-oficial.md`).
- Fora desta fila por decisão aberta: UT-06/ESP-06 (D-14), UT-21/ESP-21 (D-13), UT-28/ESP-28 (Relatórios) e os itens
  futuros Fu1 a Fu7. A possível UT de número 22 foi retirada na versão 1.6 (absorvida pelas UT-03 e UT-08).

### Já existe no protótipo (não replanejar)

| O que | Onde | Usado em |
|---|---|---|
| Tipos de operação em consulta (16 tipos, ficha com tipos de produto aceitos e vínculos): T-26; ESP-03 regras 1 e 6 a 10 | `CadastrosBase/OperacoesFiscais/TiposOperacaoList.tsx`, `TipoOperacaoFicha.tsx` | F1 |
| Operações nascendo de modelo, aviso de duplicidade por nome, categoria padrão, "Exige ordem de compra na entrada": ESP-08 regras 9, 10 (parcial) e 15 a 18 | `OperacoesFiscais/CreateOrUpdateOperacao.tsx`, `operationRules.ts` | F5 |
| Solicitação, Cotação e Ordem como etapas; Operação como tipo e por linha; bonificação; aprovação automática e alçada; rateio por linha (D-25); "Vincular nota" item a item e conferência física (D-26): ESP-23, ESP-25 (aceites 1, 2, 5) | `Administrativo/OrdensCompra/prototype/**`, `Cotacoes/prototype/**`, `Solicitacao/prototype/**` | F2, F7 |
| Parametrizações de compra (fluxo, faixas, alçadas por tipo, Aprovadores): T-17; ESP-24 aceites 1, 3, 4, 6 a 8 | `OrdensCompra/parametrizacoes/**` | F10 |
| SLA fora do menu com a flag (T-18) | `navigationTree.ts` | F10 (conferir) |
| Serviço com categoria financeira padrão e classificação herdada (D-27) | `CadastrosBase/TiposServico/**` | F2 (conferir) |
| Telas de produção a adaptar sob a flag: Emissores (certificado, séries, trava de ambiente), NFe Emitidas (emissão, limites de motivo em `nfe-event-limits.ts`), DFe Recebidas (manifestação, retorno), Doc. Fiscal / Entrada (XML, produto a partir do XML, parcelas, rateio), Perfil de Usuário (`PermissionTreeSelector`), Atividades Recentes, sino (`NotificationPanel`), Primeiros passos (`TourHelper`) | `src/pages/**`, `src/components/**` | F4 a F10 |

## O que mudou

- Este documento (fila de produção nova).
- **Onda F1 (02/12/2026):** feita — o que mudou por tela e por arquivo está em [kit-fiscal.md](kit-fiscal.md),
  [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md),
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md),
  [cotacao-de-compra.md](cotacao-de-compra.md) e [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md).
- **Onda F2 (02/12/2026):** feita — [categorias-financeiras.md](categorias-financeiras.md) (com as premissas PF2-1 a
  PF2-16), [centro-de-custo.md](centro-de-custo.md), [rateio-unico.md](rateio-unico.md), [kit-fiscal.md](kit-fiscal.md)
  (C-18 e `ChangeSaveDialog`) e [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md)
  (rateio sobre a C-18).
- **Melhorias da análise do protótipo (07/12/2026; decisão do dono: "aplicar todas as melhorias avaliadas"):** análise
  em `CORE_WORKSPACE/06-Propostas_Evolucao/referencia-erp-parametrizacao/analise-prototipo-fiscal-2026-12-07.md`. O
  detalhe por tela está no doc de cada funcionalidade:
  - **Padrão de ficha** (cabeçalho com abas, `RecordHeader` + `RecordTabList`, contador de erros por aba; o cabeçalho
    rola com a página): Operação, Emissor, Exceção fiscal, Mensagem da nota, NF-e (Itens · Destinatário e transporte ·
    Financeiro · Mensagens · Eventos · Histórico, com "Conferir e emitir" no cabeçalho), Nota de entrada (Conferência
    por item primeiro; Pagamento e Rateio em abas), Devolução e Perfil — regra em [kit-fiscal.md](kit-fiscal.md).
  - **Listas e vazios guiados:** Entrega futura com `ListToolbar`; estado vazio guiado em NF-e, Emissores, Produtos,
    Documentos recebidos e Entrega futura.
  - **Consistência:** frase padrão do impacto; "Vale a partir de" só onde agenda; completude "Falta para emitir" ×
    "Recomendado"; nome único "Exceções fiscais"; "Do grupo" como origem oficial ([kit-fiscal.md](kit-fiscal.md)).
  - **Decisões aceitas pela recomendação da análise (07/12/2026; a da exceção foi substituída em 29/12/2026, sem
    Exceções fiscais):** exceção fiscal vale na nota e vence a regra da
    Operação por UF, que vence o produto e o grupo, com escopo por grupo e conflito só no mesmo campo (itens 1, 9 e
    10; [regras-fiscais.md](regras-fiscais.md)); nota de entrada sem XML com motivo (4;
    [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md)); permissão "Alterar tributação na nota"
    (5; [perfis-de-acesso.md](perfis-de-acesso.md), [nfe-emissao.md](nfe-emissao.md)); rateio sem categoria vira aviso,
    com sugestão pela Operação (6); cancelar devolução com `nfe_edit` (8;
    [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md)); fazenda e inscrição no passo do emissor
    (12) e cartão "Configuração fiscal incompleta" no Início (18; [implantacao-fiscal.md](implantacao-fiscal.md));
    aviso do tipo atualizado pelo Padrão Cerne (14;
    [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)); "Todos os emissores" (15;
    [documentos-recebidos.md](documentos-recebidos.md)); safra obrigatória na entrega futura de insumo (16;
    [entrega-futura.md](entrega-futura.md)); mensagem "Em branco" (19; [mensagens-da-nota.md](mensagens-da-nota.md)).

## Como validar

- **Ambiente:** `yarn dev` com `VITE_DEV_MOCKS=true` (as duas flags ligam juntas; `VITE_FISCAL_PROTOTYPE=false` desliga
  só o fiscal) ou o build de demonstração. Logins de demonstração por perfil (e-mails `.test`, qualquer senha) criados
  na F1: `responsavel.fiscal@cerne-demo.test`, `faturista@cerne-demo.test` e `contador@cerne-demo.test`
  ([kit-fiscal.md](kit-fiscal.md)).
- **Por onda:** conferir a linha "Aceite" da onda, rodar o roteiro de teste com usuário indicado (U-xx do Doc. 2 §8.3),
  repetir as telas com o usuário Contador (modo leitura) e com a flag desligada (tela de produção igual a antes).
- **Fora dos roteiros desta fila:** U-10 (relatórios) e U-11 (teste de árvore, depende da D-14).
- **Este documento:** os códigos conferem com o Doc. 1 v1.6 (§6.5 e §8.3 a §8.5) e o Doc. 2 v1.6 (§6.1, §6.3, §6.4 e
  §9); as 33 possíveis UTs aparecem numa onda ou em "Fora do protótipo".

## A fazer

### Visão da fila

Ordem de dependência: base (kit, catálogos, estrutura gerencial) → operação fiscal completa → documentos e fluxos →
implantação e governança. F4 pode correr junto de F2 e F3. "UT" = possível UT do Doc. 1 §6.5, com a ESP de mesmo
número; `*` = só o que falta.

| Onda | Nome | Porte | Depende de | UTs | Telas principais | Roteiro |
|---|---|---|---|---|---|---|
| F1 | Fundação fiscal | M | protótipo atual | 01, 02, 03*, 07, 04 (base) | Peças do kit; Tipos de operação; busca de itens da Ordem | — |
| F2 | Estrutura gerencial | G | F1 | 30, 31, 33 | Categorias Financeiras, Centros de Custo, rateio (C-18) | — |
| F3 | Plano de contas e catálogo | G | F2 | 32 | Plano de Contas; Catálogo do plano de contas (plataforma) | — |
| F4 | Produtos e Emissores | M | F1 | 11, 12 | Produtos (etapa Fiscal), Emissores NFe | — |
| F5 | Operações completas | G | F1, F2, F4 | 08*, 09, 10, 13 | Operações, Mensagens da nota, Regras Fiscais | U-04, U-13 |
| F6 | Emissão de NF-e | G | F4, F5 | 15, 17 | NFe Emitidas, eventos, inutilização | U-02, U-03 |
| F7 | Compra até o pagamento | G | F2 a F5 | 18, 19, 34*, 25*, 23* | DFe Recebidas, Doc. Fiscal / Entrada, Ordem, Contas a Pagar, Requisição / Saída | U-06, U-08 |
| F8 | Saldos | M | F6, F7 | 16, 20 | Devolução a partir do documento, Saldo de entrega futura | U-07, U-12 |
| F9 | Implantação fiscal | G | F4, F5, F6 | 14 (e 13, aceite 2) | Assistente de implantação, Checklist | U-01 |
| F10 | Governança | G (fatiável) | F1 + telas das ondas | 04*, 05, 24*, 26*, 27, 29 | Histórico de alterações, Perfil de Usuário, Parametrizações, sino | U-05, U-09 |

### F1 — Fundação fiscal (kit, flag, catálogos, tipos e nomes)

- [x] **Front:** onda F1 (02/12/2026; detalhe em [kit-fiscal.md](kit-fiscal.md)). Entregue: flag `FISCAL_PROTOTYPE`;
  peças C-01, C-02, C-03, C-04, C-05, C-08, C-10, C-14, C-15, C-16 no kit (C-07 = `HintIcon`) e o glossário "O que
  significa?"; catálogos fiscais e registro de alterações de demonstração; produtos com tipo fiscal; usuários
  Responsável fiscal, Faturista e Contador; ~~"Exportar" dos Tipos de operação~~ (saiu em 04/12/2026, presunção 22);
  busca de itens da Ordem e da Cotação pelo
  tipo de produto, com C-16 e atalho para a ficha do tipo; Operação em modo leitura para quem só consulta; fim da
  limpeza de alta fidelidade. Aceites atendidos: ESP-02 aceite 5 e C-02 com as regras 2 a 4; ESP-03 aceites 1, 3 (na
  compra), 5 e 6; ESP-07 aceites 2 a 4 nas telas do protótipo; ESP-08 aceite 11; ESP-01 regras 1 a 6 nas peças. Flag
  desligada: conferida pelo código (não no navegador). As peças ainda não aparecem nas telas além do C-16 e do C-07:
  entram nas ondas que as usam. Premissas novas PF1-1 a PF1-10 no doc do kit.

| | |
|---|---|
| Itens | UT-01/ESP-01 (peças transversais: C-01, C-02, C-03, C-04, C-05, C-07, C-08, C-10, C-14, C-15, C-16); UT-02/ESP-02 (C-02 e listas); UT-03/ESP-03 (o que falta); UT-07/ESP-07; base da UT-04/ESP-04 (registro de alterações); base da ESP-05 (usuários por perfil); flag `FISCAL_PROTOTYPE`; limpeza de alta fidelidade. Convergência §4, item 5 |
| Telas | Sem tela nova no menu. **Tipos de operação** (`/cadastros-base/tipos-de-operacao`, Cadastros Base › Fiscais): ação "Exportar" (arquivo gerado no navegador). **Ordens de compra e Cotações** (Administrativo › Suprimentos): a busca de itens da linha só traz produtos dos tipos aceitos pelo Tipo da Operação, com C-16 e atalho para a ficha do tipo. **Glossário canônico:** diálogo "O que significa?" nas telas fiscais e de parametrização (sem rota). **Operações:** a seção "Dados fiscais" sai até a F5 |
| Entra | Peças no kit com os estados normal, foco, erro, desabilitado e carregando; C-04 sobre `EventTimeline`; C-05 sobre `CustomDialog`, em dois níveis (ESP-01 regra 4); C-16 a partir do `ParameterNotice`; C-07 = `hint` (`HintIcon`, peça nova que estava sem commit na worktree em 02/12). As demais peças nascem no kit na onda que as usa: C-18 (F2), C-09 (F4), C-11 (F5), C-06 (F6), C-12 (F7), C-17 (F8), C-13 (F10). Limpeza de alta fidelidade: em 02/12 havia alterações sem commit de outra sessão nessa limpeza (`languageRequestPurchases.ts`, telas de Suprimentos, `CreateOrUpdateOperacao.tsx`); conferir o que já foi feito e terminar o que sobrar (ex.: a frase de "Dados fiscais" em `languageFiscalOperations.ts`, nos 3 idiomas) |
| Mock | `fiscalCatalogsDemo.ts`: CFOP com descrição, direção, escopo (dentro, fora, exterior) e vigência (um vencido); CST e CSOSN por regime; PIS/COFINS; IPI; origem; NCM e CEST do agro; finalidades da NF-e; UFs. `changeLogDemo.ts`: registro em memória (campo, antes, depois, autor, data, vigência, motivo). `DEMO_PRODUCTS` com tipo de produto fiscal. Usuários de demonstração: Responsável fiscal, Faturista, Contador (consulta) |
| Aceite | ESP-02 aceite 5 e o C-02 com as regras 2 a 4 da ESP-02 (aceite 2 nas F4 e F5, 3 na F5, 1 e 4 na F6); ESP-03 aceites 1, 3, 5 e 6 (2 na F5, 4 na F8); ESP-07 aceites 2 a 4 nas telas do protótipo (1 completo na F6); ESP-08 aceite 11; ESP-01 regras 1 a 6 nas peças entregues; nenhuma frase de protótipo nas telas com a flag; flag desligada não muda nada |
| Fica de fora | Carga real do CFOP; manutenção das listas pela plataforma; auditoria da API |
| Regras puras | `fiscalCodeRules` (código válido por direção, destino, regime e vigência); `acceptsProductType` em `operationRules`; `changeLogRules` (diferença por campo, motivo obrigatório em parâmetro fiscal, vigência não retroativa) |
| Doc | `kit-fiscal.md` (novo); `operacoes-e-tipos-de-operacao.md` e `ordem-de-compra-unica-e-tipos-de-servico.md` (atualizar); `CLAUDE.md` (flag na lista "não portar") |

### F2 — Estrutura gerencial: categorias, centros de custo e rateio único

- [x] **Front:** onda F2 (02/12/2026; detalhe em [categorias-financeiras.md](categorias-financeiras.md),
  [centro-de-custo.md](centro-de-custo.md) e [rateio-unico.md](rateio-unico.md)). Entregue: **F2a** — Categorias
  Financeiras (árvore com DRE ou "Fora do resultado", Custo de Produção, "Custeio / Investimento", "Padrão Cerne",
  destaque e filtro "Sem linha da DRE"; detalhe em leitura com Dados, Centros vinculados, Rateio padrão por fazenda com
  hectares, Onde é usada e Histórico; nova descendente; desativar/excluir pelo uso), "Rateios / Categorias" abrindo a
  aba "Rateio padrão", Centros de Custo (sem "Condição", Rateado com distribuição, fazendas, "Recebe apontamento",
  categorias em leitura, "Padrão Cerne", modelo por atividade no estado vazio guiado), Baixa de Estoque sem o campo de
  centro; gravação com impacto, vigência e motivo (`ChangeSaveDialog`, novo no kit) e histórico; **F2b** — C-18
  (`CostApportionment`) no kit com a regra única, na Ordem e na Cotação e em Contas a Pagar, Contas a Receber,
  Adiantamento e Mov. Caixa / Bancário (formulário e "Editar rateio"), com "Classificação" fora do Contas a Pagar.
  Aceites atendidos: ESP-31 aceites 1 a 7 (8 conferido: o Serviço já mostra a classificação da categoria, sem "Tipo de
  custo"); ESP-33 aceites 1, 3, 4 e 5 (2 parcial: o modelo fica na tela de Centros; o passo do painel Primeiros passos
  não foi tocado); ESP-30 aceites 1 (nas telas desta onda), 4 e 5 (3 parcial: a peça e o simulador da Ordem recusam com
  a mesma frase; os formulários financeiros mantêm a mensagem do esquema deles e a API sintética não confere);
  ESP-04 aceites 2 e 4 nestas telas (3 vale só para parâmetro fiscal: aqui o motivo é opcional, provado na peça);
  modo leitura com o Contador; categoria e centro em uso só desativam. Flag desligada: conferida pelo código. Premissas
  novas PF2-1 a PF2-16 em [categorias-financeiras.md](categorias-financeiras.md).

| | |
|---|---|
| Itens | UT-31/ESP-31 (T-28); UT-33/ESP-33 (T-29); UT-30/ESP-30 (C-18 no kit); E16; F-13 e P9 (parte gerencial); decididas D-19, D-21, D-22, D-27, Q-20, Q-21 |
| Telas | **Categorias Financeiras** (`/cadastros-base/categorias`, Cadastros Base › Financeiros): árvore e detalhe em leitura, com Dados, Centros vinculados, Rateio padrão por fazenda, Onde é usada e Histórico. **Rateios / Categorias** (`cad-est-rat`, Estrutura): o item fica e abre a aba "Rateio padrão" da categoria. **Centros de Custo** (`/cadastros-base/centros-custo`, Estrutura). **Baixa de Estoque** (`/administrativo/baixa-estoque/nova`): sem o campo de centro (D-22). **Ordem e Cotação:** `CostApportionmentPanel` vira a C-18 do kit. **Contas a Pagar, Contas a Receber, Adiantamento e Mov. Caixa / Bancário:** rateio pela C-18 |
| Entra | Categoria: tipo (com ajuda de onde aparece), "Custeio / Investimento" (OPEX e CAPEX só na ajuda), linha da DRE ou "Fora do resultado", linha do Custo de Produção, conta contábil padrão, centros vinculados (só aqui), rateio padrão por fazenda (atividade, hectares, %), "Padrão Cerne" sem "Editar", destaque da categoria sem linha da DRE; sai "Gera obrigação ou direito". Centro: tipo com ajuda, distribuição do rateado, fazendas, "Recebe apontamento" com ajuda, categorias em leitura, modelo por atividade já ligado à fazenda; sai "Condição". C-18: categoria × centro × valor × %, origem por linha, total e diferença, conta em leitura |
| Mock | `managementStructureDemo.ts`: árvore de categorias (a partir das 10 de `financialCategories.ts`), com DRE, Custo de Produção, classificação, conta, centros e rateio padrão (Santa Rita e Boa Vista com hectares), uma sem linha da DRE; centros do catálogo + folhas do contratante + modelo por atividade + um rateado; o esboço 0.2 do Doc. 3 (CSV) como dados do catálogo de contas (leitura aqui, telas na F3) |
| Aceite | ESP-31 aceites 1 a 7 (8: conferir); ESP-33 aceites 1 a 5; ESP-30 aceites 1 (nas telas desta onda; nota de entrada na F7, NF-e na F6), 3, 4 e 5; ESP-04 aceites 2 a 4 nestas telas; modo leitura com o Contador; categoria e centro em uso só desativam |
| Fica de fora | Recalcular DRE e Custo de Produção; retirar campos do banco (Q-21); API do rateio; levar a estrutura gerencial para outro grupo do menu (D-14) |
| Regras puras | `costApportionment` (já existe; vira regra comum da C-18); `financialCategoryRules` (DRE ou "fora do resultado", rateio padrão de 100%, só analítica recebe vínculo); `costCenterRules` (destinos analíticos, ativos, diferentes da origem, somando 100%) |
| Doc | `categorias-financeiras.md` e `rateio-unico.md` (novos); `centro-de-custo.md` (atualizar) |

### F3 — Plano de contas do contratante e catálogo da plataforma

- [x] **Front:** onda F3 (03/12/2026; detalhe em [plano-de-contas.md](plano-de-contas.md) e
  [catalogo-plano-de-contas.md](catalogo-plano-de-contas.md)). Entregue: **Plano de Contas** — lista com "Padrão
  Cerne" e "Personalizada", filtro de origem, categorias ligadas; detalhe em leitura com Dados ("No catálogo: …"),
  Categorias ligadas, Onde é usada e Histórico (com as atualizações do catálogo); edição com o aviso de que a conta do
  catálogo deixa de receber as atualizações (`ChangeSaveDialog` ganhou `warning`); "Voltar ao padrão" com a diferença;
  conta nova debaixo do grupo com código e classe do sistema; conta em uso só desativa; importação com modelo, prévia e
  confirmação reforçada quando exclui (C-05 ganhou a ação, PF3-7); aviso da conta nova do catálogo que não coube, com
  "Criar à mão" e "Dispensar" (`BlockNotice` ganhou a segunda ação); modo leitura com o Contador. **Catálogo do plano
  de contas** — item novo em Configurações só para o gestor da plataforma (`Gestor_Plataf`): contas com o rascunho
  destacado e a situação nas empresas, conta nova, edição e retirada no rascunho, prévia do alcance por empresa,
  publicar com nota, descartar e histórico de publicações. As categorias da F2 passam a ler as contas do plano inteiro
  (fonte única). Aceites atendidos: ESP-32 aceites 1 a 6, 8, 9 e 10 (o 7 é da F7); critérios de UX da T-30 e da T-31;
  regra 17 (lugar no menu) parcial: o plano fica em Fiscais e o catálogo em Configurações até a D-14. Fora: campo
  "tipo" da conta (PF3-2) e ligação categoria × conta no catálogo (PF3-6). Flag desligada: conferida pelo código.
  Premissas novas PF3-1 a PF3-16 em [plano-de-contas.md](plano-de-contas.md).

| | |
|---|---|
| Itens | UT-32/ESP-32 (T-30, T-31); decididas D-20, Q-23 a Q-26; Doc. 3 (esboço 0.2; V1 a V13 em aberto) |
| Telas | **Plano de Contas** (`/cadastros-base/plano-de-contas`, Cadastros Base › Fiscais, onde está até a D-14): árvore com "Padrão Cerne" e "Personalizada", categorias ligadas, onde é usada, "Voltar ao padrão", importar com prévia, histórico (com o que veio do catálogo), aviso da conta nova do catálogo que não coube. **Catálogo do plano de contas** (`/configuracoes/catalogo-plano-de-contas`, item novo no módulo Configurações, onde hoje ficam os itens da plataforma; só para o papel da plataforma): rascunho, prévia do alcance, publicar, descartar, histórico de publicações |
| Entra | Código e classe pelo sistema; conta em uso só desativa; confirmação antes de alterar conta do catálogo (deixa de receber atualizações); confirmação reforçada na importação que exclui contas; modo leitura |
| Mock | `chartOfAccountsDemo.ts`: catálogo (esboço 0.2, 341 linhas); cópia do contratante de demonstração com 2 contas personalizadas, 1 excluída e 1 código ocupado; um contratante novo com a cópia intacta; 4 contratantes fictícios para o alcance; rascunho com 3 alterações; 1 publicação anterior; planilha de importação de exemplo |
| Aceite | ESP-32 aceites 1 a 6, 8, 9 e 10 (7 na F7, no título); critérios de UX da T-30 e da T-31 |
| Fica de fora | Publicação real nos contratantes; carga por arquivo; lançamento contábil; conteúdo validado (V1 a V13, plano do ERP) |
| Regras puras | `chartOfAccountsSync` (alcance por conta: igual, personalizada, excluída, código ocupado; voltar ao padrão; código único de cinco níveis); `accountImportPreview` (lista do que será excluído) |
| Doc | `plano-de-contas.md` (atualizar); `catalogo-plano-de-contas.md` (novo) |

### F4 — Produtos (etapa fiscal) e Emissores

- [x] **Front:** onda F4 (03/12/2026; detalhe em [produtos.md](produtos.md) e [emissores.md](emissores.md)).
  Entregue: **Produtos** — etapa Fiscal nova com "Este produto sai com nota fiscal?", tipo de produto, NCM, CEST,
  origem, unidade tributável, benefício e código ANP pelo C-02, "Tributação do produto" em "Avançado" (D-02, alt. a),
  reforma recolhida com o selo (Q-07), completude (C-10), Operações em que pode ser usado, aplicar modelo e copiar com
  prévia, Sim → Não com manter ou apagar, apagar com C-05 reforçada; gravação com impacto, vigência e motivo e o
  histórico; lista com a completude e o filtro "Incompletos para nota"; bloco fiscal no detalhe. **Emissores NFe** —
  lista com ambiente, certificado e validade, série padrão e situação; detalhe em leitura com "Editar", "Vai emitir
  nota?", regime, séries, inscrições, fazendas, contador, captura, ICMS desonerado (D-18) e emissor padrão por fazenda
  e pessoa; ativar produção por emissor (Q-12) com C-05 reforçada e bloqueio C-16; voltar para homologação; troca de
  regime com o impacto (C-03); C-09 em homologação; sem escrituração (D-04) nem padrões fiscais (CF-08); "Novo" de
  produção. **Parametrizações do sistema** abre o ICMS desonerado no emissor padrão. Contador e Faturista em leitura.
  Aceites atendidos: ESP-11 aceites 1 a 5; ESP-12 aceites 1 a 3 e 4 parcial (o item do menu fica até a D-14); ESP-02
  aceite 2 (produto); critério geral 9. Fora: certificado real, SEFAZ, unidade fiscal por UF (Q-16), assistente no
  "Novo" (F9) e a etapa Fiscal no modal "Criar produto" do XML (F7). Flag desligada: conferida pelo código. Premissas
  novas PF4-1 a PF4-6 e PF4-18 a PF4-20 em [produtos.md](produtos.md); PF4-7 a PF4-17 em [emissores.md](emissores.md).

| | |
|---|---|
| Itens | UT-11/ESP-11 (T-09; E8; G3, G7); UT-12/ESP-12 (T-04; T-24 absorvida); C-09 e C-10 no kit; premissas D-02, D-04, D-18, CF-08, Q-07, Q-12 |
| Telas | **Produtos** (`/cadastros-base/produtos`, Estrutura), etapa Fiscal: pergunta "Este produto sai com nota fiscal?", tipo de produto fiscal, NCM, CEST, origem, unidade tributável, benefício e código ANP pelo C-02, reforma recolhida, tributação do produto (a que vale quando a Operação não tem regra para a UF), completude (C-10) e filtro "incompletos para nota" na lista, Operações em que pode ser usado, aplicar modelo com prévia, copiar classificação, confirmação reforçada ao apagar a classificação. **Emissores NFe** (`/cadastros-base/emissores`, Cadastros Base › Fiscais): lista com ambiente, certificado e validade, série padrão e situação; detalhe com "Vai emitir nota?", regime, séries, inscrições, fazendas, contador, horário de captura, ICMS desonerado, emissor padrão por usuário ou fazenda, ativar produção (C-05 reforçada; bloqueio C-16 sem certificado válido ou sem nota de teste), troca de regime com C-03; C-09 em homologação. **Parametrizações do sistema** (`cad-ger-par`, Gerais): o item fica e abre o ICMS desonerado no emissor padrão |
| Mock | Emissores fictícios: produtor PF em TO (produção, certificado válido, nota de teste feita) e PJ em GO (homologação, certificado vencendo em 20 dias, sem nota de teste). Produtos com tipo fiscal: um sem NCM, um combustível com ANP, um imobilizado, um serviço |
| Aceite | ESP-11 aceites 1 a 5; ESP-12 aceites 1 a 3 e 4 (parcial: o item do menu fica até a D-14; 5 e 6 na F6); ESP-02 aceite 2 (produto); critério geral 9 |
| Fica de fora | Certificado real (envio e leitura); SEFAZ; unidade fiscal por UF (Q-16); "Novo" emissor abrindo o assistente (F9) |
| Regras puras | `productFiscalCompleteness`; `documentNumberRules` (dígito de CPF e CNPJ; inscrição obrigatória quando emite); `issuerActivation` |
| Doc | `produtos.md` (atualizar); `emissores.md` (novo) |

### F5 — Operações completas, mensagens da nota, exceções e pacote padrão

- [x] **Front:** onda F5 (03/12/2026; detalhe em [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md),
  [mensagens-da-nota.md](mensagens-da-nota.md) e [regras-fiscais.md](regras-fiscais.md)).
  Entregue: **Operações** — lista por intenção (os 9 grupos da T-05) com origem, CFOP, uso em 90 dias, situação e
  completude (C-10), filtros "Incompletas" e "Sem uso", aviso único das parecidas com "Desativar cópias"; "Usar
  modelos" (pacote padrão com prontidão por regime, "Já criada" e "Indisponível"); "Nova operação" pelo seletor por
  intenção (C-11, novo no kit) com nome repetido recusado e parecidas avisadas; detalhe em leitura com "Editar" na
  ordem da T-06, CFOP do cenário, tributação em "Avançado" (padrão por regime e regras por UF, com a origem de cada
  valor e a frase da ordem), exceções que valem, prévia de um item, mensagens ligadas, onde é usada, comparar com o
  modelo e restaurar, cenário não suportado indisponível (C-16), gravação com impacto, vigência e motivo e o
  histórico. **Mensagens da nota** — o item "Informações Complementares" passa a se chamar "Mensagens da nota" no
  mesmo lugar (a rota antiga redireciona); lista, detalhe, variáveis de lista fechada, UF, produto, escopo, vínculos
  nos dois lados, prévia e "Usar modelos". **Regras Fiscais** — mesmo lugar e nome, agora como camada de exceção: escopo,
  itens afetados, vigência, conflito bloqueado e histórico. Contador e Faturista em leitura nas três telas.
  Aceites atendidos: ESP-08 aceites 1 a 10 e 13; ESP-09 aceites 2, 4 e 6; ESP-10 aceites 1 a 3; ESP-13 aceites 1, 3, 4
  e 5; ESP-04 aceites 2 a 4; ESP-02 aceites 2 e 3; ESP-03 aceite 2; H-07, H-12, H-13. Fora: conteúdo fiscal validado
  (D-11, Q-02), permissões próprias (backend), segunda checagem (F10), quatro CFOP por cenário (Q-03), reforma
  tributária na Operação (Q-07), a Operação escolhida na nota (F6) e o efeito de "Exige ordem de compra na entrada"
  (F7). Flag desligada: conferida pelo código. Premissas novas PF5-1 a PF5-19, PF5-40 e PF5-41 em
  [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md); PF5-20 a PF5-29 em
  [mensagens-da-nota.md](mensagens-da-nota.md); PF5-30 a PF5-39 em [regras-fiscais.md](regras-fiscais.md).

| | |
|---|---|
| Itens | UT-08/ESP-08 (T-05, T-06; regras 1 a 14; E1; G2); UT-09/ESP-09 (T-08); UT-10/ESP-10 (T-07; G1); UT-13/ESP-13 (conteúdo de demonstração); C-11 no kit; F-02, F-07 e P6; premissas D-02, D-03, D-16, Q-01, Q-03, Q-04, D-11 |
| Telas | **Operações** (`/cadastros-base/operacoes`, Cadastros Base › Fiscais): lista por intenção (os 9 grupos da T-05), uso em 90 dias, situação, completude, filtros "incompletas" e "sem uso", Operações parecidas (tipo + direção + CFOP) com desativar cópias; detalhe em leitura com "Editar" e as seções na ordem da T-06 (tributação em "Avançado", C-14, com o padrão por regime e a aba "Regras por UF"); frase da ordem da tributação no lugar das chaves de sobreposição; restaurar padrão e comparar com o modelo; cenário não suportado indisponível (C-16); salvar com C-03, C-15 e motivo. **Mensagens da nota** (`/cadastros-base/mensagens-da-nota`, Cadastros Base › Fiscais, no lugar e no item de "Informações Complementares"; a rota antiga redireciona): variáveis de lista fechada, UF, produto, escopo, vínculos nos dois lados, pré-visualização, "Usar modelos". **Regras Fiscais** (`/cadastros-base/regras-fiscais`, mesmo lugar e nome): camada de exceção com escopo, prévia dos itens afetados, vigência e conflito bloqueado |
| Mock | Operações-modelo (os 27 modelos de hoje + venda, remessa, devolução, armazém, parceria e ativo) com grupo de intenção, CFOP do cenário, finalidade, efeitos, tributação por regime e regras para TO e GO; 3 Operações parecidas; uso em 90 dias; uma incompleta; um cenário não suportado; mensagens-modelo sem fundamento legal; uma exceção ativa; "validado por" fictício |
| Aceite | ESP-08 aceites 1 a 10 e 13 (11 na F1, 12 na F7); ESP-09 aceites 2, 4 e 6 (1, 3 e 5 na F6); ESP-10 aceites 1 a 3; ESP-13 aceites 1, 3, 4 e 5 (2 na F9); ESP-04 aceites 2 a 4 (Operação, mensagem, exceção); ESP-02 aceites 2 e 3 (Operação); ESP-03 aceite 2; H-07, H-12, H-13 |
| Fica de fora | Conteúdo fiscal validado (D-11, Q-02); permissões próprias (backend); segunda checagem (F10); quatro CFOP por cenário (Q-03) |
| Regras puras | `taxPrecedence` (Operação para a UF do emissor → produto, com a etiqueta de origem); `cfopScenario` (CFOP pelo destino; coerente com a direção; nunca grava código de entrada em saída); `similarOperations`; `noteMessages` (variáveis válidas, montagem por item, 500 caracteres por item, vigência); `taxExceptionScope` (conflito de escopo, itens afetados) |
| Doc | `operacoes-e-tipos-de-operacao.md` (atualizar); `mensagens-da-nota.md` e `regras-fiscais.md` (novos) |

### F6 — Emissão de NF-e e eventos fiscais

- [x] **Front:** onda F6 (03/12/2026; detalhe em [nfe-emissao.md](nfe-emissao.md), [emissores.md](emissores.md) e
  [kit-fiscal.md](kit-fiscal.md)).
  Entregue: **NFe Emitidas** — lista por situação com duplicar, DANFE e XML; nota que começa por "O que você vai
  fazer?" (C-11), destino e CFOP pela Operação, só produtos permitidos (os demais desabilitados), resumo fiscal de uma
  linha com a origem (C-01) e "Ver detalhes fiscais", valor alterado com permissão e motivo ("Alterado", "Restaurar"),
  troca de Operação sem sobrescrever o que foi alterado, mensagens por item e complemento, financeiro seguindo a
  Operação com parcelas e rateio (C-18), emissor padrão em leitura, pré-validação (C-06, nova no kit) com painel lateral
  para completar o produto (`SidePanel`, novo no kit), rascunho, duplicar, emissão na tela (resumo com totais, impostos
  e ambiente; estados do envio), rejeição explicada com "Ir para o campo" e "Corrigir na origem", SEFAZ fora do ar com
  "Tentar de novo", C-09 em homologação, nota autorizada congelada, histórico da nota. **Eventos** — cancelar (C-05
  reforçada), carta de correção (simples), comprovantes a um clique; inutilizar faixa (cinco campos, número usado
  recusado com a situação) na lista e no emissor. Contador em leitura; Faturista emite e não faz eventos.
  Aceites atendidos: ESP-15 aceites 1 a 9; ESP-17 aceites 1 a 5; ESP-09 aceites 1, 3 e 5; ESP-04 aceite 1; ESP-02
  aceites 1 e 4; ESP-12 aceite 5; ESP-30 aceite 1 (NF-e); H-01, H-02, H-05. Parciais: ESP-12 aceite 6 (o valor do ICMS
  desonerado fica com a API, PF6-3) e ESP-07 aceite 1 (rótulo da nota de produção dos repasses, da visualização e do
  CT-e, PF6-11). Fora: SEFAZ, certificado, DANFE e XML reais; prazos legais; CT-e e MDF-e; nota complementar (Q-14);
  Pedidos, Vendas e Venda de animais seguem na nota de produção. Flag desligada: conferida pelo código e pelo
  `nfe-create-route.test.tsx`. Premissas novas PF6-1 a PF6-12 em [nfe-emissao.md](nfe-emissao.md).

| | |
|---|---|
| Itens | UT-15/ESP-15 (T-10; E5; G4); UT-17/ESP-17 (T-11; E11); C-06 no kit; F-03, F-04 e P2 |
| Telas | **NFe Emitidas** (`/fiscal/nfe-emitidas`, `/novo` e `/:nfeId`, Gestão Fiscal › NF-e; versão do protótipo em `NfeEmitidas/prototype/**`): Operação por intenção (C-11), cenário pelo destino, só produtos permitidos, resumo fiscal de uma linha com C-01 e "Ver detalhes fiscais", mensagens montadas por item, financeiro seguindo a Operação, emissor padrão (sem pedir emissor, inscrição e série de novo), pré-validação (C-06) com painel lateral para completar o produto, rascunho, duplicar, emitir na própria tela com os estados da T-10 ("Ir para o campo", "Corrigir na origem"), alterar valor fiscal com permissão e motivo ("Alterado"), C-09 em homologação. **Eventos** (na nota e em Emissores): cancelar e carta de correção (C-05 reforçada no cancelamento), inutilizar faixa (cinco campos), comprovante a um clique |
| Mock | `nfeDemo.ts`: clientes dentro e fora do estado; rascunhos; uma autorizada; uma rejeitada com motivo em linguagem simples e código; cenários com erros plantados (produto sem NCM, inscrição inválida, CFOP incoerente); transmissão simulada; faixas com números já autorizados; comprovantes; DANFE e XML como arquivos de demonstração gerados no navegador |
| Aceite | ESP-15 aceites 1 a 9; ESP-17 aceites 1 a 5; ESP-09 aceites 1, 3 e 5; ESP-04 aceite 1; ESP-02 aceites 1 e 4; ESP-12 aceites 5 e 6; ESP-07 aceite 1 (varredura completa); ESP-30 aceite 1 (NF-e); H-01, H-02, H-05 |
| Fica de fora | SEFAZ e certificado reais; XML e DANFE reais; prazos legais dos eventos; CT-e e MDF-e; Pedidos, Vendas e Venda de animais seguem abrindo a nota como hoje; nota complementar (Q-14) |
| Regras puras | `nfePreValidation`; `nfeFinancialEffect`; `voidNumberingRange` (faixa coerente com a série; número autorizado recusa); `fiscalValueOverride` (permissão e motivo) |
| Doc | `nfe-emissao.md` (novo) |

### F7 — Compra até o pagamento: documentos recebidos, nota de entrada e custo no consumo

- [x] **Front:** onda F7 (03/12/2026, em duas entregas: F7a documentos recebidos e nota de entrada; F7b título,
  requisição e fechamento sem nota). Entregue: **DFe Recebidas** e **nota de entrada por conferência** (F7a, ver o
  registro abaixo); **Contas a Pagar** com a flag — lista por título (Em aberto, Pagos, Todos; busca; origem ligada) e
  título em leitura (parcelas, parte de estoque à parte, C-18 em leitura com a conta da categoria, histórico); o título
  nasce da nota confirmada (ou da alçada aprovada) e da Ordem, um só por documento, com a mesma recusa na tela e no
  simulador; "Ver título a pagar" na nota lançada. **Ordem de compra:** "Gerar financeiro" na ordem recebida sem nota
  (fornecedor, valor, parcelas e C-18 herdados e revisáveis; "Ver título"; títulos na aba Pagamento); Operação por linha
  na Ordem gerada pela Cotação (mesma classe, total igual); botões pelas permissões. **Requisição / Saída:** centro de
  custo verificado antes de gravar (C-16 com "Ir para o campo"), "Entra no custo nesta saída" com dica, a mesma recusa
  no simulador. Contador em leitura em todas; a Faturista vincula a nota e não gera financeiro nem cria saída.
  Aceites atendidos: ESP-18 aceites 2 a 5; ESP-19 aceites 1 a 8; ESP-34 aceites 3 e 6; ESP-25 aceites 3 e 4 (1, 2 e 5
  conferidos: já atendidos pelas ondas de Suprimentos de 01 e 02/12); ESP-23 aceites 4 e 7 (1 a 3 e 5 conferidos: já
  atendidos); ESP-30 aceites 1 (nota, "Gerar financeiro" e título) e 2; ESP-08 aceite 12; ESP-32 aceite 7. Parciais:
  ESP-18 aceite 1 (menu, D-14); ESP-30 aceite 3 (a frase comum na nota e no "Gerar financeiro"; os formulários
  financeiros de produção ainda têm a sua); H-08 (o tempo de tarefa não foi medido). Fora: ESP-34 aceites 1, 2, 4 e 5
  (DRE e Custo de Produção; relatórios não são tocados); ESP-23 aceite 6 (PDF autenticado); captura, manifestação e
  leitura do XML reais; apontamento. Flag desligada: conferida só pelo código. Premissas novas PF7-24, PF7-25, PF7-28 e
  PF7-30 em [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md), PF7-26, PF7-27 e PF7-29 em
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) e PF7-31 em
  [custo-no-consumo.md](custo-no-consumo.md) (doc novo).

| | |
|---|---|
| Itens | UT-18/ESP-18 (T-12; G8); UT-19/ESP-19 (T-13; E7; C-12 no kit); UT-34/ESP-34 (a parte de tela); UT-25/ESP-25 (fechamento sem redigitação; G6); UT-23/ESP-23 (o que falta); F-05, F-08, F-13; P3, P4, P9; decididas D-25, D-26; premissas Q-06, Q-27, PR-1 a PR-10 |
| Telas | **DFe Recebidas** (`/fiscal/dfes`; itens atuais em Gestão Fiscal › NF-e e Administrativo › Estoque): lista única de NF-e e NFS-e (~~CT-e~~: fora desde 04/12/2026, ver `documentos-recebidos.md`), situação da manifestação e do lançamento, ordem sugerida, manifestar (também em lote), lançar, lançar retorno e animal (mantidos), ignorar com motivo, filtros salvos, envio de XML; **NFSe Recebidas** (Cadastros Base › Fiscais): o item fica e abre a mesma lista em NFS-e. **Doc. Fiscal / Entrada** (`/administrativo/doc-fiscal/novo?documento=…`, Administrativo › Estoque): cabeçalho do documento em leitura, ordem casada por linha (C-12 + C-17), ordem exigida quando a Operação pede (C-16 com atalho), divergência com decisão obrigatória (preço pela alçada), memória do produto por fornecedor, produto a partir do XML (`CreateProductFromXmlModal`), destino pelo tipo do produto sem "gera estoque?", armazém só no item de estoque e a indicação, por item, de quando entra no custo, Operação de entrada sugerida, impostos em leitura, parcelas e C-18 herdadas e revisáveis, rascunho. **Ordem de compra:** "Vincular nota" abre a nota de entrada com a ordem escolhida (um só motor de conferência); Operação por linha também nas Ordens geradas pela Cotação; "Gerar financeiro" do serviço sem nota com dados herdados. **Contas a Pagar** (`/financeiro/pagar`): a lista mostra os títulos nascidos da nota e do "Gerar financeiro", com C-18 em leitura e a conta da categoria, sem segundo título. **Requisição / Saída** (`/administrativo/requisicao/novo`): centro de custo obrigatório (C-16) |
| Mock | `receivedDocumentsDemo.ts`: notas de fornecedores que casam com as Ordens de demonstração (0031 diesel e óleo, adubo da Campo Forte, 0024 serviço), uma com preço divergente, uma acima do saldo, uma sem ordem numa Operação que exige ordem, uma já lançada, um frete sem ordem (NFS-e desde 04/12/2026; era CT-e) e uma NFS-e de serviço tomado; segunda nota do mesmo item e fornecedor; títulos a pagar e requisições de demonstração |
| Aceite | ESP-18 aceites 1 (parcial: os itens do menu ficam até a D-14, todos abrindo a mesma lista) e 2 a 5; ESP-19 aceites 1 a 8; ESP-34 aceites 3 e 6; ESP-25 aceites 3 e 4 (1, 2 e 5: conferir); ESP-23 aceites 4 e 7 (1 a 3 e 5: conferir); ESP-30 aceites 1 (nota de entrada e "Gerar financeiro") e 2; ESP-08 aceite 12; ESP-32 aceite 7; H-08 |
| Fica de fora | Captura e manifestação reais; leitura real do XML (itens vêm do documento de demonstração, PR-10); PDF autenticado da ordem; DRE e Custo de Produção (ESP-34 aceites 1, 2 e 4); apontamento (frente da DEC-003); saldo de estoque no relatório |
| Regras puras | `purchaseOrderReceiving` (já existe; vira o motor da C-12); `invoiceItemDestination` (destino pelo tipo do produto; custo agora ou na saída); `supplierProductMemory`; `payableFromPurchase` (parcelas e rateio herdados; um título só); `requisitionCostCenter` |
| Doc | `documentos-recebidos.md`, `nota-de-entrada-por-conferencia.md` e `custo-no-consumo.md` (novos); `ordem-de-compra-unica-e-tipos-de-servico.md` (atualizar) |

### F8 — Saldos: devolução e entrega futura

- [x] **Front:** onda F8 (03/12/2026; detalhe em [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md),
  [entrega-futura.md](entrega-futura.md), [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md),
  [nfe-emissao.md](nfe-emissao.md), [documentos-recebidos.md](documentos-recebidos.md) e [kit-fiscal.md](kit-fiscal.md)).
  Entregue: **Devolução a partir do documento** — "Devolver" na nota de entrada lançada, no documento recebido lançado
  e na NF-e autorizada, só com saldo e Operação que desfaz a origem (não na cancelada) e só para quem emite NF-e; rotas
  da compra e da venda, sem item de menu; C-17 com comprado (ou vendido), já devolvido, saldo e a coluna "Devolver"
  (aditiva no kit), com o erro no campo e o C-16 acima do saldo; só as Operações que desfazem a origem; impostos
  proporcionais em leitura com "Do documento" (C-01), o IPI no total; troca de parceiro com permissão e motivo; motivo
  da devolução obrigatório; emissão pelo diálogo da F6 (pré-validação, estados do envio, C-09 em homologação) com a
  nota de origem no resumo; cancelamento (C-05 reforçada) que devolve o saldo; a devolução na lista de NF-e.
  **Entrega futura** — item "Entrega futura" em Administrativo › Estoque, depois de "DFe Recebidas" (só com a flag);
  visões Abertas, Concluídas, Encerradas e Todas; filtros por fornecedor, produto e safra; saldo por fornecedor; por nota, a
  C-17 e as remessas; encerrar com motivo (C-05); remessa sem entrega futura em destaque, com "Vincular". **Nota de
  entrada (F7)** — sem linha de ordem, o CFOP sugere a Operação (entrega futura ou simples remessa); a entrega futura
  gera o título e não mexe no estoque; a remessa vinculada (proposta a mais antiga do mesmo fornecedor e produto) entra
  no estoque sem título; acima do saldo ou sem entrega futura, bloqueada (C-16), com a mesma frase no simulador; o saldo
  nunca fica negativo e o saldo zero conclui. Contador só lê em todas; a Faturista devolve e emite, sem trocar o
  parceiro nem cancelar a devolução (como os eventos, PF6-1).
  Aceites atendidos: ESP-16 aceites 1 a 7; ESP-20 aceites 1 a 6; ESP-03 aceite 4; ESP-01 aceite 3 (completo: a
  devolução acima do saldo e a remessa sem entrega futura nesta onda, o produto não permitido desde a F1); H-09 e H-14
  (pela regra: a tela e o simulador recusam a devolução acima do saldo e a remessa sem vínculo). Parciais: ESP-16 regra
  4 (troca de produto não oferecida; só a de parceiro); ESP-20 regras 6 (o encerramento fica na entrega futura, com
  quem, quando e o motivo, e não no histórico da nota), 7 (cancelar a remessa: a nota lançada ainda não tem
  cancelamento) e 10 (o vínculo parte do CFOP, e não da marca "remessa" da DF-e); o lugar do item no menu (D-14). Fora:
  nota complementar (Q-14); crédito com o fornecedor e abatimento do título da venda (PF8-11); DANFE e XML da
  devolução; SEFAZ fora do ar e rejeição na devolução (PF8-14); SEFAZ real; entrega futura na venda; barter (D-17);
  estoque de terceiro (Fu2). Flag desligada: conferida só pelo código. Premissas novas PF8-1 a PF8-4, PF8-8, PF8-11,
  PF8-12 e PF8-14 em [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md) e PF8-5 a PF8-7, PF8-9,
  PF8-10 e PF8-13 em [entrega-futura.md](entrega-futura.md) (docs novos).

| | |
|---|---|
| Itens | UT-16/ESP-16 (T-14; E2; C-17 no kit), só a devolução; UT-20/ESP-20 (T-27; E3); F-06, F-12; P5, P8; premissa Q-06 |
| Telas | **Devolução a partir do documento** (`/administrativo/doc-fiscal/:invoiceId/devolver` e `/fiscal/nfe-emitidas/:nfeId/devolver`; sem item de menu, pela ação "Devolver" na nota de entrada, no documento recebido e na NF-e emitida): comprado, já devolvido e saldo por item (C-17), só Operações que desfazem a origem, impostos proporcionais em leitura, troca de parceiro com permissão e motivo, cancelar devolve o saldo, emissão pela tela da F6. **Saldo de entrega futura** (`/administrativo/entrega-futura`, item novo em Administrativo › Estoque, depois de "DFe Recebidas"): por fornecedor e por nota, comprado, recebido e saldo, remessas, encerrar com motivo, filtros (fornecedor, produto, safra), remessa sem entrega futura em destaque. **Nota de entrada (F7):** entrega futura (título sem estoque) e simples remessa vinculada (estoque sem título) |
| Mock | Compra de 50 unidades para a devolução de 10; uma nota cancelada; entrega futura de 100 sacos de um fornecedor com remessa de 40; uma remessa sem entrega futura; segundo fornecedor com saldo aberto |
| Aceite | ESP-16 aceites 1 a 7; ESP-20 aceites 1 a 6; ESP-03 aceite 4; ESP-01 aceite 3; H-09, H-14 |
| Fica de fora | Crédito com o fornecedor no financeiro; nota complementar (Q-14); entrega futura na venda; barter (D-17); estoque de terceiro (Fu2); SEFAZ |
| Regras puras | `returnBalance` (saldo; impostos proporcionais); `futureDeliveryBalance` (saldo nunca negativo; conclusão; encerramento com motivo) |
| Doc | `devolucao-a-partir-do-documento.md` e `entrega-futura.md` (novos) |

### F9 — Implantação fiscal: assistente e checklist

- [x] **Front:** onda F9 (03/12/2026; detalhe em [implantacao-fiscal.md](implantacao-fiscal.md), [emissores.md](emissores.md),
  [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md), [mensagens-da-nota.md](mensagens-da-nota.md),
  [nfe-emissao.md](nfe-emissao.md), [kit-fiscal.md](kit-fiscal.md) e [onboarding-tour.md](onboarding-tour.md)).
  Entregue: **Assistente de implantação fiscal** — sem item de menu, pelo "Novo" e pelo estado vazio de Emissores NFe,
  pelo checklist e pelo fluxo "Implantação fiscal" dos Primeiros passos; os sete passos da F-01 com `StepIndicator`
  (etapas feitas e rótulo abaixo, aditivos no kit), `StepHeader` e `StepFooter`; progresso guardado por emissor, com
  quem começou e quem mexeu por último, retomado pelo aviso "Continuar" e pelo seletor de emissor; mais de um emissor;
  "Não vou emitir nota agora" encerra no passo 1; certificado verificado (simulado), com o vencido recusado e a
  correção; atividades da fazenda → Operações e mensagens sugeridas do pacote, com marcar e desmarcar, "Já criada",
  "Indisponível" e a prontidão no regime, sem código fiscal sem descrição; atividade que o Cerne não emite só avisa;
  contador existente, convidado (e-mail `.test`) ou depois; nota de teste em homologação sem sair do assistente,
  rejeitada pela inscrição do emissor com o motivo em linguagem simples e "Corrigir no passo 1", depois autorizada;
  ativação da produção pela ação da F4 (C-05 reforçada, por emissor, Q-12). **Checklist da configuração** — 12 itens
  em 6 áreas, com situação, obrigatório ou recomendado, consequência e "Resolver" para a tela certa; "não se aplica"
  com motivo, só do administrador e recusado nos obrigatórios com a mesma frase na tela e no simulador; 100% só com a
  implantação completa ou "não vou emitir"; estados "Configuração completa" e erro com "Tentar novamente". Contador e
  Faturista em leitura. Simulador do contratante novo (Fazenda Nova Esperança, login `implantacao@cerne-demo.test`),
  com emissores, Operações, mensagens e notas separados por contratante; CPF e inscrição inventados.
  Aceites atendidos: ESP-14 aceites 1 a 6; ESP-13 aceite 2; T-02 (etapas com progresso, validações, estados de erro
  e de exceção, progresso salvo ao sair, nenhum código sem descrição, a pessoa sabe em que etapa está e quanto falta);
  T-03 (áreas, situação, consequência, "Resolver", "não se aplica" com motivo, reabrir o assistente, estados vazio e
  erro). Parciais: H-03 e o critério de 15 minutos da T-02 (pedem teste com administradores novos; não medidos); o
  critério da T-03 "diz sem ajuda o que falta" (idem); ESP-14 regra 1 (não abre no primeiro acesso ao Fiscal nem por
  Configurações › Implantação: D-14, PF9-4) e regra 11 (sem Central de configurações e sem o cartão no Início: D-14,
  PF9-5); convite ao contador sem e-mail nem acesso reais (PF9-16). Fora: certificado, homologação e SEFAZ reais;
  chave geral de homologação (Q-12); implantação dos outros módulos; conversão de dados; o cartão "Configuração fiscal
  incompleta" no Início (`src/pages/Home` não foi tocado; pendência do dono). Flag desligada: conferida pelo código.
  Premissas novas PF9-1 a PF9-16 em [implantacao-fiscal.md](implantacao-fiscal.md) (doc novo).

| | |
|---|---|
| Itens | UT-14/ESP-14 (T-02, T-03; E4); UT-13/ESP-13 (aceite 2); F-01; P1; premissas D-11, Q-12 |
| Telas | **Assistente de implantação fiscal** (`/cadastros-base/emissores/implantacao`; sem item de menu: entra por "Novo" e pelo estado vazio de Emissores e por um fluxo novo no painel Primeiros passos, `TourHelper`): os sete passos da F-01 com `StepIndicator`, `StepHeader` e `StepFooter`, progresso salvo, mais de um emissor, "Não vou emitir nota agora", certificado com verificação simulada, atividades da fazenda → Operações sugeridas (marcar e desmarcar), convite ao contador, nota de teste, ativar produção (C-05 reforçada). **Checklist de configuração** (`/cadastros-base/emissores/checklist`; atalho em Emissores, no último passo e em Primeiros passos): itens por área, situação e consequência, "Resolver", "não se aplica" com motivo (recusado nos obrigatórios). Cartão "Configuração fiscal incompleta" no Início (`pages/Home`) só se o dono confirmar que o Início não conta como Dashboards |
| Mock | Contratante novo sem emissor; certificados de exemplo (válido e vencido); mapa atividades → Operações-modelo; nota de teste simulada (autorizada ou rejeitada) |
| Aceite | ESP-14 aceites 1 a 6; ESP-13 aceite 2; critérios de UX da T-02 e da T-03; H-03 |
| Fica de fora | Certificado e homologação reais; chave geral de homologação (Q-12); implantação dos outros módulos; conversão de dados |
| Regras puras | `fiscalSetupChecklist`; `activityToOperations`; `documentNumberRules` (da F4) |
| Doc | `implantacao-fiscal.md` (novo) |

### F10 — Governança: histórico, perfis, parametrizações de compra e avisos

- [x] **Front:** onda F10 (03/12/2026; detalhe em [historico-de-alteracoes.md](historico-de-alteracoes.md),
  [perfis-de-acesso.md](perfis-de-acesso.md), [avisos.md](avisos.md), [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md)
  e [kit-fiscal.md](kit-fiscal.md)). Entregue: **Histórico de alterações** (`/administrativo/historico-de-alteracoes`,
  item novo em Administrativo › Sistema, só com a flag) — visão geral filtrável por área, registro, pessoa e período,
  antes e depois, comparar com outra versão, restaurar (grava versão nova, com motivo e vigência), exportar em CSV;
  "Exigir segunda checagem" desligada por padrão, com a fila "Aguardando aprovação" no topo, e o autor recusado ao
  aprovar a própria mudança com a mesma frase na tela e no simulador. **Perfil de Usuário** (os caminhos de sempre,
  só com a flag) — os 9 modelos da T-19 como Padrão Cerne (cópia para alterar), tarefas por área com o nível, resumo
  "Pode / Não pode", comparar perfis com "Só as diferenças", modo avançado com o `PermissionTreeSelector`, quem
  concede não dá o que não tem, o último administrador ativo protegido, cada gravação no histórico, leitura para quem
  só consulta. **Parametrizações de compra** — simulador de aprovação no Fluxo de compra (`SummaryPanel`; a ciência
  não conta como aprovação), vigência (C-15), aviso da alteração agendada e histórico (C-04) em Faixas e Alçadas,
  modelos por porte no estado vazio das Alçadas, modo leitura; a tela das Alçadas continua a tabela com os campos
  acima. **SLA** — `/administrativo/sla` redireciona ao Fluxo de compra (o item já saía do menu desde a Onda 1).
  **Sino** — seis avisos com registro e destino, só para quem pode agir, com a linha "o que fazer", e o resolvido some
  sozinho. Kit: `ChangeSaveDialog` sem vigência e com a dica e a linha final trocáveis; `ImpactPanel.footnote`;
  `EffectiveDateField.hint`.
  Aceites atendidos: ESP-04 aceites 5 e 6 (4 agora também nas alçadas); ESP-05 aceites 1 a 5; ESP-24 aceites 2 e 5;
  ESP-26 aceites 1 e 3 (Relatório SLA e painel de Suprimentos abrem, sem toque); ESP-27 aceites 1 a 4; critério geral
  5 nas telas da onda. Parciais: ESP-26 aceite 2 (a etiqueta "Atrasada" e a ação "Relatório SLA" continuam na lista de
  Solicitações; pendência 7 de [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md)); H-07 (o resumo do
  perfil está na tela; a medida com usuários não foi feita); D-08 só na Operação no protótipo (PF10-2). Fora:
  **fatia de nome de exibição e glossário cortada** (ESP-29, T-20, F-09, C-13; H-06), porque a D-01 segue aberta
  (pendência 7); auditoria real da API; edição concorrente; canais de aviso novos; catálogo técnico de permissões;
  permissões reais por tarefa (PF10-6); cancelar uma alteração agendada. Flag desligada: conferida pelo código.
  Premissas novas PF10-1 a PF10-3 em [historico-de-alteracoes.md](historico-de-alteracoes.md), PF10-6 a PF10-8 e
  PF10-10 em [perfis-de-acesso.md](perfis-de-acesso.md), PF10-9 e PF10-11 em [avisos.md](avisos.md) e PF10-4, PF10-5
  e PF10-12 em [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md).

| | |
|---|---|
| Itens | UT-04/ESP-04 (T-21: visão geral, restaurar, D-08); UT-05/ESP-05 (T-19); UT-24/ESP-24 (o que falta: simulador, modelos por porte, histórico e vigência); UT-26/ESP-26 (conferir); UT-27/ESP-27; UT-29/ESP-29 (T-20, opcional); C-13 no kit; F-07, F-09, F-11; P6 |
| Telas | **Histórico de alterações** (`/administrativo/historico-de-alteracoes`, item novo em Administrativo › Sistema): visão geral filtrável (área, registro, pessoa, período), comparar versões, restaurar (nova versão), exportar; opção "Exigir segunda checagem" e a fila "Aguardando aprovação" no topo desta tela (lugar provisório até a D-14). **Perfil de Usuário** (`/cadastros-base/perfil`, Cadastros Base › Pessoas): criar a partir de modelo (os 9 da T-19), tarefas por área com níveis, resumo em linguagem simples, comparar, modo avançado (`PermissionTreeSelector`), último administrador protegido. **Parametrizações** (Administrativo › Compras › Parametrizações): simulador (`SummaryPanel`), modelos por porte no estado vazio, histórico (C-04) e vigência (C-15) de faixas e alçadas. **Parâmetros SLA:** com a flag, `/administrativo/sla` deixa de abrir a tela. **Sino** (`NotificationPanel`): nota rejeitada, aprovação pendente (só os aprovadores da faixa), certificado vencendo, segunda checagem pendente, remessa sem entrega futura, falha de captura. **Glossário e nomes de exibição** (`/cadastros-base/glossario`, item novo em Cadastros Base › Gerais), só se a D-01 (a) for mantida |
| Mock | Modelos de perfil e mapa tarefa → permissões de demonstração; avisos gerados pelos dados das ondas F4 a F8; histórico com alterações de várias pessoas e datas |
| Aceite | ESP-04 aceites 5 e 6 (1 a 4 em todas as telas do protótipo); ESP-05 aceites 1 a 5; ESP-24 aceites 2 e 5 (os demais: conferir); ESP-26 aceites 1 e 2 (3: conferir sem tocar Relatórios e Dashboards); ESP-27 aceites 1 a 4; ESP-29 aceites 1 a 4 (se entrar); critério geral 5 em todas as telas; H-06, H-07 |
| Fica de fora | Auditoria real da API; edição concorrente; canais de aviso novos; catálogo técnico de permissões (plataforma); permissões reais por tarefa |
| Regras puras | `changeLogRules` (restaurar cria versão; autor não aprova a própria mudança); `profileTasks` (tarefa → permissões; resumo gerado); `approvalSimulator` (mesma regra da aprovação do protótipo); `notificationRouting` |
| Doc | `historico-de-alteracoes.md`, `perfis-de-acesso.md` e `avisos.md` (novos); `parametrizacoes-de-compra.md` (atualizar) |

### Pendências de decisão

1. **Produto:** aprovar esta fila, a ordem das ondas e a flag nova `FISCAL_PROTOTYPE`.
2. **Produto (D-14, pergunta aberta na CONT-005):** lugar no menu das parametrizações de compra, de Aprovadores, das
   Operações e dos Tipos de operação, e a separação da Administração da plataforma. Destrava a UT-06/ESP-06 e completa
   os aceites de menu das ESP-12, ESP-18 e ESP-32.
3. **Especialista fiscal (D-02, Q-01, Q-03, D-16, Q-04):** confirmar a ordem da tributação e os campos de CFOP antes
   da F5; se mudar, a regra `taxPrecedence` e as etiquetas de origem mudam nas F4 a F6. ~~Desde 04/12/2026 (presunção
   6): dizer também onde a exceção fiscal entra na ordem do ERP; até lá, as exceções não mudam a nota.~~ Substituída
   em 07/12/2026: ~~o dono decidiu que a exceção vence a regra da Operação por UF, que vence o produto e o grupo.~~
   Substituída em 29/12/2026: as Exceções fiscais saíram, como no front oficial ([regras-fiscais.md](regras-fiscais.md)).
4. ~~**Produto (D-03):** confirmar a camada de exceção (alternativa A) para as Regras Fiscais antes da F5.~~ Decidida
   em 07/12/2026 (~~alternativa A, com o nome "Exceções fiscais"~~); substituída em 29/12/2026: voltam as "Regras fiscais".
5. **Produto (D-13):** entrada de estoque única; enquanto aberta, a UT-21/ESP-21 fica fora da fila.
6. **Produto:** confirmar os lugares dos itens novos (Histórico em Administrativo › Sistema; Saldo de entrega futura em
   Administrativo › Estoque; Catálogo do plano de contas no módulo Configurações; Glossário em Cadastros Base › Gerais)
   ~~e se o Início pode ganhar o cartão da F9 (premissa PF9-5)~~ (decidido e feito em 07/12/2026;
   [implantacao-fiscal.md](implantacao-fiscal.md)).
7. **Produto (D-01):** manter ou cortar a fatia de nome de exibição da F10. Em 03/12/2026 a fatia ficou de fora da
   onda F10 (ESP-29, T-20, F-09, C-13), porque a decisão segue aberta; se o dono mantiver a alternativa (a), ela entra
   numa onda própria, com o Glossário em Cadastros Base › Gerais (pendência 6).
8. **Especialista e financeiro (Q-06, Q-27):** Operação de entrada sugerida e casamento da bonificação, antes da F7.
9. **Especialista fiscal — registradas em 07/12/2026 pela análise do protótipo; NÃO viram regra sem ele e ficaram
   como estavam:** ICMS por destino (regra por UF com dois blocos, dentro × fora do estado, e os campos de diferimento
   e de redução de base); produtor pessoa física × jurídica no emissor (PIS/COFINS, Funrural, reforma); Funrural e
   Senar na NF-e de venda e na Operação; reforma tributária (IBS e CBS na Operação, selo "Ainda não obrigatório",
   Q-07, PF5-14); pacote de Operações (5915 e 5910, energia com CFOP próprio, fim específico de exportação, grão em
   armazém geral, nota complementar Q-14, GTA na Q-34, nota de entrada própria na compra de pessoa física); limite e
   destino das mensagens da nota (PF5-22, PF5-27); inscrição estadual por UF (PF4-7); prazos de manifestação e
   cancelamento (PF7-21); destinatário contribuinte × não contribuinte (Q-03).
10. **Dono — itens da análise só registrados em 07/12/2026, sem implementar:** Central de configurações (item 2, D-14);
    consumo da própria produção sem NF-e e barter na fase 2 (item 7, D-17, Q-13); tipos 11 e 25 só com a atividade
    "revende" (item 13, PT-8); "Natureza de Operação" nos repasses, numa UT só de vocabulário junto com o porte (item
    17, PF6-11, PF6-8); D-08 opcional, D-01 cortada nesta fase e Q-29 antes do porte (item 20).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | `809bac8` | Fila de produção do protótipo fiscal (ondas F1 a F10) a partir dos documentos fiscais 1.6, da convergência com Suprimentos e do estado do protótipo na branch `fiscal` |
| 02/12/2026 | (commit da onda F1 fiscal) | Onda F1 feita (caixa marcada, com o que entrou, os aceites atendidos e o que fica para as próximas ondas); logins de demonstração por perfil em "Como validar"; premissas novas PF1-1 a PF1-10 em [kit-fiscal.md](kit-fiscal.md) |
| 02/12/2026 | (commit da onda F2 fiscal) | Onda F2 feita (F2a e F2b na mesma entrega): caixa marcada com o que entrou, os aceites atendidos e os parciais; premissas novas PF2-1 a PF2-16 em [categorias-financeiras.md](categorias-financeiras.md) |
| 03/12/2026 | (commit da onda F3 fiscal) | Onda F3 feita: caixa marcada com o que entrou, os aceites atendidos, o parcial do menu (D-14) e o que ficou de fora; premissas novas PF3-1 a PF3-16 em [plano-de-contas.md](plano-de-contas.md); doc novo [catalogo-plano-de-contas.md](catalogo-plano-de-contas.md) |
| 03/12/2026 | (commit da onda F4 fiscal) | Onda F4 feita: caixa marcada com o que entrou, os aceites atendidos, o parcial do menu (D-14) e o que ficou de fora; premissas novas PF4-1 a PF4-6 e PF4-18 a PF4-20 em [produtos.md](produtos.md) e PF4-7 a PF4-17 em [emissores.md](emissores.md) (doc novo) |
| 03/12/2026 | (commit da onda F5 fiscal) | Onda F5 feita: caixa marcada com o que entrou, os aceites atendidos e o que ficou de fora; premissas novas PF5-1 a PF5-19, PF5-40 e PF5-41 em [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md), PF5-20 a PF5-29 em [mensagens-da-nota.md](mensagens-da-nota.md) (doc novo) e PF5-30 a PF5-39 em [regras-fiscais.md](regras-fiscais.md) (doc novo) |
| 03/12/2026 | (commit da onda F6 fiscal) | Onda F6 feita: caixa marcada com o que entrou, os aceites atendidos, os parciais (ESP-12 aceite 6, ESP-07 aceite 1) e o que ficou de fora; premissas novas PF6-1 a PF6-12 em [nfe-emissao.md](nfe-emissao.md) (doc novo) |
| 03/12/2026 | (commit da onda F7a fiscal) | F7a concluída (a caixa da F7 só é marcada com a F7b): DFe Recebidas e nota de entrada por conferência, "Vincular nota" da Ordem pelo mesmo motor, C-12 e C-17 no kit. Aceites: ESP-18 1 (parcial, D-14) e 2 a 5; ESP-19 1 a 5, 7 e 8 (6 na F7b, no título); ESP-34 6 (3 na F7b); ESP-23 4; ESP-30 1 e 2 na parte da nota; ESP-08 12. Fica para a F7b: Contas a Pagar com o título da nota, "Gerar financeiro" do serviço sem nota, Requisição / Saída com centro de custo, ESP-25, ESP-32 aceite 7. Premissas novas PF7-1 a PF7-17 em [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md) e PF7-18 a PF7-23 em [documentos-recebidos.md](documentos-recebidos.md) (docs novos) |
| 03/12/2026 | (commit da onda F7b fiscal) | Onda F7 feita (caixa marcada com o resumo da F7a e da F7b): Contas a Pagar por título com o título nascido da nota e do "Gerar financeiro" (um só por documento), "Gerar financeiro" na Ordem recebida sem nota, Operação por linha na Ordem da Cotação, permissões da Ordem, Requisição / Saída com centro de custo obrigatório. Aceites atendidos, parciais (ESP-18 1, ESP-30 3, H-08) e fora (ESP-34 1, 2, 4 e 5; ESP-23 6). Premissas novas PF7-24 a PF7-31; doc novo [custo-no-consumo.md](custo-no-consumo.md) |
| 03/12/2026 | (commit da onda F8 fiscal) | Onda F8 feita: caixa marcada com o que entrou (devolução a partir da nota de entrada, do documento recebido e da NF-e; saldo de entrega futura; entrega futura e remessa na nota de entrada; coluna de entrada da C-17), os aceites atendidos (ESP-16 1 a 7, ESP-20 1 a 6, ESP-03 4, ESP-01 3, H-09, H-14), os parciais (ESP-16 regra 4; ESP-20 regras 6, 7 e 10; D-14) e o que ficou de fora; premissas novas PF8-1 a PF8-14 em [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md) e [entrega-futura.md](entrega-futura.md) (docs novos) |
| 03/12/2026 | (commit da onda F9 fiscal) | Onda F9 feita: caixa marcada com o que entrou (assistente de implantação fiscal com os sete passos, progresso por emissor, "não vou emitir", certificado vencido recusado, Operações sugeridas pelas atividades, contador, nota de teste rejeitada e autorizada, ativação da produção; checklist da configuração com "Resolver" e "não se aplica"; entradas por Emissores, checklist e Primeiros passos), os aceites atendidos (ESP-14 1 a 6, ESP-13 2, T-02, T-03), os parciais (H-03 e os 15 minutos da T-02 sem medida; ESP-14 regras 1 e 11 pela D-14 e pela PF9-5) e o que ficou de fora (cartão do Início, certificado e SEFAZ reais, Q-12); premissas novas PF9-1 a PF9-16 em [implantacao-fiscal.md](implantacao-fiscal.md) (doc novo) |
| 03/12/2026 | (commit da onda F10 fiscal) | Onda F10 feita: caixa marcada com o que entrou (histórico de alterações com restaurar, exportar e segunda checagem; perfis por função com modelos, tarefas, resumo, comparar e modo avançado; simulador, vigência, histórico e modelos por porte nas parametrizações de compra; SLA redirecionado; seis avisos no sino), os aceites atendidos (ESP-04 5 e 6, ESP-05 1 a 5, ESP-24 2 e 5, ESP-26 1 e 3, ESP-27 1 a 4), os parciais (ESP-26 2, H-07) e o que ficou de fora (nome de exibição e glossário cortados pela D-01 aberta; pendência 7 atualizada); premissas novas PF10-1 a PF10-12; docs novos [historico-de-alteracoes.md](historico-de-alteracoes.md), [perfis-de-acesso.md](perfis-de-acesso.md) e [avisos.md](avisos.md) |
| 03/12/2026 | (commit da rodada final fiscal) | Rodada final no navegador: os itens que as ondas não conferiram na tela (flag desligada, F2, F5 a F10) e as telas fiscais em 768 px e no celular; correções pequenas no kit (abas, `fitColumns`, `DetailGrid`, `FormContainer`, C-18, `StepIndicator`), no tutorial, no envio de XML, no aviso do emissor, no responsável da saída gravada pelo simulador, na fila de aprovação do histórico e na comparação de perfis; o que ficou aberto está no "A fazer" de cada doc |
| 04/12/2026 | (commit do termo fornecedor) | Onda F8: "revenda" vira "fornecedor" no resumo da entrega futura e no mock (decisão do dono; ver `entrega-futura.md`) |
| 04/12/2026 | (commit da DFe sem CT-e e com emissor) | Onda F7a: o CT-e sai da DFe Recebidas e a lista ganha o filtro por emissor (decisões do dono; ver `documentos-recebidos.md`) |
| 04/12/2026 | (commit das presunções) | Decisões do dono sobre as 23 presunções do protótipo e o tipo de produto fiscal pelo Grupo de produto: premissas D-03 (exceção fora da nota até o especialista) e D-17/Q-13 (25 tipos, com o tipo 24) atualizadas; detalhe em cada doc da funcionalidade (`produtos.md`, `operacoes-e-tipos-de-operacao.md`, `nota-de-entrada-por-conferencia.md`, `nfe-emissao.md`, `regras-fiscais.md`, `documentos-recebidos.md`, `entrega-futura.md`, `devolucao-a-partir-do-documento.md`, `perfis-de-acesso.md`, `avisos.md`, `parametrizacoes-de-compra.md`) |
| 07/12/2026 | (a commitar) | Melhorias da análise do protótipo fiscal aplicadas (decisão do dono): padrão de ficha em oito fichas, listas e vazios guiados, consistência do kit e as decisões aceitas pela recomendação (itens 1, 4, 5, 6, 8, 9, 10, 12, 14, 15, 16, 18 e 19); pendências 3, 4 e 6 atualizadas; pendências novas 9 (especialista fiscal) e 10 (itens 2, 7, 13, 17 e 20, só registrados) |
| 30/12/2026 | (a commitar) | As Exceções fiscais saíram do protótipo, como no front oficial: D-03 e as pendências 3 e 4 marcadas como substituídas. |
