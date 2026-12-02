export type PaymentProvider = 'gumroad' | 'waffo_pancake';

export interface PaymentConfig {
  activeProvider: PaymentProvider;
  regularPriceDisplay: string;
  foundingPriceDisplay: string;
  gumroad: {
    checkoutUrl: string;
    productUrl: string;
    productId: string;
    verifyEndpoint: string;
  };
  waffoPancake: {
    // Reserved replacement slot for Waffo Pancake checkout & verification
    checkoutUrl: string;
    verifyEndpoint: string;
  };
}

export const PAYMENT_CONFIG: PaymentConfig = {
  activeProvider:
    (import.meta.env.VITE_PAYMENT_PROVIDER as PaymentProvider | undefined) || 'gumroad',
  regularPriceDisplay: '$9.99',
  foundingPriceDisplay: '$4.99',
  gumroad: {
    checkoutUrl: 'https://abiwore.gumroad.com/l/pmqnws?wanted=true',
    productUrl: 'https://abiwore.gumroad.com/l/pmqnws',
    productId: 'x9stdZUzwAjkpY1W9-TNZw==',
    verifyEndpoint: '/api/verify-license',
  },
  waffoPancake: {
    checkoutUrl: import.meta.env.VITE_WAFFO_CHECKOUT_URL || '',
    verifyEndpoint: '/api/verify-waffo',
  },
};

export function getActiveCheckoutUrl(): string {
  if (
    PAYMENT_CONFIG.activeProvider === 'waffo_pancake' &&
    PAYMENT_CONFIG.waffoPancake.checkoutUrl
  ) {
    return PAYMENT_CONFIG.waffoPancake.checkoutUrl;
  }
  return PAYMENT_CONFIG.gumroad.checkoutUrl;
}

export function getActiveVerifyEndpoint(): string {
  if (PAYMENT_CONFIG.activeProvider === 'waffo_pancake') {
    return PAYMENT_CONFIG.waffoPancake.verifyEndpoint;
  }
  return PAYMENT_CONFIG.gumroad.verifyEndpoint;
}
