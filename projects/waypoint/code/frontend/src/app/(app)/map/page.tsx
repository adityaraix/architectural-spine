"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api-client";
import { useDefaultSpace } from "@/lib/use-default-space";
import type { Concept } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Menu } from "@/components/ui/menu";
import { ErrorState } from "@/components/common/error-state";
import { PageSkeleton, Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from "@/components/ui/toast";
import { GraphView } from "@/components/map/graph-view";
import { WebView } from "@/components/map/web-view";
import { TopicList } from "@/components/map/topic-list";
import type { MapLink } from "@/lib/graph-layout";

export default function MapPage() {
  const { space, loading: spaceLoading } = useDefaultSpace();
  const toast = useToast();
  const [concepts, setConcepts] = useState<Concept[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [view, setViewState] = useState<"list" | "graph" | "web">("list");
  const [links, setLinks] = useState<MapLink[]>([]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("learnstuff-map-view");
      if (saved === "list" || saved === "graph" || saved === "web") setViewState(saved);
    } catch {
      // storage blocked: the list is the default each visit
    }
  }, []);
  const setView = (v: "list" | "graph" | "web") => {
    setViewState(v);
    try {
      localStorage.setItem("learnstuff-map-view", v);
    } catch {
      // not remembered, still works
    }
  };

  const refresh = useCallback(async () => {
    if (!space) return;
    setError(null);
    try {
      const rows = await api.get<Concept[]>(`/concepts?spaceId=${space.id}`, { keepMs: 30_000 });
      setConcepts(rows);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not load your map.",
      );
    }
  }, [space]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // How topics connect: the list groups by area and orders by what needs what, from the same links the map draws.
  useEffect(() => {
    if (!space) return;
    let cancelled = false;
    api
      .get<MapLink[]>(`/concept-links?spaceId=${space.id}`, { keepMs: 30_000 })
      .then((rows) => !cancelled && setLinks(rows))
      .catch(() => !cancelled && setLinks([]));
    return () => {
      cancelled = true;
    };
  }, [space]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!space || !title.trim()) return;
    setCreating(true);
    try {
      const concept = await api.post<Concept>("/concepts", {
        spaceId: space.id,
        title: title.trim(),
        kind: "concept",
      });
      setConcepts((prev) =>
        [...(prev ?? []), concept].sort((a, b) =>
          a.title.localeCompare(b.title),
        ),
      );
      setTitle("");
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : "Could not add that topic. Try again.", tone: "error" });
    } finally {
      setCreating(false);
    }
  }

  if (spaceLoading) return <PageSkeleton />;

  const VIEWS: Array<{ value: "list" | "graph" | "web"; label: string }> = [
    { value: "list", label: "List" },
    { value: "graph", label: "Map" },
    { value: "web", label: "Web" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="text-[30px] leading-none text-fg">Topics</h1>
        <div className="flex flex-wrap items-center gap-2">
          {concepts && concepts.length > 0 && (
            <div className="flex w-fit gap-0.5 rounded-md border border-border p-0.5" role="group" aria-label="How to show your topics">
              {VIEWS.map((v) => (
                <button
                  key={v.value}
                  type="button"
                  onClick={() => setView(v.value)}
                  aria-pressed={view === v.value}
                  className={`min-h-[36px] rounded-sm px-4 py-1 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${view === v.value ? "bg-accent font-medium text-accent-fg" : "text-muted-fg hover:text-fg"}`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          )}
          <Menu
            label="Grow your map"
            align="right"
            items={[
              { label: "Start from a template", description: "A ready-made set of topics to review and edit", href: "/map/templates" },
              { label: "Build with AI", description: "Describe what you want to learn", href: "/map/build" },
              { label: "Find topics in a text", description: "From pasted text, a web page or a PDF", href: "/map/extract" },
              { label: "Suggest links", description: "Connections between topics you already have", href: "/map/links" },
            ]}
          />
        </div>
      </div>

      <form onSubmit={handleCreate} className="flex max-w-xl gap-2">
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Add a topic, skill or area…" className="flex-1" aria-label="New topic title" />
        <Button type="submit" disabled={creating || !title.trim()}>
          Add
        </Button>
      </form>

      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : concepts === null ? (
        <Skeleton className="h-24 w-full" />
      ) : concepts.length === 0 ? (
        <EmptyState
          icon="map"
          title="You have no topics yet"
          hint="Topics are the things you want to learn, and what needs what. Start from a ready-made set, let the AI draft one for you to edit, or type your first topic above."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/map/templates" className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-fg hover:opacity-85">
                Start from a template
              </Link>
              <Link href="/map/build" className="inline-flex min-h-[44px] items-center rounded-md border border-border px-4 py-2 text-sm font-medium text-fg hover:border-fg/50">
                Build with AI
              </Link>
            </div>
          }
        />
      ) : view === "web" && space ? (
        <WebView concepts={concepts} spaceId={space.id} />
      ) : view === "graph" && space ? (
        <GraphView concepts={concepts} spaceId={space.id} onChanged={(updated) => setConcepts((rows) => (rows ?? []).map((c) => (c.id === updated.id ? updated : c)))} />
      ) : (
        <TopicList concepts={concepts} links={links} />
      )}
    </div>
  );
}
