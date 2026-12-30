# Emissores NFe

Atualizado em 30/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`) + peça C-09 do kit (portável)

Relacionados: [produtos.md](produtos.md) (onda F4, mesma entrega), [kit-fiscal.md](kit-fiscal.md) (C-05, C-09, C-03,
C-15, C-16, C-04), [nfe-emissao.md](nfe-emissao.md) (onda F6: nota de teste, inutilização de numeração),
[fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F4; assistente de implantação na F9, emissão e eventos
na F6), [implantacao-fiscal.md](implantacao-fiscal.md) (onda F9: assistente de implantação e checklist)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-04 e ESP-12 (regras 1 a 9, aceites 1 a 6; T-24 absorvida), critério
> geral 9, premissas D-04, D-18, CF-08 e Q-12. O texto deles não é repetido aqui.

## Regras vigentes

**29/12/2026 — igual ao front oficial (decisão do dono: cadastros fiscais iguais em função, nomes e posição).**

- **Condição IBS/CBS do emissor**, na aba Padrões: Contribuinte do regime regular, Produtor rural não contribuinte ou
  Optante do Simples Nacional, com o "Por quê", a data e o motivo. O início é calculado pela data do fato quando a lei o
  define. O bloco avisa enquanto nenhuma condição cobre 2027, mostra a condição em vigor e a agendada, e conta as notas
  já autorizadas quando a data é passada. Sem registro, vale o regime regular.
- **"Próximo número em produção":** a primeira ativação pede o número com que a primeira nota sai (sugere o da nota de
  teste) e recusa número já usado. Voltar para homologação e ativar de novo não pergunta.
- **Dados do emitente editáveis:** nome fantasia, endereço (o CEP completa só os campos vazios), telefone, e-mail,
  CNAE, perfil SPED, autorização de XML, venda a consumidor final (com a fonte do tributo aproximado) e numeração de
  CT-e e MDF-e. Nome fantasia, contato e endereço são obrigatórios para quem emite.
- **Aviso do Simples × PIS/COFINS:** emissor do Simples com alíquota preenchida vê o aviso; não bloqueia.
- **O emissor padrão passou para a Fazenda** ("Emissor padrão de NF-e", na edição da Fazenda): "Padrão da fazenda" e "Meu
  padrão nesta fazenda". Sem padrão, a nota usa o emissor da última nota e, depois, o primeiro da fazenda.
- **ICMS desonerado** fica em "Ambiente e numeração".
- **Nomes:** "Emite nota?" (era "Vai emitir nota?") e "Razão social" (era "Razão social ou nome"). `?aba=` abre a aba.

**22/12/2026 — ajustes fiscais de 18 a 21/12/2026 (decisão do dono de 21/12, como o ERP e o front oficial):** com
"Vai emitir nota?" = Sim, os Dados gerais ganham **"Alíquota padrão de PIS (%)"** e **"Alíquota padrão de COFINS (%)"**,
lado a lado, logo depois do regime e da situação (o par fica junto na mesma linha). A ajuda do oficial ("Usada no
cálculo de PIS/COFINS das notas. CST que não tributa, 'Calcula PIS/COFINS = Não' e linha do Simples zeram.") aparece
**uma vez só, no primeiro campo do par** (decisão de UX do pacote P2: no oficial ela se repete nos dois). Vazio = não
informada; com "Não" os campos saem e não se gravam. A leitura mostra "1,65%" ou "—"; as alterações entram no
Histórico. Quem usa: a prévia de tributação da Operação ("Do emissor" e a pendência; ver
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)).

**Protótipo, onda F4 (03/12/2026; ESP-12).** Sem a flag, lista, cadastro, certificado e Parametrizações continuam os de
produção.

**Decisões do dono de 07/12/2026 ("aplicar todas as melhorias avaliadas"; análise do protótipo, seções 2.1 a 2.3 e
item 12):**

- **Ficha com cabeçalho e abas** (`RecordHeader` + `RecordTabList`, o padrão do Produto; o cabeçalho rola com a
  página): no cabeçalho o CPF ou CNPJ, o nome, a situação, município e UF, regime, ambiente, validade do certificado,
  a completude ("Pronto para nota" ou "Falta para emitir · N": regime, inscrição estadual, certificado e série padrão
  ativa; PF4-21) e a última alteração; ~~com as ações (Voltar e Editar; na edição, Cancelar e Salvar)~~ (substituída
  em 08/12/2026: as ações ficam no rodapé, ver [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md)). Abas **Dados ·
  Ambiente e numeração · Inscrições e fazendas · Padrões · Histórico**, com contador de erros por aba; salvar com erro
  abre a primeira aba com erro. Emissor que não emite nota não mostra "Ambiente e numeração" nem "Padrões" (aba que
  não se aplica fica escondida). A faixa de homologação (C-09) continua visível em todas as abas.
- **Lista vazia guiada:** sem emissor e sem filtro, a lista mostra o estado vazio guiado (`GuidedEmptyState`) com
  "Configurar emissor", que abre o assistente; quem não pode criar vê a ação desabilitada com o motivo na dica.
- **Gravação sem "Vale a partir de":** no emissor a mudança vale na hora; o diálogo de gravação mostra o impacto (com a
  frase padrão "Afeta X notas em digitação e Y cadastros; notas emitidas não mudam") e o motivo, sem a data.
- **Fazenda no assistente:** o passo do emissor do assistente de implantação pede a fazenda junto da inscrição
  estadual (no produtor a inscrição é da propriedade); ver [implantacao-fiscal.md](implantacao-fiscal.md).

- A lista mostra, sem abrir o registro, ambiente, certificado e validade (vencido ou perto de vencer em destaque, com a
  data), série padrão e situação, com os filtros "Todos", "Em homologação" e "Certificado a vencer" (regra 1; aceite 1).
- O detalhe abre em leitura; "Editar" só com `issue_edit`. Contador e Faturista ficam em leitura, sem as ações de
  ambiente (regra 9; PF4-16).
- "Emite nota?" (~~"Vai emitir nota?"~~): com "Não", os campos de emissão saem e a captura de documentos recebidos continua (regra 2).
- Em homologação, a faixa "Homologação — notas sem validade fiscal" (C-09) fica sempre visível no topo (critério geral
  9); em produção, não aparece.
- A produção é ativada por emissor, sem chave geral (Q-12), por uma ação própria com confirmação reforçada (C-05,
  `activate_production`): "Notas emitidas a partir de agora têm validade fiscal", o resumo (emissor, série padrão e
  próximo número, certificado) e o motivo obrigatório (regra 3; PF4-9).
- Sem certificado válido, sem série padrão ativa ou sem nota de teste autorizada em homologação, a ativação fica
  bloqueada com o motivo, o próximo passo e o atalho (C-16): "Emitir nota de teste" abre a nova NF-e já com este
  emissor (`?emissor=`, desde a F6); "Editar" leva à série padrão (aceite 2).

**Onda F6 (03/12/2026; ESP-17 regras 4 e 5; ESP-12 aceite 5).**

- A primeira nota autorizada em homologação vira a nota de teste do emissor e libera "Ativar produção".
- Cada nota autorizada usa o próximo número da série padrão; a rejeitada guarda o número até ser corrigida.
- Abaixo das séries, "Numerações inutilizadas" lista as faixas do emissor com o comprovante a um clique;
  "Inutilizar numeração" (só `issue_edit`, PF6-1) abre o diálogo de cinco campos com o emissor já escolhido. Inutilizar
  acima do último número faz a série pular a faixa (PF6-4). Detalhe em [nfe-emissao.md](nfe-emissao.md).
- "Voltar para homologação" também é reforçada (`change_environment`) e pede motivo; as notas já autorizadas continuam
  valendo e a nota de teste já feita também (PF4-14).
- O certificado é só simulado (nome e validade), nunca arquivo (PF4-15); avisa 30 dias antes de vencer (regra 4;
  PF4-8).
- Trocar o regime pede confirmação reforçada (C-05, `change_regime`) com o impacto: Operações que mudam a situação do
  ICMS, produtos com tributação própria e notas em digitação do emissor (C-03; PF4-17). Ao salvar, vigência (C-15) e
  motivo; o histórico guarda antes, depois, autor e motivo com valores legíveis (aceite 3).
- Toda gravação do emissor é parâmetro fiscal: `ChangeSaveDialog` com impacto, vigência e motivo obrigatório; a aba
  "Histórico" mostra as gravações (C-04; ESP-04).
- Séries: exatamente uma série padrão entre as ativas; número sem repetir; o último número nunca volta; série com nota
  emitida não sai da lista (Doc. 2, T-24). Documento com dígito conferido (CPF ou CNPJ, inclusive alfanumérico) e ao
  menos uma inscrição estadual quando emite (regra 8; PF4-7).
- ICMS desonerado é opção do emissor (D-18), com "Vale para: este emissor", sem pedir fazenda; quem edita liga ou
  desliga direto na leitura, com vigência e motivo (regra 5; PF4-10).
- ~~Emissor padrão por fazenda e por pessoa, marcado na ficha do emissor; marcar num emissor tira do outro (regra 7;
  PF4-12).~~ Substituída em 29/12/2026 (front oficial): escolhe-se na Fazenda (acima); continua um só por fazenda e um
  por pessoa em cada fazenda.
- ~~Sem campos de escrituração (D-04)~~ (29/12/2026: entrou o perfil SPED, como no oficial) e sem padrões fiscais guardados no emissor (CF-08).
- "Parametrizações do sistema" (`cad-ger-par`, Cadastros Base › Gerais) continua no menu até a D-14 e abre o ICMS
  desonerado no emissor padrão de quem está logado; sem emissor padrão, abre a lista (aceite 4 parcial; PF4-13).
- ~~"Novo emissor" continua o cadastro de produção; o emissor criado nasce em homologação, sem nota de teste (PF4-11). O
  assistente de implantação é da F9.~~ Substituída em 03/12/2026 (onda F9): ver a regra abaixo.
- **Onda F9 (03/12/2026; ESP-14, T-02, T-03).** "Novo" (só com `issue_create`) e o estado vazio da lista abrem o
  assistente de implantação fiscal (`/cadastros-base/emissores/implantacao?novo=1`), que começa outro emissor; o emissor
  criado por ele nasce em homologação, sem certificado e sem nota de teste (PF4-11 continua). "Ver checklist", no
  cabeçalho da lista, abre o checklist da configuração fiscal (`/cadastros-base/emissores/checklist`) para todos que
  veem a lista. O cadastro de produção (`/cadastros-base/emissores/novo`) continua para quem abre a rota direto. Detalhe
  em [implantacao-fiscal.md](implantacao-fiscal.md).
- No passo 7 do assistente, o mesmo bloco "Ambiente e certificado" ativa a produção (C-05, Q-12); lá, "Emitir nota de
  teste" do bloqueio volta ao passo 6 do assistente em vez de abrir a nota nova.
- O simulador recusa o mesmo que a tela, com a mesma frase (critério geral 11): sem motivo, sem nome, série em uso,
  ativação bloqueada.

### Premissas revisáveis (decisões abertas assumidas na F4)

| Código | Premissa | Onde mexe se mudar |
|---|---|---|
| PF4-7 | **Pede decisão do especialista.** A inscrição estadual é conferida só no mínimo (números, de 8 a 14 dígitos, sem repetir); o dígito por estado fica com a API | `documentNumberRules.ts` |
| PF4-8 | O certificado passa a avisar 30 dias antes de vencer (lista, filtro "Certificado a vencer" e detalhe) | `issuerActivation.ts` (`CERTIFICATE_WARNING_DAYS`) |
| PF4-9 | **Pede decisão do dono.** Ativar a produção vale na hora (sem agendar), pede motivo e exige certificado válido, série padrão ativa e nota de teste autorizada | `issuerActivation.ts` (`productionBlockers`), `IssuerActivationPanel.tsx` |
| PF4-10 | O ICMS desonerado é um liga e desliga por emissor, sem detalhe por fazenda ou produto | `IssuerEditFields.tsx`, `EmissorDetail.tsx`, `issuersDemo.ts` |
| PF4-11 | Emissor novo nasce em homologação, sem nota de teste | `issuersDemo.ts` (`POST /issuers`) |
| PF4-12 | Cada fazenda tem um emissor padrão só e cada pessoa, um por fazenda; desde 29/12/2026, escolhido na Fazenda | `issuersDemo.ts` |
| PF4-13 | **Pede decisão do dono (junto da D-14).** "Parametrizações do sistema" abre o emissor padrão de quem está logado, na seção do ICMS desonerado, e passa a pedir `issue_view` no lugar de `tenant-parameters_edit` | `ParametrizacoesRedirect.tsx`, `router/index.tsx`, `navigationPermissions.ts` |
| PF4-14 | **Pede decisão do dono.** Voltar para homologação mantém a nota de teste já autorizada; voltar à produção é "Ativar produção" de novo, com as mesmas travas | `issuersDemo.ts` (`back-to-homologation`) |
| PF4-15 | Certificado simulado (nome e validade) no bloco "Ambiente e certificado"; com a flag, a rota `/cadastros-base/emissores/:uuid/certificado` abre o detalhe | `router/index.tsx` (`RedirectIssuerCertificate`) |
| PF4-16 | Faturista (sem `issue_edit`) e Contador ficam em leitura no emissor, sem ativar nem voltar o ambiente | `EmissorDetail.tsx`, `IssuerActivationPanel.tsx`, `dev-demo-profiles.ts` |
| PF4-17 | **Pede decisão do especialista.** O impacto da troca de regime conta as Operações ativas de saída (aproximação de "as que calculam o ICMS pelo regime"), os produtos com situação do ICMS própria e as notas em digitação do emissor | `fiscalOperationsDemo.ts` (`demoOutboundOperations`), `issuersDemo.ts` |

## O que mudou

**Igual ao front oficial (29/12/2026; não portar as telas):** novas em `Emissores/prototype/`: `IssuerContactFields.tsx`,
`IssuerPisCofinsFields.tsx`, `IssuerIbsCbsConditionSection.tsx` e `IssuerIbsCbsConditionDialog.tsx`; na Fazenda,
`src/pages/CadastrosBase/Fazendas/IssuerDefaultsSection.tsx` (incluída em `CreateOrUpdateFarm.tsx`) e o serviço
`issuerFarmDefaultsService.ts`. Regras puras (portáveis): `src/utils/issuerIbsCbsCondition.ts` e
`issuerProductionNumber.ts`. Textos: `languageIssuerIbsCbs.ts` e `languageFiscalIssuers.ts` nos 3 idiomas. Simulador:
`issuersDemo.ts` (o Joaquim ainda sem condição registrada; a Boa Vista como optante do Simples).

**22/12/2026 (pacote P2):** `pages/Fiscal/prototype/issuerService.ts` (`perc_pis_padrao`, `perc_cofins_padrao`, os
nomes do contrato oficial), `Emissores/prototype/IssuerEditFields.tsx` (dois `PercentInput` do kit numa linha, ajuda
única), `Emissores/prototype/EmissorDetail.tsx` (leitura e rascunho), textos em `languageFiscalIssuers.ts` (3 idiomas e
tipo), simulador `issuersDemo.ts` (Santa Rita 1,65% e 7,60%; Boa Vista Grãos 0,65% e 3,00%; Pedro, que não emite, sem
alíquota; histórico legível).

**Onde fica:** Cadastros Base › Fiscais › Emissores NFe — rotas `/cadastros-base/emissores` (lista) e
`/cadastros-base/emissores/:issuerUuid` (detalhe; `?editar=1` abre em edição, `?secao=icms-desonerado` rola até a
seção); `/novo` sem mudança. Cadastros Base › Gerais › Parametrizações do sistema (`/cadastros-base/parametrizacoes`).

| Tela | O que a pessoa vê |
|---|---|
| Lista | `PageHeader`, `ListToolbar` com busca e `SegmentedControl` (Todos, Em homologação, Certificado a vencer); colunas emissor, UF, regime, ambiente (badge), certificado (validade em destaque), série padrão e situação; a linha abre o detalhe; "Editar" só com `issue_edit` |
| Detalhe — leitura | Faixa C-09 em homologação; ~~cabeçalho com ambiente e situação; abas Dados e Histórico~~ (substituída em 07/12/2026: cabeçalho com abas e as cinco abas da regra acima); seções Ambiente e certificado (com ativar ou voltar e o bloqueio C-16), Dados gerais, Séries da NF-e, Inscrições estaduais, Fazendas vinculadas, Contador, Captura de documentos recebidos, ICMS desonerado (interruptor) e Emissor padrão |
| Detalhe — edição | Os mesmos blocos editáveis (sem ambiente nem certificado); troca de regime com a confirmação reforçada e o impacto; Salvar abre o `ChangeSaveDialog` |
| Parametrizações do sistema | Abre o emissor padrão na seção do ICMS desonerado |

- **Telas novas (não portar):** `src/pages/CadastrosBase/Emissores/prototype/` — `EmissoresList.tsx`,
  `EmissorDetail.tsx`, `IssuerEditFields.tsx`, `IssuerActivationPanel.tsx`, `issuerView.tsx` (badges de ambiente e
  certificado) e `ParametrizacoesRedirect.tsx`.
- **Rotas e menu (só com a flag):** `src/router/index.tsx` (lista, detalhe, certificado e Parametrizações) e
  `src/config/v2/navigationPermissions.ts` (`cad-ger-par` com `issue_view`). Nenhum item novo no menu.
- **Kit usado:** `EnvironmentBanner` (C-09, nova), `ProportionalConfirmDialog` (C-05), `BlockNotice` (C-16, com a
  segunda ação), `ChangeSaveDialog` (C-03 e C-15), `ChangeHistory` (C-04, pelo `RecordHistory` do protótipo),
  `DetailGrid`/`ViewField`, `FormSection`, `FormContainer`, `ToggleRow`, `Badge`, `StatusTag`, `SimpleTable`,
  `Select`, `MaskedInput`, `Checkbox`, `PageHeader`, `ListToolbar`, `SegmentedControl`, `QueryErrorState`. Mudanças do kit em
  [kit-fiscal.md](kit-fiscal.md).
- **Regras puras (portáveis):** `src/utils/issuerActivation.ts` (situação do certificado, travas da ativação, séries) e
  `src/utils/documentNumberRules.ts` (CPF ou CNPJ com dígito, inscrição quando emite), com os testes.
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/issuerService.ts`, `issuerFormCheck.ts`
  (conferência ao salvar, a mesma do simulador) e `fiscalTexts.ts`.
