import {createHmac} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import {verifySession} from '../lib/session-verification';
const secret='ab'.repeat(32),now=1800000000000;
const session={subjectId:'user',organizationId:'org',workspaceId:'ws',sessionId:'session',issuedAt:now-1000,expiresAt:now+1000};
function sign(s:unknown,key=secret){const body=Buffer.from(JSON.stringify(s)).toString('base64url');return body+'.'+createHmac('sha256',Buffer.from(key,'hex')).update('atlas.session.v1.'+body).digest('base64url');}
describe('signed session verification',()=>{
 it('accepts valid session',()=>expect(verifySession(sign(session),secret,now)).toEqual(session));
 it('rejects missing token',()=>expect(verifySession('',secret,now)).toBeNull());
 it('rejects wrong key',()=>expect(verifySession(sign(session,'cd'.repeat(32)),secret,now)).toBeNull());
 it('rejects expired session',()=>expect(verifySession(sign(session),secret,session.expiresAt)).toBeNull());
 it('rejects future issue time',()=>expect(verifySession(sign({...session,issuedAt:now+1}),secret,now)).toBeNull());
 it('rejects excessive lifetime',()=>expect(verifySession(sign({...session,expiresAt:now+300001}),secret,now)).toBeNull());
 it('rejects absent workspace',()=>expect(verifySession(sign({...session,workspaceId:''}),secret,now)).toBeNull());
 it('rejects weak configuration',()=>expect(verifySession(sign(session),'short',now)).toBeNull());
 it('rejects substituted body',()=>expect(verifySession(Buffer.from(JSON.stringify({...session,subjectId:'owner'})).toString('base64url')+'.'+sign(session).split('.')[1],secret,now)).toBeNull());
});
