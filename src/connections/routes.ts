import { Router } from "express";
import type { Db } from "../db.js";
import { requireUser } from "../users/requireUser.js";
import { listConnections } from "./connections.js";

export function createConnectionRoutes(db: Db) {
    const router = Router();

    router.get("/connections", requireUser(db), async (_req, res) => {
        res.json(await listConnections(db, res.locals.accountId));
    });

    return router;
}