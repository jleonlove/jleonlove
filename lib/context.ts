import { cookies } from "next/headers";
import { atlasRepository } from "./repository";
import { allowLocalPilot } from "./pilot-access";
import type { AtlasRequestContext } from "./types";

export async function getAtlasContext(): Promise<AtlasRequestContext> {
  const jar = await cookies();
  // Defense in depth: bypassing the middleware must never expose production data.
  if (!allowLocalPilot(process.env.NODE_ENV, process.env.ATLAS_LOCAL_DEMO))
    throw new Error("ATLAS_PILOT_LOCKED");
  // Local synthetic demo only. Never accept identity or organization from unsigned cookies.
  const organization = await atlasRepository.organization("org_jlst");
  if (!organization) throw new Error("DEMO_ORGANIZATION_UNAVAILABLE");
  const workspaces = await atlasRepository.workspaces(organization.id);
  const selected = jar.get("atlas_workspace")?.value;
  const workspace = selected ? workspaces.find((w) => w.id === selected) : workspaces[0];
  if (!workspace) throw new Error("INVALID_WORKSPACE");
  const user = await atlasRepository.user("usr_jleon");
  const membership = (await atlasRepository.memberships(organization.id)).find(m => m.userId === user?.id);
  if (!user || !membership) throw new Error("DEMO_MEMBERSHIP_UNAVAILABLE");
  return { organization, workspace, user, role: membership.role };
}
