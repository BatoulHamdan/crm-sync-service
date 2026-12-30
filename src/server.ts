import { createApp } from "./app.js";
import { config } from "./config.js";
import { createHubSpotOAuth } from "./crms/hubspot/oauth.js";
import { createHubSpotRoutes } from "./crms/hubspot/routes.js";
import { createPool } from "./db.js";

const pool = createPool(config.databaseUrl);
const hubspotOAuth = createHubSpotOAuth(config.hubspot);

const app = createApp(
    pool,
    createHubSpotRoutes(pool, hubspotOAuth, config.tokenKey),
);


app.listen(config.port, () => {
    console.log(`Listening on http://localhost:${config.port}`);
});