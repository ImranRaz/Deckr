"use client";

import { useState } from "react";
import { Brain, Loader2, Search } from "lucide-react";

import { SlideCard } from "@/components/slide-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchAssets } from "@/lib/api";
import type { SlideAsset } from "@/lib/types";

export function SearchWorkspace() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [results, setResults] = useState<SlideAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("Search live catalog assets by extracted text, metadata, and tags.");

  async function runSearch(nextQuery: string) {
    setLoading(true);
    setSubmittedQuery(nextQuery);
    try {
      const response = await searchAssets({ query: nextQuery, limit: 60 });
      setResults(response.items);
      setMessage(`Live ${response.mode} search returned ${response.total} result${response.total === 1 ? "" : "s"}.`);
    } catch {
      setResults([]);
      setMessage("API unavailable. Start the backend to search real catalog assets.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[320px_1fr]">
      <section className="border-r border-border pr-6">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Search className="h-4 w-4 text-muted-foreground" />
          Retrieval
        </div>
        <form
          className="mt-4 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void runSearch(query);
          }}
        >
          <Input value={query} onChange={(event) => setQuery(event.target.value)} />
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Search catalog
          </Button>
        </form>
        <div className="mt-5 space-y-3 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Search mode</span>
            <Badge tone="blue">Hybrid ready</Badge>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            {message}
          </p>
          <Button variant="outline" className="w-full">
            <Brain className="h-4 w-4" />
            Recommend slides
          </Button>
        </div>
      </section>
      <section className="min-w-0">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold">Results</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {results.length} matching assets for "{submittedQuery}"
            </p>
          </div>
          <Badge>{results.length ? "Reusable slides first" : "No result set"}</Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {results.map((asset) => (
            <SlideCard key={asset.id} asset={asset} />
          ))}
        </div>
        {!results.length ? (
          <div className="border border-dashed border-border bg-surface p-8 text-center">
            <h2 className="text-sm font-semibold">No search results</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Upload and catalog a PPTX deck, then search for text, metadata, or tags from those slides.
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
