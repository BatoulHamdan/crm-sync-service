import { Router } from "express";
import { findConnection } from "../connections/connections.js";
import type { Crm } from "../crms/crm.js";
import type { Db } from "../db.js";
import { requireUser } from "../users/requireUser.js";
import { listContacts } from "./listContacts.js";
import { syncContacts } from "./syncContacts.js";

export function createContactRoutes(db: Db, tokenKey: Buffer, crms: Crm[]) {
    const router = Router();

    router.get("/contacts", requireUser(db), async (_req, res) => {
        res.json(await listContacts(db, res.locals.accountId));
    });

    router.post("/connections/:crm/sync", requireUser(db), async (req, res) => {
        const crm = crms.find((item) => item.name === req.params.crm);
        const connection =
            crm && (await findConnection(db, res.locals.accountId, crm.name));
        if (!crm || !connection) {
            res.status(404).json({ error: "Connect this CRM first." });
            return;
        }

        try {
            const saved = await syncContacts(db, tokenKey, connection, crm);
            res.json({ saved });
        } catch (error) {
            console.error(`${crm.name} sync failed:`, error);
            res.status(502).json({ error: "The sync stopped. Please try again." });
        }
    });

    return router;
}