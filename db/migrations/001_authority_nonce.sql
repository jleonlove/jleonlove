-- Apply through a reviewed migration process; never reset this ledger on restart.
CREATE TABLE atlas_authority_nonce (
 issuer_id text NOT NULL CHECK (length(issuer_id) > 0),
 nonce text NOT NULL CHECK (length(nonce) > 0),
 authorization_digest text NOT NULL CHECK (authorization_digest ~ '^[a-f0-9]{64}$'),
 expires_at_ms bigint NOT NULL CHECK (expires_at_ms > 0),
 reserved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY (issuer_id, nonce)
);
-- Runtime database role should have INSERT only, no UPDATE, DELETE or TRUNCATE.
-- No automatic pruning: retention and disaster recovery require separate qualification.
