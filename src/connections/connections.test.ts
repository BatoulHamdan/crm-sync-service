import { randomBytes } from "node:crypto";
import type { PoolClient } from "pg";
import {
    afterAll,
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";
import { config } from "../config.js";
import { createPool } from "../db.js";
import {
    getAccessToken,
    saveConnection,
} from "./connections.js";

const pool = createPool(config.databaseUrl);
const key = randomBytes(32);
let db: PoolClient;
let accountId: string;

function tokens(name: string, minutesLeft: number) {
    return {
        accessToken: `${name}-access`,
        refreshToken: `${name}-refresh`,
        expiresAt: new Date(Date.now() + minutesLeft * 60 * 1000),
    };
}

async function connect(name: string, minutesLeft: number) {
    return saveConnection(db, key, {
        accountId,
        crm: "test-crm",
        externalAccountId: "999",
        tokens: tokens(name, minutesLeft),
    });
}

beforeEach(async () => {
    db = await pool.connect();
    await db.query("BEGIN");
    const { rows } = await db.query<{ id: string }>(
        "INSERT INTO accounts (name) VALUES ('Test') RETURNING id",
    );
    accountId = rows[0]!.id;
});;

afterEach(async () => {
    await db.query("ROLLBACK");
    db.release();
});

afterAll(async () => {
    await pool.end();
});

describe("saveConnection", () => {
    it("never stores a readable token", async () => {
        const id = await connect("first", 30);

        const { rows } = await db.query(
            "SELECT * FROM crm_tokens WHERE connection_id = $1",
            [id],
        );
        expect(JSON.stringify(rows)).not.toContain("first-access");
        expect(JSON.stringify(rows)).not.toContain("first-refresh");
    });

    it("replaces the tokens when the user connects again", async () => {
        const first = await connect("first", 30);
        const second = await connect("second", 30);

        expect(second).toBe(first);
        expect(await getAccessToken(db, key, second, vi.fn())).toBe("second-access");
    });
});

describe("getAccessToken", () => {
    it("uses the saved token while it is valid", async () => {
        const id = await connect("first", 30);
        const refresh = vi.fn();

        expect(await getAccessToken(db, key, id, refresh)).toBe("first-access");
        expect(refresh).not.toHaveBeenCalled();
    });

    it("refreshes an expired token and saves the new one", async () => {
        const id = await connect("old", -5);
        const refresh = vi.fn().mockResolvedValue(tokens("new", 30));

        expect(await getAccessToken(db, key, id, refresh)).toBe("new-access");
        expect(await getAccessToken(db, key, id, refresh)).toBe("new-access");
        expect(refresh).toHaveBeenCalledTimes(1);
        expect(refresh).toHaveBeenCalledWith("old-refresh");
    });
});
