import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const COST = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

function slowHash(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        scrypt(password, salt, 32, COST, (error, hash) => {
            if (error) reject(error);
            else resolve(hash);
        });
    });
}

export async function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const hash = await slowHash(password, salt);

    return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function isPasswordCorrect(password: string, saved: string): Promise<boolean> {
    const [salt = "", hash = ""] = saved.split(":");
    const actual = await slowHash(password, Buffer.from(salt, "hex"));
    return timingSafeEqual(actual, Buffer.from(hash, "hex"));
}