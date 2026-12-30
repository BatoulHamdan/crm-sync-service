import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export function encrypt(text: string, key: Buffer): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);

    return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
}

export function decrypt(stored: string, key: Buffer): string {
    const data = Buffer.from(stored, "base64");
    const decipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
    decipher.setAuthTag(data.subarray(12, 28));

    return Buffer.concat([
        decipher.update(data.subarray(28)),
        decipher.final(),
    ]).toString("utf8");
}