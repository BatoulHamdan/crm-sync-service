-- Up Migration
ALTER TABLE crm_connections ADD COLUMN external_account_id text;

CREATE TABLE crm_tokens (
  connection_id bigint PRIMARY KEY REFERENCES crm_connections (id) ON DELETE CASCADE,
  access_token text NOT NULL,
  refresh_token text NOT NULL,
  expires_at timestamptz NOT NULL
);

-- Down Migration
DROP TABLE crm_tokens;
ALTER TABLE crm_connections DROP COLUMN external_account_id;