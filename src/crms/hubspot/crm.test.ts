import { afterEach, expect, it, vi } from "vitest";
import { createHubSpotCrm } from "./crm.js";
import { createHubSpotOAuth } from "./oauth.js";

const crm = createHubSpotCrm(
    createHubSpotOAuth({ clientId: "id", clientSecret: "secret", redirectUri: "x" }),
);

const maya = {
    id: "101",
    properties: { firstname: "Maya", email: "maya@example.test" },
    updatedAt: "2027-01-01T10:00:00Z",
};

afterEach(() => {
    vi.unstubAllGlobals();
});

it("reads one page and finds where the next one starts", async () => {
    const fakeFetch = vi.fn().mockResolvedValue(
        Response.json({ results: [maya], paging: { next: { after: "page-3" } } }),
    );
    vi.stubGlobal("fetch", fakeFetch);

    const page = await crm.getPage("token", "999", "page-2");

    const url: URL = fakeFetch.mock.calls[0]![0];
    expect(url.searchParams.get("after")).toBe("page-2");
    expect(page.contacts[0]?.firstName).toBe("Maya");
    expect(page.next).toBe("page-3");
});

it("says there is no next page at the end", async () => {
    vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(Response.json({ results: [] })),
    );

    const page = await crm.getPage("token", "999", null);

    expect(page).toEqual({ contacts: [], next: null });
});