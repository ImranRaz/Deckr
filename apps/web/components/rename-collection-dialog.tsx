"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { updateCollection } from "@/lib/api";
import type { ApiCollection } from "@/lib/types";

export function RenameCollectionDialog({
  collection,
  open,
  onOpenChange,
  onRenamed
}: {
  collection: ApiCollection | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRenamed: (collection: ApiCollection) => void;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && collection) {
      setName(collection.name);
      setError("");
    }
  }, [open, collection]);

  async function handleSave() {
    if (!collection) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Collection name is required.");
      return;
    }
    if (trimmed === collection.name) {
      onOpenChange(false);
      return;
    }

    setBusy(true);
    setError("");
    try {
      const updated = await updateCollection(collection.id, { name: trimmed });
      onRenamed(updated);
      onOpenChange(false);
    } catch {
      setError("Could not rename collection. Check that the API is running.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename collection</DialogTitle>
          <DialogDescription>Update how this collection appears across DECKR.</DialogDescription>
        </DialogHeader>
        <div className="mt-4 space-y-2">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void handleSave();
            }}
            placeholder="Collection name"
            autoFocus
          />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button type="button" variant="primary" onClick={() => void handleSave()} disabled={busy || !name.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
