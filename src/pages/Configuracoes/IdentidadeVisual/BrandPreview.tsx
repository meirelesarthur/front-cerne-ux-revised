// src/pages/Configuracoes/IdentidadeVisual/BrandPreview.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (não portar como está) — pré-visualização da marca ainda NÃO aplicada.
// Desenha uma miniatura do Cerne (menu, topo, lista de Ordens de compra, campo em
// foco) e do login com as cores do rascunho. As cores vêm da marca escolhida
// (dado), por isso entram como valor; o resto usa os tokens do tema. As cores de
// situação (Aprovada, Pendente, Cancelada) ficam fixas de propósito: não mudam
// com a marca.
// -----------------------------------------------------------------------------

import { Box, Flex, Grid, Image, Text } from '@chakra-ui/react';

import { StatusTag } from '@/components/ui/StatusTag';

import { type BrandTheme, BACKGROUND_TONES, accentOf, fontStack, rampOf } from '@/config/v2/brandTheme';
import type { ModuleIdentidadeVisual } from '@/@types/language/module-identidade-visual';

import logoCerne from '@/assets/Logo.svg';
import logoCerneWhite from '@/assets/Logo-white.svg';
import logoMinCerne from '@/assets/logo-min.svg';

interface BrandPreviewProps {
  brand: BrandTheme;
  mode: 'system' | 'login';
  text: ModuleIdentidadeVisual['preview'];
}

const ROWS = [
  { n: '0142', v: '12.480,00', status: 'approved' as const },
  { n: '0141', v: '3.215,50', status: 'pendingStatus' as const },
  { n: '0139', v: '890,00', status: 'cancelled' as const },
];

const COLUMNS = 'minmax(0, 1fr) minmax(0, 1.2fr) auto';

const STATUS_COLOR = {
  approved: 'feedback.success.solid',
  pendingStatus: 'feedback.warning.solid',
  cancelled: 'feedback.error.solid',
};

