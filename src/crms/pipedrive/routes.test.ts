import { randomBytes } from "node:crypto";
import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createPool } from "../../db.js";
import { createPipeDriveOAuth } from "./oauth.js";
import { createPipeDriveRoutes } from "./routes.js";

const oauth = createPipeDriveOAuth({
    clientId: "my-client",
    clientSecret: "my-secret",
    redirectUri: "http://localhost:3000/oauth-callback/pipedrive",
});
const unusedPool = createPool("postgres://nobody@localhost:1/nothing");

const app = express();
app.use(cookieParser());
app.use(createPipeDriveRoutes(unusedPool, oauth, randomBytes(32)));

describe("GET /connect/pipedrive", () => {
    it("sends the user to PipeDrie without the client secret", async () => {
        const response = await request(app).get("/connect/pipedrive");
        const location = response.headers["location"] ?? "";

        expect(response.status).toBe(302);
        expect(location).toContain("https://oauth.pipedrive.com/oauth/authorize");
        expect(location).toContain("client_id=my-client");
        expect(location).not.toContain("my-secret");
    });
});

describe("GET /oauth-callback", () => {
    it("refuses a state it did not create", async () => {
        const exchangeCode = vi.spyOn(oauth, "exchangeCode");

        const response = await request(app)
            .get("/oauth-callback/pipedrive?code=abc&state=wrong")
            .set("Cookie", "pipedrive_oauth_state=right");

        expect(response.status).toBe(400);
        expect(exchangeCode).not.toHaveBeenCalled();
    });
});