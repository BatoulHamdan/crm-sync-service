import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decrypt, encrypt } from "./encryption.js";

const key = randomBytes(32);

describe("encryption", () => {
    it("gives back the original text", () => {
        const stored = encrypt("secret-token", key);

        expect(stored).not.toContain("secret-token");
        expect(decrypt(stored, key)).toBe("secret-token");
    });

    it("refuses the wrong key", () => {
        const stored = encrypt("secret-token", key);

        expect(() => decrypt(stored, randomBytes(32))).toThrow();
    });
});