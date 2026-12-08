// src/pages/Onboarding/test-helpers.ts
// Apoio SÓ de testes. `MaskedInput` força `id={name}` e pode desligar o `htmlFor` do label do Field
// (Chakra v3); então `getByLabelText` não é confiável para campos mascarados. `fieldInput` tenta o
// label primeiro e, se a associação falhar (o <label> do Field não tem `htmlFor`), acha o <label> pelo
// texto e sobe até o `<input>` mais próximo.
import { screen } from '@testing-library/react';

export function fieldInput(label: string | RegExp): HTMLInputElement {
  try {
    return screen.getByLabelText(label) as HTMLInputElement;
  } catch {
    // O `Field` do projeto renderiza um <label> SEM `htmlFor`; busca só em <label> (títulos de seção
    // como "Endereço de cobrança" não podem casar).
    let node: HTMLElement | null = screen.getByText(label, { selector: 'label' });
    while (node) {
      const input = node.querySelector('input');
      if (input) return input as HTMLInputElement;
      node = node.parentElement;
    }
    throw new Error(`fieldInput: campo "${String(label)}" não encontrado`);
  }
}

/** Alternativa direta pelo atributo `name` (campos mascarados: cpfCnpj, cellphone, phone, cep). */
export function inputByName(name: string): HTMLInputElement {
  const el = document.querySelector(`input[name="${name}"]`);
  if (!el) throw new Error(`inputByName: input[name="${name}"] não encontrado`);
  return el as HTMLInputElement;
}
