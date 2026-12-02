import {createHash} from 'node:crypto';
import {reserveSignedAction,type DurableAuthorityStore} from './durable-action-authority';
import type {ActionAuthority,AuthorityScope,AuthorityKey} from './action-authority';

export const requiredChecks=['identity','sanctions','evidence','policy','financialLimits','humanApproval'] as const;
export type CheckName=typeof requiredChecks[number];
export type PolicyCheck={name:CheckName;status:'PASS'|'FAIL'|'UNKNOWN';evidenceDigest:string;validUntil:number};
export function evaluateExecutionChecks(checks:readonly PolicyCheck[],now:number){
 const findings:string[]=[];
 if(!Number.isSafeInteger(now)) findings.push('INVALID_CLOCK');
 if(checks.length!==requiredChecks.length) findings.push('INVALID_CHECK_COUNT');
 for(const name of requiredChecks){
  const matches=checks.filter(c=>c.name===name);
  if(matches.length!==1){findings.push('MISSING_OR_DUPLICATE:'+name);continue;}
  const c=matches[0];
  if(c.status!=='PASS'||!Number.isSafeInteger(c.validUntil)||c.validUntil<=now||!/^[a-f0-9]{64}$/.test(c.evidenceDigest)) findings.push('UNQUALIFIED:'+name);
 }
 const digest=createHash('sha256').update(JSON.stringify(requiredChecks.map(name=>checks.filter(c=>c.name===name).map(c=>[c.name,c.status,c.evidenceDigest,c.validUntil])))).digest('hex');
 return {pass:findings.length===0,findings,digest};
}
// All state, checks and key must be resolved by trusted server-side services.
// This is a reservation gate, not a side-effect executor or formal proof system.
export async function reserveProofCarryingAction(input:{authority:ActionAuthority;signature:Buffer;expected:AuthorityScope;key:AuthorityKey;store:DurableAuthorityStore;checks:readonly PolicyCheck[];clock?:()=>number}){
 try{
  const clock=input.clock??Date.now;
  const checks=structuredClone(input.checks);
  const expected=structuredClone(input.expected);
  const proof=evaluateExecutionChecks(checks,clock());
  if(!proof.pass||proof.digest!==expected.evidenceDigest) return {pass:false,reason:'POLICY_PROOF_DENIED'} as const;
  const result=await reserveSignedAction({...input,expected,clock});
  if(!result.pass)return result;
  if(!evaluateExecutionChecks(checks,clock()).pass)return {pass:false,reason:'POLICY_PROOF_EXPIRED'} as const;
  return {pass:true,authorizationDigest:result.authorizationDigest,proofDigest:proof.digest} as const;
 }catch{return {pass:false,reason:'PROOF_GATE_UNAVAILABLE'} as const;}
}
