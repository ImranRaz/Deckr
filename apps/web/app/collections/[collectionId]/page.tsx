import { ArrowLeft } from "lucide-react";

import { LiveCollectionsWorkspace } from "@/components/live-collections-workspace";
import { PageHeader } from "@/components/page-header";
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
          <a href="/collections" className={buttonStyles({ variant: "secondary" })}>
            <ArrowLeft className="h-4 w-4" />
            Collections
          </a>
        }
      />
      <div className="p-5 sm:p-6">
        <LiveCollectionsWorkspace initialCollectionId={collectionId} />
      </div>
    </div>
  );
}
