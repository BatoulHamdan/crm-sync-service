import { setTimeout as sleep } from "node:timers/promises";

const TRY_AGAIN = [429, 502, 503, 504];
const WAITS_MS = [2_000, 4_000, 8_000];

export async function getJson<T>(
    url: URL,
    accessToken: string,
    wait: (ms: number) => Promise<unknown> = sleep,
): Promise<T> {
    for (let attempt = 0; ; attempt++) {
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${accessToken}` },
            signal: AbortSignal.timeout(30_000),
        });
        if (response.ok) {
            return (await response.json()) as T;
        }

        const waitMs = WAITS_MS[attempt];
        if (!TRY_AGAIN.includes(response.status) || waitMs === undefined) {
            throw new Error(`${url.hostname} replied with ${response.status}`);
        }
        await wait(waitMs);
    }
}