// src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (02/12/2026; não portar enquanto a API não existir) — painel COMUM da
// rodada de aprovação pela ALÇADA, extraído de `Cotacoes/prototype/
// QuotationApprovalPanel.tsx` para servir também à Ordem de compra AVULSA
// (decisão do dono de 02/12/2026: a avulsa acima da aprovação automática passa
// pela alçada, com a mesma regra da Cotação). Mostra:
//   - os aprovadores da faixa que valem na fazenda e a VEZ de cada um
//     (`approvalTurn`, regras vigentes de 02/12/2026): a 1ª aprovação é de um
//     aprovador liberado da faixa (o encarregado de outro aprovador da faixa
//     espera: "Aguardando <nome>"); na dupla aprovação, a 2ª é do encarregado de
//     quem aprovou primeiro, mesmo fora da faixa (se ele não controla a fazenda,
//     aviso sem bloquear). "Aprovar como <pessoa>" / "Recusar" só para quem está
//     na vez;
//   - o histórico (aprovação, recusa e, na Cotação, ciência e devolução), com
//     quando e o parecer.
// Limpeza de 02/12/2026 (o dono pediu menos etiquetas): a decisão é TEXTO, não
// etiqueta — quem ainda não decidiu aparece "Aguardando" em texto simples.
// Cada tela passa o resumo, o título do histórico, a recusa (título e texto) e
// o que fazer ao decidir (chamada, recarga e aviso). ~~No protótipo escolhe-se a
// pessoa~~: desde 29/12/2026 (front oficial), "Aprovar", "Recusar" e "Ajustar
// rateio" são só da PESSOA LOGADA que está na vez; os outros da vez aparecem
// "Aguardando <nome>".
// Decisão do dono (02/12/2026, leva 2 da Ordem): com `apportionment`, quem está
// NA VEZ e é ORDENADOR DE DESPESAS (ficha do Aprovador) ganha "Ajustar rateio"
// antes de aprovar (`canAdjustApportionment`); os demais veem o rateio em
// leitura. A tela abre o editor (`CostApportionmentDialog`).
// -----------------------------------------------------------------------------

import { type ReactNode, useState } from 'react';

