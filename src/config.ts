import { existsSync } from "node:fs";

if (existsSync(".env")) {
    process.loadEnvFile();
}

function required(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`${name} is missing. Compare your .env with .env.example.`);
    }
    return value;
}

export const config = {
    port: Number(process.env.PORT ?? 3000),
    appUrl: required("APP_URL"),
    databaseUrl: required("DATABASE_URL"),
    tokenKey: Buffer.from(required("TOKEN_ENCRYPTION_KEY"), "base64"),
    hubspot: {
        clientId: required("HUBSPOT_CLIENT_ID"),
        clientSecret: required("HUBSPOT_CLIENT_SECRET"),
        redirectUri: required("HUBSPOT_REDIRECT_URI"),
    },
    pipedrive: {
        clientId: required("PIPEDRIVE_CLIENT_ID"),
        clientSecret: required("PIPEDRIVE_CLIENT_SECRET"),
        redirectUri: required("PIPEDRIVE_REDIRECT_URI"),
    },
};