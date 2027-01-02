export type Connection = { crm: string; externalAccountId: string };

export type Contact = {
    id: string;
    crm: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    phone: string | null;
};

export class ApiError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
    }
}

async function send<T>(method: string, path: string, body?: unknown) {
    const response = await fetch(path, {
        method,
        headers: body ? { "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
        throw new ApiError(
            data?.error ?? "The server did not answer. Is it running?",
            response.status,
        );
    }
    return data as T;
}

export type Login = { email: string; password: string };

export const api = {
    signUp: (login: Login) => send("POST", "/sign-up", login),
    signIn: (login: Login) => send("POST", "/sign-in", login),
    signOut: () => send("POST", "/sign-out"),
    connections: () => send<Connection[]>("GET", "/connections"),
    contacts: () => send<Contact[]>("GET", "/contacts"),
    sync: (crm: string) =>
        send<{ saved: number }>("POST", `/connections/${crm}/sync`),
};