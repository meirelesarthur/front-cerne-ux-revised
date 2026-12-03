// src/pages/CadastrosBase/Perfil/prototype/ProfileCompareDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F10, 03/12/2026; não portar enquanto a API não existir) — "Comparar perfis" (ESP-05): dois
// perfis lado a lado, tarefa a tarefa (Sim, Em parte, Não), com "Só as diferenças" (`compareProfiles`).
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Select } from '@/components/Form/Select';
import { SidePanel } from '@/components/ui/SidePanel';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import { compareProfiles, type TaskState } from '@/utils/profileTasks';

import type { Option } from '@/@types/option';

import type { AccessProfile } from './profilesService';
import { areaLabel, taskLabel } from './profilesView';

const STATE_COLOR: Record<TaskState, string> = {
  on: 'strongText',
  partial: 'feedBack.warnMain',
  off: 'fg.muted',
};

export function ProfileCompareDialog({
  isOpen,
  onClose,
  profiles,
  catalog,
  initialFirst,
}: {
  isOpen: boolean;
  onClose: () => void;
  profiles: AccessProfile[];
  catalog: string[];
  initialFirst?: string;
}) {
  const { languageGB } = useLanguage();
  const T = languageGB.governance.profiles;
  const C = T.compareView;
  const [first, setFirst] = useState<string | null>(null);
  const [second, setSecond] = useState<string | null>(null);
  const [onlyDifferences, setOnlyDifferences] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const a = initialFirst ?? profiles[0]?.uuid ?? null;
    setFirst(a);
    setSecond(profiles.find((p) => p.uuid !== a)?.uuid ?? null);
    setOnlyDifferences(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const options: Option[] = profiles.map((p) => ({ value: p.uuid, label: p.name }));
  const a = profiles.find((p) => p.uuid === first) ?? null;
  const b = profiles.find((p) => p.uuid === second) ?? null;
  const rows =
    a && b && catalog.length > 0 ? compareProfiles(a.permissions, b.permissions, catalog) : [];
  const shown = onlyDifferences ? rows.filter((row) => row.a !== row.b) : rows;
  const stateCell = (state: TaskState) => <Text color={STATE_COLOR[state]}>{C.states[state]}</Text>;

  return (
    <SidePanel isOpen={isOpen} onClose={onClose} title={C.title} size="lg">
      <Stack gap={5}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Select
            name="compare_first"
            label={C.first}
            options={options}
            value={options.find((o) => o.value === first) ?? null}
            onChange={(selected) => setFirst((selected as Option | null)?.value ?? null)}
            noClearable
          />
          <Select
            name="compare_second"
            label={C.second}
            options={options}
            value={options.find((o) => o.value === second) ?? null}
            onChange={(selected) => setSecond((selected as Option | null)?.value ?? null)}
            noClearable
          />
        </SimpleGrid>
        <Box maxW="320px">
          <ToggleRow
            label={C.onlyDifferences}
            checked={onlyDifferences}
            onChange={setOnlyDifferences}
          />
        </Box>
        {a && b && shown.length === 0 ? (
          <Text color="fg.muted">{C.equal}</Text>
        ) : (
          <SimpleTable
            ariaLabel={C.title}
            // Rodada final fiscal (03/12/2026): larguras mínimas que cabem na gaveta de 640 px (antes somavam 600 px
            // e a coluna do segundo perfil ficava cortada atrás da rolagem).
            columns={[
              { key: 'area', header: C.columns.area, minWidth: '100px' },
              { key: 'task', header: C.columns.task, minWidth: '200px' },
              { key: 'a', header: a?.name ?? C.first, minWidth: '120px' },
              { key: 'b', header: b?.name ?? C.second, minWidth: '120px' },
            ]}
            rows={shown.map((row) => ({
              key: row.task.key,
              cells: {
                area: areaLabel(T, row.task.area),
                task: taskLabel(T, row.task),
                a: stateCell(row.a),
                b: stateCell(row.b),
              },
            }))}
          />
        )}
      </Stack>
    </SidePanel>
  );
}

export default ProfileCompareDialog;
