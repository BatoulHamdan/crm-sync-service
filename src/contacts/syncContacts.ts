import { getAccessToken } from "../connections/connections.js";
import type { Crm } from "../crms/crm.js";
import type { Db } from "../db.js";
import { saveContact } from "./saveContact.js";

export async function syncContacts(
    db: Db,
    key: Buffer,
    connection: { id: string; externalAccountId: string },
    crm: Crm,
): Promise<number> {
    let saved = 0;
    let cursor: string | null = null;

    do {
        const accessToken = await getAccessToken(db, key, connection.id, crm.refresh);
        const page = await crm.getPage(
            accessToken,
            connection.externalAccountId,
            cursor,
        );

        for (const contact of page.contacts) {
            await saveContact(db, connection.id, contact);
            saved++;
        }
        cursor = page.next;
    } while (cursor);

    return saved;
}