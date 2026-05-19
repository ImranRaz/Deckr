import { ArrowLeft } from "lucide-react";

import { LiveCollectionsWorkspace } from "@/components/live-collections-workspace";
import { PageHeader, pageContentClass } from "@/components/page-header";
import { buttonStyles } from "@/components/ui/button";

export default async function CollectionDetailPage({
  params
}: {
  params: Promise<{ collectionId: string }>;
}) {
  const { collectionId } = await params;

  return (
    <div>
      <PageHeader
        eyebrow="Collection"
        title="Collection workspace"
        description="Manage selected reusable slides and export proposal shells."
        actions={
          <a href="/collections" className={buttonStyles({ variant: "secondary", size: "sm" })}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Collections
          </a>
        }
      />
      <div className={pageContentClass}>
        <LiveCollectionsWorkspace initialCollectionId={collectionId} />
      </div>
    </div>
  );
}
