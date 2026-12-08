// src/pages/Onboarding/steps/ContractorCityPicker.tsx
// K-13: escolha manual de UF + cidade quando o ViaCEP não conhece o CEP (ou falha). A cidade vem de
// `GET /public/signup/cities` (público, sem Sanctum nem `X-Farm-Id`), com debounce de 300 ms; o
// `ibge` devolvido é o `cityIbge` aceito pela API. Montado só no modo manual, então a query só
// existe quando necessária.

import { useEffect, useMemo, useState } from 'react';

import { Flex, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { Select } from '@/components/Form/Select';
import { SelectCombobox } from '@/components/Form/SelectCombobox';

import { searchSignupCities } from '@/services/v2/Signup/signup-public-service';

import type { Option } from '@/@types/option';

export const CITY_SEARCH_DEBOUNCE_MS = 300;

// Nomes dos estados (invariantes nos três idiomas): a opção mostra "GO — Goiás" (B3-06).
const UF_NAMES: Record<string, string> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AM: 'Amazonas',
  AP: 'Amapá',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MG: 'Minas Gerais',
  MS: 'Mato Grosso do Sul',
  MT: 'Mato Grosso',
  PA: 'Pará',
  PB: 'Paraíba',
  PE: 'Pernambuco',
  PI: 'Piauí',
  PR: 'Paraná',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SE: 'Sergipe',
  SP: 'São Paulo',
  TO: 'Tocantins',
};

// Opção de UF com sigla e nome ("GO — Goiás"); o `value` segue sendo a sigla.
export const ufOption = (sigla: string): Option<string> => ({
  label: UF_NAMES[sigla] ? `${sigla} — ${UF_NAMES[sigla]}` : sigla,
  value: sigla,
});

const UF_OPTIONS: Option<string>[] = Object.keys(UF_NAMES).map(ufOption);
const MIN_SEARCH = 2;

interface Labels {
  state: string;
  city: string;
  cityPlaceholder: string;
  cityLoading: string;
  cityEmpty: string;
  cityLoadError: string;
  cityRetry: string;
  hint: string;
}

interface Props {
  uf: Option<string> | null;
  city: Option<string> | null;
  onUfChange: (uf: Option<string> | null) => void;
  onCityChange: (city: Option<string> | null, uf: string) => void;
  cityError?: string;
  labels: Labels;
}

export function ContractorCityPicker({
  uf,
  city,
  onUfChange,
  onCityChange,
  cityError,
  labels,
}: Props) {
  const [term, setTerm] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const id = setTimeout(() => setDebounced(term.trim()), CITY_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [term]);

  // Depois de escolher, o combobox ecoa o rótulo no input: não é uma nova busca.
  const search =
    debounced.length >= MIN_SEARCH && debounced !== city?.label ? debounced : undefined;
  const ufValue = uf?.value ?? '';

  const query = useQuery({
    queryKey: ['signup-cities', ufValue, search ?? ''],
    queryFn: async () => (await searchSignupCities(ufValue, search)).data,
    enabled: !!ufValue,
    staleTime: 60 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const options = useMemo<Option<string>[]>(
    () => (query.data ?? []).map((c) => ({ label: c.name, value: c.ibge })),
    [query.data]
  );

  const busy = query.isFetching || term.trim() !== debounced;

  return (
    <Flex direction="column" gap={2} gridColumn={{ base: 'auto', md: '1 / -1' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 16,
        }}
      >
        <Select
          name="contractorUf"
          label={labels.state}
          isRequired
          options={UF_OPTIONS}
          ariaLabel={labels.state}
          value={uf}
          onChange={(o) => {
            setTerm('');
            setDebounced('');
            onUfChange(o as Option<string> | null);
          }}
          helperText={labels.hint}
          disablePortal
        />
        <SelectCombobox<string>
          name="contractorCity"
          label={labels.city}
          isRequired
          value={city}
          onChange={(o) => onCityChange(o, ufValue)}
          options={options}
          placeholder={labels.cityPlaceholder}
          ariaLabel={labels.city}
          disabled={!ufValue}
          serverFilter
          onSearchChange={setTerm}
          emptyLabel={busy ? labels.cityLoading : labels.cityEmpty}
          error={cityError}
        />
      </div>
      {query.isError && (
        <Flex align="center" gap={3} role="alert">
          <Text fontSize="sm" color="danger.default">
            {labels.cityLoadError}
          </Text>
          <Button
            type="button"
            variant="outline"
            title={labels.cityRetry}
            onClick={() => void query.refetch()}
          />
        </Flex>
      )}
    </Flex>
  );
}

export default ContractorCityPicker;
