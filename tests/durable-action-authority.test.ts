import {describe,it,expect} from 'vitest';
import {generateKeyPairSync,sign} from 'node:crypto';
import {authoritySigningBytes,type ActionAuthority} from '../lib/action-authority';
import {reserveSignedAction} from '../lib/durable-action-authority';
import {PostgresAuthorityStore} from '../lib/postgres-authority-store';
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
const now=1800000000000,d='a'.repeat(64);
const authority:ActionAuthority={organizationId:'org',workspaceId:'ws',agentReleaseId:'release',releaseDigest:d,missionId:'mission',actorId:'actor',action:'external.send',payloadDigest:d,evidenceDigest:d,policyDigest:d,nonce:'nonce',issuerId:'issuer',keyId:'key',issuedAt:now-1000,expiresAt:now+1000};
const input={authority,signature:sign(null,authoritySigningBytes(authority),privateKey),expected:authority,key:{issuerId:'issuer',keyId:'key',publicKey,active:true},clock:()=>now};
describe('durable authorization reservation',()=>{
 it('denies repeated reservation',async()=>{let used=false;const store={reserveOnce:async()=>{if(used)return false;used=true;return true;}};expect((await reserveSignedAction({...input,store})).pass).toBe(true);expect((await reserveSignedAction({...input,store})).pass).toBe(false);});
 it('fails closed when storage fails',async()=>expect((await reserveSignedAction({...input,store:{reserveOnce:async()=>{throw Error('offline')}}})).pass).toBe(false));
 it('denies expired authorization after reservation',async()=>{let time=now;expect((await reserveSignedAction({...input,clock:()=>time,store:{reserveOnce:async()=>{time=authority.expiresAt;return true;}}})).pass).toBe(false);});
 it('does not reserve invalid signatures',async()=>{let called=false;expect((await reserveSignedAction({...input,signature:Buffer.alloc(64),store:{reserveOnce:async()=>{called=true;return true;}}})).pass).toBe(false);expect(called).toBe(false);});
 it('requires an inserted row from SQL adapter',async()=>{const store=new PostgresAuthorityStore({query:async(sql,params)=>{expect(sql).toContain('ON CONFLICT (issuer_id, nonce) DO NOTHING');expect(params).toEqual(['issuer','nonce',d,now]);return {rowCount:0};}});expect(await store.reserveOnce({issuerId:'issuer',nonce:'nonce',authorizationDigest:d,expiresAt:now})).toBe(false);});
});
