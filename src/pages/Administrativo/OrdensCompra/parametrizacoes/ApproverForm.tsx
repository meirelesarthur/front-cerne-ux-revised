// src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproverForm.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (fusão de Autorizadores com as Parametrizações, decisões do dono de
// 02/12/2026) — ficha do APROVADOR (novo e editar). Ficha enxuta:
//   - Pessoa (usuário; não muda depois de criada), Ativo e Ordenador de despesas;
//   - Fazendas que controla (o aprovador só vale nelas);
//   - "É encarregado de": as pessoas cuja solicitação ele recebe para dar
//     ciência (perfil Completo, depois da cotação). Pode haver vários
//     encarregados por pessoa; a ficha avisa quem fica sem nenhum ao salvar;
//   - "Onde aprova" (só leitura): as faixas das Alçadas em que a pessoa aparece,
//     com o link para as Alçadas;
//   - regra vigente de 02/12/2026 (dupla aprovação = o aprovador + o encarregado
//     dele): mostra quem é encarregado desta pessoa e avisa quando ela (ou outra,
//     por causa da mudança) fica sem encarregado numa faixa que exige 2 ou mais.
// ~~Alçada máxima, nível, mínimo de cotações, condicional e regras~~ não
// existem mais aqui (para onde foram: só nos docs desde 02/12/2026, alta fidelidade). Regras puras em
// `approvers.ts` e `purchaseParameters.ts` (com teste). Grava nos dados de
// demonstração (`/prototype/purchase-parameters/approvers`).
// Rotas `/administrativo/ordens-de-compra/parametros/aprovadores/novo` e
// `/aprovadores/:userUuid`.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, SimpleGrid, Spinner, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { Icon } from '@/components/ui/Icon';
import { SelectionList } from '@/components/ui/SelectionList';
import { SettingsPanel } from '@/components/ui/SettingsPanel';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import { columnsForm } from '@/constants/coluns-form';

import { listOperationTypeOptions, operationTypeQueryKey } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';

import { type Approver, requestersLeftWithoutSupervisor, supervisorsOf, validateApprover } from './approvers';
import { approverPlaces, bandRange, tiersMissingSupervisor } from './purchaseParameters';
import {
  APPROVAL_TIERS_PATH,
  type ApproverPayload,
  APPROVERS_PATH,
  bandLabel,
  createApprover,
  deleteApprover,
  fetchApprovalRules,
  fetchApproverOptions,
  fetchApprovers,
  purchaseParametersQueryKey,
  updateApprover,
} from './purchaseParametersService';

const EMPTY: ApproverPayload = {
  user_uuid: '',
  active: true,
  farm_uuids: [],
  expense_organizer: false,
  supervises: [],
};

const matches = (label: string, search: string) =>
  label.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR'));

