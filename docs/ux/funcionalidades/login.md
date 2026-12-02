# Login

Atualizado em 26/10/2026 · Status: feito
Relacionados: [onboarding-criar-conta.md](onboarding-criar-conta.md)

## Regras vigentes

- Carrossel e marca seguem o DS (referência: `cerne/src/pages/Login.tsx`).
- O carrossel tem os 5 slides do DS (café, gado, confinamento, plantation, soja), com vídeo e texto; fonte única em `slides.ts`.
- O slide troca a cada 8 s, como no DS.
- A logo é a oficial horizontal (`Logo-white.svg`).
- "Entrar com Google" fica desabilitado, com "Em breve", até existir a integração (antes entrava com usuário de demonstração, sugerindo um login que não existe).
- Título do slide em 3 linhas, com o destaque no mesmo tamanho do texto.

## O que mudou

**Onde fica:** rota `/login` · código `src/pages/Login/index.tsx`, `src/pages/Login/slides.ts`.

**Carrossel e marca (UX-login-001, 26/10/2026)**
- Vídeos e textos dos 5 slides do DS (café, gado, confinamento, plantation, soja) no lugar do acervo antigo (agricultura/apicultura/avicultura/ovicultura/piscicultura). Fonte única em `slides.ts`.
- Troca de slide a cada 8 s (era 5 s), como no DS.
- Logo oficial horizontal (`Logo-white.svg`) no lugar do escudo desenhado à mão.
- Entrar com Google desabilitado ("Em breve"): antes entrava com usuário de demonstração, sugerindo um login que não existe.
- Título do slide em 3 linhas, com o destaque no mesmo tamanho do texto.

## Como validar

1. Abrir `/login`.
2. Conferir os 5 slides (café, gado, confinamento, plantation, soja) trocando a cada 8 s, a logo horizontal e o título do slide em 3 linhas.
3. Conferir que "Entrar com Google" aparece desabilitado com "Em breve".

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
