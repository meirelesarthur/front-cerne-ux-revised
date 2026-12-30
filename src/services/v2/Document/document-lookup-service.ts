// src/services/v2/Document/document-lookup-service.ts
// Consulta de CNPJ na Receita pela API (`GET /cnpj-lookup`; 29/12/2026, como no front oficial). 404 vira `null` (não
// achar é resultado esperado); os demais erros seguem para o gancho escolher a mensagem.

import { isAxiosError } from 'axios';

import api from '@/services/api';

import type { CnpjLookupEnvelope, CnpjLookupResponseData } from '@/@types/v2/Document/lookup';

/** `cnpj` sem máscara (14 caracteres). */
async function lookupCnpjByDocument(cnpj: string): Promise<CnpjLookupResponseData | null> {
  try {
    const { data } = await api.V2.get<CnpjLookupEnvelope>('/cnpj-lookup', { cnpj });
    return data.data ?? null;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
}

export { lookupCnpjByDocument };