export function BrandPreview({ brand, mode, text }: BrandPreviewProps) {
  const ramp = rampOf(brand);
  const accent = accentOf(brand);
  const tone = BACKGROUND_TONES[brand.background];
  const font = fontStack(brand.font);
  const logo = brand.logos.full ?? logoCerne;
  const symbol = brand.logos.symbol ?? logoMinCerne;
  const name = brand.displayName;

  if (mode === 'login') {
    return (
      <Flex h="460px" borderRadius="lg" overflow="hidden" borderWidth="1px" borderColor="cardBorder" fontFamily={font}>
        <Flex flex="1" bg={ramp[900]} color="white" p={7} direction="column" justify="space-between">
          <Image src={brand.logos.fullDark ?? logoCerneWhite} alt={name} h="28px" w="auto" maxW="160px" objectFit="contain" alignSelf="flex-start" />
          <Text fontSize="3xl" fontWeight="bold" lineHeight="1.2">
            {text.welcome}
          </Text>
        </Flex>
        <Flex flex="1" bg="cardBG" px={8} direction="column" justify="center" gap={4}>
          <Text fontSize="2xl" fontWeight="bold" color="strongText">
            {text.loginTitle}
          </Text>
          {[text.email, text.password].map((label) => (
            <Flex key={label} direction="column" gap="4px">
              <Text fontSize="sm" fontWeight="semibold" color="strongText">
                {label}
              </Text>
              <Box h="36px" borderRadius="md" borderWidth="1.5px" borderColor="cardBorder" />
            </Flex>
          ))}
          <Text fontSize="sm" fontWeight="semibold" color={ramp[700]}>
            {text.forgot}
          </Text>
          <Flex h="40px" borderRadius="md" bg={ramp[600]} color="white" align="center" justify="center" fontSize="md" fontWeight="semibold">
            {text.signIn}
          </Flex>
          <Text fontSize="xs" color="fg.muted" textAlign="center">
            {text.poweredBy}
          </Text>
        </Flex>
      </Flex>
    );
  }

  return (
    <Flex h="460px" borderRadius="lg" overflow="hidden" borderWidth="1px" borderColor="cardBorder" bg={tone.body} fontFamily={font} p="6px" gap="6px">
      <Flex w={{ base: '104px', '2xl': '150px' }} flexShrink={0} bg="cardBG" borderRadius="lg" direction="column" gap="6px" p="10px">
        <Flex h="32px" align="center" mb="4px">
          <Image src={logo} alt={name} h="20px" w="auto" maxW="100%" objectFit="contain" />
        </Flex>
        {[0, 1, 2, 3, 4].map((i) => (
          <Flex key={i} h="26px" borderRadius="md" align="center" px="8px" gap="8px" bg={i === 2 ? ramp[100] : 'transparent'}>
            <Box w="12px" h="12px" borderRadius="sm" bg={i === 2 ? ramp[600] : 'gray.300'} />
            <Box h="6px" flex="1" borderRadius="full" bg={i === 2 ? ramp[700] : 'gray.200'} opacity={i === 2 ? 0.6 : 1} />
          </Flex>
        ))}
        <Flex mt="auto" justify="center">
          <Image src={symbol} alt="" h="22px" w="auto" maxW="40px" objectFit="contain" opacity={0.9} />
        </Flex>
      </Flex>

      <Flex flex="1" minW={0} bg={tone.outer} borderRadius="lg" direction="column">
        <Flex h="40px" align="center" justify="space-between" px={4}>
          <Text fontSize="sm" color="fg.muted">
            {text.breadcrumb}
          </Text>
          <Box w="24px" h="24px" borderRadius="full" bg="gray.300" />
        </Flex>
        <Flex direction="column" gap={3} px={4} pb={4}>
          <Flex justify="space-between" align="center" gap={2} wrap="wrap">
            <Text fontSize="xl" fontWeight="bold" color="strongText" lineClamp="1">
              {text.pageTitle}
            </Text>
            <Flex h="32px" px={3} borderRadius="md" bg={ramp[600]} color="white" align="center" fontSize="base" fontWeight="semibold" whiteSpace="nowrap">
              + {text.newOrder}
            </Flex>
          </Flex>

          <Grid templateColumns="repeat(3, minmax(0, 1fr))" gap={2}>
            {[text.open, text.pending].map((label, i) => (
              <Flex key={label} direction="column" gap="2px" bg="cardBG" borderRadius="md" borderWidth="1px" borderColor="cardBorder" p={2}>
                <Text fontSize="xs" color="fg.muted" lineClamp="1">
                  {label}
                </Text>
                <Text fontSize="figure" fontWeight="bold" color="strongText">
                  {i === 0 ? 18 : 4}
                </Text>
              </Flex>
            ))}
            <Flex direction="column" gap="4px" bg="cardBG" borderRadius="md" borderWidth="1px" borderColor="cardBorder" p={2}>
              <Text fontSize="xs" color="fg.muted" lineClamp="1">
                {text.spend}
              </Text>
              <Flex align="flex-end" gap="4px" h="22px">
                {[0.4, 0.7, 0.55, 1].map((h, i) => (
                  <Box key={i} w="10px" h={`${h * 100}%`} borderRadius="sm" bg={accent} opacity={0.45 + i * 0.18} />
                ))}
              </Flex>
            </Flex>
          </Grid>

          <Box bg="cardBG" borderRadius="md" borderWidth="1px" borderColor="cardBorder" overflow="hidden">
            <Grid templateColumns={COLUMNS} gap={2} px={3} py={2} fontSize="xs" fontWeight="semibold" color="fg.muted" bg="gray.50">
              <Text>{text.number}</Text>
              <Text>{text.value}</Text>
              <Text>{text.status}</Text>
            </Grid>
            {ROWS.map((row) => (
              <Grid key={row.n} templateColumns={COLUMNS} gap={2} px={3} py="9px" fontSize="sm" alignItems="center" borderTopWidth="1px" borderColor="cardBorder">
                <Text fontWeight="semibold" color={ramp[700]} whiteSpace="nowrap">
                  OC-{row.n}
                </Text>
                <Text color="strongText" whiteSpace="nowrap">R$ {row.v}</Text>
                <Box>
                  <StatusTag label={text[row.status]} color={STATUS_COLOR[row.status]} size="sm" />
                </Box>
              </Grid>
            ))}
          </Box>

          <Flex align="center" gap={2}>
            <Box as="span" px="8px" py="2px" borderRadius="full" bg={accent} color="white" fontSize="xs" fontWeight="semibold">
              {text.newBadge}
            </Box>
          </Flex>

          <Flex direction="column" gap="4px">
            <Text fontSize="sm" fontWeight="semibold" color="strongText">
              {text.focusedField}
            </Text>
            <Flex
              h="36px"
              px={3}
              align="center"
              borderRadius="md"
              bg="cardBG"
              borderWidth="1.5px"
              borderColor={ramp[600]}
              boxShadow={`0 0 0 3px ${ramp[100]}`}
              fontSize="sm"
              color="strongText"
            >
              {text.focusedValue}
            </Flex>
          </Flex>
        </Flex>
      </Flex>
    </Flex>
  );
}

export default BrandPreview;
