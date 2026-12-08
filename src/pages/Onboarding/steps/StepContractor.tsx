// src/pages/Onboarding/steps/StepContractor.tsx
// Passo 4: contratante. PF/PJ deduzido do documento (11 = CPF, 14 = CNPJ; com dígito verificador),
// celular obrigatório, CEP → rua/bairro/cidade IBGE via ViaCEP (`cityIbge` é o código IBGE). Sem
// e-mail de contato (D-S6-12). Complemento e bairro opcionais.
// K-13: CEP desconhecido (ou ViaCEP fora do ar) libera UF + cidade manuais. K-14: o endereço que
// veio do CEP anterior é limpo. K-15: o envio espera a busca do CEP terminar.
// 08/12/2026 (menos digitação): pessoa física já vem com o nome da conta (some se o documento virar CNPJ e o nome
// não foi mexido); o responsável é uma linha ("Responsável pela conta: <nome>") e só vira campo se outra pessoa
// responder pela conta; os campos opcionais dizem "opcional" no rótulo.

import { useEffect, useRef, useState } from 'react';

import { Box, Flex, Grid, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';

import { useLanguage } from '@/hooks/useLanguage';

import { isValidCpfCnpj } from '@/utils/validateCpfCnpj';

import { FIELD_LIMITS } from '@/constants/fieldLimits.generated';

import { getAddressByCep, type ViaCepResponse } from '@/services/viacep';

import type { Option } from '@/@types/option';

import { ContractorCityPicker, ufOption } from './ContractorCityPicker';

import { focusFirstError } from '../focus-first-error';
import { digits, personTypeFromDocument, type ContractorData } from '../types';

interface Props {
  initial: ContractorData;
  defaultContactName: string;
  serverErrors: Record<string, string>;
  submitting: boolean;
  onSubmit: (data: ContractorData) => void;
  /** Injetável para teste. */
  lookupCep?: (cep: string) => Promise<ViaCepResponse | null>;
}

const FORM_STYLE = { display: 'flex', flexDirection: 'column', gap: 16 } as const;

export function StepContractor({
  initial,
  defaultContactName,
  serverErrors,
  submitting,
  onSubmit,
  lookupCep = getAddressByCep,
}: Props) {
  const { languageGB } = useLanguage();
  const t = languageGB.subscription.onboarding.contractor;
  const s = languageGB.subscription.signup.contractor;

  const [f, setF] = useState<ContractorData>(() => ({
    ...initial,
    contactName: initial.contactName || defaultContactName,
    // Pessoa física (ou documento ainda não digitado): o nome já vem da conta.
    legalName:
      initial.legalName ||
      (personTypeFromDocument(initial.document) === 'pj' ? '' : defaultContactName),
  }));
  // O responsável só vira campo quando é outra pessoa (ou quando veio diferente do rascunho).
  const [editContact, setEditContact] = useState(
    !!initial.contactName && initial.contactName !== defaultContactName
  );
  const optional = (label: string) => `${label} (${s.optional})`;
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [focusTick, setFocusTick] = useState(0);
  // Voltar à etapa (A3-02/B3-01): a UF/cidade manuais e o CEP já resolvido vêm do rascunho, então
  // o modo manual reabre preenchido e a busca do CEP não roda de novo no envio.
  const initialManual = initial.manual ?? null;
  const [cepState, setCepState] = useState<'idle' | 'loading' | 'notFound'>(
    initialManual ? 'notFound' : 'idle'
  );
  const [waiting, setWaiting] = useState(false);
  // O envio acabou de achar o CEP desconhecido: o erro de cidade só aparece depois que a pessoa
  // tiver tido a chance de escolher (K-15).
  const [cityErrorHidden, setCityErrorHidden] = useState(false);
  const [manualUf, setManualUf] = useState<Option<string> | null>(
    initialManual?.uf ? ufOption(initialManual.uf) : null
  );
  const [manualCity, setManualCity] = useState<Option<string> | null>(
    initialManual?.city && initial.cityIbge
      ? { label: initialManual.city, value: initial.cityIbge }
      : null
  );
  const set = <K extends keyof ContractorData>(k: K, v: ContractorData[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  // Busca do CEP: promessa em curso (o envio a aguarda), último CEP resolvido, último pedido e o que
  // foi preenchido automaticamente (só isso é limpo num CEP novo não encontrado).
  const fRef = useRef(f);
  fRef.current = f;
  const inflight = useRef<{ cep: string; promise: Promise<ContractorData> } | null>(null);
  const initialCep = digits(initial.zip);
  const doneCep = useRef<string | null>(
    initialCep.length === 8 && (initial.cityIbge || initialManual) ? initialCep : null
  );
  const latestCep = useRef<string | null>(null);
  const autoFilled = useRef<{ street: string | null; district: string | null }>({
    street: initial.autoFilled?.street ?? null,
    district: initial.autoFilled?.district ?? null,
  });

  const personType = personTypeFromDocument(f.document);
  const pj = personType === 'pj';
  const req = (v: string) => (v.trim() ? '' : t.errors.required);

  const computeErrors = (d: ContractorData): Record<string, string> => ({
    document:
      req(d.document) ||
      (personTypeFromDocument(d.document) && isValidCpfCnpj(d.document) ? '' : t.errors.document),
    legalName: req(d.legalName),
    cellphone:
      req(d.cellphone) || ([10, 11].includes(digits(d.cellphone).length) ? '' : s.errors.cellphone),
    zip: req(d.zip) || (digits(d.zip).length === 8 ? '' : t.errors.zip),
    street: req(d.street) ? s.errors.street : '',
    number: req(d.number),
    // Modo manual (CEP não achado): falta escolher estado/cidade; "Confira o CEP" é só do CEP.
    cityIbge: d.cityIbge ? '' : cepState === 'notFound' ? s.errors.cityManual : s.errors.city,
  });
  const errors = computeErrors(f);
  const e = (k: string, serverKey?: string) =>
    (submitted ? errors[k] : '') || (serverKey ? (serverErrors[serverKey] ?? '') : '');

  // Roda a busca do CEP (uma só por vez por CEP) e devolve o formulário já com o resultado.
  function runLookup(cep: string): Promise<ContractorData> {
    if (inflight.current?.cep === cep) return inflight.current.promise;
    latestCep.current = cep;
    setCepState('loading');
    const promise = (async () => {
      let address: ViaCepResponse | null = null;
      try {
        address = await lookupCep(cep);
      } catch {
        address = null;
      }
      if (inflight.current?.cep === cep) inflight.current = null;
      if (latestCep.current !== cep) return fRef.current; // CEP trocado durante a busca
      const auto = autoFilled.current;
      let apply: (x: ContractorData) => ContractorData;
      if (!address) {
        autoFilled.current = { street: null, district: null };
        apply = (x) => ({
          ...x,
          street: auto.street !== null && x.street === auto.street ? '' : x.street,
          district: auto.district !== null && x.district === auto.district ? '' : x.district,
          cityIbge: '',
          cityLabel: '',
          manual: null,
        });
        setCepState('notFound');
        setManualCity(null);
      } else {
        const found = address;
        autoFilled.current = {
          street: found.logradouro || auto.street,
          district: found.bairro || auto.district,
        };
        apply = (x) => ({
          ...x,
          street: found.logradouro || x.street,
          district: found.bairro || x.district,
          cityIbge: String(found.ibge ?? ''),
          cityLabel: [found.localidade, found.uf].filter(Boolean).join(' — '),
          manual: null,
        });
        setCepState('idle');
        setManualUf(null);
        setManualCity(null);
      }
      doneCep.current = cep;
      setF(apply);
      return apply(fRef.current);
    })();
    inflight.current = { cep, promise };
    return promise;
  }

  async function handleCepBlur() {
    const cep = digits(f.zip);
    if (cep.length !== 8) return;
    // CEP já resolvido com cidade (do ViaCEP ou escolhida à mão) e sem busca em curso: não refaz,
    // para não apagar a cidade. Sem cidade (CEP não achado) a busca pode ser repetida (ViaCEP caiu).
    if (doneCep.current === cep && inflight.current?.cep !== cep && f.cityIbge) return;
    await runLookup(cep);
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (submitting || waiting) return;
    let data = f;
    const cep = digits(f.zip);
    setCityErrorHidden(false);
    // K-15: o Enter pode vir antes do blur; espera a busca em curso (ou roda a que faltou).
    if (cep.length === 8 && (inflight.current?.cep === cep || doneCep.current !== cep)) {
      setWaiting(true);
      try {
        data = await runLookup(cep);
      } finally {
        setWaiting(false);
      }
      // CEP desconhecido descoberto agora: abre a escolha manual sem já acusar a cidade.
      if (!data.cityIbge) setCityErrorHidden(true);
    }
    setSubmitted(true);
    if (Object.values(computeErrors(data)).every((m) => !m)) {
      onSubmit({ ...data, autoFilled: { ...autoFilled.current } });
    } else {
      setFocusTick((n) => n + 1);
    }
  }

  const manual = cepState === 'notFound';
  const busy = submitting || waiting;
  // Sem erro de cidade enquanto a busca do CEP roda (K-15) ou logo depois de ela abrir o modo manual.
  const cityError =
    waiting || cepState === 'loading' || cityErrorHidden
      ? ''
      : e('cityIbge', 'contractor.address.cityIbge');

  // Envio recusado: foco no primeiro campo com erro; se só falta a cidade (erro oculto de propósito),
  // vai ao campo Cidade (ou, sem estado escolhido, ao seletor de Estado), que acabou de abrir.
  useEffect(() => {
    if (focusTick > 0) {
      focusFirstError(formRef.current, [
        `input[aria-label="${t.fields.city}"]`,
        '[data-scope="select"][data-part="trigger"]',
      ]);
    }
  }, [focusTick]);

  const title = (text: string) => (
    <Text fontWeight="semibold" fontSize="md" mt={2}>
      {text}
    </Text>
  );

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} style={FORM_STYLE}>
      {title(t.sections.identity)}
      <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={4}>
        <MaskedInput
          name="cpfCnpj"
          kind="cpfCnpj"
          label={t.fields.document}
          isRequired
          value={f.document}
          onChange={(ev) => {
            const document = ev.target.value;
            const nowPj = personTypeFromDocument(document) === 'pj';
            setF((x) => ({
              ...x,
              document,
              // CNPJ: o nome da conta não é a razão social (só limpa se não foi mexido); de volta ao CPF, volta.
              legalName:
                nowPj && x.legalName === defaultContactName
                  ? ''
                  : !nowPj && !x.legalName
                    ? defaultContactName
                    : x.legalName,
            }));
          }}
          error={e('document', 'contractor.document')}
        />
        <Input
          maxLength={FIELD_LIMITS.SignupSubmitRequest['contractor.legalName']}
          label={pj ? t.fields.legalName : t.fields.name}
          isRequired
          value={f.legalName}
          onChange={(ev) => set('legalName', ev.target.value)}
          error={e('legalName', 'contractor.legalName')}
        />
        {pj && (
          <Input
            maxLength={FIELD_LIMITS.SignupSubmitRequest['contractor.tradeName']}
            label={optional(t.fields.tradeName)}
            value={f.tradeName}
            onChange={(ev) => set('tradeName', ev.target.value)}
            error={serverErrors['contractor.tradeName']}
          />
        )}
        <MaskedInput
          name="cellphone"
          kind="phone"
          label={t.fields.cellphone}
          isRequired
          value={f.cellphone}
          onChange={(ev) => set('cellphone', ev.target.value)}
          error={e('cellphone', 'contractor.cellphone')}
        />
        <MaskedInput
          name="phone"
          kind="phone"
          label={optional(t.fields.phone)}
          value={f.phone}
          onChange={(ev) => set('phone', ev.target.value)}
          error={serverErrors['contractor.phone']}
        />
      </Grid>

      {editContact || serverErrors['contractor.contactName'] ? (
        <>
          {title(t.sections.contact)}
          <Input
            maxLength={FIELD_LIMITS.SignupSubmitRequest['contractor.contactName']}
            label={t.fields.contactName}
            value={f.contactName}
            onChange={(ev) => set('contactName', ev.target.value)}
            error={serverErrors['contractor.contactName']}
          />
        </>
      ) : (
        <Flex
          align="center"
          justify="space-between"
          wrap="wrap"
          gap="6px 12px"
          px={4}
          py="10px"
          borderRadius="lg"
          bg="semanticNeutral.100"
          data-testid="contractor-contact-line"
        >
          <Text fontSize="base" color="fg.default">
            {s.contactLine.replace('{name}', f.contactName)}
          </Text>
          <Box
            as="button"
            {...({ type: 'button' } as Record<string, string>)}
            fontSize="base"
            fontWeight="semibold"
            color="linkAccent"
            onClick={() => setEditContact(true)}
            _hover={{ textDecoration: 'underline' }}
          >
            {s.contactChange}
          </Box>
        </Flex>
      )}

      {title(t.sections.address)}
      <Grid templateColumns={{ base: '1fr', md: '1fr 2fr 1fr' }} gap={4}>
        <MaskedInput
          name="cep"
          kind="cep"
          label={t.fields.zip}
          isRequired
          value={f.zip}
          onChange={(ev) => set('zip', ev.target.value)}
          onBlur={handleCepBlur}
          error={e('zip', 'contractor.address.zip')}
          helperText={cepState === 'loading' ? s.cepLookup : undefined}
        />
        <Input
          maxLength={FIELD_LIMITS.SignupSubmitRequest['contractor.address.street']}
          label={t.fields.address}
          isRequired
          value={f.street}
          onChange={(ev) => set('street', ev.target.value)}
          error={e('street', 'contractor.address.street')}
        />
        <Input
          label={t.fields.number}
          isRequired
          maxLength={FIELD_LIMITS.SignupSubmitRequest['contractor.address.number']}
          value={f.number}
          onChange={(ev) => set('number', ev.target.value)}
          error={e('number', 'contractor.address.number')}
        />
        <Input
          label={optional(t.fields.complement)}
          maxLength={FIELD_LIMITS.SignupSubmitRequest['contractor.address.complement']}
          value={f.complement}
          onChange={(ev) => set('complement', ev.target.value)}
          error={serverErrors['contractor.address.complement']}
        />
        <Input
          label={optional(s.district)}
          maxLength={FIELD_LIMITS.SignupSubmitRequest['contractor.address.district']}
          value={f.district}
          onChange={(ev) => set('district', ev.target.value)}
          error={serverErrors['contractor.address.district']}
        />
        {manual ? (
          <ContractorCityPicker
            uf={manualUf}
            city={manualCity}
            onUfChange={(uf) => {
              setManualUf(uf);
              setManualCity(null);
              setCityErrorHidden(false);
              setF((x) => ({
                ...x,
                cityIbge: '',
                cityLabel: '',
                manual: uf ? { uf: uf.value, city: '' } : null,
              }));
            }}
            onCityChange={(city, uf) => {
              setManualCity(city);
              setCityErrorHidden(false);
              setF((x) => ({
                ...x,
                cityIbge: city?.value ?? '',
                cityLabel: city ? `${city.label} — ${uf}` : '',
                manual: uf ? { uf, city: city?.label ?? '' } : null,
              }));
            }}
            cityError={cityError}
            labels={{
              state: s.state,
              city: t.fields.city,
              cityPlaceholder: s.cityPlaceholder,
              cityLoading: s.cityLoading,
              cityEmpty: s.cityEmpty,
              cityLoadError: s.cityLoadError,
              cityRetry: s.cityRetry,
              hint: s.cepManual,
            }}
          />
        ) : (
          <Input
            label={t.fields.city}
            readOnly
            value={f.cityLabel}
            placeholder={s.cityHint}
            error={cityError}
          />
        )}
      </Grid>

      <Button type="submit" title={busy ? s.submitting : s.submit} w="full" disabled={busy} />
    </form>
  );
}

export default StepContractor;
