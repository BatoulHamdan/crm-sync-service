import { describe, expect, it } from "vitest";
import { mapPipeDriveContact } from "./mapContact.js";

describe("mapPipeDriveContact", () => {
    it("it turns PipeDrive names into our names", () => {
        const contact = mapPipeDriveContact({
            id: 101,
            first_name: "Maya",
            last_name: "Haddad",
            emails: [{ value: " Maya@Example.com ", primary: true }],
            phones: [{ value: "+961 1 000 000", primary: true }],
            update_time: "2026-12-30T10:00:00.000Z",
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
        const contact = mapPipeDriveContact({
            id: 102,
            first_name: "",
            last_name: null,
            emails: [],
            update_time: "2026-12-30T10:00:00.000Z",
        });

        expect(contact.firstName).toBeNull();
        expect(contact.lastName).toBeNull();
        expect(contact.email).toBeNull();
        expect(contact.phone).toBeNull();
    });

    it("cleans the email", () => {
        const contact = mapPipeDriveContact({
            id: 103,
            first_name: "",
            last_name: "",
            emails: [{ value: " SARA@Test.com ", primary: false }],
            update_time: "2026-12-30T10:00:00.000Z",
        });

        expect(contact.email).toBe("sara@test.com");
    });

    it("chooses the primary email and phone", () => {
        const contact = mapPipeDriveContact({
            id: 104,
            first_name: "John",
            last_name: "Doe",
            emails: [{ value: "johndoe@test.com", primary: false }, { value: "john@test.com", primary: true }],
            phones: [{ value: "+961 1 000 000", primary: false }, { value: "+961 1 999 999", primary: true }],
            update_time: "2026-12-30T10:00:00.000Z",
        });
        expect(contact.email).toBe("john@test.com");
        expect(contact.phone).toBe("+961 1 999 999");
    })
});