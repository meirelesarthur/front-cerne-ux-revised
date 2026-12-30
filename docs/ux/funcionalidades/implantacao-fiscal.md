# Implantação fiscal: assistente e checklist da configuração

Atualizado em 30/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`) + regras puras e ajustes do kit
(portáveis)

Relacionados: [emissores.md](emissores.md) ("Novo" e estado vazio abrindo o assistente; ativação da produção),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (pacote padrão), [mensagens-da-nota.md](mensagens-da-nota.md)
(mensagens-modelo), [nfe-emissao.md](nfe-emissao.md) (nota de teste e rejeição), [produtos.md](produtos.md),
[categorias-financeiras.md](categorias-financeiras.md) e [centro-de-custo.md](centro-de-custo.md) (itens do checklist),
[kit-fiscal.md](kit-fiscal.md) (`StepIndicator` e `FileUpload`), [onboarding-tour.md](onboarding-tour.md) (fluxo
"Implantação fiscal" dos Primeiros passos), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F9)

> Fontes (fora deste repositório): Doc. 2 v1.6 — ESP-14 (regras 1 a 12, aceites 1 a 6), ESP-13 (aceite 2), T-02,
> T-03, F-01 e H-03; premissas D-11, D-14 e Q-12. O texto deles não é repetido aqui.

## Regras vigentes

**Protótipo, onda F9 (03/12/2026).** Sem a flag, as duas rotas não existem, o "Novo" de Emissores abre o cadastro de
produção e o fluxo "Implantação fiscal" não aparece nos Primeiros passos.

**29/12/2026 — passo do emissor igual ao do front oficial (decisão do dono: cadastros fiscais iguais em função, nomes e
posição):**

- Três grupos: dados do emissor, endereço e PIS e COFINS. O município vem da busca e traz a UF; o CEP completa só os
  campos vazios.
- **Obrigatórios para quem emite:** CEP, rua, número, bairro, município e as alíquotas padrão de PIS e de COFINS (0
  vale). E-mail é conferido quando preenchido.
- **Inscrição estadual vazia recebe a da fazenda;** diferente da cadastrada na fazenda, só avisa.
- Emissor do Simples com alíquota de PIS ou COFINS vê o aviso, sem bloquear.
- O passo 7 pede o "Próximo número em produção" na primeira ativação ([emissores.md](emissores.md)).
- Não trazido do oficial, por decisão de apresentação: o aviso explicativo dos dados do titular e a ação separada
  "Preparar nota de teste" (o passo 6 já abre com a nota pronta para emitir).

**Decisões do dono de 07/12/2026 ("aplicar todas as melhorias avaliadas"; análise do protótipo, itens 12 e 18):**

- **Fazenda no passo do emissor:** quem vai emitir nota escolhe a fazenda junto da inscrição estadual (no produtor a
  inscrição é da propriedade; emissor sem fazenda gera nota com a inscrição errada). A fazenda é obrigatória para quem
  emite; a tela e o simulador recusam com "Escolha a fazenda da inscrição estadual."; o emissor gravado nasce com a
  fazenda vinculada. Quem responde "Não vou emitir nota agora" não é cobrado.
- **Cartão "Configuração fiscal incompleta" no Início:** aparece para quem consulta emissores (`issue_view`) enquanto
  falta item que se aplica no checklist, com "Falta 1 item…" ou "Faltam N itens para emitir nota fiscal com
  segurança." e "Ver o que falta", que abre o checklist. Some quando o checklist fecha e para quem não emite nota. O
  Início não conta como Dashboards (decisão do dono); a Home só recebe o componente, atrás de `FISCAL_PROTOTYPE`.

**Por onde se entra** (sem item de menu, D-14; PF9-4)

- Emissores NFe: "Novo" (só com `issue_create`) e o estado vazio da lista abrem o assistente com um emissor novo
  (`/cadastros-base/emissores/implantacao?novo=1`); "Ver checklist" fica no cabeçalho da lista.
- Checklist: "Abrir o assistente" no cabeçalho e "Resolver" nos itens que o assistente resolve (abre o passo certo,
  com o emissor que falta: `?emissor=<uuid>&passo=<passo>`).
- Primeiros passos: o fluxo "Implantação fiscal" (50 pontos, 15 minutos), para quem tem o tutorial ligado; acompanha
  os sete passos e termina no checklist.
- Dentro do assistente: o seletor "Emissor em implantação" (cada emissor com o passo, "concluído" ou "sem emissão", e
  "Novo emissor") e, ao começar outro emissor com uma implantação parada no meio, o aviso "A implantação de {nome}
  parou no passo N (rótulo)." com "Continuar" (PF9-12).
- Não abre no primeiro acesso ao módulo Fiscal nem por Configurações › Implantação (ESP-14, regra 1; espera a D-14).

**Assistente** (`/cadastros-base/emissores/implantacao`; T-02)

- Sete passos, nesta ordem (regra 2): Emissor, Certificado, Atividades, Operações, Contador, Nota de teste e Produção,
  com "Passo N de 7". O `StepIndicator` mostra o rótulo abaixo do número; os passos já alcançados ficam abertos e com o
  ícone de feito; o seguinte só abre depois do anterior ("Conclua o passo anterior para seguir.").
- O progresso é guardado a cada passo, por emissor: sair e voltar retoma o passo em que parou, com os dados (regra 4;
  aceite 2). Abaixo dos passos: "Começada por {nome} em {data}" e "Última alteração por {nome} em {data}".
- **Passo 1 — Quem emite as notas:** "Vai emitir nota fiscal pelo Cerne?" (dois cartões), nome ou razão social, nome
  fantasia, CPF ou CNPJ com dígito, regime, UF, município, fazenda (07/12/2026) e inscrição estadual. Quem emite
  precisa de regime, UF, fazenda e inscrição (T-02) e, desde 29/12/2026, de endereço e das alíquotas de PIS e COFINS
  (acima; a inscrição pode vir da fazenda). O primeiro emissor do contratante novo vem preenchido com o
  titular, menos a fazenda e a inscrição (PF9-15). O emissor gravado nasce em homologação, ~~sem fazenda vinculada
  (PF9-9)~~ com a fazenda escolhida vinculada (substituída em 07/12/2026; PF4-11).
- **"Não vou emitir nota agora"** encerra a implantação daquele emissor no passo 1 (regra 3): a tela final diz que o
  Cerne continua capturando as notas recebidas, e o checklist põe os itens de emissão em "não se aplica" sozinho.
- **Passo 2 — Certificado digital e série:** arquivo .pfx ou .p12 de até 5 MB, senha e "Verificar certificado". O
  vencido é recusado com a data e a correção ("Peça um certificado novo à certificadora…"), e o passo não avança
  (aceite 3). Série padrão e último número usado (0 sem notas anteriores). A senha nunca é guardada (PF9-6).
- **Passo 3 — O que a fazenda faz:** nove atividades em cartões. "Vende com substituição tributária" e "Importa
  insumos" mostram o aviso "O Cerne ainda não emite estas atividades:" com o encaminhamento e não criam Operação
  (regra 6; aceite 4). Ao menos uma atividade que o Cerne emite.
- **Passo 4 — Operações sugeridas:** só os modelos do pacote ligados às atividades marcadas (regra 5; ESP-13), cada um
  com "Para: {atividades}", marcar e desmarcar, "Já criada" (não cria de novo), "Indisponível" (não marca) e a
  prontidão no regime do emissor; vêm marcadas as prontas. As mensagens-modelo das atividades aparecem à parte e entram
  ligadas às Operações criadas. Ao menos uma Operação aceita. Nenhum código fiscal aparece sem descrição: o passo
  mostra o nome e o uso, sem CFOP (regra 7). O que ficou marcado é guardado e volta ao retomar.
- **Passo 5 — Contador:** escolher um contador que já acompanha o contratante, convidar por nome e e-mail ou "Fazer
  isso depois" (PF9-16).
- **Passo 6 — Nota de teste:** em homologação (faixa C-09), com emissor, Operação de venda aceita no passo 4, cliente,
  item e série em leitura; "Emitir nota de teste" sem sair do assistente (aceite 1; ESP-13, aceite 2). Rejeitada: o
  motivo em linguagem simples, "Corrigir no passo 1" e "Emitir de novo", que reaproveita a mesma nota (regra 8).
  Autorizada: número, data e "Ver a nota". Sem a venda aceita no passo 4, o passo avisa, com o atalho para o passo
  4 (PF9-7).
- **Passo 7 — Produção:** o mesmo bloco "Ambiente e certificado" do emissor (ESP-12): "Ativar produção" com a
  confirmação reforçada (C-05), o resumo e o motivo, por emissor e sem chave geral (regra 9; Q-12). O bloqueio (C-16)
  de "Emitir nota de teste" volta ao passo 6. "Concluir" só com a produção ativa.
- **Fim:** "Emissor pronto para emitir" (ou "Implantação registrada", para quem não emite), com "Ver checklist" e
  "Configurar outro emissor".
- Mais de um emissor: cada um tem a sua implantação; as atividades e o pacote aceito são do contratante e valem para
  todos (PF9-14).
- Quem não tem `issue_edit` (Contador, Faturista, consulta) não executa passos: vê "A implantação fiscal é feita pelo
  administrador ou pelo responsável fiscal." e o atalho para o checklist (PF9-11).
- O simulador recusa o mesmo que a tela, com a mesma frase (critério geral 11), pelas regras puras.

**Checklist da configuração fiscal** (`/cadastros-base/emissores/checklist`; T-03; regra 10)

- **07/12/2026 — Leitura fácil (pedido de redesenho "pensando no usuário mais de idade"):** a tela mostra primeiro o
  que falta, não as áreas. Em cima, o resumo com o que falta em letra grande ("Faltam 5 itens"), "N de M itens feitos"
  e a barra de progresso com a porcentagem. Depois, "Obrigatórios para emitir nota" e "Recomendados", com os itens
  numerados na ordem sugerida (obrigatórios primeiro, cada grupo na ordem das áreas). O primeiro é o **Próximo passo**:
  borda e número em destaque e "Resolver" como botão principal. Cada item mostra a área como rótulo, o nome, a
  consequência, onde falta e a quantidade, em letra de 16 px ou maior e texto escuro. "Não se aplica" fica ao lado,
  com menos peso. "Já feito (N)" e "Não se aplica (N)" ficam recolhidos embaixo e a tela lembra se a pessoa abriu. O
  motivo aparece como "Motivo: … · marcado por … em …". "Abrir o assistente" passa a botão secundário. Peças do kit
  em `components/ui/SetupChecklist.tsx` (portáveis).
- ~~Progresso no topo ("N de M itens feitos", com o anel)~~ (substituída em 07/12/2026 pela regra acima: barra de
  progresso e o que falta em destaque). Os itens que não se aplicam saem da conta. Com tudo feito: "Configuração
  completa" (estado vazio da T-03). Falha ao ler: "Não foi possível carregar o checklist." com "Tentar novamente".
- Doze itens em seis áreas, cada um com a situação (Feito, Pendente, Não se aplica), "Obrigatório" ou "Recomendado" e,
  quando pendente, a consequência, os emissores em que falta ("Falta em: …") e a quantidade (Operações incompletas,
  produtos sem dados fiscais, categorias sem linha do resultado). ~~Na tela, uma seção por área, com etiqueta de
  situação e de "Obrigatório" em cada item~~ (substituída em 07/12/2026: a situação é dita pelo grupo e o obrigatório
  pelo título do grupo; a área vira rótulo do item):

  | Área | Itens | Obrigatório |
  |---|---|---|
  | Emissor | Emissor cadastrado; Série padrão definida; Contador do emissor; Nota de teste autorizada; Emissão em produção | O emissor sempre; série, nota de teste e produção para quem emite; contador recomendado |
  | Certificado | Certificado digital válido | Para quem emite |
  | Operações | Operações do Padrão Cerne aceitas; Operações com a tributação completa | A primeira para quem emite; a segunda recomendada |
  | Mensagens | Mensagens da nota ativas | Recomendado |
  | Produtos | Produtos com dados fiscais | Recomendado |
  | Estrutura gerencial | Categorias com linha do resultado; Centros de custo recebendo lançamentos | Recomendados (PF9-8) |

- Só chega a 100% com emissor ativo, pacote aceito, nota de teste autorizada e produção ativa, ou com "não vou emitir
  nota" (aceite 5). Com "não vou emitir", os itens de emissão ficam "não se aplica" com "O contratante não emite nota
  fiscal.".
- "Resolver" leva à tela certa: emissor, série, certificado, contador, nota de teste e produção ao passo do assistente;
  "Operações do Padrão Cerne aceitas" ao passo 3; as outras às telas de Operações, Mensagens da nota, Produtos,
  Categorias financeiras e Centros de custo.
- "Não se aplica" pede motivo, fica com o nome e a data e só o administrador marca e desfaz ("Voltar a valer";
  PF9-3). Item obrigatório não aceita: o diálogo mostra "Este item é obrigatório para emitir nota e não pode ser marcado
  como "não se aplica"." com "Resolver" (aceite 6). Sem motivo: "Informe o motivo para marcar como "não se
  aplica"." no campo.
- Contador e Faturista veem o checklist sem "Resolver", sem "Não se aplica" e sem "Abrir o assistente" (PF9-11).
- A situação lê sempre de novo ao abrir (muda em outras telas).

**Fica de fora nesta onda:** ~~o cartão "Configuração fiscal incompleta" no Início (PF9-5; regra 11)~~ (feito em
07/12/2026); a Central de
configurações (ESP-06, regra 11; D-14); certificado, homologação e SEFAZ reais; a chave geral de homologação (Q-12); a
implantação dos outros módulos e a conversão de dados vindos de outro sistema; o acesso real do contador convidado.

### Premissas revisáveis (decisões abertas assumidas na F9)

| Código | Quem decide | Premissa | Onde mexe se mudar |
|---|---|---|---|
| PF9-1 | Revisável (infraestrutura, não portar) | Contratante de demonstração novo, a Fazenda Nova Esperança (login `implantacao@cerne-demo.test`, papel Administrador, tutorial ligado), sem emissor, Operação nem mensagem; emissores, contadores, Operações, mensagens e notas separados por contratante; progresso na memória do simulador (recarregar a página volta ao começo) | `demoTenant.ts`, `fiscalSetupDemo.ts`, `dev-auth-bypass.ts`, `dev-demo-profiles.ts` |
| PF9-2 | **Especialista fiscal** | O mapa atividades → Operações-modelo e mensagens-modelo é conteúdo de demonstração, como o resto do pacote (D-11, Q-02). Ex.: "Exporta" sugere a venda de soja; substituição tributária e importação o Cerne não emite | `operationPackageData.ts` (`ACTIVITY_PACKAGE`, `MESSAGE_TEMPLATE_LINKS`) |
| PF9-3 | **Dono** | "Não se aplica" só para o papel Administrador (ESP-14, "Permissões"), sem permissão própria no catálogo; o Responsável fiscal resolve, mas não marca | `fiscalSetupChecklist.ts` (`notApplicableProblem`), `FiscalSetupChecklist.tsx`, `fiscalSetupDemo.ts` |
| PF9-4 | **Dono (junto da D-14)** | Sem item de menu, sem Configurações › Implantação e sem abrir no primeiro acesso ao Fiscal; entra por Emissores, pelo checklist e pelos Primeiros passos | `router/index.tsx`, `EmissoresList.tsx`, `flows.ts` |
| PF9-5 | Decidida em 07/12/2026 | ~~O cartão "Configuração fiscal incompleta" no Início não foi feito: espera o dono dizer se o Início conta como Dashboards.~~ Feito: o cartão usa a conta do checklist (`setupHomeCard`) e a peça `BlockNotice` | `FiscalSetupHomeCard.tsx`, `src/pages/Home/index.tsx` (só o acréscimo), `fiscalSetupChecklist.ts` |
| PF9-17 | Revisável (07/12/2026) | O cartão do Início aparece para quem tem `issue_view` e conta os itens que se aplicam e ainda não foram feitos, obrigatórios e recomendados juntos | `FiscalSetupHomeCard.tsx`, `fiscalSetupChecklist.ts` (`setupHomeCard`) |
| PF9-18 | **Dono** (07/12/2026) | A fazenda é obrigatória no passo do emissor para quem emite; contratante que ainda não cadastrou fazenda precisa cadastrar uma antes (o assistente não cria fazenda). Uma fazenda por emissor no assistente; as demais se vinculam na ficha do emissor | `IssuerStep.tsx`, `fiscalSetupChecklist.ts` (`setupIssuerErrors`), `fiscalSetupDemo.ts` |
| PF9-6 | Revisável (backend) | O certificado é verificado pelo nome do arquivo: com "vencido" no nome, venceu há 12 dias; outro, válido por um ano. Senha obrigatória e nunca guardada; o arquivo não sai do navegador. Complementa a PF4-15 | `fiscalSetupDemo.ts` (`VALID_DAYS`, `EXPIRED_DAYS`), `CertificateStep.tsx` |
| PF9-7 | **Financeiro** | A nota de teste é uma venda de 30.000 kg de soja em grãos para a Cerealista Horizonte Ltda, pela Operação de venda aceita no passo 4, sem título a receber (homologação não tem validade fiscal) | `nfeDemo.ts` (`demoEmitSetupTestInvoice`), `operationPackageData.ts` (`TEST_INVOICE_TEMPLATES`) |
| PF9-8 | **Financeiro** | Categorias com linha do resultado e centros de custo recebendo lançamentos entram no checklist como recomendados, nunca obrigatórios | `fiscalSetupChecklist.ts` (`ITEM_DEFINITION`) |
| PF9-9 | Decidida em 07/12/2026 | ~~O emissor criado pelo assistente nasce sem fazenda vinculada~~ Nasce com a fazenda do passo 1 vinculada; continua sem ser padrão de ninguém (isso se ajusta na ficha do emissor) | `issuersDemo.ts` (`demoSaveSetupIssuer`) |
| PF9-10 | Revisável (infraestrutura) | Produtos, categorias e centros de custo de demonstração são os mesmos nos dois contratantes; o checklist da Nova Esperança conta os de Santa Rita | `productFiscalDemo.ts`, `managementStructureDemo.ts` |
| PF9-11 | **Dono** | Quem não tem `issue_edit` (Contador, Faturista) vê o checklist sem ações e, no assistente, só o aviso com o atalho para o checklist | `FiscalSetupWizard.tsx`, `FiscalSetupChecklist.tsx` |
| PF9-12 | **Dono** | "Novo" sempre começa outro emissor; a implantação parada no meio volta pelo aviso "Continuar" e pelo seletor; sem parâmetro, o assistente abre a última mexida | `FiscalSetupWizard.tsx`, `fiscalSetupDemo.ts` |
| PF9-13 | Revisável | Os textos do fluxo "Implantação fiscal" dos Primeiros passos ficam só em PT, como os outros fluxos do `flows.ts` | `src/components/GuidedTour/flows.ts` |
| PF9-14 | **Dono** | As atividades da fazenda e o pacote aceito são do contratante: o segundo emissor encontra as atividades já marcadas e as Operações aceitas como "Já criada"; aceitar de novo não apaga nem repete Operação | `fiscalSetupDemo.ts` |
| PF9-15 | **Dono** | O primeiro emissor do contratante novo vem preenchido com o titular (nome, nome da fazenda, CPF, UF e município), menos a inscrição estadual | `fiscalSetupDemo.ts` (`holder`), `IssuerStep.tsx` |
| PF9-16 | Revisável (backend) | O convite ao contador só grava nome e e-mail no contratante e no emissor; o e-mail e o acesso de consulta ficam com a API e com os perfis (F10) | `issuersDemo.ts` (`demoInviteAccountant`), `AccountantStep.tsx` |

## O que mudou

**Igual ao front oficial (29/12/2026):** `implantacao/IssuerStep.tsx` (com `IssuerContactFields` e
`IssuerPisCofinsFields`), `TestInvoiceStep.tsx`, `src/utils/fiscalSetupChecklist.ts` (`setupIssuerErrors`,
`setupStateRegistration`, `setupRegistrationDiffers`; portável), `fiscalSetupService.ts`, `fiscalSetupDemo.ts` e
`languageFiscalSetup.ts` nos 3 idiomas.

| Tela | O que a pessoa vê |
|---|---|
| Assistente de implantação | `FormContainer` com o seletor do emissor (`Select`) e "Ver checklist"; `StepIndicator` (rótulo abaixo, etapas feitas); `StepHeader` em cada passo; `StepBody`/`StepFooter` ("Sair" no passo 1, "Voltar", "Continuar" e "Concluir"); aviso de retomada e recusas pela C-16 (`BlockNotice`); "Começada por" e "Última alteração por"; tela final pela C-08 (`GuidedEmptyState`); erro de leitura pelo `QueryErrorState` |
| Passos 1 a 7 | `FormSection`, `Input`, `MaskedInput`, `Select`, `ToggleCard` (emite ou não, atividades, escolha do contador), `FileUpload`, `Checkbox` e `Badge` (pacote), `HintIcon`, `ViewField` (nota de teste), C-09 `EnvironmentBanner` (passos 6 e 7), painel de ativação do emissor com a C-05 reforçada e a C-16 (passo 7) |
| Checklist | Desde 07/12/2026 (leitura fácil): `FormContainer` com "Abrir o assistente" (secundário); `ChecklistProgress` (o que falta, "N de M itens feitos" e barra); `ChecklistGroup` "Obrigatórios para emitir nota" e "Recomendados" com `ChecklistTaskRow` (número, "Próximo passo" no primeiro, área, detalhes, "Resolver" e "Não se aplica"); `AdvancedSection` recolhida para "Já feito" e "Não se aplica", com `ChecklistDoneRow` (ícone com o nome da situação, área, motivo e "Voltar a valer"); diálogo (`CustomDialog`) com `Textarea` do motivo ou o bloqueio (C-16) com "Resolver"; `QueryErrorState`. ~~`ProgressRing`; uma `FormSection` por área; `StatusTag` da situação; `Badge` Obrigatório/Recomendado~~ (até 03/12/2026) |
| Emissores NFe | "Ver checklist" no cabeçalho; "Novo" e estado vazio abrindo o assistente ([emissores.md](emissores.md)) |
| Primeiros passos | Fluxo "Implantação fiscal" ([onboarding-tour.md](onboarding-tour.md)) |

- **Telas novas (não portar):** `src/pages/CadastrosBase/Emissores/prototype/implantacao/` — `FiscalSetupWizard.tsx`,
  `FiscalSetupChecklist.tsx`, `IssuerStep.tsx`, `CertificateStep.tsx`, `ActivitiesStep.tsx`, `PackageStep.tsx`,
  `AccountantStep.tsx`, `TestInvoiceStep.tsx`, `ProductionStep.tsx` e `setupShared.ts` (contrato do passo com o
  rodapé, troca de `{chave}`, datas, recusa da API).
- **Telas alteradas (não portar):** `EmissoresList.tsx` ("Ver checklist"; "Novo" e estado vazio com `?novo=1`) e
  `IssuerActivationPanel.tsx` (prop `onIssueTest`).
- **Rotas (só com a flag):** `src/router/index.tsx` — `/cadastros-base/emissores/implantacao` e
  `/cadastros-base/emissores/checklist`, antes de `/:issuerUuid`, com `issue_view` (quem só consulta entra e fica em
  leitura). Nenhum item novo no menu.
- **Primeiros passos (não portar):** `src/components/GuidedTour/flows.ts` — fluxo `fiscal-setup` (só com a flag),
  com as marcas `data-tour="fiscal-setup-wizard"` + `data-tour-step` no assistente e `data-tour="fiscal-checklist"` no
  checklist.
- **Regras puras (portáveis, com testes):** `src/utils/fiscalSetupChecklist.ts` (os sete passos e a ordem, passo 1,
  certificado e séries, contador, checklist por área com obrigatórios, situação, percentual e destino do "Resolver",
  "não se aplica") e `src/utils/activityToOperations.ts` (atividades, não suportadas, sugestão do pacote pela
  prontidão no regime, seleção mínima). Reaproveitam `documentNumberRules.ts` e `issuerActivation.ts` (F4).
- **Kit (portável):** `StepIndicator` com `isStepDone` e `labelPlacement` (aditivos, teste novo) e `FileUpload` com o
  erro uma vez só ([kit-fiscal.md](kit-fiscal.md)).
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/fiscalSetupService.ts` (rotas, leitura,
  gravação de cada passo, checklist) e `fiscalSetupTexts.ts` (monta os textos das regras puras pelo i18n, os mesmos
  do simulador).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/fiscalSetupDemo.ts` (rotas `/prototype/fiscal-setup`:
  leitura, `/issuer`, `/certificate/verify`, `/certificate`, `/activities`, `/package`, `/package/selection`,
  `/package/accept`, `/accountant`, `/test-invoice`, `/step`, `/finish`, `/checklist` e
  `/checklist/:item/not-applicable`) com `fiscalSetupDemo.test.ts`; `demoTenant.ts` (contratante de demonstração).
  Acréscimos: `issuersDemo.ts`, `nfeDemo.ts` (nota de teste e rejeição `issuer_ie`), `noteMessagesDemo.ts`,
  `fiscalOperationsDemo.ts`, `operationFiscalDemo.ts`, `operationPackageData.ts`, `managementStructureDemo.ts`
  (`demoCategoriesNeedingDre`, `demoCentersReceivingAppointment`), `productFiscalDemo.ts` e `index.ts` (registro
  atrás da flag). Dados fictícios: CPF 315.842.796-64 e inscrição 13145896201 inventados, e-mails `.test`.
- **Login de demonstração (não portar):** `src/services/v2/Auth/dev-demo-profiles.ts` (perfil `implantacao`, com
  contratante e tutorial) e `dev-auth-bypass.ts` (grava o contratante e liga os Primeiros passos ao entrar; tira ao
  sair), com o teste.
- **Textos:** módulo novo `fiscalSetup` (`languageFiscalSetup.ts` nos 3 idiomas, tipo `module-fiscal-setup`,
  registrado nos 3 índices e em `@types/language/index.d.ts`); `nfeEmission.rejection` com `issuer_ie` (3 idiomas e
  tipo).

## Como validar

`yarn dev` com `VITE_DEV_MOCKS=true`; login `implantacao@cerne-demo.test` (qualquer senha). O simulador volta ao
começo quando a página é recarregada.

1. Cadastros Base › Fiscais › Emissores NFe: lista vazia; o estado vazio (ou "Novo") abre o assistente no passo 1, com
   os dados do titular. Sem responder "Vai emitir nota?", "Continuar" recusa no campo.
2. Passo 1: "Sim, vou emitir", regime normal, inscrição `13145896210` (errada de propósito), Continuar. (29/12/2026) Sem
   endereço ou sem as alíquotas de PIS e COFINS, cada campo acusa; preencha e continue.
3. Passo 2: enviar um arquivo com "vencido" no nome (ex.: `certificado-vencido.pfx`) e uma senha: "O certificado venceu
   em …" e o passo não avança. Trocar por `certificado.pfx`, verificar e continuar.
4. Passo 3: marcar "Vende a produção", "Compra insumos", "Exporta" e "Vende com substituição tributária": o aviso do
   que o Cerne não emite aparece.
5. Passo 4: as Operações vêm marcadas com "Para: …"; desmarcar uma; "Sair". Voltar por Emissores › Novo: o aviso
   "A implantação de … parou no passo 4" com "Continuar" retoma o passo 4 com a mesma seleção. Continuar cria as
   Operações e as mensagens ligadas.
6. Passo 5: "Convidar o contador" sem e-mail recusa no campo; com nome e e-mail `.test`, segue.
7. Passo 6: "Emitir nota de teste" é rejeitada pela inscrição do emissor, com "Corrigir no passo 1". Corrigir para
   `13145896201`, voltar ao passo 6 e "Emitir de novo": autorizada.
8. Passo 7: "Concluir" antes de ativar recusa; "Ativar produção" pede o motivo e a caixa de leitura; depois,
   "Concluir" mostra "Emissor pronto para emitir".
9. "Ver checklist": em cima, "Faltam N itens" com a barra; os obrigatórios que faltam vêm antes dos recomendados,
   numerados, e o primeiro diz "Próximo passo" com "Resolver" cheio; "Já feito" e "Não se aplica" abrem e fecham.
   Num item recomendado pendente, "Não se aplica" sem motivo recusa no campo e com motivo leva o item para "Não se
   aplica" com "Motivo: … · marcado por … em …"; "Voltar a valer" devolve o item à lista; o "Resolver" de "Produtos
   com dados fiscais" abre Produtos. Item obrigatório: o diálogo mostra o bloqueio com "Resolver". Com os dois menus
   abertos em 768 px, os botões descem para baixo do texto sem espremer o título.
10. "Configurar outro emissor" › "Não vou emitir nota agora": "Implantação registrada"; o seletor mostra os dois.
11. Entrar com `contador@cerne-demo.test` ou `faturista@cerne-demo.test`: checklist sem ações; o assistente mostra só o
    aviso e o atalho. Com `responsavel.fiscal@cerne-demo.test`: assistente liberado, sem "Não se aplica".
12. Primeiros passos (ícone de ajuda, login de implantação): "Implantação fiscal" › Começar acompanha os passos.
13. Com `VITE_FISCAL_PROTOTYPE=false`: "Novo" abre o cadastro de produção e as duas rotas não existem.

Testes: `npx vitest run src/utils/fiscalSetupChecklist.test.ts src/utils/activityToOperations.test.ts
src/mocks/dev-api/handlers/fiscalSetupDemo.test.ts src/components/ui/StepIndicator.test.tsx
src/services/v2/Auth/dev-demo-profiles.test.ts` (42 testes), `src/components/ui/SetupChecklist.test.tsx` e
`src/pages/CadastrosBase/Emissores/prototype/implantacao/FiscalSetupChecklist.test.tsx` (13, leitura fácil) e os dos simuladores tocados e do kit (`issuersDemo`,
`nfeDemo`, `noteMessagesDemo`, `operationFiscalDemo`, `managementStructureDemo`, `productFiscalDemo`,
`src/components/ui`, `src/components/Form`): 23 arquivos e 222 testes passando, e `npx tsc --noEmit -p .` vazio,
verificados em 03/12/2026.

Conferido no navegador em 03/12/2026 (flag ligada, 1366 px): passos 1 a 10; no passo 11, o Contador (checklist sem
ações e assistente em leitura), a Faturista (checklist sem ações) e o aviso de retomada pelo "Novo" com a Responsável
fiscal; o início do passo 12 (até o passo 3 do assistente). Na rodada final fiscal (03/12/2026): o assistente com a
Faturista (só o aviso e o atalho "Ver checklist"), a Responsável fiscal com o assistente liberado e o checklist sem "Não
se aplica", o checklist chegando a 100% com "Configuração completa" (três itens marcados como "não se aplica", com
motivo), o resto do fluxo dos Primeiros passos e "Ver a nota" (abre a nota numa aba nova; ver "A fazer"). Não
conferidos no navegador: o erro de leitura do checklist (só pelo código); o passo 13 (flag desligada) só em parte (o
endereço do assistente abre o cadastro de produção); o tempo de 15 minutos da T-02 e da H-03 (pede teste com usuários).

## A fazer

- [ ] **Dono:** decidir o lugar da implantação no menu (D-14; PF9-4). ~~O cartão "Configuração fiscal incompleta" no
  Início (PF9-5)~~ decidido e feito em 07/12/2026.
- [x] **Front (07/12/2026):** fazenda no passo do emissor; cartão "Configuração fiscal incompleta" no Início.
- [ ] **Front (navegador):** com `implantacao@cerne-demo.test`, o passo 1 pede a fazenda ao escolher "Vou emitir" e
  recusa sem ela; depois do passo 1, o Início mostra o cartão com o número de itens e "Ver o que falta" abre o
  checklist; com o checklist completo, o cartão some.
- [ ] **Front (navegador):** conferir o passo 1 com endereço, PIS e COFINS (29/12/2026).
- [ ] **Produto:** medir a H-03 e o critério de 15 minutos da T-02 com administradores novos (roteiro U-01).
- [ ] **Backend:** progresso da implantação por emissor (passo atual, quem começou e quem mexeu); leitura e validade do
  certificado real, sem guardar a senha; atividades do contratante e aceite do pacote (cria Operações e mensagens
  ligadas, sem repetir); convite ao contador com acesso de consulta; nota de teste em homologação pela SEFAZ;
  situação do checklist calculada na API, com o "não se aplica" (motivo, autor, data) e a permissão do administrador.
- [ ] **Especialista fiscal:** o mapa atividades → Operações e mensagens do pacote (PF9-2).
- [ ] **Financeiro:** a nota de teste sem título a receber (PF9-7) e os itens da estrutura gerencial como recomendados
  (PF9-8).
- [x] **Front (protótipo):** conferir no navegador o resto do fluxo dos Primeiros passos e o checklist em 100% (rodada
  final fiscal, 03/12/2026).
- [ ] **Front (protótipo, não portar):** "Ver a nota" abre a nota numa aba nova, onde o simulador em memória não tem a
  nota de teste (na mesma aba ela abre certo). Limitação do simulador; com a API, a aba nova lê a nota normalmente.

Testes (07/12/2026): `npx vitest run src/utils/fiscalDecisions0712.test.ts src/utils/fiscalSetupChecklist.test.ts
src/mocks/dev-api/handlers/fiscalSetupDemo.test.ts` (regra do cartão e fazenda no passo do emissor).

**Pendências de decisão:** PF9-3, PF9-4, PF9-11, PF9-12, PF9-14, PF9-15 e PF9-18 (dono; ~~PF9-5 e PF9-9~~ decididas em
07/12/2026); Central de configurações (D-14, item 2 da análise: registrada, não implementada); PF9-2 (especialista
fiscal); PF9-7 e PF9-8 (financeiro); as demais (PF9-1, PF9-6, PF9-10, PF9-13 e PF9-16) são revisáveis.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F9 fiscal) | Doc novo: assistente de implantação fiscal (sete passos, progresso por emissor, "não vou emitir", certificado vencido recusado, atividades → Operações sugeridas, contador, nota de teste rejeitada e autorizada, ativação da produção) e checklist da configuração (áreas, situação, consequência, "Resolver", "não se aplica"), entradas por Emissores, checklist e Primeiros passos, simulador do contratante novo e premissas PF9-1 a PF9-16 |
| 03/12/2026 | (commit da rodada final fiscal) | Assistente em tela estreita: a linha das sete etapas não sobrepõe os rótulos (rola na horizontal; `StepIndicator` do kit); com o diálogo "Ativar produção" aberto, o balão do tutorial some até o diálogo fechar (`guided-tour.css`); painel dos Primeiros passos com rolagem por dentro em 768 px (`TourHelper.tsx`); passo do tutorial com o texto "Cadastros Base" (`flows.ts`); Faturista, Responsável fiscal, checklist em 100% e "Ver a nota" conferidos no navegador |
| 07/12/2026 | — | Checklist em leitura fácil: resumo com "Faltam N itens" e barra; o que falta primeiro, numerado (obrigatórios antes), com o próximo passo destacado e uma ação principal por item; "Já feito" e "Não se aplica" recolhidos; texto de 16 px ou maior e escuro; motivo com "marcado por"; peças novas do kit em `SetupChecklist.tsx` e testes da tela e do kit |
| 07/12/2026 | (a commitar) | Decisões do dono sobre a análise do protótipo: fazenda obrigatória no passo do emissor para quem emite (PF9-9 riscada; `setupIssuerErrors` com `farm_uuid`; o emissor nasce com a fazenda vinculada) e cartão "Configuração fiscal incompleta" no Início (PF9-5 decidida; `FiscalSetupHomeCard.tsx`, `setupHomeCard`); premissas PF9-17 e PF9-18 |
| 30/12/2026 | (a commitar) | Passo do emissor igual ao do front oficial (decisão de 29/12/2026): endereço, PIS e COFINS obrigatórios, inscrição que herda a da fazenda, aviso do Simples e próximo número em produção |
