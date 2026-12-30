// src/@types/language/module-note-messages/index.ts
// -----------------------------------------------------------------------------
// Textos das MENSAGENS DA NOTA (T-08, ESP-09, ESP-13; onda F5 da fila fiscal, 03/12/2026). Protótipo (não portar
// enquanto a API não existir): no protótipo, a tela substitui as "Informações Complementares". As recusas
// (`errors`) são as mesmas do simulador (`mocks/dev-api/handlers/noteMessagesDemo.ts`), que usa o PT-BR.
// 29/12/2026: textos iguais aos do front oficial; a fonte do tipo é o arquivo PT-BR (EN e ES seguem a mesma forma).
// -----------------------------------------------------------------------------

import type { languageNoteMessages } from '@/constants/languages/languagePtBr/languageNoteMessages';

export type ModuleNoteMessages = typeof languageNoteMessages;
