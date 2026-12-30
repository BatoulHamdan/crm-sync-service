import { describe, expect, it } from "vitest";
import { mapHubSpotContact } from "./mapContact.js";

describe("mapHubSpotContact", () => {
    it("it turns HubSpot names into our names", () => {
        const contact = mapHubSpotContact({
            id: "101",
            properties: {
                firstname: "Maya",
                lastname: "Haddad",
                email: " Maya@Example.com ",
                phone: "+961 1 000 000",
            },
            updatedAt: "2026-12-30T10:00:00.000Z",
        });

        expect(contact).toEqual({
            externalId: "101",
            firstName: "Maya",
            lastName: "Haddad",
            email: "maya@example.com",
            phone: "+961 1 000 000",
            crmUpdatedAt: new Date("2026-12-30T10:00:00.000Z"),
        });
    });

    it("uses null when a value is empty or missing", () => {
        const contact = mapHubSpotContact({
            id: "102",
            properties: { firstname: "", email: null },
            updatedAt: "2026-12-30T10:00:00.000Z",
        });

        expect(contact.firstName).toBeNull();
        expect(contact.lastName).toBeNull();
        expect(contact.email).toBeNull();
        expect(contact.phone).toBeNull();
    });

    it("cleans the email", () => {
        const contact = mapHubSpotContact({
            id: "103",
            properties: { email: " SARA@Test.com " },
            updatedAt: "2026-12-30T10:00:00.000Z",
        });

        expect(contact.email).toBe("sara@test.com");
    });
});