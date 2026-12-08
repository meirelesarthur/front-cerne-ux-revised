// src/pages/Onboarding/steps/StepAccount.tsx
// Passo 2: credenciais do acesso + aceite de termos/política (versões vigentes do `legal`) e
// marketing (separado, desmarcado). A senha vive só em memória (nunca vai ao rascunho).
// 08/12/2026: uma senha só, com mostrar/ocultar e as regras conferidas enquanto se digita (`PasswordChecklist`);
// sem o campo "Confirmar senha". O contrato da API não muda: `passwordConfirmation` vai igual à senha.

import { useEffect, useRef, useState } from 'react';

import { Box, Link, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Input } from '@/components/Form/Input';
import { Checkbox } from '@/components/ui/checkbox';
import { PasswordChecklist } from '@/components/ui/PasswordChecklist';

import { useLanguage } from '@/hooks/useLanguage';

import { FIELD_LIMITS } from '@/constants/fieldLimits.generated';

import type { SignupLegal } from '@/@types/v2/Signup';

import { focusFirstError } from '../focus-first-error';
import { TurnstileWidget } from '../TurnstileWidget';
import { isEmail, type AccountData, type AccountDraft } from '../types';

export interface LegalState {
  data: SignupLegal | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

interface Props {
  initial: AccountDraft | null;
  initialMarketing: boolean;
  /** Senha e confirmação em memória (K-11): voltar à conta ou o 409 não pedem a senha de novo. */
  initialSecret?: Pick<AccountData, 'password' | 'passwordConfirmation'> | null;
  /** Aceite já dado nesta sessão com as versões vigentes do `legal` (K-11). */
  initialAccepted?: boolean;
  legal: LegalState;
  /** Erros do servidor por campo (`account.email`, `consents.termsVersion`…). */
  serverErrors: Record<string, string>;
  /** Muda quando o servidor recusa o CAPTCHA (422 `CAPTCHA_FAILED`): reinicia o widget. */
  captchaResetKey?: number;
  /** Nome e e-mail a cada digitação (sem senha), para o rascunho sobreviver a um recarregamento. */
  onDraftChange?: (draft: AccountDraft) => void;
  onSubmit: (account: AccountData, consents: { marketing: boolean; captchaToken?: string }) => void;
}

const FORM_STYLE = { display: 'flex', flexDirection: 'column', gap: 16 } as const;

export function StepAccount({
  initial,
  initialMarketing,
  initialSecret,
  initialAccepted = false,
  legal,
  serverErrors,
  captchaResetKey,
  onDraftChange,
  onSubmit,
}: Props) {
  const { languageGB } = useLanguage();
  const t = languageGB.subscription.signup.account;
  const base = languageGB.subscription.onboarding.account;

  const [form, setForm] = useState({
    name: initial?.name ?? '',
    email: initial?.email ?? '',
    password: initialSecret?.password ?? '',
    passwordConfirmation: initialSecret?.passwordConfirmation ?? '',
  });
  const [accepted, setAccepted] = useState(initialAccepted);
  const [marketing, setMarketing] = useState(initialMarketing);
  const [submitted, setSubmitted] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [focusTick, setFocusTick] = useState(0);
  const captcha = legal.data?.captcha;
  const captchaOn = !!captcha?.enabled && !!captcha.siteKey;
  const set = (k: keyof typeof form, v: string) => {
    const next = { ...form, [k]: v };
    setForm(next);
    // A3-06: nome e e-mail vão ao rascunho da sessão enquanto se digita (a senha nunca).
    if (k === 'name' || k === 'email') onDraftChange?.({ name: next.name, email: next.email });
  };

  const rules = {
    length: form.password.length >= 8 && form.password.length <= 72,
    letter: /[A-Za-z]/.test(form.password),
    number: /\d/.test(form.password),
  };
  const errors = {
    name: form.name.trim() ? '' : base.errors.required,
    email: !form.email.trim() ? base.errors.required : isEmail(form.email) ? '' : base.errors.email,
    password: rules.length && rules.letter && rules.number ? '' : base.errors.passwordShort,
    terms: accepted && legal.data ? '' : t.errors.terms,
    captcha: !captchaOn || captchaToken ? '' : t.errors.captcha,
  };
  const valid = Object.values(errors).every((e) => !e);
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : '');
  const server = (k: string) => serverErrors[k] ?? '';

