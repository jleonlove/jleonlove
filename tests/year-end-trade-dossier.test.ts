import {describe,it,expect} from "vitest";
import {evaluateTradeDossier,parseDossier,resolveCommodity} from "../lib/trade-dossier";
const scope={dealId:"d",organizationId:"org",workspaceId:"ws",commodity:"gold"};
const core={commodity:"Gold",buyerId:"buyer",sellerId:"seller",quantity:{value:"200",unit:"kg"}};
const entries=[
  {...core,kind:"CONTRACT",documentId:"c",amountMinor:"50000000",currency:"USD"},
  {...core,kind:"COMMERCIAL_INVOICE",documentId:"i",amountMinor:"50000000",currency:"USD"},
  {...core,kind:"BILL_OF_LADING",documentId:"b",quantity:{value:"0.2",unit:"MT"}},
  {...core,kind:"ASSAY",documentId:"a"},
];
const sources=entries.map(e=>({id:e.documentId,organizationId:"org",workspaceId:"ws",content:"synthetic "+e.kind}));
const evaluate=(documents:unknown[]=entries,docs=sources)=>evaluateTradeDossier(scope,{documents},docs);
describe("trade dossier preflight",()=>{
  it("reconciles same quantities across mass units and equal invoice money",()=>expect(evaluate().consistency).toBe("CONSISTENT_DECLARATIONS"));
  it("never authorizes execution even with consistent declarations",()=>expect(evaluate().executionAuthorized).toBe(false));
  it("does not certify uploaded documents as authentic",()=>expect(evaluate().evidenceStatus).toBe("USER_DECLARED_NOT_ISSUER_VERIFIED"));
  it("identifies the gold-specific assay checklist",()=>expect(evaluate(entries.slice(0,3)).findings).toContain("MISSING_ASSAY"));
  it("maps named commodity aliases",()=>expect(resolveCommodity("sulphur")?.code).toBe("SULFUR"));
  it("requires review for an unsupported commodity",()=>expect(evaluateTradeDossier({...scope,commodity:"unknown-commodity"},{documents:entries},sources).findings).toContain("UNSUPPORTED_COMMODITY_REVIEW_REQUIRED"));
  it("flags altered invoice amount",()=>expect(evaluate(entries.map(e=>e.kind==="COMMERCIAL_INVOICE"?{...e,amountMinor:"50000001"}:e)).findings).toContain("INVOICE_MONEY_MISMATCH"));
  it("flags different currency",()=>expect(evaluate(entries.map(e=>e.kind==="COMMERCIAL_INVOICE"?{...e,currency:"AED"}:e)).findings).toContain("INVOICE_MONEY_MISMATCH"));
  it("detects changed seller",()=>expect(evaluate(entries.map(e=>e.kind==="BILL_OF_LADING"?{...e,sellerId:"other"}:e)).findings).toContain("COUNTERPARTY_MISMATCH"));
  it("detects inconsistent quantity",()=>expect(evaluate(entries.map(e=>e.kind==="BILL_OF_LADING"?{...e,quantity:{value:"201",unit:"kg"}}:e)).findings).toContain("QUANTITY_MISMATCH"));
  it("detects commodity substitution",()=>expect(evaluate(entries.map(e=>e.kind==="ASSAY"?{...e,commodity:"wheat"}:e)).findings).toContain("COMMODITY_MISMATCH"));
  it("rejects sources from another tenant",()=>expect(evaluate(entries,sources.map(s=>({...s,organizationId:"other"}))).findings).toContain("SOURCE_MISSING_OR_OUTSIDE_SCOPE"));
  it("rejects sources from another workspace",()=>expect(evaluate(entries,sources.map(s=>({...s,workspaceId:"other"}))).findings).toContain("SOURCE_MISSING_OR_OUTSIDE_SCOPE"));
  it("detects repeated source identifiers",()=>expect(evaluate([...entries,{...entries[0],kind:"ASSAY"}]).findings).toContain("DUPLICATE_DOCUMENT_ID"));
  it("detects repeated contents with different identifiers",()=>expect(evaluate(entries,sources.map(s=>({...s,content:"same document"}))).findings).toContain("DUPLICATE_DOCUMENT_CONTENT"));
  it("requires review when multiple versions appear",()=>expect(evaluate([...entries,{...entries[0],documentId:"new"}]).findings).toContain("MULTIPLE_DOCUMENT_VERSIONS_REVIEW_REQUIRED"));
  it("rejects negative quantities",()=>expect(()=>parseDossier({documents:[{...entries[0],quantity:{value:"-1",unit:"kg"}}]})).toThrow());
  it("rejects unsupported dimensions",()=>expect(()=>parseDossier({documents:[{...entries[0],quantity:{value:"2",unit:"BBL"}}]})).toThrow());
  it("rejects fractional minor currency units",()=>expect(()=>parseDossier({documents:[{...entries[0],amountMinor:"100.01"}]})).toThrow());
  it("rejects numeric floating-point money",()=>expect(()=>parseDossier({documents:[{...entries[0],amountMinor:100.01}]})).toThrow());
  it("rejects empty document sets",()=>expect(()=>parseDossier({documents:[]})).toThrow());
  it("binds source content digest to actual bytes",()=>expect(evaluate().evidence[0].contentSha256.length).toBe(64));
});
