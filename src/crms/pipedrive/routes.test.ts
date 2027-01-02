import { randomBytes } from "node:crypto";
import type { PoolClient } from "pg";
import request from "supertest";
import {
    afterAll,
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";
import { createApp } from "../../app.js";
import { config } from "../../config.js";
import { createConnectionRoutes } from "../../connections/routes.js";
import { createPool } from "../../db.js";
import { createTestUser } from "../../users/testUser.js";
import { createPipeDriveOAuth } from "./oauth.js";
import { createPipeDriveRoutes } from "./routes.js";

const oauth = createPipeDriveOAuth({
    clientId: "my-client",
    clientSecret: "my-secret",
    redirectUri: "http://localhost:3000/oauth-callback/pipedrive",
});
const pool = createPool(config.databaseUrl);
let db: PoolClient;
let app: ReturnType<typeof createApp>;
let sara: string;

beforeEach(async () => {
    db = await pool.connect();
    await db.query("BEGIN");
    sara = await createTestUser(db, "sara@example.test");
    app = createApp(
        pool,
        createConnectionRoutes(db),
        createPipeDriveRoutes(db, oauth, randomBytes(32), "http://localhost:5173"),
    );
});

afterEach(async () => {
    vi.restoreAllMocks();
    await db.query("ROLLBACK");
    db.release();
});

afterAll(async () => {
    await pool.end();
});

describe("GET /connect/pipedrive", () => {
    it("refuses a visitor who is not signed in", async () => {
        const response = await request(app).get("/connect/pipedrive");

        expect(response.status).toBe(401);
    });

    it("sends the user to PipeDrive without the client secret", async () => {
        const response = await request(app)
            .get("/connect/pipedrive")
            .set("Cookie", `app_token=${sara}`);
        const location = response.headers["location"] ?? "";

        expect(response.status).toBe(302);
        expect(location).toContain("https://oauth.pipedrive.com/oauth/authorize");
        expect(location).toContain("client_id=my-client");
        expect(location).not.toContain("my-secret");
    });
});

describe("GET /oauth-callback/pipedrive", () => {
    it("refuses a state it did not create", async () => {
        const exchangeCode = vi.spyOn(oauth, "exchangeCode");

        const response = await request(app)
            .get("/oauth-callback/pipedrive?code=abc&state=wrong")
            .set("Cookie", `app_token=${sara}; pipedrive_oauth_state=right`);

        expect(response.status).toBe(400);
        expect(exchangeCode).not.toHaveBeenCalled();
    });

    it("saves the connection for Sara, and Omar cannot see it", async () => {
        const omar = await createTestUser(db, "omar@example.test");
        vi.spyOn(oauth, "exchangeCode").mockResolvedValue({
            tokens: {
                accessToken: "access",
                refreshToken: "refresh",
                expiresAt: new Date(),
            },
            apiDomain: "sara-company",
        });

        const callback = await request(app)
            .get("/oauth-callback/pipedrive?code=abc&state=right")
            .set("Cookie", `app_token=${sara}; pipedrive_oauth_state=right`);

        const connectionsOf = async (token: string) => {
            const response = await request(app)
                .get("/connections")
                .set("Authorization", `Bearer ${token}`);
            return response.body;
        };
        expect(await connectionsOf(sara)).toEqual([
            { crm: "pipedrive", externalAccountId: "sara-company" },
        ]);
        expect(await connectionsOf(omar)).toEqual([]);
        expect(callback.headers["location"]).toBe("http://localhost:5173");
    });
});