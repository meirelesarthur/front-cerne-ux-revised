// src/pages/Configuracoes/IdentidadeVisual/index.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (não portar como está) — Configurações › Identidade visual
// (white-label), frente de pesquisa de 08/12/2026. O administrador do cliente
// escolhe logos, cor de marca, cor de destaque, tom do fundo, fonte e nome
// exibido; a pré-visualização mostra o rascunho e "Aplicar ao sistema" troca o
// tema do app inteiro na hora (ThemeContext). Sem API: grava no navegador
// (`src/config/v2/brandTheme.ts`). Rota `/configuracoes/identidade-visual`,
// menu `cfg-idv`. Doc: docs/ux/funcionalidades/identidade-visual.md.
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Grid, Input, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { FormContainer } from '@/components/Layout/FormContainer';
import { ColorSwatchPicker } from '@/components/ui/ColorSwatchPicker';
import { HintIcon } from '@/components/ui/HintIcon';
import { LogoUploadField } from '@/components/ui/LogoUploadField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SettingsPanel, SettingsPanelCard } from '@/components/ui/SettingsPanel';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import {
  ACCENT_PRESETS,
  type BackgroundTone,
  BRAND_COLOR_PRESETS,
  BRAND_FONTS,
  type BrandFont,
  type BrandLogos,
  type BrandTheme,
  DEFAULT_BRAND_THEME,
  ensureFontLoaded,
  fontStack,
  isHex,
  MAX_LOGO_BYTES,
  MIN_TEXT_CONTRAST,
  contrastRatio,
  rampOf,
} from '@/config/v2/brandTheme';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/hooks/useLanguage';

import { BrandPreview } from './BrandPreview';

const ACCEPTED_LOGO_TYPES = ['image/svg+xml', 'image/png', 'image/webp'];

// `as="button"` não altera os tipos de props do Chakra; o `type` entra por spread.
const BUTTON_ATTRS = { type: 'button' } as Record<string, string>;

function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <Flex align="center" gap={2} mb={3}>
      <Text fontSize="lg" fontWeight="semibold" color="strongText">
        {title}
      </Text>
      {hint && <HintIcon label={hint} size={14} />}
    </Flex>
  );
}

