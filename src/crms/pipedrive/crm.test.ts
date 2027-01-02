import { afterEach, expect, it, vi } from "vitest";
import { createPipeDriveCrm } from "./crm.js";
import { createPipeDriveOAuth } from "./oauth.js";

const crm = createPipeDriveCrm(
    createPipeDriveOAuth({ clientId: "id", clientSecret: "secret", redirectUri: "x" }),
);

const maya = {
    id: 101,
    first_name: "Maya",
    last_name: "Haddad",
    update_time: "2027-01-01T10:00:00Z",
};

afterEach(() => {
    vi.unstubAllGlobals();
});

it("reads one page from the company's own address", async () => {
    const fakeFetch = vi.fn().mockResolvedValue(
        Response.json({ data: [maya], additional_data: { next_cursor: "page-3" } }),
    );
    vi.stubGlobal("fetch", fakeFetch);

    const page = await crm.getPage("token", "https://sara.pipedrive.com", "page-2");

    const url: URL = fakeFetch.mock.calls[0]![0];
    expect(url.origin).toBe("https://sara.pipedrive.com");
    expect(url.searchParams.get("cursor")).toBe("page-2");
    expect(page.contacts[0]?.firstName).toBe("Maya");
    expect(page.next).toBe("page-3");
});

it("says there is no next page at the end", async () => {
    vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
            Response.json({ data: [], additional_data: { next_cursor: null } }),
        ),
    );

    const page = await crm.getPage("token", "https://sara.pipedrive.com", null);

    expect(page).toEqual({ contacts: [], next: null });
});