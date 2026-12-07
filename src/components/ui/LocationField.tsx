// src/components/ui/LocationField.tsx
// Local registrado (latitude e longitude) em campo só de leitura, com o link "Ver no mapa" embaixo, que abre o
// OpenStreetMap em outra aba (07/12/2026; nasceu na aba Execução do Apontamento, onde o app grava o local de início e
// de fim). Sem chave de mapa e sem mapa embutido. Portável.
//
// Estados: com local (coordenadas + link), sem local (traço, sem link), carregando.

import { Box, Flex, Link } from '@chakra-ui/react';

import { InputReadOnly } from '@/components/Form/InputReadOnly';

import { Icon } from './Icon';

export interface LocationFieldProps {
  label: string;
  point?: { latitude: number; longitude: number } | null;
  /** Texto do link (ex.: "Ver no mapa"). */
  mapLabel: string;
  /** Texto quando não há local. Padrão "—". */
  empty?: string;
  loading?: boolean;
}

/** "-17.79312, -50.91874" (5 casas, ~1 m). */
export function formatCoordinates(point: { latitude: number; longitude: number }): string {
  return `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`;
}

/** Link do OpenStreetMap com o marcador no ponto. */
export function openStreetMapUrl(point: { latitude: number; longitude: number }): string {
  const lat = point.latitude.toFixed(5);
  const lon = point.longitude.toFixed(5);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`;
}

export function LocationField({ label, point, mapLabel, empty = '—', loading }: LocationFieldProps) {
  return (
    <Box>
      <InputReadOnly fontSize="md" label={label} value={point ? formatCoordinates(point) : empty} loading={loading} />
      {point && (
        <Flex mt={1}>
          <Link
            href={openStreetMapUrl(point)}
            target="_blank"
            rel="noopener noreferrer"
            fontSize="sm"
            fontWeight="medium"
            color="green.700"
            display="inline-flex"
            alignItems="center"
            gap="4px"
          >
            {mapLabel}
            <Icon name="arrow-up-right" size="xs" />
          </Link>
        </Flex>
      )}
    </Box>
  );
}

export default LocationField;
