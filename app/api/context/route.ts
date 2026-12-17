import { fail, ok } from "@/lib/api";
import { atlasRepository } from "@/lib/repository";
import { getAtlasContext } from "@/lib/context";
import { allowWorkspaceSelection } from "@/lib/pilot-access";
export async function POST(request: Request) {
  const context = await getAtlasContext();
  const body = await request.json().catch(() => null) as { organizationId?: string; workspaceId?: string; userId?: string } | null;
  if (!body || typeof body.workspaceId !== "string") return fail("INVALID_CONTEXT", "Invalid workspace selection.", 400, request);
  const workspace = await atlasRepository.workspace(body.workspaceId);
  if (!allowWorkspaceSelection({organizationId:context.organization.id,userId:context.user.id},body,workspace))
    return fail("CONTEXT_DENIED", "Workspace selection cannot change identity or organization.", 403, request);
  const response = ok({ organizationId: context.organization.id, workspaceId: workspace!.id, userId: context.user.id }, request);
  response.cookies.set("atlas_workspace", workspace!.id, { httpOnly: true, sameSite: "strict", path: "/" });
  response.cookies.delete("atlas_org");
  response.cookies.delete("atlas_user");
  return response;
}
