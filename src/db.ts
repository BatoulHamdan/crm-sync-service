import { Pool, type PoolClient } from "pg";

export type Db = Pool | PoolClient;

export function createPool(connectionString: string) {
    const pool = new Pool({ connectionString, connectionTimeoutMillis: 2000 });

    pool.on("error", (error) => {
        console.error("Database connection lost:", error.message);
    });

    return pool;
}