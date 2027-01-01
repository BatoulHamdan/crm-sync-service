import { expect, it } from "vitest";
import { createPipeDriveOAuth } from "./oauth.js";

const oauth = createPipeDriveOAuth({
    clientId: "my-id",
    clientSecret: "my-secret",
    redirectUri: "http://localhost:3000/oauth-callback/pipedrive",
});

it("puts the state in the link, but never the secret", () => {
    const link = oauth.authorizeUrl("abc");

    const url = new URL(link);

    expect(url.searchParams.get("state")).toBe("abc");
    expect(link).not.toContain("my-secret");
});