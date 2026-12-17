# Login

Atualizado em 17/12/2026 · Status: feito
Relacionados: [onboarding-criar-conta.md](onboarding-criar-conta.md)

## Regras vigentes

- Carrossel e marca seguem o DS (referência: `cerne/src/pages/Login.tsx`).
- O carrossel tem os 5 slides do DS (café, gado, confinamento, plantation, soja), com vídeo e texto; fonte única em `slides.ts`.
- O slide troca a cada 8 s, como no DS.
- A logo é a oficial horizontal (`Logo-white.svg`).
- "Entrar com Google" fica desabilitado, com "Em breve", até existir a integração (antes entrava com usuário de demonstração, sugerindo um login que não existe).
- Título do slide em 3 linhas, com o destaque no mesmo tamanho do texto.
- Quem abre um link de tela sem estar logado vê o login e, ao entrar, vai para a tela do link, com os parâmetros da URL (17/12/2026). Sem link, vai para a Home.
- Deploy de revisão (modo demo, não portar), decisão do dono em 17/12/2026: link direto abre a tela sem passar pelo login, com o usuário de demonstração padrão. Quem clicou em Sair volta a ver o login até entrar de novo.

## O que mudou

**Onde fica:** rota `/login` · código `src/pages/Login/index.tsx`, `src/pages/Login/slides.ts`.

**Carrossel e marca (UX-login-001, 26/10/2026)**
- Vídeos e textos dos 5 slides do DS (café, gado, confinamento, plantation, soja) no lugar do acervo antigo (agricultura/apicultura/avicultura/ovicultura/piscicultura). Fonte única em `slides.ts`.
- Troca de slide a cada 8 s (era 5 s), como no DS.
- Logo oficial horizontal (`Logo-white.svg`) no lugar do escudo desenhado à mão.
- Entrar com Google desabilitado ("Em breve"): antes entrava com usuário de demonstração, sugerindo um login que não existe.
- Título do slide em 3 linhas, com o destaque no mesmo tamanho do texto.

**Volta para a tela do link e entrada direta no modo demo (17/12/2026)**
- `PublicRoute` leva à rota guardada pelo `PrivateRoute` com a query e o hash, não só o caminho (`src/components/PublicRoute.tsx`).
- No modo demo, a verificação de sessão cria a sessão de demonstração quando não há uma e a pessoa não saiu de propósito. Sair grava essa marca (`src/services/v2/Auth/dev-auth-bypass.ts`, não portar).
- Comentário do Login corrigido: o `signIn` não navega, quem leva à tela é o `PublicRoute` (`src/pages/Login/index.tsx`).

## Como validar

1. Abrir `/login`.
2. Conferir os 5 slides (café, gado, confinamento, plantation, soja) trocando a cada 8 s, a logo horizontal e o título do slide em 3 linhas.
3. Conferir que "Entrar com Google" aparece desabilitado com "Em breve".

4. Sem sessão, abrir `/administrativo/ordens-de-compra/parametros/alcadas?aba=x`, entrar e conferir que a tela abre com a mesma URL.
5. No build de revisão (`vite build`, modo demo), com o navegador limpo, abrir um link de tela e conferir que abre sem login. Clicar em Sair, abrir o link de novo e conferir que pede o login.

Testes automáticos: —

## A fazer

### Pendências de decisão
Itens do DS não portados:
- [ ] Imagem `default-bg.jpg` como poster — tem 11 MB; precisa de versão otimizada antes de entrar no repositório.
- [ ] Bloqueio após 5 tentativas — o bloqueio real é do backend; no DS é simulado.
- [ ] Modal "Esqueci a senha" — o front já tem a página `/forgot-password`.
- [ ] Título "Bem-vindo de volta" com e-mail salvo — o texto vem do `languageGB`; alinhar com o time de textos.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 26/10/2026 | c882b7e | UX-login-001 · Carrossel, vídeos e marca do DS; Google desabilitado até existir integração. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
| 17/12/2026 | — | Login volta para a tela do link com a URL inteira; no modo demo o link abre direto, sem login. |
