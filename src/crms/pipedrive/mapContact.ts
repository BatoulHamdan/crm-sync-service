import type { Contact } from "../../contacts/contact.js";

type PipedriveValue = {
    value: string;
    primary: boolean;
};

export type PipeDriveContact = {
    id: number;
    first_name: string | null;
    last_name: string | null;
    emails?: PipedriveValue[];
    phones?: PipedriveValue[];
    update_time: string;
};

// if no primary value it takes first one
function primaryValue(items: PipedriveValue[] = []): string | null {
    const chosen = items.find((item) => item.primary) ?? items[0];
    return chosen?.value.trim() || null;
}

export function mapPipeDriveContact(source: PipeDriveContact): Contact {

    return {
        externalId: String(source.id),
        firstName: source.first_name || null,
        lastName: source.last_name || null,
        email: primaryValue(source.emails)?.toLowerCase() ?? null,
        phone: primaryValue(source.phones),
        crmUpdatedAt: new Date(source.update_time),
    };
}