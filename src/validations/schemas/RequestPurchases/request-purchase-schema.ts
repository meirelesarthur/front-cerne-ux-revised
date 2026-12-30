// src/validations/schemas/RequestPurchases/request-purchase-schema.ts
// -----------------------------------------------------------------------------
// Schema de validação Yup do formulário único de Solicitação de Compras
// (RequestPurchase — Administrativo / Suprimentos). Fábrica `(languageGB) =>
// yupResolver(...)`; mensagens 100% via i18n
// (`languageGB.requestPurchases.requestPurchase.form.validation.*`).
//
// -- 29/12/2026 (front oficial) ----------------------------------------------
// O "tipo" da Solicitação é a OPERAÇÃO e cada item pode ter a sua. Saíram a
// matriz de obrigatórios pelos 11 tipos antigos, os campos legados do item
// (valor, nome, CPF, telefone, diárias, descrição do serviço) e o anexo
// obrigatório de alguns tipos. Regras do item:
//   - Quantidade (maior que zero, até 99.999.999,9999) e Descrição obrigatórias;
//   - Produto obrigatório ao salvar só quando a Operação EFETIVA da linha (a dela
//     ou, sem ela, a da solicitação) é de produto; em "ambos" e serviço é opcional;
//   - Descrição com até 60 caracteres no formato de produto; Observação até 90.
//
// `items[]` depende da Operação do FORM PAI, que um `.when()` da linha não
// enxerga: por isso a regra mora num `.test()` do array, que lê
// `context.parent.operation` e agrega os erros de todas as linhas num único
// `throw new yup.ValidationError(innerErrors)` (cada um com o seu `path`).
// Encarregado: obrigatório quando a API informa `meta.requires_authorizer`.
// -----------------------------------------------------------------------------

import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

import { FIELD_LIMITS } from '@/constants/fieldLimits.generated';
import { resolveItemLayout } from '@/constants/RequestPurchases/purchase-operation';

import fieldValidationSchema from '@/validations/field-validation-schema';

import type { LanguageDate } from '@/@types/language';
import type { Option } from '@/@types/option';
import type { RequestOperationOption } from '@/@types/v2/RequestPurchases';

export type RequestItemFieldKey = 'quantity' | 'description';

/** Obrigatórios em qualquer Operação (o Produto depende da Operação da linha). */
export const REQUIRED_ITEM_FIELDS: readonly RequestItemFieldKey[] = ['quantity', 'description'];

/** O suficiente da linha de item para as regras (não é o payload completo). */
export type RequestItemRowShape = {
  product_uuid?: Option<string> | string | null;
  operation?: RequestOperationOption | null;
  quantity?: number | string | null;
  description?: string | null;
  observation?: string | null;
};

export const ITEM_DESCRIPTION_MAX = 60;
export const ITEM_SERVICE_DESCRIPTION_MAX = FIELD_LIMITS.RequestPurchaseRequest['items.*.description'];
export const ITEM_OBSERVATION_MAX = FIELD_LIMITS.RequestPurchaseRequest['items.*.observation'];
export const ATTACHMENT_NAME_MAX = 120;

/** Limites da quantidade do item, iguais aos da API. */
const ITEM_QUANTITY_MIN = 0.0001;
const ITEM_QUANTITY_MAX = 99999999.9999;

/** Campo obrigatório vazio? Zero NÃO é vazio: tem mensagem própria (`itemQuantityLimitKey`). */
export const isItemFieldEmpty = (field: RequestItemFieldKey, row: RequestItemRowShape): boolean => {
  const value = row?.[field];
  if (field === 'quantity') {
    if (value === null || value === undefined || value === '') return true;
    return Number.isNaN(Number(value));
  }
  return value === null || value === undefined || String(value).trim() === '';
};

/** Quantidade fora dos limites: a chave da mensagem; `null` = dentro (ou vazia, que é outra regra). */
export const itemQuantityLimitKey = (
  quantity: number | string | null | undefined
): 'itemQuantityPositive' | 'itemQuantityMax' | null => {
  if (quantity === null || quantity === undefined || quantity === '') return null;
  if (Number(quantity) < ITEM_QUANTITY_MIN) return 'itemQuantityPositive';
  return Number(quantity) > ITEM_QUANTITY_MAX ? 'itemQuantityMax' : null;
};

const hasProduct = (value: RequestItemRowShape['product_uuid']): boolean =>
  typeof value === 'string' ? value.trim() !== '' : !!value?.value;

const FIELD_MESSAGE_KEY: Record<RequestItemFieldKey, 'itemQuantityRequired' | 'itemDescriptionRequired'> = {
  quantity: 'itemQuantityRequired',
  description: 'itemDescriptionRequired',
};

export interface RequestPurchaseSchemaOptions {
  /** `meta.requires_authorizer` de `authorizer-options`: o solicitante tem
   *  chefes e o Encarregado é obrigatório. */
  requiresAuthorizer?: boolean;
}

