import type { Contact } from "../../contacts/contact.js";

export type HubSpotContact = {
    id: string;
    properties: Record<string, string | null>;
    updatedAt: string;
};

export function mapHubSpotContact(source: HubSpotContact): Contact {
    const { firstname, lastname, email, phone } = source.properties;

    return {
        externalId: source.id,
        firstName: firstname || null,
        lastName: lastname || null,
        email: email?.trim().toLowerCase() || null,
        phone: phone || null,
        crmUpdatedAt: new Date(source.updatedAt),
    };
}