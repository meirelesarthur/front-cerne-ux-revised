// src/components/ui/StepFooter.tsx
// Rodapé padrão de formulário multi-etapas — porte fiel de `StepFooter.tsx` do
// design system `cerne`: contador "Etapa X de N" à esquerda; à direita, juntos,
// Voltar (secundário) e Próximo/Salvar (primário), ambos com largura mínima de 190px
// (`t.size.stepBtn`). Vai no slot `footer` do `FormContainer`.
//
// É o modelo do padrão único de rodapé (decisão do dono, 08/12/2026): montado sobre
// `ActionFooter`. Todo wizard usa este componente — nada de rodapé de etapas à mão.
//
// Ícones: saem do mapa central (`design/actionIcons.ts`). O rótulo genérico já resolve
// ("Voltar"/"Anterior"/"Cancelar" à esquerda; "Próximo" com a seta à direita; "Salvar"
// com o disquete). Rótulo próprio ("Sair", "Emitir nota") → informe `backAction`/`nextAction`.
//
// Textos chegam por props (i18n é responsabilidade de quem chama — `languageGB`
// com caminho completo); o componente não tem string própria.

import { actionFromLabel, Button } from '@/components/Button';

import type { ActionName } from '@/design/actionIcons';

import { ActionFooter } from './ActionFooter';

const STEP_BUTTON_MIN_WIDTH = '190px'; // DS: t.size.stepBtn

export interface StepFooterProps {
  /** Contador já traduzido (ex.: "Etapa 2 de 6"). */
  stepLabel: string;
  backLabel: string;
  nextLabel: string;
  onBack: () => void;
  /** Clique do botão principal. Dispensável quando `nextFormId` envia um formulário. */
  onNext?: () => void;
  /** `id` do `<form>` que o botão principal envia (`type="submit"`), quando o formulário mora no corpo. */
  nextFormId?: string;
  /** Desabilita o Voltar (ex.: durante o envio). */
  backDisabled?: boolean;
  /** Spinner + desabilitado no botão principal (evita double-submit). */
  nextLoading?: boolean;
  nextDisabled?: boolean;
  /** Esconde o botão principal (ex.: sem permissão de salvar). */
  hideNext?: boolean;
  /** Ação do botão da esquerda, quando o rótulo não é genérico. Default: pelo rótulo, senão `back`. */
  backAction?: ActionName;
  /** Ação do botão principal, quando o rótulo não é genérico. Default: pelo rótulo, senão `next`. */
  nextAction?: ActionName;
}

/** Monta o contador a partir do texto genérico `languageGB.defaltStrings.stepCounter`. */
export function stepCounterLabel(template: string, current: number, total: number): string {
  return template.replace('{current}', String(current)).replace('{total}', String(total));
}

export function StepFooter({
  stepLabel,
  backLabel,
  nextLabel,
  onBack,
  onNext,
  nextFormId,
  backDisabled,
  nextLoading = false,
  nextDisabled,
  hideNext = false,
  backAction,
  nextAction,
}: StepFooterProps) {
  return (
    <ActionFooter info={stepLabel}>
      <Button
        title={backLabel}
        action={backAction ?? actionFromLabel(backLabel) ?? 'back'}
        variant="secondary"
        type="button"
        minW={STEP_BUTTON_MIN_WIDTH}
        onClick={onBack}
        disabled={backDisabled}
      />
      {!hideNext && (
        <Button
          title={nextLabel}
          action={nextAction ?? actionFromLabel(nextLabel) ?? 'next'}
          type={nextFormId ? 'submit' : 'button'}
          form={nextFormId}
          minW={STEP_BUTTON_MIN_WIDTH}
          onClick={onNext}
          loading={nextLoading}
          disabled={nextDisabled ?? nextLoading}
        />
      )}
    </ActionFooter>
  );
}

export default StepFooter;
