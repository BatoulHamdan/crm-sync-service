import { existsSync } from "node:fs";

if (existsSync(".env")) {
    process.loadEnvFile();
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing.");
}

export const config = {
    port: Number(process.env.PORT ?? 3000), databaseUrl
};