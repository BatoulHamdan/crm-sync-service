import type { PoolClient } from "pg";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { config } from "../config.js";
import { createPool } from "../db.js";
import type { Contact } from "./contact.js";
import { saveContact } from "./saveContact.js";

const pool = createPool(config.databaseUrl);
let db: PoolClient;

const maya: Contact = {
    externalId: "101",
    firstName: "Maya",
    lastName: "Haddad",
    email: "maya@example.com",
    phone: null,
    crmUpdatedAt: new Date("2026-12-30T10:00:00.000Z"),
};

async function createConnection(crm: string): Promise<string> {
    const result = await db.query<{ id: string }>(
        `WITH account AS (
       INSERT INTO accounts (name) VALUES ('Test account') RETURNING id
     )
     INSERT INTO crm_connections (account_id, crm)
     SELECT id, $1 FROM account
     RETURNING id`,
        [crm],
    );
    return result.rows[0]!.id;
}

beforeEach(async () => {
    db = await pool.connect();
    await db.query("BEGIN");
});

afterEach(async () => {
    await db.query("ROLLBACK");
    db.release();
});

afterAll(async () => {
    await pool.end();
});

describe("saveContact", () => {
    it("updates the contact instead of saving it twice", async () => {
        const connectionId = await createConnection("hubspot");

        await saveContact(db, connectionId, maya);
        await saveContact(db, connectionId, { ...maya, firstName: "Maya Rose" });

        const { rows } = await db.query(
            "SELECT first_name FROM contacts WHERE connection_id = $1",
            [connectionId],
        );
        expect(rows).toEqual([{ first_name: "Maya Rose" }]);
    });

    it("keeps the same external ID separate for two connections", async () => {
        const first = await createConnection("hubspot");
        const second = await createConnection("hubspot");

        await saveContact(db, first, maya);
        await saveContact(db, second, maya);

        const { rows } = await db.query(
            "SELECT id FROM contacts WHERE connection_id IN ($1, $2)",
            [first, second],
        );
        expect(rows).toHaveLength(2);
    });
});

describe("crm_connections", () => {
    it("allows only one connection per CRM for each account", async () => {
        const connectionId = await createConnection("hubspot");

        const duplicate = db.query(
            `INSERT INTO crm_connections (account_id, crm)
       SELECT account_id, crm FROM crm_connections WHERE id = $1`,
            [connectionId],
        );

        await expect(duplicate).rejects.toThrow(/unique/);
    });
});
