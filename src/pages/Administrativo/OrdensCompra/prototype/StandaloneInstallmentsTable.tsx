// src/pages/Administrativo/OrdensCompra/prototype/StandaloneInstallmentsTable.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (reunião de Suprimentos de 01/12/2026, Onda 5) — PARCELAS EM TABELA
// na Ordem avulsa, como as condições de pagamento da cotação pública
// (`Public/RequestQuotation/RequestQuotationPublicPaymentRow.tsx`): `SimpleTable`
// com edição na própria linha (vencimento e valor). As parcelas nascem iguais
// (nº, 1º vencimento e intervalo) e podem ser ajustadas; "Recalcular parcelas"
// volta às iguais. Embaixo, a conferência "soma das parcelas × total" — o
// mesmo `PaymentCheckBanner` da aba Pagamento do detalhe. Regras em
// `standaloneOrder.ts` (com teste).
// -----------------------------------------------------------------------------

import { Box, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { SimpleTable, type SimpleTableRow } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { PaymentCheckBanner } from '../../Solicitacao/prototype/PrototypeFinancePanels';
import type { paymentCheck } from '../../Solicitacao/prototype/prototypeFields';
import { RequestTabEmpty, RequestTabHeader } from '../../Solicitacao/RequestTabParts';

import { editInstallment, type InstallmentRow } from './standaloneOrder';

export interface StandaloneInstallmentsTableProps {
  rows: InstallmentRow[];
  /** As parcelas foram ajustadas à mão (mostra "Recalcular parcelas"). */
  edited: boolean;
  check: ReturnType<typeof paymentCheck>;
  onChange: (rows: InstallmentRow[]) => void;
  onRecalculate: () => void;
}

export function StandaloneInstallmentsTable({ rows, edited, check, onChange, onRecalculate }: StandaloneInstallmentsTableProps) {
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const text = proto.purchaseOrder;
  const payment = proto.payment;

  const tableRows: SimpleTableRow[] = rows.map((row) => ({
    key: String(row.seq),
    cells: {
      seq: <Text color="fg.muted">{`${row.seq}/${rows.length}`}</Text>,
      due: (
        <Box minW="160px">
          <Input
            name={`installment_due_${row.seq}`}
            aria-label={`${payment.dueDate} ${row.seq}`}
            type="date"
            value={row.due_date}
            onChange={(event) => onChange(editInstallment(rows, row.seq, { due_date: event.target.value }))}
          />
        </Box>
      ),
      value: (
        <Box minW="150px">
          <MaskedInput
            kind="currency"
            name={`installment_value_${row.seq}`}
            aria-label={`${payment.value} ${row.seq}`}
            value={row.value}
            onValueChange={(value) => onChange(editInstallment(rows, row.seq, { value: value ?? 0 }))}
            min={0}
          />
        </Box>
      ),
    },
  }));
  if (rows.length) {
    tableRows.push({ key: 'total', kind: 'total', cells: { seq: payment.scheduled, value: formatCurrencyBRL(check.scheduled) } });
  }

  return (
    <Box mt={6}>
      {/* 02/12 (alta fidelidade): como as parcelas nascem vai no hint do título; na tela fica só o
          estado "ajustadas à mão" (com o "Recalcular"). */}
      <RequestTabHeader title={text.installmentsTitle} count={rows.length} hint={text.installmentsAuto}>
        {edited && <Button title={text.recalcInstallments} variant="outline" size="sm" type="button" onClick={onRecalculate} />}
      </RequestTabHeader>
      {rows.length === 0 ? (
        <RequestTabEmpty>{text.installmentsEmpty}</RequestTabEmpty>
      ) : (
        <>
          {edited && (
            <Text fontSize="sm" color="fg.muted" mt={-2} mb={3}>
              {text.installmentsEdited}
            </Text>
          )}
          <SimpleTable
            columns={[
              { key: 'seq', header: payment.seq },
              { key: 'due', header: payment.dueDate },
              { key: 'value', header: payment.value, align: 'right' },
            ]}
            rows={tableRows}
            ariaLabel={text.installmentsTitle}
          />
          <PaymentCheckBanner check={check} />
        </>
      )}
    </Box>
  );
}
