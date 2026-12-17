import type { AtlasRole, Classification } from "./types";

/** The JSON repository has neither authenticated identity nor database RLS.
 * A production build must not serve tenant data until both are integrated.
 * The explicit, local development demo is not an authentication mechanism.
 */
export function allowLocalPilot(environment: string | undefined, enabled: string | undefined): boolean {
  return environment === "development" && enabled === "1";
}

export function allowWorkspaceSelection(
  active: { organizationId: string; userId: string },
  requested: { organizationId?: string; workspaceId?: string; userId?: string },
  workspace?: { id: string; organizationId: string },
): boolean {
  return !!workspace && requested.organizationId === active.organizationId &&
    requested.userId === active.userId &&
    requested.workspaceId === workspace.id && workspace.organizationId === active.organizationId;
}

export function canReadClassification(role: AtlasRole, classification: Classification): boolean {
  if (!["Public", "Internal", "Confidential", "Restricted"].includes(classification)) return false;
  if (!["owner", "admin", "manager", "member", "viewer"].includes(role)) return false;
  return classification === "Restricted" ? role === "owner" || role === "admin" :
    classification === "Confidential" ? role !== "viewer" : true;
}

export function sameWorkspace(active: {organizationId: string; workspaceId: string},
  record: {organizationId: string; workspaceId: string}): boolean {
  return !!active.organizationId && !!active.workspaceId &&
    active.organizationId === record.organizationId && active.workspaceId === record.workspaceId;
}

export function decideToolSimulation(releaseApproved: boolean, allowedTool: boolean, approvalRequired: boolean) {
  if (!releaseApproved || !allowedTool) return "BLOCKED" as const;
  // A user's role or a model-supplied assertion is not approval of the exact effect.
  if (approvalRequired) return "AWAITING_APPROVAL" as const;
  return "SIMULATED" as const;
}
