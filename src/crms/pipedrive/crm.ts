import type { Crm } from "../crm.js";
import { getJson } from "../getJson.js";
import { type PipeDriveContact, mapPipeDriveContact } from "./mapContact.js";
import type { PipeDriveOAuth } from "./oauth.js";

type PipeDrivePage = {
    data: PipeDriveContact[];
    additional_data?: { next_cursor?: string | null };
};

export function createPipeDriveCrm(oauth: PipeDriveOAuth): Crm {
    return {
        name: "pipedrive",
        refresh: oauth.refresh,

        async getPage(accessToken, _externalAccountId, cursor) {
            const url = new URL("/api/v2/persons", _externalAccountId);
            url.searchParams.set("limit", "100");
            if (cursor) {
                url.searchParams.set("cursor", cursor);
            }

            const page = await getJson<PipeDrivePage>(url, accessToken);
            return {
                contacts: page.data.map(mapPipeDriveContact),
                next: page.additional_data?.next_cursor ?? null,
            };
        },
    };
}