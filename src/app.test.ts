import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { createPool } from "./db.js";

const pool = createPool(config.databaseUrl);
const brokenPool = createPool("postgres://nobody@localhost:1/nothing");

afterAll(async () => {
    await pool.end();
    await brokenPool.end();
});

describe("GET /health", () => {
    it("says ok when the database answers", async () => {
        const response = await request(createApp(pool)).get("/health");

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ status: "ok", database: "ok" });
    });

    it("returns 503 when database is unavailable", async () => {
        const response = await request(createApp(brokenPool)).get("/health");

        expect(response.status).toBe(503);
        expect(response.body).toEqual({ status: "error", database: "unavailable" });
    });
});