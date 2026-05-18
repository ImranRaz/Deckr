"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

import { assetClientLabel, assetDisplayLabel } from "@/components/slide-card";
import { Badge } from "@/components/ui/badge";
import { fetchAssets } from "@/lib/api";
import type { ApprovalStatus, SlideAsset } from "@/lib/types";

const statusTone: Record<ApprovalStatus, "green" | "neutral" | "amber" | "red"> = {
  Approved: "green",
  Draft: "neutral",
  Restricted: "amber",
  Retired: "red"
};

export function LiveGovernanceTable() {
  const [assets, setAssets] = useState<SlideAsset[]>([]);
  const [message, setMessage] = useState("Loading live approval queue");

  useEffect(() => {
    async function load() {
      try {
        const response = await fetchAssets({ limit: 100 });
        setAssets(response.items);
        setMessage(response.items.length ? "Live catalog assets" : "No catalog assets yet");
      } catch {
        setAssets([]);
        setMessage("API unavailable. Start the backend to review governance.");
      }
    }

    void load();
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Asset governance</h2>
        </div>
        <span className="text-xs text-muted-foreground">{message}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead className="text-xs uppercase text-muted-foreground">
            <tr>
              <th className="border-b border-border px-4 py-3 font-medium">Slide</th>
              <th className="border-b border-border px-4 py-3 font-medium">Category</th>
              <th className="border-b border-border px-4 py-3 font-medium">Archetype</th>
              <th className="border-b border-border px-4 py-3 font-medium">Editability</th>
              <th className="border-b border-border px-4 py-3 font-medium">Status</th>
              <th className="border-b border-border px-4 py-3 font-medium">Reuse</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {assets.map((asset) => (
              <tr key={asset.id} className="hover:bg-muted">
                <td className="px-4 py-3">
                  <div className="font-medium">{assetDisplayLabel(asset)}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{assetClientLabel(asset)} / Slide {asset.slideNumber}</div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{asset.taxonomyCategory}</td>
                <td className="px-4 py-3 text-muted-foreground">{asset.proposalArchetype}</td>
                <td className="px-4 py-3">
                  <Badge>{asset.editabilityScore}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={statusTone[asset.approvalStatus]}>{asset.approvalStatus}</Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{asset.reuseCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!assets.length ? (
        <div className="border-t border-border p-8 text-center text-sm text-muted-foreground">
          Upload and catalog a PPTX deck to populate the governance queue.
        </div>
      ) : null}
    </div>
  );
}
