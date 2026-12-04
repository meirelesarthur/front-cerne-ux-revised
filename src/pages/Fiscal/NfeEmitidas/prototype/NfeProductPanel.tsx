// src/pages/Fiscal/NfeEmitidas/prototype/NfeProductPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — completar o produto sem sair da
// nota (ESP-15, regra 10; "Corrigir na origem", regra 12): painel lateral com a mesma etapa Fiscal do cadastro do
// produto (`ProductFiscalStep`, onda F4), a mesma conferência (`productFiscalProblems`, com a mesma frase do
// simulador) e a mesma gravação com motivo e impacto (C-03, `ChangeSaveDialog`). Gravado, a nota resolve de
// novo com a classificação nova e o histórico da nota registra a correção na origem. Completar exige a permissão
// de editar produto (premissa PF4-6).
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Flex, Spinner, Stack } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { HintIcon } from '@/components/ui/HintIcon';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { SidePanel } from '@/components/ui/SidePanel';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  hasProductFiscalProblems,
  type ProductFiscalClassification,
  productFiscalProblemMessages,
  productFiscalProblems,
  withGroupType,
} from '@/utils/productFiscalCompleteness';

import {
  type ProductFiscalErrors,
  ProductFiscalStep,
} from '@/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductFiscalStep';
import { countLabel, productFiscalProblemTexts } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  type NfeAuthor,
  nfeQueryKey,
  recordNfeOriginFix,
} from '@/pages/Fiscal/prototype/nfeService';
import {
  getProductFiscal,
  PRODUCT_FISCAL_CATALOG_KINDS,
  productFiscalQueryKey,
  saveProductFiscal,
  useFiscalCatalogs,
} from '@/pages/Fiscal/prototype/productFiscalService';

import { fill } from './nfeView';

export interface NfeProductPanelProps {
  /** Produto a completar (`null` = fechado). */
  product: { uuid: string; name: string } | null;
  onClose: () => void;
  /** Nota aberta (o histórico dela registra a correção); `null` na nota nova ainda não gravada. */
  nfeUuid: string | null;
  canEdit: boolean;
  author: NfeAuthor;
  /** Depois de gravar: a nota resolve de novo. */
  onSaved: () => void | Promise<void>;
}

export function NfeProductPanel({
  product,
  onClose,
  nfeUuid,
  canEdit,
  author,
  onSaved,
}: NfeProductPanelProps) {
  const { languageGB } = useLanguage();
  const queryClient = useQueryClient();
  const text = languageGB.nfeEmission;
  const P = text.sidePanel;
  const fiscalText = languageGB.productFiscal;

  const [fiscal, setFiscal] = useState<ProductFiscalClassification | null>(null);
  const [errors, setErrors] = useState<ProductFiscalErrors>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  const fiscalQuery = useQuery({
    queryKey: [productFiscalQueryKey.fiscal, product?.uuid],
    queryFn: () => getProductFiscal(product?.uuid as string),
    enabled: !!product,
    refetchOnWindowFocus: false,
  });
  const { entries, loading: entriesLoading } = useFiscalCatalogs(
    PRODUCT_FISCAL_CATALOG_KINDS,
    !!product
  );

  useEffect(() => {
    if (!product) {
      setFiscal(null);
      setErrors({});
      setConfirmOpen(false);
    }
  }, [product]);
  useEffect(() => {
    if (product && fiscalQuery.data && fiscalQuery.data.product.uuid === product.uuid)
      setFiscal(fiscalQuery.data.fiscal);
  }, [product, fiscalQuery.data]);

  // O tipo de produto vem do grupo do produto (decisão do dono de 04/12/2026); a conferência olha o tipo que vale.
  const group = fiscalQuery.data?.group ?? null;

  const save = () => {
    if (!fiscal) return;
    const effective = withGroupType(fiscal, group?.product_type);
    const problems = productFiscalProblems(effective, entries);
    if (hasProductFiscalProblems(problems)) {
      setErrors(
        productFiscalProblemMessages(
          effective,
          problems,
          productFiscalProblemTexts(fiscalText, languageGB.fiscalKit),
          entries
        )
      );
      return;
    }
    setErrors({});
    setConfirmOpen(true);
  };

  const confirm = async (input: { reason: string | null; effective_from: string }) => {
    if (!product || !fiscal) return null;
    try {
      await saveProductFiscal(product.uuid, {
        fiscal,
        reason: input.reason,
        effective_from: input.effective_from,
      });
      if (nfeUuid) await recordNfeOriginFix(nfeUuid, product.uuid, input.reason ?? '', author);
    } catch (error) {
      return extractApiErrorMessage(error) ?? fiscalText.errors.fixBefore;
    }
    await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.fiscal] });
    await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.list] });
    await queryClient.invalidateQueries({ queryKey: [nfeQueryKey.detail] });
    await queryClient.invalidateQueries({ queryKey: [nfeQueryKey.resolve] });
    await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
    setConfirmOpen(false);
    toaster.success({ title: P.saved });
    await onSaved();
    onClose();
    return null;
  };

  const drafts = fiscalQuery.data?.draft_invoices ?? 0;
  const impact: ImpactItem[] = drafts
    ? [
        {
          key: 'drafts',
          label: countLabel(drafts, fiscalText.save.draftsOne, fiscalText.save.draftsMany),
          count: drafts,
        },
      ]
    : [];

  return (
    <>
      <SidePanel
        isOpen={!!product && !confirmOpen}
        onClose={onClose}
        size="lg"
        title={product ? fill(P.productTitle, { product: product.name }) : ''}
        subtitle={P.productSubtitle}
        footer={
          <Flex gap={3} justify="flex-end" align="center" w="full">
            {/* Sem a permissão, o porquê fica na ajuda, no lugar do "Salvar" (alta fidelidade). */}
            {!canEdit && <HintIcon label={P.readOnly} />}
            <Button
              title={text.actions.cancel}
              variant="secondary"
              type="button"
              onClick={onClose}
            />
            {canEdit && (
              <Button
                title={fiscalText.save.confirm}
                type="button"
                onClick={save}
                disabled={!fiscal || entriesLoading}
              />
            )}
          </Flex>
        }
      >
        {fiscalQuery.isLoading || !fiscal ? (
          <Flex justify="center" py={10}>
            <Spinner />
          </Flex>
        ) : (
          <Stack gap={4}>
            <fieldset disabled={!canEdit} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
              <ProductFiscalStep
                value={fiscal}
                groupType={group?.product_type ?? null}
                groupName={group?.description ?? null}
                onChange={(next) => {
                  setFiscal(next);
                  if (Object.keys(errors).length) setErrors({});
                }}
                errors={errors}
                entries={entries}
                entriesLoading={entriesLoading}
                productUuid={product?.uuid}
              />
            </fieldset>
          </Stack>
        )}
      </SidePanel>
      <ChangeSaveDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        area="product_fiscal"
        title={fiscalText.save.title}
        confirmLabel={fiscalText.save.confirm}
        cancelLabel={fiscalText.save.cancel}
        impact={impact}
        impactLoading={fiscalQuery.isLoading}
        onConfirm={confirm}
      />
    </>
  );
}
