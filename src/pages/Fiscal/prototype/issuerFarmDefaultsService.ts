// src/pages/Fiscal/prototype/issuerFarmDefaultsService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (29/12/2026; não portar) — emissor padrão de NF-e por fazenda, igual ao front oficial: o padrão da
// fazenda (vale para todos) e o "meu padrão nesta fazenda". Simulado em `mocks/dev-api/handlers/issuersDemo.ts`, nas
// mesmas rotas do oficial (`/farms/{uuid}/issuer-defaults`).
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type { Response } from '@/@types/response-api';

import type { IssuerRef } from './issuerService';

export type FarmIssuerDefaultScope = 'farm' | 'me';
export type FarmIssuerDefaultReason = 'disabled' | 'not_nfe' | 'no_series' | 'not_linked';

export interface FarmIssuerDefaultItem {
  issuer: IssuerRef;
  eligible: boolean;
  reason: FarmIssuerDefaultReason | null;
}

export interface FarmIssuerDefaults {
  farm: FarmIssuerDefaultItem | null;
  mine: FarmIssuerDefaultItem | null;
  /** Emissores da fazenda que podem ser padrão. */
  options: IssuerRef[];
}

export const farmIssuerDefaultsKey = 'prototype-farm-issuer-defaults';

export async function getFarmIssuerDefaults(farmUuid: string): Promise<FarmIssuerDefaults> {
  const { data } = await api.V2.get<Response<FarmIssuerDefaults>>(`/farms/${farmUuid}/issuer-defaults`);
  return data.data;
}

/** `issuerUuid` nulo tira o padrão. */
export async function setFarmIssuerDefault(farmUuid: string, scope: FarmIssuerDefaultScope, issuerUuid: string | null): Promise<FarmIssuerDefaults> {
  const { data } = await api.V2.put<Response<FarmIssuerDefaults>>(`/farms/${farmUuid}/issuer-defaults/${scope}`, { issuer_uuid: issuerUuid });
  return data.data;
}
