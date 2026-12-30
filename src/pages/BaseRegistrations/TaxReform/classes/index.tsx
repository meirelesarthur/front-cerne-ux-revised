// src/pages/BaseRegistrations/TaxReform/classes/index.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma › Classe tributária (OBFI5080; porte do front oficial, ajustes fiscais 18-21/12/2026). Rota
// /cadastros-base/tabelas-da-reforma/classes-tributarias (`tax-reform_view`; `tax-reform_edit` libera gravar), item
// `cad-ref-cla`. Em cima as classes (Id | Nome | Descrição | Redação LC | LC | Dt. início | Dt. final); embaixo, os CST
// ligados à classe escolhida (clique na linha), com Vigência, Situação e Desligar. A mesma lista aparece na seção "CSTs
// ligados" do diálogo de alterar a classe (decisão do dono 19/12, "A"), pelo `TaxReformEditExtraProvider`.
// -----------------------------------------------------------------------------

import { useCallback, useMemo, useState } from 'react';

import { Stack } from '@chakra-ui/react';

import type { TaxReformRow } from '@/@types/v2/TaxReform';

import { TaxReformEditExtraProvider } from '../shared/TaxReformEditExtra';
import { TaxReformListPanel } from '../shared/TaxReformListPanel';
import { TaxReformScreenFrame } from '../shared/TaxReformScreenFrame';
import { useTaxReformContext } from '../shared/useTaxReformContext';
import { ClassLinkedCsts } from './ClassLinkedCsts';
import { buildClassesConfig } from './classesConfig';

export default function TaxReformClasses() {
  const { languageGB } = useTaxReformContext();
  const t = languageGB.taxReform.classes;
  const config = useMemo(() => buildClassesConfig(t), [t]);
  const [selected, setSelected] = useState<{ uuid: string; code: string } | null>(null);

  // "CSTs ligados" dentro do diálogo de alterar a classe.
  const renderEditExtra = useCallback(
    (row: TaxReformRow) => (
      <ClassLinkedCsts
        classUuid={row.uuid}
        classCode={String(row.code ?? '')}
        texts={t.linked}
        title={t.linked.sectionTitle}
        idPrefix="class-edit"
      />
    ),
    [t.linked]
  );

  return (
    <TaxReformScreenFrame title={t.title} subtitle={t.subtitle} historyConfigs={[config]}>
      <Stack gap={8}>
        <TaxReformEditExtraProvider render={renderEditExtra}>
          <TaxReformListPanel
            config={config}
            selectedUuid={selected?.uuid ?? null}
            onSelectRow={(row) => setSelected({ uuid: row.uuid, code: String(row.code ?? '') })}
            testId="tax-reform-classes"
          />
        </TaxReformEditExtraProvider>
        <ClassLinkedCsts classUuid={selected?.uuid ?? null} classCode={selected?.code ?? null} texts={t.linked} />
      </Stack>
    </TaxReformScreenFrame>
  );
}
