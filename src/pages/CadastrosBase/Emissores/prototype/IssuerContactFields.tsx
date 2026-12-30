// src/pages/CadastrosBase/Emissores/prototype/IssuerContactFields.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar) — contato e endereço do emitente, igual ao front oficial: CEP que completa
// a rua, o bairro e a cidade (só os campos vazios; nunca troca o que a pessoa escreveu), município pela busca de cidades
// (traz a UF junto) e telefone e e-mail. Usado na ficha do emissor e no passo 1 da implantação fiscal.
// -----------------------------------------------------------------------------

import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { SelectAsyncPaginate } from '@/components/Form/SelectAsyncPaginate';

import { useLanguage } from '@/hooks/useLanguage';

import { listCityOptions } from '@/services/v2/Cities/city-service';
import { getAddressByCep } from '@/services/viacep';

import type { CityListItem } from '@/@types/v2/Cities';

export interface IssuerContact {
  zip_code: string;
  street: string;
  street_number: string;
  district: string;
  city: string | null;
  uf: string | null;
  phone: string;
  email: string;
}

export interface IssuerContactFieldsProps {
  value: IssuerContact;
  onChange: (patch: Partial<IssuerContact>) => void;
  errors: Partial<Record<keyof IssuerContact, string>>;
  /** Endereço obrigatório (quem emite nota). */
  addressRequired?: boolean;
  /** Telefone e e-mail obrigatórios (ficha do emissor; no assistente são opcionais). */
  contactRequired?: boolean;
  /** O município já está em outro grupo da tela (passo 1 da implantação). */
  hideCity?: boolean;
}

const SEPARATOR = '|';

/** Município pela busca de cidades: a UF vem junto. */
export function IssuerCityField({
  city,
  uf,
  onChange,
  label,
  error,
  isRequired,
}: {
  city: string | null;
  uf: string | null;
  onChange: (patch: { city: string | null; uf: string | null }) => void;
  label?: string;
  error?: string;
  isRequired?: boolean;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalIssuers.detail;
  return (
    <SelectAsyncPaginate
      name="city"
      label={label ?? text.fields.city}
      placeholder={text.cityPlaceholder}
      value={city ? { label: `${city} — ${uf ?? ''}`, value: `${city}${SEPARATOR}${uf ?? ''}` } : null}
      onChange={(option) => {
        const [title = '', letter = ''] = ((option as { value: string } | null)?.value ?? '').split(SEPARATOR);
        onChange({ city: title || null, uf: letter || null });
      }}
      service={listCityOptions}
      findParams={(search) => ({ search })}
      mapOptions={(item: CityListItem) => ({
        label: `${item.title} — ${item.state?.letter ?? ''}`,
        value: `${item.title}${SEPARATOR}${item.state?.letter ?? ''}`,
      })}
      error={error}
      isRequired={isRequired}
    />
  );
}

export function IssuerContactFields({ value, onChange, errors, addressRequired, contactRequired, hideCity }: IssuerContactFieldsProps) {
  const { languageGB } = useLanguage();
  const F = languageGB.fiscalIssuers.detail.fields;

  async function completeByZipCode() {
    const digits = value.zip_code.replace(/\D/g, '');
    if (digits.length !== 8) return;
    const address = await getAddressByCep(digits);
    if (!address) return;
    onChange({
      ...(value.street.trim() || !address.logradouro ? {} : { street: address.logradouro }),
      ...(value.district.trim() || !address.bairro ? {} : { district: address.bairro }),
      ...(value.city || !address.localidade ? {} : { city: address.localidade, uf: address.uf }),
    });
  }

  return (
    <>
      <MaskedInput
        kind="cep"
        name="zip_code"
        label={F.zipCode}
        value={value.zip_code}
        onChange={(event) => onChange({ zip_code: event.target.value })}
        onBlur={() => void completeByZipCode()}
        error={errors.zip_code}
        isRequired={addressRequired}
      />
      {!hideCity && (
        <IssuerCityField city={value.city} uf={value.uf} onChange={onChange} error={errors.city} isRequired={addressRequired} />
      )}
      <Input
        name="street"
        label={F.street}
        value={value.street}
        maxLength={50}
        onChange={(event) => onChange({ street: event.target.value })}
        error={errors.street}
        isRequired={addressRequired}
      />
      <Input
        name="street_number"
        label={F.streetNumber}
        value={value.street_number}
        maxLength={10}
        onChange={(event) => onChange({ street_number: event.target.value })}
        error={errors.street_number}
        isRequired={addressRequired}
      />
      <Input
        name="district"
        label={F.district}
        value={value.district}
        maxLength={40}
        onChange={(event) => onChange({ district: event.target.value })}
        error={errors.district}
        isRequired={addressRequired}
      />
      <MaskedInput
        kind="phone"
        name="phone"
        label={F.phone}
        value={value.phone}
        onChange={(event) => onChange({ phone: event.target.value })}
        error={errors.phone}
        isRequired={contactRequired}
      />
      <Input
        name="email"
        label={F.email}
        value={value.email}
        maxLength={50}
        onChange={(event) => onChange({ email: event.target.value })}
        error={errors.email}
        isRequired={contactRequired}
      />
    </>
  );
}

export default IssuerContactFields;
