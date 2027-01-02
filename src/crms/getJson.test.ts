import { afterEach, describe, expect, it, vi } from "vitest";
import { getJson } from "./getJson.js";

const url = new URL("https://crm.example.test/contacts");

function fakeReplies(...statuses: number[]) {
    const fakeFetch = vi.fn();
    for (const status of statuses) {
        fakeFetch.mockResolvedValueOnce(Response.json({ ok: true }, { status }));
    }
    vi.stubGlobal("fetch", fakeFetch);
    return fakeFetch;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("getJson", () => {
    it("waits and tries again when the CRM is busy", async () => {
        const fakeFetch = fakeReplies(429, 503, 200);
        const wait = vi.fn();

        expect(await getJson(url, "token", wait)).toEqual({ ok: true });
        expect(fakeFetch).toHaveBeenCalledTimes(3);
        expect(wait.mock.calls).toEqual([[2_000], [4_000]]);
    });

    it("gives up after four tries", async () => {
        const fakeFetch = fakeReplies(429, 429, 429, 429);

        await expect(getJson(url, "token", vi.fn())).rejects.toThrow("429");
        expect(fakeFetch).toHaveBeenCalledTimes(4);
    });

    it("does not try again when the token is refused", async () => {
        const fakeFetch = fakeReplies(401);

        await expect(getJson(url, "token", vi.fn())).rejects.toThrow("401");
        expect(fakeFetch).toHaveBeenCalledTimes(1);
    });
});