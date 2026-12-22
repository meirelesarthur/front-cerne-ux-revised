// src/pages/BaseRegistrations/TaxReform/shared/MunicipalityPicker.tsx
// -----------------------------------------------------------------------------
// Esteira 116, decisão 11 (18/12) — seletor do município do IBS municipal (5060). Busca por NOME ou CÓDIGO na API
// (`GET /tax-reform/options/municipalities`, paginada) e preenche o código IBGE (7 dígitos) do formulário; a opção
// aparece só como "Nome — UF" (o código IBGE é o valor enviado e não aparece na lista). Na alteração da linha o município já gravado aparece (a chave fica travada).
// Usa o select assíncrono paginado do projeto. O erro do campo (422 `errors.ibge_code`) é mostrado pelo diálogo.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { SelectAsyncPaginate } from '@/components/Form/SelectAsyncPaginate';

import { listTaxReformMunicipalities } from '@/services/v2/TaxReform/tax-reform-service';

import type { TaxReformMunicipality } from '@/@types/v2/TaxReform';

import { municipalityLabel } from './taxReformFields';

interface MunicipalityOption {
  label: string;
  value: string;
}

export interface MunicipalityPickerProps {
  /** Id do campo (também usado como `name` do select). */
  id: string;
  /** Código IBGE escolhido (texto de dígitos; vazio = nenhum). */
  value: string;
  /** Município já gravado na linha em alteração (`{ ibge_code, name, uf }`), para mostrar o nome. */
  saved?: { ibge_code?: unknown; name?: unknown; uf?: unknown } | null;
  onChange: (code: string) => void;
  placeholder: string;
  label: string;
  disabled?: boolean;
  invalid?: boolean;
}

const PAGE_SIZE = 20;

function savedLabel(code: string, saved: MunicipalityPickerProps['saved']): string {
  if (saved && String(saved.ibge_code ?? '') === code) {
    return municipalityLabel({
      ibge_code: code,
      name: typeof saved.name === 'string' ? saved.name : '',
      uf: typeof saved.uf === 'string' ? saved.uf : '',
    });
  }
  return code;
}

export function MunicipalityPicker({
  id,
  value,
  saved,
  onChange,
  placeholder,
  label,
  disabled,
  invalid,
}: MunicipalityPickerProps) {
  const [selected, setSelected] = useState<MunicipalityOption | null>(
    value ? { value, label: savedLabel(value, saved) } : null
  );

  // O formulário reabre/limpa por fora (novo valor inicial): a opção mostrada acompanha.
  useEffect(() => {
    setSelected((current) => {
      if (!value) return null;
      if (current?.value === value) return current;
      return { value, label: savedLabel(value, saved) };
    });
  }, [value, saved]);

  return (
    <SelectAsyncPaginate
      name={id}
      aria-label={label}
      aria-invalid={invalid ? true : undefined}
      placeholder={placeholder}
      value={selected}
      isDisabled={disabled}
      disablePortal
      pageSize={PAGE_SIZE}
      cacheUniqs={[]}
      service={(params) => listTaxReformMunicipalities(params) as never}
      findParams={(search) => ({ search: typeof search === 'string' ? search : search.search })}
      mapOptions={(item: TaxReformMunicipality) => ({
        value: String(item.ibge_code),
        label: municipalityLabel(item),
      })}
      onChange={(option) => {
        const next = (option as MunicipalityOption | null) ?? null;
        setSelected(next);
        onChange(next?.value ?? '');
      }}
    />
  );
}

export default MunicipalityPicker;
