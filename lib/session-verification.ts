import {createHmac,timingSafeEqual} from 'node:crypto';
export interface VerifiedSession {subjectId:string;organizationId:string;workspaceId:string;sessionId:string;issuedAt:number;expiresAt:number;}
export function verifySession(token:string,secret:string,now=Date.now()):VerifiedSession|null{
 try{
  if(!/^[a-fA-F0-9]{64}$/.test(secret)||!Number.isSafeInteger(now)||token.length>8192)return null;
  const parts=token.split('.');
  if(parts.length!==2||!parts.every(p=>/^[A-Za-z0-9_-]+$/.test(p)))return null;
  const [body,signature]=parts;
  const mac=createHmac('sha256',Buffer.from(secret,'hex')).update('atlas.session.v1.'+body).digest();
  const supplied=Buffer.from(signature,'base64url');
  if(supplied.length!==mac.length||!timingSafeEqual(mac,supplied))return null;
  const s=JSON.parse(Buffer.from(body,'base64url').toString('utf8')) as VerifiedSession;
  if(![s.subjectId,s.organizationId,s.workspaceId,s.sessionId].every(x=>typeof x==='string'&&x.trim().length>0))return null;
  if(!Number.isSafeInteger(s.issuedAt)||!Number.isSafeInteger(s.expiresAt)||s.issuedAt>now||s.expiresAt<=now||s.expiresAt-s.issuedAt>300000)return null;
  return s;
 }catch{return null;}
}
// Verification alone does not establish revocation status. Production callers
// must check a durable session registry and authenticate the issuing service.
