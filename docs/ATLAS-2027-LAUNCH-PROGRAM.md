# Atlas 2027 — year-end engineering candidate

Date: 17 December 2026. Base: main at 6656b630b155cc17d0c99fea7cb5b7f22c588f04.
This is a review branch, not a production release. Do not merge as an automatic public launch.
The existing RC-000146 release identifier and external gate evidence are intentionally unchanged; a new
release ID and fresh attestations are required at promotion. No vendor account, customer data,
production credentials, regulated payment connection, or external settlement was used.

## What changed

- **Governed web pilot**: explicit development-only flag and localhost binding check, direct context
  guard, no identity cookie impersonation, workspace-bound release/tool lookup, role-aware document
  retrieval; production protected pages and APIs return locked/redirect responses. The application is
  still a JSON-based prototype. Run only on a loopback-bound local development server with synthetic data:
  `ATLAS_LOCAL_DEMO=1 npm run dev -- --hostname 127.0.0.1`.
- **Truthful execution state**: tool calls are simulations, privileged roles cannot imply
  exact-effect approvals, and caller-provided scores cannot qualify a release. Go execution ingress
  returns unavailable until its executor is wired. Do not interpret a recorded decision as execution.
- **Trade ontology / dossier preflight**: versioned, read-only normalization and assessment at
  POST /api/deals/{id}/preflight. Local schema covers gold, wheat, meat, sulfur, frac sand, copper, iron
  ore and soybeans. It requires explicit document associations and validates mass dimensions,
  counterparties, invoice currency and integer minor-unit amounts. Different source document IDs
  with identical stored content are flagged. Required-document lists are illustrative workflow checks,
  NOT country-specific legal requirements. Results are user-declared and advisory, never authority
  or external verification. No automatic trade, payment, certification or legal commitment.
- **Authorization**: reject invalid date/time, unexpected authority expansion, missing identifiers,
  invalid risk values; reject alias clashes in Go ontology; deny duplicate readiness records; reserve
  model estimates across fallback attempts and detect invalid reported costs. Actual expense caps
  require provider-enforced quotas and metering, not just estimates. Credential broker still issues
  a simulated handle, not a federated credential.
- **Database foundation**: fresh PostgreSQL migration with FORCE RLS on scoped core tables,
  composite relationship keys, explicit workspace membership and distinct verifier role.
  Test checks cross-tenant/workspace reads, unauthorized writes and attestation tampering. This is
  NOT connected to the current app. Trusted server must validate a signed IdP session, map the subject
  to membership, and SET LOCAL all three transaction scope variables using parameterized queries.
  Never issue direct SQL credentials to users or agents. GUC settings alone are not authentication.
  No real evidence signatures are verified by the schema itself.
- **Qualification**: expanded synchronous offline tests to both lib and tests; Go race test and a
  disposable PostgreSQL migration/RLS test added to PR CI. The local environment only supplied
  Node 24.24.0/npm 11.21.3 and not the pinned Node 22.16.0/npm 10.9.2; npm dependencies
  were unavailable offline; Go and PostgreSQL compilers/tools were not available. Offline runner
  is not full Vitest or production qualification.

## Dossier request shape (local test only)
```json
{
  "documents": [
    {
      "kind": "CONTRACT", "documentId": "doc_contract",
      "commodity": "gold", "buyerId": "buyer-1", "sellerId": "seller-1",
      "quantity": {"value": "200", "unit": "kg"},
      "amountMinor": "50000000", "currency": "USD"
    }
  ]
}
```
Create other records for COMMERCIAL_INVOICE, BILL_OF_LADING and ASSAY using distinct document IDs
already stored in the same workspace. Declaration matching is not extraction from the text. Partial
shipments, trade tolerances, conditional payment terms, assay results, quantity conversions outside
mass, endorsements and complex title transfers need specialized extensions. Unknown records route
to review rather than guessing. No world-wide commodity or jurisdiction coverage is claimed.

## Competitive intelligence and how Atlas adopts it

We combine verified engineering patterns and trade standards instead of cloning vendors. Links
below were checked in the 17 December review. Earlier recommendations are preserved as evaluation
targets, not verified current integrations.

