import { Suspense } from "react";

import { PageHeader, pageContentClass } from "@/components/page-header";
import { LiveCatalogWorkspace } from "@/components/live-catalog-workspace";

export default function CatalogPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Slide gallery"
        description="Slide-level assets are first-class records with metadata, approval state, and source context."
      />
      <div className={pageContentClass}>
        <Suspense fallback={<div className="py-12 text-sm text-muted-foreground">Loading catalog...</div>}>
          <LiveCatalogWorkspace />
        </Suspense>
      </div>
    </div>
  );
}
