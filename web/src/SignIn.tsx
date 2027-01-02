import { type FormEvent, useState } from "react";
import { api } from "./api";

export function SignIn({ onSignedIn }: { onSignedIn: () => Promise<void> }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isNew, setIsNew] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            if (isNew) {
                await api.signUp({ email, password });
            }
            await api.signIn({ email, password });
            await onSignedIn();
        } catch (problem) {
            setError(problem instanceof Error ? problem.message : "Unknown problem");
            setBusy(false);
        }
    }

    return (
        <form className="card" onSubmit={submit}>
            <h2>{isNew ? "Create your account" : "Sign in"}</h2>
            <label>
                Email
                <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                />
            </label>
            <label>
                Password
                <input
                    type="password"
                    autoComplete={isNew ? "new-password" : "current-password"}
                    required
                    minLength={isNew ? 12 : undefined}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                />
            </label>
            {isNew && <small>Use at least 12 characters.</small>}
            {error && <p role="alert">{error}</p>}
            <button disabled={busy}>{isNew ? "Create account" : "Sign in"}</button>
            <button type="button" className="link" onClick={() => setIsNew(!isNew)}>
                {isNew ? "I already have an account" : "Create an account"}
            </button>
        </form>
    );
}