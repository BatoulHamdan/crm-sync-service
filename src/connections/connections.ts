import type { Tokens } from "../connections/token.js";
import { decrypt, encrypt } from "./encryption.js";
import { Db } from "../db.js";

export async function listConnections(db: Db, accountId: string) {
    const { rows } = await db.query<{ crm: string; externalAccountId: string }>(
        `SELECT crm, external_account_id AS "externalAccountId"
     FROM crm_connections WHERE account_id = $1 ORDER BY crm`,
        [accountId],
    );
    return rows;
}

export async function findConnection(db: Db, accountId: string, crm: string) {
    const { rows } = await db.query<{ id: string; externalAccountId: string }>(
        `SELECT id, external_account_id AS "externalAccountId"
     FROM crm_connections WHERE account_id = $1 AND crm = $2`,
        [accountId, crm],
    );
    return rows[0];
}

export async function saveConnection(
    db: Db,
    key: Buffer,
    connection: {
        accountId: string;
        crm: string;
        externalAccountId: string;
        tokens: Tokens;
    },
): Promise<string> {
    const { accountId, crm, externalAccountId, tokens } = connection;

    const result = await db.query<{ connection_id: string }>(
        `WITH old_contacts AS (
       DELETE FROM contacts USING crm_connections
       WHERE contacts.connection_id = crm_connections.id
         AND crm_connections.account_id = $1
         AND crm_connections.crm = $2
         AND crm_connections.external_account_id IS DISTINCT FROM $3
     ),
     connection AS (
       INSERT INTO crm_connections (account_id, crm, external_account_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (account_id, crm) DO UPDATE SET
         external_account_id = EXCLUDED.external_account_id
       RETURNING id
     )
     INSERT INTO crm_tokens (connection_id, access_token, refresh_token, expires_at)
     SELECT id, $4, $5, $6 FROM connection
     ON CONFLICT (connection_id) DO UPDATE SET
       access_token = EXCLUDED.access_token,
       refresh_token = EXCLUDED.refresh_token,
       expires_at = EXCLUDED.expires_at
     RETURNING connection_id`,
        [
            accountId,
            crm,
            externalAccountId,
            encrypt(tokens.accessToken, key),
            encrypt(tokens.refreshToken, key),
            tokens.expiresAt,
        ],
    );
    return result.rows[0]!.connection_id;
}

const REFRESH_EARLY_MS = 2 * 60 * 1000;

export async function getAccessToken(
    db: Db,
    key: Buffer,
    connectionId: string,
    refresh: (refreshToken: string) => Promise<Tokens>,
): Promise<string> {
    const { rows } = await db.query<{
        access_token: string;
        refresh_token: string;
        expires_at: Date;
    }>(
        `SELECT access_token, refresh_token, expires_at
     FROM crm_tokens WHERE connection_id = $1`,
        [connectionId],
    );
    const stored = rows[0];
    if (!stored) {
        throw new Error("This CRM is not connected.");
    }

    if (stored.expires_at.getTime() - Date.now() > REFRESH_EARLY_MS) {
        return decrypt(stored.access_token, key);
    }

    const tokens = await refresh(decrypt(stored.refresh_token, key));
    await db.query(
        `UPDATE crm_tokens
     SET access_token = $2, refresh_token = $3, expires_at = $4
     WHERE connection_id = $1`,
        [
            connectionId,
            encrypt(tokens.accessToken, key),
            encrypt(tokens.refreshToken, key),
            tokens.expiresAt,
        ],
    );
    return tokens.accessToken;
}