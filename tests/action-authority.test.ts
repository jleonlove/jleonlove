import {describe,it,expect} from 'vitest';
import {generateKeyPairSync,sign} from 'node:crypto';
import {authoritySigningBytes,verifyActionAuthority,type ActionAuthority} from '../lib/action-authority';
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
const now=1800000000000;
const digest='a'.repeat(64);
const a:ActionAuthority={organizationId:'org',workspaceId:'ws',agentReleaseId:'release',releaseDigest:digest,missionId:'mission',actorId:'actor',action:'external.send',payloadDigest:digest,evidenceDigest:digest,policyDigest:digest,nonce:'nonce',issuerId:'issuer',keyId:'key',issuedAt:now-1000,expiresAt:now+1000};
const key={issuerId:'issuer',keyId:'key',publicKey,active:true};
const sig=sign(null,authoritySigningBytes(a),privateKey);
describe('signed action authority',()=>{
 it('accepts exact trusted scope',()=>expect(verifyActionAuthority(a,sig,a,key,now)).toBe(true));
 for(const field of ['organizationId','workspaceId','agentReleaseId','missionId','actorId','action','payloadDigest','evidenceDigest','policyDigest','releaseDigest'] as const){
  it('rejects scope mismatch: '+field,()=>expect(verifyActionAuthority(a,sig,{...a,[field]:'b'.repeat(64)},key,now)).toBe(false));
 }
 it('rejects signed content tampering',()=>expect(verifyActionAuthority({...a,nonce:'other'},sig,a,key,now)).toBe(false));
 it('rejects revoked key',()=>expect(verifyActionAuthority(a,sig,a,{...key,active:false},now)).toBe(false));
 it('rejects expiration',()=>expect(verifyActionAuthority(a,sig,a,key,a.expiresAt)).toBe(false));
 it('rejects wrong key',()=>expect(verifyActionAuthority(a,sig,a,{...key,publicKey:generateKeyPairSync('ed25519').publicKey},now)).toBe(false));
 it('rejects invalid time',()=>expect(verifyActionAuthority(a,sig,a,key,NaN)).toBe(false));
});
