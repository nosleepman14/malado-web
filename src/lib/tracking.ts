declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackEvent(
  eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase',
  params?: Record<string, unknown>,
): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.gtag === 'function') {
      const gaMap: Record<string, string> = {
        ViewContent: 'view_item',
        AddToCart: 'add_to_cart',
        InitiateCheckout: 'begin_checkout',
        Purchase: 'purchase',
      };
      window.gtag('event', gaMap[eventName] ?? eventName, params ?? {});
    }
    if (typeof window.fbq === 'function') {
      window.fbq('track', eventName, params ?? {});
    }
  } catch {
    // ignore tracking errors
  }
}
