import { expect, it } from "vitest";
import { hashPassword, isPasswordCorrect } from "./password.js";

it("accepts the right password and refuses a wrong one", async () => {
    const saved = await hashPassword("correct horse battery");

    expect(await isPasswordCorrect("correct horse battery", saved)).toBe(true);

    expect(await isPasswordCorrect("wrong password", saved)).toBe(false);
});

it("gives two users with the same password different hashes", async () => {
    const sara = await hashPassword("correct horse battery");
    const john = await hashPassword("correct horse battery");

    expect(sara).not.toBe(john);

    expect(sara).not.toContain("correct horse battery");
});