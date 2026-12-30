export type Tokens = {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
};

export type HubSpotSettings = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

type TokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  hub_id: number;
};

const TOKEN_URL = "https://api.hubspot.com/oauth/2026-09/token";

export function createHubSpotOAuth(settings: HubSpotSettings) {
  async function requestTokens(fields: Record<string, string>) {
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      body: new URLSearchParams({
        client_id: settings.clientId,
        client_secret: settings.clientSecret,
        ...fields,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      throw new Error(`HubSpot refused the token request (${response.status})`);
    }

    const data = (await response.json()) as TokenResponse;
    const tokens: Tokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
    };
    return { tokens, hubId: String(data.hub_id) };
  }

  return {
    authorizeUrl(state: string): string {
      const url = new URL("https://app.hubspot.com/oauth/authorize");
      url.searchParams.set("client_id", settings.clientId);
      url.searchParams.set("redirect_uri", settings.redirectUri);
      url.searchParams.set("scope", "crm.objects.contacts.read");
      url.searchParams.set("state", state);
      return url.toString();
    },

    exchangeCode(code: string) {
      return requestTokens({
        grant_type: "authorization_code",
        redirect_uri: settings.redirectUri,
        code,
      });
    },

    async refresh(refreshToken: string): Promise<Tokens> {
      const { tokens } = await requestTokens({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      });
      return tokens;
    },
  };
}

export type HubSpotOAuth = ReturnType<typeof createHubSpotOAuth>;