import { sameWorkspace } from "./pilot-access";
import { createHash } from "node:crypto";
import { atlasRepository } from "./repository";
import type { AgentRelease, AtlasRequestContext, Classification } from "./types";

function digest(input: unknown) {
  return `sha256:${createHash("sha256").update(JSON.stringify(input)).digest("hex")}`;
}

export async function registerCandidate(input: {
  context: AtlasRequestContext;
  agentId: string;
  agentName: string;
  version: string;
  allowedTools: string[];
  memoryScopes: Classification[];
  policySuite: string;
  evaluationScore: number;
  rollbackReleaseId?: string;
}) {
  if (!["owner", "admin"].includes(input.context.role)) throw new Error("Release registration requires administrator authority.");
  const release: AgentRelease = {
    id: `rel_${crypto.randomUUID()}`,
    organizationId: input.context.organization.id,
    workspaceId: input.context.workspace.id,
    agentId: input.agentId,
    agentName: input.agentName,
    version: input.version,
    digest: digest(input),
    status: "CANDIDATE",
    allowedTools: [...new Set(input.allowedTools)].sort(),
    memoryScopes: [...new Set(input.memoryScopes)],
    policySuite: input.policySuite,
    evaluationScore: 0, // Caller-submitted scores are not evaluation evidence.
    rollbackReleaseId: input.rollbackReleaseId,
    createdAt: new Date().toISOString(),
  };
  return atlasRepository.addAgentRelease(release);
}

export async function approveRelease(id: string, context: AtlasRequestContext) {
  if (!['owner', 'admin'].includes(context.role)) throw new Error("Only owners and administrators can approve agent releases.");
  const release = await atlasRepository.agentRelease(id);
  if (!release || !sameWorkspace({organizationId:context.organization.id,workspaceId:context.workspace.id},release)) throw new Error("Agent release not found.");
  // No trusted evaluator or artifact signature verifier is wired to this registry yet.
  throw new Error("Independent evaluation and signed artifact verification are required before approval.");
}

export async function revokeRelease(id: string, context: AtlasRequestContext) {
  if (!['owner', 'admin'].includes(context.role)) throw new Error("Only owners and administrators can revoke agent releases.");
  const release = await atlasRepository.agentRelease(id);
  if (!release || !sameWorkspace({organizationId:context.organization.id,workspaceId:context.workspace.id},release)) throw new Error("Agent release not found.");
  return atlasRepository.updateAgentRelease(id, { status: "REVOKED" });
}
