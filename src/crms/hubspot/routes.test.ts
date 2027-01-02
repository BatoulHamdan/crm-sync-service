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
import { createHubSpotOAuth } from "./oauth.js";
import { createHubSpotRoutes } from "./routes.js";

const oauth = createHubSpotOAuth({
    clientId: "my-client",
    clientSecret: "my-secret",
    redirectUri: "http://localhost:3000/oauth-callback",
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
        createHubSpotRoutes(db, oauth, randomBytes(32), "http://localhost:5173"),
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

describe("GET /connect/hubspot", () => {
    it("refuses a visitor who is not signed in", async () => {
        const response = await request(app).get("/connect/hubspot");

        expect(response.status).toBe(401);
    });

    it("sends the user to HubSpot without the client secret", async () => {
        const response = await request(app)
            .get("/connect/hubspot")
            .set("Cookie", `app_token=${sara}`);
        const location = response.headers["location"] ?? "";

        expect(response.status).toBe(302);
        expect(location).toContain("https://app.hubspot.com/oauth/authorize");
        expect(location).toContain("client_id=my-client");
        expect(location).not.toContain("my-secret");
    });
});

describe("GET /oauth-callback", () => {
    it("refuses a state it did not create", async () => {
        const exchangeCode = vi.spyOn(oauth, "exchangeCode");

        const response = await request(app)
            .get("/oauth-callback?code=abc&state=wrong")
            .set("Cookie", `app_token=${sara}; hubspot_oauth_state=right`);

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
            hubId: "sara-company",
        });

        const callback = await request(app)
            .get("/oauth-callback?code=abc&state=right")
            .set("Cookie", `app_token=${sara}; hubspot_oauth_state=right`);

        const connectionsOf = async (token: string) => {
            const response = await request(app)
                .get("/connections")
                .set("Authorization", `Bearer ${token}`);
            return response.body;
        };
        expect(await connectionsOf(sara)).toEqual([
            { crm: "hubspot", externalAccountId: "sara-company" },
        ]);
        expect(await connectionsOf(omar)).toEqual([]);
        expect(callback.headers["location"]).toBe("http://localhost:5173");
    });
});