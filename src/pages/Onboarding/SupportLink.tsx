// src/pages/Onboarding/SupportLink.tsx
// Canal de suporte (WhatsApp do `legal.supportUrl`) visível nas telas públicas do cadastro.
import { Link, Text } from '@chakra-ui/react';

import { useLanguage } from '@/hooks/useLanguage';

export function SupportLink({ url }: { url: string | null | undefined }) {
  const { languageGB } = useLanguage();
  if (!url) return null;

  return (
    <Text fontSize="sm" color="fg.muted" textAlign="center" data-testid="signup-support">
      <Link
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        color="linkAccent"
        fontWeight="semibold"
      >
        {languageGB.subscription.signup.support.cta}
      </Link>
    </Text>
  );
}

export default SupportLink;
