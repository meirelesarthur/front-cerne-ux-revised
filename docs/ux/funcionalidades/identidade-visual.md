# Identidade visual (white-label: marca do cliente no Cerne)

Atualizado em 09/12/2026 · Status: protótipo (não portar)

Relacionados: [login.md](login.md) (o login usa a marca só em endereço de parceiro, desde 09/12/2026), [contratacao-plano.md](contratacao-plano.md)
(a marca própria pode virar adicional de plano — pendente de decisão)

> Frente de pesquisa aberta em 08/12/2026: a diretoria cogita deixar cada cliente rodar o Cerne com a própria marca
> (logos, cores e fonte), possivelmente com domínio e servidor próprios. Esta tela existe para **ver e lapidar a
> ideia** dentro do sistema real. Não há API: a marca fica gravada só no navegador.

## Regras vigentes

- **08/12/2026 — Onde fica:** menu **Configurações › Empresa e acesso › Identidade visual** (`cfg-idv`; grupo do menu por processo desde 09/12/2026), rota
  `/configuracoes/identidade-visual`, mesma permissão da Configuração (`config_view`).
- **08/12/2026 — O que o cliente escolhe:** três logos (completo para fundo claro, para fundo escuro e símbolo do
  menu recolhido; SVG, PNG ou WebP até 300 KB), **cor de marca** (5 paletas prontas ou um código de cor próprio),
  **cor de destaque** (4 opções), **tom do fundo** (Neutro, Quente ou Frio), **fonte** (Outfit, Inter, Nunito Sans,
  IBM Plex Sans ou Lato) e **nome exibido**.
- **08/12/2026 — O que fica travado:** as cores de situação (aprovada, pendente, cancelada, erro), o layout, os
  tamanhos e os espaçamentos. O fundo só aceita tons neutros: cor livre no fundo prejudica tabelas e campos.
