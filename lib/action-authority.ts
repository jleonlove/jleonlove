import { verify, type KeyObject } from 'node:crypto';

export interface ActionAuthority {
  organizationId:string; workspaceId:string; agentReleaseId:string; releaseDigest:string;
  missionId:string; actorId:string; action:string; payloadDigest:string; evidenceDigest:string;
  policyDigest:string; nonce:string; issuerId:string; keyId:string; issuedAt:number; expiresAt:number;
}
export type AuthorityScope=Omit<ActionAuthority,'nonce'|'issuerId'|'keyId'|'issuedAt'|'expiresAt'>;
export interface AuthorityKey { issuerId:string; keyId:string; publicKey:KeyObject; active:boolean; }
const scopeFields=['organizationId','workspaceId','agentReleaseId','releaseDigest','missionId','actorId','action','payloadDigest','evidenceDigest','policyDigest'] as const;
const fields=[...scopeFields,'nonce','issuerId','keyId','issuedAt','expiresAt'] as const;
export function authoritySigningBytes(a:ActionAuthority){
 return Buffer.from(JSON.stringify(['atlas.action-authority.v1',...fields.map(k=>a[k])]),'utf8');
}
// Inputs expected and key must originate from trusted server-side state, never request data.
export function verifyActionAuthority(a:ActionAuthority,signature:Buffer,expected:AuthorityScope,key:AuthorityKey,now=Date.now()){
 try {
  if(!key.active||key.publicKey.type!=='public'||key.publicKey.asymmetricKeyType!=='ed25519'||key.issuerId!==a.issuerId||key.keyId!==a.keyId) return false;
  if(!fields.slice(0,-2).every(k=>typeof a[k]==='string'&&String(a[k]).trim().length>0)) return false;
  if(!scopeFields.every(k=>a[k]===expected[k])) return false;
  if(![a.payloadDigest,a.evidenceDigest,a.policyDigest,a.releaseDigest].every(x=>/^[a-f0-9]{64}$/.test(x))) return false;
  if(![now,a.issuedAt,a.expiresAt].every(Number.isSafeInteger)||a.issuedAt>now||a.expiresAt<=now||a.expiresAt-a.issuedAt>300000) return false;
  return signature.length===64&&verify(null,authoritySigningBytes(a),key.publicKey,signature);
 } catch { return false; }
}
// Production implementation must atomically consume the nonce in durable shared storage.
// A successful signature check alone is not permission to execute.
