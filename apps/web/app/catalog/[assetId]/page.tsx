import { BackToCatalogButton } from "@/components/back-to-catalog-button";
import { LiveAssetDetail } from "@/components/live-asset-detail";
import { PageHeader, pageContentClass } from "@/components/page-header";

export default async function AssetDetailPage({
  params
}: {
  params: Promise<{ assetId: string }>;
}) {
  const { assetId } = await params;

  return (
    <div>
      <PageHeader
        eyebrow="Slide asset"
        title="Slide asset"
        description="Live catalog asset details and extracted metadata."
        actions={<BackToCatalogButton />}
      />
      <div className={pageContentClass}>
        <LiveAssetDetail assetId={assetId} />
      </div>
    </div>
  );
}
