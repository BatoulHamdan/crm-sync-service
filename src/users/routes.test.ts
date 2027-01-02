import type { PoolClient } from "pg";
import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { config } from "../config.js";
import { createConnectionRoutes } from "../connections/routes.js";
import { createPool } from "../db.js";
import { createUserRoutes } from "./routes.js";

const pool = createPool(config.databaseUrl);
const sara = { email: "sara@example.test", password: "a long test password" };
let db: PoolClient;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
    db = await pool.connect();
    await db.query("BEGIN");
    app = createApp(pool, createUserRoutes(db), createConnectionRoutes(db));
});

afterEach(async () => {
    await db.query("ROLLBACK");
    db.release();
});

afterAll(async () => {
    await pool.end();
});

describe("sign-up", () => {
    it("never stores the password", async () => {
        const response = await request(app).post("/sign-up").send(sara);
        const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [
            sara.email,
        ]);

        expect(response.status).toBe(201);
        expect(rows).toHaveLength(1);
        expect(JSON.stringify(rows)).not.toContain(sara.password);
    });

    it("refuses an email that is already used", async () => {
        await request(app).post("/sign-up").send(sara);
        const response = await request(app)
            .post("/sign-up")
            .send({ ...sara, email: " SARA@example.test " });

        expect(response.status).toBe(409);
    });

    it("refuses a short password", async () => {
        const response = await request(app)
            .post("/sign-up")
            .send({ ...sara, password: "short" });

        expect(response.status).toBe(400);
    });
});

describe("sign-in", () => {
    it("gives a token that opens private routes until sign-out", async () => {
        await request(app).post("/sign-up").send(sara);
        const signedIn = await request(app).post("/sign-in").send(sara);
        const header = `Bearer ${signedIn.body.token}`;
        const open = () =>
            request(app).get("/connections").set("Authorization", header);

        expect((await open()).status).toBe(200);

        await request(app).post("/sign-out").set("Authorization", header);
        expect((await open()).status).toBe(401);
    });

    it("refuses a wrong password", async () => {
        await request(app).post("/sign-up").send(sara);
        const response = await request(app)
            .post("/sign-in")
            .send({ ...sara, password: "not the password" });

        expect(response.status).toBe(401);
        expect(response.body.token).toBeUndefined();
    });

    it("refuses an expired token", async () => {
        await request(app).post("/sign-up").send(sara);
        const signedIn = await request(app).post("/sign-in").send(sara);
        await db.query("UPDATE app_tokens SET expires_at = now() - interval '1 day'");

        const response = await request(app)
            .get("/connections")
            .set("Authorization", `Bearer ${signedIn.body.token}`);

        expect(response.status).toBe(401);
    });
});