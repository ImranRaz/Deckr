"use client";

import { useEffect, useState } from "react";
import { Download, Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { exportPptx, exportPptxRebased, fetchBrandTemplates } from "@/lib/api";

export function CollectionExportPanel({
  collectionId,
  assetIds
}: {
  collectionId?: string;
  assetIds: string[];
}) {
  const [state, setState] = useState<"idle" | "exporting" | "complete" | "error">("idle");
  const [rebasedState, setRebasedState] = useState<"idle" | "exporting" | "complete" | "error">("idle");
  const [hasTemplates, setHasTemplates] = useState<boolean | null>(null);

  useEffect(() => {
    fetchBrandTemplates()
      .then((templates) => setHasTemplates(templates.some((t) => t.isActive)))
      .catch(() => setHasTemplates(false));
  }, []);

  async function exportDeck() {
    setState("exporting");
    try {
      await exportPptx({
        collectionId,
        assetIds,
        fileName: "deckr-proposal-shell.pptx"
      }).then((blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "deckr-proposal-shell.pptx";
        anchor.click();
        URL.revokeObjectURL(url);
      });
      setState("complete");
    } catch {
      setState("error");
    }
  }

  async function exportRebased() {
    setRebasedState("exporting");
    try {
      const blob = await exportPptxRebased({
        collectionId,
        assetIds,
        fileName: "deckr-branded-export.pptx"
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "deckr-branded-export.pptx";
      anchor.click();
      URL.revokeObjectURL(url);
      setRebasedState("complete");
    } catch {
      setRebasedState("error");
    }
  }

  return (
    <div className="border-l border-border pl-6">
      <h2 className="text-sm font-semibold">PowerPoint composition</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Exports selected slides as an editable PPTX when the selected assets come from the same
        uploaded source deck. Multi-deck composition remains isolated in the backend engine.
      </p>
      <Button className="mt-4 w-full" variant="primary" onClick={exportDeck} disabled={!assetIds.length || state === "exporting"}>
        {state === "exporting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        Export editable PPTX
      </Button>
      {state === "complete" ? <p className="mt-3 text-sm text-success">Export request completed.</p> : null}
      {state === "error" ? <p className="mt-3 text-sm text-danger">Export failed. Current editable export supports one source deck at a time.</p> : null}

      <div className="mt-4 border-t border-border pt-4">
        <Button
          className="w-full"
          variant="secondary"
          onClick={exportRebased}
          disabled={!assetIds.length || rebasedState === "exporting" || hasTemplates === false}
        >
          {rebasedState === "exporting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Export as New (branded)
        </Button>
        {hasTemplates === false && (
          <p className="mt-2 text-xs text-muted-foreground">
            No brand templates configured. Upload in Admin &rarr; Brand templates.
          </p>
        )}
        {rebasedState === "complete" ? <p className="mt-3 text-sm text-success">Branded export completed.</p> : null}
        {rebasedState === "error" ? <p className="mt-3 text-sm text-danger">Branded export failed. Check that brand templates are uploaded and active.</p> : null}
      </div>
    </div>
  );
}