export default function ApproverForm() {
  const { userUuid } = useParams<{ userUuid: string }>();
  const isEditing = !!userUuid;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const { languageGB } = useLanguage();
  const proto = languageGB.requestPurchases.requestPurchase.form.prototype;
  const shared = proto.parameters;
  const text = shared.approvers;

  const canSave = isEditing ? can('request-authorizers_edit') : can('request-authorizers_create');
  const canDelete = isEditing && can('request-authorizers_delete');

  const { data: approvers, isLoading } = useQuery({
    queryKey: purchaseParametersQueryKey.approvers,
    queryFn: fetchApprovers,
  });
  const { data: options } = useQuery({
    queryKey: purchaseParametersQueryKey.approverOptions,
    queryFn: fetchApproverOptions,
  });
  const { data: rules = [] } = useQuery({
    queryKey: purchaseParametersQueryKey.approvalRules,
    queryFn: fetchApprovalRules,
  });
  const { data: types = [] } = useQuery({
    queryKey: [operationTypeQueryKey.options],
    queryFn: listOperationTypeOptions,
  });

  const saved = isEditing ? approvers?.find((a) => a.user_uuid === userUuid) : undefined;
  const [draft, setDraft] = useState<ApproverPayload>(EMPTY);
  const [farmSearch, setFarmSearch] = useState('');
  const [peopleSearch, setPeopleSearch] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Carrega a ficha uma vez por pessoa (um recarregamento da lista não apaga o que está sendo editado).
  useEffect(() => {
    if (saved) {
      setDraft({
        user_uuid: saved.user_uuid,
        active: saved.active,
        farm_uuids: saved.farm_uuids,
        expense_organizer: saved.expense_organizer,
        supervises: saved.supervises,
      });
    }
  }, [saved?.user_uuid]);

  if (isLoading || !approvers) {
    return (
      <Flex justify="center" py={16}>
        <Spinner />
      </Flex>
    );
  }

  const set = (change: Partial<ApproverPayload>) => setDraft((current) => ({ ...current, ...change }));
  const people = options?.people ?? [];
  const farms = options?.farms ?? [];
  const personName = (uuid: string) => people.find((p) => p.uuid === uuid)?.name ?? uuid;
  // Não é encarregado de si mesmo.
  const supervisable = people.filter((p) => p.uuid !== draft.user_uuid);
  const listLabels = {
    selectAll: text.selectAll,
    clear: text.clearSelection,
    count: text.selectedOfTotal,
    empty: text.noneFound,
    clearSearch: languageGB.defaltStrings.clearSearch,
  };
  const typeName = (uuid: string) => types.find((t) => t.uuid === uuid)?.name ?? uuid;
  const money = (value: number) => formatCurrencyBRL(value);

  if (isEditing && !saved) {
    return (
      <FormContainer
        title={text.editTitle}
        footer={
          <Button title={text.cancel} variant="secondary" type="button" onClick={() => navigate(APPROVERS_PATH)} />
        }
      >
        <Text color="fg.muted">{text.notFound}</Text>
      </FormContainer>
    );
  }

  // Ficha: um aprovador por pessoa; na edição, a pessoa é a da ficha.
  const others = approvers.filter((a) => a.user_uuid !== (isEditing ? userUuid : ''));
  const error = validateApprover(draft, others);
  const personOptions = people
    .filter((p) => p.uuid === draft.user_uuid || !approvers.some((a) => a.user_uuid === p.uuid))
    .map((p) => ({ value: p.uuid, label: p.name }));

  // Aviso (não bloqueia): quem fica sem encarregado com esta mudança.
  const asApprover: Approver = { ...draft, name: personName(draft.user_uuid) };
  const after = isEditing ? approvers.map((a) => (a.user_uuid === userUuid ? asApprover : a)) : [...approvers, asApprover];
  const orphans = requestersLeftWithoutSupervisor(approvers, after).map(personName);
  const orphansOnDelete = requestersLeftWithoutSupervisor(approvers, others).map(personName);

  const places = isEditing ? approverPlaces(rules, draft.user_uuid) : [];
  const templates = { ...shared, any: shared.anyValue };

  // 02/12 (regra vigente): na dupla aprovação, a 2ª é do encarregado de quem aprovou — avisa quando esta
  // pessoa (ou outra, por causa desta mudança) fica sem encarregado numa faixa que exige 2 ou mais.
  const supervisedBy = supervisorsOf(after, draft.user_uuid).map((a) => a.name);
  const missingBefore = tiersMissingSupervisor(rules, approvers);
  const missingAfter = tiersMissingSupervisor(rules, after);
  const placeOf = (item: { rule: number; tier: number }) => {
    const rule = rules[item.rule];
    return `${typeName(rule.operation_type_uuid)} · ${bandLabel(bandRange(rule.tiers, item.tier), templates, money)}`;
  };
  const selfMissing = draft.user_uuid ? missingAfter.filter((m) => m.user_uuid === draft.user_uuid) : [];
  const brokenOthers = [
    ...new Set(
      missingAfter
        .filter(
          (m) =>
            m.user_uuid !== draft.user_uuid &&
            !missingBefore.some((b) => b.user_uuid === m.user_uuid && b.rule === m.rule && b.tier === m.tier)
        )
        .map((m) => personName(m.user_uuid))
    ),
  ];

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: purchaseParametersQueryKey.approvers }),
      // O encarregado e as fazendas mudam a ciência e a alçada das Cotações.
      queryClient.invalidateQueries({ queryKey: ['prototype-quotations'] }),
    ]);
  }

  async function save() {
    setTried(true);
    if (error) return;
    setBusy(true);
    try {
      if (isEditing) await updateApprover(userUuid as string, draft);
      else await createApprover(draft);
      await refresh();
      toaster.success({ title: text.saved });
      navigate(APPROVERS_PATH);
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.notFound });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteApprover(userUuid as string);
      await refresh();
      setDeleteOpen(false);
      toaster.success({ title: text.deleted });
      navigate(APPROVERS_PATH);
    } catch (err) {
      setDeleteOpen(false);
      toaster.error({ title: extractApiErrorMessage(err) ?? text.notFound });
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormContainer
      title={isEditing ? `${text.editTitle} — ${saved?.name ?? ''}` : text.newTitle}
      subtitle={text.formSubtitle}
      footer={
        // Padrão único de rodapé (08/12/2026): `ActionFooter` — aviso à esquerda; botões juntos à
        // direita, com a ação de perigo como a mais à esquerda do grupo.
        <ActionFooter
          info={
            tried && error ? (
              <Text fontSize="sm" color="fg.error">
                {text.errors[error]}
              </Text>
            ) : undefined
          }
        >
          {canDelete && (
            <Button
              title={text.delete}
              action="delete"
              variant="outline_danger"
              type="button"
              onClick={() => setDeleteOpen(true)}
              disabled={busy}
            />
          )}
          <Button title={text.cancel} action="cancel" variant="secondary" type="button" onClick={() => navigate(APPROVERS_PATH)} />
          {canSave && <Button title={text.save} action="save" type="button" onClick={save} loading={busy} disabled={busy} />}
        </ActionFooter>
      }
    >
      {/* 02/12 (alta fidelidade): ~~faixa "Protótipo para apresentação" e o quadro "O que saiu desta ficha"~~
          (o que saiu da ficha do Autorizador está em `docs/ux/funcionalidades/aprovadores-e-alcadas-fusao.md`). */}
      <SimpleGrid columns={columnsForm.threeColumns} gap={6} mb={6} alignItems="end">
        <Select
          name="approver_person"
          label={text.person}
          placeholder={text.personPlaceholder}
          tooltip={text.personHint}
          options={personOptions}
          value={personOptions.find((o) => o.value === draft.user_uuid) ?? null}
          onChange={(option) =>
            set({
              user_uuid: option?.value ?? '',
              // não é encarregado de si mesmo
              supervises: draft.supervises.filter((uuid) => uuid !== option?.value),
            })
          }
          isDisabled={isEditing || !canSave}
          error={tried && (error === 'person' || error === 'duplicate') ? text.errors[error] : undefined}
          isRequired
          noClearable
        />
        <ToggleRow
          label={text.activeLabel}
          hint={text.activeHint}
          checked={draft.active}
          onChange={(active) => set({ active })}
          disabled={!canSave}
        />
        <ToggleRow
          label={text.organizerLabel}
          hint={text.organizerHint}
          checked={draft.expense_organizer}
          onChange={(expense_organizer) => set({ expense_organizer })}
          disabled={!canSave}
        />
      </SimpleGrid>

      {/* 08/12/2026 (dono): "Fazendas que controla" e "É encarregado de" em dois painéis lado a lado
          (caixa cinza `SettingsPanel` + `SelectionList` do kit); ~~`CheckboxListField` em coluna única~~. */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6} mb={6} alignItems="stretch">
        <SettingsPanel title={text.farmsTitle} hint={text.farmsHint}>
          <SelectionList
            items={farms.filter((f) => matches(f.description, farmSearch)).map((f) => ({ value: f.uuid, label: f.description }))}
            total={farms.length}
            selectedValues={draft.farm_uuids}
            onChange={(farm_uuids) => set({ farm_uuids })}
            search={farmSearch}
            onSearch={setFarmSearch}
            searchPlaceholder={text.farmsSearch}
            marker={{ icon: 'location' }}
            labels={listLabels}
            disabled={!canSave}
            error={tried && error === 'farms' ? text.errors.farms : undefined}
          />
        </SettingsPanel>

        <SettingsPanel title={text.supervisesTitle} hint={text.supervisesHint}>
          <SelectionList
            items={supervisable.filter((p) => matches(p.name, peopleSearch)).map((p) => ({ value: p.uuid, label: p.name }))}
            total={supervisable.length}
            selectedValues={draft.supervises}
            onChange={(supervises) => set({ supervises })}
            search={peopleSearch}
            onSearch={setPeopleSearch}
            searchPlaceholder={text.supervisesSearch}
            marker="initials"
            labels={listLabels}
            disabled={!canSave}
          />
          {/* Quem é encarregado desta pessoa (o mesmo vínculo, visto pelo outro lado). */}
          {draft.user_uuid && (
            <Text fontSize="sm" color="fg.muted" mt={3}>
              {supervisedBy.length
                ? text.supervisedBy.replace('{names}', supervisedBy.join(', '))
                : text.supervisedByNone}
            </Text>
          )}
        </SettingsPanel>
      </SimpleGrid>

      {[
        orphans.length ? text.orphanWarning.replace('{names}', orphans.join(', ')) : '',
        selfMissing.length
          ? text.noSupervisorWarning.replace('{places}', [...new Set(selfMissing.map(placeOf))].join('; '))
          : '',
        brokenOthers.length ? text.breaksDoubleApproval.replace('{names}', brokenOthers.join(', ')) : '',
      ]
        .filter(Boolean)
        .map((message) => (
          <Flex key={message} align="flex-start" gap={2} mb={3} px={4} py={3} borderRadius="lg" bg="feedBack.warn" color="feedBack.warnMain">
            <Box pt="2px">
              <Icon name="info" size="sm" />
            </Box>
            <Text fontSize="sm" fontWeight="medium">
              {message}
            </Text>
          </Flex>
        ))}

      {/* "Onde aprova": só leitura, lido das Alçadas de aprovação. */}
      <FormSection title={text.placesTitle} hint={text.placesHint}>
        <Box mt={3} borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="lg" px={4} py={3}>
          {places.length ? (
            <Flex direction="column" gap={2}>
              {places.map((place) => (
                <Text key={`${place.operation_type_uuid}-${place.tierIndex}`} color="strongText">
                  {text.placeLine
                    .replace('{type}', typeName(place.operation_type_uuid))
                    .replace('{band}', bandLabel(place.band, templates, money))
                    .replace('{required}', String(place.required))
                    .replace('{count}', String(place.approvers))}
                </Text>
              ))}
              {!draft.active && (
                <Text fontSize="sm" color="orange.600">
                  {text.placesInactive}
                </Text>
              )}
            </Flex>
          ) : (
            <Text color="fg.muted">{text.placesEmpty}</Text>
          )}
        </Box>
        <Flex mt={3}>
          <Button
            title={text.openTiers}
            variant="outline"
            size="sm"
            type="button"
            onClick={() => navigate(APPROVAL_TIERS_PATH)}
          />
        </Flex>
      </FormSection>

      <DeleteConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={remove}
        isLoading={busy}
        itemName={saved?.name}
        warningText={
          orphansOnDelete.length ? text.orphanWarning.replace('{names}', orphansOnDelete.join(', ')) : undefined
        }
      />
    </FormContainer>
  );
}
