// @vitest-environment jsdom
// StepIndicator: a extensão aditiva `isStepDone` (onda F9 fiscal, 03/12/2026) marca as etapas concluídas com o ícone
// de "feito"; sem a prop, o indicador fica como antes (só números).
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { StepIndicator } from './StepIndicator';

afterEach(cleanup);

const STEPS = [
  { key: 'a', label: 'Emissor' },
  { key: 'b', label: 'Certificado' },
  { key: 'c', label: 'Atividades' },
];

function renderIndicator(props: Partial<Parameters<typeof StepIndicator>[0]> = {}) {
  const onChange = vi.fn();
  const view = render(
    <ChakraProvider value={system}>
      <StepIndicator steps={STEPS} value="b" onChange={onChange} {...props} />
    </ChakraProvider>
  );
  return { ...view, onChange };
}

describe('StepIndicator', () => {
  it('sem isStepDone, nenhuma etapa aparece como feita', () => {
    const { container } = renderIndicator();
    expect(container.querySelectorAll('[data-done]').length).toBe(0);
    expect(screen.getByRole('tab', { name: /Certificado/ }).getAttribute('aria-selected')).toBe(
      'true'
    );
  });

  it('isStepDone marca as concluídas, menos a ativa', () => {
    const { container } = renderIndicator({ isStepDone: (key) => key === 'a' || key === 'b' });
    expect(container.querySelectorAll('[data-done]').length).toBe(1);
    expect(
      screen.getByRole('tab', { name: /Emissor/ }).querySelector('[data-done]')
    ).not.toBeNull();
  });

  it('etapa bloqueada não troca', () => {
    const { onChange } = renderIndicator({ isStepDisabled: (key) => key === 'c' });
    fireEvent.click(screen.getByRole('tab', { name: /Atividades/ }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('tab', { name: /Emissor/ }));
    expect(onChange).toHaveBeenCalledWith('a');
  });
});
