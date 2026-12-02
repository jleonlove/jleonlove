import {describe,it,expect} from 'vitest';
import {evaluateAdversarialReview,reviewDomains,type ReviewAttestation} from '../lib/adversarial-review';
const now=1800000000000,d='a'.repeat(64);
const ctx={dealId:'deal',organizationId:'org',workspaceId:'ws',snapshotDigest:d,proposerId:'agent1',proposerModelFamily:'family1'};
const reviews:ReviewAttestation[]=reviewDomains.map(domain=>({...ctx,domain,reviewerId:'agent2',reviewerModelFamily:'family2',verdict:'CLEAR',evidenceDigest:d,expiresAt:now+1000}));
describe('adversarial review',()=>{
 it('accepts complete independent review',()=>expect(evaluateAdversarialReview(ctx,reviews,now).pass).toBe(true));
 it('blocks unknown verdict',()=>expect(evaluateAdversarialReview(ctx,[{...reviews[0],verdict:'UNKNOWN'},...reviews.slice(1)],now).pass).toBe(false));
 it('blocks adverse verdict',()=>expect(evaluateAdversarialReview(ctx,[{...reviews[0],verdict:'BLOCK'},...reviews.slice(1)],now).pass).toBe(false));
 it('rejects same reviewer identity',()=>expect(evaluateAdversarialReview(ctx,[{...reviews[0],reviewerId:ctx.proposerId},...reviews.slice(1)],now).pass).toBe(false));
 it('rejects same model family',()=>expect(evaluateAdversarialReview(ctx,[{...reviews[0],reviewerModelFamily:ctx.proposerModelFamily},...reviews.slice(1)],now).pass).toBe(false));
 it('rejects stale review',()=>expect(evaluateAdversarialReview(ctx,reviews,now+1000).pass).toBe(false));
 it('rejects missing domain',()=>expect(evaluateAdversarialReview(ctx,reviews.slice(1),now).pass).toBe(false));
 it('rejects substituted snapshot',()=>expect(evaluateAdversarialReview({...ctx,snapshotDigest:'b'.repeat(64)},reviews,now).pass).toBe(false));
});
