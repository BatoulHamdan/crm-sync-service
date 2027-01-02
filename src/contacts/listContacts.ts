import type { Db } from "../db.js";

export async function listContacts(db: Db, accountId: string) {
    const { rows } = await db.query<{
        id: string,
        crm: string,
        firstName: string | null;
        lastName: string | null;
        email: string | null;
        phone: string | null;
    }>(
        `SELECT contacts.id, crm_connections.crm,
       contacts.first_name AS "firstName", contacts.last_name AS "lastName",
       contacts.email, contacts.phone
     FROM contacts
     JOIN crm_connections ON crm_connections.id = contacts.connection_id
     WHERE crm_connections.account_id = $1
     ORDER BY contacts.id
     LIMIT 100`,
        [accountId],
    );
    return rows;
}