// @vitest-environment jsdom
// Cabeçalho fixo de ficha e abas com contador de erros (07/12/2026).
import { ChakraProvider, Tabs } from '@chakra-ui/react';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { system } from '@/theme';

import { RecordHeader } from './RecordHeader';
import { RecordTabList } from './RecordTabList';

afterEach(cleanup);

const wrap = (ui: ReactNode) => render(<ChakraProvider value={system}>{ui}</ChakraProvider>);

describe('RecordHeader e RecordTabList', () => {
  it('mostra o título, o resumo, o aside e as abas; a aba com erro mostra o contador', () => {
    wrap(
      <Tabs.Root value="general" variant="outline">
        <RecordHeader
          eyebrow="Código 000510"
          title="Herbicida glifosato WG 5 kg"
          items={[
            { key: 'group', label: 'Grupo', value: 'Insumos agrícolas' },
            { key: 'unit', label: 'Unidade de estoque', value: 'KG' },
          ]}
          aside={<span>Alterado em 08/12/2026</span>}
        >
          <RecordTabList
            tabs={[
              { value: 'general', label: 'Geral' },
              { value: 'units', label: 'Unidades e embalagens', errorCount: 2 },
              { value: 'stock', label: 'Estoque e rastreio', errorCount: 0 },
            ]}
            errorLabel={(count) => `${count} erros`}
          />
        </RecordHeader>
      </Tabs.Root>
    );
    expect(screen.getByText('Herbicida glifosato WG 5 kg')).toBeTruthy();
    expect(screen.getByText('Insumos agrícolas')).toBeTruthy();
    expect(screen.getByText('Alterado em 08/12/2026')).toBeTruthy();
    // Ações da ficha ficam no rodapé (08/12/2026): o cabeçalho não tem botões.
    expect(screen.getByTestId('record-header').querySelectorAll('button:not([role="tab"])').length).toBe(0);
    expect(screen.getByTestId('tab-errors-units').textContent).toBe('2');
    expect(screen.getByTestId('tab-errors-units').getAttribute('aria-label')).toBe('2 erros');
    expect(screen.queryByTestId('tab-errors-stock')).toBeNull();
  });
});
