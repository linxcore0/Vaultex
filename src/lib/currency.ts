export const EXCHANGE_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 150.5,
  AUD: 1.52,
  CAD: 1.35,
};

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: 'USD ',
  EUR: 'EUR ',
  GBP: 'GBP ',
  JPY: 'JPY ',
  AUD: 'AUD ',
  CAD: 'CAD ',
};

export const CURRENCY_OPTIONS = Object.keys(EXCHANGE_RATES);

export function convertCurrency(amountInUsd: number, targetCurrency: string) {
  const rate = EXCHANGE_RATES[targetCurrency] || 1;
  return amountInUsd * rate;
}

export function formatCurrency(amountInUsd: number, currency: string) {
  const converted = convertCurrency(amountInUsd, currency);
  const symbol = CURRENCY_SYMBOLS[currency] || '$';
  
  // For very small amounts like 0.0008, we need more decimal places
  const decimals = converted < 0.01 ? 5 : converted < 1 ? 3 : 2;
  return `${symbol}${converted.toFixed(decimals)}`;
}
