// src/pages/BaseRegistrations/TaxReform/shared/TaxReformEditExtra.tsx
// -----------------------------------------------------------------------------
// Decisão do dono 19/12 (amarração CST x classe = A) — conteúdo próprio da tela no passo de FORMULÁRIO do diálogo de
// ALTERAR linha (`TaxReformRowDialog`), sem mudar a lista compartilhada: a tela envolve a lista com o provedor e o
// diálogo pede o conteúdo da linha em edição. Ex.: "CSTs ligados" na edição da Classe tributária (5080).
// Sem provedor, nada muda nas outras telas.
// -----------------------------------------------------------------------------

import { type ReactNode, createContext, useContext } from 'react';

import type { TaxReformRow } from '@/@types/v2/TaxReform';

export type TaxReformEditExtraRender = (row: TaxReformRow) => ReactNode;

const TaxReformEditExtraContext = createContext<TaxReformEditExtraRender | null>(null);

export function TaxReformEditExtraProvider({
  render,
  children,
}: {
  render: TaxReformEditExtraRender;
  children: ReactNode;
}) {
  return (
    <TaxReformEditExtraContext.Provider value={render}>
      {children}
    </TaxReformEditExtraContext.Provider>
  );
}

export function useTaxReformEditExtra(): TaxReformEditExtraRender | null {
  return useContext(TaxReformEditExtraContext);
}
