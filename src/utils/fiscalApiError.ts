// src/utils/fiscalApiError.ts
// -----------------------------------------------------------------------------
// Leitura das recusas das gravações fiscais (porte do front oficial, ajustes fiscais 18-21/12/2026; usado pela Origem
// da mercadoria e pelas Tabelas da reforma). Duas formas chegam da API:
//   - validação do FormRequest (422): `errors` plano por campo (`{reason: ['…'], cst_code: ['…']}`);
//   - exceção de regra (422/403/404/409): `code` estável + `errors` = contexto (`{fields: {campo: ['…']}}`).
// A tela decide o texto pelo `code` (i18n nos 3 idiomas) e mostra a mensagem por campo onde houver campo.
// Portável (sem React, sem rede). Só a parte que estas telas usam; o oficial também lê as travas do emissor.
// -----------------------------------------------------------------------------

import { isAxiosError } from 'axios';

export interface FiscalApiError {
  status: number | null;
  code: string | null;
  message: string | null;
  /** Mensagens por campo (validação plana ou `errors.fields` da exceção). */
  fields: Record<string, string[]>;
}

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string');
  return typeof value === 'string' ? [value] : [];
}

export function parseFiscalApiError(error: unknown): FiscalApiError {
  const empty: FiscalApiError = { status: null, code: null, message: null, fields: {} };
  if (!isAxiosError(error) || !error.response) return empty;

  const body = (error.response.data ?? {}) as Record<string, unknown>;
  const errors = (body.errors ?? {}) as Record<string, unknown>;
  const fields: Record<string, string[]> = {};

  if (errors && typeof errors === 'object' && !Array.isArray(errors)) {
    Object.entries(errors).forEach(([key, value]) => {
      if (key === 'fields' && value && typeof value === 'object' && !Array.isArray(value)) {
        Object.entries(value as Record<string, unknown>).forEach(([field, messages]) => {
          const list = asStringList(messages);
          if (list.length) fields[field] = list;
        });
        return;
      }
      const list = asStringList(value);
      if (list.length) fields[key] = list;
    });
  }

  return {
    status: error.response.status ?? null,
    code: typeof body.code === 'string' ? body.code : null,
    message: typeof body.message === 'string' ? body.message : null,
    fields,
  };
}

/** Primeira mensagem de um campo (aceita prefixo: `taxations` casa `taxations.0.icms_cst`). */
export function firstFieldMessage(parsed: FiscalApiError, field: string): string | undefined {
  if (parsed.fields[field]?.[0]) return parsed.fields[field][0];
  const key = Object.keys(parsed.fields).find((k) => k.startsWith(`${field}.`));
  return key ? parsed.fields[key]?.[0] : undefined;
}
