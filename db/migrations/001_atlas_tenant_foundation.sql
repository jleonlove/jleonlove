-- Atlas trusted-intelligence foundation, PostgreSQL 16.
-- Run as a privileged migration principal on a new dedicated Atlas database.
-- Group roles are NOLOGIN; operations must provision separate least-privilege
-- workload logins and grant only their respective role.
BEGIN;
CREATE ROLE atlas_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE atlas_verifier NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE SCHEMA atlas;
REVOKE ALL ON SCHEMA atlas FROM PUBLIC;
GRANT USAGE ON SCHEMA atlas TO atlas_app, atlas_verifier;

CREATE TABLE atlas.workspaces (
    organization_id text NOT NULL CHECK (length(organization_id)>0),
    workspace_id text NOT NULL CHECK (length(workspace_id)>0),
    PRIMARY KEY(organization_id, workspace_id)
);
CREATE TABLE atlas.workspace_members (
    organization_id text NOT NULL,
    workspace_id text NOT NULL,
    subject_id text NOT NULL CHECK(length(subject_id)>0),
    PRIMARY KEY (organization_id, workspace_id, subject_id),
    FOREIGN KEY (organization_id, workspace_id) REFERENCES atlas.workspaces
);
-- The server must establish these LOCAL settings using a verified IdP subject
-- and validated request scope, on the SAME transaction/connection as queries.
-- DB credentials are never issued to browsers, users, agents or models.
CREATE FUNCTION atlas.active_member(org text, ws text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,atlas
AS $$
 SELECT COALESCE(org = NULLIF(current_setting('atlas.organization_id',true),'')
  AND ws = NULLIF(current_setting('atlas.workspace_id',true),'')
  AND EXISTS (SELECT 1 FROM atlas.workspace_members m
    WHERE m.organization_id=org AND m.workspace_id=ws
       AND m.subject_id=NULLIF(current_setting('atlas.subject_id',true),'')), false);
$$;
REVOKE ALL ON FUNCTION atlas.active_member(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION atlas.active_member(text,text) TO atlas_app,atlas_verifier;

CREATE TABLE atlas.trade_documents (
  organization_id text NOT NULL,
  workspace_id text NOT NULL,
  document_id text NOT NULL CHECK(length(document_id)>0),
  content_sha256 text NOT NULL CHECK(content_sha256 ~ '^[0-9a-f]{64}$'),
  storage_ref text NOT NULL CHECK(length(storage_ref)>0),
  submitted_by text NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(organization_id,workspace_id,document_id),
  FOREIGN KEY(organization_id,workspace_id) REFERENCES atlas.workspaces
);
CREATE TABLE atlas.trade_deals (
  organization_id text NOT NULL,
  workspace_id text NOT NULL,
  deal_id text NOT NULL CHECK(length(deal_id)>0),
  commodity_code text NOT NULL CHECK(length(commodity_code)>0),
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(organization_id,workspace_id,deal_id),
  FOREIGN KEY(organization_id,workspace_id) REFERENCES atlas.workspaces
);
-- This table represents verifier attestations, NOT raw input fields or payment
-- authority. A separate verifier service must establish provenance externally.
CREATE TABLE atlas.evidence_attestations (
  organization_id text NOT NULL,
  workspace_id text NOT NULL,
  attestation_id text NOT NULL,
  deal_id text NOT NULL,
  document_id text NOT NULL,
  issuer_reference text NOT NULL CHECK(length(issuer_reference)>0),
  verifier_subject text NOT NULL,
  observed_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL CHECK(expires_at>observed_at),
  attestation_sha256 text NOT NULL CHECK(attestation_sha256 ~ '^[0-9a-f]{64}$'),
  PRIMARY KEY(organization_id,workspace_id,attestation_id),
  FOREIGN KEY(organization_id,workspace_id,deal_id) REFERENCES atlas.trade_deals,
  FOREIGN KEY(organization_id,workspace_id,document_id) REFERENCES atlas.trade_documents
);

ALTER TABLE atlas.trade_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE atlas.trade_documents FORCE ROW LEVEL SECURITY;
ALTER TABLE atlas.trade_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE atlas.trade_deals FORCE ROW LEVEL SECURITY;
ALTER TABLE atlas.evidence_attestations ENABLE ROW LEVEL SECURITY;
ALTER TABLE atlas.evidence_attestations FORCE ROW LEVEL SECURITY;

CREATE POLICY documents_read ON atlas.trade_documents FOR SELECT TO atlas_app,atlas_verifier
 USING(atlas.active_member(organization_id,workspace_id));
CREATE POLICY documents_create ON atlas.trade_documents FOR INSERT TO atlas_app
 WITH CHECK(atlas.active_member(organization_id,workspace_id)
  AND submitted_by=NULLIF(current_setting('atlas.subject_id',true),''));
CREATE POLICY deals_read ON atlas.trade_deals FOR SELECT TO atlas_app,atlas_verifier
 USING(atlas.active_member(organization_id,workspace_id));
CREATE POLICY deals_create ON atlas.trade_deals FOR INSERT TO atlas_app
 WITH CHECK(atlas.active_member(organization_id,workspace_id)
  AND created_by=NULLIF(current_setting('atlas.subject_id',true),''));
CREATE POLICY attestations_read ON atlas.evidence_attestations FOR SELECT TO atlas_app,atlas_verifier
 USING(atlas.active_member(organization_id,workspace_id));
CREATE POLICY attestations_create ON atlas.evidence_attestations FOR INSERT TO atlas_verifier
 WITH CHECK(atlas.active_member(organization_id,workspace_id)
  AND verifier_subject=NULLIF(current_setting('atlas.subject_id',true),'')
  AND observed_at<=statement_timestamp() AND expires_at>statement_timestamp());

GRANT SELECT,INSERT ON atlas.trade_documents,atlas.trade_deals TO atlas_app;
GRANT SELECT ON atlas.trade_documents,atlas.trade_deals TO atlas_verifier;
GRANT SELECT ON atlas.evidence_attestations TO atlas_app,atlas_verifier;
GRANT INSERT ON atlas.evidence_attestations TO atlas_verifier;
-- Neither runtime role receives UPDATE/DELETE/TRUNCATE or membership management.
COMMIT;
