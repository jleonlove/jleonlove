import {createHash} from 'node:crypto';
import {verifyActionAuthority,authoritySigningBytes,type ActionAuthority,type AuthorityScope,type AuthorityKey} from './action-authority';

export interface AuthorityReservation {
 issuerId:string; nonce:string; authorizationDigest:string; expiresAt:number;
}
// Adapter must commit a unique (issuerId, nonce) reservation in shared durable
// storage before returning true. Never substitute an in-memory implementation.
export interface DurableAuthorityStore {
 reserveOnce(record:AuthorityReservation):Promise<boolean>;
}
export async function reserveSignedAction(input:{authority:ActionAuthority;signature:Buffer;expected:AuthorityScope;key:AuthorityKey;store:DurableAuthorityStore;clock?:()=>number}){
 try {
  const clock=input.clock??Date.now;
  const a=structuredClone(input.authority);
  const signature=Buffer.from(input.signature);
  if(!verifyActionAuthority(a,signature,input.expected,input.key,clock())) return {pass:false,reason:'INVALID_AUTHORITY'} as const;
  const authorizationDigest=createHash('sha256').update(authoritySigningBytes(a)).digest('hex');
  const reserved=await input.store.reserveOnce({issuerId:a.issuerId,nonce:a.nonce,authorizationDigest,expiresAt:a.expiresAt});
  if(reserved!==true) return {pass:false,reason:'REPLAY_OR_RESERVATION_DENIED'} as const;
  if(!verifyActionAuthority(a,signature,input.expected,input.key,clock())) return {pass:false,reason:'AUTHORITY_NO_LONGER_VALID'} as const;
  return {pass:true,authorizationDigest} as const;
 } catch {return {pass:false,reason:'AUTHORITY_STORE_UNAVAILABLE'} as const;}
}
// Reservation is not execution. Revalidate current policy and evidence at the
// side-effect boundary and use a transactional outbox/provider idempotency.