export const requestPurchaseSchema = (languageGB: LanguageDate, options: RequestPurchaseSchemaOptions = {}) => {
  const v = fieldValidationSchema(languageGB);
  const messages = languageGB.requestPurchases.requestPurchase.form.validation;

  const itemRowSchema = yup.object({
    // Controle — `null`/ausente = item novo.
    item_uuid: yup.string().nullable(),
    product_uuid: yup.mixed<Option<string> | null>().nullable(),
    operation: yup.mixed<RequestOperationOption | null>().nullable(),
    quantity: yup
      .number()
      .transform((value, original) => (original === '' || original === null ? null : value))
      .nullable(),
    description: yup.string().trim().nullable(),
    brand: yup.string().trim().nullable(),
    observation: yup.string().trim().max(ITEM_OBSERVATION_MAX, messages.itemObservationMaxLength).nullable(),
    delivery_date: yup.string().trim().nullable(),
  });

  // Anexo: opcional; com arquivo novo, a descrição é obrigatória (mesma linha, `.when()` comum).
  const attachmentRowSchema = yup.object({
    attachment_uuid: yup.string().nullable(),
    name: yup
      .string()
      .trim()
      .max(ATTACHMENT_NAME_MAX, messages.attachmentNameMaxLength)
      .nullable()
      .when('file', {
        is: (file: unknown) => !!file,
        then: (schema) => schema.required(messages.attachmentNameRequiredWithFile),
      }),
    file: yup
      .mixed<File | null>()
      .nullable()
      .test('file-max-size', messages.fileMaxLength, (file) => {
        if (!file) return true;
        const maxSizeKB = 10240;
        const fileSizeKB = file.size / 1024;
        return fileSizeKB <= maxSizeKB;
      }),
  });

  return yup.object({
    // -- Cabeçalho --
    operation: yup
      .mixed<RequestOperationOption | null>()
      .nullable()
      .test('operation-required', messages.operationRequired, (value) => !!value?.value),
    request_date: v.date().required(messages.requestDateRequired),
    justification: yup
      .string()
      .trim()
      .required(messages.justificationRequired)
      .max(800, messages.justificationMaxLength),
    description: yup
      .string()
      .trim()
      .required(messages.descriptionRequired)
      .max(800, messages.descriptionMaxLength),
    priority: yup.mixed<Option<number> | null>().nullable(),
    authorizer_uuid: options.requiresAuthorizer
      ? yup
          .mixed<Option<string> | null>()
          .nullable()
          .test('authorizer-required', messages.authorizerRequired, (value) => !!value?.value)
      : yup.mixed<Option<string> | null>().nullable(),
    observation: yup.string().trim().max(800, messages.observationMaxLength).nullable(),
    // Safra opcional: a data dentro do período é conferida na lista do campo e, de novo, ao gravar.
    harvest_uuid: yup.string().nullable(),

    // -- Itens --
    items: yup
      .array()
      .of(itemRowSchema)
      .min(1, messages.itemsMinOne)
      .test(
        'items-required-fields',
        messages.itemsMinOne,
        // Arrow function + `context` como 2º parâmetro (evita `no-invalid-this` do eslint).
        (rows: RequestItemRowShape[] | undefined, context) => {
          const operation = (context.parent as { operation?: RequestOperationOption | null } | undefined)?.operation;
          // Sem Operação, o próprio campo já bloqueia o envio.
          if (!operation?.value) return true;

          const innerErrors: yup.ValidationError[] = [];
          const reject = (message: string, value: unknown, path: string) =>
            innerErrors.push(new yup.ValidationError(message, value as string, path));

          (rows ?? []).forEach((row, index) => {
            const itemKind = row?.operation?.item_kind ?? operation.item_kind;
            if (
              resolveItemLayout(itemKind) === 'produto' &&
              String(row?.description ?? '').length > ITEM_DESCRIPTION_MAX
            ) {
              reject(messages.itemDescriptionMaxLength, row?.description, `items[${index}].description`);
            }
            if (itemKind === 'produto' && !hasProduct(row?.product_uuid)) {
              reject(messages.itemProductRequired, row?.product_uuid, `items[${index}].product_uuid`);
            }
            const quantityLimit = itemQuantityLimitKey(row?.quantity);
            if (quantityLimit) reject(messages[quantityLimit], row?.quantity, `items[${index}].quantity`);
            REQUIRED_ITEM_FIELDS.forEach((field) => {
              if (isItemFieldEmpty(field, row)) {
                reject(messages[FIELD_MESSAGE_KEY[field]], row?.[field], `items[${index}].${field}`);
              }
            });
          });

          if (innerErrors.length > 0) {
            throw new yup.ValidationError(innerErrors);
          }
          return true;
        }
      ),

    // -- Anexos (opcionais) --
    attachments: yup.array().of(attachmentRowSchema).default([]),
  });
};

/**
 * Resolver pronto para o `useForm({ resolver })`.
 * @param {LanguageDate} languageGB - Pacote de idioma ativo (mensagens de validação i18n).
 * @param {RequestPurchaseSchemaOptions} [options] - Opções dependentes da API (Encarregado obrigatório).
 * @return {Function} Resolver ligado ao schema do módulo.
 */
export const requestPurchaseSchemaResolver = (languageGB: LanguageDate, options?: RequestPurchaseSchemaOptions) =>
  yupResolver(requestPurchaseSchema(languageGB, options));

export default requestPurchaseSchemaResolver;
