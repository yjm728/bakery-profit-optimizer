import { getActiveVerifyEndpoint } from '../config/payments';

const STORAGE_KEY = 'bopo_pro_license_v1';

export interface StoredLicense {
  licenseKey: string;
  email: string | null;
  verifiedAt: string;
}

export function loadStoredLicense(): StoredLicense | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLicense>;
    if (typeof parsed.licenseKey === 'string' && parsed.licenseKey.length >= 8) {
      return {
        licenseKey: parsed.licenseKey,
        email: typeof parsed.email === 'string' ? parsed.email : null,
        verifiedAt: typeof parsed.verifiedAt === 'string' ? parsed.verifiedAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredLicense(license: StoredLicense): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(license));
  } catch {
    // ignore storage quota errors
  }
}

export function clearStoredLicense(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export async function verifyLicenseKey(
  licenseKey: string
): Promise<{ valid: boolean; email?: string | null; error?: string }> {
  const trimmed = licenseKey.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter your Gumroad license key.' };
  }

  try {
    const res = await fetch(getActiveVerifyEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ licenseKey: trimmed }),
    });

    const data = (await res.json().catch(() => null)) as {
      valid?: boolean;
      email?: string | null;
      error?: string;
    } | null;

    if (!res.ok || !data?.valid) {
      return {
        valid: false,
        error:
          data?.error ||
          'Could not verify this license key. Please double-check your Gumroad receipt.',
      };
    }

    const stored: StoredLicense = {
      licenseKey: trimmed,
      email: data.email ?? null,
      verifiedAt: new Date().toISOString(),
    };
    saveStoredLicense(stored);

    return { valid: true, email: stored.email };
  } catch {
    return {
      valid: false,
      error: 'Network error while verifying license. Please check your connection and retry.',
    };
  }
}
