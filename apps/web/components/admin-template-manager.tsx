"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileUp, Loader2, Trash2, Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  fetchBrandTemplates,
  uploadBrandTemplate,
  activateBrandTemplate,
  deleteBrandTemplate,
} from "@/lib/api";
import type { BrandTemplate } from "@/lib/types";

export function AdminTemplateManager() {
  const [templates, setTemplates] = useState<BrandTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [role, setRole] = useState<"overall" | "graphic">("overall");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchBrandTemplates();
      setTemplates(data);
    } catch {
      setError("Failed to load templates.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleUpload() {
    const file = fileRef.current?.files?.[0];
    if (!file || !name.trim()) return;

    setUploading(true);
    setError(null);
    try {
      await uploadBrandTemplate(file, name.trim(), role);
      setName("");
      if (fileRef.current) fileRef.current.value = "";
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleActivate(id: string) {
    try {
      await activateBrandTemplate(id);
      await load();
    } catch {
      setError("Failed to activate template.");
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteBrandTemplate(id);
      await load();
    } catch {
      setError("Failed to delete template.");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading templates...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-surface p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Upload brand template
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[160px]">
            <label className="mb-1 block text-xs text-muted-foreground">Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="PwC Overall Template"
              className="h-8 text-sm"
            />
          </div>
          <div className="w-[140px]">
            <label className="mb-1 block text-xs text-muted-foreground">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "overall" | "graphic")}
              className="h-8 w-full rounded-md border border-border bg-background px-2 text-sm"
            >
              <option value="overall">Overall slides</option>
              <option value="graphic">Graphic elements</option>
            </select>
          </div>
          <div className="flex-1 min-w-[160px]">
            <label className="mb-1 block text-xs text-muted-foreground">File (.potx / .pptx)</label>
            <input
              ref={fileRef}
              type="file"
              accept=".pptx,.potx"
              className="block h-8 w-full text-xs file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-1 file:text-xs"
            />
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={handleUpload}
            disabled={uploading || !name.trim()}
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
            Upload
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      {templates.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No brand templates uploaded yet. Upload a .potx or .pptx file above.
        </p>
      ) : (
        <div className="space-y-2">
          {templates.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between rounded-md border border-border px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.layoutCount} layouts
                  </p>
                </div>
                <Badge tone={t.role === "overall" ? "blue" : "amber"} size="sm">
                  {t.role === "overall" ? "Overall" : "Graphic"}
                </Badge>
                {t.isActive && (
                  <Badge tone="green" size="sm">Active</Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                {!t.isActive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleActivate(t.id)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Activate
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(t.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
