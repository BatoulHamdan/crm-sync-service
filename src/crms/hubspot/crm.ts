import type { Crm } from "../crm.js";
import { getJson } from "../getJson.js";
import { type HubSpotContact, mapHubSpotContact } from "./mapContact.js";
import type { HubSpotOAuth } from "./oauth.js";

type HubSpotPage = {
    results: HubSpotContact[];
    paging?: { next?: { after: string } };
};

export function createHubSpotCrm(oauth: HubSpotOAuth): Crm {
    return {
        name: "hubspot",
        refresh: oauth.refresh,

        async getPage(accessToken, _externalAccountId, cursor) {
            const url = new URL("https://api.hubapi.com/crm/objects/2026-09/contacts");
            url.searchParams.set("limit", "100");
            url.searchParams.set("properties", "firstname,lastname,email,phone");
            if (cursor) {
                url.searchParams.set("after", cursor);
            }

            const page = await getJson<HubSpotPage>(url, accessToken);
            return {
                contacts: page.results.map(mapHubSpotContact),
                next: page.paging?.next?.after ?? null,
            };
        },
    };
}