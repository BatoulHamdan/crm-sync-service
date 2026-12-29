import express from "express";
import type { Pool } from "pg";

export function createApp(pool: Pool) {
    const app = express();

    app.get("/health", async (_req, res) => {
        try {
            await pool.query("SELECT 1");
            res.json({ status: "ok", database: "ok" });
        } catch {
            res.status(503).json({ status: "error", database: "unavailable"
            });
        }
    });

    return app;
}