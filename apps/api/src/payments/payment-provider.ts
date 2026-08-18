export interface PaymentIntentInput {
  reference: string;
  amountPaise: number;
  currency: string;
  customerId: string;
}

export interface PaymentIntentResult {
  provider: string;
  providerTransactionId: string;
  clientPayload: Record<string, unknown>;
}

export interface PaymentProvider {
  createIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
}

export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');
