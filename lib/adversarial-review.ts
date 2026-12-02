export const reviewDomains=['counterparty','documentIntegrity','economicRisk','regulatoryRisk','executionRisk'] as const;
export type ReviewDomain=typeof reviewDomains[number];
export type ReviewContext={dealId:string;organizationId:string;workspaceId:string;snapshotDigest:string;proposerId:string;proposerModelFamily:string};
export type ReviewAttestation=ReviewContext & {domain:ReviewDomain;reviewerId:string;reviewerModelFamily:string;verdict:'CLEAR'|'BLOCK'|'UNKNOWN';evidenceDigest:string;expiresAt:number};
// Attestations and reviewer identity must be independently authenticated by the caller.
// This gate evaluates review records; it does not generate AI reviews.
export function evaluateAdversarialReview(context:ReviewContext,reviews:readonly ReviewAttestation[],now:number){
 const findings:string[]=[];
 if(!Number.isSafeInteger(now)||!Object.values(context).every(x=>typeof x==='string'&&x.trim().length>0)||!/^[a-f0-9]{64}$/.test(context.snapshotDigest)) findings.push('INVALID_CONTEXT');
 if(reviews.length!==reviewDomains.length)findings.push('INVALID_REVIEW_COUNT');
 for(const domain of reviewDomains){
  const matches=reviews.filter(r=>r.domain===domain);
  if(matches.length!==1){findings.push('MISSING_OR_DUPLICATE:'+domain);continue;}
  const r=matches[0];
  if((Object.keys(context) as (keyof ReviewContext)[]).some(k=>r[k]!==context[k]))findings.push('CONTEXT_MISMATCH:'+domain);
  if(!r.reviewerId.trim()||!r.reviewerModelFamily.trim()||r.reviewerId===context.proposerId||r.reviewerModelFamily===context.proposerModelFamily)findings.push('INDEPENDENCE_REQUIRED:'+domain);
  if(r.verdict!=='CLEAR'||!Number.isSafeInteger(r.expiresAt)||r.expiresAt<=now||!/^[a-f0-9]{64}$/.test(r.evidenceDigest))findings.push('UNRESOLVED:'+domain);
 }
 return {pass:findings.length===0,findings};
}
