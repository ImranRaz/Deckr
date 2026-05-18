"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { exportPptx } from "@/lib/api";

export function CollectionExportPanel({
  collectionId,
  assetIds
}: {
  collectionId?: string;
  assetIds: string[];
}) {
  const [state, setState] = useState<"idle" | "exporting" | "complete" | "error">("idle");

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
    </div>
  );
}