- **Simulador (não portar):** `src/mocks/dev-api/handlers/issuersDemo.ts` — Joaquim Ferreira Lima (produtor pessoa
  física, TO, regime normal, produção, certificado válido, nota de teste feita, ICMS desonerado ligado, série 2 com
  nota emitida) e Agropecuária Boa Vista Ltda (GO, Simples Nacional, homologação, certificado vencendo em 20 dias, sem
  nota de teste, uma nota em digitação) e, desde 04/12/2026, Pedro Ferreira Lima (o segundo produtor da Santa Rita,
  TO, inscrição própria, só recebe documentos; a DFe Recebidas filtra por ele); contadores e pessoas fictícios (e-mails
  `.test`); o "Novo" de produção cria
  aqui. Teste `issuersDemo.test.ts`. Registrado em `src/mocks/dev-api/index.ts` atrás da flag.
- **Textos:** módulo novo `fiscalIssuers` (`languageFiscalIssuers.ts` nos 3 idiomas, tipo `module-fiscal-issuers`,
  registrado nos 3 índices e em `@types/language/index.d.ts`), com singular e plural ("1 Operação", "N Operações"; "1
  nota", "N notas"; "Vence em N dias").
- **Onda F6 (03/12/2026; não portar):** `EmissorDetail.tsx` mostra `IssuerNumberingVoids`
  (`src/pages/Fiscal/NfeEmitidas/prototype/`) abaixo das séries; `IssuerActivationPanel.tsx` abre a nota de teste com
  `?emissor=<uuid>`; `issuersDemo.ts` ganhou o emissor da nota, o próximo número, a nota de teste, o pulo da faixa
  inutilizada e as notas em digitação vindas das NF-e (`demoNfeIssuer`, `demoNfeIssuers`, `demoDefaultNfeIssuerUuid`,
  `demoTakeNextNfeNumber`, `demoMarkNfeTestInvoice`, `demoSkipNfeNumbers`, `demoSetNfeDraftCount`).
- **Onda F9 (03/12/2026; não portar):** `EmissoresList.tsx` — "Ver checklist" (botão secundário do kit, marca
  `data-tour="fiscal-checklist-link"`) no cabeçalho e "Novo" e estado vazio abrindo o assistente com `?novo=1`;
  `IssuerActivationPanel.tsx` — prop `onIssueTest` (usada pelo passo 7 do assistente; sem ela, abre a nota nova como
  antes); `issuersDemo.ts` — emissores e contadores por contratante de demonstração (`demoTenant.ts`), criação e
  atualização do emissor do assistente (`demoSaveSetupIssuer`), certificado e série do passo 2
  (`demoSetSetupCertificate`), contador do passo 5 (`demoSetIssuerAccountant`, `demoInviteAccountant`) e leituras para o
  checklist (`demoIssuerDetail`, `demoVisibleIssuers`, `demoIssuerVisible`, `demoIssuerAccountants`). O assistente e o
  checklist estão em [implantacao-fiscal.md](implantacao-fiscal.md).
- **Melhorias de 07/12/2026 (não portar):** `EmissorDetail.tsx` no padrão de ficha (`RecordHeader`, `RecordTabList`,
  `CompletenessIndicator`, última alteração por `src/pages/Fiscal/prototype/recordSheet.tsx`); `IssuerEditFields.tsx`
  com a prop `part` (uma aba por vez; sem ela, tudo); `EmissoresList.tsx` com `GuidedEmptyState`; textos
  `detail.tabs.numbering`, `registrations` e `defaults`, `list.emptyAction` e `list.emptyNoPermission` (3 idiomas +
  tipo). `?secao=icms-desonerado` abre a aba Padrões.
- **Refino R3 (22/12/2026, não portar a tela; peças portáveis):** `EmissoresList.tsx` com `density="compact"`,
  Emissor 220px `fixed-start`, Regime em até 2 linhas (110px) e ações `fixed-end` (48px). Em 1280px com o menu
  secundário aberto ainda rola (~130px), com Emissor e "⋮" à vista.

## Como validar

(22/12) Emissores NFe › "Fazenda Santa Rita": em Dados gerais, "Alíquota padrão de PIS (%)" 1,65% e "COFINS" 7,60%, com a
ajuda só no PIS; Editar e trocar "Vai emitir nota?" para Não esconde o par. Limpar as duas e salvar faz a prévia da
Operação mostrar a pendência "Cadastre a alíquota padrão de PIS/COFINS no emissor.".

`yarn dev` com `VITE_DEV_MOCKS=true`; login `responsavel.fiscal@cerne-demo.test` (qualquer senha).

1. Cadastros Base › Fiscais › Emissores NFe: os três emissores com ambiente, certificado (o de GO em destaque, "Vence em
   20 dias"), série padrão e situação; "Em homologação" e "Certificado a vencer" deixam só o de GO.
2. Abrir o de GO: faixa de homologação fixa no topo; "Ativar produção" bloqueada com "Ainda não há nota de teste
   autorizada em homologação." e o atalho "Emitir nota de teste".
3. GO › Editar › trocar o regime para "Regime normal": confirmação reforçada com Operações, produtos e a nota em
   digitação; Salvar pede o motivo; a aba Histórico mostra "Simples Nacional" → "Regime normal" com o motivo.
4. Abrir o de TO: "Voltar para homologação" (reforçada, com motivo) e depois "Ativar produção" (reforçada, com resumo e
   motivo); as duas gravações aparecem no Histórico.
5. ICMS desonerado na leitura: mudar o interruptor abre o diálogo de gravação. Gerais › Parametrizações do sistema abre
   o emissor padrão já nessa seção.
6. Na edição do TO, tirar a série 2: recusa "A série 2 já tem nota emitida e continua na lista.".
7. Entrar com `faturista@cerne-demo.test` ou `contador@cerne-demo.test`: lista sem "Editar", detalhe em leitura, sem
   ativar nem voltar e com o interruptor do ICMS desonerado bloqueado.
8. Com `VITE_FISCAL_PROTOTYPE=false`: lista, cadastro, certificado e Parametrizações de produção.
9. (F6) No de GO, "Emitir nota de teste" abre a nova NF-e com este emissor e a faixa de homologação; autorizada a nota
   (a primeira tentativa encontra a SEFAZ fora do ar), "Ativar produção" deixa de estar bloqueada. No de TO,
   "Numerações inutilizadas" mostra 1240 a 1241 com o comprovante; "Inutilizar numeração" com 1250 a 1251 passa pela
   confirmação reforçada, entra na lista e o último número da série passa a 1251.
10. (F9) Na lista, "Ver checklist" abre o checklist; "Novo" abre o assistente de implantação no passo 1, com um emissor
    novo. Com `implantacao@cerne-demo.test` (Fazenda Nova Esperança, sem emissor), a lista vazia oferece o mesmo
    caminho. O passo a passo do assistente está em [implantacao-fiscal.md](implantacao-fiscal.md).
11. (07/12/2026) Abrir o de GO: cabeçalho com CNPJ, nome, situação, "Goiás", regime, ambiente "Homologação", validade do
    certificado, completude e última alteração; abas Dados, Ambiente e numeração, Inscrições e fazendas, Padrões e
    Histórico, todas com conteúdo. Abrir o Pedro Ferreira Lima (não emite nota): só Dados, Inscrições e fazendas e
    Histórico. Na edição do de TO, apagar o nome e tirar a série padrão e salvar: contadores nas abas Dados e Ambiente
    e numeração, e a ficha abre em Dados. Salvar uma mudança: o diálogo não mostra "Vale a partir de".
12. (07/12/2026) Com `implantacao@cerne-demo.test`, a lista vazia mostra "Configure seu primeiro emissor" com o botão
    "Configurar emissor".
13. (29/12/2026) Abrir o de TO › aba Padrões: o aviso "Registre a condição antes de emitir em 2027"; "Registrar condição"
    sem motivo acusa; com data que cobre 2027, o aviso some e o registro entra no Histórico.
14. (29/12/2026) No de GO, com a nota de teste autorizada, "Ativar produção" pede o "Próximo número em produção". Editar o
    de GO e preencher a alíquota de PIS mostra o aviso do Simples e deixa salvar.
15. (29/12/2026) Fazendas › "Fazenda Santa Rita" › Editar: bloco "Emissor padrão de NF-e" com os dois campos; salvar ali não
    depende de salvar a fazenda. A ficha do emissor não tem mais "Emissor padrão".

Testes de 29/12/2026: `npx vitest run src/mocks/dev-api/handlers/issuersDemo.test.ts src/utils/issuerIbsCbsCondition.test.ts
src/utils/issuerActivation.test.ts`.

Testes: `npx vitest run src/utils/issuerActivation.test.ts src/utils/documentNumberRules.test.ts
src/mocks/dev-api/handlers/issuersDemo.test.ts src/components/ui/fiscalKitPieces.test.tsx` (41 testes) e
`npx tsc --noEmit -p .`, verificados em 03/12/2026.

Conferido no navegador em 03/12/2026 (flag ligada): passos 1 a 5 e 7. Não conferidos no navegador: o passo 6 (a recusa
da série em uso foi provada só pelo teste do simulador) e o passo 8 (flag desligada, só pelo código). Passo 9 (F6):
conferidos a nota de GO em homologação (SEFAZ fora do ar e depois autorizada) e a inutilização de 1250 a 1251 no
emissor de TO; a liberação da ativação depois da nota de teste foi provada pelo simulador. Passo 10 (F9): conferidos
em 1366 px o estado vazio da Fazenda Nova Esperança, o "Novo" com o perfil Responsável fiscal e o "Ver checklist".

## A fazer

- [x] **Front (F6):** C-09 na emissão e nos eventos; "Emitir nota de teste" com o emissor já escolhido; numerações
  inutilizadas e "Inutilizar numeração" no emissor (03/12/2026; [nfe-emissao.md](nfe-emissao.md)).
- [x] **Front (F9):** "Novo emissor" abrindo o assistente de implantação, com o certificado e a nota de teste
  (03/12/2026; [implantacao-fiscal.md](implantacao-fiscal.md)).
- [ ] **Front (protótipo):** conferir no navegador a recusa da série em uso.
- [x] **Front (07/12/2026):** ficha com cabeçalho e abas, completude no cabeçalho, lista vazia guiada.
- [ ] **Front (navegador):** conferir os passos 11 a 15.
- [ ] **Front (NF-e e Vendas):** a condição IBS/CBS do emissor ainda não entra no cálculo da nota; a NF-e pode sugerir o
  emissor por `demoFarmDefaultIssuerUuid(fazenda)`.
- [ ] **Backend:** emissor com ambiente por emissor, ativação com as travas e motivo, impacto da troca de regime,
  ICMS desonerado no emissor, emissor padrão único por fazenda e por pessoa, histórico com motivo e vigência; leitura
  do certificado real (envio e validade).
- [ ] **Especialista fiscal:** conferir a inscrição estadual por estado (PF4-7) e o que entra no impacto da troca de
  regime (PF4-17).

**Pendências de decisão:** PF4-9, PF4-13 e PF4-14 (dono); PF4-7 e PF4-17 (especialista); D-14 (lugar no menu de
Parametrizações do sistema, aceite 4 completo); as demais premissas PF4-8, PF4-10 a PF4-12, PF4-15 e PF4-16 são
revisáveis. PF4-21 (07/12/2026, revisável): a completude do emissor no cabeçalho olha regime, inscrição estadual,
certificado e série padrão ativa.

- **Especialista fiscal (não vira regra sem ele):** inscrição estadual só numérica (a de produtor rural de SP começa
  com "P"; validar por UF, PF4-7); distinguir produtor pessoa física × jurídica no emissor (muda PIS/COFINS, Funrural
  e reforma; análise, item 3.1.3).
- **Dono (registrado, não implementado):** Central de configurações (D-14, item 2 da análise).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F4 fiscal) | Doc novo: lista e detalhe dos Emissores NFe (ESP-12), ativar produção e voltar para homologação, troca de regime com impacto, ICMS desonerado no emissor, Parametrizações do sistema abrindo o emissor padrão, simulador e premissas PF4-7 a PF4-17 |
| 03/12/2026 | (commit da onda F6 fiscal) | Onda F6 no emissor: nota de teste aberta com o emissor escolhido e marcada na autorização em homologação, numeração da série pela emissão, "Numerações inutilizadas" e "Inutilizar numeração" no detalhe; passo 9 em "Como validar"; caixa da F6 marcada |
| 03/12/2026 | (commit da onda F9 fiscal) | Regra do "Novo emissor" riscada e substituída: "Novo" e o estado vazio abrem o assistente de implantação; "Ver checklist" na lista; `onIssueTest` no painel de ativação; simulador por contratante de demonstração; passo 10 em "Como validar"; caixa da F9 marcada |
| 03/12/2026 | (commit da rodada final fiscal) | Painel de ativação sem o aviso de HTML inválido no console (`validateDOMNesting`): o motivo e o próximo passo do bloqueio viram `span` em bloco (`IssuerActivationPanel.tsx`); a tela não muda |
| 04/12/2026 | (commit da DFe sem CT-e e com emissor) | Simulador: terceiro emissor, Pedro Ferreira Lima (segundo produtor da Santa Rita, só recebe documentos), para o filtro por emissor da DFe Recebidas (ver `documentos-recebidos.md`); passo 1 com os três emissores |
| 07/12/2026 | (a commitar) | Decisões do dono sobre a análise do protótipo: ficha com cabeçalho e abas (Dados, Ambiente e numeração, Inscrições e fazendas, Padrões, Histórico) com contador de erros e completude; lista vazia guiada; gravação sem "Vale a partir de" e com a frase padrão do impacto; fazenda no passo do emissor do assistente; premissa PF4-21; pendências do especialista |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Correção do dono: ações da ficha do Emissor no rodapé fixo (`ActionFooter`), não no cabeçalho: Editar; edição Cancelar · Salvar; "Voltar" pelo X. Regra em [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md) |
| 22/12/2026 | (pacote P2, branch `feat/ajustes-fiscais-1812`) | Ajustes fiscais de 18–21/12/2026: alíquotas padrão de PIS e de COFINS no emissor (com "Vai emitir nota?" = Sim), juntas e com ajuda única; leitura, histórico e simulador |
| 22/12/2026 | (refino R3, a commitar) | Lista (`prototype/EmissoresList.tsx`): `Table` compacto, Emissor com 220px e preso à esquerda (`fixed-start`), Regime quebrando em duas linhas, "⋮" preso à direita (`fixed-end`). Em 1280px com o menu secundário aberto a lista ainda rola (8 colunas, ~860px), mas o nome e o menu da linha ficam à vista; nenhuma coluna saiu. Peças em [kit-fiscal.md](kit-fiscal.md) |
| 22/12/2026 | (revisão visual das capturas, a commitar) | Cadastro (`CreateOrUpdateEmissor.tsx`): "Fazendas vinculadas" aparece uma vez só (o título solto saiu; fica o da caixa) e o contador de selecionadas só aparece com seleção (`components/Form/CheckboxListField.tsx`, vale para todas as listas de marcar). Botão das inscrições estaduais: "Adicionar item", sem o segundo sinal de mais (3 idiomas). |
| 30/12/2026 | (a commitar) | Igual ao front oficial (decisão de 29/12/2026): condição IBS/CBS, próximo número em produção, endereço, contato, CNAE, SPED, consumidor final, CT-e e MDF-e editáveis, aviso do Simples, emissor padrão na Fazenda; regras antigas riscadas |
