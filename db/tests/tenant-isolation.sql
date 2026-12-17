\set ON_ERROR_STOP on
BEGIN;
INSERT INTO atlas.workspaces VALUES ('o1','w1'),('o1','w2'),('o2','w1');
INSERT INTO atlas.workspace_members VALUES ('o1','w1','user1'),('o1','w2','user2'),('o2','w1','user3'),('o1','w1','verifier1');
INSERT INTO atlas.trade_documents(organization_id,workspace_id,document_id,content_sha256,storage_ref,submitted_by)
VALUES ('o1','w1','doc1',repeat('a',64),'test://1','user1'),
 ('o1','w2','doc1',repeat('b',64),'test://2','user2'),
 ('o2','w1','doc1',repeat('c',64),'test://3','user3');
INSERT INTO atlas.trade_deals(organization_id,workspace_id,deal_id,commodity_code,created_by)
VALUES ('o1','w1','d1','GOLD','user1'),('o2','w1','d1','WHEAT','user3');
SET LOCAL ROLE atlas_app;
DO $$ BEGIN
 IF EXISTS(SELECT FROM atlas.trade_documents) THEN RAISE EXCEPTION 'unset context exposed data';END IF;
END $$;
SELECT set_config('atlas.organization_id','o1',true),set_config('atlas.workspace_id','w1',true),set_config('atlas.subject_id','user1',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM atlas.trade_documents)<>1 THEN RAISE EXCEPTION 'tenant scope leak'; END IF;
 IF NOT EXISTS(SELECT FROM atlas.trade_deals WHERE commodity_code='GOLD') THEN RAISE EXCEPTION 'valid scope missing'; END IF;
 BEGIN
  INSERT INTO atlas.trade_documents(organization_id,workspace_id,document_id,content_sha256,storage_ref,submitted_by)
   VALUES ('o2','w1','forged',repeat('d',64),'test://4','user1');
  RAISE EXCEPTION 'cross-tenant insert accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  INSERT INTO atlas.trade_documents(organization_id,workspace_id,document_id,content_sha256,storage_ref,submitted_by)
   VALUES ('o1','w1','forged',repeat('d',64),'test://4','other');
  RAISE EXCEPTION 'forged actor insert accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  INSERT INTO atlas.evidence_attestations VALUES ('o1','w1','forged','d1','doc1','issuer','user1',now(),now()+interval '1 hour',repeat('d',64));
  RAISE EXCEPTION 'application forged independent verification';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $$;
SELECT set_config('atlas.workspace_id','w2',true);
DO $$ BEGIN
 IF EXISTS(SELECT FROM atlas.trade_documents) THEN RAISE EXCEPTION 'unauthorized workspace exposed data';END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE atlas_verifier;
SELECT set_config('atlas.organization_id','o1',true),set_config('atlas.workspace_id','w1',true),set_config('atlas.subject_id','verifier1',true);
INSERT INTO atlas.evidence_attestations VALUES ('o1','w1','att1','d1','doc1','fixture-issuer','verifier1',now(),now()+interval '1 hour',repeat('d',64));
RESET ROLE;
SET LOCAL ROLE atlas_app;
SELECT set_config('atlas.subject_id','user1',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM atlas.evidence_attestations)<>1 THEN RAISE EXCEPTION 'attestation visibility failed'; END IF;
 BEGIN
  UPDATE atlas.evidence_attestations SET issuer_reference='changed';
  RAISE EXCEPTION 'attestation mutation permitted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $$;
ROLLBACK;
