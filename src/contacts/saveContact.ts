import type { Pool, PoolClient } from "pg";
import type { Contact } from "./contact.js";

export async function saveContact(
    db: Pool | PoolClient,
    connectionId: string,
    contact: Contact,
): Promise<void> {
    await db.query(
        `INSERT INTO contacts
       (connection_id, external_id, first_name, last_name, email, phone, crm_updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (connection_id, external_id) DO UPDATE SET
       first_name = EXCLUDED.first_name,
       last_name = EXCLUDED.last_name,
       email = EXCLUDED.email,
       phone = EXCLUDED.phone,
       crm_updated_at = EXCLUDED.crm_updated_at`,
        [
            connectionId,
            contact.externalId,
            contact.firstName,
            contact.lastName,
            contact.email,
            contact.phone,
            contact.crmUpdatedAt,
        ],
    );
}