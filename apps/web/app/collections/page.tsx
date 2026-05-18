import { Suspense } from "react";
import { Plus } from "lucide-react";

import { LiveCollectionsWorkspace } from "@/components/live-collections-workspace";
import { PageHeader } from "@/components/page-header";
import { buttonStyles } from "@/components/ui/button";

export default function CollectionsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Collections"
        title="Deck basket and proposal shells"
        description="Curate reusable slide assets before exporting a PowerPoint shell."
        actions={
          <button className={buttonStyles({ variant: "primary" })}>
            <Plus className="h-4 w-4" />
            New collection
          </button>
        }
      />
      <div className="p-5 sm:p-6">
        <Suspense fallback={<div className="text-sm text-muted-foreground">Loading collections...</div>}>
          <LiveCollectionsWorkspace />
        </Suspense>
      </div>
    </div>
  );
}
