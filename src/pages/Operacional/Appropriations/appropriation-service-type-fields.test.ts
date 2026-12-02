// Apontamento × API oficial (esteira 115, 25-26/11/2026): `operations`/`activities` viraram
// Tipos de serviço (`/service-types`) e Serviços (`/services`); o Apontamento envia e lê
// `service_type_uuid`/`service_uuid` (`AppropriationRules`) e `service_type`/`service`
// (`AppropriationResource`). Os campos antigos saíram da API.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const getMock = vi.fn();

vi.mock('@/services/api', () => ({
  default: { V2: { get: (...args: unknown[]) => getMock(...args) } },
}));

import { languageAppropriations } from '@/constants/languages/languagePtBr/languageAppropriations';
import { languageAppropriations as languageEn } from '@/constants/languages/languageEnUs/languageAppropriations';
import { languageAppropriations as languageEs } from '@/constants/languages/languageEsEs/languageAppropriations';

import { buildAppropriationFormData } from '@/services/v2/Appropriations/appropriation-service';
import { listServices } from '@/services/v2/Services/service-service';
import { listServiceTypes } from '@/services/v2/ServiceTypes/service-type-service';

import type { AppropriationDetail, AppropriationPayload } from '@/@types/v2/Appropriations';

import { mapAppropriationDetailToFormValues } from './appropriation-form-mapper';

const paginated = (data: unknown[] = []) => ({
  data: { success: true, message: 'ok', data, errors: null, meta: { total: data.length, per_page: 10, current_page: 1, last_page: 1 } },
});

const payload = (over: Partial<AppropriationPayload> = {}): AppropriationPayload => ({
  date: '2026-12-02',
  area_uuid: 'area-1',
  service_uuid: 'sv-1',
  service_type_uuid: 'st-1',
  stock_items: [],
  equipment_items: [],
  labor_items: [],
  production_items: [],
  occurrences: [],
  ...over,
});

beforeEach(() => {
  getMock.mockReset().mockResolvedValue(paginated());
});

describe('envio do Apontamento', () => {
  it('manda service_uuid e service_type_uuid, sem os campos antigos', () => {
    const fd = buildAppropriationFormData(payload());
    expect(fd.get('service_uuid')).toBe('sv-1');
    expect(fd.get('service_type_uuid')).toBe('st-1');
    expect(fd.has('activity_uuid')).toBe(false);
    expect(fd.has('operation_uuid')).toBe(false);
  });

  it('sem Tipo de serviço, só o Serviço vai (a API completa o Tipo pelo Serviço)', () => {
    const fd = buildAppropriationFormData(payload({ service_type_uuid: null }));
    expect(fd.get('service_uuid')).toBe('sv-1');
    expect(fd.has('service_type_uuid')).toBe(false);
  });
});

describe('leitura do Apontamento', () => {
  it('preenche Tipo de serviço e Serviço a partir de service_type e service', () => {
    const detail = {
      date: '2026-12-02',
      area: null,
      service: { uuid: 'sv-1', name: 'Aplicação de herbicida' },
      service_type: { uuid: 'st-1', name: 'Pulverização' },
      stock_items: [],
      equipment_items: [],
      labor_items: [],
      production_items: [],
      occurrences: [],
    } as unknown as AppropriationDetail;

    const values = mapAppropriationDetailToFormValues(detail, languageAppropriations.appropriation.form);
    expect(values.service_uuid).toEqual({ label: 'Aplicação de herbicida', value: 'sv-1' });
    expect(values.service_type_uuid).toEqual({ label: 'Pulverização', value: 'st-1' });
  });

  it('sem Tipo de serviço gravado, o campo nasce vazio', () => {
    const detail = {
      date: '2026-12-02',
      service: { uuid: 'sv-1', name: 'Capina manual' },
      service_type: null,
      stock_items: [],
      equipment_items: [],
      labor_items: [],
      production_items: [],
      occurrences: [],
    } as unknown as AppropriationDetail;

    expect(mapAppropriationDetailToFormValues(detail, languageAppropriations.appropriation.form).service_type_uuid).toBeNull();
  });
});

describe('seletores do Apontamento', () => {
  it('Tipo de serviço lê GET /service-types', async () => {
    getMock.mockResolvedValue(paginated([{ id: 1, uuid: 'st-1', name: 'Pulverização' }]));
    const response = await listServiceTypes({ page: 1, per_page: 10, search: 'pul' });
    expect(getMock).toHaveBeenCalledWith('/service-types', {
      page: 1,
      per_page: 10,
      search: 'pul',
      is_enabled: undefined,
      grouper_uuid: undefined,
    });
    expect(response.data.items).toHaveLength(1);
  });

  it('Serviço lê GET /services filtrado pelo service_type_uuid (não mais operation_id)', async () => {
    await listServices({ page: 1, per_page: 10, service_type_uuid: 'st-1' });
    const [path, params] = getMock.mock.calls[0];
    expect(path).toBe('/services');
    expect(params).toMatchObject({ service_type_uuid: 'st-1' });
    expect(params).not.toHaveProperty('operation_id');
  });
});

describe('textos do Apontamento', () => {
  it('mostram "Tipo de serviço" e "Serviço" nos 3 idiomas', () => {
    expect(languageAppropriations.appropriation.form.fields).toMatchObject({ operation: 'Tipo de serviço', activity: 'Serviço' });
    expect(languageEn.appropriation.form.fields).toMatchObject({ operation: 'Service type', activity: 'Service' });
    expect(languageEs.appropriation.form.fields).toMatchObject({ operation: 'Tipo de servicio', activity: 'Servicio' });
  });
});
