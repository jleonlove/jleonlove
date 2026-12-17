import { AppShell } from "@/components/AppShell";
import { ReleaseConsole } from "@/components/ReleaseConsole";
import { getAtlasContext } from "@/lib/context";
import { atlasRepository } from "@/lib/repository";
import { toolCatalog } from "@/lib/tool-gateway";

export const dynamic = "force-dynamic";
export default async function ReleasesPage() {
  const context = await getAtlasContext();
  const [releases, executions] = await Promise.all([
    atlasRepository.agentReleases(context.organization.id, context.workspace.id),
    atlasRepository.toolExecutions(context.organization.id, context.workspace.id),
  ]);
  return <AppShell><p className="eyebrow">Agent Release Registry</p><h1>Release candidates. Governed tool simulation.</h1><p className="muted hero-copy">Local release registry. Production approval requires independently verified evaluation and artifact signatures.</p><ReleaseConsole releases={releases} tools={toolCatalog} executions={executions}/></AppShell>;
}
