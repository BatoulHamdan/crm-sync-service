import { createApp } from "./app.js";
import { config } from "./config.js";
import { createConnectionRoutes } from "./connections/routes.js";
import { createHubSpotOAuth } from "./crms/hubspot/oauth.js";
import { createHubSpotRoutes } from "./crms/hubspot/routes.js";
import { createPipeDriveOAuth } from "./crms/pipedrive/oauth.js";
import { createPipeDriveRoutes } from "./crms/pipedrive/routes.js";
import { createPool } from "./db.js";
import { createUserRoutes } from "./users/routes.js";

const pool = createPool(config.databaseUrl);
const hubspotOAuth = createHubSpotOAuth(config.hubspot);
const pipedriveOAuth = createPipeDriveOAuth(config.pipedrive);

const app = createApp(
    pool,
    createUserRoutes(pool),
    createConnectionRoutes(pool),
    createHubSpotRoutes(pool, hubspotOAuth, config.tokenKey),
    createPipeDriveRoutes(pool, pipedriveOAuth, config.tokenKey),
);

app.listen(config.port, () => {
    console.log(`Listening on http://localhost:${config.port}`);
});