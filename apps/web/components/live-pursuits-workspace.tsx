"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, FileSearch } from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { fetchPursuits } from "@/lib/api";
import type { Pursuit } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function LivePursuitsWorkspace() {
  const [pursuits, setPursuits] = useState<Pursuit[]>([]);
  const [message, setMessage] = useState("Loading live pursuits");

  useEffect(() => {
    async function load() {
      try {
        const response = await fetchPursuits();
        setPursuits(response);
        setMessage(response.length ? "Live pursuit workspaces" : "No pursuit workspaces yet");
      } catch {
        setPursuits([]);
        setMessage("API unavailable. Start the backend to view pursuits.");
      }
    }

    void load();
  }, []);

  return (
    <div>
      <div className="mb-3 text-sm text-muted-foreground">{message}</div>
      <div className="grid gap-x-8 gap-y-4 xl:grid-cols-2">
        {pursuits.map((pursuit) => (
          <Link
            key={pursuit.id}
            href={`/pursuits/${pursuit.id}`}
            className="border-b border-border pb-4 transition hover:text-muted-foreground"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm text-muted-foreground">{pursuit.clientName}</div>
                <h2 className="mt-1 text-lg font-semibold">{pursuit.name}</h2>
              </div>
              <Badge tone="blue">{pursuit.stage}</Badge>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{pursuit.rfpBrief || "RFP brief pending."}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="border-y border-border py-3">
                <div className="flex items-center gap-2 text-xs font-medium uppercase text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Due
                </div>
                <div className="mt-2 text-sm font-medium">{pursuit.dueDate ? formatDate(pursuit.dueDate) : "Not set"}</div>
              </div>
              <div className="border-y border-border py-3">
                <div className="flex items-center gap-2 text-xs font-medium uppercase text-muted-foreground">
                  <FileSearch className="h-3.5 w-3.5" />
                  Questions
                </div>
                <div className="mt-2 text-sm font-medium">{pursuit.questions?.length ?? 0}</div>
              </div>
              <div className="border-y border-border py-3">
                <div className="text-xs font-medium uppercase text-muted-foreground">Storyboard</div>
                <div className="mt-2 text-sm font-medium">{pursuit.storyboards?.length ?? 0}</div>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-end gap-2 text-sm font-medium text-foreground">
              Open workspace
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        ))}
      </div>
      {!pursuits.length ? (
        <div className="border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          Pursuit/RFP workflows come after the live catalog foundation. No sample pursuit data is shown.
        </div>
      ) : null}
    </div>
  );
}
