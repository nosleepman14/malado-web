export function sanitizeWhatsappDigits(phone?: string | null): string {
  const raw = (phone ?? '+221770000000').replace(/[^\d]/g, '');
  if (!raw) return '221770000000';
  return raw;
}

export function buildWhatsappUrl(
  phone?: string | null,
  message?: string,
): string {
  const digits = sanitizeWhatsappDigits(phone);
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}

export function buildProductWhatsappMessage(params: {
  productName: string;
  priceFcfa: number;
  sku?: string | null;
}): string {
  const skuPart = params.sku ? ` (Réf. ${params.sku})` : '';
  return `Bonjour Malado Conciergerie, je souhaite des informations ou commander : ${params.productName}${skuPart} à ${params.priceFcfa} FCFA.`;
}

/**
 * Validates a `?wa=` query parameter on `/checkout/success` to ensure it strictly
 * points to `https://wa.me/<officialStoreDigits>` before rendering it as an `<a href>`,
 * preventing open-redirect and phishing attacks (F-11 / CWE-601).
 */
export function sanitizeStoreWhatsappUrl(
  candidateUrl: string | null | undefined,
  storePhone: string | null | undefined,
  fallbackMessage: string,
): string {
  const officialDigits = sanitizeWhatsappDigits(storePhone);
  const fallback = buildWhatsappUrl(storePhone, fallbackMessage);
  if (!candidateUrl) return fallback;

  try {
    const parsed = new URL(candidateUrl.trim());
    if (
      parsed.protocol !== 'https:' ||
      parsed.hostname !== 'wa.me' ||
      parsed.pathname !== `/${officialDigits}`
    ) {
      return fallback;
    }
    const text = parsed.searchParams.get('text');
    return text
      ? `https://wa.me/${officialDigits}?text=${encodeURIComponent(text)}`
      : `https://wa.me/${officialDigits}`;
  } catch {
    return fallback;
  }
}
