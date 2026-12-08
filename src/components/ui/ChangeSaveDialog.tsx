// src/components/ui/ChangeSaveDialog.tsx
// Gravação de configuração (ESP-04; onda F2 da fila fiscal, 02/12/2026). Antes de salvar, a pessoa vê o que a
// mudança afeta (C-03 `ImpactPanel`), escolhe a partir de quando vale (C-15 `EffectiveDateField`, padrão
// "Agora", sem data passada) e escreve o motivo, obrigatório em parâmetro fiscal (`reasonRequired`) e
// opcional nos demais. A recusa do servidor aparece no campo certo (motivo ou vigência), com a mesma frase
// da tela. Uma peça só para todas as telas de configuração (categorias e centros na F2; produto e emissor na
// F4; Operação, mensagem e exceção na F5). Portável.
//
// Onda F10 (03/12/2026): `effectiveDate={false}` tira o campo de vigência (vale agora), para os perfis de acesso;
// `effectiveHint` e `impactFootnote` trocam a dica e a linha final que falam de notas, para as faixas e alçadas de compra.
//
// Composição: `CustomDialog` + `BlockNotice` (aviso opcional, F3) + `ImpactPanel` + `EffectiveDateField` +
// `Textarea`. Estados: normal, com aviso (ex.: a conta do catálogo deixa de receber as atualizações), erro no
// motivo, erro na vigência, salvando, impacto carregando.

import { useEffect, useState } from 'react';

import { Flex, Stack } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Textarea } from '@/components/Form/Textarea';

import { useLanguage } from '@/hooks/useLanguage';

import { type ChangeArea, effectiveFromProblem, reasonRequired, schedulesEffectiveDate } from '@/utils/changeLogRules';
import { todayYmd } from '@/utils/fiscalCodeRules';

import { BlockNotice } from './BlockNotice';
import { EffectiveDateField } from './EffectiveDateField';
import { type ImpactItem, ImpactPanel } from './ImpactPanel';

export interface ChangeSaveDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Área do histórico: decide se o motivo é obrigatório (ESP-04, regra 2). */
  area: ChangeArea;
  title: string;
  confirmLabel: string;
  cancelLabel: string;
  impact: ImpactItem[];
  impactLoading?: boolean;
  notify?: string[];
  /** Aviso antes de gravar (ex.: a conta deixa de receber as atualizações do catálogo; ESP-32, regra 5). */
  warning?: string;
  /**
   * Mostra "Vale a partir de". Padrão (07/12/2026): só nas áreas em que a data agenda de verdade
   * (`schedulesEffectiveDate`: mensagem da nota, faixas e alçadas de compra); nas demais a gravação vale agora, sem
   * o campo. A tela passa `true` quando a data é o início do registro (ex.: criar uma exceção fiscal).
   */
  effectiveDate?: boolean;
  /** Dica de "Vale a partir de" (padrão: a das notas). Onda F10: faixas e alçadas de compra. */
  effectiveHint?: string;
  /** Linha final do painel de impacto (padrão: notas emitidas não mudam; `null` tira). Onda F10. */
  impactFootnote?: string | null;
  /** Devolve a recusa do servidor (ou `null` quando gravou). */
  onConfirm: (input: { reason: string | null; effective_from: string }) => Promise<string | null>;
}

export function ChangeSaveDialog({
  isOpen,
  onClose,
  area,
  title,
  confirmLabel,
  cancelLabel,
  impact,
  impactLoading,
  notify,
  warning,
  effectiveDate: effectiveDateProp,
  effectiveHint,
  impactFootnote,
  onConfirm,
}: ChangeSaveDialogProps) {
  const { languageGB } = useLanguage();
  const kit = languageGB.fiscalKit;
  const today = todayYmd();
  const effectiveDate = effectiveDateProp ?? schedulesEffectiveDate(area);
  const [effectiveFrom, setEffectiveFrom] = useState(today);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | undefined>();

  useEffect(() => {
    if (!isOpen) return;
    setEffectiveFrom(today);
    setReason('');
    setReasonError(undefined);
    setDateError(undefined);
    setServerError(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const required = reasonRequired(area);

  async function confirm() {
    const dateProblem = effectiveDate ? effectiveFromProblem(effectiveFrom, today) : null;
    const missingReason = required && !reason.trim();
    setDateError(dateProblem ? kit.effectiveDate.errors[dateProblem] : undefined);
    setReasonError(missingReason ? kit.changeLog.errors.reason : undefined);
    if (dateProblem || missingReason) return;
    setBusy(true);
    try {
      const problem = await onConfirm({ reason: reason.trim() || null, effective_from: effectiveDate ? effectiveFrom : today });
      if (!problem) return;
      // A recusa do servidor vai para o campo dela; o resto aparece no rodapé do diálogo.
      if (problem === kit.changeLog.errors.reason) setReasonError(problem);
      else if (problem === kit.effectiveDate.errors.past || problem === kit.effectiveDate.errors.invalid) setDateError(problem);
      else setServerError(problem);
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <Flex gap={3}>
          <Button title={cancelLabel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
          <Button title={confirmLabel} type="button" onClick={confirm} loading={busy} disabled={busy} />
        </Flex>
      }
    >
      <Stack gap={5}>
        {warning && <BlockNotice reason={warning} mt={0} />}
        <ImpactPanel items={impact} notify={notify} loading={impactLoading} footnote={impactFootnote} />
        {effectiveDate && (
          <EffectiveDateField
            name="effective_from"
            value={effectiveFrom}
            onChange={setEffectiveFrom}
            today={today}
            error={dateError}
            hint={effectiveHint}
          />
        )}
        <Textarea
          name="reason"
          label={kit.changeLog.reasonLabel}
          placeholder={kit.changeLog.reasonPlaceholder}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          isRequired={required}
          error={reasonError}
          rows={3}
          maxLength={500}
        />
        {serverError && (
          <Flex color="fg.error" fontSize="sm" role="alert">
            {serverError}
          </Flex>
        )}
      </Stack>
    </CustomDialog>
  );
}

export default ChangeSaveDialog;