export default function IdentidadeVisual() {
  const { languageGB } = useLanguage();
  const text = languageGB.identidadeVisual;
  const { brand: applied, updateBrand, partnerBrand } = useTheme();

  const [draft, setDraft] = useState<BrandTheme>(() => applied ?? DEFAULT_BRAND_THEME);
  const [previewMode, setPreviewMode] = useState<'system' | 'login'>('system');
  const [customHex, setCustomHex] = useState(draft.customHex ?? '#');

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(applied ?? DEFAULT_BRAND_THEME),
    [draft, applied],
  );

  const patch = (changes: Partial<BrandTheme>) => setDraft((d) => ({ ...d, ...changes }));
  const patchLogos = (changes: Partial<BrandLogos>) => setDraft((d) => ({ ...d, logos: { ...d.logos, ...changes } }));

  const ratio = contrastRatio('#ffffff', rampOf(draft)[600]);
  const ratioText = ratio.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const contrastOk = ratio >= MIN_TEXT_CONTRAST;

  const colorOptions = [
    ...BRAND_COLOR_PRESETS.map((p) => ({ key: p.key, label: text.color.presets[p.key as keyof typeof text.color.presets], color: p.ramp[600] })),
    ...(draft.customHex && isHex(draft.customHex) ? [{ key: 'custom', label: text.color.custom, color: draft.customHex }] : []),
  ];

  const handleLogo = (slot: keyof BrandLogos) => (file: File) => {
    if (!ACCEPTED_LOGO_TYPES.includes(file.type)) {
      toaster.create({ type: 'error', title: text.toasts.logoInvalid });
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      toaster.create({ type: 'error', title: text.toasts.logoTooBig });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => patchLogos({ [slot]: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const apply = () => {
    updateBrand(draft);
    toaster.create({ type: 'success', title: text.toasts.applied });
  };

  const restore = () => {
    updateBrand(null);
    // Em endereço de parceiro, o padrão a restaurar é a marca dele.
    setDraft(partnerBrand ?? DEFAULT_BRAND_THEME);
    setCustomHex('#');
    toaster.create({ type: 'success', title: text.toasts.restored });
  };

  const statusTag = dirty ? (
    <StatusTag label={text.status.unsaved} color="feedback.warning.solid" />
  ) : (
    <StatusTag label={applied ? text.status.custom : text.status.standard} color={applied ? 'brand.base' : 'semanticNeutral.500'} />
  );

  return (
    <FormContainer
      title={text.title}
      subtitle={text.subtitle}
      headerActions={statusTag}
      footer={
        <>
          <Button title={text.actions.restore} variant="secondary" type="button" onClick={restore} disabled={!applied && !dirty} />
          <Button title={text.actions.discard} variant="secondary" type="button" onClick={() => setDraft(applied ?? DEFAULT_BRAND_THEME)} disabled={!dirty} />
          <Button title={text.actions.apply} type="button" onClick={apply} disabled={!dirty} />
        </>
      }
    >
      <Grid templateColumns={{ base: '1fr', xl: 'minmax(0, 400px) minmax(0, 1fr)' }} gap={5} alignItems="start">
        <Flex direction="column" gap={4} minW={0}>
          <SettingsPanel title={text.logos.title} hint={text.logos.hint}>
            <SettingsPanelCard>
              <Flex direction="column" gap={4}>
                <LogoUploadField
                  label={text.logos.full}
                  help={text.logos.fullHelp}
                  value={draft.logos.full}
                  uploadLabel={text.logos.upload}
                  removeLabel={text.logos.remove}
                  onSelect={handleLogo('full')}
                  onRemove={() => patchLogos({ full: undefined })}
                />
                <LogoUploadField
                  label={text.logos.fullDark}
                  help={text.logos.fullDarkHelp}
                  value={draft.logos.fullDark}
                  surface="dark"
                  uploadLabel={text.logos.upload}
                  removeLabel={text.logos.remove}
                  onSelect={handleLogo('fullDark')}
                  onRemove={() => patchLogos({ fullDark: undefined })}
                />
                <LogoUploadField
                  label={text.logos.symbol}
                  help={text.logos.symbolHelp}
                  value={draft.logos.symbol}
                  uploadLabel={text.logos.upload}
                  removeLabel={text.logos.remove}
                  onSelect={handleLogo('symbol')}
                  onRemove={() => patchLogos({ symbol: undefined })}
                />
              </Flex>
            </SettingsPanelCard>
          </SettingsPanel>

          <SettingsPanel>
            <SettingsPanelCard>
              <SectionTitle title={text.color.title} hint={text.color.hint} />
              <ColorSwatchPicker
                ariaLabel={text.color.title}
                options={colorOptions}
                value={draft.colorKey}
                onChange={(key) => patch({ colorKey: key })}
              />
              <Flex mt={3} align="center" gap={2} maxW="240px">
                <Text asChild fontSize="md" color="fg.muted" whiteSpace="nowrap">
                  <label htmlFor="brand-custom-hex">{text.color.customLabel}</label>
                </Text>
                <Input
                  id="brand-custom-hex"
                  value={customHex}
                  maxLength={7}
                  fontFamily="mono"
                  onChange={(e) => {
                    const value = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`;
                    setCustomHex(value);
                    if (isHex(value)) patch({ colorKey: 'custom', customHex: value });
                  }}
                />
              </Flex>
              <Text mt={3} fontSize="md" color={contrastOk ? 'feedback.success.text' : 'feedback.error.text'}>
                {(contrastOk ? text.color.contrastOk : text.color.contrastLow).replace('{ratio}', ratioText)}
              </Text>
            </SettingsPanelCard>

            <Box h={4} />

            <SettingsPanelCard>
              <SectionTitle title={text.accent.title} hint={text.accent.hint} />
              <ColorSwatchPicker
                ariaLabel={text.accent.title}
                options={ACCENT_PRESETS.map((a) => ({ key: a.key, label: text.accent.presets[a.key as keyof typeof text.accent.presets], color: a.hex }))}
                value={draft.accentKey}
                onChange={(key) => patch({ accentKey: key })}
              />
            </SettingsPanelCard>
          </SettingsPanel>

          <SettingsPanel>
            <SettingsPanelCard>
              <SectionTitle title={text.background.title} hint={text.background.hint} />
              <SegmentedControl<BackgroundTone>
                ariaLabel={text.background.title}
                options={[
                  { key: 'neutral', label: text.background.neutral },
                  { key: 'warm', label: text.background.warm },
                  { key: 'cool', label: text.background.cool },
                ]}
                value={draft.background}
                onChange={(key) => patch({ background: key })}
              />
            </SettingsPanelCard>

            <Box h={4} />

            <SettingsPanelCard>
              <SectionTitle title={text.font.title} hint={text.font.hint} />
              <Flex role="radiogroup" aria-label={text.font.title} wrap="wrap" gap={2}>
                {BRAND_FONTS.map((font: BrandFont) => {
                  const selected = draft.font === font;
                  return (
                    <Flex
                      key={font}
                      as="button"
                      role="radio"
                      {...BUTTON_ATTRS}
                      aria-checked={selected}
                      onMouseEnter={() => ensureFontLoaded(font)}
                      onFocus={() => ensureFontLoaded(font)}
                      onClick={() => {
                        ensureFontLoaded(font);
                        patch({ font });
                      }}
                      h="38px"
                      px={4}
                      align="center"
                      borderRadius="md"
                      borderWidth={selected ? '2px' : '1px'}
                      borderColor={selected ? 'strongText' : 'cardBorder'}
                      bg="cardBG"
                      color="strongText"
                      fontSize="md"
                      fontFamily={fontStack(font)}
                      fontWeight={selected ? 'semibold' : 'normal'}
                    >
                      {font}
                    </Flex>
                  );
                })}
              </Flex>
            </SettingsPanelCard>

            <Box h={4} />

            <SettingsPanelCard>
              <SectionTitle title={text.name.title} hint={text.name.hint} />
              <Input
                aria-label={text.name.title}
                placeholder={text.name.placeholder}
                value={draft.displayName}
                maxLength={60}
                onChange={(e) => patch({ displayName: e.target.value })}
              />
            </SettingsPanelCard>
          </SettingsPanel>
        </Flex>

        <Box position={{ base: 'static', xl: 'sticky' }} top={4} minW={0}>
          <SettingsPanel title={text.preview.title}>
            <Flex mb={3}>
              <SegmentedControl<'system' | 'login'>
                ariaLabel={text.preview.title}
                options={[
                  { key: 'system', label: text.preview.tabSystem },
                  { key: 'login', label: text.preview.tabLogin },
                ]}
                value={previewMode}
                onChange={setPreviewMode}
              />
            </Flex>
            <BrandPreview brand={draft} mode={previewMode} text={text.preview} />
          </SettingsPanel>
        </Box>
      </Grid>
    </FormContainer>
  );
}
