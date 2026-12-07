// src/pages/Operacional/Appropriations/ReviewAppropriationExecutionModal.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não tiver as rotas) — modal ÚNICO da validação, no escritório,
// do apontamento executado no app (situação `E`). Mesmo padrão do `RevertAppropriationStatusModal` (form dentro de
// `Dialog`, submit condicionado à validação, `useRequest` que invalida lista e detalhe).
//
// Modos (decisões do dono de 07/12/2026):
//   - validar: nota de 1 a 5 e comentário OPCIONAIS (D6) → Finalizado; o estoque baixa aqui (D3, na API);
//   - pedir correção: motivo obrigatório + lançamentos com problema (D2) → volta ao app;
//   - recusar: motivo obrigatório (D2); a dica do motivo avisa que nada é baixado do estoque.
// Regras puras em `appropriationValidation.ts`.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Dialog, Flex, Portal, VStack } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Field } from '@/components/Form/Field';
import { Textarea } from '@/components/Form/Textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

import { useLanguage } from '@/hooks/useLanguage';

import {
  REVIEW_GRADES,
  type ReviewFormValues,
  type ReviewMode,
  validateReviewForm,
} from './appropriationValidation';
import { useReviewAppropriation } from './useAppropriations';

export interface ReviewItemOption {
  key: string;
  label: string;
}

export interface ReviewAppropriationExecutionModalProps {
  mode: ReviewMode | null;
  onClose: () => void;
  appropriationUuid?: string;
  /** Lançamentos que podem ser marcados ao pedir correção. */
  itemOptions: ReviewItemOption[];
  onSuccess?: () => void;
}

const EMPTY: ReviewFormValues = { grade: null, comment: '', reason: '', items: [] };
const NO_GRADE = 'none';

export function ReviewAppropriationExecutionModal({
  mode,
  onClose,
  appropriationUuid,
  itemOptions,
  onSuccess,
}: ReviewAppropriationExecutionModalProps) {
  const { languageGB } = useLanguage();
  const t = languageGB.appropriations.appropriation.reviewModal;
  const current: ReviewMode = mode ?? 'validate';
  const [values, setValues] = useState<ReviewFormValues>(EMPTY);

  useEffect(() => {
    if (mode) setValues(EMPTY);
  }, [mode]);

  const mutation = useReviewAppropriation({
    mode: current,
    actionSuccess: () => {
      setValues(EMPTY);
      onClose();
      onSuccess?.();
    },
  });

  const errors = validateReviewForm(current, values);
  const canSubmit = !!appropriationUuid && errors.length === 0;
  const busy = mutation.isPending;

  function submit() {
    if (!appropriationUuid || !canSubmit) return;
    mutation.mutate({ uuid: appropriationUuid, values });
  }

  const toggleItem = (key: string, checked: boolean) =>
    setValues((v) => ({ ...v, items: checked ? [...v.items, key] : v.items.filter((k) => k !== key) }));

  const gradeOptions = [
    { key: NO_GRADE, label: t.gradeNone },
    ...REVIEW_GRADES.map((g) => ({ key: String(g), label: String(g) })),
  ];

  return (
    <Dialog.Root
      open={!!mode}
      onOpenChange={(details: { open: boolean }) => {
        if (!details.open && !busy) onClose();
      }}
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Dialog.Backdrop />
        {/* @ts-ignore ChakraUI v3 headless dialog: tipos ainda não compatíveis */}
        <Dialog.Positioner>
          {/* @ts-ignore ChakraUI v3 headless dialog: tipos ainda não compatíveis */}
          <Dialog.Content>
            <Dialog.Header>
              {/* @ts-ignore ChakraUI v3 headless dialog: tipos ainda não compatíveis */}
              <Dialog.Title>{t.titles[current]}</Dialog.Title>
            </Dialog.Header>

            <Dialog.Body>
              <VStack align="stretch" gap={4}>
                {current === 'validate' && (
                  <>
                    <Field label={t.grade} tooltip={t.gradeHint}>
                      <SegmentedControl
                        ariaLabel={t.grade}
                        options={gradeOptions}
                        value={values.grade === null ? NO_GRADE : String(values.grade)}
                        onChange={(key) => setValues((v) => ({ ...v, grade: key === NO_GRADE ? null : Number(key) }))}
                      />
                    </Field>
                    <Textarea
                      name="comment"
                      label={t.comment}
                      placeholder={t.commentPlaceholder}
                      maxLength={500}
                      rows={3}
                      value={values.comment}
                      onChange={(e) => setValues((v) => ({ ...v, comment: e.target.value }))}
                      disabled={busy}
                    />
                  </>
                )}

                {current !== 'validate' && (
                  <Textarea
                    name="reason"
                    label={t.reason}
                    placeholder={current === 'correction' ? t.reasonPlaceholderCorrection : t.reasonPlaceholderReject}
                    tooltip={current === 'reject' ? t.rejectHint : undefined}
                    maxLength={500}
                    rows={3}
                    isRequired
                    value={values.reason}
                    onChange={(e) => setValues((v) => ({ ...v, reason: e.target.value }))}
                    helperText={errors.includes('reasonRequired') ? t.reasonRequired : undefined}
                    disabled={busy}
                  />
                )}

                {current === 'correction' && itemOptions.length > 0 && (
                  <Field label={t.items} tooltip={t.itemsHint}>
                    <Flex direction="column" gap={2}>
                      {itemOptions.map((option) => (
                        <Checkbox
                          key={option.key}
                          checked={values.items.includes(option.key)}
                          onCheckedChange={(e: { checked: boolean | 'indeterminate' }) => toggleItem(option.key, e.checked === true)}
                          disabled={busy}
                        >
                          {option.label}
                        </Checkbox>
                      ))}
                    </Flex>
                  </Field>
                )}
              </VStack>
            </Dialog.Body>

            <Dialog.Footer>
              <Button title={t.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
              <Button title={t.confirm[current]} type="button" onClick={submit} loading={busy} disabled={!canSubmit} />
            </Dialog.Footer>

            {/* @ts-ignore ChakraUI v3 headless dialog */}
            <Dialog.CloseTrigger />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
