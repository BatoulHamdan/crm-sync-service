import { useEffect, useState } from "react";
import { ApiError, api, type Connection, type Contact } from "./api";
import { Dashboard } from "./Dashboard";
import { SignIn } from "./SignIn";

type Data = { connections: Connection[]; contacts: Contact[] };

export function App() {
    const [data, setData] = useState<Data | null>(null);
    const [status, setStatus] = useState<"loading" | "signed-out" | "ready">(
        "loading",
    );
    const [error, setError] = useState("");

    async function load() {
        try {
            const [connections, contacts] = await Promise.all([
                api.connections(),
                api.contacts(),
            ]);
            setData({ connections, contacts });
            setStatus("ready");
            setError("");
        } catch (problem) {
            if (problem instanceof ApiError && problem.status === 401) {
                setData(null);
                setStatus("signed-out");
            } else {
                setError(problem instanceof Error ? problem.message : "Unknown problem");
            }
        }
    }

    useEffect(() => {
        void load();
    }, []);

    return (
        <main>
            <h1>CRM Sync</h1>
            {error && <p role="alert">{error}</p>}
            {status === "loading" && !error && <p>Loading...</p>}
            {status === "signed-out" && <SignIn onSignedIn={load} />}
            {status === "ready" && data && <Dashboard {...data} onChange={load} />}
        </main>
    );
}