  const legalDocs = legal.data;
  const termsError =
    !!show('terms') || !!server('consents.termsVersion') || !!server('consents.privacyVersion');

  // Envio recusado: o foco vai ao primeiro campo com erro (depois de os erros serem desenhados).
  useEffect(() => {
    if (focusTick > 0) focusFirstError(formRef.current);
  }, [focusTick]);

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        setSubmitted(true);
        if (valid)
          onSubmit(
            { ...form, passwordConfirmation: form.password },
            { marketing, ...(captchaOn && captchaToken ? { captchaToken } : {}) }
          );
        else setFocusTick((n) => n + 1);
      }}
      style={FORM_STYLE}
    >
      <Input
        maxLength={FIELD_LIMITS.SignupSubmitRequest['account.name']}
        label={base.name}
        isRequired
        value={form.name}
        onChange={(e) => set('name', e.target.value)}
        error={show('name') || server('account.name')}
        autoComplete="name"
      />
      <Input
        maxLength={FIELD_LIMITS.SignupSubmitRequest['account.email']}
        label={base.email}
        isRequired
        type="email"
        value={form.email}
        onChange={(e) => set('email', e.target.value)}
        error={show('email') || server('account.email')}
        autoComplete="email"
      />
      <Box>
        <Input
          label={base.password}
          isRequired
          type="password"
          value={form.password}
          onChange={(e) => set('password', e.target.value)}
          error={
            show('password') || server('account.password') || server('account.passwordConfirmation')
          }
          autoComplete="new-password"
        />
        <PasswordChecklist
          ariaLabel={t.passwordRulesLabel}
          metLabel={t.passwordRuleMet}
          rules={[
            { key: 'length', label: t.passwordRules.length, met: rules.length },
            { key: 'letter', label: t.passwordRules.letter, met: rules.letter },
            { key: 'number', label: t.passwordRules.number, met: rules.number },
          ]}
        />
      </Box>

      <Box>
        {legal.isLoading && (
          <Text fontSize="sm" color="fg.muted">
            {t.legalLoading}
          </Text>
        )}
        {legal.isError && (
          <Box role="alert">
            <Text fontSize="sm" color="red.500" mb={2}>
              {t.legalError}
            </Text>
            <Button
              type="button"
              variant="outline"
              title={t.legalRetry}
              onClick={() => legal.refetch()}
            />
          </Box>
        )}
        {legalDocs && (
          <Checkbox
            checked={accepted}
            inputProps={{
              ...(termsError
                ? { 'aria-invalid': true, 'aria-describedby': 'signup-terms-error' }
                : {}),
            }}
            onCheckedChange={(d: { checked: boolean | 'indeterminate' }) =>
              setAccepted(!!d.checked)
            }
          >
            {t.acceptPrefix}{' '}
            <Link
              href={legalDocs.terms.url ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              color="linkAccent"
            >
              {t.termsLink}
            </Link>{' '}
            {t.and}{' '}
            <Link
              href={legalDocs.privacy.url ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              color="linkAccent"
            >
              {t.privacyLink}
            </Link>
            .
          </Checkbox>
        )}
        {termsError && (
          <Text id="signup-terms-error" fontSize="sm" color="red.500" mt={1}>
            {show('terms') || t.errors.consent}
          </Text>
        )}
      </Box>

      {captchaOn && (
        <Box>
          <TurnstileWidget
            siteKey={captcha!.siteKey as string}
            onToken={setCaptchaToken}
            resetKey={captchaResetKey}
          />
          {(show('captcha') || server('captchaToken')) && (
            <Text fontSize="sm" color="red.500" mt={1} role="alert">
              {show('captcha') || server('captchaToken')}
            </Text>
          )}
        </Box>
      )}

      <Checkbox
        checked={marketing}
        onCheckedChange={(d: { checked: boolean | 'indeterminate' }) => setMarketing(!!d.checked)}
      >
        {t.marketing}
      </Checkbox>

      <Button type="submit" title={t.submit} w="full" disabled={legal.isLoading} />
    </form>
  );
}

export default StepAccount;
