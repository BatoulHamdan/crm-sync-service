import { Router } from "express";
import type { Db } from "../db.js";
import { readToken, TOKEN_COOKIE } from "./requireUser.js";
import { signIn, signOut, signUp, TOKEN_LIFETIME_MS } from "./users.js";

function readLogin(body: unknown) {
    const { email, password } = (body ?? {}) as Record<string, unknown>;

    if (typeof email !== "string" || typeof password !== "string") {
        return null;
    }
    return { email: email.trim().toLowerCase(), password };
}

export function createUserRoutes(db: Db) {
    const router = Router();

    router.post("/sign-up", async (req, res) => {
        const login = readLogin(req.body);

        if (!login || !login.email.includes("@") || login?.password.length < 12) {
            res.status(400).json({
                error: "Send an email and a password of at least 12 characters.",
            });
            return;
        }

        const created = await signUp(db, login.email, login.password);

        if (!created) {
            res.status(409).json({ error: "This email already has an account." });
            return;
        }
        res.status(201).json({ message: "Account created. You can sign in." });
    });

    router.post("/sign-in", async (req, res) => {
        const login = readLogin(req.body);
        const token = login && (await signIn(db, login.email, login.password));

        if (!token) {
            res.status(401).json({
                error: "Wrong email or password."
            });
            return;
        }

        res.cookie(TOKEN_COOKIE, token, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            maxAge: TOKEN_LIFETIME_MS
        });
        res.json({ token });
    });

    router.post("/sign-out", async (req, res) => {
        const token = readToken(req);
        if (token) {
            await signOut(db, token);
        }
        res.clearCookie(TOKEN_COOKIE);
        res.json({ message: "Signed out" });
    });

    return router;
}