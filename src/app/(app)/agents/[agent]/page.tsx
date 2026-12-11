import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AGENT_META, AgentAvatar, type AgentKey } from "@/components/AgentAvatar";
import { AgentWorkspace } from "@/components/AgentWorkspace";
import { AGENT_IDS_BY_KEY } from "@/lib/agentIds";
import { requireUser } from "@/lib/auth";
import { listAnalysesFor } from "@/store";

export default async function AgentPage({ params, searchParams }: { params: Promise<{ agent: string }>; searchParams: Promise<{ id?: string }> }) {
  const { agent } = await params; const { id } = await searchParams;
  if (!(agent in AGENT_IDS_BY_KEY)) notFound();
  const key = agent as AgentKey;
  const user = await requireUser();
  const all = (await listAnalysesFor(user)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const selected = all.find((a) => a.id === id) ?? all[0] ?? null;
  const m = AGENT_META[key];
  return (
    <div className="space-y-5" data-testid={`agent-workspace-${key}`}>
      <Link href="/agents" className="inline-flex items-center gap-1 text-xs text-turquoise hover:underline"><ArrowLeft size={14} aria-hidden /> Centro de mando</Link>
      <header className="stone flex items-center gap-4 p-5">
        <AgentAvatar agent={key} size={84} />
        <div><h1 className="font-display text-3xl" style={{ color: m.hue }}>{m.name}</h1><p className="text-sm text-silver">{m.title}</p><p className="mt-1 max-w-2xl text-xs text-silver/70">{m.specialty}</p></div>
      </header>
      <AgentWorkspace agent={key} list={all.map((a) => ({ id: a.id, name: a.documentName, createdAt: a.createdAt }))} analysis={selected} canUpload={!user.isDemo || true} persist={!user.isDemo} />
    </div>
  );
}