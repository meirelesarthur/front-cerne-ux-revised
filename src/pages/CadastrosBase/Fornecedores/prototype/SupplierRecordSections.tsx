// src/pages/CadastrosBase/Fornecedores/prototype/SupplierRecordSections.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (08/12/2026; não portar enquanto a API não existir) — o conteúdo das abas da ficha do fornecedor. Só
// compõe o kit (`FormSection`, `RepeaterList`, `ToggleRow`, `Select`, `Input`, `NumberInput`, `SimpleTable`,
// `DetailGrid`, `StatusTag`, `ChangeHistory`). As abas que a pessoa preenche (Geral, Endereços e contatos, Condições
// comerciais, Dados bancários) recebem a ficha, devolvem a ficha mudada e mostram a frase de cada campo recusado
// (as mesmas do simulador); em leitura (`readOnly`) os mesmos campos ficam desabilitados. As abas de leitura
// (Produtos fornecidos, Cotações e ordens, Histórico) mostram o que vem dos outros cadastros, com link.
// -----------------------------------------------------------------------------

import { SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { DetailGrid } from '@/components/Form/DetailGrid';
import { Input } from '@/components/Form/Input';
import { NumberInput } from '@/components/Form/NumberInput';
import { Select } from '@/components/Form/Select';
import { FormSection } from '@/components/FormSection';
import { ChangeHistory } from '@/components/ui/ChangeHistory';
import { RepeaterList } from '@/components/ui/RepeaterList';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';
import { formatCepProgressive, formatCpfCnpjProgressive, formatPhoneProgressive } from '@/utils/masks/document';
import {
  SUPPLIER_ACCOUNT_KINDS,
  SUPPLIER_ADDRESS_KINDS,
  SUPPLIER_CATEGORIES,
  SUPPLIER_FREIGHTS,
  SUPPLIER_PIX_KINDS,
  SUPPLIER_TAX_REGIMES,
  type SupplierAccountKind,
  type SupplierAddress,
  type SupplierAddressKind,
  type SupplierBankAccount,
  type SupplierContact,
  type SupplierFreight,
  supplierOnTimeRate,
  type SupplierPerson,
  type SupplierPixKind,
  type SupplierRecordData,
  type SupplierTaxRegime,
  supplierWinRate,
} from '@/utils/supplierRecordRules';

import { quotationEntityPath, requestViewPath } from '@/pages/Administrativo/Cotacoes/prototype/quotationEntity';
import { purchaseOrderEntityPath } from '@/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity';
import { CodeLink } from '@/pages/Administrativo/Solicitacao/prototype/PurchaseOrderProcessBar';
import { PRODUCTS_ROUTE } from '@/pages/Fiscal/prototype/productFiscalService';

import type { Option } from '@/@types/option';

import type { SupplierChange, SupplierProductRow, SupplierPurchases } from './supplierRecordService';

export type SupplierErrors = Record<string, string>;

export interface SupplierSectionProps {
  data: SupplierRecordData;
  onChange: (next: SupplierRecordData) => void;
  errors: SupplierErrors;
  readOnly: boolean;
}

let keySeq = 0;
/** Chave estável de linha nova (a ficha não grava a chave como dado). */
const newRowKey = (prefix: string) => {
  keySeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${keySeq}`;
};

const pick = <T extends string>(options: Option<T>[], value: T | null | undefined) =>
  options.find((o) => o.value === value) ?? null;

function useSupplierText() {
  const { languageGB } = useLanguage();
  return languageGB.supplierRecord;
}

function SectionError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Text fontSize="sm" color="feedBack.errorMain" role="alert">
      {message}
    </Text>
  );
}

// ---- Geral -------------------------------------------------------------------------------------------------------

export function SupplierGeneralSection({ data, onChange, errors, readOnly }: SupplierSectionProps) {
  const text = useSupplierText();
  const F = text.general.fields;
  const persons: Option<SupplierPerson>[] = (['PJ', 'PF'] as SupplierPerson[]).map((value) => ({
    value,
    label: text.persons[value],
  }));
  const regimes: Option<SupplierTaxRegime>[] = SUPPLIER_TAX_REGIMES.map((value) => ({
    value,
    label: text.regimes[value],
  }));
  const company = data.person === 'PJ';

  return (
    <Stack gap={6}>
      <FormSection title={text.general.sections.identification}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Input
            name="name"
            label={company ? F.name : F.nameIndividual}
            value={data.name}
            onChange={(event) => onChange({ ...data, name: event.target.value })}
            error={errors.name}
            isRequired
            disabled={readOnly}
          />
          <Input
            name="nickname"
            label={F.nickname}
            value={data.nickname ?? ''}
            onChange={(event) => onChange({ ...data, nickname: event.target.value || null })}
            disabled={readOnly}
          />
          <Input
            name="email"
            label={F.email}
            value={data.email ?? ''}
            onChange={(event) => onChange({ ...data, email: event.target.value || null })}
            error={errors.email}
            disabled={readOnly}
          />
          <Input
            name="phone"
            label={F.phone}
            value={data.phone ?? ''}
            onChange={(event) => onChange({ ...data, phone: formatPhoneProgressive(event.target.value) || null })}
            disabled={readOnly}
          />
        </SimpleGrid>
      </FormSection>
      <FormSection title={text.general.sections.fiscal}>
        <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap={4}>
          <Select
            name="person"
            label={F.person}
            options={persons}
            value={pick(persons, data.person)}
            // Trocar o tipo de pessoa limpa o documento (CNPJ e CPF têm tamanhos diferentes).
            onChange={(option: Option<SupplierPerson> | null) =>
              onChange({ ...data, person: option?.value ?? 'PJ', document: null })
            }
            noClearable
            isDisabled={readOnly}
          />
          <Input
            name="document"
            label={company ? F.cnpj : F.cpf}
            value={data.document ?? ''}
            onChange={(event) => onChange({ ...data, document: formatCpfCnpjProgressive(event.target.value) || null })}
            error={errors.document}
            isRequired
            disabled={readOnly}
          />
          <Select
            name="tax_regime"
            label={F.taxRegime}
            placeholder={text.selectPlaceholder}
            options={regimes}
            value={pick(regimes, data.tax_regime)}
            onChange={(option: Option<SupplierTaxRegime> | null) => onChange({ ...data, tax_regime: option?.value ?? null })}
            error={errors.tax_regime}
            isRequired
            isDisabled={readOnly}
          />
          {company && (
            <Input
              name="state_registration"
              label={F.stateRegistration}
              value={data.state_registration_exempt ? text.general.exempt : (data.state_registration ?? '')}
              onChange={(event) => onChange({ ...data, state_registration: event.target.value || null })}
              error={errors.state_registration}
              isRequired={!data.state_registration_exempt}
              disabled={readOnly || data.state_registration_exempt}
            />
          )}
        </SimpleGrid>
        {company && (!readOnly || data.state_registration_exempt) && (
          <ToggleRow
            label={F.exempt}
            hint={text.general.hints.exempt}
            checked={data.state_registration_exempt}
            onChange={(checked) =>
              onChange({ ...data, state_registration_exempt: checked, state_registration: checked ? null : data.state_registration })
            }
            disabled={readOnly}
          />
        )}
      </FormSection>
      <FormSection title={text.general.sections.supply} hint={text.general.hints.categories}>
        <SectionError message={errors.categories} />
        <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap={3}>
          {SUPPLIER_CATEGORIES.filter((category) => !readOnly || data.categories.includes(category)).map((category) => (
            <ToggleRow
              key={category}
              label={text.categories[category]}
              checked={data.categories.includes(category)}
              onChange={(checked) =>
                onChange({
                  ...data,
                  categories: SUPPLIER_CATEGORIES.filter((c) => (c === category ? checked : data.categories.includes(c))),
                })
              }
              disabled={readOnly}
            />
          ))}
        </SimpleGrid>
      </FormSection>
    </Stack>
  );
}

// ---- Endereços e contatos ----------------------------------------------------------------------------------------

const EMPTY_ADDRESS = (kind: SupplierAddressKind): SupplierAddress => ({
  key: newRowKey('ad'),
  kind,
  zip: null,
  street: null,
  number: null,
  district: null,
  city: null,
  state: null,
});

const EMPTY_CONTACT = (receives: boolean): SupplierContact => ({
  key: newRowKey('ct'),
  name: null,
  role: null,
  email: null,
  phone: null,
  receives_quotation: receives,
});

const addressLine = (a: SupplierAddress) =>
  [[a.street, a.number].filter(Boolean).join(', '), a.district].filter(Boolean).join(' — ') || '—';

export function SupplierContactsSection({ data, onChange, errors, readOnly }: SupplierSectionProps) {
  const text = useSupplierText();
  const F = text.contacts.fields;
  const kinds: Option<SupplierAddressKind>[] = SUPPLIER_ADDRESS_KINDS.map((value) => ({
    value,
    label: text.contacts.addressKinds[value],
  }));
  const setAddress = (index: number, patch: Partial<SupplierAddress>) =>
    onChange({ ...data, addresses: data.addresses.map((a, i) => (i === index ? { ...a, ...patch } : a)) });
  const setContact = (index: number, patch: Partial<SupplierContact>) =>
    onChange({ ...data, contacts: data.contacts.map((c, i) => (i === index ? { ...c, ...patch } : c)) });
  /** Um só contato recebe o link de cotação: marcar um desmarca os outros. */
  const makeReceiver = (index: number, checked: boolean) =>
    onChange({
      ...data,
      contacts: data.contacts.map((c, i) => ({
        ...c,
        receives_quotation: i === index ? checked : checked ? false : c.receives_quotation,
      })),
    });

  if (readOnly) {
    return (
      <Stack gap={6}>
        {data.addresses.length > 0 && (
          <FormSection title={text.contacts.sections.addresses}>
            <SimpleTable
              ariaLabel={text.contacts.sections.addresses}
              columns={[
                { key: 'kind', header: F.kind, minWidth: '140px' },
                { key: 'address', header: F.address, minWidth: '260px' },
                { key: 'city', header: `${F.city}/${F.state}`, minWidth: '160px' },
                { key: 'zip', header: F.zip, minWidth: '110px' },
              ]}
              rows={data.addresses.map((a) => ({
                key: a.key,
                cells: {
                  kind: text.contacts.addressKinds[a.kind],
                  address: addressLine(a),
                  city: [a.city, a.state].filter(Boolean).join('/') || '—',
                  zip: a.zip ?? '—',
                },
              }))}
            />
          </FormSection>
        )}
        {data.contacts.length > 0 && (
          <FormSection title={text.contacts.sections.contacts}>
            <SimpleTable
              ariaLabel={text.contacts.sections.contacts}
              columns={[
                { key: 'name', header: F.name, minWidth: '200px' },
                { key: 'role', header: F.role, minWidth: '160px' },
                { key: 'email', header: F.email, minWidth: '220px' },
                { key: 'phone', header: F.phone, minWidth: '150px' },
                { key: 'quotation', header: '', minWidth: '190px' },
              ]}
              rows={data.contacts.map((c) => ({
                key: c.key,
                cells: {
                  name: <Text fontWeight="medium">{c.name ?? '—'}</Text>,
                  role: c.role ?? '—',
                  email: c.email ?? '—',
                  phone: c.phone ?? '—',
                  quotation: c.receives_quotation ? <StatusTag size="sm" label={F.receivesQuotation} color="green.600" /> : '',
                },
              }))}
            />
          </FormSection>
        )}
      </Stack>
    );
  }

  return (
    <Stack gap={6}>
      <FormSection title={text.contacts.sections.addresses}>
        <RepeaterList
          count={data.addresses.length}
          rowKey={(index) => data.addresses[index].key}
          align="start"
          addLabel={text.contacts.addAddress}
          emptyText={text.contacts.emptyAddresses}
          onAdd={() =>
            onChange({ ...data, addresses: [...data.addresses, EMPTY_ADDRESS(data.addresses.length === 0 ? 'sede' : 'entrega')] })
          }
          onRemove={(index) => onChange({ ...data, addresses: data.addresses.filter((_, i) => i !== index) })}
          renderRow={(index) => {
            const address = data.addresses[index];
            const at = `addresses.${index}`;
            return (
              <SimpleGrid
                columns={{ base: 1, md: 4 }}
                gap={4}
                pb={3}
                borderBottomWidth="1px"
                borderColor="semanticNeutral.200"
                data-testid={`address-${index}`}
              >
                <Select
                  name={`${at}.kind`}
                  label={F.kind}
                  options={kinds}
                  value={pick(kinds, address.kind)}
                  onChange={(option: Option<SupplierAddressKind> | null) => setAddress(index, { kind: option?.value ?? 'sede' })}
                  noClearable
                />
                <Input
                  name={`${at}.zip`}
                  label={F.zip}
                  value={address.zip ?? ''}
                  onChange={(event) => setAddress(index, { zip: formatCepProgressive(event.target.value) || null })}
                />
                <Input
                  name={`${at}.street`}
                  label={F.street}
                  value={address.street ?? ''}
                  onChange={(event) => setAddress(index, { street: event.target.value || null })}
                  error={errors[`${at}.street`]}
                  isRequired
                />
                <Input
                  name={`${at}.number`}
                  label={F.number}
                  value={address.number ?? ''}
                  onChange={(event) => setAddress(index, { number: event.target.value || null })}
                />
                <Input
                  name={`${at}.district`}
                  label={F.district}
                  value={address.district ?? ''}
                  onChange={(event) => setAddress(index, { district: event.target.value || null })}
                />
                <Input
                  name={`${at}.city`}
                  label={F.city}
                  value={address.city ?? ''}
                  onChange={(event) => setAddress(index, { city: event.target.value || null })}
                  error={errors[`${at}.city`]}
                  isRequired
                />
                <Input
                  name={`${at}.state`}
                  label={F.state}
                  value={address.state ?? ''}
                  maxLength={2}
                  onChange={(event) => setAddress(index, { state: event.target.value.toUpperCase() || null })}
                  error={errors[`${at}.state`]}
                  isRequired
                />
              </SimpleGrid>
            );
          }}
        />
      </FormSection>
      <FormSection title={text.contacts.sections.contacts}>
        <SectionError message={errors['contacts.quotation']} />
        <RepeaterList
          count={data.contacts.length}
          rowKey={(index) => data.contacts[index].key}
          align="start"
          addLabel={text.contacts.addContact}
          emptyText={text.contacts.emptyContacts}
          onAdd={() => onChange({ ...data, contacts: [...data.contacts, EMPTY_CONTACT(data.contacts.length === 0)] })}
          onRemove={(index) => {
            const remaining = data.contacts.filter((_, i) => i !== index);
            // Saiu quem recebia o link: o primeiro que sobrou passa a receber.
            if (data.contacts[index].receives_quotation && remaining.length > 0) {
              remaining[0] = { ...remaining[0], receives_quotation: true };
            }
            onChange({ ...data, contacts: remaining });
          }}
          renderRow={(index) => {
            const contact = data.contacts[index];
            const at = `contacts.${index}`;
            return (
              <Stack gap={3} pb={3} borderBottomWidth="1px" borderColor="semanticNeutral.200" data-testid={`contact-${index}`}>
                <SimpleGrid columns={{ base: 1, md: 4 }} gap={4}>
                  <Input
                    name={`${at}.name`}
                    label={F.name}
                    value={contact.name ?? ''}
                    onChange={(event) => setContact(index, { name: event.target.value || null })}
                    error={errors[`${at}.name`]}
                    isRequired
                  />
                  <Input
                    name={`${at}.role`}
                    label={F.role}
                    value={contact.role ?? ''}
                    onChange={(event) => setContact(index, { role: event.target.value || null })}
                  />
                  <Input
                    name={`${at}.email`}
                    label={F.email}
                    value={contact.email ?? ''}
                    onChange={(event) => setContact(index, { email: event.target.value || null })}
                    error={errors[`${at}.email`]}
                  />
                  <Input
                    name={`${at}.phone`}
                    label={F.phone}
                    value={contact.phone ?? ''}
                    onChange={(event) => setContact(index, { phone: formatPhoneProgressive(event.target.value) || null })}
                  />
                </SimpleGrid>
                <ToggleRow
                  label={F.receivesQuotation}
                  hint={text.contacts.hints.receivesQuotation}
                  checked={contact.receives_quotation}
                  onChange={(checked) => makeReceiver(index, checked)}
                />
              </Stack>
            );
          }}
        />
      </FormSection>
    </Stack>
  );
}

// ---- Condições comerciais ----------------------------------------------------------------------------------------

export function SupplierCommercialSection({ data, onChange, errors, readOnly }: SupplierSectionProps) {
  const text = useSupplierText();
  const F = text.commercial.fields;
  const { commercial } = data;
  const freights: Option<SupplierFreight>[] = SUPPLIER_FREIGHTS.map((value) => ({
    value,
    label: text.commercial.freights[value],
  }));
  const set = (patch: Partial<SupplierRecordData['commercial']>) => onChange({ ...data, commercial: { ...commercial, ...patch } });

  return (
    <FormSection title={text.commercial.section}>
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap={4}>
        <Input
          name="commercial.payment_terms"
          label={F.paymentTerms}
          placeholder={readOnly ? undefined : text.commercial.placeholders.paymentTerms}
          value={commercial.payment_terms ?? ''}
          onChange={(event) => set({ payment_terms: event.target.value || null })}
          disabled={readOnly}
        />
        <NumberInput
          name="commercial.lead_time_days"
          label={F.leadTime}
          tooltip={text.commercial.hints.leadTime}
          value={commercial.lead_time_days}
          onValueChange={(lead_time_days) => set({ lead_time_days })}
          error={errors['commercial.lead_time_days']}
          disabled={readOnly}
        />
        <Select
          name="commercial.freight"
          label={F.freight}
          tooltip={text.commercial.hints.freight}
          placeholder={text.selectPlaceholder}
          options={freights}
          value={pick(freights, commercial.freight)}
          onChange={(option: Option<SupplierFreight> | null) => set({ freight: option?.value ?? null })}
          isDisabled={readOnly}
        />
        {readOnly ? (
          <Input
            name="commercial.minimum_order"
            label={F.minimumOrder}
            value={commercial.minimum_order === null ? text.commercial.noMinimum : formatCurrencyBRL(commercial.minimum_order)}
            onChange={() => undefined}
            disabled
          />
        ) : (
          <NumberInput
            name="commercial.minimum_order"
            label={F.minimumOrder}
            allowDot
            decimalPlaces={2}
            value={commercial.minimum_order}
            onValueChange={(minimum_order) => set({ minimum_order })}
            error={errors['commercial.minimum_order']}
          />
        )}
      </SimpleGrid>
      <ToggleRow
        label={F.acceptsPartial}
        hint={text.commercial.hints.acceptsPartial}
        checked={commercial.accepts_partial}
        onChange={(accepts_partial) => set({ accepts_partial })}
        disabled={readOnly}
      />
    </FormSection>
  );
}

// ---- Produtos fornecidos (visão inversa do D-50) -----------------------------------------------------------------

const formatFactor = (value: number | null) =>
  value === null ? '—' : value.toLocaleString('pt-BR', { maximumFractionDigits: 4 });

export function SupplierProductsSection({ products }: { products: SupplierProductRow[] }) {
  const text = useSupplierText();
  const T = text.products.table;
  return (
    <FormSection title={text.products.section} hint={text.products.hint}>
      <SimpleTable
        ariaLabel={text.products.section}
        columns={[
          { key: 'product', header: T.product, minWidth: '300px' },
          { key: 'code', header: T.supplierCode, minWidth: '180px' },
          { key: 'packaging', header: T.packaging, minWidth: '110px' },
          { key: 'factor', header: T.factor, align: 'right', minWidth: '100px' },
          { key: 'default', header: T.isDefault, minWidth: '150px' },
        ]}
        rows={products.map((row) => ({
          key: `${row.product_uuid}-${row.supplier_code}`,
          cells: {
            product: (
              <Stack gap={0}>
                <Text>
                  <CodeLink to={`${PRODUCTS_ROUTE}/${row.product_uuid}/detalhe`}>{row.product_code}</CodeLink>{' '}
                  {row.product_description}
                </Text>
                {!row.product_enabled && (
                  <Text fontSize="xs" color="fg.muted">
                    {text.products.inactiveProduct}
                  </Text>
                )}
              </Stack>
            ),
            code: <Text fontVariantNumeric="tabular-nums">{row.supplier_code ?? '—'}</Text>,
            packaging: row.unit ?? '—',
            factor: text.products.conversions[row.conversion].replace('{factor}', formatFactor(row.factor)),
            default: row.is_default ? <StatusTag size="sm" label={text.products.defaultTag} color="green.600" /> : '—',
          },
        }))}
      />
    </FormSection>
  );
}

// ---- Cotações e ordens -------------------------------------------------------------------------------------------

const percent = (value: number | null) => (value === null ? '—' : `${value}%`);

export function SupplierPurchasesSection({ purchases }: { purchases: SupplierPurchases }) {
  const text = useSupplierText();
  const P = text.purchases;
  const { stats, quotations, orders } = purchases;
  const onTime = supplierOnTimeRate(stats);

  return (
    <Stack gap={6}>
      <FormSection title={P.sections.summary}>
        <DetailGrid
          columns={{ base: 1, sm: 2, md: 3, lg: 5 }}
          items={[
            {
              itemKey: 'answered',
              label: P.stats.answered,
              value: P.answeredOf.replace('{answered}', String(stats.answered)).replace('{invited}', String(stats.invited)),
            },
            { itemKey: 'win', label: P.stats.winRate, hint: P.hints.winRate, value: percent(supplierWinRate(stats)) },
            { itemKey: 'open', label: P.stats.openOrders, value: String(stats.open_orders) },
            { itemKey: 'concluded', label: P.stats.concludedOrders, value: String(stats.concluded_orders) },
            {
              itemKey: 'ontime',
              label: P.stats.onTime,
              hint: P.hints.onTime,
              value:
                onTime === null
                  ? '—'
                  : `${percent(onTime)} (${P.onTimeOf.replace('{onTime}', String(stats.on_time)).replace('{deliveries}', String(stats.deliveries))})`,
            },
          ]}
        />
      </FormSection>
      {quotations.length > 0 && (
        <FormSection title={P.sections.quotations}>
          <SimpleTable
            ariaLabel={P.sections.quotations}
            columns={[
              { key: 'code', header: P.table.code, minWidth: '90px' },
              { key: 'description', header: P.table.description, minWidth: '280px' },
              { key: 'date', header: P.table.date, minWidth: '110px' },
              { key: 'result', header: P.table.result, minWidth: '170px' },
              { key: 'total', header: P.table.total, align: 'right', minWidth: '140px' },
            ]}
            rows={quotations.map((row) => ({
              key: row.uuid,
              cells: {
                code: (
                  <CodeLink to={row.stage === 'solicitacao' ? requestViewPath(row.uuid) : quotationEntityPath(row.uuid)}>
                    {row.code}
                  </CodeLink>
                ),
                description: row.description,
                date: formatDate(row.date),
                result: row.won ? (
                  <StatusTag size="sm" label={P.results.won} color="green.600" />
                ) : row.answered ? (
                  P.results.answered
                ) : (
                  <Text color="fg.muted">{P.results.waiting}</Text>
                ),
                total: row.total === null ? '—' : formatCurrencyBRL(row.total),
              },
            }))}
          />
        </FormSection>
      )}
      {orders.length > 0 && (
        <FormSection title={P.sections.orders}>
          <SimpleTable
            ariaLabel={P.sections.orders}
            columns={[
              { key: 'code', header: P.table.code, minWidth: '90px' },
              { key: 'description', header: P.table.description, minWidth: '280px' },
              { key: 'date', header: P.table.date, minWidth: '110px' },
              { key: 'forecast', header: P.table.forecast, minWidth: '150px' },
              { key: 'status', header: P.table.status, minWidth: '170px' },
              { key: 'total', header: P.table.total, align: 'right', minWidth: '140px' },
            ]}
            rows={orders.map((row) => ({
              key: row.uuid,
              cells: {
                code: <CodeLink to={purchaseOrderEntityPath(row.uuid)}>{row.code}</CodeLink>,
                description: row.description,
                date: formatDate(row.date),
                forecast: row.forecast ? formatDate(row.forecast) : '—',
                status: row.status_label,
                total: formatCurrencyBRL(row.total),
              },
            }))}
          />
        </FormSection>
      )}
    </Stack>
  );
}

// ---- Dados bancários ---------------------------------------------------------------------------------------------

const EMPTY_ACCOUNT = (isDefault: boolean): SupplierBankAccount => ({
  key: newRowKey('bk'),
  bank: null,
  agency: null,
  account: null,
  kind: 'corrente',
  pix_kind: null,
  pix_key: null,
  is_default: isDefault,
});

export function SupplierBankSection({ data, onChange, errors, readOnly }: SupplierSectionProps) {
  const text = useSupplierText();
  const F = text.bank.fields;
  const kinds: Option<SupplierAccountKind>[] = SUPPLIER_ACCOUNT_KINDS.map((value) => ({ value, label: text.bank.kinds[value] }));
  const pixKinds: Option<SupplierPixKind>[] = SUPPLIER_PIX_KINDS.map((value) => ({ value, label: text.bank.pixKinds[value] }));
  const setAccount = (index: number, patch: Partial<SupplierBankAccount>) =>
    onChange({ ...data, bank_accounts: data.bank_accounts.map((b, i) => (i === index ? { ...b, ...patch } : b)) });
  /** Uma só conta padrão: marcar uma desmarca as outras. */
  const makeDefault = (index: number, checked: boolean) =>
    onChange({
      ...data,
      bank_accounts: data.bank_accounts.map((b, i) => ({
        ...b,
        is_default: i === index ? checked : checked ? false : b.is_default,
      })),
    });

  if (readOnly) {
    return (
      <FormSection title={text.bank.section}>
        <SimpleTable
          ariaLabel={text.bank.section}
          columns={[
            { key: 'bank', header: F.bank, minWidth: '220px' },
            { key: 'agency', header: F.agency, minWidth: '100px' },
            { key: 'account', header: F.account, minWidth: '120px' },
            { key: 'kind', header: F.kind, minWidth: '140px' },
            { key: 'pix', header: F.pixKey, minWidth: '260px' },
            { key: 'default', header: '', minWidth: '100px' },
          ]}
          rows={data.bank_accounts.map((b) => ({
            key: b.key,
            cells: {
              bank: <Text fontWeight="medium">{b.bank ?? '—'}</Text>,
              agency: <Text fontVariantNumeric="tabular-nums">{b.agency ?? '—'}</Text>,
              account: <Text fontVariantNumeric="tabular-nums">{b.account ?? '—'}</Text>,
              kind: text.bank.kinds[b.kind],
              pix: b.pix_kind && b.pix_key ? `${text.bank.pixKinds[b.pix_kind]}: ${b.pix_key}` : text.bank.noPix,
              default: b.is_default ? <StatusTag size="sm" label={text.bank.defaultTag} color="green.600" /> : '',
            },
          }))}
        />
      </FormSection>
    );
  }

  return (
    <FormSection title={text.bank.section}>
      <SectionError message={errors['bank_accounts.default']} />
      <RepeaterList
        count={data.bank_accounts.length}
        rowKey={(index) => data.bank_accounts[index].key}
        align="start"
        addLabel={text.bank.addAccount}
        emptyText={text.bank.emptyAccounts}
        onAdd={() => onChange({ ...data, bank_accounts: [...data.bank_accounts, EMPTY_ACCOUNT(data.bank_accounts.length === 0)] })}
        onRemove={(index) => {
          const remaining = data.bank_accounts.filter((_, i) => i !== index);
          if (data.bank_accounts[index].is_default && remaining.length > 0) remaining[0] = { ...remaining[0], is_default: true };
          onChange({ ...data, bank_accounts: remaining });
        }}
        renderRow={(index) => {
          const account = data.bank_accounts[index];
          const at = `bank_accounts.${index}`;
          return (
            <Stack gap={3} pb={3} borderBottomWidth="1px" borderColor="semanticNeutral.200" data-testid={`account-${index}`}>
              <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
                <Input
                  name={`${at}.bank`}
                  label={F.bank}
                  value={account.bank ?? ''}
                  onChange={(event) => setAccount(index, { bank: event.target.value || null })}
                  error={errors[`${at}.bank`]}
                  isRequired
                />
                <Input
                  name={`${at}.agency`}
                  label={F.agency}
                  value={account.agency ?? ''}
                  onChange={(event) => setAccount(index, { agency: event.target.value || null })}
                  error={errors[`${at}.agency`]}
                  isRequired
                />
                <Input
                  name={`${at}.account`}
                  label={F.account}
                  value={account.account ?? ''}
                  onChange={(event) => setAccount(index, { account: event.target.value || null })}
                  error={errors[`${at}.account`]}
                  isRequired
                />
                <Select
                  name={`${at}.kind`}
                  label={F.kind}
                  options={kinds}
                  value={pick(kinds, account.kind)}
                  onChange={(option: Option<SupplierAccountKind> | null) => setAccount(index, { kind: option?.value ?? 'corrente' })}
                  noClearable
                />
                <Select
                  name={`${at}.pix_kind`}
                  label={F.pixKind}
                  placeholder={text.bank.noPix}
                  options={pixKinds}
                  value={pick(pixKinds, account.pix_kind)}
                  onChange={(option: Option<SupplierPixKind> | null) =>
                    setAccount(index, { pix_kind: option?.value ?? null, pix_key: option ? account.pix_key : null })
                  }
                />
                <Input
                  name={`${at}.pix_key`}
                  label={F.pixKey}
                  value={account.pix_key ?? ''}
                  onChange={(event) => setAccount(index, { pix_key: event.target.value || null })}
                  error={errors[`${at}.pix_key`]}
                  disabled={!account.pix_kind}
                />
              </SimpleGrid>
              <ToggleRow
                label={F.isDefault}
                hint={text.bank.hints.isDefault}
                checked={account.is_default}
                onChange={(checked) => makeDefault(index, checked)}
              />
            </Stack>
          );
        }}
      />
    </FormSection>
  );
}

// ---- Histórico ---------------------------------------------------------------------------------------------------

export function SupplierHistorySection({ history }: { history: SupplierChange[] }) {
  const text = useSupplierText();
  return (
    <ChangeHistory
      entries={history}
      fieldLabel={(field) => text.history.fields[field] ?? field}
      formatValue={(_field, value) => (typeof value === 'boolean' ? (value ? text.yes : text.no) : String(value))}
    />
  );
}
