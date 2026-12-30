/** Currencies an invoice can be raised in; keep in step with Common/Currencies.cs. */
export const CURRENCIES = ["INR", "USD", "GBP", "EUR", "AED", "SGD", "AUD", "CAD"] as const;

export const rateKey = (currency: string) => `fx.${currency}`;
