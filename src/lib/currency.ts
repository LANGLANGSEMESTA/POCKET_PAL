export type Currency = 'IDR' | 'USD';

/**
 * Detect user's currency based on their location
 * Returns IDR for Indonesia, USD for all other countries
 */
export async function getUserCurrency(): Promise<Currency> {
  try {
    const res = await fetch('https://ipapi.co/json/');
    const data = await res.json();
    return data.country_code === 'ID' ? 'IDR' : 'USD';
  } catch (error) {
    console.log('Currency detection failed, defaulting to USD');
    return 'USD';
  }
}

/**
 * Format price based on currency
 */
export function formatPrice(priceIdr: number, priceUsd: number, currency: Currency): string {
  if (currency === 'IDR') {
    return `Rp ${priceIdr.toLocaleString('id-ID')}`;
  }
  return `$${priceUsd.toFixed(2)}`;
}

/**
 * Get price value based on currency
 */
export function getPrice(priceIdr: number, priceUsd: number, currency: Currency): number {
  return currency === 'IDR' ? priceIdr : priceUsd;
}

/**
 * Get currency symbol
 */
export function getCurrencySymbol(currency: Currency): string {
  return currency === 'IDR' ? 'Rp' : '$';
}

/**
 * Get currency flag emoji
 */
export function getCurrencyFlag(currency: Currency): string {
  return currency === 'IDR' ? '🇮🇩' : '🌍';
}
