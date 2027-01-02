import type { Db } from "../db.js";
import { createToken } from "./users.js";

export async function createTestUser(db: Db, email: string): Promise<string> {
    const { rows } = await db.query<{ id: string }>(
        `WITH new_account AS (
       INSERT INTO accounts (name) VALUES ($1) RETURNING id
     )
     INSERT INTO users (account_id, email, password_hash)
     SELECT id, $1, 'not used' FROM new_account
     RETURNING id`,
        [email],
    );
    return createToken(db, rows[0]!.id);
}