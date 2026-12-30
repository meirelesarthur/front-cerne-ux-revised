// src/@types/v2/Document/lookup.d.ts
// Preenchimento de cadastro pelo CPF/CNPJ (29/12/2026, contrato do front oficial).
//   - `GET /cnpj-lookup?cnpj=` (consulta da Receita pela API): 404 não encontrado, 422 inválido, 429 limite,
//     503 `CNPJ_LOOKUP_UNAVAILABLE`.
//   - Pessoa já cadastrada: `GET /people/by-nif/{nif}` (`PersonListItem`).
// `nickname` = razão social; `name` = nome fantasia.

import type { Option } from '@/@types/option';
import type { Response } from '@/@types/response-api';
import type { CepAutofillMessages } from '@/@types/v2/BaseRegistrations/tenant';

export interface CnpjLookupCity {
  uuid: string;
  name: string;
  state: { uf: string } | null;
}

/** `data` de `GET /cnpj-lookup`. */
export interface CnpjLookupResponseData {
  cnpj: string;
  nickname: string | null;
  name: string | null;
  street: string | null;
  number: string | null;
  district: string | null;
  address: string | null;
  zip_code: string | null;
  email: string | null;
  phone: string | null;
  city: CnpjLookupCity | null;
}

export type CnpjLookupEnvelope = Response<CnpjLookupResponseData>;

/** Valores comuns à pessoa cadastrada e à empresa da Receita; cada tela liga a chave ao seu campo. */
export interface DocumentCommonValues {
  /** Razão social. */
  legalName: string;
  /** Nome fantasia. */
  tradeName: string;
  email: string;
  phone: string;
  /** Só o logradouro (a tela tem número e bairro à parte). */
  address: string;
  number: string;
  district: string;
  zipCode: string;
  city: Option<string> | null;
}

export interface DocumentToastMessage {
  title: string;
  description: string;
}

export interface DocumentLookupMessages {
  personFound: DocumentToastMessage;
  cnpjInvalid: DocumentToastMessage;
  cnpjNotFound: DocumentToastMessage;
  unavailable: DocumentToastMessage;
  rateLimited: DocumentToastMessage;
  networkError: DocumentToastMessage;
  cepAutofill: CepAutofillMessages;
}
