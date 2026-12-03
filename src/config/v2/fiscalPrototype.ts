// src/config/v2/fiscalPrototype.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (fila de produção F1 a F10, 02/12/2026; não portar). Liga o que as ondas fiscais criam ou
// mudam nas telas (kit fiscal em uso, busca de itens pelo tipo de produto, exportação dos Tipos de operação,
// glossário "O que significa?", usuários de demonstração por perfil, catálogos fiscais e registro de
// alterações de demonstração). Ver `docs/ux/funcionalidades/fiscal-fila-de-producao.md` e `kit-fiscal.md`.
//
// Depende do protótipo da Ordem de compra (o fiscal usa as Operações e a Ordem, que estão nele): só liga
// quando `PURCHASE_ORDER_PROTOTYPE` está ligado e pode ser desligado sozinho com `VITE_FISCAL_PROTOTYPE=false`
// (Suprimentos continua ligado). Desligado, toda tela fica exatamente como antes da F1.
// -----------------------------------------------------------------------------

import { PURCHASE_ORDER_PROTOTYPE } from '@/config/v2/purchaseOrderPrototype';

export const FISCAL_PROTOTYPE = PURCHASE_ORDER_PROTOTYPE && import.meta.env.VITE_FISCAL_PROTOTYPE !== 'false';
