import { createHash } from "node:crypto";

export const ONTOLOGY_VERSION = "atlas-trade-2027.1";
type Kind = "CONTRACT" | "COMMERCIAL_INVOICE" | "BILL_OF_LADING" | "ASSAY" | "HEALTH_CERTIFICATE" | "PHYTOSANITARY_CERTIFICATE" | "SAFETY_DATA_SHEET" | "QUALITY_CERTIFICATE";
type Unit = "g" | "kg" | "MT";
type Commodity = { code: string; aliases: string[]; additionalDocuments: Kind[] };
const commodities: Commodity[] = [
  {code:"GOLD", aliases:["gold","gold doré","gold dore"], additionalDocuments:["ASSAY"]},
  {code:"WHEAT", aliases:["wheat","milling wheat"], additionalDocuments:["PHYTOSANITARY_CERTIFICATE"]},
  {code:"MEAT", aliases:["meat","beef","poultry","chicken","lamb"], additionalDocuments:["HEALTH_CERTIFICATE"]},
  {code:"SULFUR", aliases:["sulfur","sulphur"], additionalDocuments:["SAFETY_DATA_SHEET"]},
  {code:"FRAC_SAND", aliases:["frac sand","proppant sand"], additionalDocuments:["QUALITY_CERTIFICATE"]},
  {code:"COPPER", aliases:["copper","copper cathode"], additionalDocuments:["QUALITY_CERTIFICATE"]},
  {code:"IRON_ORE", aliases:["iron ore"], additionalDocuments:["QUALITY_CERTIFICATE"]},
  {code:"SOYBEANS", aliases:["soybeans","soybean"], additionalDocuments:["PHYTOSANITARY_CERTIFICATE"]},
];
const norm = (s:string) => s.trim().toLowerCase().replace(/\s+/g," ");
export function resolveCommodity(value: unknown): Commodity | undefined {
  if (typeof value !== "string") return undefined;
  return commodities.find(c => norm(c.code) === norm(value) || c.aliases.some(a=>norm(a)===norm(value)));
}
const kinds = new Set<Kind>(["CONTRACT","COMMERCIAL_INVOICE","BILL_OF_LADING","ASSAY","HEALTH_CERTIFICATE","PHYTOSANITARY_CERTIFICATE","SAFETY_DATA_SHEET","QUALITY_CERTIFICATE"]);
const units = new Set<Unit>(["g","kg","MT"]);
const baseDocs: Kind[] = ["CONTRACT","COMMERCIAL_INVOICE","BILL_OF_LADING"];
type Source = { id:string; organizationId:string; workspaceId:string; content:string };
export type DossierScope = { dealId:string; organizationId:string; workspaceId:string; commodity:string };
type DecimalQuantity = { value:string; unit:Unit };
type Entry = {kind:Kind; documentId:string; commodity:string; buyerId:string; sellerId:string; quantity:DecimalQuantity; amountMinor?:string; currency?:string};
type Dossier = { documents:Entry[] };
function record(v:unknown): v is Record<string,unknown> { return typeof v==="object"&&v!==null&&!Array.isArray(v); }
function validId(v:unknown): v is string { return typeof v==="string" && /^[a-zA-Z0-9_.:-]{1,128}$/.test(v); }
function decimal(v:unknown): v is string { return typeof v==="string" && /^(?:0|[1-9]\d{0,14})(?:\.\d{1,6})?$/.test(v); }
function minor(v:unknown): v is string { return typeof v==="string" && /^[1-9]\d{0,17}$/.test(v); }
function currency(v:unknown):v is string { return typeof v==="string"&&/^[A-Z]{3}$/.test(v); }
/** Fixed-point micrograms; no float comparisons or implicit cross-dimensional conversion. */
function quantityMicros(q:DecimalQuantity):bigint {
  const [whole,fraction=""] = q.value.split(".");
  const millionths = BigInt(whole)*1_000_000n+BigInt(fraction.padEnd(6,"0"));
  return millionths*({g:1n,kg:1000n,MT:1_000_000n}[q.unit]);
}
export function parseDossier(input:unknown):Dossier {
  if (!record(input)||!Array.isArray(input.documents)||input.documents.length===0||input.documents.length>30)
    throw new Error("INVALID_DOCUMENT_SET");
  const documents = input.documents.map((e:unknown):Entry=>{
    if(!record(e)||!kinds.has(e.kind as Kind)||!validId(e.documentId)||!validId(e.buyerId)||!validId(e.sellerId)||
      e.buyerId===e.sellerId||typeof e.commodity!=="string"||e.commodity.length>64||!record(e.quantity)||
      !decimal(e.quantity.value)||!units.has(e.quantity.unit as Unit)) throw new Error("INVALID_TRADE_DOCUMENT");
    const q:DecimalQuantity={value:e.quantity.value,unit:e.quantity.unit as Unit};
    if(quantityMicros(q)<=0n)throw new Error("NONPOSITIVE_QUANTITY");
    const money = e.kind==="CONTRACT"||e.kind==="COMMERCIAL_INVOICE";
    if(money&&(!minor(e.amountMinor)||!currency(e.currency)))throw new Error("INVALID_MONEY");
    return {kind:e.kind as Kind,documentId:e.documentId,commodity:e.commodity,buyerId:e.buyerId,sellerId:e.sellerId,
      quantity:q,...(money?{amountMinor:e.amountMinor as string,currency:e.currency as string}:{})};
  });
  return {documents};
}
export function evaluateTradeDossier(scope:DossierScope, raw:unknown, sources:readonly Source[]) {
  if(!validId(scope.dealId)||!validId(scope.organizationId)||!validId(scope.workspaceId))throw new Error("INVALID_SCOPE");
  const dossier=parseDossier(raw), findings=new Set<string>(), resolved=resolveCommodity(scope.commodity);
  if(!resolved)findings.add("UNSUPPORTED_COMMODITY_REVIEW_REQUIRED");
  const required=[...baseDocs,...(resolved?.additionalDocuments??[])];
  const selected = new Map(sources.filter(s=>s.organizationId===scope.organizationId&&s.workspaceId===scope.workspaceId).map(s=>[s.id,s]));
  const sourceIds=new Set<string>(), digests=new Set<string>(), seenKinds=new Set<Kind>();
  const evidence: {kind:Kind;documentId:string;contentSha256:string}[]=[];
  const contract=dossier.documents.find(d=>d.kind==="CONTRACT");
  for(const d of dossier.documents) {
    if(sourceIds.has(d.documentId))findings.add("DUPLICATE_DOCUMENT_ID");
    sourceIds.add(d.documentId);
    if(seenKinds.has(d.kind))findings.add("MULTIPLE_DOCUMENT_VERSIONS_REVIEW_REQUIRED");
    seenKinds.add(d.kind);
    const source=selected.get(d.documentId);
    if(!source||!source.content.trim()) {findings.add("SOURCE_MISSING_OR_OUTSIDE_SCOPE");}
    else {
      const contentSha256=createHash("sha256").update(source.content,"utf8").digest("hex");
      if(digests.has(contentSha256))findings.add("DUPLICATE_DOCUMENT_CONTENT");
      digests.add(contentSha256);evidence.push({kind:d.kind,documentId:d.documentId,contentSha256});
    }
    const actual=resolveCommodity(d.commodity);
    if(!resolved||actual?.code!==resolved.code)findings.add("COMMODITY_MISMATCH");
    if(contract) {
      if(d.buyerId!==contract.buyerId||d.sellerId!==contract.sellerId)findings.add("COUNTERPARTY_MISMATCH");
      if(quantityMicros(d.quantity)!==quantityMicros(contract.quantity))findings.add("QUANTITY_MISMATCH");
      if(d.kind==="COMMERCIAL_INVOICE"&&(d.currency!==contract.currency||d.amountMinor!==contract.amountMinor))findings.add("INVOICE_MONEY_MISMATCH");
    }
  }
  for(const kind of required)if(!seenKinds.has(kind))findings.add("MISSING_"+kind);
  const issues=[...findings].sort();
  return {
    ontologyVersion:ONTOLOGY_VERSION, scope, commodityCode:resolved?.code??null,
    requiredDocuments:required, evidence, findings:issues,
    consistency:issues.length?"REVIEW_REQUIRED" as const:"CONSISTENT_DECLARATIONS" as const,
    // Uploaded material and user-declared fields are untrusted; never create a verified
    // claim, approve counterparties, authorize a legal commitment or handle funds here.
    executionAuthorized:false as const, evidenceStatus:"USER_DECLARED_NOT_ISSUER_VERIFIED" as const,
    pendingChecks:["ISSUER_AUTHENTICITY","COUNTERPARTY_KYC_AND_AUTHORITY","SANCTIONS_AND_JURISDICTION","CONTRACT_AND_SETTLEMENT_APPROVAL"],
  };
}
