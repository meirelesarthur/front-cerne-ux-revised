// src/constants/languages/languageEsEs/languageTaxReformRecipients.ts
// Parte 05-I (CONTRATO-05, 3.7): textos de la pantalla "Clasificación del destinatario" (OBFI5120). Misma forma que la
// fuente pt-BR. Las etiquetas siguen la captura del ERP; los textos comunes viven en `languageTaxReform.common`.
import type { ModuleTaxReformRecipients } from '@/@types/language/module-tax-reform';

export const languageTaxReformRecipients: ModuleTaxReformRecipients = {
  title: 'Clasificación del destinatario',
  subtitle:
    'Clasificaciones usadas en las personas para elegir la regla de la reforma (OBFI5120). La clasificación se elige en cada persona.',
  tableName: 'Clasificación del destinatario',
  fields: {
    code: 'Id',
    description: 'Descripción',
    is_taxpayer: '¿Contribuyente?',
    is_rural_producer: '¿Productor?',
    is_simples_national: '¿Régimen simplificado?',
    is_cooperative: '¿Cooperativa?',
    declares_presumed_credit: '¿Decl. créd. presunto?',
  },
  codeHint: 'En blanco, el sistema usa el siguiente número.',
  protectedNote:
    'Las clasificaciones 1, 3 y 6 del estándar no se pueden inactivar ni renumerar: el cálculo de la condición del emisor depende de ellas.',
};
