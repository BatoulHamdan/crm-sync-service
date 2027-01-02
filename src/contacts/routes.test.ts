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
import { createApp } from "../app.js";
import { config } from "../config.js";
import { saveConnection } from "../connections/connections.js";
import type { ContactPage } from "../crms/crm.js";
import { createPool } from "../db.js";
import { createTestUser } from "../users/testUser.js";
import { findAccountId } from "../users/users.js";
import { createContactRoutes } from "./routes.js";

const pool = createPool(config.databaseUrl);
const key = randomBytes(32);
const getPage = vi.fn();
const fakeCrm = { name: "fake-crm", refresh: vi.fn(), getPage };
let db: PoolClient;
let app: ReturnType<typeof createApp>;
let sara: string;

function page(ids: string[], next: string | null): ContactPage {
    const contacts = ids.map((id) => ({
        externalId: id,
        firstName: `Contact ${id}`,
        lastName: null,
        email: null,
        phone: null,
        crmUpdatedAt: new Date(),
    }));
    return { contacts, next };
}

async function connectSara(externalAccountId: string) {
    await saveConnection(db, key, {
        accountId: (await findAccountId(db, sara))!,
        crm: "fake-crm",
        externalAccountId,
        tokens: {
            accessToken: "sara-access",
            refreshToken: "sara-refresh",
            expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
    });
}

function sync(token: string) {
    return request(app)
        .post("/connections/fake-crm/sync")
        .set("Authorization", `Bearer ${token}`);
}

async function namesSeenBy(token: string): Promise<string[]> {
    const response = await request(app)
        .get("/contacts")
        .set("Authorization", `Bearer ${token}`);
    return response.body.map((contact: { firstName: string }) => contact.firstName);
}

beforeEach(async () => {
    getPage.mockReset();
    db = await pool.connect();
    await db.query("BEGIN");
    sara = await createTestUser(db, "sara@example.test");
    await connectSara("company-1");
    app = createApp(pool, createContactRoutes(db, key, [fakeCrm]));
});

afterEach(async () => {
    vi.restoreAllMocks();
    await db.query("ROLLBACK");
    db.release();
});

afterAll(async () => {
    await pool.end();
});

describe("contact sync", () => {
    it("reads every page", async () => {
        getPage
            .mockResolvedValueOnce(page(["1", "2"], "page-2"))
            .mockResolvedValueOnce(page(["3"], null));

        const response = await sync(sara);

        expect(response.body).toEqual({ saved: 3 });
        expect(getPage.mock.calls).toEqual([
            ["sara-access", "company-1", null],
            ["sara-access", "company-1", "page-2"],
        ]);
        expect(await namesSeenBy(sara)).toEqual([
            "Contact 1",
            "Contact 2",
            "Contact 3",
        ]);
    });

    it("creates no duplicates when it runs twice", async () => {
        getPage.mockResolvedValue(page(["1", "2"], null));

        await sync(sara);
        await sync(sara);

        expect(await namesSeenBy(sara)).toHaveLength(2);
    });

    it("keeps finished pages when a later page fails", async () => {
        vi.spyOn(console, "error").mockImplementation(() => { });
        getPage
            .mockResolvedValueOnce(page(["1"], "page-2"))
            .mockRejectedValueOnce(new Error("CRM is down"));

        const response = await sync(sara);

        expect(response.status).toBe(502);
        expect(await namesSeenBy(sara)).toEqual(["Contact 1"]);
    });

    it("never shows or syncs Sara's contacts for Omar", async () => {
        const omar = await createTestUser(db, "omar@example.test");
        getPage.mockResolvedValue(page(["1"], null));
        await sync(sara);

        expect(await namesSeenBy(omar)).toEqual([]);
        expect((await sync(omar)).status).toBe(404);
        expect(getPage).toHaveBeenCalledTimes(1);
    });
});

describe("connecting again", () => {
    it("keeps the contacts when it is the same CRM account", async () => {
        getPage.mockResolvedValue(page(["1"], null));
        await sync(sara);
        await connectSara("company-1");

        expect(await namesSeenBy(sara)).toEqual(["Contact 1"]);
    });

    it("removes the old contacts when it is a different CRM account", async () => {
        getPage.mockResolvedValue(page(["1"], null));
        await sync(sara);
        await connectSara("company-2");

        expect(await namesSeenBy(sara)).toEqual([]);
    });
});