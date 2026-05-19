import { LiveCatalogDetail } from "@/components/live-catalog-detail";
import { PageHeader, pageContentClass } from "@/components/page-header";

export default async function CatalogDetailPage({
  params
}: {
  params: Promise<{ deckId: string }>;
}) {
  const { deckId } = await params;

  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Uploaded deck catalog"
        description="Review slides from an uploaded source deck and download the original file."
      />
      <div className={pageContentClass}>
        <LiveCatalogDetail deckId={deckId} />
      </div>
    </div>
  );
}
