import { fail, ok } from "@/lib/api";
import { getAtlasContext } from "@/lib/context";
import { atlasRepository } from "@/lib/repository";
import { canReadClassification, sameWorkspace } from "@/lib/pilot-access";
import { evaluateTradeDossier } from "@/lib/trade-dossier";
export const runtime = "nodejs";
export async function POST(request:Request, {params}:{params:Promise<{id:string}>}) {
  const c=await getAtlasContext(), {id}=await params;
  const active={organizationId:c.organization.id,workspaceId:c.workspace.id};
  const deal=await atlasRepository.deal(id);
  if(!deal||!sameWorkspace(active,deal))return fail("NOT_FOUND","Deal not found in active workspace.",404,request);
  const raw=await request.text();
  if(raw.length>64_000)return fail("DOSSIER_TOO_LARGE","Maximum dossier size is 64 KB.",413,request);
  const docs=(await atlasRepository.documents(active.organizationId,active.workspaceId)).filter(d=>canReadClassification(c.role,d.classification));
  try {
    const result=evaluateTradeDossier({...active,dealId:deal.id,commodity:deal.commodity},JSON.parse(raw),docs);
    // No mutation of deal state, verification claims or payment instructions.
    return ok(result,request,{headers:{"Cache-Control":"no-store"}});
  } catch {
    return fail("INVALID_DOSSIER","Trade documents must follow the versioned dossier schema.",400,request);
  }
}
