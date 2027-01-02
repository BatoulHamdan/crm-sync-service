import { useState } from "react";
import { api, type Connection, type Contact } from "./api";

const CRMS = [
    { name: "hubspot", label: "HubSpot" },
    { name: "pipedrive", label: "Pipedrive" },
];

type Props = {
    connections: Connection[];
    contacts: Contact[];
    onChange: () => Promise<void>;
};

export function Dashboard({ connections, contacts, onChange }: Props) {
    const [syncing, setSyncing] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    async function sync(crm: { name: string; label: string }) {
        setSyncing(crm.name);
        setMessage("");
        setError("");
        try {
            const { saved } = await api.sync(crm.name);
            setMessage(`${crm.label}: ${saved} contacts synced.`);
        } catch (problem) {
            setError(problem instanceof Error ? problem.message : "Unknown problem");
        }
        await onChange();
        setSyncing(null);
    }

    async function signOut() {
        await api.signOut();
        await onChange();
    }

    return (
        <>
            <section className="card">
                <h2>Your CRMs</h2>
                <ul>
                    {CRMS.map((crm) => {
                        const connected = connections.some((item) => item.crm === crm.name);
                        return (
                            <li key={crm.name}>
                                <span>{crm.label}</span>
                                {connected ? (
                                    <button
                                        disabled={syncing !== null}
                                        onClick={() => void sync(crm)}
                                    >
                                        {syncing === crm.name ? "Syncing..." : "Sync contacts"}
                                    </button>
                                ) : (
                                    <a className="button" href={`/connect/${crm.name}`}>
                                        Connect
                                    </a>
                                )}
                            </li>
                        );
                    })}
                </ul>
                {message && <p role="status">{message}</p>}
                {error && <p role="alert">{error}</p>}
            </section>

            <section className="card">
                <h2>Contacts</h2>
                {contacts.length === 0 ? (
                    <p>No contacts yet. Connect a CRM, then sync it.</p>
                ) : (
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>CRM</th>
                            </tr>
                        </thead>
                        <tbody>
                            {contacts.map((contact) => (
                                <tr key={contact.id}>
                                    <td>
                                        {[contact.firstName, contact.lastName]
                                            .filter(Boolean)
                                            .join(" ") || "No name"}
                                    </td>
                                    <td>{contact.email}</td>
                                    <td>{contact.phone}</td>
                                    <td>{contact.crm}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>

            <button className="link" onClick={() => void signOut()}>
                Sign out
            </button>
        </>
    );
}