| Reference | Practical Atlas pattern | Status in this candidate |
|---|---|---|
| Databricks [Unity Ontology](https://www.databricks.com/blog/introducing-unity-ontology-open-governed-context-layer-enterprise-ai) (Dec 16) | Governed, reusable business semantics across agent providers | Versioned web trade ontology and Go alias integrity |
| AWS [AgentCore policy validation](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy-validation-overview.html) and [temporal policy](https://aws.amazon.com/bedrock/agentcore/faqs/) | Independent schema and action authorization; replay/cumulative bounds | Scope/expiry fixes; pending signed exact-effect approval and durable replay |
| Cloudflare [federated credential bindings](https://developers.cloudflare.com/changelog/post/2026-12-16-federated-credential-bindings/) (beta Dec 16) | Workload identity with credential use outside agent memory | Broker edge-case hardening only; OIDC exchange pending |
| OpenAI [agent evaluation](https://developers.openai.com/api/docs/guides/agent-evals) | Regression cases with repeatable evidence and trace-based evaluation | Expanded deterministic test corpus; provider model benchmark pending |
| NVIDIA [OpenShell December update](https://forums.developer.nvidia.com/t/give-your-agent-the-tools-it-needs/390836) | Isolated runtime and verified skills | Existing containment/supply-chain modules; real isolated runtime integration pending |
| NIST [IR 8547](https://csrc.nist.gov/pubs/ir/8547/final) | Inventory and migration planning for quantum-vulnerable cryptography | Planning only; no new PQC claim |
| DCSA [bill of lading](https://dcsa.org/standards/bill-of-lading) and [track & trace](https://dcsa.org/standards/track-and-trace) | Interoperable shipping document and event contracts | Dossier document taxonomy; standards-specific adapters/conformance pending |
| ICC [digital trade data elements](https://dsi.iccwbo.org/) | Verifiable identifiers and common trade-document semantics | Initial internal schema, not ICC compliance certification |
| S&P Global Energy [developer portal](https://developer.spglobal.com/commodityinsights/) | Licensed market data APIs, streaming and metadata | Connector contract/evidence ingestion existing; licensed feed and evaluation pending |
| Swift [ISO 20022](https://www.swift.com/standards/iso-20022/iso-20022-financial-institutions-focus-payments-instructions) | Structured external payment reconciliation | Existing service-only ledger/settlement modules; bank connectivity and conformance pending |

## Complete 2027 implementation sequence (owner review before production)

1. **P0 identity and persistent storage:** Wire PostgreSQL migration to server-side repository,
   introduce OIDC/SSO with MFA and provisioning, tenant/workspace RBAC, end-to-end tests with separate
   login identities and independent data erasure/export workflows. Replace public JSON demo store.
2. **P0 verified information:** Connect contract/document OCR with malware isolation and source text
   lineage, normalized trade data, issuer-backed verification, registry data and sanctions providers.
   Add verified legal entity and beneficial owner links, audit access controls, freshness policy and
   contradiction workflows. Never accept a user's self-asserted verification flag as source truth.
3. **P0 authorized execution:** Wire the Go governed pipeline to real tools and durable
   execution envelope/state machine; exact-effect signoffs, expiry, single-use idempotency and durable
   event outbox; pause/revoke/kill/freeze; restore tests, compensating actions for irreversible workflows.
   Independent review for legal and financial events.
4. **P0 enterprise security:** Task-scoped federated credentials, egress and sandbox enforcement,
   MCP/A2A registry and version negotiation, signed skill/model/release supply chain, authenticated
   security signals, continuous authorization (including memory and derived-data policy), incident
   monitoring, offline snapshots and recovery. Use existing Go components rather than duplicates.
5. **P1 model independence:** Implement licensed provider adapters and benchmark OpenAI, Anthropic,
   Google, Microsoft/Azure, AWS/Bedrock, open-weight NVIDIA-compatible runtimes and others on fixed
   commodity evidence sets. Evaluate accuracy, citation correctness, refusals, policy bypass,
   downstream action traces, cost, latency, residency and cancellation. Enforce hard spending quotas
   at execution provider; no dependency selected purely on vendor benchmarks.
6. **P1 institutional trade intelligence:** Map Atlas schemas to DCSA/ICC/UN trade standards and
   licensed market/port/vessel sources; build specialist workflows for energy, minerals, agriculture,
   food and chemicals; quantity/quality/assay, price and FX exposure, shipping and insurance, route
   plausibility, document reconciliation and exceptions; CTRM/ETRM, ERP, accounting and approved
   communications adapters. Validate against customer journeys, not feature-count parity.
7. **P1 financial boundary:** JLST service invoices only, fiat and supported digital asset payments
   via authorized providers; independent webhook verification, reconciled ledger, refunds and
   duplicate detection. No customer balance, escrow, custody, exchange, transfers or forwarding.
   Commodity settlement coordination remains noncustodial, not payment authority; legal and provider
   approvals are required before any real financial use.
8. **P1 enterprise scale:** Sovereign UAE/private deployment evaluation, customer-controlled keys,
   jurisdiction-specific retention/residency, availability/SLOs, tenant load tests and failover,
   observability with privacy, independent assurance, cryptographic agility and migration plan.
   Benchmark relevant approaches from Salesforce, ServiceNow, SAP, Oracle, IBM, Palantir, Snowflake,
   Okta, CrowdStrike, Apple, Microsoft, the cloud/model providers and blockchain infrastructure; no
   vendor-wide parity, integration, certification or partnership is asserted. Particular payment,
   blockchain, data and identity products must pass licensing, security, compliance and cost review.

## Launch gates

All eight external gates remain unverified: live integrations, regulatory data, observability,
load/chaos tests, independent security assessment, disaster recovery, red team and end-to-end trade.
Require passing pinned Node/Vitest/build, Go race and disposable Postgres CI too. Conduct a synthetic
trade with a bank/refinery/trading company in 2027 before inviting real customers. Collect signed,
release-bound evidence for each gate. Do not enable production merely by changing configuration.
