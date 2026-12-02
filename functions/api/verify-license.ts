/// <reference types="@cloudflare/workers-types" />

interface Env {
  GUMROAD_PRODUCT_ID?: string;
}

interface GumroadVerifyResponse {
  success: boolean;
  uses?: number;
  message?: string;
  purchase?: {
    email?: string;
    created_at?: string;
    refunded?: boolean;
    disputed?: boolean;
    chargebacked?: boolean;
    test?: boolean;
  };
}

const DEFAULT_GUMROAD_PRODUCT_ID = 'x9stdZUzwAjkpY1W9-TNZw==';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

export const onRequestOptions: PagesFunction<Env> = async () => {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const body = (await context.request.json().catch(() => null)) as {
      licenseKey?: string;
    } | null;

    const rawKey = body?.licenseKey?.trim() ?? '';
    if (!rawKey || rawKey.length < 8 || rawKey.length > 128) {
      return new Response(
        JSON.stringify({
          valid: false,
          error: 'Please enter a valid Gumroad license key.',
        }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const productId = context.env.GUMROAD_PRODUCT_ID || DEFAULT_GUMROAD_PRODUCT_ID;

    const form = new URLSearchParams();
    form.set('product_id', productId);
    form.set('license_key', rawKey);
    form.set('increment_uses_count', 'false');

    const gumroadRes = await fetch('https://api.gumroad.com/v2/licenses/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    const data = (await gumroadRes.json().catch(() => null)) as GumroadVerifyResponse | null;

    if (!gumroadRes.ok || !data?.success) {
      return new Response(
        JSON.stringify({
          valid: false,
          error:
            data?.message ||
            'License key not found for this product. Please check your Gumroad receipt email.',
        }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    if (data.purchase?.refunded || data.purchase?.chargebacked || data.purchase?.disputed) {
      return new Response(
        JSON.stringify({
          valid: false,
          error: 'This license key is no longer active due to a refund or dispute.',
        }),
        { status: 403, headers: CORS_HEADERS }
      );
    }

    return new Response(
      JSON.stringify({
        valid: true,
        email: data.purchase?.email || null,
        createdAt: data.purchase?.created_at || null,
        uses: data.uses ?? 1,
      }),
      { status: 200, headers: CORS_HEADERS }
    );
  } catch {
    return new Response(
      JSON.stringify({
        valid: false,
        error: 'Unable to reach license verification server. Please try again in a moment.',
      }),
      { status: 502, headers: CORS_HEADERS }
    );
  }
};
