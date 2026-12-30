// src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalSimulatorButton.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (não portar enquanto a API não existir) — botão "Simular aprovação" da barra de ações das
// parametrizações de compra (Alçadas de aprovação e Fluxo de compra). Decisão do dono de 07/12/2026: o simulador
// deixa de ficar embutido na página (aumentava a rolagem e confundia, por ser tela de parâmetro) e abre num painel
// lateral (`SidePanel` do kit), com os mesmos campos e o mesmo resultado (`ApprovalSimulatorSection`). Ao fechar, a
// tela fica só com os parâmetros; ao reabrir, o simulador começa limpo.
// A explicação do simulador fica no hint ao lado do título do painel (alta fidelidade).
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Flex } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { HintIcon } from '@/components/ui/HintIcon';
import { SidePanel } from '@/components/ui/SidePanel';

import { useLanguage } from '@/hooks/useLanguage';

import { ApprovalSimulatorSection } from './ApprovalSimulatorSection';

/** `unsavedNotice` = a tela tem alteração não salva (a simulação usa o que está gravado; 29/12/2026). */
export function ApprovalSimulatorButton({ unsavedNotice }: { unsavedNotice?: string }) {
  const { languageGB } = useLanguage();
  const S = languageGB.governance.purchase.simulator;
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button title={S.title} variant="outline" size="sm" type="button" onClick={() => setOpen(true)} />
      <SidePanel
        isOpen={open}
        onClose={() => setOpen(false)}
        size="lg"
        title={
          <Flex as="span" align="center" gap={2}>
            {S.title}
            <HintIcon label={`${S.hint} ${S.scienceHint}`} />
          </Flex>
        }
      >
        {open && <ApprovalSimulatorSection unsavedNotice={unsavedNotice} />}
      </SidePanel>
    </>
  );
}

export default ApprovalSimulatorButton;
