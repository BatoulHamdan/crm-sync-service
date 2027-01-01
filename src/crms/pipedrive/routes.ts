import { randomBytes } from "node:crypto";
import { Router } from "express";
import type { Pool } from "pg";
import {
    getLocalAccountId,
    saveConnection,
} from "../../connections/connections.js";
import type { PipeDriveOAuth } from "./oauth.js";

const STATE_COOKIE = "pipedrive_oauth_state";

export function createPipeDriveRoutes(
    pool: Pool,
    oauth: PipeDriveOAuth,
    tokenKey: Buffer,
) {
    const router = Router();

    router.get("/connect/pipedrive", (_req, res) => {
        const state = randomBytes(32).toString("hex");

        res.cookie(STATE_COOKIE, state, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            maxAge: 10 * 60 * 1000,
        });
        res.redirect(oauth.authorizeUrl(state));
    });

    router.get("/oauth-callback/pipedrive", async (req, res) => {
        const { code, state } = req.query;
        const expectedState = req.cookies[STATE_COOKIE];
        res.clearCookie(STATE_COOKIE);

        if (!expectedState || state !== expectedState) {
            res.status(400).json({ error: "Invalid state. Start again." });
            return;
        }
        if (typeof code !== "string") {
            res.status(400).json({ error: "PipeDrive did not approve the connection." });
            return;
        }

        try {
            const { tokens, apiDomain } = await oauth.exchangeCode(code);
            await saveConnection(pool, tokenKey, {
                accountId: await getLocalAccountId(pool),
                crm: "pipedrive",
                externalAccountId: apiDomain,
                tokens,
            });
            res.json({ message: "PipeDrive connected", apiDomain });
        } catch (error) {
            console.error("PipeDrive connection failed:", error);
            res.status(502).json({ error: "Could not connect PipeDrive." });
        }
    });

    return router;
}