import { Box, Flex, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';

import { Button } from '@/components/Button';
import { BlockNotice } from '@/components/ui/BlockNotice';
import {
  SimpleTable,
  type SimpleTableColumn,
  type SimpleTableRow,
} from '@/components/ui/SimpleTable';

import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';

import { PrototypeJustifyDialog } from '../../Solicitacao/prototype/PrototypeOrderActions';
import { RequestTabHeader } from '../../Solicitacao/RequestTabParts';
import { canAdjustApportionment } from '../prototype/costApportionment';

import { approverValidAt } from './approvers';
import {
  type ApprovalLogEntryView,
  type ApprovalRoundView,
  approvalStages,
  approvalTurn,
  approvalWaitingFor,
  type PersonRef,
} from './purchaseParameters';
import { fetchApprovers, purchaseParametersQueryKey } from './purchaseParametersService';

/** Data e hora locais da decisão (o registro vem em ISO/UTC). */
const dateTime = (iso: string) => format(new Date(iso), 'dd/MM/yyyy HH:mm');
const names = (people: { name: string }[]) => people.map((p) => p.name).join(', ');

/** Textos comuns da rodada (`prototype.approvalRound`, 3 idiomas). */
export function useApprovalRoundTexts() {
  const { languageGB } = useLanguage();
  return languageGB.requestPurchases.requestPurchase.form.prototype.approvalRound;
}

/**
 * Aviso das parametrizações (faltam cotações, sem alçada, encarregado fora da fazenda…) ou, com
 * `tone="ok"`, o caminho que segue sem bloqueio. Usado na Cotação e na Ordem avulsa. Desde a onda F1 da fila
 * fiscal (02/12/2026), o visual é o da mensagem de bloqueio do kit (`BlockNotice`, C-16): uma fonte só.
 */
export function ParameterNotice({
  tone = 'warn',
  children,
}: {
  tone?: 'warn' | 'ok';
  children: ReactNode;
}) {
  return <BlockNotice tone={tone}>{children}</BlockNotice>;
}

// ~~"Não aprovam nesta fazenda: …"~~ Saiu em 08/12/2026 (dono): informação extra no registro. Quem aprova aparece só
// na lista de aprovadores da faixa nesta fazenda.

/** Decisão em texto (02/12/2026: sem etiqueta); sem decisão, "Aguardando" esmaecido. */
function DecisionText({ decision }: { decision: ApprovalLogEntryView['decision'] | undefined }) {
  const text = useApprovalRoundTexts();
  if (!decision) return <Text color="fg.muted">{text.decisionPending}</Text>;
  const label = {
    approved: text.decisionApproved,
    rejected: text.decisionRejected,
    acknowledged: text.decisionAcknowledged,
    returned: text.decisionReturned,
  }[decision];
  return (
    <Text fontWeight="medium" color="strongText">
      {label}
    </Text>
  );
}

export interface ApprovalRoundPanelProps {
  /** Rodada em curso ("Aguardando aprovação"); `null` fora dela (só o histórico aparece). */
  round: ApprovalRoundView | null;
  /** Resumo da rodada, montado pela tela (alçada, faixa, valor e o que acontece no fim). */
  summary?: string;
  /** Histórico de decisões (todas as rodadas). */
  log: ApprovalLogEntryView[];
  logTitle: string;
  /** Fazenda do documento: o encarregado da vez que não a controla recebe o aviso (sem bloquear). */
  farm: { uuid: string; description: string };
  /** Título do diálogo de recusa (`{name}` = quem recusa) e o texto do que acontece. */
  rejectTitle: string;
  rejectDescription: string;
  onApprove: (approverUuid: string) => Promise<void>;
  onReject: (approverUuid: string, note: string) => Promise<void>;
  /**
   * Leva 2 (02/12/2026): há rateio para ajustar (linhas com custo na compra). O ordenador de despesas na
   * vez ganha "Ajustar rateio" na linha dele; a tela abre o editor como essa pessoa.
   */
  apportionment?: { onAdjust: (person: PersonRef) => void };
}

/** Rodada de aprovação pela alçada (vez de cada um) e o histórico de decisões. */
export function ApprovalRoundPanel({
  round,
  summary,
  log,
  logTitle,
  farm,
  rejectTitle,
  rejectDescription,
  onApprove,
  onReject,
  apportionment,
}: ApprovalRoundPanelProps) {
  const text = useApprovalRoundTexts();
  const { languageGB } = useLanguage();
  const { user } = useAuth();
  const costText = languageGB.requestPurchases.requestPurchase.form.prototype.costApportionment;
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<{ uuid: string; name: string } | null>(null);
  // Cadastro de Aprovadores: hierarquia ("É encarregado de"), ativos e fazendas.
  const { data: registry = [], isSuccess: registryReady } = useQuery({
    queryKey: purchaseParametersQueryKey.approvers,
    queryFn: fetchApprovers,
    enabled: !!round,
  });
  if (!round && log.length === 0) return null;

  async function approve(uuid: string) {
    setBusy(uuid);
    try {
      await onApprove(uuid);
    } finally {
      setBusy(null);
    }
  }

  // 02/12 (regras vigentes): a 1ª aprovação é de um aprovador liberado da faixa (o encarregado de outro
  // aprovador da faixa espera por ele); na dupla aprovação, a 2ª é do encarregado de quem aprovou.
  const approverUuids = (round?.approvers ?? []).map((a) => a.uuid);
  const decisions = round?.decisions ?? [];
  const turn = approvalTurn(
    { approver_uuids: approverUuids, required: round?.required ?? 1, decisions },
    registry
  );
  const nameOf = (uuid: string) =>
    registry.find((a) => a.user_uuid === uuid)?.name ??
    round?.approvers.find((a) => a.uuid === uuid)?.name ??
    uuid;
  // Linhas: os aprovadores da faixa, quem já decidiu e, na dupla aprovação, o(s) encarregado(s) da vez.
  const people = [
    ...new Set([
      ...approverUuids,
      ...decisions.map((d) => d.user_uuid),
      ...(turn.kind === 'supervisor' ? turn.approvers : []),
    ]),
  ];
  const stages = approvalStages(approverUuids, registry);
  const approvedCount = decisions.filter((d) => d.decision === 'approved').length;
  // Encarregado da vez que não controla a fazenda do documento: avisa e não bloqueia (premissa de 02/12).
  const outsideFarm =
    turn.kind === 'supervisor'
      ? turn.approvers.filter(
          (uuid) =>
            !approverValidAt(
              registry.find((a) => a.user_uuid === uuid),
              farm.uuid
            )
        )
      : [];
  // Leva 2 (02/12/2026): quem na vez é ordenador de despesas ajusta o rateio (os demais, leitura).
  const inTurn = (uuid: string) => turn.kind !== 'done' && turn.approvers.includes(uuid);
  const canAdjust = (uuid: string) =>
    !!apportionment &&
    canAdjustApportionment(
      registry.find((a) => a.user_uuid === uuid),
      inTurn(uuid)
    );
  const organizersInTurn = people.filter(canAdjust);

  const columns: SimpleTableColumn[] = [
    { key: 'approver', header: text.approver },
    { key: 'decision', header: text.decision },
    { key: 'at', header: text.decidedAt },
    { key: 'actions', header: '', align: 'right' },
  ];
  const rows: SimpleTableRow[] = people.map((uuid) => {
    const person = { uuid, name: nameOf(uuid) };
    const entry = decisions.find((d) => d.user_uuid === uuid);
    const open = inTurn(uuid) && uuid === user?.uuid;
    const waiting =
      !entry && turn.kind === 'tier' && approverUuids.includes(uuid)
        ? approvalWaitingFor(approverUuids, registry, decisions, uuid)
        : [];
    const bossOf =
      turn.kind === 'supervisor' && turn.approvers.includes(uuid) && !approverUuids.includes(uuid)
        ? turn.of
        : null;
    return {
      key: uuid,
      cells: {
        approver: (
          <Box>
            <Text fontWeight="medium">{person.name}</Text>
            {bossOf && (
              <Text fontSize="sm" color="fg.muted">
                {text.approvalSupervisorOf.replace('{name}', nameOf(bossOf))}
              </Text>
            )}
          </Box>
        ),
        decision: (
          <Box>
            <DecisionText decision={entry?.decision} />
            {entry?.via_science && (
              <Text fontSize="sm" color="fg.muted">
                {text.viaScience}
              </Text>
            )}
          </Box>
        ),
        at: entry ? dateTime(entry.at) : '—',
        actions: open ? (
          <Flex gap={2} justify="flex-end" wrap="wrap">
            {canAdjust(person.uuid) && (
              <Button
                title={costText.adjust}
                variant="outline"
                size="sm"
                type="button"
                onClick={() => apportionment?.onAdjust(person)}
                disabled={!!busy}
              />
            )}
            <Button
              title={text.approveAs.replace('{name}', person.name)}
              size="sm"
              type="button"
              onClick={() => approve(person.uuid)}
              loading={busy === person.uuid}
              disabled={!!busy}
            />
            <Button
              title={text.rejectAs}
              variant="outline"
              size="sm"
              type="button"
              onClick={() => setRejecting(person)}
              disabled={!!busy}
            />
          </Flex>
        ) : waiting.length ? (
          <Text fontSize="sm" color="fg.muted">
            {text.approvalWaitingFor.replace('{names}', waiting.map(nameOf).join(', '))}
          </Text>
        ) : inTurn(uuid) ? (
          <Text fontSize="sm" color="fg.muted">
            {text.approvalWaitingFor.replace('{names}', person.name)}
          </Text>
        ) : null,
      },
    };
  });

  const logColumns: SimpleTableColumn[] = [
    { key: 'at', header: text.decidedAt },
    { key: 'approver', header: text.approver },
    { key: 'decision', header: text.decision },
    { key: 'note', header: text.decisionNote },
  ];
  const logRows: SimpleTableRow[] = [...log].reverse().map((entry, index) => ({
    key: `${entry.user_uuid}-${entry.at}-${entry.decision}-${index}`,
    cells: {
      at: dateTime(entry.at),
      approver: entry.user.name,
      decision: <DecisionText decision={entry.decision} />,
      note: <Text color="fg.muted">{entry.note || '—'}</Text>,
    },
  }));

  return (
    <Box mt={8}>
      {round && (
        <>
          {/* Como a ordem funciona nesta rodada: no hint do título (alta fidelidade, 02/12/2026). */}
          <RequestTabHeader
            title={text.approvalTitle}
            hint={
              round.required > 1
                ? text.approvalChainHint
                : stages.length > 1
                  ? text.approvalHierarchyHint
                  : undefined
            }
          />
          {summary && (
            <Text fontSize="sm" color="fg.muted" mt={-2} mb={1}>
              {summary}
            </Text>
          )}
          {turn.kind === 'supervisor' && turn.approvers.length > 0 && (
            <Text fontSize="sm" fontWeight="medium" color="strongText" mb={1}>
              {text.approvalTurnSupervisor
                .replace('{n}', String(approvedCount + 1))
                .replace('{names}', turn.approvers.map(nameOf).join(', '))
                .replace('{of}', nameOf(turn.of))}
            </Text>
          )}
          <Box mb={4} />
          <SimpleTable columns={columns} rows={rows} ariaLabel={text.approvalTitle} />
          {turn.kind === 'supervisor' && turn.approvers.length === 0 && (
            <ParameterNotice>
              {text.approvalNoSupervisor
                .replace('{of}', nameOf(turn.of))
                .replace('{n}', String(approvedCount + 1))}
            </ParameterNotice>
          )}
          {outsideFarm.map((uuid) => (
            <ParameterNotice key={uuid}>
              {text.approvalSupervisorFarm
                .replace('{name}', nameOf(uuid))
                .replace('{farm}', farm.description)}
            </ParameterNotice>
          ))}
          {/* Só depois de ler o cadastro (quem é ordenador), para não avisar errado enquanto carrega. */}
          {apportionment && registryReady && (
            <Text fontSize="sm" color="fg.muted" mt={3}>
              {organizersInTurn.length
                ? costText.organizersHint.replace(
                    '{names}',
                    organizersInTurn.map(nameOf).join(', ')
                  )
                : costText.noOrganizerHint}
            </Text>
          )}
        </>
      )}
      {log.length > 0 && (
        <Box mt={round ? 6 : 0}>
          <RequestTabHeader title={logTitle} />
          <SimpleTable columns={logColumns} rows={logRows} ariaLabel={logTitle} />
        </Box>
      )}
      <PrototypeJustifyDialog
        isOpen={!!rejecting}
        onClose={() => setRejecting(null)}
        title={rejectTitle.replace('{name}', rejecting?.name ?? '')}
        description={rejectDescription}
        onConfirm={async (note) => {
          if (!rejecting) return;
          await onReject(rejecting.uuid, note);
        }}
      />
    </Box>
  );
}
