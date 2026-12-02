// src/pages/BaseRegistrations/ServiceExpenses/serviceExpenseRoutes.ts
// -----------------------------------------------------------------------------
// Caminho do cadastro de Despesas de Serviço (ServiceExpense, o antigo Gerais › "Serviços").
//
// No front oficial (esteira 115, UT-001006) o caminho é `/cadastros-base/despesas-de-servico`, porque
// `/cadastros-base/servicos` passou a ser o cadastro de Serviços (ex-Atividades). Neste repo, os Serviços
// novos ainda são protótipo: com `PURCHASE_ORDER_PROTOTYPE` ligado, o caminho é o do oficial; desligado,
// segue o de antes (sem colisão). Ao portar, use só o caminho do oficial.
// -----------------------------------------------------------------------------

import { PURCHASE_ORDER_PROTOTYPE } from '@/config/v2/purchaseOrderPrototype';

export const SERVICE_EXPENSES_ROUTE = PURCHASE_ORDER_PROTOTYPE
  ? '/cadastros-base/despesas-de-servico'
  : '/cadastros-base/servicos';
