// src/lib/stripe.ts
// -----------------------------------------------------------------------------
// Carregamento do Stripe.js (Embedded Checkout do cadastro público; ARQUITETURA-stripe-fase-a §13).
//  - A chave publicável vem da API (`GET /public/billing/config`); o front não tem variável própria.
//  - `loadStripe` é chamado UMA vez por chave (a Promise fica em cache de módulo), como pede o
//    Stripe: recriar a instância a cada render recarrega o script e quebra o Embedded Checkout.
//  - Nada de cartão passa pelo nosso código: o formulário é um iframe do Stripe (escopo PCI SAQ A).
// -----------------------------------------------------------------------------

import { loadStripe, type Stripe } from '@stripe/stripe-js';

export const STRIPE_LOCALE = 'pt-BR' as const;

let cached: { publishableKey: string; promise: Promise<Stripe | null> } | null = null;

// Promise única do Stripe para a chave informada (recria só se a chave mudar).
export function getStripePromise(publishableKey: string): Promise<Stripe | null> {
  if (cached && cached.publishableKey === publishableKey) return cached.promise;
  const promise = loadStripe(publishableKey, { locale: STRIPE_LOCALE });
  cached = { publishableKey, promise };
  return promise;
}

// Só para testes.
export function resetStripeCache(): void {
  cached = null;
}