- **08/12/2026 — Contraste:** a tela calcula o contraste do texto branco sobre a cor de marca e avisa abaixo de
  4,5:1. O próprio verde da Cerne (#059669) dá 3,8:1 e recebe o aviso.
- **08/12/2026 — Rascunho e aplicação:** as escolhas ficam num rascunho com pré-visualização (Sistema e Login).
  **Aplicar ao sistema** troca o tema do app inteiro na hora, sem recarregar. **Descartar alterações** volta ao que
  está aplicado; **Restaurar padrão Cerne** apaga a marca.
- **09/12/2026 — Parceiro pelo endereço (simulação):** o mesmo front abre com a marca de cada parceiro conforme o
  endereço, **já na tela de login**. Ordem de leitura: (1) primeiro pedaço do endereço (`parceiro1.localhost`,
  `parceiro1.cerne.test`); (2) `?parceiro=parceiro1` no endereço, para o deploy de revisão, que tem um endereço só
  (a escolha vale para a aba inteira; `?parceiro=cerne` volta ao padrão); (3) nada disso: marca da Cerne.
- **09/12/2026 — Três parceiros fictícios** (`parceiro1`, `parceiro2`, `parceiro3`), com nome, cor, tom de fundo,
  fonte e logos gerados no próprio arquivo de configuração. Nenhum é cliente real.
- **09/12/2026 — Marca do parceiro é o ponto de partida do endereço:** o que for personalizado em Identidade visual
  fica guardado à parte por parceiro, e **Restaurar padrão** volta para a marca do parceiro (não para a da Cerne).
- **09/12/2026 — No login de parceiro mudam:** o logo, a cor do painel da esquerda, a cor de destaque do texto, o
  nome em "Novo no ...?" e nos termos, e o título da aba do navegador. Fotos, frases e números do painel não mudam.

## O que mudou

- **Tela nova** `src/pages/Configuracoes/IdentidadeVisual/index.tsx`: `FormContainer` com o selo de situação no topo
  (`StatusTag`: Padrão Cerne, Marca própria ou Alterações não aplicadas) e rodapé com as três ações; áreas em
  `SettingsPanel`/`SettingsPanelCard`; tom do fundo e abas da pré-visualização em `SegmentedControl`; explicações em
  `HintIcon`.
- **Pré-visualização** `src/pages/Configuracoes/IdentidadeVisual/BrandPreview.tsx`: miniatura do Cerne (menu, lista de
  Ordens de compra, campo em foco) e do login com as cores do rascunho.
- **Kit (novos, portáveis):** `src/components/ui/ColorSwatchPicker.tsx` (escolha de cor por amostras, `radiogroup`) e
  `src/components/ui/LogoUploadField.tsx` (envio de imagem com pré-visualização no fundo certo; uma linha por logo:
  caixa de 128×82 px à esquerda, nome, legenda e botões à direita, na mesma altura da caixa; "Remover" só com ícone
  e dica, para caber na coluna de 400 px).
- **Tema em tempo de execução** (`src/contexts/ThemeContext/index.tsx` + `src/config/v2/brandTheme.ts`): com marca
  aplicada, o `createSystem` recebe as escalas `green`, `blue` e `brand` geradas da cor escolhida (mesmo deslocamento
  de `blue` de `color-tokens.ts`), a fonte em `fonts.body`/`fonts.heading` e os tokens semânticos que guardam o verde
  fixo (`focusGlow`, `sidebarItemActiveBG`, `sidebarItemActiveText` e, no escuro, `selectedBG`, `selectedChipBG`,
  `summaryNoteBG`, `loginButtonPrimary`, `headerModuleActiveColor`). O tom do fundo troca `bodyBackground` e
  `contentOuterBG` só no tema claro. Fonte que não é a Outfit é carregada do Google Fonts sob demanda.
- **Logos:** `src/components/Layout/NavRail.tsx` e `src/hooks/useBrandLogo.ts` usam os logos do cliente quando
  existem; sem arquivo, vale o da Cerne.
- **Textos:** módulo `identidadeVisual` em `src/constants/languages/language{PtBr,EnUs,EsEs}/languageIdentidadeVisual.ts`
  e tipo em `src/@types/language/module-identidade-visual/`.
- **Menu e rota:** `src/config/v2/navigationTree.ts`, `src/config/v2/menuLayout.ts` (lugar no menu por processo), `src/config/v2/navigationPermissions.ts`, `src/router/index.tsx`.
- **Parceiro pelo endereço** `src/config/v2/brandPartners.ts` (novo): mapa dos parceiros fictícios, logos em SVG
  gerados no código e `resolvePartnerSlug` (endereço, depois `?parceiro=`, depois a aba). `src/contexts/ThemeContext/index.tsx`
  parte da marca do parceiro e expõe `partnerBrand`; `src/config/v2/brandTheme.ts` guarda a personalização por parceiro
  e ganhou `rgbaString`; `src/pages/Login/index.tsx` usa logo, nome e cor do parceiro no painel.
  Não precisou mexer no `vite.config.ts`: o Vite 5.2.6 deste projeto não bloqueia endereços (a opção `allowedHosts`
  só existe a partir do 5.4.12) e o servidor já sobe com `host: true`.

## Como validar

1. Abra `/configuracoes/identidade-visual` (menu Configurações › Empresa e acesso › Identidade visual).
2. Escolha **Azul**, fundo **Frio** e fonte **Inter**: a pré-visualização muda e o selo vira "Alterações não aplicadas".
3. Confira o aviso de contraste: Verde Cerne mostra 3,8:1 em vermelho; Azul mostra 6,7:1 em verde.
4. **Aplicar ao sistema**: o menu ativo, os botões, a paginação, a fonte e o fundo mudam em todas as telas (ex.:
   Configurações › Aplicativos). Recarregue a página: a marca continua.
5. Envie um logo (SVG ou PNG até 300 KB) e aplique: ele aparece no menu lateral; recolha o menu para ver o símbolo.
6. **Restaurar padrão Cerne** volta tudo ao verde e à Outfit.
7. Tipos: `npx tsc --noEmit -p .` sem erros.

Parceiro pelo endereço (com `yarn dev`, porta 5173):

1. Abra `http://parceiro1.localhost:5173/login`, depois `parceiro2` e `parceiro3`: cada um mostra logo, cor e nome
   próprios no login. Os navegadores resolvem `*.localhost` sozinhos; não precisa editar o arquivo `hosts`.
2. Entre no sistema: menu, botões, fonte e fundo seguem a marca do parceiro; o título da aba é o nome dele.
3. Abra `http://localhost:5173/login`: marca da Cerne. Com `?parceiro=parceiro3` no fim, marca do parceiro 3; com
   `?parceiro=cerne`, volta ao padrão.
4. Para usar `parceiro1.cerne.test` (ou abrir de outro aparelho da rede), aí sim é preciso o arquivo `hosts`
   apontando o nome para a máquina que roda o front.
5. Teste automático: `npx vitest run src/config/v2/brandPartners.test.ts`.

## A fazer

- [ ] (backend) Guardar a marca por cliente na API — candidato: `TenantParameter` do GB.Cerne.Api (chave/valor por
  tenant), com os logos num armazenamento de arquivos, não em base64.
- [ ] (front) Ler a marca da API no carregamento e, se houver domínio próprio, antes do login (tela de login, título da
  aba e favicon com o nome e o símbolo do cliente).
- [ ] (front) Tirar o verde fixo que sobrou: sombra `brand` em `chakra.config.ts`, `chart.series.0`, `planPro`,
  `SplashScreen` (texto "GB CERNE") e login.
- [ ] (front) Separar "sucesso" de "marca": hoje parte da UI usa `green.*` para situação de sucesso, e essa escala
  vira a cor do cliente (um cliente vinho teria "Aprovada" vinho).
- [ ] (front) Decidir onde a **cor de destaque** entra no app (hoje só aparece na pré-visualização).
- [ ] (produto) Levar a marca para e-mails, PDFs (pedido, ordem de compra) e app mobile.

**Pendências de decisão**

- Quem edita a marca: só a equipe GB (console interno) ou também o administrador do cliente.
- Um servidor por cliente é exigência de contrato ou só a forma atual de pensar.
- Domínio: subdomínio da Cerne ou domínio do cliente.
- Marca própria é adicional pago ou faz parte de um plano.
- Aparece "Tecnologia Cerne" no login do cliente.
- [ ] (backend) Descobrir o tenant pelo endereço e devolver a marca **antes do login** (rota pública).
- [ ] (backend) Aceitar os endereços dos parceiros no CORS e nos domínios de sessão (cookie).
- [ ] (infra) Domínio por parceiro no deploy (certificado e DNS); hoje o deploy de revisão só simula com `?parceiro=`.
- [ ] (front) Ícone da aba (favicon) e nome do aplicativo instalado (PWA) por parceiro.
- [ ] (front) Telas de recuperar senha, nova senha e verificação em duas etapas com a marca do parceiro.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 08/12/2026 | — | Tela, pré-visualização, tema em tempo de execução, logos no menu e textos nos 3 idiomas. |
| 09/12/2026 | — | Logos em linhas (caixa à esquerda, textos e botões à direita) para alinhar no pixel; "Remover" vira botão só com ícone. |
| 09/12/2026 | (este commit) | Tela entra no menu por processo, em Configurações › Empresa e acesso, com descrição e apelidos de busca nos 3 idiomas. |
| 09/12/2026 | (este commit) | Parceiro pelo endereço: três parceiros fictícios, marca no login e no sistema por `parceiroN.localhost` ou `?parceiro=`. |
