import cookieParser from "cookie-parser";
import express, { type Router } from "express";
import type { Pool } from "pg";

export function createApp(pool: Pool, ...routers: Router[]) {
    const app = express();
    app.use(cookieParser());
    app.use(express.json());

    app.get("/health", async (_req, res) => {
        try {
            await pool.query("SELECT 1");
            res.json({ status: "ok", database: "ok" });
        } catch {
            res.status(503).json({
                status: "error", database: "unavailable"
            });
        }
    });

    for (const router of routers) {
        app.use(router);
    }

    return app;
}