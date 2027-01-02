import { createHash, randomBytes } from "node:crypto";
import type { Db } from "../db.js";
import { hashPassword, isPasswordCorrect } from "./password.js";

export const TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

export async function signUp(db: Db, email: string, password: string): Promise<boolean> {
    const result = await db.query(
        `WITH new_account AS (
       INSERT INTO accounts (name)
       SELECT $1 WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = $1)
       RETURNING id
     )
     INSERT INTO users (account_id, email, password_hash)
     SELECT id, $1, $2 FROM new_account`,
        [email, await hashPassword(password)],
    );
    return result.rowCount === 1;
}

export async function signIn(db: Db, email: string, password: string): Promise<string | null> {
    const { rows } = await db.query<{ id: string, password_hash: string }>(
        "SELECT id, password_hash FROM users WHERE email = $1",
        [email],
    );
    const user = rows[0];
    if (!user || !(await isPasswordCorrect(password, user.password_hash))) {
        return null;
    }

    return createToken(db, user.id)
}

export async function createToken(db: Db, userId: string): Promise<string> {
    const token = randomBytes(32).toString("hex");
    await db.query(
        "INSERT INTO app_tokens (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
        [hashToken(token), userId, new Date(Date.now() + TOKEN_LIFETIME_MS)],
    );
    return token;
}

export async function findAccountId(
    db: Db,
    token: string,
): Promise<string | null> {
    const { rows } = await db.query<{ account_id: string }>(
        `SELECT users.account_id
     FROM app_tokens JOIN users ON users.id = app_tokens.user_id
     WHERE app_tokens.token_hash = $1 AND app_tokens.expires_at > now()`,
        [hashToken(token)],
    );
    return rows[0]?.account_id ?? null;
}

export async function signOut(db: Db, token: string): Promise<void> {
    await db.query("DELETE FROM app_tokens WHERE token_hash = $1", [
        hashToken(token),
    ]);
}