// src/pages/Administrativo/OrdensCompra/parametrizacoes/TypesWithoutRuleNotice.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (29/12/2026, front oficial) — aviso "Tipos de compra sem alçada" do Fluxo de compra e das Alçadas de
// aprovação: fora do perfil Simples, a compra destes tipos para em "Não há alçada cadastrada" (`typesWithoutRule`).
// Sem tipos, não mostra nada. No Simples não há alçada: quem chama não mostra.
// -----------------------------------------------------------------------------

import { BlockNotice } from '@/components/ui/BlockNotice';

import { useLanguage } from '@/hooks/useLanguage';

export function TypesWithoutRuleNotice({ types, mt = 0 }: { types: { uuid: string; name: string }[]; mt?: number }) {
  const { languageGB } = useLanguage();
  const text = languageGB.requestPurchases.requestPurchase.form.prototype.settings;
  if (types.length === 0) return null;
  return (
    <BlockNotice
      mt={mt}
      title={text.typesWithoutRuleTitle}
      reason={text.typesWithoutRuleText.replace('{names}', types.map((type) => type.name).join(', '))}
    />
  );
}

export default TypesWithoutRuleNotice;
