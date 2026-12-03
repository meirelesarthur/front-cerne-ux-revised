// src/pages/CadastrosBase/CentroCusto/prototype/ActivityModelDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar) — "Usar modelo por atividade" (ESP-33, regra 4; aceite 2):
// escolhe a fazenda e as atividades (agricultura, pecuária, administração) e cria os centros já ligados a ela,
// debaixo do nível do catálogo de cada atividade, sem digitar nada. A prévia sai da mesma regra do simulador
// (`activityModel`); a atividade que a fazenda já tem aparece marcada como existente.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Flex, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { Select } from '@/components/Form/Select';
import { Checkbox } from '@/components/ui/checkbox';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { type Activity, activityModel, MODEL_ACTIVITIES } from '@/utils/costCenterRules';
import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { applyActivityModel, type ManagementReference } from '@/pages/Fiscal/prototype/managementStructureService';

export function ActivityModelDialog({
  isOpen,
  onClose,
  reference,
  initialFarm,
  onCreated,
}: {
  isOpen: boolean;
  onClose: () => void;
  reference: ManagementReference | undefined;
  initialFarm: string | null;
  onCreated: (farmUuid: string) => void;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.managementStructure.costCenters.model;
  const common = languageGB.managementStructure.common;
  const farms = reference?.farms ?? [];
  const [farm, setFarm] = useState<string | null>(null);
  const [selected, setSelected] = useState<Activity[]>([...MODEL_ACTIVITIES]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFarm(initialFarm ?? farms[0]?.uuid ?? null);
    setSelected([...MODEL_ACTIVITIES]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const farmRef = farms.find((f) => f.uuid === farm) ?? null;
  const existing = useMemo(
    () =>
      (reference?.centers ?? [])
        .filter((c) => c.analytic)
        .map((c) => ({
          activity: reference?.activity_levels.find((l) => l.uuid === c.parent_uuid)?.activity ?? null,
          farm_uuids: c.farm_uuids,
        })),
    [reference]
  );
  const levelOf = (activity: Activity) => reference?.activity_levels.find((l) => l.activity === activity)?.uuid ?? null;
  const label = (activity: Activity) => text.activities[activity];
  const preview = farmRef ? activityModel(farmRef, MODEL_ACTIVITIES, levelOf, label, existing) : [];
  const toCreate = farmRef ? activityModel(farmRef, selected, levelOf, label, existing) : [];

  async function confirm() {
    if (!farm || toCreate.length === 0) {
      toaster.error({ title: text.nothing });
      return;
    }
    setBusy(true);
    try {
      const created = await applyActivityModel(farm, selected);
      toaster.success({ title: text.createdToast.replace('{count}', String(created.length)) });
      onCreated(farm);
      onClose();
    } catch (err) {
      toaster.error({ title: extractApiErrorMessage(err) ?? text.nothing });
    } finally {
      setBusy(false);
    }
  }

  const farmOptions = farms.map((f) => ({ label: f.name, value: f.uuid }));

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={onClose}
      title={text.title}
      subtitle={text.description}
      size="md"
      footer={
        <Flex gap={3}>
          <Button title={common.cancel} variant="secondary" type="button" onClick={onClose} disabled={busy} />
          <Button title={text.confirm} type="button" onClick={confirm} loading={busy} disabled={busy || toCreate.length === 0} />
        </Flex>
      }
    >
      <Stack gap={5}>
        <Select
          name="model_farm"
          label={text.farm}
          options={farmOptions}
          value={farmOptions.find((o) => o.value === farm) ?? null}
          onChange={(o) => setFarm(o?.value ?? null)}
          noClearable
          disablePortal
        />
        <Stack gap={2}>
          {MODEL_ACTIVITIES.map((activity) => {
            const planned = preview.find((p) => p.activity === activity);
            const checked = !!planned && selected.includes(activity);
            return (
              <Stack key={activity} gap={0}>
                <Checkbox
                  checked={checked}
                  disabled={!planned}
                  onCheckedChange={(e: { checked: boolean | 'indeterminate' }) =>
                    setSelected((current) =>
                      e.checked === true ? [...new Set([...current, activity])] : current.filter((a) => a !== activity)
                    )
                  }
                >
                  {text.activities[activity]}
                </Checkbox>
                <Text fontSize="sm" color="fg.muted" pl="26px">
                  {planned ? text.willCreate.replace('{name}', planned.name) : text.already}
                </Text>
              </Stack>
            );
          })}
        </Stack>
        {toCreate.length === 0 && (
          <Text fontSize="sm" color="fg.muted">
            {text.nothing}
          </Text>
        )}
      </Stack>
    </CustomDialog>
  );
}
