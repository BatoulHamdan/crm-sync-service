import { createApp } from "./app.js";
import { config } from "./config.js";
import { createConnectionRoutes } from "./connections/routes.js";
import { createHubSpotOAuth } from "./crms/hubspot/oauth.js";
import { createHubSpotRoutes } from "./crms/hubspot/routes.js";
import { createPipeDriveOAuth } from "./crms/pipedrive/oauth.js";
import { createPipeDriveRoutes } from "./crms/pipedrive/routes.js";
import { createPool } from "./db.js";
import { createUserRoutes } from "./users/routes.js";
import { createContactRoutes } from "./contacts/routes.js";
import { createHubSpotCrm } from "./crms/hubspot/crm.js";
import { createPipeDriveCrm } from "./crms/pipedrive/crm.js";

const pool = createPool(config.databaseUrl);
const hubspotOAuth = createHubSpotOAuth(config.hubspot);
const pipedriveOAuth = createPipeDriveOAuth(config.pipedrive);

const app = createApp(
    pool,
    createUserRoutes(pool),
    createConnectionRoutes(pool),
    createContactRoutes(pool, config.tokenKey, [createHubSpotCrm(hubspotOAuth), createPipeDriveCrm(pipedriveOAuth)]),
    createHubSpotRoutes(pool, hubspotOAuth, config.tokenKey, config.appUrl),
    createPipeDriveRoutes(pool, pipedriveOAuth, config.tokenKey, config.appUrl),
);

app.listen(config.port, () => {
    console.log(`Listening on http://localhost:${config.port}`);
});