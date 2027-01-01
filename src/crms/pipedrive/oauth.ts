import { Tokens } from "../../connections/token.js";

export type PipeDriveSettings = {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
};

type TokenResponse = {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    api_domain: string;
};

const TOKEN_URL = "https://oauth.pipedrive.com/oauth/token";

export function createPipeDriveOAuth(settings: PipeDriveSettings) {
    async function requestTokens(fields: Record<string, string>) {
        const credentials = Buffer.from(
            `${settings.clientId}:${settings.clientSecret}`,
        ).toString("base64");

        const response = await fetch(TOKEN_URL, {
            method: "POST",
            headers: { Authorization: `Basic ${credentials}` },
            body: new URLSearchParams(fields),
            signal: AbortSignal.timeout(10_000),
        });

        if (!response.ok) {
            throw new Error(`PipeDrive refused the token request (${response.status})`);
        }

        const data = (await response.json()) as TokenResponse;
        const tokens: Tokens = {
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
            expiresAt: new Date(Date.now() + data.expires_in * 1000),
        };
        return { tokens, apiDomain: data.api_domain };
    }

    return {
        authorizeUrl(state: string): string {
            const url = new URL("https://oauth.pipedrive.com/oauth/authorize");
            url.searchParams.set("client_id", settings.clientId);
            url.searchParams.set("redirect_uri", settings.redirectUri);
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

export type PipeDriveOAuth = ReturnType<typeof createPipeDriveOAuth>;