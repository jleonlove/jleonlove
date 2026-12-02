import {cookies} from 'next/headers';
import {atlasRepository} from './repository';
import {verifySession} from './session-verification';
import type {AtlasRequestContext} from './types';

export async function getAtlasContext():Promise<AtlasRequestContext>{
 const jar=await cookies();
 const session=verifySession(jar.get('atlas_session')?.value??'',process.env.ATLAS_SESSION_SECRET??'');
 if(!session)throw new Error('AUTHENTICATION_REQUIRED');
 // Production remains blocked until durable session revocation is integrated.
 if(process.env.NODE_ENV==='production')throw new Error('SESSION_REGISTRY_REQUIRED');
 const organization=await atlasRepository.organization(session.organizationId);
 if(!organization||organization.id!==session.organizationId)throw new Error('ORGANIZATION_BOUNDARY_DENIED');
 const workspaces=await atlasRepository.workspaces(organization.id);
 const workspace=workspaces.find(w=>w.id===session.workspaceId&&w.organizationId===organization.id);
 if(!workspace)throw new Error('WORKSPACE_BOUNDARY_DENIED');
 const memberships=await atlasRepository.memberships(organization.id);
 const membership=memberships.find(m=>m.userId===session.subjectId&&m.organizationId===organization.id);
 if(!membership||!['owner','admin','manager','member','viewer'].includes(membership.role))throw new Error('MEMBERSHIP_REQUIRED');
 const user=await atlasRepository.user(session.subjectId);
 if(!user||user.id!==session.subjectId)throw new Error('IDENTITY_REQUIRED');
 return {organization,workspace,user,role:membership.role};
}
