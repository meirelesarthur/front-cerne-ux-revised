// src/components/ui/PaymentSuccessOverlay.tsx
// Celebração do checkout concluído, em TELA CHEIA (ON-1C, §8.1 de
// 109/CONTRATOS/ARQUITETURA-onboarding-primeiros-passos.md). Porte do protótipo revised
// (front-cerne-ux-revised@c379b48): um círculo verde nasce no centro e cobre a tela, o ✓ é desenhado,
// o título entra e confetes irradiam. Na 2ª fase vem "Conta criada · entrando no Cerne…" (D-ON-17: o
// e-mail ainda NÃO está confirmado nesse momento; o protótipo dizia "E-mail confirmado") e `onFinish`
// é chamado para o chamador entrar no sistema. Só CSS (sem lib); respeita `prefers-reduced-motion`.
// Cores pelas variáveis da paleta do tema (sem hex fixo).

import { useEffect, useMemo, useRef, useState } from 'react';

import { Box, Flex, Spinner, Text } from '@chakra-ui/react';

export interface PaymentSuccessOverlayProps {
  title: string;
  subtitle?: string;
  /** 2ª fase: "Conta criada". */
  createdLabel: string;
  /** 2ª fase: "entrando no Cerne…". */
  enteringLabel: string;
  /** Duração (ms) da fase de celebração. */
  celebrateMs?: number;
  /** Duração (ms) da fase "entrando". */
  enterMs?: number;
  onFinish: () => void;
}

const CONFETTI_COLORS = [
  'var(--chakra-colors-white)',
  'var(--chakra-colors-green-200)',
  'var(--chakra-colors-yellow-200)',
  'var(--chakra-colors-green-300)',
  'var(--chakra-colors-teal-200)',
];

const BACKGROUND =
  'radial-gradient(circle at 50% 45%, var(--chakra-colors-green-500) 0%, var(--chakra-colors-green-600) 45%, var(--chakra-colors-green-700) 100%)';

export function PaymentSuccessOverlay({
  title,
  subtitle,
  createdLabel,
  enteringLabel,
  celebrateMs = 2800,
  enterMs = 2000,
  onFinish,
}: PaymentSuccessOverlayProps) {
  const [phase, setPhase] = useState<'celebrate' | 'enter'>('celebrate');
  // o chamador pode recriar `onFinish` a cada render: usa sempre o mais recente, sem reiniciar timers
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const a = window.setTimeout(() => setPhase('enter'), celebrateMs);
    const b = window.setTimeout(() => onFinishRef.current(), celebrateMs + enterMs);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [celebrateMs, enterMs]);

  const confetti = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => {
        const angle = (i / 36) * Math.PI * 2 + (i % 3) * 0.15;
        const dist = 160 + ((i * 53) % 220);
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          size: 6 + ((i * 7) % 9),
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          delay: 0.55 + (i % 6) * 0.04,
          round: i % 2 === 0,
        };
      }),
    []
  );

  return (
    <Box
      position="fixed"
      inset={0}
      zIndex={2000}
      overflow="hidden"
      role="status"
      aria-live="polite"
      data-testid="payment-success-overlay"
    >
      <style>{`
        @keyframes cerne-fill { from { clip-path: circle(0% at 50% 50%); } to { clip-path: circle(150% at 50% 50%); } }
        @keyframes cerne-ring { 0% { transform: scale(.4); opacity: .9; } 100% { transform: scale(3.2); opacity: 0; } }
        @keyframes cerne-pop { 0% { transform: scale(0); } 60% { transform: scale(1.18); } 100% { transform: scale(1); } }
        @keyframes cerne-draw { to { stroke-dashoffset: 0; } }
        @keyframes cerne-rise { from { transform: translateY(18px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes cerne-fly { 0% { transform: translate(0,0) scale(0) rotate(0); opacity: 1; } 70% { opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) scale(1) rotate(260deg); opacity: 0; } }
        @keyframes cerne-swap { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @media (prefers-reduced-motion: reduce) { .cerne-anim { animation-duration: .01ms !important; animation-delay: 0s !important; } }
      `}</style>

      {/* fundo verde que enche a tela a partir do centro */}
      <Box
        className="cerne-anim"
        position="absolute"
        inset={0}
        style={{
          background: BACKGROUND,
          animation: 'cerne-fill .85s cubic-bezier(.2,.8,.2,1) both',
        }}
      />

      <Flex
        position="absolute"
        inset={0}
        direction="column"
        align="center"
        justify="center"
        color="white"
        textAlign="center"
        px={6}
      >
        {phase === 'celebrate' ? (
          <>
            <Box position="relative" boxSize="132px" mb={6}>
              {/* onda que se espalha ao confirmar */}
              {[0, 0.18].map((d) => (
                <Box
                  key={d}
                  className="cerne-anim"
                  position="absolute"
                  inset={0}
                  borderRadius="full"
                  borderWidth="3px"
                  borderColor="whiteAlpha.700"
                  style={{ animation: `cerne-ring 1.1s ease-out ${0.55 + d}s both` }}
                />
              ))}
              <Flex
                className="cerne-anim"
                align="center"
                justify="center"
                boxSize="132px"
                borderRadius="full"
                bg="white"
                color="green.600"
                boxShadow="2xl"
                style={{ animation: 'cerne-pop .55s cubic-bezier(.3,1.5,.5,1) .5s both' }}
              >
                <svg
                  width="72"
                  height="72"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path
                    className="cerne-anim"
                    d="M5 12.5l4.5 4.5L19 7.5"
                    style={{
                      strokeDasharray: 26,
                      strokeDashoffset: 26,
                      animation: 'cerne-draw .45s ease-out .9s forwards',
                    }}
                  />
                </svg>
              </Flex>
              {confetti.map((c, i) => (
                <Box
                  key={i}
                  className="cerne-anim"
                  position="absolute"
                  top="50%"
                  left="50%"
                  aria-hidden="true"
                  style={{
                    width: c.size,
                    height: c.round ? c.size : c.size * 0.45,
                    marginLeft: -c.size / 2,
                    marginTop: -c.size / 2,
                    borderRadius: c.round ? '50%' : 2,
                    background: c.color,
                    ['--dx' as string]: `${c.dx}px`,
                    ['--dy' as string]: `${c.dy}px`,
                    animation: `cerne-fly 1.2s cubic-bezier(.15,.7,.3,1) ${c.delay}s both`,
                  }}
                />
              ))}
            </Box>
            <Text
              className="cerne-anim"
              fontSize={{ base: '30px', md: '44px' }}
              fontWeight="700"
              letterSpacing="-0.02em"
              style={{ animation: 'cerne-rise .5s ease-out 1s both' }}
            >
              {title}
            </Text>
            {subtitle && (
              <Text
                className="cerne-anim"
                mt={2}
                fontSize="lg"
                opacity={0.9}
                style={{ animation: 'cerne-rise .5s ease-out 1.15s both' }}
              >
                {subtitle}
              </Text>
            )}
          </>
        ) : (
          <Flex
            className="cerne-anim"
            direction="column"
            align="center"
            gap={4}
            style={{ animation: 'cerne-swap .4s ease-out both' }}
          >
            <Flex align="center" gap={3} fontSize={{ base: '24px', md: '32px' }} fontWeight="700">
              <svg
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              {createdLabel}
            </Flex>
            <Flex align="center" gap={3} fontSize="lg" opacity={0.92}>
              <Spinner size="sm" color="white" />
              {enteringLabel}
            </Flex>
          </Flex>
        )}
      </Flex>
    </Box>
  );
}

export default PaymentSuccessOverlay;
