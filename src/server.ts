import { createApp } from "./app.js";
import { config } from "./config.js";
import { createPool } from "./db.js";

const pool = createPool(config.databaseUrl);

createApp(pool).listen(config.port, () => {
    console.log(`Listening on http://localhost:${config.port}`);
});