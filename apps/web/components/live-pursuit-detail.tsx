"use client";

import { useEffect, useState } from "react";
import { FileQuestion, FileText, LayoutList, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { fetchPursuit } from "@/lib/api";
import type { Pursuit } from "@/lib/types";

export function LivePursuitDetail({ pursuitId }: { pursuitId: string }) {
  const [pursuit, setPursuit] = useState<Pursuit | null>(null);
  const [message, setMessage] = useState("Loading live pursuit");

  useEffect(() => {
    async function load() {
      try {
        const response = await fetchPursuit(pursuitId);
        setPursuit(response);
        setMessage("Live pursuit workspace");
      } catch {
        setPursuit(null);
        setMessage("Pursuit not found in the live API.");
      }
    }

    void load();
  }, [pursuitId]);

  if (!pursuit) {
    return (
      <div className="border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
        {message}
      </div>
    );
  }

  return (
    <div className="grid gap-6 2xl:grid-cols-[1fr_380px]">
      <section className="min-w-0 space-y-6">
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">RFP brief</h2>
            </div>
            <Badge tone="blue">{pursuit.stage}</Badge>
          </div>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">{pursuit.rfpBrief || "RFP brief pending."}</p>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <div>
            <div className="flex items-center gap-2">
              <FileQuestion className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Clarification questions</h2>
            </div>
            <div className="mt-4 border border-dashed border-border bg-background p-4 text-sm text-muted-foreground">
              {pursuit.questions?.length ?? 0} live questions.
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <LayoutList className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Storyboard structure</h2>
            </div>
            <div className="mt-4 border border-dashed border-border bg-background p-4 text-sm text-muted-foreground">
              {pursuit.storyboards?.length ?? 0} live storyboards.
            </div>
          </div>
        </div>
      </section>

      <aside className="space-y-5">
        <div className="border-l border-border pl-6">
          <h2 className="text-sm font-semibold">RFP package</h2>
          <div className="mt-4 border border-dashed border-border bg-background p-4 text-sm leading-6 text-muted-foreground">
            Upload RFP documents after the live catalog foundation is complete.
          </div>
          <button className={buttonStyles({ variant: "secondary", className: "mt-4 w-full" })}>
            <Plus className="h-4 w-4" />
            Add amendment
          </button>
        </div>
      </aside>
    </div>
  );
}
