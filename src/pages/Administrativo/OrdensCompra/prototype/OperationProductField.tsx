// src/pages/Administrativo/OrdensCompra/prototype/OperationProductField.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F1 da fila fiscal, 02/12/2026; não portar enquanto a API não existir) — busca de item
// da linha da Ordem de compra e da Cotação pelo TIPO DE PRODUTO aceito pelo Tipo da Operação (ESP-03, regra 4 e
// aceite 3; ESP-08, regra 16 e aceite 11). Só com `FISCAL_PROTOTYPE`; sem a flag, a linha segue com o texto
// livre de antes.
//   - a busca só traz os produtos do catálogo cujo tipo a Operação da linha aceita;
//   - digitar um produto que existe mas ficou de fora mostra a mensagem de bloqueio (C-16) com o motivo, o
//     próximo passo e o atalho "Ver tipo de operação" (abre a ficha do tipo em outra aba, sem perder a ordem);
//   - produto já escolhido que a Operação deixou de aceitar (trocou a Operação da linha) mostra a recusa — a
//     mesma frase que o simulador devolve ao gravar (`productNotAcceptedText`).
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box } from '@chakra-ui/react';

import { SelectCombobox } from '@/components/Form/SelectCombobox';
import { BlockNotice } from '@/components/ui/BlockNotice';

import { useLanguage } from '@/hooks/useLanguage';

import {
  acceptsProductType,
  hiddenProductsMatching,
  productsForOperationType,
} from '@/pages/CadastrosBase/OperacoesFiscais/operationRules';
import { OPERATION_TYPES_ROUTE, type OperationOption } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import { hiddenProductsText, productNotAcceptedText } from '@/pages/CadastrosBase/OperacoesFiscais/productFilterText';
import type { PurchaseProduct } from '@/pages/Fiscal/prototype/fiscalCatalogService';

import type { Option } from '@/@types/option';

/** O produto escolhido na linha, quando a Operação não aceita o tipo dele (para bloquear o salvar). */
export function notAcceptedProduct(
  products: PurchaseProduct[],
  operation: Pick<OperationOption, 'accepted_product_types'> | null | undefined,
  description: string
): PurchaseProduct | null {
  if (!operation) return null;
  const product = products.find((p) => p.name === description.trim());
  return product && !acceptsProductType({ accepted_product_types: operation.accepted_product_types ?? [] }, product.product_type)
    ? product
    : null;
}

export interface OperationProductFieldProps {
  name: string;
  label: string;
  /** Nome do produto escolhido (a linha guarda a descrição). */
  value: string;
  onChange: (productName: string) => void;
  /** Operação que vale para a linha (a da linha ou a da ordem). */
  operation: OperationOption | null;
  products: PurchaseProduct[];
  loading?: boolean;
  isRequired?: boolean;
}

export function OperationProductField({
  name,
  label,
  value,
  onChange,
  operation,
  products,
  loading,
  isRequired,
}: OperationProductFieldProps) {
  const { languageGB } = useLanguage();
  const fiscal = languageGB.fiscalOperations;
  const text = fiscal.productFilter;
  const [search, setSearch] = useState('');

  const rule = operation ? { accepted_product_types: operation.accepted_product_types ?? [] } : null;
  const { accepted, hidden } = useMemo(() => productsForOperationType(products, rule), [products, rule?.accepted_product_types]);
  // Memorizado: o `SelectCombobox` reaplica a lista quando ela muda de identidade, o que desfaria o filtro da
  // busca a cada tecla (a tela re-renderiza para mostrar o aviso).
  const options: Option<string>[] = useMemo(() => accepted.map((p) => ({ value: p.name, label: p.name })), [accepted]);
  const selected: Option<string> | null = value.trim() ? { value: value.trim(), label: value.trim() } : null;

  const ruleContext = operation
    ? {
        operation: operation.name,
        type: operation.operation_type ?? '—',
        acceptedTypes: operation.accepted_product_types ?? [],
      }
    : null;
  const typeAction =
    operation?.operation_type_uuid
      ? { label: text.openType, to: `${OPERATION_TYPES_ROUTE}/${operation.operation_type_uuid}`, newTab: true }
      : undefined;

  const refused = notAcceptedProduct(products, operation, value);
  const typedHidden = operation && !refused ? hiddenProductsMatching(hidden, search) : [];

  // Dois itens da grade da linha: o campo e, quando houver, o aviso na largura toda (a grade da linha usa
  // `gridAutoFlow="row dense"` para os outros campos continuarem ao lado do produto).
  return (
    <>
      <Box w="full" minW={0}>
        <SelectCombobox<string>
        name={name}
        label={label}
        options={options}
        value={selected}
        onChange={(option) => {
          setSearch('');
          onChange(option?.value ?? '');
        }}
        onInputValueChange={setSearch}
        placeholder={operation ? text.placeholder : text.chooseOperation}
        emptyLabel={text.empty}
        disabled={!operation}
        loading={loading}
        isRequired={isRequired}
        error={refused ? ' ' : undefined}
        />
      </Box>
      {refused && ruleContext && (
        <Box gridColumn="1 / -1">
          <BlockNotice
            mt={0}
            reason={productNotAcceptedText(fiscal, { ...ruleContext, product: refused.name })}
            nextStep={text.notAcceptedNextStep}
            action={typeAction}
          />
        </Box>
      )}
      {typedHidden.length > 0 && ruleContext && (
        <Box gridColumn="1 / -1">
          <BlockNotice
            mt={0}
            reason={hiddenProductsText(fiscal, { ...ruleContext, products: typedHidden.map((p) => p.name), search })}
            nextStep={text.hiddenNextStep}
            action={typeAction}
          />
        </Box>
      )}
    </>
  );
}

export default OperationProductField;
