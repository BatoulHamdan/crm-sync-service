import { randomBytes } from "node:crypto";
import { Router } from "express";
import { saveConnection } from "../../connections/connections.js";
import type { Db } from "../../db.js";
import { requireUser } from "../../users/requireUser.js";
import type { HubSpotOAuth } from "./oauth.js";

const STATE_COOKIE = "hubspot_oauth_state";

export function createHubSpotRoutes(
    db: Db,
    oauth: HubSpotOAuth,
    tokenKey: Buffer,
) {
    const router = Router();

    router.get("/connect/hubspot", requireUser(db), (_req, res) => {
        const state = randomBytes(32).toString("hex");

        res.cookie(STATE_COOKIE, state, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            maxAge: 10 * 60 * 1000,
        });
        res.redirect(oauth.authorizeUrl(state));
    });

    router.get("/oauth-callback", requireUser(db), async (req, res) => {
        const { code, state } = req.query;
        const expectedState = req.cookies[STATE_COOKIE];
        res.clearCookie(STATE_COOKIE);

        if (!expectedState || state !== expectedState) {
            res.status(400).json({ error: "Invalid state. Start again." });
            return;
        }
        if (typeof code !== "string") {
            res.status(400).json({ error: "HubSpot did not approve the connection." });
            return;
        }

        try {
            const { tokens, hubId } = await oauth.exchangeCode(code);
            await saveConnection(db, tokenKey, {
                accountId: res.locals.accountId,
                crm: "hubspot",
                externalAccountId: hubId,
                tokens,
            });
            res.json({ message: "HubSpot connected", hubId });
        } catch (error) {
            console.error("HubSpot connection failed:", error);
            res.status(502).json({ error: "Could not connect HubSpot." });
        }
    });

    return router;
}