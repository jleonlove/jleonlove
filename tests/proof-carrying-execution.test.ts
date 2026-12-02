import {describe,it,expect} from 'vitest';
import {evaluateExecutionChecks,requiredChecks,type PolicyCheck} from '../lib/proof-carrying-execution';
const now=1800000000000;
const checks:PolicyCheck[]=requiredChecks.map(name=>({name,status:'PASS',evidenceDigest:'a'.repeat(64),validUntil:now+1000}));
describe('proof carrying policy gate',()=>{
 it('accepts only all-pass across all 729 status combinations',()=>{
  const statuses=['PASS','FAIL','UNKNOWN'] as const;
  for(let n=0;n<729;n++){
   let v=n;const sample=checks.map(c=>{const status=statuses[v%3];v=Math.floor(v/3);return {...c,status};});
   expect(evaluateExecutionChecks(sample,now).pass).toBe(n===0);
  }
 });
 it('rejects missing checks',()=>expect(evaluateExecutionChecks(checks.slice(1),now).pass).toBe(false));
 it('rejects duplicate checks',()=>expect(evaluateExecutionChecks([...checks,checks[0]],now).pass).toBe(false));
 it('rejects expired evidence',()=>expect(evaluateExecutionChecks(checks,now+1000).pass).toBe(false));
 it('rejects malformed digest',()=>expect(evaluateExecutionChecks([{...checks[0],evidenceDigest:'bad'},...checks.slice(1)],now).pass).toBe(false));
 it('binds evidence changes into digest',()=>expect(evaluateExecutionChecks(checks,now).digest).not.toBe(evaluateExecutionChecks([{...checks[0],evidenceDigest:'b'.repeat(64)},...checks.slice(1)],now).digest));
 it('is independent of check ordering',()=>expect(evaluateExecutionChecks(checks,now).digest).toBe(evaluateExecutionChecks([...checks].reverse(),now).digest));
});
