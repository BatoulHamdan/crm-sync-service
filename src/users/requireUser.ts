import type { Request, RequestHandler } from "express";
import type { Db } from "../db.js";
import { findAccountId } from "./users.js";

export const TOKEN_COOKIE = "app_token";

export function readToken(req: Request): string | undefined {
    const header = req.headers.authorization;
    if (header?.startsWith("Bearer ")) {
        return header.slice("Bearer ".length);
    }
    return req.cookies[TOKEN_COOKIE];
}

export function requireUser(db: Db): RequestHandler {
    return async (req, res, next) => {
        const token = readToken(req);
        const accountId = token ? await findAccountId(db, token) : null;

        if (!accountId) {
            res.status(401).json({
                error: "Please sign in first."
            });
            return;
        }

        res.locals.accountId = accountId;
        next();
    };
}