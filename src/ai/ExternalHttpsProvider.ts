import type { AIProvider, AIProviderRequest } from './types.ts';

export interface ExternalHttpsProviderOptions {
  enabled?: boolean;
  endpointUrl?: string;
  modelId?: string;
  userConsentGranted?: boolean;
}

/**
 * Optional external HTTPS AI Gateway adapter (Sec 81, BUILD_INSTRUCTIONS v2 L24/L72).
 * - Disabled by default on public static builds.
 * - Zero client-side API keys or secrets.
 * - Requires explicit HTTPS endpoint + user consent.
 */
export class ExternalHttpsProvider implements AIProvider {
  public readonly kind = 'external_https' as const;
  public readonly modelId: string;
  private readonly enabled: boolean;
  private readonly endpointUrl: string | undefined;
  private readonly userConsentGranted: boolean;

  constructor(options: ExternalHttpsProviderOptions = {}) {
    this.enabled = options.enabled ?? false;
    this.endpointUrl = options.endpointUrl;
    this.modelId = options.modelId ?? 'user-configured-gateway';
    this.userConsentGranted = options.userConsentGranted ?? false;
  }

  public isConfiguredAndAllowed(): { ok: boolean; reason?: string } {
    if (!this.enabled) {
      return { ok: false, reason: 'EXTERNAL_AI_DISABLED_BY_DEFAULT' };
    }
    if (!this.userConsentGranted) {
      return { ok: false, reason: 'USER_CONSENT_REQUIRED' };
    }
    if (!this.endpointUrl) {
      return { ok: false, reason: 'ENDPOINT_NOT_CONFIGURED' };
    }
    let parsed: URL;
    try {
      parsed = new URL(this.endpointUrl);
    } catch {
      return { ok: false, reason: 'INVALID_ENDPOINT_URL' };
    }
    if (parsed.protocol !== 'https:') {
      return { ok: false, reason: 'HTTPS_REQUIRED' };
    }
    return { ok: true };
  }

  public async generateEventProposal(request: AIProviderRequest): Promise<string> {
    const check = this.isConfiguredAndAllowed();
    if (!check.ok) {
      throw new Error(check.reason ?? 'EXTERNAL_GATEWAY_REFUSED');
    }

    const res = await fetch(this.endpointUrl!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        snapshot: request.snapshot,
        promptText: request.promptText,
      }),
      signal: request.signal,
    });

    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }

    return res.text();
  }
}
